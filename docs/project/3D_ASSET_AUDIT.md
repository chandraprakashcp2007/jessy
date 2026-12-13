# 3D asset audit

## Garments

The brief mentions a "59-garment system". The code defines **7 garment entries**
(`lib/studio/config.ts` → `GARMENTS`), and **1 real model file** exists.

| Garment | Model | Notes |
|---|---|---|
| Sports, Football and Cricket jersey | `public/models/football-jersey.glb` | "Sports Jersey" by vinish.dev, CC BY 4.0 (credit in `public/models/CREDITS.md`, shown under the viewport). About 44k triangles, 1.5 MB, 4 material groups, UV-mapped, colour and normal textures. |
| Basketball, Polo, T-shirt, Shorts | `/models/*.glb` referenced but **missing** | A HEAD check fails, so the procedural geometry in `lib/studio/garment-geometry.ts` (1,219 lines) renders instead |

The three jersey types share one short-sleeve mesh. A cricket-specific cut (collar, longer
sleeve) and a basketball vest need real models.

## Materials (real, kept)

- **Fabric maps.** `lib/studio/fabric.ts` generates a normal map, roughness map and AO map
  per fabric weave (interlock, micro, open-mesh, perforated, smooth-print, twill). They are
  cached. Switching fabric changes the actual surface relief, roughness and sheen, not just
  the colour.
- **Material model.** MeshPhysicalMaterial with sheen on procedural garments; the GLB uses
  its material groups tinted from the design and keeps its normal map.
- **Patterns and prints.** Patterns are ray-cast surface patches; logos and text are
  projected onto the mesh (`lib/studio/glb-surface.ts`).

## Defects found and fixed

1. **Saw-tooth seam at the shoulders.** Sleeves were cut from the single body mesh by
   assigning whole triangles by their centre point. Straddling triangles are now clipped
   exactly at the seam plane, with every vertex attribute interpolated (`GlbGarment.tsx`
   `splitSleevePanels`).
2. **Stepped edge on the pattern panel.** Grid cells that lost a ray hit on the curved
   shoulder left steps. The panel now fades by grid distance to its edge and by surface
   facing (`edgeFade` in `glb-surface.ts`).

## Not done (and why)

- **Cloth simulation.** Not implemented and not advertised. A static, well-modelled garment
  with authored detail gives better and steadier results in a configurator than real-time
  simulation.
- **KTX2 and Draco.** The single 1.5 MB GLB loads quickly enough. Compress when more models
  arrive (`gltf-transform optimize --compress draco --texture-compress ktx2`).
- **Professionally modelled garment set.** This is the main remaining realism gap: cricket
  collar, basketball vest, polo placket and shorts need UV-unwrapped models. Requirements
  are in `public/models/README.md`.
