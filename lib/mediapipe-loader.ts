import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";

export const HAND_LANDMARKER_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

const WASM_CANDIDATES = [
  "/mediapipe/wasm",
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm",
  "https://unpkg.com/@mediapipe/tasks-vision@1.0.1/wasm",
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm",
];

async function isLocalWasmAvailable(): Promise<boolean> {
  if (typeof fetch === "undefined") return false;
  try {
    const res = await fetch("/mediapipe/wasm/vision_wasm_internal.js", {
      method: "HEAD",
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Loads MediaPipe HandLandmarker with automatic local-WASM detection,
 * multi-CDN fallback, and GPU -> CPU delegate fallback.
 *
 * Note: FilesetResolver.forVisionTasks() only builds URL descriptors and does
 * not throw on 404; actual WASM loading happens inside HandLandmarker.createFromOptions(),
 * so fallback must wrap createFromOptions() itself.
 */
export async function createResilientHandLandmarker(numHands = 2): Promise<HandLandmarker> {
  const localOk = await isLocalWasmAvailable();
  const sources = localOk ? WASM_CANDIDATES : WASM_CANDIDATES.slice(1);

  let lastError: unknown = null;

  for (const wasmBase of sources) {
    try {
      const vision = await FilesetResolver.forVisionTasks(wasmBase);
      for (const delegate of ["GPU", "CPU"] as const) {
        try {
          return await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: HAND_LANDMARKER_MODEL_URL,
              delegate,
            },
            runningMode: "VIDEO",
            numHands,
          });
        } catch (delegateErr) {
          lastError = delegateErr;
        }
      }
    } catch (resolverErr) {
      lastError = resolverErr;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Could not initialize MediaPipe hand tracking model");
}
