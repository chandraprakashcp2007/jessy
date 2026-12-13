"use client";

// Physical fabric surfaces for the 3D studio.
//
// Each supported fabric gets its own generated maps — a normal map for the weave relief,
// a roughness map so the yarn does not read as one flat plastic sheet, and an ambient
// occlusion map that darkens the gaps between threads and through mesh holes. They are
// drawn once per fabric on a canvas and cached, so switching fabric is instant.

import * as THREE from "three";
import type { FabricId } from "./config";

export type WeaveKind = "interlock" | "micro" | "open-mesh" | "perforated" | "smooth-print" | "twill";

export interface FabricSurface {
  weave: WeaveKind;
  /** Height-field repeats across the garment UV. */
  repeat: number;
  /** Strength of the weave relief for the normal map. */
  relief: number;
  roughness: number;
  roughnessVariation: number;
  sheen: number;
  sheenRoughness: number;
  /** Slight transparency through the mesh holes. */
  alpha: number;
  envMapIntensity: number;
  /** Width of the thread in the woven patterns, in texture pixels. */
  thread: number;
}

export const FABRIC_SURFACE: Record<FabricId, FabricSurface> = {
  polyester: {
    weave: "interlock",
    repeat: 12,
    relief: 1.4,
    roughness: 0.62,
    roughnessVariation: 0.12,
    sheen: 0.24,
    sheenRoughness: 0.9,
    alpha: 1,
    envMapIntensity: 0.85,
    thread: 5,
  },
  "micro-polyester": {
    weave: "micro",
    repeat: 18,
    relief: 1.05,
    roughness: 0.58,
    roughnessVariation: 0.08,
    sheen: 0.24,
    sheenRoughness: 0.78,
    alpha: 1,
    envMapIntensity: 0.85,
    thread: 3,
  },
  mesh: {
    weave: "open-mesh",
    repeat: 16,
    relief: 1.6,
    roughness: 0.78,
    roughnessVariation: 0.16,
    sheen: 0.14,
    sheenRoughness: 0.95,
    alpha: 0.94,
    envMapIntensity: 0.7,
    thread: 4,
  },
  "dry-fit": {
    weave: "perforated",
    repeat: 16,
    relief: 0.95,
    roughness: 0.5,
    roughnessVariation: 0.1,
    sheen: 0.3,
    sheenRoughness: 0.8,
    alpha: 1,
    envMapIntensity: 0.95,
    thread: 4,
  },
  sublimation: {
    weave: "smooth-print",
    repeat: 14,
    relief: 0.35,
    roughness: 0.35,
    roughnessVariation: 0.05,
    sheen: 0.5,
    sheenRoughness: 0.62,
    alpha: 1,
    envMapIntensity: 1.2,
    thread: 3,
  },
  premium: {
    weave: "twill",
    repeat: 10,
    relief: 1.2,
    roughness: 0.5,
    roughnessVariation: 0.14,
    sheen: 0.55,
    sheenRoughness: 0.6,
    alpha: 1,
    envMapIntensity: 1.15,
    thread: 6,
  },
};

const SIZE = 512;

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Height of the fabric surface at a texture pixel, 0 (hole) to 1 (thread crown). */
function heightAt(weave: WeaveKind, x: number, y: number, thread: number): number {
  switch (weave) {
    case "interlock": {
      // Two yarn systems crossing at right angles, the knit of a standard jersey.
      const u = ((x + y) / thread) % 1;
      const v = ((x - y) / thread) % 1;
      const course = Math.sin(u * Math.PI * 2) * 0.5 + 0.5;
      const wale = Math.sin(v * Math.PI * 2) * 0.5 + 0.5;
      return 0.35 + 0.4 * Math.pow(course * wale, 0.6) + 0.1 * hash(x, y);
    }
    case "micro": {
      const u = ((x * 1.4 + y * 0.9) / thread) % 1;
      const v = ((x * 0.5 - y * 1.3) / thread) % 1;
      return 0.5 + 0.22 * Math.sin(u * Math.PI * 2) + 0.18 * Math.sin(v * Math.PI * 2) + 0.05 * hash(x, y);
    }
    case "open-mesh": {
      // Diamond holes: threads form the lattice, holes let the shadow through.
      const cell = thread * 2.2;
      const dx = ((x % cell) - cell / 2) / (cell / 2);
      const dy = ((y % cell) - cell / 2) / (cell / 2);
      const diamond = Math.abs(dx) + Math.abs(dy);
      if (diamond < 0.55) return 0.02;
      if (diamond < 0.95) return 0.3 + 0.5 * (diamond - 0.55) / 0.4;
      return 0.72 + 0.18 * Math.sin((x + y) * 0.35);
    }
    case "perforated": {
      // Fine knit with micro ventilation holes.
      const cell = thread * 3.4;
      const cx = (x % cell) - cell / 2;
      const cy = (y % cell) - cell / 2;
      const r = Math.sqrt(cx * cx + cy * cy);
      const base = 0.55 + 0.2 * Math.sin((x + y) / thread);
      if (r < thread * 0.7) return 0.05;
      if (r < thread * 1.1) return 0.3;
      return base;
    }
    case "smooth-print": {
      // Dye-sublimated panel: the knit is almost sealed by the print, only a faint grain.
      const u = ((x + y * 0.35) / thread) % 1;
      return 0.55 + 0.12 * Math.sin(u * Math.PI * 2) + 0.06 * hash(x, y);
    }
    case "twill": {
      // Heavier twill with a clear diagonal wale.
      const u = ((x + y) / thread) % 1;
      const wale = Math.abs(Math.sin(u * Math.PI));
      return 0.3 + 0.62 * Math.pow(wale, 0.7) + 0.06 * hash(x, y);
    }
    default:
      return 0.5;
  }
}

function normalTexture(weave: WeaveKind, thread: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  const image = ctx.createImageData(SIZE, SIZE);
  const strength = 2.6;

  const h = (x: number, y: number) => heightAt(weave, (x + SIZE) % SIZE, (y + SIZE) % SIZE, thread);

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dx = h(x + 1, y) - h(x - 1, y);
      const dy = h(x, y + 1) - h(x, y - 1);
      const nx = -dx * strength;
      const ny = -dy * strength;
      const nz = 1;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const i = (y * SIZE + x) * 4;
      image.data[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      image.data[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      image.data[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function roughnessTexture(weave: WeaveKind, thread: number, base: number, variation: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  const image = ctx.createImageData(SIZE, SIZE);

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const h = heightAt(weave, x, y, thread);
      // Thread crowns are smoother than the gaps; holes are the roughest.
      const value = Math.max(0, Math.min(1, base + (0.5 - h) * variation * 2.2));
      const i = (y * SIZE + x) * 4;
      image.data[i] = Math.round(value * 255);
      image.data[i + 1] = Math.round(value * 255);
      image.data[i + 2] = Math.round(value * 255);
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function occlusionTexture(weave: WeaveKind, thread: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  const image = ctx.createImageData(SIZE, SIZE);

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const h = heightAt(weave, x, y, thread);
      const value = Math.max(0.25, Math.min(1, 0.5 + h * 0.55));
      const i = (y * SIZE + x) * 4;
      image.data[i] = Math.round(value * 255);
      image.data[i + 1] = Math.round(value * 255);
      image.data[i + 2] = Math.round(value * 255);
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export interface FabricMaps {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
  repeat: number;
}

const cache = new Map<FabricId, FabricMaps>();

/** The generated map set for one fabric. Textures are shared; never dispose them per mesh. */
export function fabricMaps(fabric: FabricId): FabricMaps {
  const cached = cache.get(fabric);
  if (cached) return cached;
  const surface = FABRIC_SURFACE[fabric] ?? FABRIC_SURFACE.polyester;
  const maps: FabricMaps = {
    normalMap: normalTexture(surface.weave, surface.thread),
    roughnessMap: roughnessTexture(surface.weave, surface.thread, surface.roughness, surface.roughnessVariation),
    aoMap: occlusionTexture(surface.weave, surface.thread),
    repeat: surface.repeat,
  };
  for (const texture of [maps.normalMap, maps.roughnessMap, maps.aoMap]) {
    texture.repeat.set(maps.repeat, maps.repeat);
  }
  maps.normalMap.needsUpdate = true;
  cache.set(fabric, maps);
  return maps;
}
