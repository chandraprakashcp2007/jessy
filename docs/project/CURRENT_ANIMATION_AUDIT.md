# Animation audit

## Before this pass

- **Libraries:** none. No framer-motion, GSAP or ScrollTrigger in any `package.json`.
- **CSS:** Tailwind keyframes `fade-up`, `marquee`, `float`, `shimmer`, `pulse-ring`,
  `spin-slow` (`tailwind.config.ts`), and `.reveal` transitions in `app/globals.css`.
- **Scroll reveal:** `components/home/Reveal.tsx`, an IntersectionObserver that fades
  content in once. It is used on the homepage only.
- **Reduced motion:** a global `prefers-reduced-motion` override in `globals.css`.
- **3D:** OrbitControls damping, `autoRotate` for the 360° button, and **instant camera
  cuts** between Front, Back, Left and Right. No camera animation system.
- **Intro or film:** none.

## Decision

No animation library was added. The motion that matters most is 3D camera choreography and
a timeline film, and both are driven directly by the R3F frame loop with explicit easing.
That costs nothing in bundle size and avoids running two animation systems. CSS
transitions remain for UI micro-interactions. GSAP or framer-motion should be added only
if scroll-scrubbed storytelling sections are built (see `EXECUTION_PLAN.md`).

## Added in this pass

| Motion | Implementation | Reduced motion |
|---|---|---|
| Studio view changes | Eased arc (cubic in-out, 0.95 s) on the orbit radius, so the camera swings round the cloth rather than through it | Instant cut |
| Detail inspection (collar, shoulders, sleeves, side seam, hem) | Same tween, 1.1 s, targets measured from the garment's bounding box | Instant cut |
| Zoom and keyboard rotate | Short tweens (0.35–0.45 s) along the current line of sight | Instant |
| A drag during a move | The move cancels; the customer always wins | — |
| Brand intro | Single clock: tunnel walk (ease-in-out-sine, step bob), dip to black, macro pull-back and 200° orbit, key-light sweep, exposure dip under the title, letter-spacing settle, cross-dissolve to the homepage | Not auto-played |
