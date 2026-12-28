// The stage: renderer, lights, and a camera that frames the figure and zooms.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const CHRISTMAS = false;
const TARGET = new THREE.Vector3(0, 0.012, 0.09), CAMERA_RAISE = 0.02, FIT_W = 0.35, FIT_H = 0.25, FOV = 18;
export const FADE_W = 0.315;
const FADE_H = 0.143, ZOOM_MAX = 3, ZOOM_EASE = 10;
const SENSOR_WIDTH = 320;
const KEY = { color: 0xfff2ea, intensity: 3.15, from: [-1.3, 1.15, 0.98] };
const FILL = { color: 0xdee8ff, intensity: 0.32, from: [0.9, 0.28, 1.0] };
const RIM = { color: 0xffded7, intensity: 2.35, from: [1.15, 0.5, -1.05] };
const AMBIENT = { sky: 0xfff4ec, ground: 0xb4767c, intensity: 0.42 };
const SHADOW = { size: 1024, bias: -0.0004, normalBias: 0.0017, intensity: 0.75, radius: 4 };
const WARM_BACKDROP =
  "radial-gradient(ellipse 78% 72% at 50% 46%, transparent 38%, #180b14bb 100%), " +
  "radial-gradient(ellipse 72% 54% at 65% 40%, #b28483 0%, transparent 78%), " +
  "linear-gradient(155deg, #754a56, #52333f 55%, #301e2a)";

const QUALITY = [
  { pixelRatio: 1.5, shadows: true },
  { pixelRatio: 1, shadows: true },
  { pixelRatio: 1, shadows: false },
  { pixelRatio: 0.75, shadows: false },
];
export const LOWEST_QUALITY = QUALITY.length - 1;
const params = new URLSearchParams(location.search);
export const LITE = params.has("lite");
const asked = LITE ? LOWEST_QUALITY : params.get("quality");
export const qualityPinned = asked !== null;
export let quality = qualityPinned ? THREE.MathUtils.clamp(Math.round(Number(asked)) || 0, 0, LOWEST_QUALITY) : 0;
export const OFF = new Set((params.get("off") ?? "").split(",").filter(Boolean));

export const renderer = new THREE.WebGLRenderer({ antialias: !LITE && !OFF.has("aa"), alpha: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(0x000000, 0);
document.body.prepend(renderer.domElement);

export const scene = new THREE.Scene();
if (!OFF.has("env")) {
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
}
scene.environmentIntensity = 0.28;
export const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 10);

function light({ color, intensity, from }) {
  const lamp = new THREE.DirectionalLight(color, intensity);
  lamp.position.set(...from).add(TARGET);
  lamp.target.position.copy(TARGET);
  scene.add(lamp, lamp.target);
  return lamp;
}
const key = light(KEY);
const rimLight = light(RIM);
key.shadow.mapSize.set(SHADOW.size, SHADOW.size);
Object.assign(key.shadow, { bias: SHADOW.bias, normalBias: SHADOW.normalBias, intensity: SHADOW.intensity, radius: SHADOW.radius });
Object.assign(key.shadow.camera, { left: -0.25, right: 0.25, top: 0.25, bottom: -0.25, near: 0.5, far: 3 });
const fillLight = light(FILL);
const hemiLight = new THREE.HemisphereLight(AMBIENT.sky, AMBIENT.ground, AMBIENT.intensity);
scene.add(hemiLight);

let thermal = false;
function applyQuality() {
  const sample = thermal ? SENSOR_WIDTH / Math.min(innerWidth, innerHeight * FIT_W / FIT_H) : Infinity;
  const ratio = Math.min(devicePixelRatio, QUALITY[quality].pixelRatio, sample);
  renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio);
  key.castShadow = QUALITY[quality].shadows;
}

export function thermalCamera(enabled) {
  if (thermal === enabled) return;
  thermal = enabled;
  resize();
}

export function lowerQuality(toLowest) {
  if (qualityPinned || quality === LOWEST_QUALITY) return false;
  quality = toLowest ? LOWEST_QUALITY : quality + 1;
  applyQuality();
  frame();
  return true;
}

export let metresPerPixel = 0.001;
export const fade = { value: new THREE.Vector4() };
let zoom = 1, zoomGoal = 1;
let camOffset = new THREE.Vector3(0, CAMERA_RAISE, 0);
let camTargetOffset = new THREE.Vector3(0, 0, 0);
let camDistScale = 1;

export function setCameraPreset(view = "front", bustScale = 1) {
  const pull = THREE.MathUtils.clamp(1 + (bustScale - 1) * 0.28, 0.75, 1.65);
  if (view === "three_quarter") {
    camOffset.set(0.34 * pull, 0.07, 0.04);
    camTargetOffset.set(0, 0.01, 0);
    camDistScale = 1.02 * pull;
  } else if (view === "left_side") {
    camOffset.set(-0.78 * pull, 0.05, -0.36);
    camTargetOffset.set(0, 0.01, -0.02);
    camDistScale = 1.18 * pull;
  } else if (view === "right_side") {
    camOffset.set(0.78 * pull, 0.05, -0.36);
    camTargetOffset.set(0, 0.01, -0.02);
    camDistScale = 1.18 * pull;
  } else if (view === "closeup") {
    camOffset.set(0, 0.025, 0);
    camTargetOffset.set(0, 0.015, 0);
    camDistScale = 0.72 * pull;
  } else if (view === "top_down") {
    camOffset.set(0, 0.46 * pull, 0.06);
    camTargetOffset.set(0, 0.01, 0);
    camDistScale = 1.04 * pull;
  } else if (view === "bottom_up") {
    camOffset.set(0.06 * pull, -0.52 * pull, 0.14);
    camTargetOffset.set(0, 0.035, 0);
    camDistScale = 1.08 * pull;
  } else {
    camOffset.set(0, CAMERA_RAISE, 0);
    camTargetOffset.set(0, 0, 0);
    camDistScale = pull;
  }
  frame();
}

function frame() {
  const h = innerHeight, wide = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), t = wide / zoom;
  camera.aspect = innerWidth / h;
  const d = Math.max(FIT_H / 2 / wide, FIT_W / 2 / (wide * camera.aspect)) * camDistScale;
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(t));
  const lookAtPos = TARGET.clone().add(camTargetOffset);
  camera.position.set(lookAtPos.x + camOffset.x, lookAtPos.y + camOffset.y, TARGET.z + d + camOffset.z);
  camera.lookAt(lookAtPos);
  camera.updateProjectionMatrix();
  metresPerPixel = 2 * d * t / h;
  const reach = renderer.getPixelRatio() / metresPerPixel;
  fade.value.set(innerWidth * renderer.getPixelRatio() / 2, h * renderer.getPixelRatio() / 2, FADE_W * reach, FADE_H * reach);
}

function resize() {
  applyQuality();
  frame();
}
addEventListener("resize", resize);
resize();

export function zoomBy(factor) {
  zoomGoal = THREE.MathUtils.clamp(zoomGoal * factor, 1, ZOOM_MAX);
}

export function easeZoom(dt) {
  if (Math.abs(zoomGoal - zoom) <= 1e-4) return;
  zoom += (zoomGoal - zoom) * Math.min(1, dt * ZOOM_EASE);
  frame();
}

export function setBackdrop(cssValue) {
  const value = cssValue && cssValue.includes("gradient") ? cssValue : WARM_BACKDROP;
  document.body.style.setProperty("--backdrop", value);
  document.body.style.background = value;
  renderer.setClearColor(0x000000, 0);
}

export function setLighting({ keyHex, keyIntensity, rimHex, rimIntensity, exposure, envIntensity }) {
  if (keyHex !== undefined) key.color.setHex(keyHex);
  if (keyIntensity !== undefined) key.intensity = keyIntensity;
  if (rimHex !== undefined) rimLight.color.setHex(rimHex);
  if (rimIntensity !== undefined) rimLight.intensity = rimIntensity;
  if (envIntensity !== undefined) scene.environmentIntensity = envIntensity;
  fillLight.intensity = FILL.intensity;
  hemiLight.intensity = AMBIENT.intensity;
  renderer.toneMappingExposure = exposure ?? 1.1;
}