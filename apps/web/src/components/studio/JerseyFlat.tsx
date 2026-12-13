"use client";

// 2D print preview for the studio: front and back sheets drawn from the live design
// config, so the flat artwork and the 3D cloth stay consistent.

import { useEffect, useRef, useState } from "react";
import type { DesignConfig } from "@/lib/studio/config";
import { drawJerseyFlat, type FlatSide } from "@/lib/studio/flat-artwork";

export function JerseyFlat({ config, className }: { config: DesignConfig; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [side, setSide] = useState<FlatSide>("front");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    setFailed(false);
    drawJerseyFlat(canvas, config, side).catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [config, side]);

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">2D print preview</span>
        <div className="flex rounded-full border border-white/12 bg-black/30 p-0.5">
          {(["front", "back"] as FlatSide[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSide(id)}
              aria-pressed={side === id}
              className={`rounded-full px-2.5 py-1 text-[10px] font-medium capitalize transition ${
                side === id ? "bg-volt text-ink" : "text-white/55 hover:text-white"
              }`}
            >
              {id}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-1.5 overflow-hidden rounded-xl border border-white/10 bg-[#0E1118]">
        <canvas
          ref={canvasRef}
          className="block h-auto w-full"
          style={{ aspectRatio: "1000 / 1200" }}
          aria-label={`${side} 2D jersey preview`}
          role="img"
        />
      </div>
      {failed && <p className="mt-1 text-[10px] text-red-300">The 2D preview could not be drawn in this browser.</p>}
    </div>
  );
}
