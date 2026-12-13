"use client";

// 2D jersey artwork for the studio's front / back print preview.
//
// The shapes are drawn from the same DesignConfig as the 3D garment: the same pattern
// canvas (from textures.ts), the same panel colours and the same placement anchors, so
// the flat sheet and the 3D cloth never disagree about where a print sits.
//
// Proportions: 1050 px per metre, so an adult medium jersey (0.52 m chest, 0.72 m length)
// fills the sheet the way a real spec drawing does.
//
// This is a preview sheet, not a production print file: it has no bleed or seam allowance.

import * as THREE from "three";
import type { DesignConfig, Placement, TextEntry } from "./config";
import { FONTS, garmentById } from "./config";
import { patternTexture, sleeveTexture } from "./textures";

export type FlatSide = "front" | "back";

export interface FlatDrawOptions {
  width?: number;
  height?: number;
  /** Draw the seam and stitch detail (on by default). */
  detail?: boolean;
}

const W = 1000;
const H = 1200;
/** Pixel position of the hem, and pixels per metre. */
const HEM_Y = 1090;
const SCALE = 1050;

/** Body silhouette with set-in sleeves and armholes. */
const BODY =
  "M500 350 C456 350 420 356 396 372 C350 380 300 384 258 400 " +
  "C245 430 240 500 238 565 C240 700 243 850 250 1060 " +
  "C330 1094 670 1094 750 1060 C757 850 760 700 762 565 " +
  "C760 500 755 430 742 400 C700 384 650 380 604 372 " +
  "C580 356 544 350 500 350 Z";

const SLEEVE_LEFT =
  "M404 366 C344 372 288 390 252 418 L92 514 C92 552 118 588 150 602 " +
  "L268 508 C300 470 332 418 352 384 Z";

const SLEEVE_RIGHT =
  "M596 366 C656 372 712 390 748 418 L908 514 C908 552 882 588 850 602 " +
  "L732 508 C700 470 668 418 648 384 Z";

const neckLine = (side: FlatSide) =>
  side === "front" ? "M414 350 C432 410 568 410 586 350" : "M420 350 C440 392 560 392 580 350";

const collarBand = (side: FlatSide) =>
  side === "front" ? "M408 346 C428 420 572 420 592 346" : "M414 346 C436 398 564 398 586 346";

function canvasOf(texture: THREE.Texture): HTMLCanvasElement | null {
  const image = texture.image as HTMLCanvasElement | undefined;
  return image instanceof HTMLCanvasElement ? image : null;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

/** Placement anchor in metres, identical to the 3D placement maths. */
function anchorFor(placement: Placement, offsetX: number, offsetY: number) {
  const table: Record<string, { angle: number; y: number }> = {
    "left-chest": { angle: -0.46, y: 0.575 },
    "right-chest": { angle: 0.46, y: 0.575 },
    "centre-chest": { angle: 0, y: 0.52 },
    "upper-back": { angle: Math.PI, y: 0.56 },
    "lower-back": { angle: Math.PI, y: 0.3 },
    "left-sleeve": { angle: -Math.PI / 2, y: 0.46 },
    "right-sleeve": { angle: Math.PI / 2, y: 0.46 },
  };
  const base = table[placement] ?? table["centre-chest"];
  return {
    angle: base.angle + (offsetX - 0.5) * 1.0,
    y: base.y - (offsetY - 0.5) * 0.26,
  };
}

/**
 * Draws the print artwork across a region in one pass, matching how the 3D cloth maps the
 * same canvas once over the torso. Tiling the sheet would add seams that the garment does
 * not have.
 */
function fillWithPattern(ctx: CanvasRenderingContext2D, tile: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  ctx.drawImage(tile, x, y, w, h);
}

/** Metres (angle, height) → canvas pixels on the flat torso. */
function project(angle: number, y: number) {
  const wrapped = Math.atan2(Math.sin(angle), Math.cos(angle));
  return {
    x: W / 2 + (wrapped / 1.15) * 300,
    y: HEM_Y - y * SCALE,
  };
}

function drawFolds(ctx: CanvasRenderingContext2D, side: FlatSide) {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  // Soft vertical creases: the same idea as the 3D fold term, drawn as shading.
  for (let i = 0; i < 10; i++) {
    const x = 320 + i * 40 + (side === "back" ? 8 : 0);
    const gradient = ctx.createLinearGradient(x - 20, 0, x + 20, 0);
    gradient.addColorStop(0, "rgba(255,255,255,0)");
    gradient.addColorStop(0.5, `rgba(20,26,38,${0.05 + (i % 3) * 0.02})`);
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - 20, 420, 40, 660);
  }
  // Armpit shadows.
  for (const x of [300, 700]) {
    const shade = ctx.createRadialGradient(x, 450, 8, x, 450, 150);
    shade.addColorStop(0, "rgba(0,0,0,0.16)");
    shade.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(x - 140, 340, 280, 280);
  }
  ctx.restore();
}

function drawStitches(ctx: CanvasRenderingContext2D, colour: string) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.lineCap = "round";
  // Hem stitch
  ctx.beginPath();
  ctx.moveTo(253, 1038);
  ctx.bezierCurveTo(330, 1072, 670, 1072, 747, 1038);
  ctx.stroke();
  // Side seams
  ctx.beginPath();
  ctx.moveTo(241, 480);
  ctx.bezierCurveTo(243, 700, 246, 870, 252, 1050);
  ctx.moveTo(759, 480);
  ctx.bezierCurveTo(757, 700, 754, 870, 748, 1050);
  ctx.stroke();
  // Shoulder seams
  ctx.beginPath();
  ctx.moveTo(404, 372);
  ctx.bezierCurveTo(356, 380, 300, 386, 262, 402);
  ctx.moveTo(596, 372);
  ctx.bezierCurveTo(644, 380, 700, 386, 738, 402);
  ctx.stroke();
  ctx.restore();
}

export async function drawJerseyFlat(
  canvas: HTMLCanvasElement,
  config: DesignConfig,
  side: FlatSide,
  options: FlatDrawOptions = {}
): Promise<void> {
  const width = options.width ?? 560;
  const height = options.height ?? 660;
  const detail = options.detail ?? true;
  const dpr = Math.min(2, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const garment = garmentById(config.productId);
  const isShorts = garment.style === "shorts";

  // The pattern canvases come from the same generator the 3D cloth uses.
  const bodyPattern = patternTexture(
    config.pattern,
    side === "front" ? config.colours.frontPanel : config.colours.backPanel,
    config.colours.secondary,
    config.gradient
  );
  const bodyCanvas = canvasOf(bodyPattern);
  const sleevePattern = sleeveTexture(config.colours.sleeve, config.colours.secondary);
  const sleeveCanvas = canvasOf(sleevePattern);

  const bodyPath = new Path2D(BODY);
  const bothSleeves = new Path2D(SLEEVE_LEFT);
  bothSleeves.addPath(new Path2D(SLEEVE_RIGHT));

  // ---- Sleeves ------------------------------------------------------------
  ctx.save();
  ctx.clip(bothSleeves);
  if (sleeveCanvas) {
    fillWithPattern(ctx, sleeveCanvas, 60, 340, 880, 290);
  } else {
    ctx.fillStyle = config.colours.sleeve;
    ctx.fillRect(0, 0, W, H);
  }
  const sleeveShade = ctx.createLinearGradient(240, 360, 780, 670);
  sleeveShade.addColorStop(0, "rgba(255,255,255,0.14)");
  sleeveShade.addColorStop(0.55, "rgba(255,255,255,0)");
  sleeveShade.addColorStop(1, "rgba(0,0,0,0.2)");
  ctx.fillStyle = sleeveShade;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // ---- Torso --------------------------------------------------------------
  ctx.save();
  ctx.clip(bodyPath);
  if (bodyCanvas) {
    fillWithPattern(ctx, bodyCanvas, 210, 330, 580, 780);
  } else {
    ctx.fillStyle = side === "front" ? config.colours.frontPanel : config.colours.backPanel;
    ctx.fillRect(0, 0, W, H);
  }

  // Lit volume: light from the upper left, shadow down the right flank.
  const volume = ctx.createLinearGradient(360, 350, 660, 1090);
  volume.addColorStop(0, "rgba(255,255,255,0.17)");
  volume.addColorStop(0.32, "rgba(255,255,255,0.04)");
  volume.addColorStop(0.65, "rgba(0,0,0,0.04)");
  volume.addColorStop(1, "rgba(0,0,0,0.2)");
  ctx.fillStyle = volume;
  ctx.fillRect(0, 0, W, H);

  if (detail) drawFolds(ctx, side);

  // Hem band
  ctx.fillStyle = config.colours.secondary;
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  ctx.moveTo(250, 1060);
  ctx.bezierCurveTo(330, 1094, 670, 1094, 750, 1060);
  ctx.lineTo(750, 1084);
  ctx.bezierCurveTo(670, 1118, 330, 1118, 250, 1084);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  if (detail) {
    ctx.save();
    ctx.clip(bodyPath);
    drawStitches(ctx, "rgba(255,255,255,0.5)");
    ctx.restore();
  }

  // ---- Cuffs --------------------------------------------------------------
  const cuff = (x1: number, y1: number, x2: number, y2: number, w: number) => {
    ctx.save();
    ctx.strokeStyle = config.colours.secondary;
    ctx.lineWidth = w;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  };
  cuff(94, 520, 150, 598, 24);
  cuff(906, 520, 850, 598, 24);

  // ---- Collar -------------------------------------------------------------
  ctx.save();
  ctx.strokeStyle = config.colours.collar;
  ctx.lineWidth = 34;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  const band = collarBand(side);
  ctx.stroke(new Path2D(band));
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = 3;
  ctx.stroke(new Path2D(band));
  if (detail) {
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.stroke(new Path2D(band));
  }
  ctx.restore();

  // Neck opening interior
  ctx.save();
  ctx.strokeStyle = "rgba(6,9,15,0.55)";
  ctx.lineWidth = 7;
  ctx.stroke(new Path2D(neckLine(side)));
  ctx.restore();

  // ---- Outline ------------------------------------------------------------
  ctx.save();
  ctx.strokeStyle = "rgba(8,12,20,0.32)";
  ctx.lineWidth = 2;
  ctx.stroke(bodyPath);
  ctx.stroke(bothSleeves);
  ctx.restore();

  // ---- Print elements -----------------------------------------------------
  const logos = config.logos;
  const texts = config.texts.filter((t) => t.value.trim().length > 0);
  const onThisSide = (placement: Placement) => {
    if (placement === "left-sleeve" || placement === "right-sleeve") return false;
    return side === "front"
      ? placement !== "upper-back" && placement !== "lower-back"
      : placement === "upper-back" || placement === "lower-back";
  };

  const images = await Promise.all(logos.map((logo) => loadImage(logo.url)));

  ctx.save();
  ctx.clip(bodyPath);
  logos.forEach((logo, index) => {
    if (!onThisSide(logo.placement)) return;
    const image = images[index];
    if (!image) return;
    const anchor = anchorFor(logo.placement, logo.offsetX, logo.offsetY);
    const point = project(side === "back" ? Math.PI + (anchor.angle - Math.PI) : anchor.angle, anchor.y);
    const base = 180 * logo.scale;
    const ratio = image.width / Math.max(1, image.height);
    const w = ratio >= 1 ? base : base * ratio;
    const h = w / ratio;
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate((logo.rotation * Math.PI) / 180);
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
    ctx.restore();
  });

  texts.forEach((entry) => {
    if (!onThisSide(entry.placement)) return;
    drawText(ctx, entry, side);
  });
  ctx.restore();

  bodyPattern.dispose();
  sleevePattern.dispose();
  if (isShorts) {
    // The shorts garment is a separate cut; say so instead of drawing a torso as shorts.
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = "600 22px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Shorts preview uses the 3D model", W / 2, 1165);
    ctx.restore();
  }
}

function drawText(ctx: CanvasRenderingContext2D, entry: TextEntry, side: FlatSide) {
  const anchor = anchorFor(entry.placement, entry.offsetX, entry.offsetY);
  const centred =
    entry.placement === "upper-back" ||
    entry.placement === "lower-back" ||
    entry.placement === "centre-chest";
  const angle = centred ? 0 : side === "back" ? Math.PI + (anchor.angle - Math.PI) : anchor.angle;
  const point = project(angle, anchor.y);
  const font = FONTS.find((f) => f.id === entry.font) ?? FONTS[0];
  // Same physical size as the 3D print: 0.06 m at the default texture height.
  const size = Math.max(16, (entry.sizePx / 96) * 0.06 * SCALE);
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.rotate((entry.rotation * Math.PI) / 180);
  ctx.font = font.css.replace(/\d+px/, `${Math.round(size)}px`);
  ctx.fillStyle = entry.colour;
  ctx.textAlign = entry.align === "left" ? "left" : entry.align === "right" ? "right" : "center";
  ctx.textBaseline = "middle";
  const lines = entry.value.split("\n").slice(0, 3);
  lines.forEach((line, index) => {
    ctx.fillText(line, 0, (index - (lines.length - 1) / 2) * size * 1.05);
  });
  ctx.restore();
}
