"use client";

// "The moment before the game" — the brand introduction, rendered in real time.
//
// Shot 1: a walk down the players' tunnel towards the floodlit pitch.
// Cut to black.
// Shot 2: macro on the knit of a real jersey (the licensed studio GLB, dressed by the same
//         garment engine as the design studio), pulling back and orbiting front → shoulder
//         → back while a key light sweeps across the cloth. Distant floodlights sit out of
//         focus behind it.
// The DOM overlay (CinematicIntro) handles the title card, fades, skip and progress.

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, useGLTF } from "@react-three/drei";
import { RoomEnvironment } from "three-stdlib";
import * as THREE from "three";
import { GlbGarment } from "@/components/studio/GlbGarment";
import { defaultConfig, type DesignConfig } from "@/lib/studio/config";
import { INTRO_TIMELINE as T } from "@/lib/intro";

const MODEL_URL = "/models/football-jersey.glb";
useGLTF.preload(MODEL_URL);

const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** The house kit: navy body, volt trims, name and number on the back. */
function brandKit(): DesignConfig {
  const base = defaultConfig("football-jersey");
  return {
    ...base,
    colours: {
      primary: "#101B2D",
      secondary: "#C8F000",
      sleeve: "#101B2D",
      collar: "#C8F000",
      sidePanel: "#C8F000",
      shoulder: "#101B2D",
      frontPanel: "#101B2D",
      backPanel: "#101B2D",
    },
    pattern: "solid",
    fabric: "premium",
    texts: [
      { id: "intro-name", kind: "player", value: "INDIA", font: "block", sizePx: 88, colour: "#C8F000", align: "center", placement: "upper-back", offsetX: 0.5, offsetY: 0.24, rotation: 0 },
      { id: "intro-number", kind: "number", value: "10", font: "block", sizePx: 190, colour: "#C8F000", align: "center", placement: "upper-back", offsetX: 0.5, offsetY: 0.86, rotation: 0 },
    ],
  };
}

// ---------------------------------------------------------------------------
// Shot 1 — tunnel
// ---------------------------------------------------------------------------

const ARCH_SPACING = 1.7;
const ARCH_COUNT = 16;

/** Cast-concrete mottling so walls read as a built space, not flat CG boxes. */
function useConcreteTexture() {
  return useMemo(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, size, size);
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) {
      const r = 2 + rand() * 18;
      const shade = Math.floor(96 + rand() * 70);
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.16)`;
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // formwork seams
    ctx.fillStyle = "rgba(40,40,40,0.35)";
    for (let y = 0; y < size; y += 64) ctx.fillRect(0, y, size, 1.5);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
}

function Tunnel({ glow }: { glow: THREE.Texture }) {
  const mottling = useConcreteTexture();
  const concrete = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#2a2f36", map: mottling, roughness: 0.9, metalness: 0.04 }),
    [mottling]
  );
  const strip = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffd9a8", emissiveIntensity: 2.2 }),
    []
  );
  useEffect(
    () => () => {
      concrete.dispose();
      strip.dispose();
      mottling.dispose();
    },
    [concrete, strip, mottling]
  );

  return (
    <group>
      {/* floor with a faint wet sheen picks up the strip lights */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -ARCH_COUNT * ARCH_SPACING * 0.5]} receiveShadow>
        <planeGeometry args={[4.4, ARCH_COUNT * ARCH_SPACING + 8]} />
        <meshStandardMaterial color="#0d1014" roughness={0.38} metalness={0.2} />
      </mesh>
      {[-2.2, 2.2].map((x) => (
        <mesh key={x} position={[x, 1.6, -ARCH_COUNT * ARCH_SPACING * 0.5]} rotation-y={x < 0 ? Math.PI / 2 : -Math.PI / 2}>
          <planeGeometry args={[ARCH_COUNT * ARCH_SPACING + 8, 3.2]} />
          <meshStandardMaterial color="#20242a" map={mottling} roughness={0.95} />
        </mesh>
      ))}
      {Array.from({ length: ARCH_COUNT }, (_, i) => {
        const z = -i * ARCH_SPACING;
        return (
          <group key={i} position={[0, 0, z]}>
            <mesh material={concrete} position={[-2.05, 1.6, 0]}>
              <boxGeometry args={[0.32, 3.2, 0.34]} />
            </mesh>
            <mesh material={concrete} position={[2.05, 1.6, 0]}>
              <boxGeometry args={[0.32, 3.2, 0.34]} />
            </mesh>
            <mesh material={concrete} position={[0, 3.12, 0]}>
              <boxGeometry args={[4.42, 0.28, 0.34]} />
            </mesh>
            <mesh material={strip} position={[0, 2.95, 0]}>
              <boxGeometry args={[3.2, 0.03, 0.1]} />
            </mesh>
            {/* every other strip throws a real pool of light on floor and walls */}
            {i % 2 === 0 && <pointLight position={[0, 2.7, 0]} intensity={2.6} distance={4.2} decay={2} color="#ffd9a8" />}
          </group>
        );
      })}
      {/* The pitch beyond: a wall of floodlight the eye adjusts to. */}
      <mesh position={[0, 1.6, -ARCH_COUNT * ARCH_SPACING - 2]}>
        <planeGeometry args={[4.6, 3.4]} />
        <meshBasicMaterial color="#e9f0ff" fog={false} toneMapped={false} />
      </mesh>
      {/* floodlight spill blooming round the mouth of the tunnel */}
      <sprite position={[0, 1.9, -ARCH_COUNT * ARCH_SPACING - 1.6]} scale={[11, 8, 1]}>
        <spriteMaterial map={glow} color="#dfe8ff" transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </sprite>
      {/* cool light from the pitch washes back along the floor (aimed at the default target, the tunnel entrance) */}
      <spotLight
        position={[0, 2.4, -ARCH_COUNT * ARCH_SPACING - 1]}
        angle={0.55}
        penumbra={0.9}
        intensity={40}
        distance={16}
        decay={1.6}
        color="#cfdcff"
      />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Shot 2 — jersey reveal
// ---------------------------------------------------------------------------

/** Soft radial sprite for out-of-focus floodlights (bokeh), not a particle effect. */
function useBokehTexture() {
  return useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(235,242,255,0.55)");
    g.addColorStop(1, "rgba(235,242,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
}

// Distant stadium floodlights, low enough to sit in frame behind the garment.
const FLOODLIGHTS: Array<[number, number, number, number]> = [
  [-3.4, 1.5, -8, 1.3],
  [-2.2, 1.8, -9.5, 0.9],
  [2.9, 1.6, -8.5, 1.2],
  [4.2, 1.3, -10, 0.8],
];

function JerseySet({ onReady, bokeh }: { onReady: () => void; bokeh: THREE.Texture }) {
  const config = useMemo(brandKit, []);
  return (
    <group>
      <GlbGarment url={MODEL_URL} config={config} onReady={onReady} />
      <ContactShadows position={[0, -0.375, 0]} opacity={0.7} scale={2.4} blur={2.4} far={1.4} resolution={512} />
      {FLOODLIGHTS.map(([x, y, z, s], i) => (
        <sprite key={i} position={[x, y, z]} scale={[s, s, s]}>
          <spriteMaterial map={bokeh} transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Director: one clock drives the camera, lights, and which set is on stage.
// ---------------------------------------------------------------------------

function Director({
  assetsReady,
  onTick,
  onReady,
}: {
  assetsReady: boolean;
  onTick: (t: number) => void;
  onReady: () => void;
}) {
  const { camera, gl, scene } = useThree();
  const clock = useRef(0);
  const tunnelRef = useRef<THREE.Group>(null);
  const jerseyRef = useRef<THREE.Group>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const tunnelLightRef = useRef<THREE.PointLight>(null);
  const tunnelBg = useMemo(() => new THREE.Color("#050608"), []);
  const studioBg = useMemo(() => new THREE.Color("#07090c"), []);
  const fog = useMemo(() => new THREE.Fog("#050608", 2, 21), []);
  const glow = useBokehTexture();
  useEffect(() => () => glow.dispose(), [glow]);

  // Studio reflections for the cloth, same probe as the design studio.
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    return () => {
      scene.environment = null;
      target.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useFrame((_, delta) => {
    // Real elapsed time, so slow devices see the same film, not slow motion. Only a
    // genuine hiccup (tab switch, GC pause) is clamped.
    const step = Math.min(delta, 0.25);
    const next = clock.current + step;
    // Hold inside the tunnel until the garment can be shown; skip is always available.
    clock.current = !assetsReady && next > T.holdForAssets ? T.holdForAssets : next;
    const t = clock.current;
    onTick(t);

    const inTunnel = t < T.jerseyStart;
    if (tunnelRef.current) tunnelRef.current.visible = inTunnel;
    if (jerseyRef.current) jerseyRef.current.visible = !inTunnel;
    scene.background = inTunnel ? tunnelBg : studioBg;
    scene.fog = inTunnel ? fog : null;

    const cam = camera as THREE.PerspectiveCamera;
    if (inTunnel) {
      // Walking pace that builds; a slight step bob, never a shaky-cam gimmick.
      const k = easeInOutSine(clamp01(t / T.tunnelEnd));
      const z = 1.2 - k * 19;
      const bob = Math.sin(t * 2 * Math.PI * 1.7) * 0.018 * k;
      cam.position.set(Math.sin(t * 0.6) * 0.05, 1.58 + bob, z);
      cam.lookAt(0, 1.62, z - 6);
      if (cam.fov !== 50) {
        cam.fov = 50;
        cam.updateProjectionMatrix();
      }
      // The eye adjusts as the floodlit pitch fills the frame.
      gl.toneMappingExposure = 0.9 + k * 1.1;
      if (tunnelLightRef.current) tunnelLightRef.current.position.set(0, 2.6, z - 2.5);
    } else {
      const u = clamp01((t - T.jerseyStart) / (T.end - T.jerseyStart));
      // Macro on the chest knit, then pull back and travel around to the back.
      const pull = easeOutCubic(clamp01(u / 0.45));
      // Portrait screens need more distance for the sleeves to fit across the frame.
      const portraitFit = Math.max(1, 0.82 / Math.max(0.3, cam.aspect));
      const radius = (0.3 + pull * 1.25) * (1 + (portraitFit - 1) * pull);
      const angle = -0.32 + easeInOutSine(u) * (Math.PI + 0.62);
      const height = 0.11 + Math.sin(u * Math.PI) * 0.12 - u * 0.04;
      cam.position.set(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
      cam.lookAt(0, 0.09 - pull * 0.09, 0);
      if (cam.fov !== 32) {
        cam.fov = 32;
        cam.updateProjectionMatrix();
      }
      // Under the title the garment settles into silhouette so the type owns the frame.
      const dim = clamp01((t - T.titleIn) / 1.2);
      gl.toneMappingExposure = 1.02 - dim * 0.62;
      if (keyRef.current) {
        // Key light sweeps across the garment so the weave catches and releases the light.
        const sweep = -2.6 + u * 5.2;
        keyRef.current.position.set(sweep, 2.4, 2.2 - u * 3.8);
      }
    }
  });

  return (
    <>
      <group ref={tunnelRef}>
        <Tunnel glow={glow} />
        <pointLight ref={tunnelLightRef} intensity={6} distance={7} decay={2} color="#ffd9a8" />
        <ambientLight intensity={0.08} />
      </group>
      <group ref={jerseyRef} visible={false}>
        <ambientLight intensity={0.25} />
        <hemisphereLight args={["#ffffff", "#141a24", 0.35]} />
        <directionalLight ref={keyRef} intensity={2.4} color="#fff4e6" castShadow />
        <directionalLight position={[-2.2, 1.4, -2.4]} intensity={1.1} color="#dfe9ff" />
        <directionalLight position={[2.2, 0.8, -2]} intensity={0.5} color="#e6ffae" />
        <Suspense fallback={null}>
          <JerseySet onReady={onReady} bokeh={glow} />
        </Suspense>
      </group>
    </>
  );
}

export default function IntroScene({ onTick }: { onTick: (t: number) => void }) {
  const [assetsReady, setAssetsReady] = useState(false);
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 1.58, 1.2], fov: 50, near: 0.02, far: 60 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden
    >
      <Director assetsReady={assetsReady} onTick={onTick} onReady={() => setAssetsReady(true)} />
    </Canvas>
  );
}
