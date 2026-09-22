import type { Prediction } from "./api";

export type RecognitionRules = {
  duplicate_policy: "gesture_transition";
  min_confidence: number;
  request_interval_ms: number;
  release_gap_ms: number;
  rules_version: string;
};

export class GestureTransitionTracker {
  private lastEmittedText: string | null = null;
  private lastHandSeenAt: number | null = null;

  constructor(private readonly rules: RecognitionRules) {}

  observeHandPresence(hasHands: boolean, now: number): void {
    if (hasHands) {
      this.lastHandSeenAt = now;
      return;
    }

    if (
      this.lastHandSeenAt !== null &&
      now - this.lastHandSeenAt >= this.rules.release_gap_ms
    ) {
      this.lastEmittedText = null;
      this.lastHandSeenAt = null;
    }
  }

  accept(prediction: Prediction, now: number): boolean {
    if (prediction.confidence < this.rules.min_confidence || prediction.text === "waiting") {
      return false;
    }

    if (this.lastHandSeenAt === null) this.lastHandSeenAt = now;

    if (prediction.text === this.lastEmittedText) return false;

    this.lastEmittedText = prediction.text;
    return true;
  }

  reset(): void {
    this.lastEmittedText = null;
    this.lastHandSeenAt = null;
  }
}
