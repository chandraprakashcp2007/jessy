# 3D Design Studio — Integration Guide

> **Out of date (Dec 2026):** the "placeholder viewport" described below has since been
> replaced by a real React Three Fiber studio with a licensed GLB jersey, procedural
> garments, generated fabric maps, surface-projected prints, eased camera moves and detail
> inspection. Current state: `docs/project/3D_ASSET_AUDIT.md` and
> `apps/web/public/models/README.md`.

## Current status

The design studio UI is fully built and functional:

- Product selection, jersey type, colour, pattern, fabric
- Logo and sponsor logo upload
- Player name, jersey number, font, text colour
- Logo and sponsor placement controls
- Undo/redo, reset, save, preview, export, add-to-cart
- Front/back/side view switching
- Design configuration snapshot (used by orders)

The 3D viewport is currently a **clearly labelled placeholder**. It mirrors the current design state in a 2D preview so the workflow is testable, but it does not yet render an editable 3D garment model.

## What to connect for full 3D

### 1. Garment models

Place GLB/glTF garment models at the storage location referenced by `THREED_ASSET_BASE_URL`, or embed them in the app build.

Recommended per product:

- `jersey-cricket.glb`
- `jersey-football.glb`
- `jersey-basketball.glb`
- `jersey-volleyball.glb`
- `jersey-custom.glb`

Each model should:

- Be UV-mapped for front and back customisation
- Have named material slots for base colour, accents, panels, and logos
- Support texture updates for patterns, logos, sponsor branding, player name, and number

### 2. React Three Fiber scene

Replace the placeholder panel in `DesignStudioPage.tsx` with a real R3F viewport. A typical implementation:

```tsx
import { Canvas } from "@react-three/fiber";
import { Environment, OrbitControls, useGLTF } from "@react-three/drei";

function GarmentModel({ config }: { config: DesignConfig }) {
  const { scene } = useGLTF("/jersey-cricket.glb");
  // Apply config.baseColour, accentColour, pattern, logos, text, etc.
  return <primitive object={scene} />;
}

function ThreeDViewport({ state, onBack }: { state: DesignState; onBack: () => void }) {
  return (
    <Canvas camera={{ position: [0, 0, 3] }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[2, 4, 3]} intensity={1.1} />
      <GarmentModel config={state} />
      <OrbitControls makeDefault />
      <Environment preset="studio" />
    </Canvas>
  );
}
```

### 3. Material and texture editing

Map design config to materials:

- `baseColour` → mesh standard material colour
- `accentColour` → accent/panel material colour
- `pattern` → procedural texture or texture asset swap
- `logoUrl` / `sponsorUrl` → canvas-generated texture mapped to logo placement UVs
- `playerName` + `playerNumber` + `textColour` + `fontFamily` → canvas text texture on the number/name area
- `logoPlacement` / `sponsorPlacement` → UV offsets/scales for logo and sponsor textures

### 4. Save, preview, export

The backend already exposes:

- `POST /design-studio/save` — persists a design configuration
- `POST /design-studio/preview` — generates a preview (placeholder now)
- `POST /design-studio/export` — exports JSON or a rendered image (placeholder now)

When real 3D is wired:

- `preview` should render the R3F scene to a PNG and store it in S3
- `export` should return the rendered image and/or the JSON config

### 5. Mobile compatibility

For mobile, keep the 3D viewer responsive:

- Use `viewerWidth`/`viewerHeight` from `useThree()`
- Reduce model complexity and texture size on smaller screens
- Fall back to the 2D preview on very constrained devices

## Asset pipeline

1. Obtain UV-mapped GLB garment models from Spized (or create them).
2. Upload to S3-compatible storage.
3. Set `THREED_ASSET_BASE_URL` and `ASSET_PUBLIC_BASE_URL` in `.env`.
4. Wire the R3F viewport into `DesignStudioPage.tsx`, replacing the placeholder.
5. Map each design config field to material/texture updates.
6. Test front, back, left, right, orbit, and zoom.
7. Test logo, sponsor, name, and number placement on real geometry.
8. Test save, preview, export, and add-to-cart round-trips.

## Placeholder behaviour you can keep

If real models are not available yet, the placeholder continues to:

- Reflect colour, pattern, name, number, logo, and sponsor selection
- Support undo/redo, save, export, add-to-cart
- Call the backend `design-studio` and `designs` endpoints

Only the 3D rendering layer needs swapping in; the rest of the studio is already integrated.
