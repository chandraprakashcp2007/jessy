"use client";

// Interactive 3D viewport for the Sportswear Studio.
//
// The stage holds nothing but the garment: no info cards, rails or gizmos over the model.
// Lighting comes from an environment probe plus two directional fills and a rim light, so
// the cloth reads as fabric on the near-black backdrop.

import {
  Component,
  Suspense,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Html, OrbitControls } from "@react-three/drei";
import { RoomEnvironment } from "three-stdlib";
import * as THREE from "three";
import { Crosshair, Maximize2, Minimize2, Rotate3d, RotateCw, ScanSearch, ZoomIn, ZoomOut } from "lucide-react";
import { Garment } from "./Garment";
import { GlbGarment } from "./GlbGarment";
import type { DesignConfig, ViewPreset } from "@/lib/studio/config";
import { garmentById } from "@/lib/studio/config";

/** Close-up inspection targets. They are measured from the garment's real bounds, so they
 * work for the GLB jersey and for every procedural garment without hand-placed markers. */
export type DetailFocus =
  | "collar"
  | "left-shoulder"
  | "right-shoulder"
  | "left-sleeve"
  | "right-sleeve"
  | "side-seam"
  | "hem";

export const DETAIL_FOCI: { id: DetailFocus; label: string }[] = [
  { id: "collar", label: "Collar" },
  { id: "left-shoulder", label: "Left shoulder" },
  { id: "right-shoulder", label: "Right shoulder" },
  { id: "left-sleeve", label: "Left sleeve" },
  { id: "right-sleeve", label: "Right sleeve" },
  { id: "side-seam", label: "Side seam" },
  { id: "hem", label: "Hem" },
];

/**
 * Each detail is a point on the garment (as fractions of its bounding box, measured from
 * the centre) plus the direction the camera looks from and how close it gets (as a
 * fraction of the garment's height).
 */
const DETAIL_SHOTS: Record<DetailFocus, { at: [number, number, number]; from: [number, number, number]; dist: number }> = {
  collar: { at: [0, 0.4, 0.1], from: [0.12, 0.55, 1], dist: 0.62 },
  "left-shoulder": { at: [-0.24, 0.34, 0], from: [-0.75, 0.6, 0.75], dist: 0.7 },
  "right-shoulder": { at: [0.24, 0.34, 0], from: [0.75, 0.6, 0.75], dist: 0.7 },
  "left-sleeve": { at: [-0.4, 0.22, 0], from: [-1, 0.2, 0.55], dist: 0.66 },
  "right-sleeve": { at: [0.4, 0.22, 0], from: [1, 0.2, 0.55], dist: 0.66 },
  "side-seam": { at: [-0.26, -0.08, 0], from: [-1, 0.05, 0.3], dist: 0.78 },
  hem: { at: [0, -0.4, 0.1], from: [0.2, -0.1, 1], dist: 0.7 },
};

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Smooth start, smooth landing: reads as a camera operator, not a jump cut. */
function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export interface StudioApi {
  /** Moves the camera to a close-up of one garment detail. */
  focusDetail: (detail: DetailFocus) => void;
  zoom: (delta: number) => void;
  /** Orbits the camera around the garment by the given angle in radians. */
  rotate: (deltaRadians: number) => void;
  reset: () => void;
  /** Re-frames the garment in the current view. */
  fit: () => void;
  setView: (view: ViewPreset) => void;
  /** JPEG of the viewport, or with `cutout` a PNG of the garment alone on transparency. */
  capture: (view?: ViewPreset, options?: { cutout?: boolean }) => string | null;
  getDistance: () => number;
}

const MIN_DISTANCE = 0.55;
const MAX_DISTANCE = 6.5;
const UP = new THREE.Vector3(0, 1, 0);

const VIEW_DIRECTIONS: Record<ViewPreset, [number, number, number]> = {
  perspective: [0.72, 0.24, 1.35],
  front: [0, 0.03, 1],
  back: [0, 0.03, -1],
  // A true 90° side view looks straight down the sleeve tube, so the side views keep a
  // little front angle. The customer still sees the side panel and the sleeve print.
  left: [-1, 0.08, 0.34],
  right: [1, 0.08, 0.34],
};

const VIEW_BUTTONS: { id: ViewPreset; label: string }[] = [
  { id: "front", label: "Front" },
  { id: "back", label: "Back" },
  { id: "left", label: "Left" },
  { id: "right", label: "Right" },
];

const CameraApiContext = createContext<{ api: React.MutableRefObject<StudioApi | null>; view: ViewPreset } | null>(
  null
);

// ---------------------------------------------------------------------------
// Scene helpers
// ---------------------------------------------------------------------------

/** Soft studio probe so cloth picks up reflections instead of flat plastic shading. */
function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    scene.environment = target.texture;
    return () => {
      scene.environment = null;
      target.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

function SceneRig({
  view,
  viewNonce,
  garmentRef,
  spin,
}: {
  view: ViewPreset;
  viewNonce: number;
  garmentRef: React.MutableRefObject<THREE.Group | null>;
  spin: boolean;
}) {
  const ctx = useContext(CameraApiContext);
  const controlsRef = useRef<any>(null);
  const { camera, gl, scene, size } = useThree();
  const centerRef = useRef(new THREE.Vector3(0, 0, 0));
  /** Distance that frames the whole garment; the "home" distance for preset views. */
  const homeDistanceRef = useRef(2.4);
  const tweenRef = useRef<{
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
    elapsed: number;
    duration: number;
  } | null>(null);

  useFrame((_, delta) => {
    const tween = tweenRef.current;
    const controls = controlsRef.current;
    if (tween) {
      tween.elapsed = Math.min(tween.duration, tween.elapsed + delta);
      const k = easeInOutCubic(tween.duration > 0 ? tween.elapsed / tween.duration : 1);
      camera.position.lerpVectors(tween.fromPos, tween.toPos, k);
      const target = new THREE.Vector3().lerpVectors(tween.fromTarget, tween.toTarget, k);
      // Arc instead of a straight dolly: keep the camera at the interpolated orbit radius
      // so it swings around the cloth rather than cutting through it.
      const fromR = tween.fromPos.distanceTo(tween.fromTarget);
      const toR = tween.toPos.distanceTo(tween.toTarget);
      const radius = fromR + (toR - fromR) * k;
      const offset = camera.position.clone().sub(target);
      if (offset.lengthSq() > 1e-6) camera.position.copy(target.clone().add(offset.setLength(radius)));
      camera.lookAt(target);
      if (controls) controls.target.copy(target);
      if (tween.elapsed >= tween.duration) tweenRef.current = null;
    }
    // keep the controls ticking while the garment turns on its own or a move is running
    if (spin || tween) controls?.update();
  });

  // A drag or wheel from the customer always wins over a running camera move.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const cancel = () => {
      tweenRef.current = null;
    };
    controls.addEventListener("start", cancel);
    return () => controls.removeEventListener("start", cancel);
  });

  /** Moves the camera to a position/target: animated, or a cut when motion is reduced. */
  const moveTo = (position: THREE.Vector3, target: THREE.Vector3, duration = 0.9) => {
    const controls = controlsRef.current;
    if (prefersReducedMotion() || duration <= 0) {
      tweenRef.current = null;
      camera.position.copy(position);
      camera.lookAt(target);
      if (controls) {
        controls.target.copy(target);
        controls.update();
      }
      return;
    }
    tweenRef.current = {
      fromPos: camera.position.clone(),
      toPos: position.clone(),
      fromTarget: controls ? controls.target.clone() : centerRef.current.clone(),
      toTarget: target.clone(),
      elapsed: 0,
      duration,
    };
  };

  const applyView = (next: ViewPreset, distance?: number, animate = true) => {
    const target = centerRef.current;
    const d = Math.min(MAX_DISTANCE, Math.max(MIN_DISTANCE, distance ?? homeDistanceRef.current));
    const dir = new THREE.Vector3(...VIEW_DIRECTIONS[next]).normalize();
    moveTo(target.clone().add(dir.multiplyScalar(d)), target, animate ? 0.95 : 0);
  };

  const focusDetail = (detail: DetailFocus) => {
    const group = garmentRef.current;
    if (!group) return;
    const box = new THREE.Box3().setFromObject(group);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const shot = DETAIL_SHOTS[detail];
    const at = new THREE.Vector3(
      center.x + shot.at[0] * size.x,
      center.y + shot.at[1] * size.y,
      center.z + shot.at[2] * size.z
    );
    const dir = new THREE.Vector3(...shot.from).normalize();
    const d = Math.max(MIN_DISTANCE, shot.dist * size.y * 2.15);
    moveTo(at.clone().add(dir.multiplyScalar(d)), at, 1.1);
  };

  /** Frames the garment from its real bounding box, so nothing is ever cropped. */
  const boundsRef = useRef<THREE.Box3 | null>(null);

  const frame = (next: ViewPreset, margin = 1.46, animate = true) => {
    const group = garmentRef.current;
    if (!group) return;
    const box = new THREE.Box3().setFromObject(group);
    if (box.isEmpty()) return;
    boundsRef.current = box.clone();
    const bounds = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const perspective = camera as THREE.PerspectiveCamera;
    const fov = (perspective.fov * Math.PI) / 180;
    const aspect = size.width && size.height ? size.width / size.height : perspective.aspect || 1;
    const forHeight = bounds.y / 2 / Math.tan(fov / 2);
    const forWidth = bounds.x / 2 / (Math.tan(fov / 2) * aspect);
    const distance = Math.min(MAX_DISTANCE, Math.max(MIN_DISTANCE, Math.max(forHeight, forWidth) * margin));
    centerRef.current.copy(center);
    homeDistanceRef.current = distance;
    applyView(next, distance, animate);
  };

  // First framing and viewport resizes cut straight to the shot; nothing to animate from.
  useEffect(() => {
    frame(view, 1.46, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, garmentRef, size.width, size.height]);

  useEffect(() => {
    applyView(view);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, viewNonce]);

  // Panning is allowed for inspection, but the look-at point may not leave the garment.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const clamp = () => {
      const box = boundsRef.current;
      if (!box || tweenRef.current) return;
      const before = controls.target.clone();
      box.clampPoint(controls.target, controls.target);
      camera.position.add(controls.target.clone().sub(before));
    };
    controls.addEventListener("change", clamp);
    return () => controls.removeEventListener("change", clamp);
  });

  useEffect(() => {
    if (!ctx) return;
    ctx.api.current = {
      focusDetail,
      zoom: (delta: number) => {
        // Dolly along the current line of sight, so zooming never snaps out of a close-up.
        const controls = controlsRef.current;
        const target = controls ? controls.target.clone() : centerRef.current.clone();
        const offset = camera.position.clone().sub(target);
        const d = Math.min(MAX_DISTANCE, Math.max(MIN_DISTANCE, offset.length() + delta));
        moveTo(target.clone().add(offset.setLength(d)), target, 0.35);
      },
      reset: () => {
        frame("perspective");
      },
      fit: () => {
        frame(view);
      },
      setView: (v: ViewPreset) => applyView(v),
      rotate: (delta: number) => {
        const target = controlsRef.current ? controlsRef.current.target.clone() : centerRef.current.clone();
        const offset = camera.position.clone().sub(target);
        offset.applyAxisAngle(UP, delta);
        moveTo(target.clone().add(offset), target, 0.45);
      },
      capture: (target?: ViewPreset, options?: { cutout?: boolean }) => {
        // Captures always render the requested preset at full framing, then put the
        // camera back exactly where the customer left it.
        const controls = controlsRef.current;
        const previous = camera.position.clone();
        const previousTarget = controls ? controls.target.clone() : centerRef.current.clone();
        const running = tweenRef.current;
        if (target) applyView(target, homeDistanceRef.current, false);
        // Cut-out: no background colour and no floor shadow, so only the garment remains.
        const cutout = Boolean(options?.cutout);
        const background = scene.background;
        const floor = cutout ? scene.getObjectByName("studio-floor") : undefined;
        const clearAlpha = gl.getClearAlpha();
        if (cutout) {
          scene.background = null;
          gl.setClearAlpha(0);
          if (floor) floor.visible = false;
        }
        gl.render(scene, camera);
        gl.render(scene, camera);
        let dataUrl: string | null = null;
        try {
          dataUrl = cutout ? gl.domElement.toDataURL("image/png") : gl.domElement.toDataURL("image/jpeg", 0.85);
        } catch {
          dataUrl = null;
        }
        if (cutout) {
          scene.background = background;
          gl.setClearAlpha(clearAlpha);
          if (floor) floor.visible = true;
          gl.render(scene, camera);
        }
        if (target) {
          camera.position.copy(previous);
          camera.lookAt(previousTarget);
          if (controls) {
            controls.target.copy(previousTarget);
            controls.update();
          }
          tweenRef.current = running;
        }
        return dataUrl;
      },
      getDistance: () => camera.position.distanceTo(centerRef.current),
    };
    return () => {
      if (ctx) ctx.api.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, gl, scene, view]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableRotate
      enablePan
      screenSpacePanning
      panSpeed={0.6}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.85}
      zoomSpeed={0.8}
      minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE}
      minPolarAngle={0.04}
      maxPolarAngle={Math.PI - 0.04}
      autoRotate={spin}
      autoRotateSpeed={1.4}
      target={[0, 0, 0]}
    />
  );
}

class ModelBoundary extends Component<{ fallback: ReactNode; onFail?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** HEAD-checks the GLB so a missing asset never triggers a 404 inside the render loop. */
function useModelAvailability(url: string) {
  const [state, setState] = useState<"checking" | "available" | "missing">("checking");
  useEffect(() => {
    let cancelled = false;
    setState("checking");
    fetch(url, { method: "HEAD" })
      .then((res) => {
        if (!cancelled) setState(res.ok ? "available" : "missing");
      })
      .catch(() => {
        if (!cancelled) setState("missing");
      });
    return () => {
      cancelled = true;
    };
  }, [url]);
  return state;
}

function LoadingHint({ text }: { text: string }) {
  return (
    <Html center>
      <div className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs text-white/80">
        <RotateCw size={12} className="animate-spin" />
        {text}
      </div>
    </Html>
  );
}

// ---------------------------------------------------------------------------
// Viewport
// ---------------------------------------------------------------------------

export function StudioCanvas({
  config,
  view,
  viewNonce,
  apiRef,
  onModelStatus,
  onViewChange,
}: {
  config: DesignConfig;
  view: ViewPreset;
  viewNonce: number;
  apiRef: React.MutableRefObject<StudioApi | null>;
  onModelStatus?: (status: "fallback" | "glb") => void;
  onViewChange?: (view: ViewPreset) => void;
}) {
  const garment = garmentById(config.productId);
  const availability = useModelAvailability(garment.modelUrl);
  const garmentRef = useRef<THREE.Group | null>(null);
  const contextValue = useMemo(() => ({ api: apiRef, view }), [apiRef, view]);
  const [active, setActive] = useState<ViewPreset>(view);
  const [spin, setSpin] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [detail, setDetail] = useState<DetailFocus | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const inspect = (next: DetailFocus) => {
    setSpin(false);
    setDetail(next);
    apiRef.current?.focusDetail(next);
  };

  /** Keyboard inspection on the focused stage: arrows orbit, +/- zoom, 0 resets. */
  const onStageKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const api = apiRef.current;
    if (!api || event.target !== event.currentTarget) return;
    const handled = (() => {
      switch (event.key) {
        case "ArrowLeft":
          api.rotate(-Math.PI / 8);
          return true;
        case "ArrowRight":
          api.rotate(Math.PI / 8);
          return true;
        case "+":
        case "=":
          api.zoom(-0.2);
          return true;
        case "-":
        case "_":
          api.zoom(0.2);
          return true;
        case "0":
          setDetail(null);
          api.reset();
          return true;
        case "Escape":
          setInspectOpen(false);
          return true;
        default:
          return false;
      }
    })();
    if (handled) {
      setSpin(false);
      event.preventDefault();
    }
  };

  useEffect(() => setActive(view), [view]);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    const node = containerRef.current;
    if (!node) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => undefined);
    } else {
      node.requestFullscreen?.().catch(() => undefined);
    }
  };

  const showView = (next: ViewPreset) => {
    setSpin(false);
    setDetail(null);
    setActive(next);
    apiRef.current?.setView(next);
    onViewChange?.(next);
  };

  useEffect(() => {
    onModelStatus?.(availability === "available" ? "glb" : "fallback");
  }, [availability, onModelStatus]);

  const fallbackGarment = <Garment config={config} />;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={onStageKey}
      role="application"
      aria-label="3D garment viewer. Drag to rotate, scroll to zoom, right-drag to pan. Keyboard: arrow keys rotate, plus and minus zoom, 0 resets."
      className="relative h-full w-full overflow-hidden bg-[#0A0C10] outline-none focus-visible:ring-2 focus-visible:ring-volt/60"
    >
      {/* The stage keeps clear of the toolbar so the hem is never covered on phones. */}
      <div className="absolute inset-x-0 bottom-[72px] top-0 sm:bottom-0">
        <CameraApiContext.Provider value={contextValue}>
          <Canvas
          shadows
          dpr={[1, 2]}
          gl={{ preserveDrawingBuffer: true, antialias: true }}
          camera={{ position: [1.5, 0.55, 2.4], fov: 30, near: 0.03, far: 40 }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.02;
            gl.shadowMap.enabled = true;
            gl.shadowMap.type = THREE.PCFSoftShadowMap;
          }}
          className="touch-none cursor-grab active:cursor-grabbing"
          style={{ width: "100%", height: "100%" }}
        >
          <color attach="background" args={["#0A0C10"]} />
          <StudioEnvironment />

          {/* Contact shadow grounds the kit like a product shot instead of a floating mesh. */}
          <group name="studio-floor">
          <ContactShadows
            position={[0, -0.375, 0]}
            opacity={0.62}
            scale={2.2}
            blur={2.2}
            far={1.6}
            resolution={1024}
            color="#000000"
          />
          </group>

          {/* Studio rig: soft ambient base, warm key, cool fill, lime rim. */}
          <ambientLight intensity={0.42} />
          <hemisphereLight args={["#ffffff", "#161d29", 0.5]} />
          <directionalLight
            castShadow
            position={[2.1, 3.2, 2.6]}
            intensity={2.1}
            color="#fff6ea"
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-near={0.5}
            shadow-camera-far={12}
            shadow-camera-left={-1.2}
            shadow-camera-right={1.2}
            shadow-camera-top={1.6}
            shadow-camera-bottom={-1.2}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-2.6, 1.7, 2.2]} intensity={0.62} color="#cdd8e8" />
          {/* back fill: the rear of the kit must not fall into a black hole */}
          <directionalLight position={[1.9, 1.6, -2.4]} intensity={0.75} color="#ffffff" />
          {/* lime rim light so dark kits still separate from the near-black backdrop */}
          <directionalLight position={[-2.1, 2.1, -2.5]} intensity={1.05} color="#e6ffae" />
          <spotLight position={[0, 2.6, 1.9]} angle={0.9} penumbra={1} intensity={0.6} color="#ffffff" />
          {/* low bounce from the table lifts the underside of the hem */}
          <directionalLight position={[0.4, -0.6, 1.6]} intensity={0.18} color="#9fb4cf" />

          <group ref={garmentRef}>
            {availability === "available" ? (
              <ModelBoundary fallback={fallbackGarment} onFail={() => onModelStatus?.("fallback")}>
                <Suspense fallback={<LoadingHint text="Loading garment model…" />}>
                  <GlbGarment
                    key={garment.modelUrl}
                    url={garment.modelUrl}
                    config={config}
                    onReady={() => {
                      // Frame the loaded mesh, not the empty group it replaced.
                      window.setTimeout(() => apiRef.current?.fit(), 80);
                    }}
                  />
                </Suspense>
              </ModelBoundary>
            ) : (
              fallbackGarment
            )}
          </group>

            <SceneRig view={view} viewNonce={viewNonce} garmentRef={garmentRef} spin={spin} />
          </Canvas>
        </CameraApiContext.Provider>
      </div>

      {/* Status chip: keeps the stage clear of cards while still showing what is rendering. */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60 backdrop-blur">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-volt" />
        Live 3D
      </div>

      {/* Detail inspection: the camera travels to a seam, collar or sleeve like a product shoot. */}
      {inspectOpen && (
        <div
          id="studio-inspect-menu"
          className="studio-inspect-menu pointer-events-none absolute inset-x-0 bottom-[60px] flex justify-center px-2 sm:bottom-[64px]"
        >
          <div className="pointer-events-auto flex max-w-full flex-wrap justify-center gap-1 rounded-2xl border border-white/12 bg-black/70 p-1.5 shadow-lift backdrop-blur-md">
            {DETAIL_FOCI.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => inspect(item.id)}
                aria-pressed={detail === item.id}
                className={`rounded-full px-2.5 py-1.5 text-[11px] font-medium transition active:scale-95 ${
                  detail === item.id ? "bg-volt text-ink" : "text-white/65 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* View controls: jump to any side, spin, zoom, reframe or go fullscreen. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center px-2 sm:bottom-3 sm:px-3">
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-2xl border border-white/12 bg-black/60 p-1 shadow-lift backdrop-blur-md sm:rounded-full">
          {VIEW_BUTTONS.map((button) => (
            <button
              key={button.id}
              type="button"
              onClick={() => showView(button.id)}
              aria-pressed={active === button.id && !spin && !detail}
              className={`rounded-full px-2.5 py-1.5 text-[11px] font-medium transition ${
                active === button.id && !spin && !detail
                  ? "bg-volt text-ink"
                  : "text-white/55 hover:bg-white/10 hover:text-white"
              }`}
            >
              {button.label}
            </button>
          ))}
          <span className="mx-0.5 h-5 w-px bg-white/15" />
          <button
            type="button"
            onClick={() => setSpin((on) => !on)}
            aria-pressed={spin}
            title="Spin the garment 360 degrees"
            className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition ${
              spin ? "bg-volt text-ink" : "text-white/55 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Rotate3d
              size={12}
              className={spin ? "animate-spin" : undefined}
              style={spin ? { animationDuration: "2.4s" } : undefined}
            />
            360°
          </button>
          <button
            type="button"
            onClick={() => setInspectOpen((open) => !open)}
            aria-expanded={inspectOpen}
            aria-controls="studio-inspect-menu"
            title="Inspect garment details"
            className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition ${
              inspectOpen || detail ? "bg-white/15 text-white" : "text-white/55 hover:bg-white/10 hover:text-white"
            }`}
          >
            <ScanSearch size={12} />
            Inspect
          </button>
          <span className="mx-0.5 h-5 w-px bg-white/15" />
          <button
            type="button"
            onClick={() => apiRef.current?.zoom(-0.25)}
            title="Zoom in"
            aria-label="Zoom in"
            className="rounded-full p-1.5 text-white/55 transition hover:bg-white/10 hover:text-white"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            onClick={() => apiRef.current?.zoom(0.25)}
            title="Zoom out"
            aria-label="Zoom out"
            className="rounded-full p-1.5 text-white/55 transition hover:bg-white/10 hover:text-white"
          >
            <ZoomOut size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              setSpin(false);
              setDetail(null);
              apiRef.current?.fit();
            }}
            title="Reframe the garment"
            aria-label="Reframe the garment"
            className="rounded-full p-1.5 text-white/55 transition hover:bg-white/10 hover:text-white"
          >
            <Crosshair size={14} />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="rounded-full p-1.5 text-white/55 transition hover:bg-white/10 hover:text-white"
          >
            {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}
