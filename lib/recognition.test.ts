import { describe, expect, it } from "vitest";

import {
  computeFrameMotionEnergy,
  isNonSigningPrediction,
  PredictionEventGate,
  TemporalPredictionSmoother,
  type RecognitionRules,
} from "./recognition";

const rules: RecognitionRules = {
  duplicate_policy: "gesture_transition",
  min_confidence: 0.5,
  request_interval_ms: 800,
  release_gap_ms: 1000,
  rules_version: "v1",
};

const prediction = (text: string, confidence = 0.8) => ({
  text,
  confidence,
  model: "demo",
});

describe("PredictionEventGate", () => {
  it("emits once while the same gesture remains visible", () => {
    const tracker = new PredictionEventGate(rules);

    expect(tracker.accept(prediction("hello"), 0)).toBe(true);
    expect(tracker.accept(prediction("hello"), 800)).toBe(false);
    expect(tracker.accept(prediction("hello"), 1600)).toBe(false);
  });

  it("emits the same gesture again after the release gap", () => {
    const tracker = new PredictionEventGate(rules);

    expect(tracker.accept(prediction("hello"), 0)).toBe(true);
    tracker.observeHandPresence(false, 1500);
    expect(tracker.accept(prediction("hello"), 1600)).toBe(true);
  });

  it("emits different consecutive gestures immediately", () => {
    const tracker = new PredictionEventGate(rules);

    expect(tracker.accept(prediction("hello"), 0)).toBe(true);
    expect(tracker.accept(prediction("thanks"), 800)).toBe(true);
  });

  it("ignores low-confidence and waiting predictions", () => {
    const tracker = new PredictionEventGate(rules);

    expect(tracker.accept(prediction("hello", 0.49), 0)).toBe(false);
    expect(tracker.accept(prediction("waiting"), 800)).toBe(false);
    expect(tracker.accept(prediction("hello"), 1600)).toBe(true);
  });

  it("suppresses a camera-to-upload duplicate", () => {
    const gate = new PredictionEventGate(rules);

    expect(gate.accept(prediction("hello"), 0)).toBe(true);
    expect(gate.accept(prediction("hello"), 100)).toBe(false);
  });

  it("suppresses consecutive upload duplicates", () => {
    const gate = new PredictionEventGate(rules);

    expect(gate.accept(prediction("hello"), 0)).toBe(true);
    expect(gate.accept(prediction("hello"), 1_000)).toBe(false);
    expect(gate.accept(prediction("hello"), 2_000)).toBe(false);
  });

  it("accepts a different word immediately after an upload", () => {
    const gate = new PredictionEventGate(rules);

    expect(gate.accept(prediction("hello"), 0)).toBe(true);
    expect(gate.accept(prediction("thanks"), 1_000)).toBe(true);
  });

  it("allows the same word after hands have been absent for the release gap", () => {
    const gate = new PredictionEventGate(rules);

    expect(gate.accept(prediction("hello"), 0)).toBe(true);
    gate.observeHandPresence(true, 500);
    gate.observeHandPresence(false, 1_000);
    expect(gate.accept(prediction("hello"), 1_499)).toBe(false);
    gate.observeHandPresence(false, 1_500);
    expect(gate.accept(prediction("hello"), 1_501)).toBe(true);
  });

  it("resets duplicate state explicitly", () => {
    const gate = new PredictionEventGate(rules);

    expect(gate.accept(prediction("hello"), 0)).toBe(true);
    gate.reset();
    expect(gate.accept(prediction("hello"), 1)).toBe(true);
  });

  it("requires consecutive frames when smoothing_window > 1 to suppress single-frame jitter", () => {
    const smoothedGate = new PredictionEventGate({
      ...rules,
      smoothing_window: 2,
    });

    // First frame of "hello" is buffered, second frame confirms and emits
    expect(smoothedGate.accept(prediction("hello"), 0)).toBe(false);
    expect(smoothedGate.accept(prediction("hello"), 400)).toBe(true);

    // Single-frame spike of "pen" followed by "hello" does not emit "pen"
    expect(smoothedGate.accept(prediction("pen"), 800)).toBe(false);
    expect(smoothedGate.accept(prediction("hello"), 1200)).toBe(false);

    // Two consecutive frames of "thanks" emits "thanks"
    expect(smoothedGate.accept(prediction("thanks"), 1600)).toBe(false);
    expect(smoothedGate.accept(prediction("thanks"), 2000)).toBe(true);
  });

  it("unlocks repeated signs on stroke-to-hold velocity transitions without a 1000ms hand release", () => {
    const gate = new PredictionEventGate(rules);

    expect(gate.accept(prediction("hello"), 0)).toBe(true);
    // Holding still keeps suppressing duplicates
    gate.observeMotionEnergy(0.004, 150);
    expect(gate.accept(prediction("hello"), 200)).toBe(false);

    // Active signing stroke followed by hold transition within 350ms
    gate.observeMotionEnergy(0.055, 250);
    expect(gate.getMotionState().inStroke).toBe(true);
    gate.observeMotionEnergy(0.006, 350);
    expect(gate.getMotionState().strokeHoldReady).toBe(true);

    // Repeated sign is accepted immediately without waiting 1000ms
    expect(gate.accept(prediction("hello"), 360)).toBe(true);
    expect(gate.accept(prediction("hello"), 450)).toBe(false);
  });

  it("suppresses non_signing, background, and idle-category predictions", () => {
    const gate = new PredictionEventGate(rules);
    expect(isNonSigningPrediction({ text: "Not signing", category: "idle", confidence: 0.95, model: "v2" })).toBe(true);
    expect(gate.accept({ text: "non_signing", category: "idle", confidence: 0.95, model: "v2" }, 100)).toBe(false);
    expect(gate.accept({ text: "Not signing", category: "idle", confidence: 0.92, model: "v2" }, 200)).toBe(false);
    expect(gate.accept({ text: "background", category: "idle", confidence: 0.91, model: "v2" }, 300)).toBe(false);
    expect(gate.accept(prediction("hello", 0.85), 400)).toBe(true);
  });

  it("computes frame-to-frame wrist/fingertip motion energy from 42-landmark frames", () => {
    const frameA = Array.from({ length: 42 }, (_, idx) => (idx >= 21 ? [0.5, 0.5, 0] : [0, 0, 0]));
    const frameB = Array.from({ length: 42 }, (_, idx) => (idx >= 21 ? [0.56, 0.58, 0] : [0, 0, 0]));

    expect(computeFrameMotionEnergy(frameA, frameA)).toBe(0);
    // Displacement on each active keypoint is hypot(0.06, 0.08, 0) = 0.1
    expect(computeFrameMotionEnergy(frameA, frameB)).toBeCloseTo(0.1, 5);
  });
});

describe("TemporalPredictionSmoother", () => {
  it("stabilizes majority label across a sliding window and suppresses single-frame jitter", () => {
    const smoother = new TemporalPredictionSmoother({
      windowSize: 3,
      minMajorityCount: 2,
      emaAlpha: 0.6,
      minCalibratedConfidence: 0.55,
    });

    // Frame 1: "hello" (1/1 in window, count < 2 -> not yet stable)
    const r1 = smoother.push(prediction("hello", 0.8), 100);
    expect(r1.isStable).toBe(false);
    expect(r1.dominantLabel).toBe("hello");

    // Frame 2: "hello" (2/2 in window, count >= 2 -> stable!)
    const r2 = smoother.push(prediction("hello", 0.9), 500);
    expect(r2.isStable).toBe(true);
    expect(r2.prediction.text).toBe("hello");
    expect(r2.smoothedConfidence).toBeCloseTo(0.86, 2);

    // Frame 3: single-frame transition spike "blue_pen" (window has 2 "hello", 1 "blue_pen")
    const r3 = smoother.push(prediction("blue_pen", 0.75), 900);
    expect(r3.dominantLabel).toBe("hello");
    expect(r3.jitterSuppressed).toBe(true);
    expect(r3.prediction.text).toBe("hello");
  });

  it("calibrates confidence using exponential moving average and resets cleanly", () => {
    const smoother = new TemporalPredictionSmoother({
      windowSize: 3,
      minMajorityCount: 1,
      emaAlpha: 0.5,
      minCalibratedConfidence: 0.5,
    });

    const first = smoother.push(prediction("pen", 0.8), 0);
    expect(first.smoothedConfidence).toBe(0.8);

    const second = smoother.push(prediction("pen", 0.6), 400);
    expect(second.smoothedConfidence).toBe(0.7);

    smoother.reset();
    const afterReset = smoother.push(prediction("pen", 0.9), 800);
    expect(afterReset.smoothedConfidence).toBe(0.9);
  });
});
