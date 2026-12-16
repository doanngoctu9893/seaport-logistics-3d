import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { boot } from "@/state/boot";
import { graphics } from "@/state/graphics";

/**
 * Mounted inside the scene's Suspense boundary, so it only runs once every model and
 * label font has resolved. It then precompiles all shaders (skipped on software WebGL
 * to avoid multi-second CPU stalls) and lets a tier-scaled number of frames render
 * before reporting the scene ready.
 */
export function SceneReady() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const framesLeft = useRef<number>(-1);

  useEffect(() => {
    boot.mark("scene");
    let isCancelled = false;
    const warmFrames = graphics.profile().warmFrames;
    const finish = () => {
      if (isCancelled) return;
      boot.mark("shaders");
      framesLeft.current = warmFrames;
    };
    if (graphics.isSoftwareGl()) {
      const raf = requestAnimationFrame(finish);
      return () => {
        isCancelled = true;
        cancelAnimationFrame(raf);
      };
    }
    // Let React/troika flush the freshly mounted meshes before compiling.
    const raf = requestAnimationFrame(() => {
      gl.compileAsync(scene, camera)
        .then(finish)
        .catch((err: unknown) => {
          console.warn("[boot] shader precompile failed", err instanceof Error ? err.message : err);
          finish();
        });
    });
    return () => {
      isCancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [gl, scene, camera]);

  useFrame(() => {
    if (framesLeft.current < 0) return;
    framesLeft.current -= 1;
    if (framesLeft.current === 0) boot.mark("frames");
  });

  return null;
}
