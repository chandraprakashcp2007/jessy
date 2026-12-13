# Performance report

## Measured (production build output)

| Route | First load JS |
|---|---|
| `/` | 130 kB (126 kB before the intro was added; the 3D intro is a separate chunk loaded only when it plays) |
| `/design-studio` | 327 kB (unchanged) |
| Shared | 87.5 kB |

Assets:
- **Garment GLB:** 1.5 MB, cached by the browser after the first load. The intro preloads it,
  so the studio opens instantly after the intro.
- **Video probe:** the intro sends one HEAD request for the optional video. A 404 is
  expected until footage exists.

## Design choices for runtime cost

- **Intro:** DPR is capped at 1.75. Floodlight bokeh uses 4 sprites; there is no
  post-processing pass. It unmounts completely when it finishes, disposing the WebGL
  context, textures and materials.
- **Studio:** camera tweens run inside the existing frame loop, with no extra render passes.
  Fabric maps are generated once per fabric and cached.
- **Sleeve clipping:** runs once per model load (about 44k triangles). The result is
  non-indexed geometry, which is about 3 times the index-buffer memory for the body (a few
  MB at most).

## Not yet measured

Frame rate and memory on real mid-range Android and iOS devices. Headless measurements are
not representative of GPU performance, so none are reported. Next step: Chrome DevTools
performance traces on a physical device, then add a quality tier (DPR 1, no contact
shadows) when `navigator.hardwareConcurrency <= 4`.
