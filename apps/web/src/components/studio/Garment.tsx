"use client";

// The garment rendered in the Sportswear Studio viewport.
//
// Geometry comes from garment-geometry.ts: a lofted cloth body, set-in sleeves, a solid
// rib collar, hem and cuff bands with real edge thickness, plus stitched seams.
// This file supplies the PBR fabric surface (weave normal / roughness / occlusion maps
// from fabric.ts), the print textures and the print elements. Logos and text are
// projected onto the measured surface, so a print bends around the chest instead of
// floating in front of it.

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import type { DesignConfig, LogoEntry, Placement, TextEntry } from "@/lib/studio/config";
import { FABRICS, FONTS, garmentById } from "@/lib/studio/config";
import { patternTexture, sleeveTexture, textTexture, wrinkleBumpTexture } from "@/lib/studio/textures";
import { FABRIC_SURFACE, fabricMaps } from "@/lib/studio/fabric";
import {
  curvedDecalGeometry,
  getGarmentMesh,
  surfacePatch as surfacePatchGeometry,
  type SurfacePoint,
} from "@/lib/studio/garment-geometry";

type BodyPlacement = Exclude<Placement, "left-sleeve" | "right-sleeve">;

/** Where each torso placement sits, as an angle around the body and a height in metres. */
const PLACEMENT_ANCHOR: Record<BodyPlacement, { angle: number; y: number }> = {
  "left-chest": { angle: -0.46, y: 0.575 },
  "right-chest": { angle: 0.46, y: 0.575 },
  "centre-chest": { angle: 0, y: 0.52 },
  "upper-back": { angle: Math.PI, y: 0.56 },
  "lower-back": { angle: Math.PI, y: 0.3 },
};

const MAX_DECAL_WIDTH = 0.3;

function fitDecal(width: number, height: number) {
  if (width <= MAX_DECAL_WIDTH) return { width, height };
  const scale = MAX_DECAL_WIDTH / width;
  return { width: MAX_DECAL_WIDTH, height: height * scale };
}

function useDispose<T extends { dispose: () => void }>(resource: T | null) {
  useEffect(() => {
    return () => {
      resource?.dispose();
    };
  }, [resource]);
}

function luminance(hex: string) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const n = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return 0;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function colourDistance(a: string, b: string) {
  const parse = (hex: string) => {
    const value = hex.replace("#", "");
    const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
    const n = parseInt(full.slice(0, 6), 16);
    return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 0, 0];
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

/** Thread colour: the trim colour when it reads against the cloth, otherwise a contrast. */
function threadColour(primary: string, secondary: string) {
  if (colourDistance(primary, secondary) > 70) return secondary;
  return luminance(primary) > 0.55 ? "#1B1F26" : "#EDEFF2";
}

/** Placement + normalised offset → an anchor in (angle, height) space on the cloth. */
export function placementAnchor(
  placement: Placement,
  offsetX: number,
  offsetY: number,
  isShorts: boolean
): { angle: number; y: number } {
  const key = placement === "left-sleeve" || placement === "right-sleeve" ? "centre-chest" : placement;
  const anchor = PLACEMENT_ANCHOR[key as BodyPlacement] ?? PLACEMENT_ANCHOR["centre-chest"];
  const baseY = isShorts ? 0.35 : anchor.y;
  const y = baseY - (offsetY - 0.5) * (isShorts ? 0.13 : 0.26);
  const angle = anchor.angle + (offsetX - 0.5) * (isShorts ? 1.15 : 1.0);
  return { angle, y };
}

/** Kept for callers that need the surface point itself. */
export function placementPoint(
  surface: (angle: number, y: number) => SurfacePoint,
  placement: Placement,
  offsetX: number,
  offsetY: number,
  isShorts: boolean
): SurfacePoint {
  const anchor = placementAnchor(placement, offsetX, offsetY, isShorts);
  return surface(anchor.angle, anchor.y);
}

function LogoDecal({
  logo,
  surface,
  isShorts,
  uvKey,
}: {
  logo: LogoEntry;
  surface: (a: number, y: number) => SurfacePoint;
  isShorts: boolean;
  uvKey: string;
}) {
  const [aspect, setAspect] = useState(1);
  const texture = useMemo(() => {
    const t = new THREE.TextureLoader().load(logo.url, (loaded) => {
      const img = loaded.image as HTMLImageElement | undefined;
      if (img?.width && img?.height) setAspect(img.width / img.height);
    });
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [logo.url]);
  useDispose(texture);

  const base = 0.125 * logo.scale;
  const fitted = fitDecal(aspect >= 1 ? base : base * aspect, (aspect >= 1 ? base : base * aspect) / aspect);
  const anchor = placementAnchor(logo.placement, logo.offsetX, logo.offsetY, isShorts);
  const geometry = useMemo(
    () =>
      curvedDecalGeometry(
        surface,
        anchor,
        Math.max(0.02, fitted.width),
        Math.max(0.02, fitted.height),
        logo.rotation
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uvKey, anchor.angle, anchor.y, fitted.width, fitted.height, logo.rotation]
  );
  useDispose(geometry);

  return (
    <mesh geometry={geometry} renderOrder={2}>
      <meshStandardMaterial
        map={texture}
        transparent
        roughness={0.72}
        metalness={0}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
        toneMapped={false}
      />
    </mesh>
  );
}

function TextDecal({
  entry,
  surface,
  isShorts,
  uvKey,
}: {
  entry: TextEntry;
  surface: (a: number, y: number) => SurfacePoint;
  isShorts: boolean;
  uvKey: string;
}) {
  const result = useMemo(() => {
    const font = FONTS.find((f) => f.id === entry.font) ?? FONTS[0];
    return textTexture(entry.value, entry.colour, font.css, entry.align, entry.sizePx);
  }, [entry.value, entry.colour, entry.font, entry.align, entry.sizePx]);
  useDispose(result.texture);

  // A back number is about 25 cm tall on a match jersey, a name about 6 cm.
  const rawHeight = 0.06 * (entry.sizePx / 96);
  const { width, height } = fitDecal(rawHeight * result.aspect, rawHeight);
  const anchor = placementAnchor(entry.placement, entry.offsetX, entry.offsetY, isShorts);
  const geometry = useMemo(
    () =>
      curvedDecalGeometry(
        surface,
        anchor,
        Math.max(0.015, width),
        Math.max(0.015, height),
        entry.rotation
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uvKey, anchor.angle, anchor.y, width, height, entry.rotation]
  );
  useDispose(geometry);

  return (
    <mesh geometry={geometry} renderOrder={2}>
      <meshStandardMaterial
        map={result.texture}
        transparent
        roughness={0.6}
        metalness={0}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
        toneMapped={false}
      />
    </mesh>
  );
}

/** A print element on a sleeve, projected onto the sleeve's own curved surface. */
function SleeveDecal({
  item,
  surface,
  side,
  scale,
}: {
  item: { kind: "logo"; logo: LogoEntry } | { kind: "text"; entry: TextEntry };
  surface: (angle: number, distance: number) => SurfacePoint;
  side: 1 | -1;
  scale: number;
}) {
  const [aspect, setAspect] = useState(1);
  const url = item.kind === "logo" ? item.logo.url : "";

  const logoTexture = useMemo(() => {
    if (!url) return null;
    const t = new THREE.TextureLoader().load(url, (loaded) => {
      const img = loaded.image as HTMLImageElement | undefined;
      if (img?.width && img?.height) setAspect(img.width / img.height);
    });
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [url]);
  useDispose(logoTexture);

  const textResult = useMemo(() => {
    if (item.kind !== "text") return null;
    const entry = item.entry;
    const font = FONTS.find((f) => f.id === entry.font) ?? FONTS[0];
    return textTexture(entry.value, entry.colour, font.css, entry.align, entry.sizePx);
  }, [item]);
  useDispose(textResult?.texture ?? null);

  const size = useMemo(() => {
    if (item.kind === "logo") {
      const base = 0.052 * scale;
      const fitted = fitDecal(aspect >= 1 ? base : base * aspect, (aspect >= 1 ? base : base * aspect) / aspect);
      return { width: Math.max(0.012, fitted.width), height: Math.max(0.012, fitted.height) };
    }
    const height = Math.min(0.046, 0.03 * (item.entry.sizePx / 96));
    return { width: Math.max(0.012, height * (textResult?.aspect ?? 1)), height };
  }, [item, aspect, scale, textResult?.aspect]);

  const geometry = useMemo(() => {
    // Outer face of the sleeve: +X for the right sleeve, -X for the left.
    const anchor = { angle: side * (Math.PI / 2), y: 0.1 };
    const rotation = item.kind === "logo" ? item.logo.rotation : item.entry.rotation;
    return curvedDecalGeometry(surface, anchor, size.width, size.height, rotation, 0.0024);
  }, [surface, side, size.width, size.height, item]);
  useDispose(geometry);

  return (
    <mesh geometry={geometry} renderOrder={2}>
      <meshStandardMaterial
        map={item.kind === "logo" ? logoTexture ?? undefined : textResult?.texture}
        transparent
        roughness={0.65}
        metalness={0}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
        toneMapped={false}
      />
    </mesh>
  );
}

export function Garment({ config, wireframe = false }: { config: DesignConfig; wireframe?: boolean }) {
  const garment = garmentById(config.productId);
  const mesh = useMemo(() => getGarmentMesh(garment.style), [garment.style]);
  const isShorts = garment.style === "shorts";

  const fabricId = FABRICS.some((f) => f.id === config.fabric) ? config.fabric : "polyester";
  const surface = FABRIC_SURFACE[fabricId] ?? FABRIC_SURFACE.polyester;
  const maps = useMemo(() => fabricMaps(fabricId), [fabricId]);
  const wrinkles = useMemo(() => wrinkleBumpTexture(), []);
  useDispose(wrinkles);

  const bodyMap = useMemo(
    () => patternTexture(config.pattern, config.colours.primary, config.colours.secondary, config.gradient),
    [config.pattern, config.colours.primary, config.colours.secondary, config.gradient]
  );
  const frontMap = useMemo(
    () => patternTexture(config.pattern, config.colours.frontPanel, config.colours.secondary, config.gradient),
    [config.pattern, config.colours.frontPanel, config.colours.secondary, config.gradient]
  );
  const backMap = useMemo(
    () => patternTexture(config.pattern, config.colours.backPanel, config.colours.secondary, config.gradient),
    [config.pattern, config.colours.backPanel, config.colours.secondary, config.gradient]
  );
  useDispose(bodyMap);
  useDispose(frontMap);
  useDispose(backMap);

  // Sleeves are printed separately: their colour plus the chevron stripes at the seam.
  const sleeveMap = useMemo(
    () => (isShorts ? null : sleeveTexture(config.colours.sleeve, config.colours.secondary)),
    [isShorts, config.colours.sleeve, config.colours.secondary]
  );
  useDispose(sleeveMap);

  const normalScale = useMemo(() => new THREE.Vector2(surface.relief * 0.55, surface.relief * 0.55), [surface.relief]);

  const cloth = useMemo(
    () => ({
      normalMap: maps.normalMap,
      normalScale,
      bumpMap: wrinkles,
      bumpScale: surface.weave === "open-mesh" ? 0.006 : 0.0035,
      roughnessMap: maps.roughnessMap,
      roughness: 1,
      metalness: 0,
      aoMap: maps.aoMap,
      aoMapIntensity: surface.weave === "open-mesh" ? 1 : 0.7,
      // A knit jersey has a faint sheen, not a plastic veil.
      sheen: surface.sheen,
      sheenRoughness: surface.sheenRoughness,
      sheenColor: "#ffffff",
      side: THREE.DoubleSide,
      envMapIntensity: surface.envMapIntensity,
      transparent: surface.alpha < 1,
      opacity: surface.alpha,
      wireframe,
    }),
    [maps, normalScale, surface, wireframe]
  );

  // Colour panels are thin overlays that follow the same measured surface.
  const panelGeometry = useMemo(() => {
    const patch = (from: number, to: number, yFrom: number, yTo: number, cols: number, rows: number) =>
      surfacePatchGeometry(mesh.surface, from, to, yFrom, yTo, cols, rows, 0.0018);
    if (isShorts) {
      return {
        front: patch(-1.0, 1.0, mesh.minY + 0.02, 0.41, 10, 14),
        back: patch(Math.PI - 1.0, Math.PI + 1.0, mesh.minY + 0.02, 0.41, 10, 14),
        sides: [
          patch(Math.PI / 2 - 0.12, Math.PI / 2 + 0.12, mesh.minY + 0.02, 0.41, 3, 14),
          patch(-Math.PI / 2 - 0.12, -Math.PI / 2 + 0.12, mesh.minY + 0.02, 0.41, 3, 14),
        ],
      };
    }
    return {
      front: patch(-1.0, 1.0, mesh.minY + 0.012, 0.652, 14, 20),
      back: patch(Math.PI - 1.0, Math.PI + 1.0, mesh.minY + 0.012, 0.652, 14, 20),
      sides: [
        patch(Math.PI / 2 - 0.11, Math.PI / 2 + 0.11, mesh.minY + 0.012, 0.65, 3, 18),
        patch(-Math.PI / 2 - 0.11, -Math.PI / 2 + 0.11, mesh.minY + 0.012, 0.65, 3, 18),
      ],
    };
  }, [mesh, isShorts]);

  // A panel whose colour matches the body would print the artwork a second time on a
  // slightly different UV grid, which reads as a misaligned blur on the jersey.
  const sameColour = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const showFrontPanel = isShorts || !sameColour(config.colours.frontPanel, config.colours.primary);
  const showBackPanel = isShorts || !sameColour(config.colours.backPanel, config.colours.primary);

  const torsoLogos = config.logos.filter((l) => l.placement !== "left-sleeve" && l.placement !== "right-sleeve");
  const torsoTexts = config.texts
    .filter((t) => t.value.trim().length > 0)
    .filter((t) => t.placement !== "left-sleeve" && t.placement !== "right-sleeve");
  const sleeveLogos = config.logos.filter((l) => l.placement === "left-sleeve" || l.placement === "right-sleeve");
  const sleeveTexts = config.texts
    .filter((t) => t.value.trim().length > 0)
    .filter((t) => t.placement === "left-sleeve" || t.placement === "right-sleeve");

  const thread = threadColour(config.colours.primary, config.colours.secondary);
  const uvKey = `${garment.style}-${config.productId}`;

  return (
    <group position={[0, isShorts ? -0.36 : -0.34, 0]}>
      {/* Cloth body */}
      <mesh geometry={mesh.body} castShadow receiveShadow>
        <meshPhysicalMaterial map={bodyMap} {...cloth} />
      </mesh>

      {/* Shoulder yoke */}
      {mesh.shoulder && (
        <mesh geometry={mesh.shoulder} castShadow receiveShadow>
          <meshPhysicalMaterial color={config.colours.shoulder} {...cloth} />
        </mesh>
      )}

      {/* Front / back panels in their configured colours */}
      {showFrontPanel && (
        <mesh geometry={panelGeometry.front} castShadow>
          <meshPhysicalMaterial map={frontMap} {...cloth} />
        </mesh>
      )}
      {showBackPanel && (
        <mesh geometry={panelGeometry.back} castShadow>
          <meshPhysicalMaterial map={backMap} {...cloth} />
        </mesh>
      )}
      {panelGeometry.sides.map((geometry, index) => (
        <mesh key={`side-${index}`} geometry={geometry}>
          <meshPhysicalMaterial color={config.colours.sidePanel} {...cloth} />
        </mesh>
      ))}

      {/* Sleeves */}
      {mesh.sleeves.map((sleeve, index) => (
        <mesh key={`sleeve-${index}`} geometry={sleeve.geometry} castShadow receiveShadow>
          <meshPhysicalMaterial map={sleeveMap ?? undefined} color={sleeveMap ? "#ffffff" : config.colours.sleeve} {...cloth} />
        </mesh>
      ))}

      {/* Collar / waistband */}
      <mesh geometry={mesh.collar} castShadow>
        <meshPhysicalMaterial
          color={config.colours.collar}
          normalMap={maps.normalMap}
          normalScale={normalScale}
          roughnessMap={maps.roughnessMap}
          roughness={1}
          sheen={0.6}
          sheenRoughness={0.55}
          side={THREE.DoubleSide}
          envMapIntensity={1.05}
          wireframe={wireframe}
        />
      </mesh>

      {/* Inner wall of the neck opening */}
      {mesh.neckInside && (
        <mesh geometry={mesh.neckInside}>
          <meshStandardMaterial color="#0a0f18" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Hem band, cuffs, secondary trims — solid geometry with edge thickness */}
      {mesh.trims.map((geometry, index) => (
        <mesh key={`trim-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial
            color={config.colours.secondary}
            normalMap={maps.normalMap}
            normalScale={normalScale}
            roughnessMap={maps.roughnessMap}
            roughness={1}
            sheen={0.45}
            side={THREE.DoubleSide}
            envMapIntensity={1.05}
            wireframe={wireframe}
          />
        </mesh>
      ))}

      {/* Raised seam welts */}
      {mesh.seams.map((geometry, index) => (
        <mesh key={`seam-${index}`} geometry={geometry}>
          <meshStandardMaterial color={config.colours.primary} roughness={0.85} metalness={0} />
        </mesh>
      ))}

      {/* Stitch dashes: real thread geometry along every seam */}
      {mesh.stitches.map((geometry, index) => (
        <mesh key={`stitch-${index}`} geometry={geometry}>
          <meshStandardMaterial color={thread} roughness={0.6} metalness={0} />
        </mesh>
      ))}

      {/* Polo placket + buttons */}
      {mesh.extras.map((geometry, index) => (
        <mesh key={`extra-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial
            color={index === 0 ? config.colours.secondary : "#151b26"}
            roughness={index === 0 ? 0.5 : 0.3}
            metalness={index === 0 ? 0 : 0.4}
            side={THREE.DoubleSide}
            envMapIntensity={1.2}
          />
        </mesh>
      ))}

      {/* Print elements, projected onto the cloth */}
      {torsoLogos.map((logo) => (
        <LogoDecal key={logo.id} logo={logo} surface={mesh.surface} isShorts={isShorts} uvKey={uvKey} />
      ))}
      {torsoTexts.map((entry) => (
        <TextDecal key={entry.id} entry={entry} surface={mesh.surface} isShorts={isShorts} uvKey={uvKey} />
      ))}

      {/* Sleeve prints, projected onto the sleeve surface */}
      {!isShorts &&
        sleeveLogos.map((logo) => {
          const side: 1 | -1 = logo.placement === "right-sleeve" ? 1 : -1;
          const sleeve = mesh.sleeves[side === 1 ? 0 : 1];
          if (!sleeve) return null;
          return (
            <SleeveDecal key={logo.id} item={{ kind: "logo", logo }} surface={sleeve.surface} side={side} scale={logo.scale} />
          );
        })}
      {!isShorts &&
        sleeveTexts.map((entry) => {
          const side: 1 | -1 = entry.placement === "right-sleeve" ? 1 : -1;
          const sleeve = mesh.sleeves[side === 1 ? 0 : 1];
          if (!sleeve) return null;
          return <SleeveDecal key={entry.id} item={{ kind: "text", entry }} surface={sleeve.surface} side={side} scale={1} />;
        })}
    </group>
  );
}
