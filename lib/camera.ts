export type DetectedHand = {
  handedness: string;
  landmarks: Array<{ x: number; y: number; z: number }>;
};

export interface HandBoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

export function computeHandBoundingBox(
  landmarks: Array<{ x: number; y: number; z: number }>,
  padding = 0.06
): HandBoundingBox | null {
  if (!landmarks || landmarks.length === 0) return null;
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;

  for (const pt of landmarks) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const rangeX = maxX - minX;
  const rangeY = maxY - minY;
  const padX = Math.max(0.02, rangeX * padding);
  const padY = Math.max(0.02, rangeY * padding);

  minX = Math.max(0, minX - padX);
  maxX = Math.min(1, maxX + padX);
  minY = Math.max(0, minY - padY);
  maxY = Math.min(1, maxY + padY);

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(0.01, maxX - minX),
    height: Math.max(0.01, maxY - minY),
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

export const HAND_CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  // Index finger
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  // Middle finger
  [9, 10],
  [10, 11],
  [11, 12],
  // Ring finger
  [13, 14],
  [14, 15],
  [15, 16],
  // Pinky finger
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  // Palm knuckle bridge connections
  [5, 9],
  [9, 13],
  [13, 17],
  // Palm center connection (wrist to middle knuckle)
  [0, 9],
];

export interface DrawHandLandmarksOptions {
  boneColor?: string;
  boneWidth?: number;
  jointFillColor?: string;
  jointBorderColor?: string;
  jointRadius?: number;
  jointBorderWidth?: number;
}

export function drawHandLandmarks(
  ctx: CanvasRenderingContext2D,
  hands: DetectedHand[],
  width: number,
  height: number,
  options: DrawHandLandmarksOptions = {}
): void {
  const {
    boneColor = "#ffffff",
    boneWidth = 3.5,
    jointFillColor = "#ef4444",
    jointBorderColor = "#ffffff",
    jointRadius = 4.5,
    jointBorderWidth = 1.8,
  } = options;

  ctx.clearRect(0, 0, width, height);

  for (const hand of hands) {
    if (!hand.landmarks || hand.landmarks.length < 21) continue;

    // 1. Draw connecting skeletal bones (crisp white lines)
    ctx.strokeStyle = boneColor;
    ctx.lineWidth = boneWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const p1 = hand.landmarks[startIdx];
      const p2 = hand.landmarks[endIdx];
      if (p1 && p2) {
        ctx.beginPath();
        ctx.moveTo(p1.x * width, p1.y * height);
        ctx.lineTo(p2.x * width, p2.y * height);
        ctx.stroke();
      }
    }

    // 2. Draw landmark joints (vivid red dots with crisp white outer border)
    for (const pt of hand.landmarks) {
      if (!pt) continue;
      const cx = pt.x * width;
      const cy = pt.y * height;

      // Outer border circle (white)
      ctx.beginPath();
      ctx.arc(cx, cy, jointRadius + jointBorderWidth, 0, 2 * Math.PI);
      ctx.fillStyle = jointBorderColor;
      ctx.fill();

      // Inner filled circle (vivid red)
      ctx.beginPath();
      ctx.arc(cx, cy, jointRadius, 0, 2 * Math.PI);
      ctx.fillStyle = jointFillColor;
      ctx.fill();
    }
  }
}

const FRAME_WINDOW = 30;
const FEATURES_PER_HAND = 63;

function flattenHand(hand: DetectedHand | undefined): number[] {
  if (!hand) return Array(FEATURES_PER_HAND).fill(0);
  return hand.landmarks.flatMap(({ x, y, z }) => [x, y, z]);
}

export function extractFrameLandmarks(hands: DetectedHand[]): number[][] {
  const left = hands.find((hand) => hand.handedness.toLowerCase() === "left");
  const right = hands.find((hand) => hand.handedness.toLowerCase() === "right");
  const values = [...flattenHand(left), ...flattenHand(right)];
  return Array.from({ length: values.length / 3 }, (_, index) =>
    values.slice(index * 3, index * 3 + 3)
  );
}

export function buildPredictionSequence(hands: DetectedHand[]): number[][][] {
  const frame = extractFrameLandmarks(hands);
  return Array.from({ length: FRAME_WINDOW }, () => frame.map((point) => [...point]));
}

/**
 * Rolling 30-frame temporal landmark buffer for real-time dynamic sign gestures.
 * Maintains up to `windowSize` frames and resamples/pads to `windowSize` frames
 * so the backend classifier receives genuine temporal motion trajectories.
 */
export class LandmarkSequenceBuffer {
  private readonly windowSize: number;
  private frames: number[][][] = [];

  constructor(windowSize: number = FRAME_WINDOW) {
    this.windowSize = Math.max(1, windowSize);
  }

  push(hands: DetectedHand[]): number[][][] {
    const frame = extractFrameLandmarks(hands);
    this.frames.push(frame);
    if (this.frames.length > this.windowSize) {
      this.frames.shift();
    }
    return this.toSequence();
  }

  toSequence(): number[][][] {
    const count = this.frames.length;
    if (count === 0) {
      return buildPredictionSequence([]);
    }
    if (count === 1) {
      const only = this.frames[0];
      return Array.from({ length: this.windowSize }, () => only.map((pt) => [...pt]));
    }
    if (count === this.windowSize) {
      return this.frames.map((frame) => frame.map((pt) => [...pt]));
    }
    // Resample uniformly across captured frames up to windowSize
    return Array.from({ length: this.windowSize }, (_, i) => {
      const srcIdx = Math.min(
        count - 1,
        Math.round((i / (this.windowSize - 1)) * (count - 1))
      );
      return this.frames[srcIdx].map((pt) => [...pt]);
    });
  }

  get length(): number {
    return this.frames.length;
  }

  reset(): void {
    this.frames = [];
  }
}
