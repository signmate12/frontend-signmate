import { afterEach, describe, expect, it, vi } from "vitest";

const forVisionTasksMock = vi.fn();
const createFromOptionsMock = vi.fn();

vi.mock("@mediapipe/tasks-vision", () => ({
  FilesetResolver: {
    forVisionTasks: forVisionTasksMock,
  },
  HandLandmarker: {
    createFromOptions: createFromOptionsMock,
  },
}));

describe("createResilientHandLandmarker", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    forVisionTasksMock.mockReset();
    createFromOptionsMock.mockReset();
  });

  it("skips local WASM on 404 and falls back to CDN and CPU delegate", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 404 })),
    );

    forVisionTasksMock.mockImplementation(async (base: string) => ({ base }));

    const fakeLandmarker = { detectForVideo: vi.fn(), close: vi.fn() };
    createFromOptionsMock
      .mockRejectedValueOnce(new Error("WebGL GPU delegate unavailable"))
      .mockResolvedValueOnce(fakeLandmarker);

    const { createResilientHandLandmarker, HAND_LANDMARKER_MODEL_URL } = await import(
      "./mediapipe-loader"
    );

    const result = await createResilientHandLandmarker(2);

    expect(result).toBe(fakeLandmarker);
    expect(forVisionTasksMock).toHaveBeenCalledTimes(1);
    expect(forVisionTasksMock).toHaveBeenCalledWith(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm",
    );
    expect(forVisionTasksMock).not.toHaveBeenCalledWith("/mediapipe/wasm");

    expect(createFromOptionsMock).toHaveBeenNthCalledWith(
      1,
      { base: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm" },
      {
        baseOptions: { modelAssetPath: HAND_LANDMARKER_MODEL_URL, delegate: "GPU" },
        runningMode: "VIDEO",
        numHands: 2,
      },
    );
    expect(createFromOptionsMock).toHaveBeenNthCalledWith(
      2,
      { base: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm" },
      {
        baseOptions: { modelAssetPath: HAND_LANDMARKER_MODEL_URL, delegate: "CPU" },
        runningMode: "VIDEO",
        numHands: 2,
      },
    );
  });

  it("uses local WASM first when HEAD check succeeds", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 200 })),
    );

    forVisionTasksMock.mockResolvedValue({ base: "/mediapipe/wasm" });
    const fakeLandmarker = { detectForVideo: vi.fn(), close: vi.fn() };
    createFromOptionsMock.mockResolvedValueOnce(fakeLandmarker);

    const { createResilientHandLandmarker } = await import("./mediapipe-loader");
    const result = await createResilientHandLandmarker(1);

    expect(result).toBe(fakeLandmarker);
    expect(forVisionTasksMock).toHaveBeenCalledWith("/mediapipe/wasm");
    expect(createFromOptionsMock).toHaveBeenCalledTimes(1);
  });
});
