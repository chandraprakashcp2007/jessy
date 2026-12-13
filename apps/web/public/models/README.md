# Garment GLB assets

`/models/football-jersey.glb` is a real, licensed garment model. Source and licence are in
[CREDITS.md](./CREDITS.md).

## What uses it

| Studio garment | Model |
| -------------- | ----- |
| Football Jersey | `football-jersey.glb` |
| Sports Jersey | `football-jersey.glb` |
| Cricket Jersey | `football-jersey.glb` |
| Basketball, Polo, T-shirt, Shorts | procedural geometry (`src/lib/studio/garment-geometry.ts`) |

The three jersey types genuinely share one short-sleeve jersey garment. The other garment
types keep procedural geometry because no matching licensed model is installed.

## How the model is prepared (`src/components/studio/GlbGarment.tsx`)

- Uniform scale to 0.74 m tall, centred on the origin.
- Material groups are coloured from the design config:
  - body → primary / front panel colour
  - `trim` / collar / cuff → collar colour
  - `navy` / `side` → side panel colour
  - inner lining → darkened primary
- The sleeves are cut out of the single body mesh by triangle position, so the sleeve
  colour control changes the 3D sleeves as well as the 2D sheet.
- The base colour texture is not used. Colours come from the design config, so every
  design starts clean. The model's normal map is kept for fabric shading.
- Patterns and gradients are projected onto the torso front and back with a ray-cast
  surface patch (`src/lib/studio/glb-surface.ts`). They follow the cloth instead of
  tiling through the model's UV atlas.
- Logos and text are projected onto the real mesh at fixed chest / back / sleeve anchors.

## Requirements for a replacement model

- glTF 2.0 binary, embedded textures, Y-up, metres, ≤ 60k triangles.
- One body mesh is acceptable; sleeves are split automatically. Separate `sleeve`,
  `collar` and `trim` materials are used when present.
- Keep the file below about 2 MB so the first load stays fast.
