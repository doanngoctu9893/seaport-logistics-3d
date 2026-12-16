import { Suspense, useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { AdaptiveDpr } from "@react-three/drei";
import { toast } from "sonner";
import { VESSELS, QUAY_CRANES } from "@/data/port";
import { COLORS } from "@/data/layout";
import { Water } from "./Water";
import { Terrain } from "./Terrain";
import { BerthedVessel, ChannelTraffic, PortCallVessel } from "./Vessel";
import { portCall } from "@/sim/ais/portCalls";
import { AisOverlay } from "./AisOverlay";
import { QuayCrane } from "./QuayCrane";
import { YardBlocks, YardContainers, YardCrane } from "./Yard";
import { Trucks } from "./Trucks";
import { District } from "./district/District";
import { CameraRig } from "./CameraRig";
import { boot } from "@/state/boot";
import { graphics, useGraphicsProfile } from "@/state/graphics";
import { SceneReady } from "./SceneReady";
import { Lightning, Rain, SkyRig } from "./Atmosphere";
import { t } from "@/state/i18n";

const YARD_CRANES: Array<[string, number]> = [
  ["B5", 0],
  ["A1", 1.7],
  ["C2", 3.1],
  ["A6", 0.9],
  ["B8", 2.4],
  ["C9", 4.2],
  ["D4", 1.2],
  ["A10", 3.6],
  ["D8", 5.1],
];

/** Syncs renderer shadow map & pixel ratio live whenever the user switches graphics quality. */
function RendererSync() {
  const profile = useGraphicsProfile();
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);

  useEffect(() => {
    const cap = graphics.isSoftwareGl() ? 1 : profile.dprMax;
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    setDpr(dpr);
    gl.shadowMap.enabled = profile.shadows;
    gl.shadowMap.needsUpdate = true;
  }, [gl, setDpr, profile.dprMax, profile.shadows]);

  useEffect(() => {
    const canvas = gl.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      toast(t("common.webglLost"), { description: t("common.webglRecovering") });
    };
    const onRestored = () => {
      gl.shadowMap.needsUpdate = true;
      toast(t("common.webglRestored"));
    };
    canvas.addEventListener("webglcontextlost", onLost, false);
    canvas.addEventListener("webglcontextrestored", onRestored, false);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    };
  }, [gl]);

  return null;
}

function World() {
  return (
    <>
      <Terrain />
      <District />
      <Water />
      <ChannelTraffic />
      <AisOverlay />
      {VESSELS.filter((v) => v.inScene && !portCall(v.id)).map((v) => (
        <BerthedVessel key={v.id} vessel={v} />
      ))}
      {VESSELS.filter((v) => v.inScene && portCall(v.id)).map((v) => (
        <PortCallVessel key={v.id} vessel={v} />
      ))}
      {QUAY_CRANES.map((c, i) => (
        <QuayCrane key={c.id} crane={c} index={i} />
      ))}
      <YardContainers />
      <YardBlocks />
      {YARD_CRANES.map(([id, phase]) => (
        <YardCrane key={id} blockId={id} phase={phase} />
      ))}
      <Trucks />
      <Rain />
      <Lightning />
    </>
  );
}

/** Full-bleed live 3D terminal. Rendered once and kept alive across routes. */
export default function PortScene() {
  const profile = useGraphicsProfile();
  const [initialGl] = useState(() => ({
    antialias: !graphics.isSoftwareGl(),
    powerPreference: "high-performance" as const,
  }));
  const dpr: [number, number] = graphics.isSoftwareGl() ? [1, 1] : [1, profile.dprMax];

  return (
    <Canvas
      shadows="percentage"
      dpr={dpr}
      camera={{ fov: 30, near: 1, far: 2400, position: [220, 280, 380] }}
      gl={initialGl}
      onCreated={({ gl }) => {
        gl.shadowMap.enabled = graphics.profile().shadows;
        boot.mark("engine");
      }}
      onPointerMissed={() => {
        document.body.style.cursor = "";
      }}
    >
      <color attach="background" args={[COLORS.canvas]} />
      <fog attach="fog" args={[COLORS.canvas, 520, 1250]} />
      <RendererSync />
      <SkyRig />
      <Suspense fallback={null}>
        <World />
        <SceneReady />
      </Suspense>
      <CameraRig />
      <AdaptiveDpr pixelated={false} />
    </Canvas>
  );
}
