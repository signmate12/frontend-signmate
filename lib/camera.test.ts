import { describe, expect, it, vi } from "vitest";

import {
  buildPredictionSequence,
  computeHandBoundingBox,
  drawHandLandmarks,
  HAND_CONNECTIONS,
  LandmarkSequenceBuffer,
} from "./camera";

describe("buildPredictionSequence", () => {
  it("pads one detected hand and repeats it for the backend model window", () => {
    const hand = Array.from({ length: 21 }, (_, index) => ({ x: index, y: 0.5, z: -0.1 }));
    const sequence = buildPredictionSequence([{ handedness: "Left", landmarks: hand }]);

    expect(sequence).toHaveLength(30);
    expect(sequence[0]).toHaveLength(42);
    expect(sequence[0][0]).toEqual([0, 0.5, -0.1]);
    expect(sequence[0][21]).toEqual([0, 0, 0]);
  });
});

describe("LandmarkSequenceBuffer", () => {
  it("accumulates temporal frames and resamples/caps to 30 frames", () => {
    const buffer = new LandmarkSequenceBuffer(30);
    const makeHand = (xVal: number) =>
      Array.from({ length: 21 }, () => ({ x: xVal, y: 0.5, z: 0 }));

    const seq1 = buffer.push([{ handedness: "Right", landmarks: makeHand(0.1) }]);
    expect(seq1).toHaveLength(30);
    expect(seq1[0][21]).toEqual([0.1, 0.5, 0]);
    expect(seq1[29][21]).toEqual([0.1, 0.5, 0]);

    const seq2 = buffer.push([{ handedness: "Right", landmarks: makeHand(0.9) }]);
    expect(buffer.length).toBe(2);
    expect(seq2[0][21]).toEqual([0.1, 0.5, 0]);
    expect(seq2[29][21]).toEqual([0.9, 0.5, 0]);

    buffer.reset();
    expect(buffer.length).toBe(0);
  });
});

describe("HAND_CONNECTIONS", () => {
  it("covers thumb, fingers, palm bridge, and wrist-to-middle connection", () => {
    expect(HAND_CONNECTIONS.length).toBeGreaterThanOrEqual(21);
    // Thumb connection
    expect(HAND_CONNECTIONS).toContainEqual([0, 1]);
    expect(HAND_CONNECTIONS).toContainEqual([3, 4]);
    // Pinky connection
    expect(HAND_CONNECTIONS).toContainEqual([0, 17]);
    expect(HAND_CONNECTIONS).toContainEqual([19, 20]);
    // Palm bridge and center
    expect(HAND_CONNECTIONS).toContainEqual([5, 9]);
    expect(HAND_CONNECTIONS).toContainEqual([0, 9]);
  });
});

describe("drawHandLandmarks", () => {
  it("clears canvas and draws white bones and red joints with white borders", () => {
    const mockCtx = {
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      strokeStyle: "",
      fillStyle: "",
      lineWidth: 0,
      lineCap: "",
      lineJoin: "",
    } as unknown as CanvasRenderingContext2D;

    const hand = Array.from({ length: 21 }, (_, i) => ({ x: i * 0.04, y: 0.5, z: 0 }));
    drawHandLandmarks(mockCtx, [{ handedness: "Right", landmarks: hand }], 640, 480);

    expect(mockCtx.clearRect).toHaveBeenCalledWith(0, 0, 640, 480);
    expect(mockCtx.strokeStyle).toBe("#ffffff");
    expect(mockCtx.stroke).toHaveBeenCalled();
    expect(mockCtx.arc).toHaveBeenCalled();
    // 21 joints x 2 (outer white border circle + inner red circle) = 42 arc calls
    expect(mockCtx.arc).toHaveBeenCalledTimes(42);
    expect(mockCtx.fill).toHaveBeenCalledTimes(42);
  });

  it("handles empty hands or hands with incomplete landmarks safely", () => {
    const mockCtx = {
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
    } as unknown as CanvasRenderingContext2D;

    expect(() => drawHandLandmarks(mockCtx, [], 640, 480)).not.toThrow();
    expect(mockCtx.clearRect).toHaveBeenCalledWith(0, 0, 640, 480);
    expect(mockCtx.stroke).not.toHaveBeenCalled();
  });
});

describe("computeHandBoundingBox", () => {
  it("returns null for empty landmarks", () => {
    expect(computeHandBoundingBox([])).toBeNull();
  });

  it("calculates padded normalized coordinates and dimensions correctly", () => {
    const landmarks = [
      { x: 0.2, y: 0.3, z: 0 },
      { x: 0.6, y: 0.7, z: 0 },
    ];
    const box = computeHandBoundingBox(landmarks, 0.1);
    expect(box).not.toBeNull();
    if (!box) return;

    // Range X is 0.4, padding is 0.04 -> minX ~ 0.16, maxX ~ 0.64
    expect(box.minX).toBeLessThanOrEqual(0.2);
    expect(box.maxX).toBeGreaterThanOrEqual(0.6);
    expect(box.minY).toBeLessThanOrEqual(0.3);
    expect(box.maxY).toBeGreaterThanOrEqual(0.7);
    expect(box.width).toBeGreaterThan(0.4);
    expect(box.height).toBeGreaterThan(0.4);
    expect(box.centerX).toBeCloseTo(0.4, 1);
    expect(box.centerY).toBeCloseTo(0.5, 1);
  });
});
