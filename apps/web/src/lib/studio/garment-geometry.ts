"use client";

// Garment meshes for the 3D Sportswear Studio.
//
// Every garment is real Three.js geometry built here — lofted cloth surfaces, sleeves,
// a solid rib collar, hem and cuff bands with visible edge thickness, and stitched seam
// geometry — not a sprite or a photograph. A garment is described by a table of
// cross-sections (height, half-width, half-depth). The table is Catmull-Rom resampled
// into a smooth loft, low-frequency fold terms break up the surface like hanging fabric,
// and the resulting geometry is what the viewport renders and what the model-info panel
// measures. No numbers in that panel are hard-coded: they are computed from these buffers.

import * as THREE from "three";
import type { GarmentStyle } from "./config";

const TAU = Math.PI * 2;
/**
 * Superellipse exponent for the cross-section. 1 would be a circle, 0 a rectangle:
 * 0.78 gives the slightly flattened tube that a torso actually is.
 */
const EXP = 0.78;

/** One horizontal slice of a garment: height plus its half-width (x) and half-depth (z). */
export interface Section {
  y: number;
  a: number;
  b: number;
}

export interface SurfacePoint {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  rotationY: number;
}

export interface SleevePart {
  geometry: THREE.BufferGeometry;
  /** Frame on the outer face of the sleeve, for sleeve-mounted logos and text. */
  anchor: { position: THREE.Vector3; quaternion: THREE.Quaternion };
  cuff: THREE.BufferGeometry;
  /** Surface sampler in world space: (angle around the sleeve, metres from the head). */
  surface: (angle: number, distance: number) => SurfacePoint;
  /** Distance from the sleeve head to its opening, in metres. */
  length: number;
}

export interface GarmentMesh {
  style: GarmentStyle;
  body: THREE.BufferGeometry;
  /** Shoulder surface above the seam, from the torso rim up to the neck opening. */
  shoulder: THREE.BufferGeometry | null;
  sleeves: SleevePart[];
  collar: THREE.BufferGeometry;
  neckInside: THREE.BufferGeometry | null;
  trims: THREE.BufferGeometry[];
  extras: THREE.BufferGeometry[];
  /** Real stitch dashes along the seams (small geometry, not painted lines). */
  stitches: THREE.BufferGeometry[];
  /** Raised seam ridges: side seams and the shoulder seam. */
  seams: THREE.BufferGeometry[];
  surface: (angle: number, y: number) => SurfacePoint;
  minY: number;
  maxY: number;
}

// ---------------------------------------------------------------------------
// Maths helpers
// ---------------------------------------------------------------------------

function superellipse(a: number, b: number, theta: number): [number, number] {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  const x = a * Math.sign(s) * Math.pow(Math.abs(s), EXP);
  const z = b * Math.sign(c) * Math.pow(Math.abs(c), EXP);
  return [x, z];
}

/** Outward normal of |x/a|^n + |z/b|^n = 1 at (x, z). */
function normalAt(a: number, b: number, x: number, z: number): THREE.Vector3 {
  const n = 2 / EXP;
  const nx = (n / a) * Math.pow(Math.abs(x / a), n - 1) * Math.sign(x);
  const nz = (n / b) * Math.pow(Math.abs(z / b), n - 1) * Math.sign(z);
  const v = new THREE.Vector3(nx, 0, nz);
  if (v.lengthSq() < 1e-9) v.set(0, 0, 1);
  return v.normalize();
}

/**
 * Makes a swept surface face outward. The grid winding depends on the parameter direction,
 * so a yoke that is built inward-out would otherwise be lit as if it were the inside of
 * the garment and render as a dark patch.
 */
function orientOutward(geometry: THREE.BufferGeometry) {
  const position = geometry.getAttribute("position") as THREE.BufferAttribute;
  const normal = geometry.getAttribute("normal") as THREE.BufferAttribute;
  if (!position || !normal) return geometry;
  let score = 0;
  const step = Math.max(1, Math.floor(position.count / 240));
  for (let i = 0; i < position.count; i += step) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const len = Math.hypot(x, z);
    if (len < 1e-4) continue;
    score += (normal.getX(i) * x + normal.getZ(i) * z) / len;
  }
  if (score < 0) {
    const index = geometry.getIndex();
    if (index) {
      for (let i = 0; i < index.count; i += 3) {
        const b = index.getX(i + 1);
        index.setX(i + 1, index.getX(i + 2));
        index.setX(i + 2, b);
      }
      index.needsUpdate = true;
    }
    geometry.computeVertexNormals();
  }
  return geometry;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/** Smooths the coarse section table into `rows` slices so the loft has no visible facets. */
function resample(table: Section[], rows: number): Section[] {
  const n = table.length;
  const out: Section[] = [];
  for (let i = 0; i < rows; i++) {
    const u = (i / (rows - 1)) * (n - 1);
    const i1 = Math.min(n - 1, Math.floor(u));
    const i0 = Math.max(0, i1 - 1);
    const i2 = Math.min(n - 1, i1 + 1);
    const i3 = Math.min(n - 1, i1 + 2);
    const t = u - i1;
    out.push({
      y: catmullRom(table[i0].y, table[i1].y, table[i2].y, table[i3].y, t),
      a: Math.max(0.012, catmullRom(table[i0].a, table[i1].a, table[i2].a, table[i3].a, t)),
      b: Math.max(0.012, catmullRom(table[i0].b, table[i1].b, table[i2].b, table[i3].b, t)),
    });
  }
  for (let i = 1; i < out.length; i++) {
    if (out[i].y <= out[i - 1].y) out[i].y = out[i - 1].y + 1e-4;
  }
  return out;
}

/**
 * Cloth surface displacement. A real jersey is not a turned wooden form: it carries soft
 * vertical creases down the body, tension lines that radiate from the armpits, and a
 * slightly heavier fold where the hem hangs free. All terms are metres.
 */
function foldAt(theta: number, y: number, t: number, amount: number) {
  if (!amount) return 0;
  const edge = Math.min(1, Math.max(0, t));
  // Folds swell away from the stiff hem band and fade again towards the shoulder seam.
  const falloff = Math.pow(1 - edge, 1.08) * (0.34 + 0.66 * Math.min(1, edge * 5));
  // Mostly vertical creases (high frequency around the torso), lightly wobbled by height.
  const ripple =
    0.6 * Math.sin(theta * 6 + 0.7 * Math.sin(y * 9)) +
    0.27 * Math.sin(theta * 11 - y * 4.2 + 1.7) +
    0.13 * Math.sin(theta * 19 + y * 26 + 3.1);
  // Tension lines under the arms: a diagonal wave that only exists near the armpits.
  const armpit = Math.exp(-Math.pow((edge - 0.78) / 0.16, 2));
  const tension =
    armpit * 0.5 * Math.sin(theta * 3.2 + edge * 22) * Math.pow(Math.abs(Math.sin(theta)), 0.6);
  return amount * falloff * (ripple + tension);
}

// ---------------------------------------------------------------------------
// Surface builders
// ---------------------------------------------------------------------------

function loft(
  sections: Section[],
  cols: number,
  opts: { drape?: number; thetaStart?: number; thetaLength?: number } = {}
): THREE.BufferGeometry {
  const rows = sections.length;
  const drape = opts.drape ?? 0;
  const thetaStart = opts.thetaStart ?? 0;
  const thetaLength = opts.thetaLength ?? TAU;
  const minY = sections[0].y;
  const span = Math.max(1e-6, sections[rows - 1].y - minY);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < rows; i++) {
    const s = sections[i];
    const t = (s.y - minY) / span;
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const theta = thetaStart + u * thetaLength;
      const fold = foldAt(theta, s.y, t, drape);
      const [x, z] = superellipse(s.a + fold, s.b + fold * 0.85, theta);
      positions.push(x, s.y, z);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  orientOutward(geometry);
  geometry.computeBoundingSphere();
  return geometry;
}

/** A tube hanging along local -Y, used for short legs. */
function tube(opts: {
  length: number;
  rTopX: number;
  rTopZ: number;
  rBotX: number;
  rBotZ: number;
  rows: number;
  cols: number;
  bend?: number;
  drape?: number;
}): THREE.BufferGeometry {
  const { length, rTopX, rTopZ, rBotX, rBotZ, rows, cols, bend = 0, drape = 0 } = opts;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    const y = -length * t;
    const cx = bend * (1 - Math.cos((t * Math.PI) / 2));
    const rx = rTopX + (rBotX - rTopX) * t;
    const rz = rTopZ + (rBotZ - rTopZ) * t;
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const theta = u * TAU;
      const wobble = drape * Math.sin(theta * 4 + t * 9) * (1 - t);
      const [x, z] = superellipse(rx + wobble, rz + wobble, theta);
      positions.push(cx + x, y, z);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

interface SleeveRing {
  t: number;
  rx: number;
  rz: number;
}

/** Lateral drift of a hanging tube, so a sleeve curves out of the shoulder. */
function bendOffset(bend: number, t: number) {
  return bend * (1 - Math.cos((t * Math.PI) / 2));
}

/**
 * The shoulder surface itself: it runs from the torso's top rim inward and upward to the
 * neck opening. This is what gives the garment sloped shoulders and a real neck hole.
 */
function shoulderCap(rimA: number, rimB: number, rows = 24, cols = 144): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rows; i++) {
    const v = i / rows;
    // Start slightly below the body rim and inside it, so the yoke grows out of the torso
    // instead of meeting it at a visible shelf.
    const radial = 0.035 + Math.pow(v, 0.92) * 0.965;
    const rise = Math.pow(v, 1.15) * 1.03 - 0.03;
    const a = rimA + (NECK_A - rimA) * radial;
    const b = rimB + (NECK_B - rimB) * radial;
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const theta = u * TAU;
      const y = RIM_Y + (neckY(theta) - RIM_Y) * rise;
      // Soft shoulder bone: a small bump over each shoulder keeps the yoke from
      // reading as a flat lid.
      const shoulderBone = 0.004 * Math.pow(Math.sin(theta * 2), 2) * (1 - v) * Math.sin(Math.PI * v);
      const [x, z] = superellipse(a, b, theta);
      positions.push(x, y + shoulderBone, z);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  orientOutward(geometry);
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Sweeps a closed cross-section around a neck-like ellipse. Used for the rib collar,
 * the hem band and the cuffs: a rectangle with rounded corners has real edge thickness,
 * so the opening shows fabric depth instead of an infinitely thin painted ring.
 */
function sweepClosed(
  sectionAt: (theta: number, yAt: number) => { centre: THREE.Vector3; radial: THREE.Vector3; points: [number, number][] },
  cols: number
): THREE.BufferGeometry {
  const ringPoints = sectionAt(0, 0).points.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= cols; j++) {
    const u = j / cols;
    const theta = u * TAU;
    const info = sectionAt(theta, 0);
    for (let i = 0; i < ringPoints; i++) {
      const [radialOffset, yOffset] = info.points[i];
      const p = info.centre.clone().addScaledVector(info.radial, radialOffset);
      p.y += yOffset;
      positions.push(p.x, p.y, p.z);
      uvs.push(u, i / ringPoints);
    }
  }

  for (let j = 0; j < cols; j++) {
    for (let i = 0; i < ringPoints; i++) {
      const i2 = (i + 1) % ringPoints;
      const a = j * ringPoints + i;
      const b = j * ringPoints + i2;
      const c = (j + 1) * ringPoints + i;
      const d = (j + 1) * ringPoints + i2;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  orientOutward(geometry);
  geometry.computeBoundingSphere();
  return geometry;
}

/** Rounded rectangle cross-section: [radial offset from the wall, height offset]. */
function roundedRectSection(thickness: number, height: number, corner = 0.0016, segments = 3): [number, number][] {
  const h = thickness / 2;
  const r = Math.min(corner, h, height / 2);
  const pts: [number, number][] = [];
  const corners: Array<[number, number, number]> = [
    [h - r, height - r, 0],
    [-(h - r), height - r, Math.PI / 2],
    [-(h - r), r, Math.PI],
    [h - r, r, -Math.PI / 2],
  ];
  for (const [cx, cy, start] of corners) {
    for (let s = 0; s <= segments; s++) {
      const angle = start + (s / segments) * (Math.PI / 2);
      pts.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]);
    }
  }
  return pts;
}

/** Rib collar: a solid band that follows the front scoop and the higher back neck. */
function collarRib(baseA: number, baseB: number, height: number, thickness: number, cols = 112) {
  return sweepClosed((theta) => {
    const [x, z] = superellipse(baseA, baseB, theta);
    const normal = normalAt(baseA, baseB, x, z);
    return {
      centre: new THREE.Vector3(x, neckY(theta), z),
      radial: normal,
      points: roundedRectSection(thickness, height, 0.0022, 3),
    };
  }, cols);
}

/**
 * A sleeve built from a radius profile along its length, so the head can tuck into the
 * shoulder and the tube tapers down to the opening instead of sitting on it as a nub.
 */
function sleeveGeometry(opts: {
  rings: SleeveRing[];
  length: number;
  bend: number;
  rows: number;
  cols: number;
  drape?: number;
}): THREE.BufferGeometry {
  const { rings, length, bend, rows, cols, drape = 0 } = opts;
  const n = rings.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    const u = t * (n - 1);
    const i1 = Math.min(n - 1, Math.floor(u));
    const i0 = Math.max(0, i1 - 1);
    const i2 = Math.min(n - 1, i1 + 1);
    const i3 = Math.min(n - 1, i1 + 2);
    const f = u - i1;
    const rx = Math.max(0.006, catmullRom(rings[i0].rx, rings[i1].rx, rings[i2].rx, rings[i3].rx, f));
    const rz = Math.max(0.006, catmullRom(rings[i0].rz, rings[i1].rz, rings[i2].rz, rings[i3].rz, f));
    const y = -length * t;
    const cx = bendOffset(bend, t);
    for (let j = 0; j <= cols; j++) {
      const w = j / cols;
      const theta = w * TAU;
      // Soft drape folds, strongest near the cuff where the fabric hangs free.
      const wobble = drape * Math.sin(theta * 4.5 + t * 7.5) * Math.pow(t, 0.7);
      const [x, z] = superellipse(rx + wobble, rz + wobble, theta);
      positions.push(cx + x, y, z);
      uvs.push(w, t);
    }
  }

  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  // Seal the head so the sleeve never shows a hollow disc where it meets the shoulder.
  const center = positions.length / 3;
  positions.push(bendOffset(bend, 0), 0, 0);
  uvs.push(0.5, 0);
  for (let j = 0; j < cols; j++) indices.push(center, j + 1, j);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  orientOutward(geometry);
  geometry.computeBoundingSphere();
  return geometry;
}

/** Short band at the sleeve opening with real thickness, so the cuff reads as a separate piece. */
function cuffBand(rx: number, rz: number, length: number, thickness: number, cols = 64): THREE.BufferGeometry {
  return sweepClosed((theta) => {
    const [x, z] = superellipse(rx, rz, theta);
    const normal = normalAt(rx, rz, x, z);
    return {
      centre: new THREE.Vector3(x, -length, z),
      radial: normal,
      points: roundedRectSection(thickness, length, 0.0012, 2),
    };
  }, cols);
}

/** A patch laid onto the garment surface — used for the polo placket and colour panels. */
export function surfacePatch(
  surface: (angle: number, y: number) => SurfacePoint,
  angleFrom: number,
  angleTo: number,
  yFrom: number,
  yTo: number,
  cols: number,
  rows: number,
  lift: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rows; i++) {
    const v = i / rows;
    const y = yFrom + (yTo - yFrom) * v;
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const angle = angleFrom + (angleTo - angleFrom) * u;
      const point = surface(angle, y);
      const p = point.position.clone().addScaledVector(point.normal, lift);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A decal patch that follows the cloth. The logo/text rectangle is rotated inside the
 * garment's tangent plane and then projected onto the measured surface, so a print bends
 * around the chest instead of cutting through it as a flat card would.
 */
export function curvedDecalGeometry(
  surface: (angle: number, y: number) => SurfacePoint,
  anchor: { angle: number; y: number },
  width: number,
  height: number,
  rotationDeg: number,
  lift = 0.0026
): THREE.BufferGeometry {
  const centre = surface(anchor.angle, anchor.y);
  // Approximate the local radius from the surface curvature around the anchor.
  const probe = surface(anchor.angle + 0.02, anchor.y);
  const arc = probe.position.distanceTo(centre.position);
  const radius = Math.max(0.02, arc / 0.02);
  const angleSpan = width / radius;
  const anglePerMetre = angleSpan / Math.max(1e-4, width);

  const cols = 10;
  const rows = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rot = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);

  for (let i = 0; i <= rows; i++) {
    const v = i / rows;
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      // Local decal coordinates in metres, rotated around the decal centre.
      const lx = (u - 0.5) * width;
      const ly = (v - 0.5) * height;
      const rx = lx * cos - ly * sin;
      const ry = lx * sin + ly * cos;
      const angle = anchor.angle + rx * anglePerMetre;
      const y = anchor.y + ry;
      const point = surface(angle, y);
      const p = point.position.clone().addScaledVector(point.normal, lift);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Returns a function that maps (angle, height) onto the *rendered* garment surface, so
 * logos and text sit exactly on the cloth instead of floating in front of it.
 */
function makeSurface(sections: Section[], drape: number) {
  const minY = sections[0].y;
  const maxY = sections[sections.length - 1].y;
  const span = Math.max(1e-6, maxY - minY);

  return (angle: number, y: number): SurfacePoint => {
    const yy = Math.min(maxY - 0.004, Math.max(minY + 0.004, y));
    let a = sections[0].a;
    let b = sections[0].b;
    for (let i = 1; i < sections.length; i++) {
      if (yy <= sections[i].y) {
        const s0 = sections[i - 1];
        const s1 = sections[i];
        const f = (yy - s0.y) / Math.max(1e-6, s1.y - s0.y);
        a = s0.a + (s1.a - s0.a) * f;
        b = s0.b + (s1.b - s0.b) * f;
        break;
      }
      a = sections[i].a;
      b = sections[i].b;
    }
    const t = (yy - minY) / span;
    const fold = foldAt(angle, yy, t, drape);
    const ra = a + fold;
    const rb = b + fold * 0.85;
    const [x, z] = superellipse(ra, rb, angle);
    const normal = normalAt(ra, rb, x, z);
    return {
      position: new THREE.Vector3(x, yy, z).addScaledVector(normal, 0.0022),
      normal,
      rotationY: Math.atan2(normal.x, normal.z),
    };
  };
}

// ---------------------------------------------------------------------------
// Seam and stitch geometry
// ---------------------------------------------------------------------------

/** Joins transformed geometries into one buffer, so 200 stitches cost one draw call. */
function mergeGeometries(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let offset = 0;

  for (const geometry of list) {
    const position = geometry.getAttribute("position") as THREE.BufferAttribute;
    const normal = geometry.getAttribute("normal") as THREE.BufferAttribute | undefined;
    const uv = geometry.getAttribute("uv") as THREE.BufferAttribute | undefined;
    for (let i = 0; i < position.count; i++) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      normals.push(normal ? normal.getX(i) : 0, normal ? normal.getY(i) : 1, normal ? normal.getZ(i) : 0);
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    const index = geometry.getIndex();
    if (index) {
      for (let i = 0; i < index.count; i++) indices.push(index.getX(i) + offset);
    } else {
      for (let i = 0; i < position.count; i++) indices.push(i + offset);
    }
    offset += position.count;
    geometry.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Real stitch dashes along a path: short thread segments with a gap between them, raised
 * slightly off the cloth. This is geometry, not a painted line, so it catches the light
 * like thread does.
 */
function stitchDashes(points: THREE.Vector3[], opts: { closed?: boolean; dash?: number; gap?: number; radius?: number } = {}) {
  const dash = opts.dash ?? 0.0055;
  const gap = opts.gap ?? 0.0038;
  const radius = opts.radius ?? 0.00085;
  const curve = new THREE.CatmullRomCurve3(points, opts.closed ?? false, "catmullrom", 0.4);
  const total = curve.getLength();
  const step = dash + gap;
  const count = Math.max(1, Math.floor(total / step));
  const zAxis = new THREE.Vector3(0, 0, 1);
  const up = new THREE.Vector3(0, 1, 0);
  const parts: THREE.BufferGeometry[] = [];

  for (let i = 0; i < count; i++) {
    const u = (i * step + dash / 2) / total;
    const point = curve.getPointAt(Math.min(0.999, Math.max(0.001, u)));
    const tangent = curve.getTangentAt(Math.min(0.999, Math.max(0.001, u)));
    const quaternion = new THREE.Quaternion().setFromUnitVectors(zAxis, tangent);
    // Sit the thread on the surface: the caller passes points already lifted slightly.
    const geometry = new THREE.CapsuleGeometry(radius, dash * 0.72, 2, 5);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, tangent));
    geometry.applyMatrix4(new THREE.Matrix4().compose(point, quaternion.identity(), new THREE.Vector3(1, 1, 1)));
    parts.push(geometry);
  }

  return mergeGeometries(parts);
}

/** A thin raised welt that runs along a seam, under the stitch dashes. */
function seamWelt(points: THREE.Vector3[], closed: boolean, thickness = 0.0016) {
  const curve = new THREE.CatmullRomCurve3(points, closed, "catmullrom", 0.35);
  const geometry = new THREE.TubeGeometry(curve, Math.max(24, Math.floor(curve.getLength() * 900)), thickness, 4, closed);
  return geometry;
}

// ---------------------------------------------------------------------------
// Garment definitions (metres — a real adult medium fits inside these numbers)
// ---------------------------------------------------------------------------

/**
 * Torso of a t-shirt / jersey / polo from the hem up to the shoulder seam. It deliberately
 * stops at RIM_Y: everything above that line is the shoulder surface, so the garment has
 * a sloped shoulder with an open neck instead of a closed dome.
 */
const TOP_SECTIONS: Section[] = [
  { y: 0.0, a: 0.2305, b: 0.1095 },
  { y: 0.04, a: 0.2365, b: 0.112 },
  { y: 0.12, a: 0.2405, b: 0.1145 },
  { y: 0.22, a: 0.2435, b: 0.1165 },
  { y: 0.3, a: 0.2455, b: 0.118 },
  { y: 0.4, a: 0.2535, b: 0.1235 },
  { y: 0.48, a: 0.2595, b: 0.128 },
  { y: 0.55, a: 0.2605, b: 0.129 },
  { y: 0.6, a: 0.2595, b: 0.1275 },
  { y: 0.638, a: 0.252, b: 0.1235 },
  { y: 0.664, a: 0.245, b: 0.1195 },
];

const HIP_SECTIONS: Section[] = [
  { y: 0.26, a: 0.206, b: 0.117 },
  { y: 0.32, a: 0.198, b: 0.112 },
  { y: 0.375, a: 0.19, b: 0.107 },
  { y: 0.42, a: 0.186, b: 0.104 },
];

/** Shoulder seam: the torso ends here and the shoulder surface takes over. */
const RIM_Y = 0.664;
const RIM_A = 0.245;
const RIM_B = 0.1195;

/** Neck opening — an oval that dips at the front and sits higher at the back. */
const NECK_A = 0.086;
const NECK_B = 0.068;
const NECK_Y_FRONT = 0.686;
const NECK_Y_BACK = 0.714;

function neckY(theta: number) {
  return (NECK_Y_FRONT + NECK_Y_BACK) / 2 - ((NECK_Y_BACK - NECK_Y_FRONT) / 2) * Math.cos(theta);
}

/** Points around a horizontal circle on the torso, raised off the cloth. */
function ringPoints(surface: (a: number, y: number) => SurfacePoint, y: number, lift = 0.0016, count = 72) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TAU;
    const point = surface(angle, y);
    points.push(point.position.clone().addScaledVector(point.normal, lift));
  }
  return points;
}

function buildTop(style: GarmentStyle): GarmentMesh {
  const drape = style === "polo" ? 0.0028 : 0.0048;
  const sections = resample(TOP_SECTIONS, 48);
  const body = loft(sections, 144, { drape });
  const shoulder = shoulderCap(RIM_A * 1.02, RIM_B * 1.02, 24, 144);
  const surface = makeSurface(sections, drape);

  const sleeveLength = style === "polo" ? 0.245 : style === "tshirt" ? 0.195 : 0.208;
  const sleeveTilt = style === "polo" ? 0.32 : 0.38;
  const sleeves: SleevePart[] = [];
  const sleeveStitchParts: THREE.BufferGeometry[] = [];
  const cuffTrims: THREE.BufferGeometry[] = [];

  for (const side of [1, -1] as const) {
    const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, side * sleeveTilt));
    // The head of the sleeve starts inside the torso, so the shoulder covers the join.
    const origin = new THREE.Vector3(side * 0.188, 0.582, 0);
    const matrix = new THREE.Matrix4().compose(origin, quaternion, new THREE.Vector3(1, 1, 1));
    const bend = side * 0.007;

    // Radius profile: tucked-in head, slim upper arm, widening to the sleeve opening.
    const rings: SleeveRing[] = [
      { t: 0.0, rx: 0.071, rz: 0.078 },
      { t: 0.16, rx: 0.071, rz: 0.08 },
      { t: 0.4, rx: 0.077, rz: 0.086 },
      { t: 0.66, rx: 0.08, rz: 0.089 },
      { t: 0.88, rx: 0.081, rz: 0.09 },
      { t: 1.0, rx: 0.0775, rz: 0.0865 },
    ];

    const geometry = sleeveGeometry({
      rings,
      length: sleeveLength,
      bend,
      rows: 34,
      cols: 72,
      drape: 0.0017,
    }).applyMatrix4(matrix);

    const end = rings[rings.length - 1];
    const cuff = cuffBand(end.rx * 1.05, end.rz * 1.05, 0.024, 0.0032, 72)
      .applyMatrix4(new THREE.Matrix4().makeTranslation(bend, -sleeveLength + 0.024, 0))
      .applyMatrix4(matrix);
    cuffTrims.push(cuff);

    // Outer face of the sleeve, a little past mid-length.
    const anchorLocal = new THREE.Vector3(side * rings[3].rx * 1.02, -sleeveLength * 0.6, 0);
    const anchorQuat = quaternion
      .clone()
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (side * Math.PI) / 2));

    // Stitch ring just above the cuff, in sleeve-local space.
    const stitchRing: THREE.Vector3[] = [];
    for (let i = 0; i < 40; i++) {
      const theta = (i / 40) * TAU;
      const [x, z] = superellipse(end.rx * 1.055, end.rz * 1.055, theta);
      stitchRing.push(new THREE.Vector3(bend + x, -sleeveLength + 0.028, z));
    }
    const cuffStitch = stitchDashes(stitchRing, { closed: true, dash: 0.004, gap: 0.0032, radius: 0.0007 });
    cuffStitch.applyMatrix4(matrix);
    sleeveStitchParts.push(cuffStitch);

    sleeves.push({
      geometry,
      cuff,
      surface: (angle: number, distance: number) => {
        const t = Math.min(1, Math.max(0, distance / sleeveLength));
        const u = t * (rings.length - 1);
        const i1 = Math.min(rings.length - 1, Math.floor(u));
        const i2 = Math.min(rings.length - 1, i1 + 1);
        const f = u - i1;
        const rx = rings[i1].rx + (rings[i2].rx - rings[i1].rx) * f;
        const rz = rings[i1].rz + (rings[i2].rz - rings[i1].rz) * f;
        const [x, z] = superellipse(rx, rz, angle);
        const local = new THREE.Vector3(bendOffset(bend, t) + x, -distance, z);
        const world = local.clone().applyMatrix4(matrix);
        const normal = normalAt(rx, rz, x, z).applyQuaternion(quaternion);
        return { position: world, normal, rotationY: Math.atan2(normal.x, normal.z) };
      },
      length: sleeveLength,
      anchor: { position: anchorLocal.applyMatrix4(matrix), quaternion: anchorQuat },
    });
  }

  // Collar band. A polo collar is taller; a crew neck is a short rib.
  const collar = collarRib(NECK_A + 0.0008, NECK_B + 0.0008, style === "polo" ? 0.038 : 0.016, 0.0036, 128);

  // Inside of the neck: a dark lining bowl, so looking into the collar shows the back of
  // the garment and never the background through the hole.
  const neckLining = loft(
    resample(
      [
        { y: NECK_Y_FRONT - 0.075, a: 0.024, b: 0.02 },
        { y: NECK_Y_FRONT - 0.045, a: NECK_A - 0.024, b: NECK_B - 0.022 },
        { y: NECK_Y_FRONT - 0.02, a: NECK_A - 0.012, b: NECK_B - 0.011 },
        { y: NECK_Y_BACK + 0.012, a: NECK_A - 0.003, b: NECK_B - 0.003 },
      ],
      12
    ),
    72
  );
  const neckCap = new THREE.CircleGeometry(0.024, 28);
  neckCap.rotateX(-Math.PI / 2);
  neckCap.scale(1, 1, 0.84);
  neckCap.translate(0, NECK_Y_FRONT - 0.075, 0);
  const neckInside = mergeGeometries([neckLining, neckCap]);

  // Hem band with thickness, sampled from the cloth surface so it follows the drape.
  const hemBand = sweepClosed((theta) => {
    const point = surface(theta, 0.012);
    return {
      centre: point.position,
      radial: point.normal,
      points: roundedRectSection(0.0044, 0.026, 0.0018, 2).map(
        ([r, y]) => [r, y - 0.013] as [number, number]
      ),
    };
  }, 144);

  const trims: THREE.BufferGeometry[] = [hemBand, ...cuffTrims];

  const extras: THREE.BufferGeometry[] = [];
  if (style === "polo") {
    // Placket: a raised strip from the collar down the centre front.
    extras.push(surfacePatch(surface, -0.15, 0.15, 0.5, RIM_Y - 0.004, 6, 16, 0.0024));
    // Three buttons on the placket.
    for (let i = 0; i < 3; i++) {
      const y = 0.545 + i * 0.038;
      const point = surface(0, y);
      const button = new THREE.CylinderGeometry(0.0072, 0.0072, 0.0042, 20);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), point.normal);
      button.applyMatrix4(
        new THREE.Matrix4().compose(
          point.position.clone().addScaledVector(point.normal, 0.0038),
          quaternion,
          new THREE.Vector3(1, 1, 1)
        )
      );
      extras.push(button);
    }
  }

  // ---- Stitches and seams ---------------------------------------------------
  const stitches: THREE.BufferGeometry[] = [];
  const seams: THREE.BufferGeometry[] = [];

  // Hem: a double needle stitch just above the band.
  const hemStitchRing = ringPoints(surface, 0.03, 0.0018, 96);
  stitches.push(stitchDashes(hemStitchRing, { closed: true, dash: 0.006, gap: 0.004, radius: 0.0008 }));

  // Shoulder seam, where the yoke joins the body.
  const shoulderSeamRing = ringPoints(surface, RIM_Y - 0.004, 0.0018, 96);
  stitches.push(stitchDashes(shoulderSeamRing, { closed: true, dash: 0.005, gap: 0.0036, radius: 0.00075 }));
  seams.push(seamWelt(ringPoints(surface, RIM_Y - 0.004, 0.0011, 96), true, 0.0013));

  // Side seams down each flank.
  for (const angle of [Math.PI / 2, -Math.PI / 2]) {
    const line: THREE.Vector3[] = [];
    for (let i = 0; i <= 30; i++) {
      const y = 0.032 + (i / 30) * (RIM_Y - 0.05);
      const point = surface(angle, y);
      line.push(point.position.clone().addScaledVector(point.normal, 0.0017));
    }
    stitches.push(stitchDashes(line, { dash: 0.0052, gap: 0.0036, radius: 0.00075 }));
    seams.push(seamWelt(line, false, 0.0011));
  }

  // Armhole seam: a curve around each shoulder where the sleeve is set in.
  for (const side of [1, -1] as const) {
    const line: THREE.Vector3[] = [];
    for (let i = 0; i <= 22; i++) {
      const v = i / 22;
      const angle = side * (Math.PI / 2 - 0.5 + v * 0.34);
      const y = 0.585 + Math.sin(v * Math.PI) * 0.075;
      const point = surface(angle, y);
      line.push(point.position.clone().addScaledVector(point.normal, 0.002));
    }
    stitches.push(stitchDashes(line, { dash: 0.0048, gap: 0.0034, radius: 0.0007 }));
  }

  // Collar: stitch ring at the base of the rib and at its top edge.
  for (const y of [NECK_Y_FRONT + 0.002, NECK_Y_FRONT + 0.024]) {
    const ring: THREE.Vector3[] = [];
    for (let i = 0; i < 72; i++) {
      const theta = (i / 72) * TAU;
      const [x, z] = superellipse(NECK_A + 0.0042, NECK_B + 0.0042, theta);
      ring.push(new THREE.Vector3(x, neckY(theta) + (y - NECK_Y_FRONT), z));
    }
    stitches.push(stitchDashes(ring, { closed: true, dash: 0.0038, gap: 0.003, radius: 0.00065 }));
  }

  stitches.push(...sleeveStitchParts);

  return {
    style,
    body,
    shoulder,
    sleeves,
    collar,
    neckInside,
    trims,
    extras,
    stitches,
    seams,
    surface,
    minY: 0,
    maxY: NECK_Y_BACK + 0.03,
  };
}

function buildShorts(): GarmentMesh {
  const drape = 0.0022;
  const sections = resample(HIP_SECTIONS, 22);
  const body = loft(sections, 112, { drape });
  const surface = makeSurface(sections, drape);

  const legLength = 0.25;
  const sleeves: SleevePart[] = [];
  const trims: THREE.BufferGeometry[] = [];
  const stitches: THREE.BufferGeometry[] = [];

  for (const side of [1, -1] as const) {
    const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, side * 0.055));
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(side * 0.1, 0.275, 0),
      quaternion,
      new THREE.Vector3(1, 1, 1)
    );
    const geometry = tube({
      length: legLength,
      rTopX: 0.105,
      rTopZ: 0.101,
      rBotX: 0.098,
      rBotZ: 0.094,
      rows: 22,
      cols: 64,
      bend: side * 0.008,
      drape: 0.0024,
    }).applyMatrix4(matrix);

    const cuff = cuffBand(0.0995, 0.0955, 0.02, 0.003, 64)
      .applyMatrix4(new THREE.Matrix4().makeTranslation(0, -legLength + 0.02, 0))
      .applyMatrix4(matrix);
    trims.push(cuff);

    const stitchRing: THREE.Vector3[] = [];
    for (let i = 0; i < 40; i++) {
      const theta = (i / 40) * TAU;
      const [x, z] = superellipse(0.1005, 0.0965, theta);
      stitchRing.push(new THREE.Vector3(x, -legLength + 0.024, z));
    }
    const legStitch = stitchDashes(stitchRing, { closed: true, dash: 0.004, gap: 0.0032, radius: 0.0007 });
    legStitch.applyMatrix4(matrix);
    stitches.push(legStitch);

    sleeves.push({
      geometry,
      cuff,
      anchor: {
        position: new THREE.Vector3(side * 0.1, -legLength * 0.4, 0).applyMatrix4(matrix),
        quaternion: quaternion
          .clone()
          .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (side * Math.PI) / 2)),
      },
      surface: (angle: number, distance: number) => {
        const t = Math.min(1, Math.max(0, distance / legLength));
        const rx = 0.105 + (0.098 - 0.105) * t;
        const rz = 0.101 + (0.094 - 0.101) * t;
        const [x, z] = superellipse(rx, rz, angle);
        const local = new THREE.Vector3(side * 0.008 * (1 - Math.cos((t * Math.PI) / 2)) + x, -distance, z);
        const world = local.clone().applyMatrix4(matrix);
        const normal = normalAt(rx, rz, x, z).applyQuaternion(quaternion);
        return { position: world, normal, rotationY: Math.atan2(normal.x, normal.z) };
      },
      length: legLength,
    });
  }

  // Waistband with thickness and a drawcord channel look.
  const collar = sweepClosed((theta) => {
    const point = surface(theta, 0.398);
    return {
      centre: point.position,
      radial: point.normal,
      points: roundedRectSection(0.0046, 0.046, 0.002, 2).map(([r, y]) => [r, y - 0.023] as [number, number]),
    };
  }, 112);

  const hemStitch = stitchDashes(ringPoints(surface, 0.02, 0.0018, 80), {
    closed: true,
    dash: 0.005,
    gap: 0.0036,
    radius: 0.0007,
  });
  stitches.push(hemStitch);

  return {
    style: "shorts",
    body,
    shoulder: null,
    sleeves,
    collar,
    neckInside: null,
    trims,
    extras: [],
    stitches,
    seams: [],
    surface,
    minY: 0.01,
    maxY: 0.42,
  };
}

const cache = new Map<GarmentStyle, GarmentMesh>();

/** Builds (and memoises) the mesh for a garment style. */
export function getGarmentMesh(style: GarmentStyle): GarmentMesh {
  const cached = cache.get(style);
  if (cached) return cached;
  const built = style === "shorts" ? buildShorts() : buildTop(style);
  cache.set(style, built);
  return built;
}

// ---------------------------------------------------------------------------
// Measurements
// ---------------------------------------------------------------------------

export interface MeshStats {
  triangles: number;
  vertices: number;
  dimensionsMm: { x: number; y: number; z: number };
  surfaceAreaCm2: number;
  volumeCm3: number;
  boundaryEdges: number;
  nonManifoldEdges: number;
  degenerateTriangles: number;
  closed: boolean;
}

/**
 * Measures the actual buffers: bounding box, triangle count, surface area, signed volume
 * and edge topology. Used by the MODEL INFO / PRINT CHECK panel, so it has to be real.
 */
export function computeMeshStats(geometries: THREE.BufferGeometry[]): MeshStats {
  const box = new THREE.Box3();
  let triangles = 0;
  let vertices = 0;
  let area = 0;
  let volume = 0;
  let degenerate = 0;
  let boundary = 0;
  let nonManifold = 0;

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();

  for (const geometry of geometries) {
    const position = geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (!position) continue;
    const index = geometry.getIndex();
    vertices += position.count;

    const edges = new Map<string, number>();
    const count = index ? index.count : position.count;
    triangles += Math.floor(count / 3);

    for (let i = 0; i < count; i += 3) {
      const i0 = index ? index.getX(i) : i;
      const i1 = index ? index.getX(i + 1) : i + 1;
      const i2 = index ? index.getX(i + 2) : i + 2;

      a.fromBufferAttribute(position, i0);
      b.fromBufferAttribute(position, i1);
      c.fromBufferAttribute(position, i2);
      box.expandByPoint(a);
      box.expandByPoint(b);
      box.expandByPoint(c);

      ab.subVectors(b, a);
      ac.subVectors(c, a);
      cross.crossVectors(ab, ac);
      const triArea = cross.length() / 2;
      if (triArea < 1e-11) degenerate += 1;
      area += triArea;
      volume += a.dot(cross) / 6;

      const key = (i0 < i1 ? `${i0}_${i1}` : `${i1}_${i0}`);
      edges.set(key, (edges.get(key) ?? 0) + 1);
      const key2 = (i1 < i2 ? `${i1}_${i2}` : `${i2}_${i1}`);
      edges.set(key2, (edges.get(key2) ?? 0) + 1);
      const key3 = (i2 < i0 ? `${i2}_${i0}` : `${i0}_${i2}`);
      edges.set(key3, (edges.get(key3) ?? 0) + 1);
    }

    for (const uses of edges.values()) {
      if (uses === 1) boundary += 1;
      else if (uses > 2) nonManifold += 1;
    }
  }

  const size = box.isEmpty() ? new THREE.Vector3() : box.getSize(new THREE.Vector3());

  return {
    triangles,
    vertices,
    dimensionsMm: {
      x: Math.round(size.x * 1000),
      y: Math.round(size.y * 1000),
      z: Math.round(size.z * 1000),
    },
    surfaceAreaCm2: area * 10000,
    volumeCm3: Math.abs(volume) * 1_000_000,
    boundaryEdges: boundary,
    nonManifoldEdges: nonManifold,
    degenerateTriangles: degenerate,
    closed: boundary === 0 && nonManifold === 0,
  };
}

/** All geometries of a garment, in the order the stats panel measures them. */
export function garmentGeometries(mesh: GarmentMesh): THREE.BufferGeometry[] {
  const list: THREE.BufferGeometry[] = [mesh.body, mesh.collar, ...mesh.trims, ...mesh.extras, ...mesh.seams];
  if (mesh.shoulder) list.push(mesh.shoulder);
  for (const sleeve of mesh.sleeves) list.push(sleeve.geometry);
  if (mesh.neckInside) list.push(mesh.neckInside);
  return list;
}
