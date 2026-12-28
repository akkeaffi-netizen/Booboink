// Renders the tinted STUDIO SETTINGS card and wires presets, sliders, and synced audio mute.
const STYLE_ID = "booboink-studio-ui-style";
const STORAGE_KEY = "booboink_studio_v2";

const SKIN_SWATCHES = {
  native: { label: "Native", color: "#a56a55" },
  porcelain: { label: "Porcelain", color: "#edd0c2" },
  fair: { label: "Fair", color: "#dfb6a3" },
  studio_2: { label: "Studio 2", color: "#d3a38f" },
  warm: { label: "Warm", color: "#c28b71" },
  olive: { label: "Olive", color: "#a37356" },
  tan: { label: "Tan", color: "#895b42" },
  caramel: { label: "Caramel", color: "#6f4733" },
  deep: { label: "Deep", color: "#3b241b" },
};

const OUTFIT_BUTTONS = {
  default: { label: "Classic Bikini" },
  crop_geo: { label: "Geo Top" },
  santa_plain: { label: "Crimson Bikini" },
  velvet_wine: { label: "Velvet Wine" },
  lacy_black: { label: "Lacy Black Bra" },
  midnight_lace: { label: "Midnight Lace" },
  white_bra: { label: "White Bra" },
  ivory_satin: { label: "Ivory Satin" },
  silk_cami: { label: "Silk Cami" },
  blush_mesh: { label: "Blush Mesh" },
  sporty_racer: { label: "Sporty Racer" },
  denim_crop: { label: "Denim Crop" },
  vinyl: { label: "Black Vinyl" },
  noir_latex: { label: "Noir Latex" },
  casual_tee: { label: "Casual Tee" },
};

const PHYSICS_PRESETS = {
  realistic: { label: "Realistic", stiffness: 1.0, damping: 1.0, gravity: 1.0, coupling: 1.0 },
  bouncy: { label: "Bouncy", stiffness: 0.7, damping: 0.55, gravity: 1.0, coupling: 0.85 },
  floaty: { label: "Floaty", stiffness: 0.55, damping: 0.65, gravity: 0.25, coupling: 0.65 },
  springy: { label: "Springy", stiffness: 1.45, damping: 0.45, gravity: 1.15, coupling: 1.1 },
  heavy: { label: "Heavy", stiffness: 0.85, damping: 1.45, gravity: 1.55, coupling: 1.25 },
  gelatinous: { label: "Gelatinous", stiffness: 0.35, damping: 0.32, gravity: 0.75, coupling: 1.4 },
  zero_g: { label: "Zero-G", stiffness: 0.45, damping: 0.4, gravity: 0.05, coupling: 0.5 },
  underwater: { label: "Underwater", stiffness: 0.6, damping: 1.85, gravity: 0.35, coupling: 1.2 },
};

const MOTION_BUTTONS = {
  off: { label: "Idle" },
  walk: { label: "Walk" },
  jog: { label: "Jog" },
  run: { label: "Run" },
  intimate: { label: "Intimate" },
  bounce: { label: "Jump" },
  sway: { label: "Sway" },
};

const LIGHTING_BUTTONS = {
  studio: { label: "Studio" },
  studio_2: { label: "Studio 2" },
  bedroom: { label: "Bedroom" },
  nightlight: { label: "Nightlight" },
  moonlight: { label: "Moonlight" },
  sunset: { label: "Sunset" },
  neon: { label: "Neon" },
};

const CAMERA_PRESETS = {
  front: { label: "Front" },
  three_quarter: { label: "3/4" },
  left_side: { label: "Left Side" },
  right_side: { label: "Right Side" },
  top_down: { label: "Top-down" },
  bottom_up: { label: "Bottom-up" },
};

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    #studio-drawer {
      position: fixed;
      left: 10px;
      right: 10px;
      bottom: 54px;
      top: auto;
      width: auto;
      max-width: 560px;
      margin: 0 auto;
      max-height: min(72vh, 36rem);
      overflow-y: auto;
      scrollbar-width: none;
      z-index: 30;
      padding: 10px 14px;
      border-radius: 16px;
      background: rgba(54, 21, 41, 0.56);
      -webkit-backdrop-filter: blur(18px) saturate(135%);
      backdrop-filter: blur(18px) saturate(135%);
      color: #f6eef2;
      border: 1px solid rgba(244, 199, 214, 0.34);
      font: 12px/1.28 system-ui, sans-serif;
      box-shadow: 0 18px 44px rgba(0, 0, 0, 0.42);
    }
    #studio-drawer::-webkit-scrollbar { display: none; }
    #studio-drawer .st-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
      letter-spacing: 0.06em;
    }
    #studio-drawer .st-head h2 { margin: 0; font-size: 12px; font-weight: 700; margin-right: auto; }
    #studio-drawer .st-grid {
      display: grid;
      grid-template-columns: 82px 1fr;
      gap: 6px 10px;
      align-items: center;
    }
    @media (max-width: 480px) {
      #studio-drawer .st-grid { grid-template-columns: 1fr; gap: 4px; }
      #studio-drawer .st-sliders-2 { grid-template-columns: 1fr; }
    }
    #studio-drawer .st-key {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      opacity: 0.85;
    }
    #studio-drawer .st-row { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
    #studio-drawer .st-skin-tag {
      margin-left: 4px;
      font-size: 11px;
      color: #f4c7d6;
      font-weight: 600;
      letter-spacing: 0.02em;
    }
    #studio-drawer .st-swatch {
      width: 20px; height: 20px; border-radius: 999px; padding: 0;
      border: 2px solid rgba(255, 255, 255, 0.35); cursor: pointer;
    }
    #studio-drawer .st-swatch.active { outline: 2px solid #f4c7d6; outline-offset: 2px; }
    #studio-drawer button.st-pill {
      cursor: pointer;
      border: 1px solid rgba(255, 255, 255, 0.24);
      background: rgba(255, 255, 255, 0.11);
      color: inherit;
      border-radius: 999px;
      padding: 4px 9px;
      font-size: 11px;
    }
    #studio-drawer button.active,
    #studio-drawer button[aria-pressed="true"] {
      background: rgba(235, 146, 176, 0.38);
      border-color: #f4c7d6;
      color: #fff;
    }
    #studio-drawer .st-slider-wrap {
      display: grid;
      grid-template-columns: auto 1fr auto;
      gap: 8px;
      align-items: center;
    }
    #studio-drawer .st-bust-meta {
      display: flex;
      align-items: center;
      gap: 6px;
      font-variant-numeric: tabular-nums;
    }
    #studio-drawer .st-sliders-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-top: 5px;
    }
    #studio-drawer input[type="range"] { width: 100%; accent-color: #f4c7d6; }
    #studio-drawer .st-foot {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px;
      margin-top: 9px;
      padding-top: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.16);
    }
    #studio-drawer .st-foot-right { display: flex; gap: 6px; }
  `;
  document.head.appendChild(style);
}

function renderDrawer() {
  const drawer = document.getElementById("studio-drawer");
  const studio = window.__booboinkStudio;
  if (!drawer || !studio) return false;
  if (drawer.dataset.studioRendered === "1") return true;

  injectStyles();
  const { state, presets, apply } = studio;

  drawer.innerHTML = `
    <div class="st-head">
      <h2>STUDIO SETTINGS</h2>
      <button type="button" class="st-pill" id="studio-close">Close</button>
    </div>
    <div class="st-body">
      <div class="st-grid">
        <div class="st-key">Skin Tone</div>
        <div class="st-row" data-group="skin"></div>

        <div class="st-key">Bust Size</div>
        <div class="st-slider-wrap">
          <span id="val-bust">1.00x</span>
          <input id="sl-bust" type="range" min="0.1" max="3.5" step="0.05">
          <div class="st-bust-meta">
            <span>3.50x</span>
            <button type="button" class="st-pill" id="studio-bust-1x" title="Reset bust to 1.00x">1x</button>
          </div>
        </div>

        <div class="st-key">Outfits</div>
        <div class="st-row" data-group="outfit"></div>

        <div class="st-key">Physics</div>
        <div>
          <div class="st-row" data-group="physics"></div>
          <div class="st-sliders-2">
            <div class="st-slider-wrap">
              <span>Stiff</span>
              <input id="sl-stiff" type="range" min="0.2" max="2.5" step="0.05">
              <span id="val-stiff">1.00</span>
            </div>
            <div class="st-slider-wrap">
              <span>Damp</span>
              <input id="sl-damp" type="range" min="0.2" max="2.5" step="0.05">
              <span id="val-damp">1.00</span>
            </div>
          </div>
        </div>

        <div class="st-key">Auto Motion</div>
        <div class="st-row" data-group="motion"></div>

        <div class="st-key">Lighting</div>
        <div class="st-row" data-group="lighting"></div>

        <div class="st-key">Camera</div>
        <div class="st-row" data-group="camera"></div>
      </div>
    </div>

    <div class="st-foot">
      <button type="button" class="st-pill" id="studio-mute" aria-pressed="false">Audio: Mute</button>
      <div class="st-foot-right">
        <button type="button" class="st-pill" id="studio-snap">SNAPSHOT</button>
        <button type="button" class="st-pill" id="studio-reset">RESET</button>
      </div>
    </div>
  `;

  const skinRow = drawer.querySelector('[data-group="skin"]');
  const skinLabel = document.createElement("span");
  skinLabel.id = "val-skin";
  skinLabel.className = "st-skin-tag";
  const setSkinLabel = (key) => {
    skinLabel.textContent = SKIN_SWATCHES[key]?.label ?? SKIN_SWATCHES.native.label;
  };
  setSkinLabel(state.skin);

  const syncActive = (group, key) => {
    drawer.querySelectorAll(`[data-group="${group}"] button`).forEach((b) => {
      b.classList.toggle("active", b.dataset.key === key);
    });
  };

  for (const key of Object.keys(SKIN_SWATCHES)) {
    const sw = SKIN_SWATCHES[key];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "st-swatch";
    btn.dataset.key = key;
    btn.title = sw.label;
    btn.setAttribute("aria-label", sw.label);
    btn.style.background = sw.color;
    if (state.skin === key) btn.classList.add("active");
    btn.addEventListener("pointerenter", () => setSkinLabel(key));
    btn.addEventListener("focus", () => setSkinLabel(key));
    btn.addEventListener("pointerleave", () => setSkinLabel(state.skin));
    btn.addEventListener("blur", () => setSkinLabel(state.skin));
    btn.addEventListener("click", () => {
      apply({ skin: key });
      syncActive("skin", state.skin);
      setSkinLabel(state.skin);
    });
    skinRow.appendChild(btn);
  }
  skinRow.appendChild(skinLabel);

  const fillPills = (groupName, entries, stateKey, onPick) => {
    const row = drawer.querySelector(`[data-group="${groupName}"]`);
    for (const [key, cfg] of Object.entries(entries)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "st-pill";
      btn.dataset.key = key;
      btn.textContent = cfg.label ?? key;
      if (state[stateKey] === key) btn.classList.add("active");
      btn.addEventListener("click", () => {
        onPick(key, cfg);
        syncActive(groupName, state[stateKey]);
      });
      row.appendChild(btn);
    }
  };

  fillPills("outfit", OUTFIT_BUTTONS, "outfit", (key) => apply({ outfit: key }));
  fillPills("physics", PHYSICS_PRESETS, "physicsPreset", (key, cfg) => {
    drawer.querySelector("#sl-stiff").value = cfg.stiffness;
    drawer.querySelector("#val-stiff").textContent = cfg.stiffness.toFixed(2);
    drawer.querySelector("#sl-damp").value = cfg.damping;
    drawer.querySelector("#val-damp").textContent = cfg.damping.toFixed(2);
    apply({
      physicsPreset: key,
      stiffness: cfg.stiffness,
      damping: cfg.damping,
      gravity: cfg.gravity,
      coupling: cfg.coupling,
    });
  });
  fillPills("motion", MOTION_BUTTONS, "motion", (key) => apply({ motion: key }));

  const mergedLighting = { ...(presets?.lighting ?? {}), ...LIGHTING_BUTTONS };
  const orderedLighting = Object.fromEntries(
    Object.keys(LIGHTING_BUTTONS).map((k) => [k, mergedLighting[k] ?? LIGHTING_BUTTONS[k]])
  );
  fillPills("lighting", orderedLighting, "lighting", (key) => apply({ lighting: key }));
  fillPills("camera", CAMERA_PRESETS, "cameraView", (key) => apply({ cameraView: key }));

  const bindSlider = (id, valId, key, fallback, suffix = "", min = 0.2, max = 2.5) => {
    const input = drawer.querySelector(id);
    const out = drawer.querySelector(valId);
    const val = Math.max(min, Math.min(max, Number(state[key] ?? fallback)));
    input.value = val;
    out.textContent = `${val.toFixed(2)}${suffix}`;
    input.addEventListener("input", () => {
      const next = Math.max(min, Math.min(max, Number(input.value)));
      out.textContent = `${next.toFixed(2)}${suffix}`;
      if (key === "stiffness" || key === "damping") {
        syncActive("physics", "");
        apply({ physicsPreset: null, [key]: next });
      } else {
        apply({ [key]: next });
      }
    });
  };

  bindSlider("#sl-bust", "#val-bust", "bustSize", 1, "x", 0.1, 3.5);
  bindSlider("#sl-stiff", "#val-stiff", "stiffness", 1, "", 0.2, 2.5);
  bindSlider("#sl-damp", "#val-damp", "damping", 1, "", 0.2, 2.5);

  drawer.querySelector("#studio-bust-1x")?.addEventListener("click", () => {
    const input = drawer.querySelector("#sl-bust");
    const out = drawer.querySelector("#val-bust");
    input.value = 1;
    out.textContent = "1.00x";
    apply({ bustSize: 1 });
  });

  const muteBtn = drawer.querySelector("#studio-mute");
  const soundBtn = document.getElementById("sound");
  const syncMuteUI = () => {
    const unmuted = soundBtn?.getAttribute("aria-pressed") === "true";
    const muted = !unmuted;
    if (muteBtn) {
      muteBtn.setAttribute("aria-pressed", String(muted));
      muteBtn.textContent = muted ? "Audio: Mute" : "Audio: Unmuted";
    }
    if (soundBtn) soundBtn.hidden = false;
  };

  syncMuteUI();
  muteBtn?.addEventListener("click", () => {
    soundBtn?.click();
    syncMuteUI();
  });
  if (soundBtn) {
    new MutationObserver(syncMuteUI).observe(soundBtn, {
      attributes: true,
      attributeFilter: ["aria-pressed"],
    });
  }

  drawer.querySelector("#studio-close")?.addEventListener("click", () => { drawer.hidden = true; });
  drawer.querySelector("#studio-snap")?.addEventListener("click", () => { studio.snapshot?.(); });
  drawer.querySelector("#studio-reset")?.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("booboink_studio_v1");
    location.reload();
  });

  drawer.dataset.studioRendered = "1";
  return true;
}

let tries = 0;
const timer = setInterval(() => {
  if (renderDrawer() || ++tries > 40) clearInterval(timer);
}, 50);

if (!window.__booboinkStudioKeys) {
  window.__booboinkStudioKeys = true;
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    const key = e.key.toLowerCase();
    if (key === "escape") {
      const drawer = document.getElementById("studio-drawer");
      if (drawer && !drawer.hidden) drawer.hidden = true;
    } else if (key === "s" && e.shiftKey) {
      e.preventDefault();
      const drawer = document.getElementById("studio-drawer");
      if (drawer) drawer.hidden = !drawer.hidden;
    }
  });
}