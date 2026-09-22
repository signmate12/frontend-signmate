import { describe, expect, it, vi } from "vitest";

import { getRecognitionRules } from "./api";

describe("getRecognitionRules", () => {
  it("fetches backend-owned rules with the access token", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          status: 1,
          message: "Recognition rules retrieved",
          data: {
            duplicate_policy: "gesture_transition",
            min_confidence: 0.5,
            request_interval_ms: 800,
            release_gap_ms: 1000,
            rules_version: "v1",
          },
        }),
        { status: 200 },
      ),
    );

    await expect(getRecognitionRules("http://localhost:8000", fetcher, "access-token")).resolves.toEqual({
      duplicate_policy: "gesture_transition",
      min_confidence: 0.5,
      request_interval_ms: 800,
      release_gap_ms: 1000,
      rules_version: "v1",
    });
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/predictions/rules",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer access-token" },
      }),
    );
  });
});
