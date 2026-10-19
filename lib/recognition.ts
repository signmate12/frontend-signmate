import type { Prediction } from "./api";

export type RecognitionRules = {
  duplicate_policy: "gesture_transition";
  min_confidence: number;
  request_interval_ms: number;
  release_gap_ms: number;
  rules_version: string;
  smoothing_window?: number;
};

export const DEFAULT_RECOGNITION_RULES: RecognitionRules = {
  duplicate_policy: "gesture_transition",
  min_confidence: 0.5,
  request_interval_ms: 800,
  release_gap_ms: 1000,
  rules_version: "default",
  smoothing_window: 1,
};

export type SmoothingOptions = {
  windowSize?: number;
  minMajorityCount?: number;
  emaAlpha?: number;
  minCalibratedConfidence?: number;
  maxWindowAgeMs?: number;
};

export type SmoothedPredictionResult = {
  prediction: Prediction;
  rawText: string;
  rawConfidence: number;
  smoothedConfidence: number;
  dominantLabel: string;
  stabilityRatio: number;
  isStable: boolean;
  jitterSuppressed: boolean;
};

type WindowEntry = {
  prediction: Prediction;
  timestamp: number;
};

/**
 * Sliding-window temporal smoother and EMA confidence calibrator.
 * Suppresses single-frame transition spikes between signs while keeping
 * sustained sign predictions responsive.
 */
export class TemporalPredictionSmoother {
  private readonly windowSize: number;
  private readonly minMajorityCount: number;
  private readonly emaAlpha: number;
  private readonly minCalibratedConfidence: number;
  private readonly maxWindowAgeMs: number;
  private buffer: WindowEntry[] = [];
  private emaByLabel: Map<string, number> = new Map();
  private lastStablePrediction: Prediction | null = null;

  constructor(options: SmoothingOptions = {}) {
    this.windowSize = Math.max(1, options.windowSize ?? 3);
    this.minMajorityCount = Math.max(
      1,
      Math.min(this.windowSize, options.minMajorityCount ?? 2),
    );
    this.emaAlpha = Math.min(1, Math.max(0.1, options.emaAlpha ?? 0.6));
    this.minCalibratedConfidence = options.minCalibratedConfidence ?? 0.55;
    this.maxWindowAgeMs = options.maxWindowAgeMs ?? 2500;
  }

  push(prediction: Prediction, now = Date.now()): SmoothedPredictionResult {
    // Prune stale window entries if timestamps are spaced far apart
    this.buffer = this.buffer.filter(
      (entry) => now - entry.timestamp <= this.maxWindowAgeMs,
    );

    if (prediction.text === "waiting") {
      return {
        prediction,
        rawText: prediction.text,
        rawConfidence: prediction.confidence,
        smoothedConfidence: 0,
        dominantLabel: "waiting",
        stabilityRatio: 0,
        isStable: false,
        jitterSuppressed: false,
      };
    }

    // Update EMA confidence for this label
    const prevEma = this.emaByLabel.get(prediction.text);
    const nextEma =
      prevEma === undefined
        ? prediction.confidence
        : this.emaAlpha * prediction.confidence + (1 - this.emaAlpha) * prevEma;
    const calibratedConfidence = Number(nextEma.toFixed(4));
    this.emaByLabel.set(prediction.text, calibratedConfidence);

    this.buffer.push({ prediction, timestamp: now });
    if (this.buffer.length > this.windowSize) {
      this.buffer.shift();
    }

    // Tally frequencies and latest prediction per label in the active window
    const counts = new Map<string, { count: number; latest: Prediction }>();
    for (const item of this.buffer) {
      const existing = counts.get(item.prediction.text);
      if (existing) {
        existing.count += 1;
        existing.latest = item.prediction;
      } else {
        counts.set(item.prediction.text, { count: 1, latest: item.prediction });
      }
    }

    let dominantLabel = prediction.text;
    let dominantCount = 0;
    let dominantBasePrediction = prediction;

    for (const [label, info] of counts.entries()) {
      if (
        info.count > dominantCount ||
        (info.count === dominantCount && label === prediction.text)
      ) {
        dominantLabel = label;
        dominantCount = info.count;
        dominantBasePrediction = info.latest;
      }
    }

    const dominantSmoothedConf = Number(
      (this.emaByLabel.get(dominantLabel) ?? dominantBasePrediction.confidence).toFixed(4),
    );
    const stabilityRatio = Number(
      (dominantCount / Math.max(1, this.buffer.length)).toFixed(4),
    );
    const isStable =
      dominantCount >= this.minMajorityCount &&
      dominantSmoothedConf >= this.minCalibratedConfidence;

    const jitterSuppressed =
      dominantLabel !== prediction.text ||
      (!isStable && this.lastStablePrediction !== null);

    const outputBase = isStable
      ? dominantBasePrediction
      : this.lastStablePrediction ?? dominantBasePrediction;
    const outputConf = isStable
      ? dominantSmoothedConf
      : this.lastStablePrediction
      ? Number(
          (
            this.emaByLabel.get(this.lastStablePrediction.text) ??
            this.lastStablePrediction.confidence
          ).toFixed(4),
        )
      : dominantSmoothedConf;

    const smoothedPrediction: Prediction = {
      ...outputBase,
      confidence: outputConf,
    };

    if (isStable) {
      this.lastStablePrediction = smoothedPrediction;
    }

    return {
      prediction: smoothedPrediction,
      rawText: prediction.text,
      rawConfidence: prediction.confidence,
      smoothedConfidence: dominantSmoothedConf,
      dominantLabel,
      stabilityRatio,
      isStable,
      jitterSuppressed,
    };
  }

  reset(): void {
    this.buffer = [];
    this.emaByLabel.clear();
    this.lastStablePrediction = null;
  }
}

export class PredictionEventGate {
  private lastAcceptedText: string | null = null;
  private lastHandSeenAt: number | null = null;
  private candidateStreakLabel: string | null = null;
  private candidateStreakCount = 0;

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
      this.candidateStreakLabel = null;
      this.candidateStreakCount = 0;
      return false;
    }

    if (this.lastHandSeenAt === null) this.lastHandSeenAt = now;

    if (prediction.text === this.lastAcceptedText) return false;

    const requiredStreak = Math.max(1, this.rules.smoothing_window ?? 1);
    if (requiredStreak > 1) {
      if (this.candidateStreakLabel === prediction.text) {
        this.candidateStreakCount += 1;
      } else {
        this.candidateStreakLabel = prediction.text;
        this.candidateStreakCount = 1;
      }

      if (this.candidateStreakCount < requiredStreak) {
        return false;
      }
    }

    this.lastAcceptedText = prediction.text;
    this.candidateStreakLabel = null;
    this.candidateStreakCount = 0;
    return true;
  }

  reset(): void {
    this.lastAcceptedText = null;
    this.lastHandSeenAt = null;
    this.candidateStreakLabel = null;
    this.candidateStreakCount = 0;
  }
}

/** @deprecated Use PredictionEventGate for all prediction sources. */
export class GestureTransitionTracker extends PredictionEventGate {}
