"use client";

// Surface decals for a loaded GLB garment.
//
// A print (logo or text) is built by casting a grid of rays at the real garment mesh from
// the chosen side. Every vertex that hits the cloth is placed on the hit point, so the
// print follows the model's own surface instead of floating in front of it. This works
// with any UV layout and does not need the model to carry named panels.

import * as THREE from "three";
import type { Placement } from "./config";

export type DecalFace = "front" | "back" | "left" | "right";

/** Face frames. U runs left→right as the customer sees that side; V is up. */
const AXES: Record<DecalFace, { normal: THREE.Vector3; u: THREE.Vector3 }> = {
  front: { normal: new THREE.Vector3(0, 0, 1), u: new THREE.Vector3(1, 0, 0) },
  back: { normal: new THREE.Vector3(0, 0, -1), u: new THREE.Vector3(-1, 0, 0) },
  right: { normal: new THREE.Vector3(1, 0, 0), u: new THREE.Vector3(0, 0, -1) },
  left: { normal: new THREE.Vector3(-1, 0, 0), u: new THREE.Vector3(0, 0, 1) },
};

/** Where a print sits on the model: face plus 0..1 coordinates of that face. */
const ANCHORS: Record<Placement, { face: DecalFace; u: number; v: number }> = {
  "left-chest": { face: "front", u: 0.37, v: 0.74 },
  "right-chest": { face: "front", u: 0.63, v: 0.74 },
  "centre-chest": { face: "front", u: 0.5, v: 0.68 },
  "upper-back": { face: "back", u: 0.5, v: 0.74 },
  "lower-back": { face: "back", u: 0.5, v: 0.34 },
  "left-sleeve": { face: "left", u: 0.5, v: 0.68 },
  "right-sleeve": { face: "right", u: 0.5, v: 0.68 },
};

export function anchorFor(placement: Placement, offsetX: number, offsetY: number) {
  const base = ANCHORS[placement] ?? ANCHORS["centre-chest"];
  return {
    face: base.face,
    // Offsets use the same 0..1 convention as the flat sheets: 0.5 is centred,
    // a larger offsetY moves the print down the garment.
    u: THREE.MathUtils.clamp(base.u + (offsetX - 0.5) * 0.7, 0.08, 0.92),
    v: THREE.MathUtils.clamp(base.v - (offsetY - 0.5) * 0.5, 0.08, 0.92),
  };
}

export interface DecalBuildOptions {
  root: THREE.Object3D;
  face: DecalFace;
  u: number;
  v: number;
  width: number;
  height: number;
  rotationDeg?: number;
  lift?: number;
  /** Limit the rays to some meshes (for example: body only, not the sleeve panels). */
  include?: (mesh: THREE.Mesh) => boolean;
  /** Ray grid density. Larger grids follow sharper cloth curvature. */
  cols?: number;
  rows?: number;
  /**
   * Fade the patch out towards its edges and where the cloth turns away from the
   * projection. Used for all-over pattern panels: a ray grid that loses cells on a curved
   * shoulder otherwise ends in a visible staircase. Adds an RGBA `color` attribute, so the
   * material must use `vertexColors` and `transparent`.
   */
  edgeFade?: boolean;
}

/**
 * Conforms a rectangular print to the garment surface. Returns null when the patch finds
 * no cloth (for example a sleeve print on a sleeveless model).
 */
export function surfaceDecalGeometry({
  root,
  face,
  u: uCentre,
  v: vCentre,
  width,
  height,
  rotationDeg = 0,
  lift = 0.0016,
  include,
  cols = 16,
  rows = 16,
  edgeFade = false,
}: DecalBuildOptions): THREE.BufferGeometry | null {
  root.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) return null;

  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  const axis = AXES[face];
  const spanU = Math.abs(axis.u.x) * size.x + Math.abs(axis.u.z) * size.z;
  const depth =
    Math.abs(axis.normal.x) * size.x + Math.abs(axis.normal.y) * size.y + Math.abs(axis.normal.z) * size.z;

  const planeCentre = centre
    .clone()
    .addScaledVector(axis.u, (uCentre - 0.5) * spanU)
    .add(new THREE.Vector3(0, (vCentre - 0.5) * size.y, 0))
    .addScaledVector(axis.normal, depth * 0.5 + 0.3);

  const ray = new THREE.Raycaster();
  ray.near = 0;
  ray.far = depth + 0.6;
  const rayDir = axis.normal.clone().negate();
  const meshes: THREE.Object3D[] = [];
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh && (!include || include(mesh))) meshes.push(mesh);
  });
  if (meshes.length === 0) return null;

  const rot = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);

  // Reference depth from the centre ray, so a print never snaps across the hollow body
  // to the inside of the opposite panel.
  ray.set(planeCentre, rayDir);
  const centreHits = ray.intersectObjects(meshes, false);
  if (centreHits.length === 0) return null;
  const reference = centreHits[0].distance;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const gridIndex = new Int32Array((cols + 1) * (rows + 1)).fill(-1);
  const facing: number[] = [];
  const normalMatrix = new THREE.Matrix3();

  for (let i = 0; i <= rows; i++) {
    const v = i / rows;
    const ly = (v - 0.5) * height;
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const lx = (u - 0.5) * width;
      const rx = lx * cos - ly * sin;
      const ry = lx * sin + ly * cos;
      const origin = planeCentre.clone().addScaledVector(axis.u, rx).add(new THREE.Vector3(0, ry, 0));
      ray.set(origin, rayDir);
      const hits = ray.intersectObjects(meshes, false);
      if (hits.length === 0) continue;
      const hit = hits[0];
      // Reject hits on the far side of the hollow body (visible through the neck hole).
      if (Math.abs(hit.distance - reference) > 0.12) continue;
      const point = hit.point.clone().addScaledVector(rayDir, -lift);
      if (edgeFade) {
        let dot = 1;
        if (hit.face) {
          normalMatrix.getNormalMatrix(hit.object.matrixWorld);
          const n = hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();
          // Double-sided cloth: either winding is the outside as seen from this side.
          dot = Math.abs(n.dot(axis.normal));
        }
        facing.push(THREE.MathUtils.smoothstep(dot, 0.12, 0.42));
      }
      gridIndex[i * (cols + 1) + j] = positions.length / 3;
      positions.push(point.x, point.y, point.z);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = gridIndex[i * (cols + 1) + j];
      const b = gridIndex[i * (cols + 1) + j + 1];
      const c = gridIndex[(i + 1) * (cols + 1) + j];
      const d = gridIndex[(i + 1) * (cols + 1) + j + 1];
      if (a < 0 || b < 0 || c < 0 || d < 0) continue;
      indices.push(a, b, c, b, d, c);
    }
  }

  if (indices.length === 0) return null;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  if (edgeFade) {
    // Grid distance from each vertex to the nearest missing cell (or the patch border).
    const FADE_STEPS = 3;
    const colours = new Float32Array((positions.length / 3) * 4);
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const vi = gridIndex[i * (cols + 1) + j];
        if (vi < 0) continue;
        let nearest = FADE_STEPS;
        for (let di = -FADE_STEPS; di <= FADE_STEPS; di++) {
          for (let dj = -FADE_STEPS; dj <= FADE_STEPS; dj++) {
            const ni = i + di;
            const nj = j + dj;
            const missing = ni < 0 || nj < 0 || ni > rows || nj > cols || gridIndex[ni * (cols + 1) + nj] < 0;
            if (missing) nearest = Math.min(nearest, Math.max(Math.abs(di), Math.abs(dj)) - 1);
          }
        }
        const edge = THREE.MathUtils.smoothstep(nearest / FADE_STEPS, 0, 1);
        const alpha = Math.min(edge, facing[vi] ?? 1);
        colours.set([1, 1, 1, alpha], vi * 4);
      }
    }
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 4));
  }
  return geometry;
}
