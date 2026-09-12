import { describe, expect, it, vi } from "vitest";

import { predictLandmarks } from "./api";

describe("predictLandmarks", () => {
  it("returns the prediction returned by the gateway", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ text: "hello", confidence: 0.8, model: "demo" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(predictLandmarks("http://localhost:8000", [[[0.1, 0.2, 0.3]]], fetcher)).resolves.toEqual({
      text: "hello",
      confidence: 0.8,
      model: "demo",
    });
  });
});
