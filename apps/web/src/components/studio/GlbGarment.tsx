"use client";

// Renders a real GLB garment model and applies the live design to it.
//
// - The model is normalised once: uniform scale to 0.74 m tall and centred on the origin,
//   so the camera framing and the contact shadow work for any asset.
// - Panels are coloured by the model's own material groups (body, collar/trim, side panels,
//   inner lining). Print textures are generated from the design config in the model's UV
//   space.
// - Logos and text are projected onto the real mesh by `surfaceDecalGeometry`, so every
//   print sits on the cloth rather than floating in front of it.

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import type { DesignConfig, LogoEntry, Placement, TextEntry } from "@/lib/studio/config";
import { FABRICS, FONTS } from "@/lib/studio/config";
import { patternTexture, textTexture } from "@/lib/studio/textures";
import { anchorFor, surfaceDecalGeometry } from "@/lib/studio/glb-surface";

const TARGET_HEIGHT = 0.74;

function shade(hex: string, factor: number) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const n = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return hex;
  const channel = (v: number) => Math.max(0, Math.min(255, Math.round(v * factor)));
  return `#${[channel((n >> 16) & 255), channel((n >> 8) & 255), channel(n & 255)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

type Region = "body" | "inner" | "collar" | "trim" | "side" | "sleeve";

function regionFor(materialName: string, meshName: string): Region {
  const key = `${materialName} ${meshName}`.toLowerCase();
  if (key.includes("sleeve")) return "sleeve";
  if (/(_in\b|inner|lining|inside)/.test(key)) return "inner";
  if (key.includes("side") || key.includes("navy")) return "side";
  if (key.includes("collar") || key.includes("cuff") || key.includes("trim") || key.includes("accent")) return "trim";
  return "body";
}

/**
 * Takes the sleeve triangles out of a single-mesh body and returns them as their own
 * geometry. The cut follows the widest part of the torso, which is where the armhole sits
 * on a set-in sleeve jersey.
 */
function splitSleevePanels(mesh: THREE.Mesh): THREE.BufferGeometry | null {
  const source = mesh.geometry as THREE.BufferGeometry;
  const index = source.getIndex();
  const position = source.getAttribute("position");
  if (!index || !position) return null;

  const geometry = source.clone();
  mesh.geometry = geometry;
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox;
  if (!bounds) return null;
  const width = bounds.max.x - bounds.min.x;
  // Torso half-width. A set-in jersey is about 44 % of the full sleeve-to-sleeve span.
  const cut = width * 0.27;

  const bodyIndex: number[] = [];
  const sleeveIndex: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    const b = index.getX(i + 1);
    const c = index.getX(i + 2);
    const centreX = (position.getX(a) + position.getX(b) + position.getX(c)) / 3;
    if (Math.abs(centreX) > cut) sleeveIndex.push(a, b, c);
    else bodyIndex.push(a, b, c);
  }
  if (sleeveIndex.length === 0 || bodyIndex.length === 0) {
    mesh.geometry = source;
    geometry.dispose();
    return null;
  }

  geometry.setIndex(bodyIndex);
  const sleeve = new THREE.BufferGeometry();
  Object.entries(geometry.attributes).forEach(([name, attribute]) => {
    sleeve.setAttribute(name, attribute);
  });
  sleeve.setIndex(sleeveIndex);
  sleeve.computeBoundingSphere();
  return sleeve;
}

function fitDecal(width: number, height: number) {
  const max = 0.26;
  if (width <= max) return { width: Math.max(0.012, width), height: Math.max(0.012, height) };
  const scale = max / width;
  return { width: max, height: Math.max(0.012, height * scale) };
}

/** One print element, placed on the real cloth surface. */
function SurfacePrint({
  root,
  texture,
  aspect,
  placement,
  offsetX,
  offsetY,
  widthMetres,
  rotation,
}: {
  root: THREE.Object3D;
  texture: THREE.Texture;
  aspect: number;
  placement: Placement;
  offsetX: number;
  offsetY: number;
  /** Height of the print in metres; width follows the artwork aspect. */
  widthMetres: number;
  rotation: number;
}) {
  const anchor = anchorFor(placement, offsetX, offsetY);
  const fitted = fitDecal(widthMetres, widthMetres / Math.max(0.2, aspect));

  const geometry = useMemo(
    () =>
      surfaceDecalGeometry({
        root,
        face: anchor.face,
        u: anchor.u,
        v: anchor.v,
        width: fitted.width,
        height: fitted.height,
        rotationDeg: rotation,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [root, anchor.face, anchor.u, anchor.v, fitted.width, fitted.height, rotation]
  );

  useEffect(() => () => geometry?.dispose(), [geometry]);
  if (!geometry) return null;

  return (
    <mesh geometry={geometry} renderOrder={3}>
      <meshStandardMaterial
        map={texture}
        transparent
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-4}
        roughness={0.65}
        metalness={0}
        toneMapped={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/** Pattern artwork laid over the torso panel. Sleeves keep their own solid colour. */
function PatternOverlay({
  root,
  map,
  face,
}: {
  root: THREE.Object3D;
  map: THREE.Texture;
  face: "front" | "back";
}) {
  const space = useMemo(() => {
    const box = new THREE.Box3().setFromObject(root);
    return box.isEmpty() ? null : box.getSize(new THREE.Vector3());
  }, [root]);

  const geometry = useMemo(
    () =>
      (space
        ? surfaceDecalGeometry({
        root,
        face,
        u: 0.5,
        v: 0.5,
        // Torso panel: a little narrower than the sleeve-to-sleeve span.
        width: space.x * 0.56,
        height: space.y * 0.94,
        cols: 40,
        rows: 44,
        include: (mesh) => {
          const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
          return regionFor(material?.name || "", mesh.name || "") === "body";
        },
              })
        : null),
    [root, face, space]
  );
  useEffect(() => () => geometry?.dispose(), [geometry]);
  if (!geometry) return null;
  return (
    <mesh geometry={geometry} renderOrder={2}>
      <meshStandardMaterial
        map={map}
        roughness={0.72}
        metalness={0}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
      />
    </mesh>
  );
}

function LogoPrint({ root, logo }: { root: THREE.Object3D; logo: LogoEntry }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [aspect, setAspect] = useState(1);

  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      logo.url,
      (loaded) => {
        if (!alive) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = 8;
        const image = loaded.image as HTMLImageElement | undefined;
        if (image?.width && image?.height) setAspect(image.width / image.height);
        setTexture(loaded);
      },
      undefined,
      () => setTexture(null)
    );
    return () => {
      alive = false;
      setTexture((current) => {
        current?.dispose();
        return null;
      });
    };
  }, [logo.url]);

  if (!texture) return null;
  return (
    <SurfacePrint
      root={root}
      texture={texture}
      aspect={aspect}
      placement={logo.placement}
      offsetX={logo.offsetX}
      offsetY={logo.offsetY}
      widthMetres={0.115 * (logo.scale || 1)}
      rotation={logo.rotation}
    />
  );
}

function TextPrint({ root, entry }: { root: THREE.Object3D; entry: TextEntry }) {
  const result = useMemo(() => {
    const font = FONTS.find((f) => f.id === entry.font) ?? FONTS[0];
    return textTexture(entry.value, entry.colour, font.css, entry.align, entry.sizePx);
  }, [entry.value, entry.colour, entry.font, entry.align, entry.sizePx]);

  useEffect(() => () => result.texture.dispose(), [result]);

  // A back number is about 25 cm tall on a match jersey, a name about 6 cm.
  const height = Math.min(0.22, 0.09 * (entry.sizePx / 96));
  return (
    <SurfacePrint
      root={root}
      texture={result.texture}
      aspect={result.aspect}
      placement={entry.placement}
      offsetX={entry.offsetX}
      offsetY={entry.offsetY}
      widthMetres={height * result.aspect}
      rotation={entry.rotation}
    />
  );
}

export function GlbGarment({
  url,
  config,
  onReady,
}: {
  url: string;
  config: DesignConfig;
  onReady?: () => void;
}) {
  const { scene } = useGLTF(url);

  const root = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const height = box.getSize(new THREE.Vector3()).y || 1;
    clone.scale.setScalar(TARGET_HEIGHT / height);
    clone.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(clone);
    const centre = fitted.getCenter(new THREE.Vector3());
    clone.position.set(-centre.x, -centre.y, -centre.z);
    clone.updateMatrixWorld(true);

    clone.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const source = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mesh.material = Array.isArray(mesh.material)
        ? source.map((material) => material.clone())
        : source[0].clone();
    });

    // Single-mesh jerseys have no separate sleeve material, so the sleeve panels are cut
    // out of the body by triangle position. Without this, the sleeve colour control would
    // do nothing on the 3D garment while the 2D sheet changed.
    const owned: THREE.BufferGeometry[] = [];
    const bodyMeshes: THREE.Mesh[] = [];
    clone.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (material && regionFor(material.name || "", mesh.name || "") === "body") bodyMeshes.push(mesh);
    });

    bodyMeshes.forEach((mesh) => {
      const sleeveGeometry = splitSleevePanels(mesh);
      if (!sleeveGeometry) return;
      owned.push(mesh.geometry, sleeveGeometry);
      const source = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const material = source.clone();
      material.name = "sleeve";
      const sleeveMesh = new THREE.Mesh(sleeveGeometry, material);
      sleeveMesh.name = "sleeve";
      sleeveMesh.position.copy(mesh.position);
      sleeveMesh.rotation.copy(mesh.rotation);
      sleeveMesh.scale.copy(mesh.scale);
      sleeveMesh.castShadow = true;
      sleeveMesh.receiveShadow = true;
      (mesh.parent ?? clone).add(sleeveMesh);
    });
    clone.userData.ownedGeometries = owned;

    return clone;
  }, [scene]);

  useEffect(() => {
    return () => {
      root.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((material) => material.dispose());
      });
      const owned = root.userData.ownedGeometries as THREE.BufferGeometry[] | undefined;
      owned?.forEach((geometry) => geometry.dispose());
    };
  }, [root]);

  // Pattern artwork is projected onto the real torso panels (front and back) instead of
  // being tiled through the model's UV atlas. An arbitrary atlas would stretch, mirror or
  // repeat the print across panels, while a projected patch follows the cloth exactly.
  const overlayMap = useMemo(() => {
    if (config.pattern === "solid" && !config.gradient.enabled) return null;
    const texture = patternTexture(
      config.pattern,
      config.colours.frontPanel,
      config.colours.secondary,
      config.gradient
    );
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(2, 1);
    return texture;
  }, [config.pattern, config.colours.frontPanel, config.colours.secondary, config.gradient]);

  useEffect(() => () => overlayMap?.dispose(), [overlayMap]);

  const fabric = FABRICS.find((f) => f.id === config.fabric) ?? FABRICS[0];

  useEffect(() => {
    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => {
        const standard = material as THREE.MeshStandardMaterial;
        if (!standard || !standard.color) return;
        const region = regionFor(standard.name || "", mesh.name || "");
        const colour =
          region === "inner"
            ? shade(config.colours.primary, 0.62)
            : region === "trim"
              ? config.colours.collar
              : region === "side"
                ? config.colours.sidePanel
                : region === "sleeve"
                  ? config.colours.sleeve
                  : config.colours.frontPanel;

        standard.map = null;
        standard.color.set(colour);
        standard.metalness = 0;
        standard.roughness = Math.min(1, Math.max(0.25, fabric.roughness ?? 0.55));
        standard.normalScale = new THREE.Vector2(0.55, 0.55);
        standard.envMapIntensity = 1.05;
        standard.side = THREE.DoubleSide;
        standard.needsUpdate = true;
      });
    });
  }, [root, config.colours, fabric]);

  // The viewport frames the empty group before the GLB loads, so the stage asks for a
  // refit once the real mesh exists.
  useEffect(() => {
    onReady?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  const logos = config.logos;
  const texts = config.texts.filter((t) => t.value.trim().length > 0);

  return (
    <group>
      <primitive object={root} />
      {overlayMap && (
        <>
          <PatternOverlay root={root} map={overlayMap} face="front" />
          <PatternOverlay root={root} map={overlayMap} face="back" />
        </>
      )}
      {logos.map((logo) => (
        <LogoPrint key={`${logo.id}-${logo.url}`} root={root} logo={logo} />
      ))}
      {texts.map((entry) => (
        <TextPrint key={`${entry.id}-${entry.value}-${entry.font}-${entry.colour}-${entry.sizePx}`} root={root} entry={entry} />
      ))}
    </group>
  );
}
