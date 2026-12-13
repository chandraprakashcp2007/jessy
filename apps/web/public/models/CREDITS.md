# Garment model credits

## `football-jersey.glb`

- Title: "Sports Jersey"
- Author: vinish.dev
- Source: https://vinish.dev/free-3d-models/ (Shirts and Tops)
- Direct file: https://vinish-models.pages.dev/shirts-and-tops/sports-jersey.glb
- Licence: CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/
- Copyright notice embedded in the file: `"Sports Jersey" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0`

CC BY 4.0 permits commercial use, modification and redistribution with attribution.
Keep this credit with the asset, and show the credit on the website where the model is
displayed (the 3D studio shows it under the viewport).

The file is unchanged from the download: 4 mesh groups (body, inner lining, white trim,
navy trim), UV mapped, one colour texture and one normal texture, about 44k triangles.

## How the studio uses it

| Garment in the studio | Model |
| --------------------- | ----- |
| Football Jersey       | `football-jersey.glb` |
| Sports Jersey         | `football-jersey.glb` (same short-sleeve jersey garment) |
| Cricket Jersey        | `football-jersey.glb` (same short-sleeve jersey garment) |
| Basketball, Polo, T-shirt, Shorts | procedural geometry in `garment-geometry.ts` |

The studio does not use the model's baked colour texture for design colours. It tints the
model's material groups from the design config and generates print textures in the model's
UV space. Logos and text are projected onto the real mesh.

## Unused download

`mint.gg` "Soccer Jersey" (CC0) was inspected as a second candidate but is not used. Its
UV atlas bakes stripes and shading into the colour texture, and its delivered bounding box
is wider than it is tall, so it needs a rebuild before it can take clean colours.
