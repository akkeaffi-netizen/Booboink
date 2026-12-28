import * as THREE from "three";
import { ornaments, swingBell } from "./christmas.js";
import { enableHeat } from "./heat.js";
import { surface } from "./look.js";
import { CHRISTMAS, fade, thermalCamera } from "./stage.js";

const LOOKS = [["STUDIO", "Studio", ""]];
const MODE = Object.fromEntries(LOOKS.map(([name], i) => [name, i]));
const button = document.getElementById("look"), parts = [];
const uniforms = {
  uFade: fade, uMode: { value: MODE.STUDIO }, uTime: { value: 0 },
  uSpeed: { value: new THREE.Vector2() }, uFlash: { value: 0 }, uMotion: { value: 0 },
};

export function enableLooks(model) {
  parts.length = 0;
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    parts.push({ mesh, surface: surface(mesh), geometry: mesh.geometry, studio: mesh.material });
  });
  show(MODE.STUDIO);
  if (button) button.hidden = true;
}

function show(mode) {
  const safeMode = mode in LOOKS ? mode : MODE.STUDIO;
  const [, name, glow] = LOOKS[safeMode];
  if (ornaments) {
    ornaments.visible = CHRISTMAS;
    if (CHRISTMAS && ornaments.parent) swingBell(0);
  }
  uniforms.uMode.value = MODE.STUDIO;
  uniforms.uFlash.value = 0;
  uniforms.uMotion.value = 0;
  uniforms.uSpeed.value.set(0, 0);
  thermalCamera(false);
  enableHeat(false, false);
  for (const part of parts) {
    const { mesh, geometry, studio } = part;
    mesh.geometry = geometry;
    mesh.material = studio;
    mesh.castShadow = mesh.receiveShadow = true;
  }
  document.body.style.setProperty("--glow", glow);
  document.body.classList.remove("filtered");
  if (button?.querySelector("span")) button.querySelector("span").textContent = name;
  if (button) {
    button.disabled = true;
    button.hidden = true;
  }
}

export function getLookMode() {
  return MODE.STUDIO;
}

export function setLookMode() {
  show(MODE.STUDIO);
}

export function flash() {}

export function updateLook() {}