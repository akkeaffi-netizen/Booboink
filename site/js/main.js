// Entry: loads models, keeps non-Christmas look.js shading intact, supports Booty toggle, and runs the loop.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { addBoink, addJiggle, getCounts } from "./counter.js";
import { countFrame, loadFailed, showLoading } from "./hud.js";
import "./input.js";
import { materialFor } from "./look.js";
import { advance, attach, onBoink, onJiggle, pulseSprings, setPhysicsTuning, springs } from "./physics.js";
import { CHRISTMAS, camera, easeZoom, renderer, scene, setBackdrop, setCameraPreset, setLighting } from "./stage.js";
import { ornaments, swingBell } from "./christmas.js";
import { playBoink, ringBell } from "./sound.js";
import {
  STUDIO_PRESETS,
  applyOutfitMaterial,
  exportCardSnapshot,
  getDemoMotion,
  loadStudioState,
  saveStudioState,
} from "./studio.js";

const FIGURES = [
  { key: "boobies", name: "Boobies", nextName: "Booty", file: "booboink.glb" },
  { key: "booty", name: "Booty", nextName: "Boobies", file: "booty.glb" },
];
const MAX_FRAME_S = 0.05, HAPTIC_MS = 12;
const VALID_VIEWS = new Set(["front", "three_quarter", "left_side", "right_side", "top_down", "bottom_up", "closeup"]);
const LIGHT_SKINS = new Set(["porcelain", "fair", "studio_2"]);

let modes, activeFigure = FIGURES[0], activeModel = null, hasBooty = true, switching = false;
const modelCache = new Map();
const figureOutfits = { boobies: "default", booty: "default" };
const turnBtn = document.getElementById("turn");
const nameEl = document.getElementById("name");

const savedState = loadStudioState();
const studioState = {
  skin: "native",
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
  outfit: savedState?.outfit === "crop_geo" ? "default" : (savedState?.outfit ?? "default"),
  cameraView: VALID_VIEWS.has(savedState?.cameraView) ? savedState.cameraView : "front",
  bustSize: Math.max(0.1, Math.min(3.5, Number(savedState?.bustSize ?? 1))),
};
figureOutfits[activeFigure.key] = studioState.outfit;

let skinMaterials = [], fabricMaterials = [], bustTargets = [], cupMeshes = [], breastBones = [], gluteBones = [];
const materialSnapshot = new WeakMap();
const boneRestPos = new WeakMap();
const boneRestRot = new WeakMap();
let studioTime = 0, lastAppliedCameraView = null;
let bootyPulsePhase = 0, bootyPulseAmp = 0;

function snapshotMaterial(mat) {
  if (!mat || materialSnapshot.has(mat)) return;
  materialSnapshot.set(mat, {
    colorHex: mat.color?.isColor ? mat.color.getHex() : null,
    emissiveHex: mat.emissive?.isColor ? mat.emissive.getHex() : null,
    emissiveIntensity: "emissiveIntensity" in mat ? mat.emissiveIntensity : undefined,
    roughness: "roughness" in mat ? mat.roughness : undefined,
    metalness: "metalness" in mat ? mat.metalness : undefined,
    sheen: "sheen" in mat ? mat.sheen : undefined,
    sheenRoughness: "sheenRoughness" in mat ? mat.sheenRoughness : undefined,
    sheenColorHex: mat.sheenColor?.isColor ? mat.sheenColor.getHex() : null,
    vertexColors: Boolean(mat.vertexColors),
    map: "map" in mat ? mat.map : null,
  });
}

function restoreMaterial(mat) {
  const snap = materialSnapshot.get(mat);
  if (!snap || !mat) return;
  if (snap.colorHex !== null && mat.color?.isColor) mat.color.setHex(snap.colorHex, THREE.SRGBColorSpace);
  if (snap.emissiveHex !== null && mat.emissive?.isColor) mat.emissive.setHex(snap.emissiveHex, THREE.SRGBColorSpace);
  if ("emissiveIntensity" in mat && snap.emissiveIntensity !== undefined) mat.emissiveIntensity = snap.emissiveIntensity;
  if ("roughness" in mat && snap.roughness !== undefined) mat.roughness = snap.roughness;
  if ("metalness" in mat && snap.metalness !== undefined) mat.metalness = snap.metalness;
  if ("sheen" in mat && snap.sheen !== undefined) mat.sheen = snap.sheen;
  if ("sheenRoughness" in mat && snap.sheenRoughness !== undefined) mat.sheenRoughness = snap.sheenRoughness;
  if (snap.sheenColorHex !== null && mat.sheenColor?.isColor) mat.sheenColor.setHex(snap.sheenColorHex, THREE.SRGBColorSpace);
  if ("vertexColors" in mat && mat.vertexColors !== snap.vertexColors) {
    mat.vertexColors = snap.vertexColors;
    mat.needsUpdate = true;
  }
  if ("map" in mat && mat.map !== snap.map) {
    mat.map = snap.map;
    mat.needsUpdate = true;
  }
}

function collectStudioTargets(root) {
  skinMaterials = [];
  fabricMaterials = [];
  bustTargets = [];
  cupMeshes = [];
  breastBones = [];
  gluteBones = [];
  root.traverse((ob) => {
    if (ob.isBone) {
      if (!boneRestPos.has(ob)) boneRestPos.set(ob, ob.position.clone());
      if (!boneRestRot.has(ob)) boneRestRot.set(ob, ob.rotation.clone());
      if (/breast|bust|boob|tip/i.test(ob.name)) breastBones.push(ob);
      if (/glute|cheek|hip|butt|booty/i.test(ob.name)) gluteBones.push(ob);
    }
    if (!ob.isMesh) return;
    if (ob.material) snapshotMaterial(ob.material);
    if (ob.material?.name === "fabric") fabricMaterials.push(ob.material);
    else if (ob.material) skinMaterials.push(ob.material);
    if (/bust|chest|boob|breast|cup|glute/i.test(ob.name)) bustTargets.push(ob);
    if (/cup|band|tie|bra|bikini|bottom/i.test(ob.name) || ob.material?.name === "fabric") cupMeshes.push(ob);
  });
}

function computeAutoMotion(mode, t) {
  if (mode === "intimate") {
    const cycle = (t * 2.15) % 1;
    const thrust = cycle < 0.36 ? Math.pow(cycle / 0.36, 1.8) : Math.pow(1 - (cycle - 0.36) / 0.64, 0.72);
    return { x: Math.sin(t * 4.3) * 0.16, y: -(thrust * 0.92) + Math.sin(cycle * Math.PI * 2) * 0.42 };
  }
  if (mode === "run") return { x: Math.sin(t * 7.4) * 0.52, y: Math.abs(Math.sin(t * 14.8)) * -1.05 };
  const fromStudio = getDemoMotion?.(mode, t);
  if (fromStudio && (fromStudio.x || fromStudio.y)) return fromStudio;
  switch (mode) {
    case "walk": return { x: Math.sin(t * 3.1) * 0.28, y: Math.abs(Math.sin(t * 6.2)) * -0.35 };
    case "jog": return { x: Math.sin(t * 4.8) * 0.42, y: Math.abs(Math.sin(t * 9.6)) * -0.72 };
    case "bounce": return { x: 0, y: Math.abs(Math.sin(t * 4.2)) * -0.85 };
    case "sway": return { x: Math.sin(t * 1.7) * 0.45, y: Math.cos(t * 3.4) * 0.14 };
    default: return { x: 0, y: 0 };
  }
}

function applyBustScale(scaleVal) {
  const raw = Math.max(0.1, Math.min(3.5, Number(scaleVal) || 1));
  const s = raw < 1 ? 0.35 + (raw - 0.1) * (0.65 / 0.9) : 1 + Math.pow(raw - 1, 0.52) * 0.32;
  const delta = s - 1, sxyz = 1 + delta * 0.85;
  for (const ob of cupMeshes) ob.visible = true;
  const bones = activeFigure.key === "booty" && gluteBones.length > 0 ? gluteBones : breastBones;
  if (bones.length > 0) {
    for (const bone of bones) {
      const rest = boneRestPos.get(bone);
      if (rest) bone.position.set(rest.x, rest.y - delta * 0.006, rest.z - delta * 0.012);
      bone.scale.set(sxyz, sxyz, sxyz);
    }
    return;
  }
  for (const ob of bustTargets) ob.scale.set(sxyz, sxyz, sxyz);
}

function applyPhysicsSliders(stiffnessVal, dampingVal, gravityVal, couplingVal, bustScale) {
  const stiff = Math.max(0.05, Number(stiffnessVal) || 1);
  const damp = Math.max(0.05, Number(dampingVal) || 1);
  const grav = Number.isFinite(Number(gravityVal)) ? Number(gravityVal) : 1;
  const coup = Number.isFinite(Number(couplingVal)) ? Number(couplingVal) : 1;
  const massFactor = Math.sqrt(Math.max(0.35, bustScale));
  const bootBoost = activeFigure.key === "booty" ? 0.82 : 1;
  setPhysicsTuning({
    stiffness: (stiff / massFactor) * bootBoost,
    damping: (damp * massFactor) * bootBoost,
    gravity: grav,
    coupling: coup,
  });
  if (Array.isArray(springs)) {
    for (const sp of springs) {
      if (!sp) continue;
      if (typeof sp.stiffness === "number") sp.stiffness = stiff * bootBoost;
      if (typeof sp.k === "number") sp.k = stiff * bootBoost;
      if (typeof sp.damping === "number") sp.damping = damp * bootBoost;
      if (typeof sp.c === "number") sp.c = damp * bootBoost;
    }
  }
}

function applyStudioState(next = {}, { syncCamera = false } = {}) {
  Object.assign(studioState, next);
  studioState.bustSize = Math.max(0.1, Math.min(3.5, Number(studioState.bustSize) || 1));
  if ("outfit" in next) figureOutfits[activeFigure.key] = studioState.outfit;
  saveStudioState(studioState);

  if (!studioState.skin || studioState.skin === "native") {
    for (const m of skinMaterials) restoreMaterial(m);
  } else {
    const skin = STUDIO_PRESETS?.skin?.[studioState.skin];
    if (skin && skin.color !== undefined) {
      const isLight = LIGHT_SKINS.has(studioState.skin);
      const targetColor = new THREE.Color().setHex(skin.color, THREE.SRGBColorSpace);
      const sssColor = new THREE.Color().setHex(skin.sheenColor ?? 0xffc6a7, THREE.SRGBColorSpace);
      const sssStrength = THREE.MathUtils.clamp(skin.subsurface ?? 0.48, 0.25, 0.65);

      for (const m of skinMaterials) {
        const snap = materialSnapshot.get(m);
        if (snap?.vertexColors && m.vertexColors !== true) {
          m.vertexColors = true;
          m.needsUpdate = true;
        }
        m.color?.copy(targetColor).multiplyScalar(isLight ? 0.94 : 0.98);
        if (m.emissive) {
          // Subtle subsurface wrap so non-native skins keep the native rim/glow without lifting cleavage shadows.
          m.emissive.copy(sssColor).multiplyScalar(isLight ? 0.14 : 0.1);
          if ("emissiveIntensity" in m) m.emissiveIntensity = (isLight ? 0.045 : 0.032) * sssStrength;
        }
        if ("roughness" in m && skin.roughness !== undefined) {
          m.roughness = THREE.MathUtils.clamp(skin.roughness, 0.45, 0.65);
        }
        if ("sheen" in m) m.sheen = Math.max(snap?.sheen ?? 0.35, isLight ? 0.42 : 0.36);
        if ("sheenRoughness" in m) m.sheenRoughness = isLight ? 0.56 : 0.52;
        if (m.sheenColor && skin.sheenColor !== undefined) {
          m.sheenColor.copy(sssColor).multiplyScalar(0.88);
        }
      }
    }
  }

  if (!studioState.outfit || studioState.outfit === "default") {
    for (const m of fabricMaterials) restoreMaterial(m);
  } else {
    for (const m of fabricMaterials) {
      restoreMaterial(m);
      applyOutfitMaterial(m, studioState.outfit);
    }
  }

  if (ornaments) ornaments.visible = false;

  applyBustScale(studioState.bustSize);
  applyPhysicsSliders(studioState.stiffness, studioState.damping, studioState.gravity, studioState.coupling, studioState.bustSize);

  const light = STUDIO_PRESETS?.lighting?.[studioState.lighting];
  if (light) {
    document.body.classList.toggle("filtered", studioState.lighting === "neon");
    const lightScale = LIGHT_SKINS.has(studioState.skin) ? 0.94 : 1;
    setLighting({
      keyHex: 0xfff2ea,
      keyIntensity: (light.key ?? 3.15) * lightScale,
      rimHex: 0xffded7,
      rimIntensity: (light.rim ?? 2.35) * lightScale,
      envIntensity: light.env ?? 0.28,
      exposure: (light.exposure ?? 1.1) * (LIGHT_SKINS.has(studioState.skin) ? 0.97 : 1),
    });
  } else {
    document.body.classList.remove("filtered");
    setBackdrop();
  }

  const camView = VALID_VIEWS.has(studioState.cameraView) ? studioState.cameraView : "front";
  if (syncCamera || camView !== lastAppliedCameraView) {
    lastAppliedCameraView = camView;
    const bustForFrame = activeFigure.key === "booty" ? 1.2 : 1.0;
    setCameraPreset(camView, bustForFrame);
  }
}

function updateBootyFallbackJiggle(dt) {
  if (activeFigure.key !== "booty" || gluteBones.length > 0) return;
  if (bootyPulseAmp > 0.0005) {
    bootyPulsePhase += dt * 11.5;
    bootyPulseAmp *= Math.exp(-dt * 4.2);
  } else {
    bootyPulseAmp = 0;
  }
  const wave = Math.sin(bootyPulsePhase) * bootyPulseAmp;
  const idleBreath = Math.sin(studioTime * 1.6) * 0.003;
  for (let i = 0; i < bustTargets.length; i++) {
    const ob = bustTargets[i];
    const side = i % 2 === 0 ? 1 : -1;
    ob.position.y = (wave * 0.012) + idleBreath;
    ob.rotation.x = wave * 0.045 * side;
  }
}

async function loadFigure(fig) {
  if (modelCache.has(fig.file)) return modelCache.get(fig.file);
  const gltf = await new GLTFLoader().loadAsync(fig.file, (progress) =>
    showLoading(progress.total > 0 ? progress.loaded / progress.total : 0));
  gltf.scene.traverse((ob) => {
    if (!ob.isMesh) return;
    ob.material = materialFor(ob);
    ob.castShadow = ob.receiveShadow = true;
    ob.frustumCulled = false;
  });
  modelCache.set(fig.file, gltf.scene);
  return gltf.scene;
}

async function showFigure(fig) {
  if (switching) return;
  switching = true;
  if (turnBtn) turnBtn.disabled = true;
  try {
    const model = await loadFigure(fig);
    if (activeModel && activeModel !== model) scene.remove(activeModel);
    activeModel = model;
    activeFigure = fig;
    lastAppliedCameraView = null;
    studioState.outfit = figureOutfits[fig.key] ?? "default";
    scene.add(activeModel);
    activeModel.updateMatrixWorld(true);
    attach(activeModel);
    collectStudioTargets(activeModel);
    if (ornaments) ornaments.visible = false;
    applyStudioState(studioState, { syncCamera: true });
    pulseSprings(0, -0.26);
    bootyPulseAmp = fig.key === "booty" ? 0.55 : 0;
    if (nameEl) nameEl.textContent = `${fig.name} Boink Simulator`;
    document.title = `Booboink: ${fig.name} Boink Simulator`;
    if (turnBtn) {
      turnBtn.lastElementChild.textContent = fig.nextName;
      turnBtn.disabled = !hasBooty;
    }
    modes?.enableLooks(activeModel);
    showLoading(1);
  } catch (err) {
    if (fig.key === "booty") {
      hasBooty = false;
      if (turnBtn) turnBtn.hidden = true;
      switching = false;
      await showFigure(FIGURES[0]);
      return;
    }
    console.error(err);
    loadFailed();
  } finally {
    switching = false;
  }
}

turnBtn?.addEventListener("click", () => {
  const next = activeFigure.key === "boobies" ? FIGURES[1] : FIGURES[0];
  showFigure(next);
});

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

showFigure(FIGURES[0]).then(() => {
  const lookBtn = document.getElementById("look");
  if (lookBtn) lookBtn.disabled = false;
  import("./modes.js").then((module) => {
    modes = module;
    if (activeModel) modes.enableLooks(activeModel);
    requestAnimationFrame(() => setCameraPreset(studioState.cameraView, activeFigure.key === "booty" ? 1.2 : 1.0));
  }).catch((error) => console.warn("Extra looks unavailable", error));
});

onBoink((hard, speed) => {
  modes?.flash(hard);
  addBoink();
  playBoink(speed);
  if (activeFigure.key === "booty") bootyPulseAmp = Math.min(1.2, bootyPulseAmp + (hard ? 0.85 : 0.5));
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(HAPTIC_MS);
});

onJiggle((amount) => {
  addJiggle(amount);
  if (activeFigure.key === "booty") bootyPulseAmp = Math.min(1.2, bootyPulseAmp + 0.18);
});

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const elapsed = Math.max(0, (now - last) / 1000), dt = Math.min(elapsed, MAX_FRAME_S);
  last = now;
  advance(dt);
  if (ornaments) ornaments.visible = false;
  if (CHRISTMAS && ornaments?.parent && ornaments.visible) {
    const strike = swingBell(dt);
    if (strike) ringBell(strike);
  }
  easeZoom(dt);
  modes?.updateLook(elapsed);
  studioTime += dt;
  const demo = computeAutoMotion(studioState.motion, studioTime);
  const scale = studioState.motion === "off" ? 10 : 18;
  if (demo.x || demo.y) pulseSprings(demo.x * dt * scale, demo.y * dt * scale);
  updateBootyFallbackJiggle(dt);
  renderer.render(scene, camera);
  countFrame();
});