import type { Prediction } from "./api";

export type RecognitionRules = {
  duplicate_policy: "gesture_transition";
  min_confidence: number;
  request_interval_ms: number;
  release_gap_ms: number;
  rules_version: string;
};

export const DEFAULT_RECOGNITION_RULES: RecognitionRules = {
  duplicate_policy: "gesture_transition",
  min_confidence: 0.5,
  request_interval_ms: 800,
  release_gap_ms: 1000,
  rules_version: "default",
};

export class PredictionEventGate {
  private lastAcceptedText: string | null = null;
  private lastHandSeenAt: number | null = null;

  constructor(private rules: RecognitionRules = DEFAULT_RECOGNITION_RULES) {}

  updateRules(rules: RecognitionRules): void {
    this.rules = rules;
  }

  observeHandPresence(hasHands: boolean, now: number): void {
    if (hasHands) {
      this.lastHandSeenAt = now;
      return;
    }

    if (
      this.lastHandSeenAt !== null &&
      now - this.lastHandSeenAt >= this.rules.release_gap_ms
    ) {
      this.reset();
    }
  }

  accept(prediction: Prediction, now: number): boolean {
    if (
      prediction.confidence < Math.max(0.5, this.rules.min_confidence) ||
      prediction.text === "waiting"
    ) {
      return false;
    }

    if (this.lastHandSeenAt === null) this.lastHandSeenAt = now;

    if (prediction.text === this.lastAcceptedText) return false;

    this.lastAcceptedText = prediction.text;
    return true;
  }

  reset(): void {
    this.lastAcceptedText = null;
    this.lastHandSeenAt = null;
  }
}

/** @deprecated Use PredictionEventGate for all prediction sources. */
export class GestureTransitionTracker extends PredictionEventGate {}
