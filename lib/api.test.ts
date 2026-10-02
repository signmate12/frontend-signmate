import { describe, expect, it, vi } from "vitest";

import {
  checkHealth,
  getActiveModel,
  getPredictionHistory,
  getSignPhrases,
  predictLandmarks,
  predictMediaFile,
  predictSentenceVideo,
  reloadActiveModel,
  renderSignPhrase,
  savePredictionHistory,
  deletePredictionHistory,
} from "./api";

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

  it("predictSentenceVideo posts video file to sentence endpoint", async () => {
    const fakeVideo = new File(["dummy video"], "test.mp4", { type: "video/mp4" });
    const mockSentence = {
      phrase_id: "hello_how_are_you",
      text: "Hello, how are you?",
      khmer_text: "ជំរាបសួរ អ្នកសុខសប្បាយទេ?",
      supported: true,
      confidence: 0.96,
      model: "signmate-sentence-v1",
      processed_frames: 30,
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: mockSentence,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await predictSentenceVideo("http://localhost:8000", fakeVideo, fetcher, "token123");
    expect(result).toEqual(mockSentence);
  });

  it("getSignPhrases retrieves available phrase list", async () => {
    const mockPhrases = [
      {
        phrase_id: "hello",
        text_en: "Hello",
        text_kh: "ជំរាបសួរ",
        clip_url: "/api/v1/signs/clips/hello",
      },
    ];
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: mockPhrases,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await getSignPhrases("http://localhost:8000", fetcher, "token123");
    expect(result).toEqual(mockPhrases);
  });

  it("renderSignPhrase queries phrase rendering for text", async () => {
    const mockRender = {
      phrase_id: "hello",
      text: "Hello",
      khmer_text: "ជំរាបសួរ",
      supported: true,
      clip_url: "/api/v1/signs/clips/hello",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: mockRender,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await renderSignPhrase("http://localhost:8000", "Hello", "en", fetcher, "token123");
    expect(result).toEqual(mockRender);
  });

  it("getPredictionHistory retrieves history items with query parameters and bearer token", async () => {
    const mockHistory = {
      items: [
        {
          id: "123e4567-e89b-12d3-a456-426614174000",
          kind: "sign_result" as const,
          text: "hello",
          khmer_text: "ជំរាបសួរ",
          category: "greetings",
          confidence: 0.98,
          model: "signmate-v1",
          created_at: "2026-09-30T10:00:00Z",
        },
      ],
      total: 1,
      limit: 20,
      offset: 0,
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: mockHistory }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getPredictionHistory("http://localhost:8000", 20, 0, "mock-token", fetcher);
    expect(result).toEqual(mockHistory);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/predictions/history?limit=20&offset=0",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer mock-token" },
      }),
    );
  });

  it("savePredictionHistory sends entry payload to backend", async () => {
    const entryInput = {
      kind: "sign_result" as const,
      text: "hello",
      khmer_text: "ជំរាបសួរ",
      category: "greetings",
      confidence: 0.95,
      model: "signmate-v1",
    };
    const entryOutput = {
      id: "abc-123",
      ...entryInput,
      created_at: "2026-09-30T10:05:00Z",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: entryOutput }), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await savePredictionHistory("http://localhost:8000", entryInput, "token-xyz", fetcher);
    expect(result).toEqual(entryOutput);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/predictions/history",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer token-xyz" },
        body: JSON.stringify(entryInput),
      }),
    );
  });

  it("deletePredictionHistory sends DELETE request for entry id", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const result = await deletePredictionHistory("http://localhost:8000", "entry-uuid", "token-xyz", fetcher);
    expect(result).toBe(true);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/predictions/history/entry-uuid",
      expect.objectContaining({
        method: "DELETE",
        headers: { Authorization: "Bearer token-xyz" },
      }),
    );
  });

  it("reloadActiveModel calls admin reload endpoint", async () => {
    const mockModel = {
      model_version: "signmate-v2.0",
      labels: ["hello", "thank_you"],
      num_classes: 2,
      feature_dimension: 63,
      frame_window: 15,
      status: "reloaded",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: mockModel }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await reloadActiveModel("http://localhost:8000", "admin-token", fetcher);
    expect(result).toEqual(mockModel);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/models/reload",
      expect.objectContaining({
        method: "POST",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });
});

