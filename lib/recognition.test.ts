import { describe, expect, it } from "vitest";

import { PredictionEventGate, type RecognitionRules } from "./recognition";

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
});
