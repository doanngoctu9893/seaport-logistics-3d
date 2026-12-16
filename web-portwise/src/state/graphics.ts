import { useSyncExternalStore } from "react";

export type GraphicsTier = "low" | "balanced" | "high";
export type GraphicsMode = "auto" | GraphicsTier;
export type NightLightTier = "core" | "balanced" | "full";

export interface GraphicsProfile {
  tier: GraphicsTier;
  label: string;
  shortLabel: string;
  blurb: string;
  /** Maximum device pixel ratio for the WebGL canvas. */
  dprMax: number;
  /** Whether directional sunlight casts shadows. */
  shadows: boolean;
  /** Directional shadow map resolution (square). */
  shadowMapSize: 512 | 1024 | 2048;
  /** Skip shadow passes at night when sun intensity is near zero. */
  skipNightShadows: boolean;
  /** Render volumetric floodlight cones at night. */
  nightCones: boolean;
  /** Render additive ground/water light pools at night. */
  nightPools: boolean;
  /** Controls which night glow sprites render (core only vs balanced vs full). */
  nightTier: NightLightTier;
  /** Active rain line-segment count when raining. */
  rainCount: number;
  /** Render per-pixel raindrop rings in the water shader. */
  waterRainRings: boolean;
  /** Warm frames rendered before lifting the boot screen. */
  warmFrames: number;
  /** Fraction (0..1) of expressway vehicles drawn. */
  highwayDensity: number;
  /** Show painted ground block labels outside the Yard view. */
  showYardGroundLabels: boolean;
}

export interface HardwareHints {
  renderer: string;
  isCoarsePointer: boolean;
  viewportWidth: number;
  hardwareConcurrency: number;
  deviceMemory?: number;
}

export const GRAPHICS_MODES: readonly GraphicsMode[] = ["auto", "low", "balanced", "high"];

export const GRAPHICS_PROFILES: Record<GraphicsTier, GraphicsProfile> = {
  low: {
    tier: "low",
    label: "Low",
    shortLabel: "Low",
    blurb: "No shadows · 1× res · Lightest on GPU",
    dprMax: 1.0,
    shadows: false,
    shadowMapSize: 512,
    skipNightShadows: true,
    nightCones: false,
    nightPools: false,
    nightTier: "core",
    rainCount: 1200,
    waterRainRings: false,
    warmFrames: 3,
    highwayDensity: 0.55,
    showYardGroundLabels: false,
  },
  balanced: {
    tier: "balanced",
    label: "Balanced",
    shortLabel: "Med",
    blurb: "Core shadows · 1.25× res · Trimmed FX",
    dprMax: 1.25,
    shadows: true,
    shadowMapSize: 1024,
    skipNightShadows: true,
    nightCones: false,
    nightPools: true,
    nightTier: "balanced",
    rainCount: 3000,
    waterRainRings: true,
    warmFrames: 6,
    highwayDensity: 0.8,
    showYardGroundLabels: true,
  },
  high: {
    tier: "high",
    label: "High",
    shortLabel: "High",
    blurb: "Crisp 2K shadows · 1.5× res · Full FX",
    dprMax: 1.5,
    shadows: true,
    shadowMapSize: 2048,
    skipNightShadows: false,
    nightCones: true,
    nightPools: true,
    nightTier: "full",
    rainCount: 6000,
    waterRainRings: true,
    warmFrames: 8,
    highwayDensity: 1.0,
    showYardGroundLabels: true,
  },
};

const STORAGE_KEY = "portwise:graphics-mode";
const SOFTWARE_GL_RE = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Microsoft Basic/i;
const DISCRETE_GPU_RE = /RTX|GTX|Radeon RX|Radeon Pro|Apple M[1-9]\s*(Pro|Max|Ultra)|Arc A|Quadro|RTX A/i;

export function isSoftwareRenderer(renderer: string): boolean {
  return SOFTWARE_GL_RE.test(renderer);
}

/** Pure heuristic mapping device/WebGL hints to a recommended quality tier. */
export function detectRecommendedTier(hints: HardwareHints): GraphicsTier {
  if (!hints.renderer || isSoftwareRenderer(hints.renderer)) return "low";
  if (hints.isCoarsePointer || hints.viewportWidth < 768) return "low";
  if (hints.hardwareConcurrency > 0 && hints.hardwareConcurrency <= 4) return "low";
  if (hints.deviceMemory !== undefined && hints.deviceMemory <= 4) return "low";
  if (DISCRETE_GPU_RE.test(hints.renderer) && (hints.hardwareConcurrency === 0 || hints.hardwareConcurrency >= 8)) {
    return "high";
  }
  return "balanced";
}

export function parseGraphicsMode(raw: string | null | undefined): GraphicsMode {
  if (raw === "auto" || raw === "low" || raw === "balanced" || raw === "high") return raw;
  return "auto";
}

export function resolveTier(mode: GraphicsMode, detected: GraphicsTier): GraphicsTier {
  return mode === "auto" ? detected : mode;
}

function probeWebGlRenderer(): string {
  if (typeof document === "undefined") return "";
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return "";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const renderer = String(gl.getParameter(param) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return renderer;
  } catch {
    return "";
  }
}

function readHardwareHints(): HardwareHints {
  if (typeof window === "undefined") {
    return { renderer: "", isCoarsePointer: false, viewportWidth: 1440, hardwareConcurrency: 8 };
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    renderer: probeWebGlRenderer(),
    isCoarsePointer: window.matchMedia?.("(pointer: coarse)").matches ?? false,
    viewportWidth: window.innerWidth || 1440,
    hardwareConcurrency: nav.hardwareConcurrency ?? 0,
    deviceMemory: nav.deviceMemory,
  };
}

function readSavedMode(): GraphicsMode {
  if (typeof window === "undefined") return "auto";
  try {
    return parseGraphicsMode(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return "auto";
  }
}

function writeSavedMode(mode: GraphicsMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Private browsing or storage quota exceeded; keep in-memory selection.
  }
}

export interface GraphicsSnapshot {
  mode: GraphicsMode;
  detected: GraphicsTier;
  tier: GraphicsTier;
  profile: GraphicsProfile;
  isSoftwareGl: boolean;
}

let initialized = false;
let hintsCache: HardwareHints = { renderer: "", isCoarsePointer: false, viewportWidth: 1440, hardwareConcurrency: 8 };
let snapshot: GraphicsSnapshot = {
  mode: "auto",
  detected: "balanced",
  tier: "balanced",
  profile: GRAPHICS_PROFILES.balanced,
  isSoftwareGl: false,
};
const listeners = new Set<() => void>();

function ensureInit(): void {
  if (initialized) return;
  initialized = true;
  hintsCache = readHardwareHints();
  const detected = detectRecommendedTier(hintsCache);
  const mode = readSavedMode();
  const tier = resolveTier(mode, detected);
  snapshot = {
    mode,
    detected,
    tier,
    profile: GRAPHICS_PROFILES[tier],
    isSoftwareGl: !hintsCache.renderer || isSoftwareRenderer(hintsCache.renderer),
  };
}

function updateMode(next: GraphicsMode): void {
  ensureInit();
  if (next === snapshot.mode) return;
  writeSavedMode(next);
  const tier = resolveTier(next, snapshot.detected);
  snapshot = {
    ...snapshot,
    mode: next,
    tier,
    profile: GRAPHICS_PROFILES[tier],
  };
  listeners.forEach((l) => l());
}

/** Global 3D graphics quality store (auto-detected per device, manually overridable and persisted). */
export const graphics = {
  get: (): GraphicsSnapshot => {
    ensureInit();
    return snapshot;
  },
  profile: (): GraphicsProfile => {
    ensureInit();
    return snapshot.profile;
  },
  isSoftwareGl: (): boolean => {
    ensureInit();
    return snapshot.isSoftwareGl;
  },
  set: (mode: GraphicsMode): void => updateMode(mode),
  cycle: (): void => {
    ensureInit();
    const idx = GRAPHICS_MODES.indexOf(snapshot.mode);
    updateMode(GRAPHICS_MODES[(idx + 1) % GRAPHICS_MODES.length]);
  },
  subscribe: (fn: () => void): (() => void) => {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};

export const useGraphics = (): GraphicsSnapshot =>
  useSyncExternalStore(graphics.subscribe, graphics.get, () => snapshot);

export const useGraphicsProfile = (): GraphicsProfile => useGraphics().profile;
