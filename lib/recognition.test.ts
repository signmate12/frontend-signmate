import { describe, expect, it } from "vitest";

import { GestureTransitionTracker, type RecognitionRules } from "./recognition";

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

describe("GestureTransitionTracker", () => {
  it("emits once while the same gesture remains visible", () => {
    const tracker = new GestureTransitionTracker(rules);

    expect(tracker.accept(prediction("hello"), 0)).toBe(true);
    expect(tracker.accept(prediction("hello"), 800)).toBe(false);
    expect(tracker.accept(prediction("hello"), 1600)).toBe(false);
  });

  it("emits the same gesture again after the release gap", () => {
    const tracker = new GestureTransitionTracker(rules);

    expect(tracker.accept(prediction("hello"), 0)).toBe(true);
    tracker.observeHandPresence(false, 1500);
    expect(tracker.accept(prediction("hello"), 1600)).toBe(true);
  });

  it("emits different consecutive gestures immediately", () => {
    const tracker = new GestureTransitionTracker(rules);

    expect(tracker.accept(prediction("hello"), 0)).toBe(true);
    expect(tracker.accept(prediction("thanks"), 800)).toBe(true);
  });

  it("ignores low-confidence and waiting predictions", () => {
    const tracker = new GestureTransitionTracker(rules);

    expect(tracker.accept(prediction("hello", 0.49), 0)).toBe(false);
    expect(tracker.accept(prediction("waiting"), 800)).toBe(false);
    expect(tracker.accept(prediction("hello"), 1600)).toBe(true);
  });
});
