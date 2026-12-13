"use client";

// Camera try-on, level 1: a 2D overlay of the current design on the live camera image.
//
// What it is: the studio renders a transparent front view of the kit; MediaPipe Pose
// (running in this browser) finds the shoulders and hips; the image is placed, scaled and
// rotated to follow them. What it is not: a 3D fit, a size recommendation or a cloth
// simulation. The UI says so.
//
// Privacy: the camera starts only after the user agrees. Frames are processed in memory
// on this device and never recorded, stored or uploaded. Stopping releases the camera.

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Loader2, ShieldCheck, X } from "lucide-react";

const TASKS_VERSION = "0.10.14";
const TASKS_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}/vision_bundle.mjs`;
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}/wasm`;
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

// MediaPipe Pose landmark indices.
const L_SHOULDER = 11;
const R_SHOULDER = 12;
const L_HIP = 23;
const R_HIP = 24;

type Stage = "consent" | "starting" | "live" | "error";
type Tracking = "loading" | "tracking" | "searching" | "manual";

interface Landmark { x: number; y: number; visibility?: number }
interface PoseLandmarkerLike {
  detectForVideo(video: HTMLVideoElement, timestamp: number): { landmarks: Landmark[][] };
  close(): void;
}

/** Crops a transparent PNG to the pixels that are actually drawn. */
async function trimmedImage(dataUrl: string): Promise<HTMLCanvasElement | null> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode().catch(() => undefined);
  if (!img.width) return null;
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  let minX = c.width, minY = c.height, maxX = -1, maxY = -1;
  for (let y = 0; y < c.height; y += 2) {
    for (let x = 0; x < c.width; x += 2) {
      if (data[(y * c.width + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const out = document.createElement("canvas");
  out.width = maxX - minX + 1;
  out.height = maxY - minY + 1;
  out.getContext("2d")?.drawImage(c, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

function cameraErrorMessage(error: unknown): string {
  const name = (error as { name?: string })?.name ?? "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera access was blocked. Allow the camera for this site in your browser settings, then try again.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera was found on this device.";
  if (name === "NotReadableError" || name === "AbortError") return "The camera is in use by another app. Close it and try again.";
  return "The camera could not be started on this device.";
}

export function CameraTryOn({ onClose, getOverlay }: { onClose: () => void; getOverlay: () => string | null }) {
  const [stage, setStage] = useState<Stage>("consent");
  const [error, setError] = useState<string | null>(null);
  const [tracking, setTracking] = useState<Tracking>("loading");
  const [scale, setScale] = useState(2.05);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarkerLike | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const smooth = useRef<{ x: number; y: number; w: number; angle: number } | null>(null);
  const trackingRef = useRef<Tracking>("loading");
  const setTrack = (t: Tracking) => {
    if (trackingRef.current !== t) {
      trackingRef.current = t;
      setTracking(t);
    }
  };

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    try {
      landmarkerRef.current?.close();
    } catch {
      /* already closed */
    }
    landmarkerRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => stop, [stop]);

  const close = () => {
    stop();
    onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    if (!video || !canvas || !overlay || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(draw);
      return;
    }
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    let target: { x: number; y: number; w: number; angle: number } | null = null;
    const landmarker = landmarkerRef.current;
    if (landmarker) {
      try {
        const result = landmarker.detectForVideo(video, performance.now());
        const pose = result.landmarks?.[0];
        const ls = pose?.[L_SHOULDER];
        const rs = pose?.[R_SHOULDER];
        if (ls && rs && (ls.visibility ?? 1) > 0.5 && (rs.visibility ?? 1) > 0.5) {
          const lx = ls.x * W, ly = ls.y * H, rx = rs.x * W, ry = rs.y * H;
          const shoulderWidth = Math.hypot(lx - rx, ly - ry);
          const lh = pose[L_HIP], rh = pose[R_HIP];
          // Torso length steadies the size when the shoulders are partly hidden.
          const torso = lh && rh ? Math.hypot((lh.x + rh.x) / 2 * W - (lx + rx) / 2, (lh.y + rh.y) / 2 * H - (ly + ry) / 2) : shoulderWidth * 1.4;
          const width = Math.max(shoulderWidth, torso * 0.72);
          target = { x: (lx + rx) / 2, y: (ly + ry) / 2, w: width, angle: Math.atan2(ly - ry, lx - rx) };
          setTrack("tracking");
        } else {
          setTrack("searching");
        }
      } catch {
        setTrack("manual");
        landmarkerRef.current = null;
      }
    }
    if (!target && trackingRef.current === "manual") {
      // No pose model: a centred overlay the user can size with the slider.
      target = { x: W / 2, y: H * 0.3, w: W * 0.2, angle: 0 };
    }

    if (target) {
      // Exponential smoothing keeps the overlay from jittering frame to frame.
      const s = smooth.current;
      const k = 0.35;
      smooth.current = s
        ? { x: s.x + (target.x - s.x) * k, y: s.y + (target.y - s.y) * k, w: s.w + (target.w - s.w) * k, angle: s.angle + (target.angle - s.angle) * k }
        : target;
      const { x, y, w, angle } = smooth.current;
      const drawW = w * scaleRef.current;
      const drawH = drawW * (overlay.height / overlay.width);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      // The preview is mirrored like a selfie; flip the artwork back so names and
      // numbers read the right way round.
      ctx.scale(-1, 1);
      ctx.globalAlpha = 0.94;
      // The collar sits a little above the shoulder line.
      ctx.drawImage(overlay, -drawW / 2, -drawH * 0.13, drawW, drawH);
      ctx.restore();
    }
    rafRef.current = requestAnimationFrame(draw);
  }, []);

  const start = async () => {
    setError(null);
    if (typeof window === "undefined" || !window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setStage("error");
      setError("Camera try-on needs a secure (https) page in a browser with camera support.");
      return;
    }
    const front = getOverlay();
    const overlay = front ? await trimmedImage(front) : null;
    if (!overlay) {
      setStage("error");
      setError("The 3D kit is not ready yet. Wait for it to load, then try again.");
      return;
    }
    overlayRef.current = overlay;
    setStage("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("no video element");
      video.srcObject = stream;
      await video.play();
      setStage("live");
      rafRef.current = requestAnimationFrame(draw);
    } catch (err) {
      stop();
      setStage("error");
      setError(cameraErrorMessage(err));
      return;
    }

    // Load the pose model after the camera is showing, so the preview is never blocked.
    setTrack("loading");
    try {
      const vision = (await import(/* webpackIgnore: true */ TASKS_URL)) as {
        FilesetResolver: { forVisionTasks(url: string): Promise<unknown> };
        PoseLandmarker: { createFromOptions(files: unknown, options: unknown): Promise<PoseLandmarkerLike> };
      };
      const files = await vision.FilesetResolver.forVisionTasks(WASM_URL);
      const make = (delegate: "GPU" | "CPU") =>
        vision.PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: "VIDEO",
          numPoses: 1,
        });
      const landmarker = await make("GPU").catch(() => make("CPU"));
      if (!streamRef.current) {
        landmarker.close();
        return;
      }
      landmarkerRef.current = landmarker;
      setTrack("searching");
    } catch {
      // Offline, blocked CDN or unsupported WebAssembly: keep the camera, place manually.
      setTrack("manual");
    }
  };

  const stopCamera = () => {
    stop();
    setStage("consent");
    smooth.current = null;
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="tryon-title">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-[#0A0C10] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div>
            <h2 id="tryon-title" className="text-sm font-semibold">Camera preview · 2D overlay</h2>
            <p className="text-[11px] text-white/50">A flat picture of your design placed on the camera image — not a 3D fit or size check.</p>
          </div>
          <button onClick={close} className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Close camera preview">
            <X size={18} />
          </button>
        </div>

        {stage === "consent" && (
          <div className="space-y-4 p-6 text-sm">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 shrink-0 text-volt" size={20} />
              <div className="space-y-2 text-white/80">
                <p>We&apos;ll ask your browser for the camera to show your design over your live image.</p>
                <ul className="list-disc space-y-1 pl-5 text-white/60">
                  <li>Video is processed on this device only. Nothing is recorded, saved or uploaded.</li>
                  <li>Body tracking uses Google MediaPipe, downloaded to your browser when you start.</li>
                  <li>It is a 2D overlay for a feel of colours and placement — it cannot show fit or size.</li>
                </ul>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => void start()} className="inline-flex items-center gap-2 rounded-xl bg-volt px-4 py-2.5 font-semibold text-navy hover:brightness-95">
                <Camera size={16} /> Start camera
              </button>
              <button onClick={close} className="rounded-xl border border-white/15 px-4 py-2.5 text-white/80 hover:bg-white/5">Not now</button>
            </div>
          </div>
        )}

        {stage === "error" && (
          <div className="space-y-4 p-6 text-sm" role="alert">
            <div className="flex items-start gap-3 text-white/80">
              <CameraOff className="mt-0.5 shrink-0 text-amber-400" size={20} />
              <p>{error}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setStage("consent")} className="rounded-xl border border-white/15 px-4 py-2.5 hover:bg-white/5">Try again</button>
              <button onClick={close} className="rounded-xl px-4 py-2.5 text-white/70 hover:bg-white/5">Close</button>
            </div>
          </div>
        )}

        <div className={stage === "starting" || stage === "live" ? "relative bg-black" : "hidden"}>
          {/* Mirrored like a selfie camera; the canvas mirrors with it so the overlay lines up. */}
          <video ref={videoRef} playsInline muted className="block max-h-[65vh] w-full -scale-x-100 object-contain" />
          <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-contain" aria-hidden />
          {stage === "starting" && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-white/70">
              <Loader2 className="animate-spin" size={18} /> Waiting for the camera…
            </div>
          )}
          {stage === "live" && (
            <div className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[11px] text-white/80" aria-live="polite">
              {tracking === "loading" && "Loading body tracking…"}
              {tracking === "searching" && "Step back so your shoulders are in view"}
              {tracking === "tracking" && "Tracking shoulders"}
              {tracking === "manual" && "Body tracking unavailable — centred overlay"}
            </div>
          )}
        </div>

        {stage === "live" && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-xs">
            <label className="flex items-center gap-2 text-white/70">
              Overlay size
              <input type="range" min={1.4} max={2.8} step={0.05} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="accent-[#C8F000]" />
            </label>
            <span className="text-white/40">Not recorded · not uploaded</span>
            <button onClick={stopCamera} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 hover:bg-white/5">
              <CameraOff size={14} /> Stop camera
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
