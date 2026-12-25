import { getOutfitTexture } from "./outfit-textures.js";

const STORAGE_KEY = "booboink_studio_v1";

export const STUDIO_PRESETS = {
  skin: {
    porcelain: { label: "Porcelain", color: 0xf6dfd5, roughness: 0.56, subsurface: 0.55 },
    fair: { label: "Fair", color: 0xecc4b2, roughness: 0.58, subsurface: 0.52 },
    warm: { label: "Warm", color: 0xd8a388, roughness: 0.6, subsurface: 0.48 },
    olive: { label: "Olive", color: 0xb68365, roughness: 0.62, subsurface: 0.44 },
    deep: { label: "Deep", color: 0x6c4736, roughness: 0.64, subsurface: 0.4 },
  },
  outfit: {
    crop_geo: { label: "Geo Crop Top", fabricHex: 0xffffff, roughness: 0.48, sheen: 0.45, showOrnaments: false },
    default: { label: "Santa Bikini", fabricHex: 0xb81d2d, roughness: 0.72, sheen: 0.65, showOrnaments: true },
    vinyl: { label: "Black Vinyl", fabricHex: 0xffffff, roughness: 0.16, sheen: 0.25, showOrnaments: false },
    casual_tee: { label: "Casual Tee", fabricHex: 0xffffff, roughness: 0.85, sheen: 0.25, showOrnaments: false },
  },
  physics: {
    realistic: { label: "Realistic", stiffness: 1.0, damping: 1.0, gravity: 1.0 },
    bouncy: { label: "Bouncy", stiffness: 0.7, damping: 0.55, gravity: 1.0 },
    zero_g: { label: "Zero-G", stiffness: 0.45, damping: 0.4, gravity: 0.05 },
    underwater: { label: "Underwater", stiffness: 0.6, damping: 1.85, gravity: 0.35 },
  },
  lighting: {
    studio: { label: "studio", bg: "#1c161d", key: 2.3, rim: 1.2, env: 0.9 },
    sunset: { label: "sunset", bg: "#2b171e", key: 2.6, rim: 1.5, env: 0.8 },
    neon: { label: "neon", bg: "#121528", key: 2.1, rim: 2.2, env: 1.1 },
    candle: { label: "candle", bg: "#1e140e", key: 1.9, rim: 0.8, env: 0.65 },
  },
  camera: {
    front: { label: "Front", pos: [0, -0.58, 0.02], target: [0, 0, 0.01] },
    three_quarter: { label: "3/4", pos: [0.34, -0.49, 0.06], target: [0, 0, 0.01] },
    closeup: { label: "Close-up", pos: [0, -0.38, 0.02], target: [0, 0, 0.02] },
    top_down: { label: "Top-down", pos: [0, -0.34, 0.44], target: [0, 0, -0.01] },
  },
};

export const STUDIO_DEFAULTS = {
  skin: "fair",
  bustSize: 1.0,
  outfit: "crop_geo",
  physicsPreset: "realistic",
  stiffness: 1.0,
  damping: 1.0,
  gravity: 1.0,
  motion: "off",
  lighting: "studio",
  cameraView: "front",
  muted: false,
};

export function loadStudioState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return { ...STUDIO_DEFAULTS, ...(raw ? JSON.parse(raw) : {}) };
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
  if (!material) return;
  const cfg = STUDIO_PRESETS.outfit[outfitKey] ?? STUDIO_PRESETS.outfit.default;
  const tex = getOutfitTexture(outfitKey);

  material.color.setHex(cfg.fabricHex);
  material.map = tex;
  if ("roughness" in material) material.roughness = cfg.roughness;
  if ("sheen" in material) material.sheen = cfg.sheen;
  material.needsUpdate = true;
}