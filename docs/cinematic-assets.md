# Cinematic asset pipeline

No generated footage exists yet. This is the production brief for when a video tool
(Higgsfield Cinema Studio or a live shoot) is available, and how to plug results in.

## Plugging in the intro film

Place these files. The site detects them with a HEAD request that checks for a `video/*`
content type, and plays them instead of the real-time 3D film:

| File | Spec |
|---|---|
| `apps/web/public/media/intro/intro-1080p.mp4` | 1920×1080, H.264 High, CRF 21, 24 fps, about 12 s, no audio track, `+faststart` |
| `apps/web/public/media/intro/intro-720p.mp4` | 1280×720 (or 720×1280 portrait cut), CRF 23 |
| `apps/web/public/media/intro/intro-poster.jpg` | First frame, 1920×1080, quality 80 |

Keep 4K masters outside the repo (object storage). Encode with ffmpeg, which is installed
on the dev machine:

```bash
ffmpeg -i master.mov -vf "scale=1920:-2" -c:v libx264 -profile:v high -crf 21 -preset slow -an -movflags +faststart intro-1080p.mp4
ffmpeg -i master.mov -vf "scale=1280:-2" -c:v libx264 -crf 23 -preset slow -an -movflags +faststart intro-720p.mp4
ffmpeg -i intro-1080p.mp4 -frames:v 1 -q:v 3 intro-poster.jpg
```

For files over a few MB, host them on a CDN and change the URLs in `lib/intro.ts`.

## Shot list (consistent look)

Look for every shot:
- Night stadium.
- Sodium-white floodlight with cool fill.
- Navy #101B2D with volt #C8F000 accents.
- Anamorphic feel, 2.39 letterbox safe.
- Slow, weighted camera moves.
- No lens flares, no neon.

| # | Asset | Duration | Prompt direction | Used at |
|---|---|---|---|---|
| 1 | Stadium establishing | 4 s | Empty floodlit cricket stadium at dusk, haze in the light beams, slow crane down | Intro |
| 2 | Tunnel walk | 4 s | POV walking up a concrete players' tunnel towards a floodlit pitch, the light growing | Intro |
| 3 | Fabric macro | 3 s | Extreme macro of navy performance knit, a light sweep revealing the weave, a shallow focus pull | Intro, fabric section |
| 4 | Jersey reveal | 4 s | Navy and volt jersey on an invisible form in a dark studio, slow orbit front to back | Intro, studio section |
| 5 | 360° product | 8 s loop | Turntable of the jersey, seamless loop | Product pages |
| 6–9 | Cricket, football, basketball and training campaigns | 6 s each | Athlete in motion wearing the kit, sport-specific setting | Sport sections |
| 10 | Brand outro | 3 s | Logo resolve on black | Footer, intro end |

For each generated asset, record in this file: the prompt, the reference images, the seed,
the aspect ratio, the resolution, the duration, the output file, where it is used, and the
encode settings.

Do not use generated video as the interactive garment. The studio always renders the real
3D model.

## Turning the footage on

After adding the files, set `NEXT_PUBLIC_INTRO_VIDEO=true` for the web app (Vercel env or `apps/web/.env.local`) and rebuild. Without the flag the intro never requests the video files, so visits without footage make no failing 404 request, and the real-time 3D intro plays.

