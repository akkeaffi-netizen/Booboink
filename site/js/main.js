// Entry: loads the model, dresses it, and runs the frame loop.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { addBoink, addJiggle, getCounts } from "./counter.js";
import { countFrame, loadFailed, showLoading } from "./hud.js";
import "./input.js";
import { materialFor } from "./look.js";
import { advance, attach, onBoink, onJiggle, pulseSprings, setPhysicsTuning, springs } from "./physics.js";
import { CHRISTMAS, camera, easeZoom, renderer, scene, setBackdrop, setCameraPreset, setLighting } from "./stage.js";
import { dress, ornaments, swingBell } from "./christmas.js";
import { playBoink, ringBell } from "./sound.js";
import {
  STUDIO_PRESETS,
  applyOutfitMaterial,
  exportCardSnapshot,
  getDemoMotion,
  loadStudioState,
  saveStudioState,
} from "./studio.js";

const MODEL = "booboink.glb", MAX_FRAME_S = 0.05, HAPTIC_MS = 12;
let modes;

const EXTRA_SKINS = {
  studio_2: { hex: 0xe5b5a2, roughness: 0.56 },
  tan: { hex: 0x9c6b50, roughness: 0.55 },
  caramel: { hex: 0x855640, roughness: 0.54 },
  mahogany: { hex: 0x684031, roughness: 0.53 },
};

const FALLBACK_OUTFITS = {
  crop_geo: { label: "Geo Top", fabricHex: 0xffffff, roughness: 0.44, metalness: 0.08, sheen: 0.45, showOrnaments: false },
  default: { label: "Santa Bikini", fabricHex: 0xb81d2d, roughness: 0.68, metalness: 0.0, sheen: 0.65, showOrnaments: true },
  santa_plain: { label: "Santa Bikini (Plain)", fabricHex: 0xb81d2d, roughness: 0.56, metalness: 0.0, sheen: 0.25, showOrnaments: false },
  lacy_black: { label: "Lacy Black Bra", fabricHex: 0xffffff, roughness: 0.66, metalness: 0.0, sheen: 0.45, showOrnaments: false },
  white_bra: { label: "White Bra", fabricHex: 0xf4eff4, roughness: 0.48, metalness: 0.0, sheen: 0.55, showOrnaments: false },
  silk_cami: { label: "Silk Cami", fabricHex: 0xd9a7b0, roughness: 0.24, metalness: 0.05, sheen: 0.75, showOrnaments: false },
  sporty_racer: { label: "Sporty Racer", fabricHex: 0x243b55, roughness: 0.56, metalness: 0.0, sheen: 0.25, showOrnaments: false },
  vinyl: { label: "Black Vinyl", fabricHex: 0x14141a, roughness: 0.14, metalness: 0.25, sheen: 0.15, showOrnaments: false },
  casual_tee: { label: "Casual Tee", fabricHex: 0x5c6475, roughness: 0.84, metalness: 0.0, sheen: 0.25, showOrnaments: false },
};

const FALLBACK_LIGHTING = {
  studio_2: {
    backdrop: "radial-gradient(ellipse 80% 72% at 52% 45%, #94626b 0%, #442531 68%, #24131c 100%)",
    glow: "#94626b",
    keyHex: 0xffe2d2, keyIntensity: 2.85, rimHex: 0xfab9c7, rimIntensity: 2.1, exposure: 1.07,
  },
  bedroom: {
    backdrop: "radial-gradient(ellipse 80% 70% at 50% 45%, #5c333a 0%, #24121b 85%)",
    glow: "#5c333a",
    keyHex: 0xffcfa3, keyIntensity: 2.25, rimHex: 0xf29bb2, rimIntensity: 1.55, exposure: 0.95,
  },
  nightlight: {
    backdrop: "radial-gradient(ellipse 75% 65% at 50% 46%, #3b2219 0%, #11090e 90%)",
    glow: "#3b2219",
    keyHex: 0xffa65c, keyIntensity: 1.4, rimHex: 0xff7b47, rimIntensity: 0.95, exposure: 0.8,
  },
  moonlight: {
    backdrop: "radial-gradient(ellipse 78% 70% at 50% 44%, #253652 0%, #0a101d 90%)",
    glow: "#253652",
    keyHex: 0xa8c8ff, keyIntensity: 1.6, rimHex: 0xdbe9ff, rimIntensity: 2.0, exposure: 0.88,
  },
  neon: {
    backdrop: "radial-gradient(ellipse 80% 72% at 50% 45%, #3b125c 0%, #0c1b3d 65%, #070814 100%)",
    glow: "#ff2ea8",
    keyHex: 0xff4fd8, keyIntensity: 2.5, rimHex: 0x22f3ff, rimIntensity: 2.9, exposure: 1.1,
  },
};

const VALID_VIEWS = new Set(["front", "three_quarter", "left_side", "right_side", "top_down", "bottom_up", "closeup"]);

let geoTopTexture = null;
function getGeoTopTexture() {
  if (geoTopTexture) return geoTopTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, "#e61e2a");
  grad.addColorStop(0.45, "#9e1b3a");
  grad.addColorStop(0.78, "#581c48");
  grad.addColorStop(1, "#2a1436");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const pts = [];
  for (let y = 0; y <= 256; y += 64) {
    const row = [];
    for (let x = 0; x <= 256; x += 64) {
      const jx = (x === 0 || x === 256) ? x : x + Math.sin(y * 0.07 + x) * 14;
      const jy = (y === 0 || y === 256) ? y : y + Math.cos(x * 0.07 + y) * 14;
      row.push([jx, jy]);
    }
    pts.push(row);
  }

  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const p0 = pts[r][col], p1 = pts[r][col + 1], p2 = pts[r + 1][col + 1], p3 = pts[r + 1][col];
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
      ctx.closePath();
      ctx.fillStyle = col < 2 ? "rgba(255, 56, 72, 0.28)" : "rgba(42, 16, 62, 0.34)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 118, 120, 0.78)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.fillStyle = col < 2 ? "rgba(220, 32, 68, 0.22)" : "rgba(88, 24, 78, 0.28)";
      ctx.fill();
      ctx.stroke();
    }
  }

  const glow = ctx.createRadialGradient(96, 120, 4, 96, 120, 72);
  glow.addColorStop(0, "rgba(255, 150, 120, 0.65)");
  glow.addColorStop(1, "rgba(255, 60, 80, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);

  geoTopTexture = new THREE.CanvasTexture(c);
  geoTopTexture.colorSpace = THREE.SRGBColorSpace;
  geoTopTexture.wrapS = geoTopTexture.wrapT = THREE.RepeatWrapping;
  geoTopTexture.repeat.set(1.4, 1.2);
  return geoTopTexture;
}

let blackLaceTexture = null;
function getBlackLaceTexture() {
  if (blackLaceTexture) return blackLaceTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#100c12";
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "#3c3342";
  ctx.lineWidth = 2;
  for (let y = 16; y < 128; y += 32) {
    for (let x = 16; x < 128; x += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.stroke();
      for (let a = 0; a < 6; a++) {
        const ang = (a * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(x + Math.cos(ang) * 10, y + Math.sin(ang) * 10, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  blackLaceTexture = new THREE.CanvasTexture(c);
  blackLaceTexture.colorSpace = THREE.SRGBColorSpace;
  blackLaceTexture.wrapS = blackLaceTexture.wrapT = THREE.RepeatWrapping;
  blackLaceTexture.repeat.set(3, 3);
  return blackLaceTexture;
}

const savedState = loadStudioState();
const studioState = {
  skin: "fair",
  outfit: "default",
  physicsPreset: "realistic",
  lighting: "studio",
  bustSize: 1,
  stiffness: 1,
  damping: 1,
  gravity: 1,
  coupling: 1,
  motion: "off",
  cameraView: "front",
  ...savedState,
  cameraView: VALID_VIEWS.has(savedState?.cameraView) ? savedState.cameraView : "front",
  bustSize: Math.max(0.1, Math.min(3.5, Number(savedState?.bustSize ?? 1))),
};

let skinMaterials = [], fabricMaterials = [], bustTargets = [], cupMeshes = [], breastBones = [];
const boneRestPos = new WeakMap();
let studioTime = 0, lastAppliedCameraView = null;

function collectStudioTargets(root) {
  skinMaterials = [];
  fabricMaterials = [];
  bustTargets = [];
  cupMeshes = [];
  breastBones = [];

  root.traverse((ob) => {
    if (ob.isBone && /breast|bust|boob|tip/i.test(ob.name)) {
      breastBones.push(ob);
      if (!boneRestPos.has(ob)) boneRestPos.set(ob, ob.position.clone());
    }
    if (!ob.isMesh) return;
    if (ob.material?.name === "fabric") fabricMaterials.push(ob.material);
    else if (ob.material) skinMaterials.push(ob.material);
    if (/bust|chest|boob|breast|cup/i.test(ob.name)) bustTargets.push(ob);
    if (/cup|band|tie|bra|bikini/i.test(ob.name) || ob.material?.name === "fabric") cupMeshes.push(ob);
  });
}

function computeAutoMotion(mode, t) {
  if (mode === "intimate") {
    const cycle = (t * 2.15) % 1;
    const thrust = cycle < 0.36
      ? Math.pow(cycle / 0.36, 1.8)
      : Math.pow(1 - (cycle - 0.36) / 0.64, 0.72);
    const rebound = Math.sin(cycle * Math.PI * 2) * 0.42;
    return { x: Math.sin(t * 4.3) * 0.16, y: -(thrust * 0.92) + rebound };
  }
  if (mode === "run") {
    return { x: Math.sin(t * 7.4) * 0.52, y: Math.abs(Math.sin(t * 14.8)) * -1.05 };
  }
  const fromStudio = getDemoMotion?.(mode, t);
  if (fromStudio && (fromStudio.x || fromStudio.y)) return fromStudio;
  switch (mode) {
    case "walk":
      return { x: Math.sin(t * 3.1) * 0.28, y: Math.abs(Math.sin(t * 6.2)) * -0.35 };
    case "jog":
      return { x: Math.sin(t * 4.8) * 0.42, y: Math.abs(Math.sin(t * 9.6)) * -0.72 };
    case "bounce":
      return { x: 0, y: Math.abs(Math.sin(t * 4.2)) * -0.85 };
    case "sway":
      return { x: Math.sin(t * 1.7) * 0.45, y: Math.cos(t * 3.4) * 0.14 };
    default:
      return { x: 0, y: 0 };
  }
}

function applyBustScale(scaleVal) {
  const raw = Math.max(0.1, Math.min(3.5, Number(scaleVal) || 1));
  const s = raw < 1
    ? 0.35 + (raw - 0.1) * (0.65 / 0.9)
    : 1 + Math.pow(raw - 1, 0.52) * 0.32;
  const delta = s - 1;
  const sx = 1 + delta * 0.85;
  const sy = 1 + delta * 0.85;
  const sz = 1 + delta * 0.85;

  for (const ob of cupMeshes) ob.visible = true;

  if (breastBones.length > 0) {
    for (const bone of breastBones) {
      const rest = boneRestPos.get(bone);
      if (rest) {
        const shift = -delta * 0.012;
        bone.position.set(rest.x, rest.y + shift * 0.5, rest.z + shift);
      }
      bone.scale.set(sx, sy, sz);
    }
    return;
  }
  for (const ob of bustTargets) ob.scale.set(sx, sy, sz);
}

function applyPhysicsSliders(stiffnessVal, dampingVal, gravityVal, couplingVal, bustScale) {
  const stiff = Math.max(0.05, Number(stiffnessVal) || 1);
  const damp = Math.max(0.05, Number(dampingVal) || 1);
  const grav = Number.isFinite(Number(gravityVal)) ? Number(gravityVal) : 1;
  const coup = Number.isFinite(Number(couplingVal)) ? Number(couplingVal) : 1;
  const massFactor = Math.sqrt(Math.max(0.35, bustScale));

  setPhysicsTuning({
    stiffness: stiff / massFactor,
    damping: damp * massFactor,
    gravity: grav,
    coupling: coup,
  });

  if (Array.isArray(springs)) {
    for (const sp of springs) {
      if (!sp) continue;
      if (typeof sp.stiffness === "number") sp.stiffness = stiff;
      if (typeof sp.k === "number") sp.k = stiff;
      if (typeof sp.damping === "number") sp.damping = damp;
      if (typeof sp.c === "number") sp.c = damp;
    }
  }
}

function getOutfitConfig(outfitKey) {
  return FALLBACK_OUTFITS[outfitKey] ?? STUDIO_PRESETS?.outfits?.[outfitKey] ?? FALLBACK_OUTFITS.default;
}

function syncOrnamentsVisibility() {
  const outfit = getOutfitConfig(studioState.outfit);
  if (ornaments) ornaments.visible = Boolean(outfit?.showOrnaments);
}

function applyCameraPresetSafe(viewKey) {
  const mapped = VALID_VIEWS.has(viewKey) ? viewKey : "front";
  setCameraPreset(mapped, studioState.bustSize);
}

function applyStudioState(next = {}, { syncCamera = false } = {}) {
  Object.assign(studioState, next);
  studioState.bustSize = Math.max(0.1, Math.min(3.5, Number(studioState.bustSize) || 1));
  saveStudioState(studioState);

  const skin = EXTRA_SKINS[studioState.skin] ?? STUDIO_PRESETS?.skin?.[studioState.skin];
  const skinHex = skin?.color ?? skin?.hex;
  if (skin && skinHex !== undefined) {
    for (const m of skinMaterials) {
      m.color?.setHex(skinHex);
      if ("roughness" in m && skin.roughness !== undefined) m.roughness = skin.roughness;
      if (m.sheenColor && skin.sheenColor !== undefined) m.sheenColor.setHex(skin.sheenColor);
      m.needsUpdate = true;
    }
  }

  const outfitCfg = getOutfitConfig(studioState.outfit);
  for (const m of fabricMaterials) {
    m.emissive?.setHex(0x000000);
    if (studioState.outfit === "crop_geo") {
      m.map = getGeoTopTexture();
      m.color?.setHex(0xffffff);
      if ("roughness" in m) m.roughness = 0.44;
      if ("metalness" in m) m.metalness = 0.08;
      m.needsUpdate = true;
    } else if (studioState.outfit === "lacy_black") {
      m.map = getBlackLaceTexture();
      m.color?.setHex(0xffffff);
      if ("roughness" in m) m.roughness = 0.66;
      if ("metalness" in m) m.metalness = 0.0;
      m.needsUpdate = true;
    } else {
      m.map = null;
      if (outfitCfg?.fabricHex !== undefined) {
        m.color?.setHex(outfitCfg.fabricHex);
      } else if (applyOutfitMaterial) {
        applyOutfitMaterial(m, studioState.outfit);
      }
      if ("roughness" in m && outfitCfg?.roughness !== undefined) m.roughness = outfitCfg.roughness;
      if ("metalness" in m && outfitCfg?.metalness !== undefined) m.metalness = outfitCfg.metalness;
      m.needsUpdate = true;
    }
  }
  syncOrnamentsVisibility();

  const s = studioState.bustSize;
  applyBustScale(s);
  applyPhysicsSliders(studioState.stiffness, studioState.damping, studioState.gravity, studioState.coupling, s);

  const light = FALLBACK_LIGHTING[studioState.lighting] ?? STUDIO_PRESETS?.lighting?.[studioState.lighting];
  if (light) {
    setBackdrop(light.backdrop ?? light.bg);
    document.body.style.setProperty("--glow", light.glow ?? "#754a56");
    document.body.classList.toggle("filtered", studioState.lighting === "neon");
    setLighting({
      keyHex: light.keyHex ?? 0xffead8,
      keyIntensity: light.keyIntensity ?? light.key ?? 3.25,
      rimHex: light.rimHex ?? 0xffd5ae,
      rimIntensity: light.rimIntensity ?? light.rim ?? 2.35,
      exposure: light.exposure ?? 1.06,
    });
  } else {
    document.body.classList.remove("filtered");
    setBackdrop();
  }

  const camView = VALID_VIEWS.has(studioState.cameraView) ? studioState.cameraView : "front";
  if (syncCamera || camView !== lastAppliedCameraView) {
    lastAppliedCameraView = camView;
    applyCameraPresetSafe(camView);
  }
}

window.__booboinkStudio = {
  state: studioState,
  presets: STUDIO_PRESETS,
  camera,
  apply: (patch) => applyStudioState(patch, { syncCamera: "cameraView" in patch }),
  isMuted: () => document.getElementById("sound")?.getAttribute("aria-pressed") !== "true",
  toggleMute: () => {
    document.getElementById("sound")?.click();
    return window.__booboinkStudio.isMuted();
  },
  snapshot: () => {
    const { boinks, jiggles } = getCounts();
    exportCardSnapshot(renderer.domElement, boinks, jiggles);
  },
};

new GLTFLoader().load(MODEL, (gltf) => {
  gltf.scene.traverse((ob) => {
    if (!ob.isMesh) return;
    ob.material = materialFor(ob);
    ob.castShadow = ob.receiveShadow = true;
    ob.frustumCulled = false;
  });
  scene.add(gltf.scene);
  gltf.scene.updateMatrixWorld(true);
  attach(gltf.scene);
  collectStudioTargets(gltf.scene);
  if (CHRISTMAS) {
    dress(gltf.scene);
    scene.add(ornaments);
  }
  applyStudioState(studioState, { syncCamera: true });
  showLoading(1);
  const lookBtn = document.getElementById("look");
  if (lookBtn) lookBtn.disabled = false;
  import("./modes.js").then((module) => {
    module.enableLooks(gltf.scene);
    modes = module;
    requestAnimationFrame(() => applyCameraPresetSafe(studioState.cameraView));
  }).catch((error) => console.warn("Extra looks unavailable", error));
}, (progress) => showLoading(progress.total > 0 ? progress.loaded / progress.total : 0), loadFailed);

onBoink((hard, speed) => {
  modes?.flash(hard);
  addBoink();
  playBoink(speed);
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(HAPTIC_MS);
});

onJiggle(addJiggle);

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const elapsed = Math.max(0, (now - last) / 1000), dt = Math.min(elapsed, MAX_FRAME_S);
  last = now;
  advance(dt);
  syncOrnamentsVisibility();
  if (ornaments.parent && ornaments.visible) {
    const strike = swingBell(dt);
    if (strike) ringBell(strike);
  }
  easeZoom(dt);
  modes?.updateLook(elapsed);
  studioTime += dt;
  const demo = computeAutoMotion(studioState.motion, studioTime);
  if (demo.x || demo.y) pulseSprings(demo.x * dt * 18, demo.y * dt * 18);
  renderer.render(scene, camera);
  countFrame();
});