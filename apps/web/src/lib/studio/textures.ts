"use client";

// Canvas-generated textures used by the 3D garment: patterns, fabric weave and text decals.
// Everything here is real GPU texture data (THREE.CanvasTexture) — no CSS mockups.

import * as THREE from "three";
import type { GradientSpec } from "./config";

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  return [canvas, ctx];
}

/** Mixes two #rrggbb colours; used for the tonal tints inside the printed graphics. */
function mixColour(a: string, b: string, t: number): string {
  const parse = (hex: string): [number, number, number] => {
    const value = hex.replace("#", "");
    const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
    const n = parseInt(full.slice(0, 6), 16);
    return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 0, 0];
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const clamp = Math.max(0, Math.min(1, t));
  const channel = (x: number, y: number) => Math.round(x + (y - x) * clamp);
  return `#${[channel(r1, r2), channel(g1, g2), channel(b1, b2)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Deterministic pseudo-random so a saved pattern looks the same when reopened. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function patternTexture(
  pattern: string,
  primary: string,
  secondary: string,
  gradient?: GradientSpec | null
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  const rand = mulberry32(1337);

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 512);

  switch (pattern) {
    case "stripes": {
      ctx.fillStyle = secondary;
      for (let x = 0; x < 512; x += 96) {
        ctx.fillRect(x, 0, 48, 512);
      }
      break;
    }
    case "pinstripe": {
      ctx.fillStyle = secondary;
      for (let x = 0; x < 512; x += 36) {
        ctx.fillRect(x, 0, 5, 512);
      }
      break;
    }
    case "hoops": {
      ctx.fillStyle = secondary;
      for (let y = 0; y < 512; y += 148) {
        ctx.fillRect(0, y, 512, 74);
      }
      break;
    }
    case "diagonal": {
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = secondary;
      for (let x = -512; x < 512; x += 120) {
        ctx.fillRect(x, -512, 58, 1024);
      }
      ctx.restore();
      break;
    }
    case "chevron": {
      // Zig-zag V bands: a wide path repeated down the fabric.
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 46;
      ctx.lineJoin = "miter";
      for (let y = 40; y < 560; y += 128) {
        ctx.beginPath();
        ctx.moveTo(-20, y);
        ctx.lineTo(256, y + 84);
        ctx.lineTo(532, y);
        ctx.stroke();
      }
      break;
    }
    case "sash": {
      // One broad band running from shoulder to hip on one side.
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = secondary;
      ctx.fillRect(-512, -66, 1024, 132);
      ctx.restore();
      break;
    }
    case "dots": {
      ctx.fillStyle = secondary;
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const offset = row % 2 === 0 ? 0 : 32;
          ctx.beginPath();
          ctx.arc(col * 64 + 32 + offset, row * 64 + 32, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case "gradient": {
      const gradient = ctx.createLinearGradient(0, 0, 0, 512);
      gradient.addColorStop(0, primary);
      gradient.addColorStop(1, secondary);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 512, 512);
      break;
    }
    case "geometric": {
      ctx.fillStyle = secondary;
      ctx.globalAlpha = 0.9;
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 6; col++) {
          if ((row + col) % 2 !== 0) continue;
          const x = col * 86;
          const y = row * 86;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 86, y);
          ctx.lineTo(x, y + 86);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case "abstract": {
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = i % 2 === 0 ? secondary : primary;
        ctx.globalAlpha = 0.35 + rand() * 0.4;
        ctx.beginPath();
        ctx.ellipse(rand() * 512, rand() * 512, 30 + rand() * 110, 20 + rand() * 80, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case "camouflage": {
      const shades = [secondary, primary, "#1B3A2B", "#3B4A2F"];
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        const x = rand() * 512;
        const y = rand() * 512;
        ctx.ellipse(x, y, 24 + rand() * 60, 18 + rand() * 46, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case "streaks": {
      // Angular sublimated shards — the printed graphic of a modern match jersey.
      // The shards climb diagonally and alternate between white, the accent and tints
      // of the primary, so the print reads as artwork rather than as plain stripes.
      const light = mixColour(primary, "#ffffff", 0.5);
      const mid = mixColour(primary, "#ffffff", 0.2);
      const dark = mixColour(primary, "#000000", 0.34);
      const tones = [secondary, secondary, light, secondary, mid, dark];
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate(-0.62);
      for (let i = 0; i < 170; i++) {
        const x = rand() * 760 - 380;
        const y = rand() * 1000 - 500;
        const w = 16 + Math.pow(rand(), 1.4) * 86;
        const h = 2 + Math.pow(rand(), 2) * 10;
        ctx.globalAlpha = 0.78 + rand() * 0.22;
        ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y - h * 0.9);
        ctx.lineTo(x + w + h * 0.5, y + h * 0.35);
        ctx.lineTo(x + h * 0.2, y + h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      // Gentle print sheen so the graphic has the depth of a real sublimated panel.
      const sheen = ctx.createLinearGradient(0, 0, 0, 512);
      sheen.addColorStop(0, "rgba(255,255,255,0.07)");
      sheen.addColorStop(0.45, "rgba(255,255,255,0)");
      sheen.addColorStop(1, "rgba(0,0,0,0.1)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, 512, 512);
      break;
    }
    case "solid":
    default:
      break;
  }

  // Gradient overlay: drawn on top of the pattern so both controls apply at once.
  if (gradient?.enabled) {
    const coords: [number, number, number, number] =
      gradient.direction === "horizontal"
        ? [0, 0, 512, 0]
        : gradient.direction === "diagonal"
          ? [0, 0, 512, 512]
          : [0, 0, 0, 512];
    const wash = ctx.createLinearGradient(...coords);
    wash.addColorStop(0, gradient.from);
    wash.addColorStop(1, gradient.to);
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 512, 512);
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  // Mirror the second repeat: a straight repeat leaves a hard tile edge down the torso,
  // and mirroring keeps the graphic continuous around the body.
  texture.wrapS = THREE.MirroredRepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  // The torso goes once around the body and once from hem to shoulder, so a square tile
  // stretched over that surface smears every graphic. Repeat across the width instead.
  texture.repeat.set(3, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Sleeve artwork: the sleeve colour with the chevron stripes a match kit carries near the
 * shoulder seam. Sleeve UVs run u around the tube and v from the shoulder (0) to the
 * opening (1), so with flipY disabled the chevrons are drawn at the top of the canvas.
 */
export function sleeveTexture(base: string, accent: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  const shading = ctx.createLinearGradient(0, 0, 0, 512);
  shading.addColorStop(0, "rgba(255,255,255,0.035)");
  shading.addColorStop(0.5, "rgba(255,255,255,0)");
  shading.addColorStop(1, "rgba(0,0,0,0.055)");
  ctx.fillStyle = shading;
  ctx.fillRect(0, 0, 512, 512);

  // A single narrow trim band at the shoulder seam. Match sleeves carry a tape or a
  // bound seam here, not a large printed chevron.
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.95;
  ctx.fillRect(0, 26, 512, 14);
  ctx.globalAlpha = 0.35;
  ctx.fillRect(0, 44, 512, 4);
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.wrapS = THREE.MirroredRepeatWrapping;
  texture.repeat.set(2.2, 1);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Subtle weave used by the mesh fabric preview (real texture, not a colour tint). */
export function meshTexture(base: string, accent: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.16;
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      if ((x / 8 + y / 8) % 2 === 0) ctx.fillRect(x, y, 4, 4);
    }
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(24, 24);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Broad cloth folds as a bump map: the drape creases that a real jersey carries across the
 * chest and down the body. Geometry alone cannot hold this scale of fold cheaply, so the
 * crease shape is baked into a gentle height field.
 */
export function wrinkleBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);
  const rand = mulberry32(4211);
  const image = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      // Long vertical creases with a soft bend, plus a few diagonal tension folds.
      const a = Math.sin(u * Math.PI * 2 * 3 + Math.sin(v * 6.2) * 1.5);
      const b = Math.sin(u * Math.PI * 2 * 5 - v * 7.5 + 1.2);
      const c = Math.sin((u + v) * Math.PI * 2 * 2.4 + 0.7);
      const grain = (rand() - 0.5) * 0.12;
      const value = Math.max(0, Math.min(255, Math.round(128 + (a * 0.32 + b * 0.2 + c * 0.16 + grain) * 120)));
      const i = (y * size + x) * 4;
      image.data[i] = value;
      image.data[i + 1] = value;
      image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.2, 1.4);
  texture.anisotropy = 4;
  return texture;
}

/**
 * Tileable soft-noise bump map. Real cloth has a micro surface; without it every fabric
 * reads as moulded plastic under studio lighting.
 */
export function fabricBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = mulberry32(9157);
  const grid = 32;
  const cells = new Float32Array(grid * grid);
  for (let i = 0; i < cells.length; i++) cells[i] = rand();

  const sample = (gx: number, gy: number) => {
    const x0 = Math.floor(gx) % grid;
    const y0 = Math.floor(gy) % grid;
    const x1 = (x0 + 1) % grid;
    const y1 = (y0 + 1) % grid;
    const fx = gx - Math.floor(gx);
    const fy = gy - Math.floor(gy);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = cells[y0 * grid + x0] + (cells[y0 * grid + x1] - cells[y0 * grid + x0]) * sx;
    const b = cells[y1 * grid + x0] + (cells[y1 * grid + x1] - cells[y1 * grid + x0]) * sx;
    return a + (b - a) * sy;
  };

  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = sample((x / size) * grid, (y / size) * grid);
      const v = Math.max(0, Math.min(255, Math.round(126 + (n - 0.5) * 132)));
      const i = (y * size + x) * 4;
      image.data[i] = v;
      image.data[i + 1] = v;
      image.data[i + 2] = v;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  texture.anisotropy = 4;
  return texture;
}

export interface TextTextureResult {
  texture: THREE.CanvasTexture;
  aspect: number;
}

/** Renders a text element to a transparent canvas texture with the chosen font/colour/align. */
export function textTexture(
  value: string,
  colour: string,
  fontCss: string,
  align: "left" | "center" | "right",
  heightPx: number
): TextTextureResult {
  const lines = value.split("\n").slice(0, 3);
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  if (!mctx) throw new Error("2D canvas context unavailable");
  mctx.font = fontCss;

  const widest = Math.max(1, ...lines.map((l) => mctx.measureText(l || " ").width));
  const padding = heightPx * 0.35;
  const lineHeight = heightPx * 1.1;
  const width = Math.ceil(widest + padding * 2);
  const height = Math.ceil(lineHeight * lines.length + padding * 2);

  const canvas = document.createElement("canvas");
  canvas.width = Math.min(2048, Math.max(32, width));
  canvas.height = Math.min(1024, Math.max(32, height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");

  ctx.font = fontCss;
  ctx.fillStyle = colour;
  ctx.textBaseline = "middle";
  ctx.textAlign = align;
  const x = align === "left" ? padding : align === "right" ? canvas.width - padding : canvas.width / 2;

  lines.forEach((line, index) => {
    ctx.fillText(line, x, padding + lineHeight * index + lineHeight / 2, canvas.width - padding * 2);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return { texture, aspect: canvas.width / canvas.height };
}
