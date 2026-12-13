"use client";

// Brand introduction overlay.
//
// - Plays once per browser on the homepage; "Replay intro" brings it back.
// - Never blocks shopping: the homepage is already rendered underneath, Skip and Escape
//   work from the first frame, and nothing waits on the intro.
// - Reduced motion or no WebGL: it does not auto-play.
// - If a produced film exists at INTRO_VIDEO it plays that; otherwise the real-time 3D
//   film (IntroScene) runs. Nothing is presented as footage that is not footage.

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { INTRO_REPLAY_EVENT, INTRO_SEEN_KEY, INTRO_TIMELINE as T, INTRO_VIDEO } from "@/lib/intro";

const IntroScene = dynamic(() => import("./IntroScene"), { ssr: false });

type Mode = "off" | "scene" | "video";

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function reducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

async function videoSource(): Promise<string | null> {
  // Footage is optional and not in the repo. Only look for it when the deployment says
  // it exists, so a normal visit makes no failing (404) request.
  if (process.env.NEXT_PUBLIC_INTRO_VIDEO !== "true") return null;
  const src = window.innerWidth < 768 ? INTRO_VIDEO.mobile : INTRO_VIDEO.desktop;
  try {
    const res = await fetch(src, { method: "HEAD" });
    const type = res.headers.get("content-type") || "";
    return res.ok && type.startsWith("video/") ? src : null;
  } catch {
    return null;
  }
}

export function CinematicIntro() {
  const [mode, setMode] = useState<Mode>("off");
  const [video, setVideo] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [titleOn, setTitleOn] = useState(false);
  const blackRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const skipRef = useRef<HTMLButtonElement | null>(null);
  const finishing = useRef(false);

  const start = useCallback(async (manual: boolean) => {
    if (!manual && (reducedMotion() || !webglAvailable())) return;
    finishing.current = false;
    setLeaving(false);
    setTitleOn(false);
    try {
      window.localStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      /* private mode: the intro simply may play again next time */
    }
    const src = await videoSource();
    setVideo(src);
    if (!src && !webglAvailable()) return;
    setMode(src ? "video" : "scene");
  }, []);

  const finish = useCallback(() => {
    if (finishing.current) return;
    finishing.current = true;
    setLeaving(true);
    window.setTimeout(() => {
      setMode("off");
      setLeaving(false);
    }, 850);
  }, []);

  // First visit autoplay, plus ?intro=1 for review links.
  useEffect(() => {
    const forced = new URLSearchParams(window.location.search).get("intro") === "1";
    let seen = false;
    try {
      seen = window.localStorage.getItem(INTRO_SEEN_KEY) === "1";
    } catch {
      seen = true;
    }
    if (forced || !seen) void start(forced);
    const replay = () => void start(true);
    window.addEventListener(INTRO_REPLAY_EVENT, replay);
    return () => window.removeEventListener(INTRO_REPLAY_EVENT, replay);
  }, [start]);

  // While the film plays: Escape skips, the page behind does not scroll, focus sits on Skip.
  useEffect(() => {
    if (mode === "off") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    skipRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [mode, finish]);

  /** Driven by the 3D clock: the cut to black between shots, the title, the progress bar. */
  const onTick = useCallback(
    (t: number) => {
      const black = blackRef.current;
      if (black) {
        // dip to black around the cut from tunnel to studio, and in from black at the start
        const cut = Math.max(0, 1 - Math.abs(t - (T.tunnelEnd + T.jerseyStart) / 2) / 0.42);
        const open = Math.max(0, 1 - t / 0.9);
        black.style.opacity = String(Math.min(1, Math.max(cut, open)));
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(1, t / T.end)})`;
      if (t >= T.titleIn) setTitleOn(true);
      if (t >= T.fadeOut) finish();
    },
    [finish]
  );

  if (mode === "off") return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Spized India introduction"
      className={`fixed inset-0 z-[100] overflow-hidden bg-black transition-opacity duration-[850ms] ease-out ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {mode === "video" && video ? (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src={video}
          poster={INTRO_VIDEO.poster}
          autoPlay
          muted
          playsInline
          onEnded={finish}
          onError={finish}
          onTimeUpdate={(event) => {
            const el = event.currentTarget;
            if (barRef.current && el.duration) barRef.current.style.transform = `scaleX(${el.currentTime / el.duration})`;
          }}
        />
      ) : (
        <IntroScene onTick={onTick} />
      )}

      {/* lens vignette and film grain: a camera, not a render */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)" }}
      />
      <div className="grain pointer-events-none absolute inset-0 opacity-60" />

      {/* cut-to-black layer, driven per frame */}
      <div ref={blackRef} className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 1 }} />

      {/* letterbox: a quiet cinema frame on wide screens */}
      <div className="pointer-events-none absolute inset-x-0 top-0 hidden h-[6vh] bg-black md:block" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[6vh] bg-black md:block" />

      {mode === "scene" && (
        <div
          className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center transition-all duration-[1400ms] ease-out ${
            titleOn ? "opacity-100" : "opacity-0"
          }`}
          style={{ background: "radial-gradient(60% 45% at 50% 50%, rgba(3,4,6,0.72) 0%, rgba(3,4,6,0) 100%)" }}
        >
          <p
            className={`font-display text-[clamp(2.4rem,7vw,6rem)] font-black uppercase leading-none text-white transition-[letter-spacing] duration-[1800ms] ease-out ${
              titleOn ? "tracking-[0.04em]" : "tracking-[0.3em]"
            }`}
            style={{ textShadow: "0 8px 60px rgba(0,0,0,0.75)" }}
          >
            Spized <span className="text-volt">India</span>
          </p>
          <p className="mt-4 text-[clamp(0.75rem,1.4vw,1rem)] font-semibold uppercase tracking-[0.32em] text-white/80">
            Built to play. Born to stand out.
          </p>
        </div>
      )}

      <button
        ref={skipRef}
        type="button"
        onClick={finish}
        className="absolute right-4 top-4 z-10 rounded-full border border-white/25 bg-black/40 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80 backdrop-blur transition hover:border-white/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt md:top-[calc(6vh+1rem)]"
      >
        Skip intro
      </button>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10 md:bottom-[6vh]">
        <div ref={barRef} className="h-full origin-left bg-volt/80" style={{ transform: "scaleX(0)" }} />
      </div>
    </div>
  );
}
