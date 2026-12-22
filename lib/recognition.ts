import type { Prediction } from "./api";

export type RecognitionRules = {
  duplicate_policy: "gesture_transition";
  min_confidence: number;
  request_interval_ms: number;
  release_gap_ms: number;
  rules_version: string;
  smoothing_window?: number;
  stroke_velocity_threshold?: number;
  hold_velocity_threshold?: number;
};

export const DEFAULT_RECOGNITION_RULES: RecognitionRules = {
  duplicate_policy: "gesture_transition",
  min_confidence: 0.5,
  request_interval_ms: 800,
  release_gap_ms: 1000,
  rules_version: "default",
  smoothing_window: 1,
  stroke_velocity_threshold: 0.025,
  hold_velocity_threshold: 0.012,
};

const SUPPRESSED_LABELS = new Set([
  "waiting",
  "non_signing",
  "not signing",
  "background",
  "model_unavailable",
  "invalid_features",
  "unsupported_static_model",
]);

/** Returns true when a prediction represents idle, background, or non-signing motion. */
export function isNonSigningPrediction(prediction: Prediction): boolean {
  const normalized = (prediction.text || "").trim().toLowerCase();
  return prediction.category === "idle" || SUPPRESSED_LABELS.has(normalized);
}

// Wrist (0) + fingertips (4, 8, 12, 16, 20) for left (0..20) and right (21..41) hands
const MOTION_KEYPOINT_INDICES = [0, 4, 8, 12, 16, 20, 21, 25, 29, 33, 37, 41] as const;

/**
 * Compute mean wrist/fingertip frame-to-frame Euclidean velocity (v_t) between two
 * (42, 3) landmark frames. Returns 0 when no active keypoints are present.
 */
export function computeFrameMotionEnergy(
  prevFrame: number[][] | null | undefined,
  currFrame: number[][] | null | undefined,
): number {
  if (!prevFrame || !currFrame || prevFrame.length === 0 || currFrame.length === 0) {
    return 0;
  }

  let totalDisp = 0;
  let activeCount = 0;

  for (const idx of MOTION_KEYPOINT_INDICES) {
    const p0 = prevFrame[idx];
    const p1 = currFrame[idx];
    if (!p0 || !p1 || p0.length < 3 || p1.length < 3) continue;

    const prevMag = Math.abs(p0[0]) + Math.abs(p0[1]) + Math.abs(p0[2]);
    const currMag = Math.abs(p1[0]) + Math.abs(p1[1]) + Math.abs(p1[2]);
    if (prevMag < 1e-3 || currMag < 1e-3) continue;

    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const dz = p1[2] - p0[2];
    totalDisp += Math.hypot(dx, dy, dz);
    activeCount += 1;
  }

  return activeCount > 0 ? totalDisp / activeCount : 0;
}

/** Convenience helper to compute latest frame-to-frame motion energy on a landmark sequence. */
export function computeSequenceMotionEnergy(sequence: number[][][]): number {
  if (!sequence || sequence.length < 2) return 0;
  return computeFrameMotionEnergy(
    sequence[sequence.length - 2],
    sequence[sequence.length - 1],
  );
}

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

    if (isNonSigningPrediction(prediction)) {
      return {
        prediction,
        rawText: prediction.text,
        rawConfidence: prediction.confidence,
        smoothedConfidence: 0,
        dominantLabel: prediction.text,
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
  private lastVelocity = 0;
  private sawStrokeSinceLastAccept = false;
  private strokeHoldReady = false;

  constructor(private rules: RecognitionRules = DEFAULT_RECOGNITION_RULES) {}

  updateRules(rules: RecognitionRules): void {
    this.rules = rules;
  }

  /**
   * Track frame-to-frame wrist/fingertip velocity (v_t).
   * When motion rises above the stroke threshold and settles below the hold threshold,
   * the gate unlocks the next sign (including repeated signs) immediately without
   * waiting for a rigid 1000 ms hand-release pause.
   */
  observeMotionEnergy(velocity: number, now = Date.now()): void {
    const cleanVelocity = Number.isFinite(velocity) && velocity >= 0 ? velocity : 0;
    this.lastVelocity = cleanVelocity;
    if (this.lastHandSeenAt === null) {
      this.lastHandSeenAt = now;
    }

    const strokeThreshold = this.rules.stroke_velocity_threshold ?? 0.025;
    const holdThreshold = this.rules.hold_velocity_threshold ?? 0.012;

    if (cleanVelocity >= strokeThreshold) {
      this.sawStrokeSinceLastAccept = true;
      this.strokeHoldReady = false;
    } else if (this.sawStrokeSinceLastAccept && cleanVelocity <= holdThreshold) {
      this.strokeHoldReady = true;
      this.lastAcceptedText = null;
      this.candidateStreakLabel = null;
      this.candidateStreakCount = 0;
    }
  }

  observeLandmarks(
    prevFrame: number[][] | null | undefined,
    currFrame: number[][] | null | undefined,
    now = Date.now(),
  ): number {
    const velocity = computeFrameMotionEnergy(prevFrame, currFrame);
    this.observeMotionEnergy(velocity, now);
    return velocity;
  }

  getMotionState(): {
    lastVelocity: number;
    inStroke: boolean;
    strokeHoldReady: boolean;
  } {
    return {
      lastVelocity: this.lastVelocity,
      inStroke: this.sawStrokeSinceLastAccept && !this.strokeHoldReady,
      strokeHoldReady: this.strokeHoldReady,
    };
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
      isNonSigningPrediction(prediction)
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
    this.sawStrokeSinceLastAccept = false;
    this.strokeHoldReady = false;
    return true;
  }

  reset(): void {
    this.lastAcceptedText = null;
    this.lastHandSeenAt = null;
    this.candidateStreakLabel = null;
    this.candidateStreakCount = 0;
    this.lastVelocity = 0;
    this.sawStrokeSinceLastAccept = false;
    this.strokeHoldReady = false;
  }
}

/** @deprecated Use PredictionEventGate for all prediction sources. */
export class GestureTransitionTracker extends PredictionEventGate {}
