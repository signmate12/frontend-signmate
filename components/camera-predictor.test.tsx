import { describe, expect, it } from "vitest";
import { CameraPredictor } from "./camera-predictor";

describe("CameraPredictor", () => {
  it("exports CameraPredictor component function", () => {
    expect(typeof CameraPredictor).toBe("function");
  });
});
