import { describe, expect, it, vi } from "vitest";

import { predictLandmarks } from "./api";

describe("authenticated prediction requests", () => {
  it("sends the Keycloak access token as a bearer token", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ text: "hello", confidence: 0.8, model: "demo" }), { status: 200 }),
    );

    await predictLandmarks("http://localhost:8000", [[[0.1, 0.2, 0.3]]], fetcher, "access-token");

    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/predict",
      expect.objectContaining({ headers: { "Content-Type": "application/json", Authorization: "Bearer access-token" } }),
    );
  });
});
