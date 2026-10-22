import { describe, expect, it, vi } from "vitest";

import { buildPredictionSequence, drawHandLandmarks, HAND_CONNECTIONS } from "./camera";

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
