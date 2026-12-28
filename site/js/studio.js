import { getOutfitTexture } from "./outfit-textures.js";

const STORAGE_KEY = "booboink_studio_v2";

export const STUDIO_PRESETS = {
  skin: {
    native: { label: "Native", color: 0xa56a55, roughness: 0.5, sheenColor: 0xffc6a7, subsurface: 0.55 },
    ivory: { label: "Ivory", color: 0xf4dcd1, roughness: 0.52, sheenColor: 0xffe4d8, subsurface: 0.56 },
    porcelain: { label: "Porcelain", color: 0xedd0c2, roughness: 0.52, sheenColor: 0xffdfd2, subsurface: 0.56 },
    peach: { label: "Peach", color: 0xe7c1ae, roughness: 0.53, sheenColor: 0xffd5c2, subsurface: 0.55 },
    fair: { label: "Fair", color: 0xdfb6a3, roughness: 0.53, sheenColor: 0xffceba, subsurface: 0.54 },
    studio_2: { label: "Studio 2", color: 0xd3a38f, roughness: 0.53, sheenColor: 0xffc9b3, subsurface: 0.53 },
    golden: { label: "Golden", color: 0xcb967c, roughness: 0.54, sheenColor: 0xf8c6ad, subsurface: 0.52 },
    warm: { label: "Warm", color: 0xc28b71, roughness: 0.55, sheenColor: 0xf5bfa5, subsurface: 0.5 },
    honey: { label: "Honey", color: 0xb27d5f, roughness: 0.56, sheenColor: 0xebb99d, subsurface: 0.48 },
    olive: { label: "Olive", color: 0xa37356, roughness: 0.57, sheenColor: 0xe2b294, subsurface: 0.47 },
    tan: { label: "Tan", color: 0x895b42, roughness: 0.57, sheenColor: 0xcf9a7d, subsurface: 0.45 },
    bronze: { label: "Bronze", color: 0x7a503a, roughness: 0.58, sheenColor: 0xc28d72, subsurface: 0.44 },
    caramel: { label: "Caramel", color: 0x6f4733, roughness: 0.58, sheenColor: 0xb58066, subsurface: 0.43 },
    mahogany: { label: "Mahogany", color: 0x543426, roughness: 0.59, sheenColor: 0x996954, subsurface: 0.41 },
    deep: { label: "Deep", color: 0x3b241b, roughness: 0.61, sheenColor: 0x7a5242, subsurface: 0.39 },
    espresso: { label: "Espresso", color: 0x2b1914, roughness: 0.62, sheenColor: 0x664438, subsurface: 0.37 },
  },
  outfit: {
    default: { label: "Classic Bikini", fabricHex: 0xa00821, roughness: 0.61, metalness: 0.0, sheen: 0.68, showOrnaments: false },
    crop_geo: { label: "Geo Crop Top", fabricHex: 0xffffff, roughness: 0.48, metalness: 0.08, sheen: 0.45, showOrnaments: false },
    santa_plain: { label: "Crimson Bikini", fabricHex: 0xb81d2d, roughness: 0.56, metalness: 0.0, sheen: 0.25, showOrnaments: false },
    velvet_wine: { label: "Velvet Wine", fabricHex: 0x6b1429, roughness: 0.78, metalness: 0.0, sheen: 0.85, showOrnaments: false },
    lacy_black: { label: "Lacy Black Bra", fabricHex: 0x1a151d, roughness: 0.66, metalness: 0.0, sheen: 0.45, showOrnaments: false },
    midnight_lace: { label: "Midnight Lace", fabricHex: 0x1b2238, roughness: 0.64, metalness: 0.04, sheen: 0.52, showOrnaments: false },
    white_bra: { label: "White Bra", fabricHex: 0xf4eff4, roughness: 0.48, metalness: 0.0, sheen: 0.55, showOrnaments: false },
    ivory_satin: { label: "Ivory Satin", fabricHex: 0xf3e7dc, roughness: 0.22, metalness: 0.06, sheen: 0.78, showOrnaments: false },
    silk_cami: { label: "Silk Cami", fabricHex: 0xd9a7b0, roughness: 0.24, metalness: 0.05, sheen: 0.75, showOrnaments: false },
    blush_mesh: { label: "Blush Mesh", fabricHex: 0xe3b3bc, roughness: 0.58, metalness: 0.0, sheen: 0.42, showOrnaments: false },
    sporty_racer: { label: "Sporty Racer", fabricHex: 0x243b55, roughness: 0.56, metalness: 0.0, sheen: 0.25, showOrnaments: false },
    denim_crop: { label: "Denim Crop", fabricHex: 0x3b5978, roughness: 0.76, metalness: 0.0, sheen: 0.2, showOrnaments: false },
    vinyl: { label: "Black Vinyl", fabricHex: 0x16161d, roughness: 0.16, metalness: 0.25, sheen: 0.25, showOrnaments: false },
    noir_latex: { label: "Noir Latex", fabricHex: 0x100f14, roughness: 0.1, metalness: 0.35, sheen: 0.18, showOrnaments: false },
    casual_tee: { label: "Casual Tee", fabricHex: 0xffffff, roughness: 0.85, metalness: 0.0, sheen: 0.25, showOrnaments: false },
  },
  physics: {
    realistic: { label: "Realistic", stiffness: 1.0, damping: 1.0, gravity: 1.0, coupling: 1.0 },
    bouncy: { label: "Bouncy", stiffness: 0.7, damping: 0.55, gravity: 1.0, coupling: 0.85 },
    floaty: { label: "Floaty", stiffness: 0.55, damping: 0.65, gravity: 0.25, coupling: 0.65 },
    springy: { label: "Springy", stiffness: 1.45, damping: 0.45, gravity: 1.15, coupling: 1.1 },
    heavy: { label: "Heavy", stiffness: 0.85, damping: 1.45, gravity: 1.55, coupling: 1.25 },
    gelatinous: { label: "Gelatinous", stiffness: 0.35, damping: 0.32, gravity: 0.75, coupling: 1.4 },
    zero_g: { label: "Zero-G", stiffness: 0.45, damping: 0.4, gravity: 0.05, coupling: 0.5 },
    underwater: { label: "Underwater", stiffness: 0.6, damping: 1.85, gravity: 0.35, coupling: 1.2 },
  },
  lighting: {
    studio: { label: "studio", bg: "#1c161d", key: 3.15, rim: 2.35, env: 0.28, exposure: 1.1 },
    studio_2: { label: "studio 2", bg: "#24131c", key: 2.95, rim: 2.25, env: 0.28, exposure: 1.09 },
    bedroom: { label: "bedroom", bg: "#24121b", key: 2.25, rim: 1.55, env: 0.24, exposure: 0.96 },
    nightlight: { label: "nightlight", bg: "#11090e", key: 1.4, rim: 0.95, env: 0.18, exposure: 0.82 },
    moonlight: { label: "moonlight", bg: "#0a101d", key: 1.6, rim: 2.0, env: 0.22, exposure: 0.9 },
    sunset: { label: "sunset", bg: "#2b171e", key: 2.8, rim: 1.9, env: 0.25, exposure: 1.04 },
    neon: { label: "neon", bg: "#121528", key: 2.5, rim: 2.9, env: 0.32, exposure: 1.12 },
  },
  camera: {
    front: { label: "Front", pos: [0, -0.58, 0.02], target: [0, 0, 0.01] },
    three_quarter: { label: "3/4", pos: [0.34, -0.49, 0.06], target: [0, 0, 0.01] },
    closeup: { label: "Close-up", pos: [0, -0.38, 0.02], target: [0, 0, 0.02] },
    top_down: { label: "Top-down", pos: [0, -0.34, 0.44], target: [0, 0, -0.01] },
  },
};

export const STUDIO_DEFAULTS = {
  skin: "native",
  bustSize: 1.0,
  outfit: "default",
  physicsPreset: "realistic",
  stiffness: 1.0,
  damping: 1.0,
  gravity: 1.0,
  coupling: 1.0,
  motion: "off",
  lighting: "studio",
  cameraView: "front",
  muted: false,
};

export function loadStudioState() {
  try {
    localStorage.removeItem("booboink_studio_v1");
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed.outfit === "crop_geo") parsed.outfit = "default";
    return { ...STUDIO_DEFAULTS, ...parsed };
  } catch {
    return { ...STUDIO_DEFAULTS };
  }
}

export function saveStudioState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function getDemoMotion(mode, timeSec = 0) {
  switch (mode) {
    case "off": {
      const breath = Math.sin(timeSec * 1.45) * 0.045;
      const sway = Math.sin(timeSec * 0.72) * 0.022;
      return { x: sway, y: breath, z: 0 };
    }
    case "walk": {
      const p = timeSec * 4.2;
      return { x: Math.sin(p) * 0.012, y: Math.sin(p * 2) * 0.005, z: Math.abs(Math.sin(p)) * 0.014 };
    }
    case "jog": {
      const p = timeSec * 6.8;
      return { x: Math.sin(p) * 0.018, y: Math.sin(p * 2) * 0.009, z: Math.abs(Math.sin(p)) * 0.028 };
    }
    case "jump": {
      const p = (timeSec * 1.45) % 1;
      const arc = p < 0.55 ? Math.sin((p / 0.55) * Math.PI) : 0;
      return { x: 0, y: 0, z: arc * 0.045 };
    }
    case "sway": {
      const p = timeSec * 1.8;
      return { x: Math.sin(p) * 0.024, y: Math.cos(p) * 0.006, z: Math.sin(p * 2) * 0.004 };
    }
    default:
      return { x: 0, y: 0, z: 0 };
  }
}

export function exportCardSnapshot(rendererOrCanvas, filename = "booboink-studio.png") {
  const canvas = rendererOrCanvas?.domElement ?? rendererOrCanvas;
  if (!canvas || typeof canvas.toDataURL !== "function") return;
  try {
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch {
    // ignore tainted canvas or blocked download
  }
}

export function createStudioController({ applyState, snapshot, toggleMute }) {
  const state = loadStudioState();
  const api = {
    state,
    presets: STUDIO_PRESETS,
    apply(patch = {}) {
      Object.assign(state, patch);
      saveStudioState(state);
      applyState(state);
    },
    snapshot: snapshot ?? (() => {}),
    toggleMute: toggleMute ?? (() => {
      state.muted = !state.muted;
      saveStudioState(state);
    }),
  };
  window.__booboinkStudio = api;
  return api;
}

export function applyOutfitMaterial(material, outfitKey) {
  if (!material || !outfitKey || outfitKey === "default") return;
  const cfg = STUDIO_PRESETS.outfit[outfitKey];
  if (!cfg) return;
  const tex = getOutfitTexture(outfitKey) ?? null;
  material.emissive?.setHex(0x000000);
  material.color?.setHex(cfg.fabricHex);
  material.map = tex;
  if ("roughness" in material) material.roughness = cfg.roughness;
  if ("metalness" in material) material.metalness = cfg.metalness ?? 0;
  if ("sheen" in material) material.sheen = cfg.sheen;
  material.needsUpdate = true;
}