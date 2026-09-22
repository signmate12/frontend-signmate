import { describe, expect, it, vi } from "vitest";

import { checkHealth, getActiveModel, predictLandmarks, predictMediaFile } from "./api";

describe("api helpers", () => {
  it("predictLandmarks returns the prediction returned by the gateway", async () => {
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

  it("checkHealth returns true when backend health is 200 ok", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "ok" }), { status: 200 }));
    await expect(checkHealth("http://localhost:8000", fetcher)).resolves.toBe(true);
  });

  it("checkHealth returns false when backend throws or returns error", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("Network failure"));
    await expect(checkHealth("http://localhost:8000", fetcher)).resolves.toBe(false);
  });

  it("getActiveModel fetches and returns model data with bearer token", async () => {
    const mockModel = {
      model_version: "signmate-v1.0",
      labels: ["hello", "thank_you"],
      num_classes: 2,
      feature_dimension: 63,
      frame_window: 15,
      status: "ready",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: mockModel }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(getActiveModel("http://localhost:8000", fetcher, "mock-token")).resolves.toEqual(mockModel);
    expect(fetcher).toHaveBeenCalledWith("http://localhost:8000/api/v1/models/active", {
      method: "GET",
      headers: { Authorization: "Bearer mock-token" },
    });
  });

  it("predictMediaFile posts multipart form data and extracts prediction response", async () => {
    const fakeFile = new File(["dummy content"], "test.png", { type: "image/png" });
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            text: "thank_you",
            khmer_text: "អរគុណ",
            category: "greetings",
            confidence: 0.94,
            model: "signmate-cnn-v1",
            processed_frames: 1,
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await predictMediaFile("http://localhost:8000", fakeFile, "image", fetcher, "token123");
    expect(result).toEqual({
      text: "thank_you",
      khmer_text: "អរគុណ",
      category: "greetings",
      confidence: 0.94,
      model: "signmate-cnn-v1",
      processed_frames: 1,
    });
  });
});
