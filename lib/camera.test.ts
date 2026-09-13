import { describe, expect, it } from "vitest";

import { buildPredictionSequence } from "./camera";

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
