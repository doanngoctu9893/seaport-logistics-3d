import test from "node:test";
import assert from "node:assert/strict";
import {
  GRAPHICS_PROFILES,
  detectRecommendedTier,
  isSoftwareRenderer,
  parseGraphicsMode,
  resolveTier,
} from "./graphics";

test("detects software WebGL renderers and maps them to low tier", () => {
  assert.equal(isSoftwareRenderer("Google SwiftShader"), true);
  assert.equal(isSoftwareRenderer("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))"), true);
  assert.equal(isSoftwareRenderer("llvmpipe (LLVM 15.0.7, 256 bits)"), true);
  assert.equal(isSoftwareRenderer("NVIDIA GeForce RTX 4070"), false);

  assert.equal(
    detectRecommendedTier({
      renderer: "ANGLE (Google, SwiftShader)",
      isCoarsePointer: false,
      viewportWidth: 1440,
      hardwareConcurrency: 16,
    }),
    "low",
  );
});

test("maps mobile, low-core, and low-memory devices to low tier", () => {
  assert.equal(
    detectRecommendedTier({
      renderer: "Apple GPU",
      isCoarsePointer: true,
      viewportWidth: 390,
      hardwareConcurrency: 6,
    }),
    "low",
  );
  assert.equal(
    detectRecommendedTier({
      renderer: "Intel(R) UHD Graphics 620",
      isCoarsePointer: false,
      viewportWidth: 1366,
      hardwareConcurrency: 4,
    }),
    "low",
  );
  assert.equal(
    detectRecommendedTier({
      renderer: "Intel(R) Iris(R) Xe Graphics",
      isCoarsePointer: false,
      viewportWidth: 1440,
      hardwareConcurrency: 8,
      deviceMemory: 4,
    }),
    "low",
  );
});

test("maps integrated desktop GPUs to balanced and discrete GPUs to high", () => {
  assert.equal(
    detectRecommendedTier({
      renderer: "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)",
      isCoarsePointer: false,
      viewportWidth: 1440,
      hardwareConcurrency: 8,
      deviceMemory: 16,
    }),
    "balanced",
  );
  assert.equal(
    detectRecommendedTier({
      renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11)",
      isCoarsePointer: false,
      viewportWidth: 1920,
      hardwareConcurrency: 16,
      deviceMemory: 32,
    }),
    "high",
  );
});

test("parses persisted graphics modes safely and resolves auto mode", () => {
  assert.equal(parseGraphicsMode("low"), "low");
  assert.equal(parseGraphicsMode("balanced"), "balanced");
  assert.equal(parseGraphicsMode("high"), "high");
  assert.equal(parseGraphicsMode("auto"), "auto");
  assert.equal(parseGraphicsMode("invalid"), "auto");
  assert.equal(parseGraphicsMode(null), "auto");

  assert.equal(resolveTier("auto", "low"), "low");
  assert.equal(resolveTier("auto", "balanced"), "balanced");
  assert.equal(resolveTier("high", "low"), "high");
});

test("quality profiles scale monotonically from low to high", () => {
  const { low, balanced, high } = GRAPHICS_PROFILES;
  assert.ok(low.dprMax < balanced.dprMax && balanced.dprMax < high.dprMax);
  assert.equal(low.shadows, false);
  assert.equal(balanced.shadows, true);
  assert.equal(high.shadows, true);
  assert.ok(balanced.shadowMapSize < high.shadowMapSize);
  assert.ok(low.rainCount < balanced.rainCount && balanced.rainCount < high.rainCount);
  assert.ok(low.warmFrames <= balanced.warmFrames && balanced.warmFrames <= high.warmFrames);
  assert.equal(low.nightCones, false);
  assert.equal(balanced.nightCones, false);
  assert.equal(high.nightCones, true);
});
