import * as THREE from "three";

const cache = new Map();

function makeCanvas(size = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function drawGeoCropTop() {
  const canvas = makeCanvas(512);
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, "#a91d3a");
  grad.addColorStop(0.52, "#46235e");
  grad.addColorStop(1, "#18142b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle geometric mesh nodes and lines
  const pts = [];
  const cols = 8;
  const rows = 8;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const jitterX = Math.sin(r * 3.1 + c * 1.7) * 20;
      const jitterY = Math.cos(r * 2.3 + c * 2.9) * 20;
      pts.push([
        (c / cols) * canvas.width + jitterX,
        (r / rows) * canvas.height + jitterY,
      ]);
    }
  }

  ctx.lineWidth = 1.4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * (cols + 1) + c;
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const p2 = pts[i + cols + 1];
      const p3 = pts[i + cols + 2];

      ctx.strokeStyle = "rgba(255, 130, 155, 0.34)";
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = "rgba(180, 120, 255, 0.22)";
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.stroke();
    }
  }

  for (const [x, y] of pts) {
    ctx.fillStyle = "rgba(255, 185, 195, 0.55)";
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawCasualTee() {
  const canvas = makeCanvas(256);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#5c6475";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Heather knit flecks
  for (let i = 0; i < 4500; i++) {
    const x = (i * 73) % canvas.width;
    const y = (i * 137 + Math.floor(i / 40) * 19) % canvas.height;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(15,18,28,0.12)";
    ctx.fillRect(x, y, 2, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawVinyl() {
  const canvas = makeCanvas(256);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#16161d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
  ctx.lineWidth = 1;
  for (let y = 0; y < canvas.height; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getOutfitTexture(outfitKey) {
  if (outfitKey === "default") return null;
  if (cache.has(outfitKey)) return cache.get(outfitKey);

  let tex = null;
  if (outfitKey === "crop_geo") tex = drawGeoCropTop();
  else if (outfitKey === "casual_tee") tex = drawCasualTee();
  else if (outfitKey === "vinyl") tex = drawVinyl();

  cache.set(outfitKey, tex);
  return tex;
}