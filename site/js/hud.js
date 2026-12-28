// The chips, the hint line and the loading bar: frame counter, zoom and full screen buttons, privacy card,
// ?debug sensor readout.
import { sensor } from "./input.js";
import { LITE, OFF, lowerQuality, quality, qualityPinned, renderer, zoomBy } from "./stage.js";

const ZOOM_STEP = 1.3, WHEEL_GAIN = 0.001, NO_SENSOR_AFTER_MS = 4000;
const SLOW_FPS = 20, CRAWL_FPS = 8, SLOW_SECONDS = 3, SETTLE_MS = 3000, RELOAD_AFTER_MS = 1500;
const DEBUG = location.search.includes("debug");

const hint = document.getElementById("hint"), fps = document.getElementById("fps");
const card = document.getElementById("card"), loading = document.getElementById("loading");
let frames = 0, seenEvents = 0, judgeFrom = Infinity, slowFor = 0, lost = 0;

export function countFrame() {
  frames++;
}

export function showLoading(fraction) {
  loading.firstElementChild.style.width = `${Math.min(fraction, 1) * 100}%`;
  loading.classList.toggle("done", fraction >= 1);
  if (fraction >= 1 && judgeFrom === Infinity) judgeFrom = performance.now() + SETTLE_MS;
}

export function loadFailed() {
  loading.classList.add("done");
  hint.style.opacity = 1;
  hint.textContent = "The model did not load. Reload the page.";
}

document.getElementById("in").addEventListener("click", () => zoomBy(ZOOM_STEP));
document.getElementById("out").addEventListener("click", () => zoomBy(1 / ZOOM_STEP));
addEventListener("wheel", (e) => zoomBy(Math.exp(-e.deltaY * WHEEL_GAIN)), { passive: true });
document.getElementById("full").addEventListener("click", () => document.documentElement.requestFullscreen?.());

const rotate = document.getElementById("rotate");
rotate.hidden = !screen.orientation?.lock || !matchMedia("(pointer: coarse)").matches;
rotate.addEventListener("click", () => {
  const turned = screen.orientation.type.startsWith("landscape");
  screen.orientation.lock(turned ? "portrait" : "landscape").catch(() => { rotate.hidden = true; });
});
document.getElementById("privacy").addEventListener("click", () => card.showModal());
card.addEventListener("click", (e) => {
  if (e.target === card) card.close();
});

addEventListener("pointerdown", (e) => {
  if (!DEBUG && !e.target.closest?.("button, a")) hint.style.opacity = 0;
});

function goLite(why) {
  if (qualityPinned) return false;
  hint.style.opacity = 1;
  hint.textContent = why;
  const lighter = new URLSearchParams(location.search);
  lighter.set("lite", "");
  setTimeout(() => location.replace(`?${lighter}`), RELOAD_AFTER_MS);
  return true;
}

renderer.domElement.addEventListener("webglcontextlost", () => {
  lost++;
  if (goLite("The graphics stopped. Starting again with a lighter picture.")) return;
  hint.style.opacity = 1;
  hint.textContent = "The graphics stopped. Reload the page.";
});

const gl = renderer.getContext(), named = gl.getExtension("WEBGL_debug_renderer_info");
const gpu = named ? gl.getParameter(named.UNMASKED_RENDERER_WEBGL) : "unnamed gpu";
if (gl.isContextLost()) {
  lost++;
  loading.hidden = true;
  hint.style.opacity = 1;
  hint.textContent = "The graphics did not start. Close the browser fully, then open the page again.";
}

setInterval(() => {
  const rate = sensor.good - seenEvents, felt = sensor.felt, shown = frames;
  seenEvents = sensor.good;
  fps.textContent = `${shown} fps`;
  frames = 0;
  if (performance.now() > judgeFrom && document.visibilityState === "visible") {
    slowFor = shown < SLOW_FPS ? slowFor + 1 : 0;
    if (slowFor >= SLOW_SECONDS) {
      slowFor = 0;
      if (!lowerQuality(shown < CRAWL_FPS) && goLite("Too slow here. Starting again with a lighter picture.")) {
        judgeFrom = Infinity;
      }
    }
  }
  if (DEBUG) {
    const canvas = renderer.domElement, drawn = renderer.info.render;
    hint.style.opacity = 1;
    hint.textContent = `https ${isSecureContext} | permission ${sensor.permission} | events ${sensor.raw} raw, `
      + `${rate}/s good | x ${felt.x.toFixed(1)} y ${felt.y.toFixed(1)} z ${felt.z.toFixed(1)} | quality ${quality}`
      + `${LITE ? " lite" : qualityPinned ? " held" : ""} | ${canvas.width}x${canvas.height} | `
      + `${drawn.triangles} triangles in ${drawn.calls} calls | graphics lost ${lost} | `
      + `off ${[...OFF].join(",") || "nothing"} | ${gpu}`;
  } else if (lost > 0) {
    // keep lost-context notice
  } else if (performance.now() > NO_SENSOR_AFTER_MS && sensor.good === 0 && matchMedia("(pointer: coarse)").matches) {
    hint.style.opacity = 1;
    hint.textContent = "No motion sensor data. Drag instead.";
  }
}, 1000);

const drawer = document.getElementById("studio-drawer");
const lookBtn = document.getElementById("look");
const viewsBar = document.getElementById("views");
const turnBtn = document.getElementById("turn");
if (lookBtn) lookBtn.hidden = true;

let studioBtn = document.getElementById("studio-open");
if (!studioBtn) {
  studioBtn = document.createElement("button");
  studioBtn.id = "studio-open";
  studioBtn.type = "button";
  studioBtn.className = "chip";
  studioBtn.textContent = "Studio";
  if (viewsBar && turnBtn) {
    viewsBar.insertBefore(studioBtn, turnBtn);
  } else if (viewsBar) {
    viewsBar.appendChild(studioBtn);
  } else {
    document.body.appendChild(studioBtn);
  }
}

function toggleDrawer(force) {
  if (!drawer) return;
  drawer.hidden = typeof force === "boolean" ? !force : !drawer.hidden;
}

studioBtn.addEventListener("click", () => toggleDrawer());
document.getElementById("studio-close")?.addEventListener("click", () => toggleDrawer(false));

addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (e.key.toLowerCase() === "s") {
    e.preventDefault();
    toggleDrawer();
  }
});

import "./studio-ui.js";