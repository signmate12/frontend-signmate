import type { Prediction } from "./api";

export const FRAME_WINDOW = 30;
export const HAND_FRAME_DIM = 42 * 3; // 126
export const POSE_SPATIAL_DIM = 9;
export const V2_FRAME_DIM = HAND_FRAME_DIM + POSE_SPATIAL_DIM; // 135
export const FEATURE_DIM_V1 = FRAME_WINDOW * HAND_FRAME_DIM; // 3780
export const FEATURE_DIM_V2 = FRAME_WINDOW * V2_FRAME_DIM; // 4050

const DEFAULT_LEFT_SHOULDER = [0.35, 0.72, 0.0] as const;
const DEFAULT_RIGHT_SHOULDER = [0.65, 0.72, 0.0] as const;

export const LOCAL_WEIGHTS_STORAGE_KEY = "signmate.edge.active_model_weights.v1";

export type GlossMeta = {
  en: string;
  kh: string;
  category: string;
};

export type ModelWeightsPayload = {
  model_version: string;
  feature_schema: string;
  feature_dimension: number;
  frame_window: number;
  num_classes: number;
  dtype: "float16" | "float32";
  endianness?: "little";
  temperature: number;
  min_confidence: number;
  max_confidence: number;
  fit_scale?: number;
  pose_spatial_weight?: number;
  labels: string[];
  gloss_metadata: Record<string, GlossMeta>;
  centroids_b64: string;
  byte_length?: number;
  etag: string;
};

export type DecodedModelWeights = {
  modelVersion: string;
  featureSchema: string;
  featureDimension: number;
  frameWindow: number;
  numClasses: number;
  dtype: "float16" | "float32";
  temperature: number;
  minConfidence: number;
  maxConfidence: number;
  fitScale: number;
  poseSpatialWeight: number;
  labels: string[];
  glossMetadata: Record<string, GlossMeta>;
  centroids: Float32Array;
  etag: string;
};

export type WeightSyncResult = {
  weights: DecodedModelWeights | null;
  source: "network" | "not_modified" | "cache" | "unavailable";
};

/** Decode base64 ASCII string into raw Uint8Array in both browser and Node runtimes. */
export function base64ToBytes(b64: string): Uint8Array {
  if (typeof atob === "function") {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  return Uint8Array.from(Buffer.from(b64, "base64"));
}

/** Convert an IEEE 754 binary16 (uint16) value into a JavaScript number (float32 range). */
export function float16ToFloat32(half: number): number {
  const sign = (half & 0x8000) !== 0 ? -1 : 1;
  const exp = (half >> 10) & 0x1f;
  const frac = half & 0x03ff;

  if (exp === 0) {
    if (frac === 0) return sign === -1 ? -0 : 0;
    return sign * Math.pow(2, -14) * (frac / 1024);
  }
  if (exp === 0x1f) {
    return frac === 0 ? sign * Infinity : NaN;
  }
  return sign * Math.pow(2, exp - 15) * (1 + frac / 1024);
}

/** Decode base64 little-endian float16 or float32 centroid buffer into a Float32Array. */
export function decodeCentroidsBase64(
  b64: string,
  dtype: "float16" | "float32",
  expectedElements?: number
): Float32Array {
  const bytes = base64ToBytes(b64);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (dtype === "float16") {
    const count = Math.floor(bytes.byteLength / 2);
    if (expectedElements !== undefined && count !== expectedElements) {
      throw new Error(
        `Centroid float16 element count mismatch: expected ${expectedElements}, got ${count}`
      );
    }
    const out = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      out[i] = float16ToFloat32(view.getUint16(i * 2, true));
    }
    return out;
  }

  const count = Math.floor(bytes.byteLength / 4);
  if (expectedElements !== undefined && count !== expectedElements) {
    throw new Error(
      `Centroid float32 element count mismatch: expected ${expectedElements}, got ${count}`
    );
  }
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    out[i] = view.getFloat32(i * 4, true);
  }
  return out;
}

export function decodeModelWeights(payload: ModelWeightsPayload): DecodedModelWeights {
  const expected = payload.num_classes * payload.feature_dimension;
  const centroids = decodeCentroidsBase64(payload.centroids_b64, payload.dtype, expected);
  return {
    modelVersion: payload.model_version,
    featureSchema: payload.feature_schema,
    featureDimension: payload.feature_dimension,
    frameWindow: payload.frame_window || FRAME_WINDOW,
    numClasses: payload.num_classes,
    dtype: payload.dtype,
    temperature: payload.temperature ?? 0.35,
    minConfidence: payload.min_confidence ?? 0.5,
    maxConfidence: payload.max_confidence ?? 0.98,
    fitScale: payload.fit_scale ?? 3.2,
    poseSpatialWeight: payload.pose_spatial_weight ?? 0.35,
    labels: [...payload.labels],
    glossMetadata: { ...(payload.gloss_metadata || {}) },
    centroids,
    etag: payload.etag,
  };
}

/** Flatten nested [30][42][3] or [30][126|135] landmark arrays into a contiguous Float32Array. */
export function flattenLandmarks(
  input: number[][][] | number[][] | Float32Array
): Float32Array {
  if (input instanceof Float32Array) {
    return input;
  }
  const out: number[] = [];
  for (let i = 0; i < input.length; i++) {
    const frame = input[i];
    if (!Array.isArray(frame)) continue;
    for (let j = 0; j < frame.length; j++) {
      const item = frame[j];
      if (Array.isArray(item)) {
        for (let k = 0; k < item.length; k++) {
          out.push(Number(item[k]) || 0);
        }
      } else {
        out.push(Number(item) || 0);
      }
    }
  }
  return Float32Array.from(out);
}

/** Compute the 9 body-relative spatial floats for a single frame (matching app/ml/features.py). */
function writePoseSpatialFrame(
  handsFrame: Float32Array,
  handOffset: number,
  out: Float32Array,
  outOffset: number
): void {
  const shMidX = 0.5 * (DEFAULT_LEFT_SHOULDER[0] + DEFAULT_RIGHT_SHOULDER[0]);
  const shMidY = 0.5 * (DEFAULT_LEFT_SHOULDER[1] + DEFAULT_RIGHT_SHOULDER[1]);
  const shMidZ = 0.5 * (DEFAULT_LEFT_SHOULDER[2] + DEFAULT_RIGHT_SHOULDER[2]);

  const dx = DEFAULT_LEFT_SHOULDER[0] - DEFAULT_RIGHT_SHOULDER[0];
  const dy = DEFAULT_LEFT_SHOULDER[1] - DEFAULT_RIGHT_SHOULDER[1];
  const dz = DEFAULT_LEFT_SHOULDER[2] - DEFAULT_RIGHT_SHOULDER[2];
  let shWidth = Math.hypot(dx, dy, dz);
  if (shWidth < 1e-4) shWidth = 0.3;

  let maxLeft = 0;
  for (let i = 0; i < 63; i++) {
    const v = Math.abs(handsFrame[handOffset + i]);
    if (v > maxLeft) maxLeft = v;
  }
  let maxRight = 0;
  for (let i = 63; i < 126; i++) {
    const v = Math.abs(handsFrame[handOffset + i]);
    if (v > maxRight) maxRight = v;
  }

  const hasLeft = maxLeft > 1e-3;
  const hasRight = maxRight > 1e-3;

  const lwX = handsFrame[handOffset];
  const lwY = handsFrame[handOffset + 1];
  const lwZ = handsFrame[handOffset + 2];
  const rwX = handsFrame[handOffset + 63];
  const rwY = handsFrame[handOffset + 64];
  const rwZ = handsFrame[handOffset + 65];

  if (hasLeft) {
    out[outOffset] = (lwX - shMidX) / shWidth;
    out[outOffset + 1] = (lwY - shMidY) / shWidth;
    out[outOffset + 2] = (lwZ - shMidZ) / shWidth;
  } else {
    out[outOffset] = 0;
    out[outOffset + 1] = 0;
    out[outOffset + 2] = 0;
  }

  if (hasRight) {
    out[outOffset + 3] = (rwX - shMidX) / shWidth;
    out[outOffset + 4] = (rwY - shMidY) / shWidth;
    out[outOffset + 5] = (rwZ - shMidZ) / shWidth;
  } else {
    out[outOffset + 3] = 0;
    out[outOffset + 4] = 0;
    out[outOffset + 5] = 0;
  }

  if (hasLeft && hasRight) {
    out[outOffset + 6] = (rwX - lwX) / shWidth;
    out[outOffset + 7] = (rwY - lwY) / shWidth;
    out[outOffset + 8] = (rwZ - lwZ) / shWidth;
  } else {
    out[outOffset + 6] = 0;
    out[outOffset + 7] = 0;
    out[outOffset + 8] = 0;
  }
}

/** Transparently adapt v1 (3780) and v2 (4050) vectors to the model's feature dimension. */
export function adaptInputToModelDim(
  flat: Float32Array,
  targetDim: number
): Float32Array | null {
  if (flat.length === targetDim) {
    return flat;
  }
  if (flat.length === FEATURE_DIM_V1 && targetDim === FEATURE_DIM_V2) {
    const out = new Float32Array(FEATURE_DIM_V2);
    for (let t = 0; t < FRAME_WINDOW; t++) {
      const srcOff = t * HAND_FRAME_DIM;
      const dstOff = t * V2_FRAME_DIM;
      out.set(flat.subarray(srcOff, srcOff + HAND_FRAME_DIM), dstOff);
      writePoseSpatialFrame(flat, srcOff, out, dstOff + HAND_FRAME_DIM);
    }
    return out;
  }
  if (flat.length === FEATURE_DIM_V2 && targetDim === FEATURE_DIM_V1) {
    const out = new Float32Array(FEATURE_DIM_V1);
    for (let t = 0; t < FRAME_WINDOW; t++) {
      const srcOff = t * V2_FRAME_DIM;
      const dstOff = t * HAND_FRAME_DIM;
      out.set(flat.subarray(srcOff, srcOff + HAND_FRAME_DIM), dstOff);
    }
    return out;
  }
  return null;
}

/** Normalize a 21-landmark hand (63 floats): wrist-centered & scaled by ||wrist -> middle MCP||. */
function normalizeHand63(
  src: Float32Array,
  srcOffset: number,
  dst: Float32Array,
  dstOffset: number
): void {
  const wx = src[srcOffset];
  const wy = src[srcOffset + 1];
  const wz = src[srcOffset + 2];

  // Middle MCP is landmark index 9 -> floats 27, 28, 29
  const mx = src[srcOffset + 27] - wx;
  const my = src[srcOffset + 28] - wy;
  const mz = src[srcOffset + 29] - wz;
  let scale = Math.hypot(mx, my, mz);
  if (scale < 1e-4) {
    scale = 1.0;
  }
  const invScale = 1.0 / scale;

  for (let j = 0; j < 21; j++) {
    const base = j * 3;
    dst[dstOffset + base] = (src[srcOffset + base] - wx) * invScale;
    dst[dstOffset + base + 1] = (src[srcOffset + base + 1] - wy) * invScale;
    dst[dstOffset + base + 2] = (src[srcOffset + base + 2] - wz) * invScale;
  }
}

function maxAbsHand(
  arr: Float32Array,
  baseOffset: number,
  frameStride: number,
  handOffset: number
): number {
  let maxVal = 0;
  for (let t = 0; t < FRAME_WINDOW; t++) {
    const start = baseOffset + t * frameStride + handOffset;
    for (let i = 0; i < 63; i++) {
      const v = Math.abs(arr[start + i]);
      if (v > maxVal) maxVal = v;
    }
  }
  return maxVal;
}

/**
 * Exact TypeScript port of Python `_compute_class_distances` in `backend/app/ml/predictor.py`.
 * Supports both v1 (frameStride=126) and v2 (frameStride=135) hand slices without copying centroids.
 */
function computeHandClassDistances(
  x: Float32Array,
  centroids: Float32Array,
  numClasses: number,
  frameStride: number
): Float32Array {
  const hasLeft = maxAbsHand(x, 0, frameStride, 0) > 1e-3;
  const hasRight = maxAbsHand(x, 0, frameStride, 63) > 1e-3;
  const classStride = FRAME_WINDOW * frameStride;
  const distances = new Float32Array(numClasses);

  // Reusable per-frame normalized buffers (30 * 63 = 1890 floats each)
  const cLeftNorm = new Float32Array(FRAME_WINDOW * 63);
  const cRightNorm = new Float32Array(FRAME_WINDOW * 63);

  if ((hasRight && !hasLeft) || (hasLeft && !hasRight)) {
    const activeHandOffset = hasRight ? 63 : 0;
    const xNorm = new Float32Array(FRAME_WINDOW * 63);
    const xMirror = new Float32Array(FRAME_WINDOW * 63);

    for (let t = 0; t < FRAME_WINDOW; t++) {
      normalizeHand63(x, t * frameStride + activeHandOffset, xNorm, t * 63);
      for (let j = 0; j < 21; j++) {
        const idx = t * 63 + j * 3;
        xMirror[idx] = -xNorm[idx];
        xMirror[idx + 1] = xNorm[idx + 1];
        xMirror[idx + 2] = xNorm[idx + 2];
      }
    }

    for (let c = 0; c < numClasses; c++) {
      const cBase = c * classStride;
      const cHasLeft = maxAbsHand(centroids, cBase, frameStride, 0) > 1e-3;
      const cHasRight = maxAbsHand(centroids, cBase, frameStride, 63) > 1e-3;

      for (let t = 0; t < FRAME_WINDOW; t++) {
        const frameOff = cBase + t * frameStride;
        normalizeHand63(centroids, frameOff, cLeftNorm, t * 63);
        normalizeHand63(centroids, frameOff + 63, cRightNorm, t * 63);
      }

      let sumLD = 0;
      let sumLM = 0;
      let sumRD = 0;
      let sumRM = 0;

      for (let t = 0; t < FRAME_WINDOW; t++) {
        const off = t * 63;
        let sqLD = 0;
        let sqLM = 0;
        let sqRD = 0;
        let sqRM = 0;
        for (let i = 0; i < 63; i++) {
          const xn = xNorm[off + i];
          const xm = xMirror[off + i];
          const cl = cLeftNorm[off + i];
          const cr = cRightNorm[off + i];

          const dLD = xn - cl;
          const dLM = xm - cl;
          const dRD = xn - cr;
          const dRM = xm - cr;

          sqLD += dLD * dLD;
          sqLM += dLM * dLM;
          sqRD += dRD * dRD;
          sqRM += dRM * dRM;
        }
        sumLD += Math.sqrt(sqLD);
        sumLM += Math.sqrt(sqLM);
        sumRD += Math.sqrt(sqRD);
        sumRM += Math.sqrt(sqRM);
      }

      const distLeft = Math.min(sumLD / FRAME_WINDOW, sumLM / FRAME_WINDOW);
      const distRight = Math.min(sumRD / FRAME_WINDOW, sumRM / FRAME_WINDOW);

      const leftValid = cHasLeft || !cHasRight ? distLeft : Infinity;
      const rightValid = cHasRight || !cHasLeft ? distRight : Infinity;
      distances[c] = Math.min(leftValid, rightValid);
    }

    return distances;
  }

  // Bimanual (both hands present, or neither)
  const xLeftNorm = new Float32Array(FRAME_WINDOW * 63);
  const xRightNorm = new Float32Array(FRAME_WINDOW * 63);
  for (let t = 0; t < FRAME_WINDOW; t++) {
    const fOff = t * frameStride;
    normalizeHand63(x, fOff, xLeftNorm, t * 63);
    normalizeHand63(x, fOff + 63, xRightNorm, t * 63);
  }

  for (let c = 0; c < numClasses; c++) {
    const cBase = c * classStride;
    for (let t = 0; t < FRAME_WINDOW; t++) {
      const fOff = cBase + t * frameStride;
      normalizeHand63(centroids, fOff, cLeftNorm, t * 63);
      normalizeHand63(centroids, fOff + 63, cRightNorm, t * 63);
    }

    let sumFrameDist = 0;
    for (let t = 0; t < FRAME_WINDOW; t++) {
      const off = t * 63;
      let sq = 0;
      for (let i = 0; i < 63; i++) {
        const dl = xLeftNorm[off + i] - cLeftNorm[off + i];
        const dr = xRightNorm[off + i] - cRightNorm[off + i];
        sq += dl * dl + dr * dr;
      }
      sumFrameDist += Math.sqrt(sq);
    }
    distances[c] = sumFrameDist / FRAME_WINDOW;
  }

  return distances;
}

/** Compute class distances matching Python `_compute_class_distances_flat`. */
export function computeClassDistancesFlat(
  xFlat: Float32Array,
  centroids: Float32Array,
  numClasses: number,
  featureDim: number,
  poseSpatialWeight = 0.35
): Float32Array {
  if (featureDim === FEATURE_DIM_V1) {
    return computeHandClassDistances(xFlat, centroids, numClasses, HAND_FRAME_DIM);
  }

  if (featureDim === FEATURE_DIM_V2) {
    const handDists = computeHandClassDistances(xFlat, centroids, numClasses, V2_FRAME_DIM);
    const classStride = FRAME_WINDOW * V2_FRAME_DIM;
    const out = new Float32Array(numClasses);

    for (let c = 0; c < numClasses; c++) {
      const cBase = c * classStride;
      let sumDirect = 0;
      let sumMirror = 0;

      for (let t = 0; t < FRAME_WINDOW; t++) {
        const xPoseOff = t * V2_FRAME_DIM + HAND_FRAME_DIM;
        const cPoseOff = cBase + t * V2_FRAME_DIM + HAND_FRAME_DIM;
        let sqDirect = 0;
        let sqMirror = 0;
        for (let p = 0; p < POSE_SPATIAL_DIM; p++) {
          const xp = xFlat[xPoseOff + p];
          const cp = centroids[cPoseOff + p];
          const xpm = p === 0 || p === 3 || p === 6 ? -xp : xp;
          const dd = xp - cp;
          const dm = xpm - cp;
          sqDirect += dd * dd;
          sqMirror += dm * dm;
        }
        sumDirect += Math.sqrt(sqDirect);
        sumMirror += Math.sqrt(sqMirror);
      }

      const poseDist = Math.min(sumDirect / FRAME_WINDOW, sumMirror / FRAME_WINDOW);
      out[c] = handDists[c] + poseSpatialWeight * poseDist;
    }
    return out;
  }

  // Generic Euclidean fallback for custom dimensions
  const out = new Float32Array(numClasses);
  for (let c = 0; c < numClasses; c++) {
    const base = c * featureDim;
    let sq = 0;
    for (let i = 0; i < featureDim; i++) {
      const d = centroids[base + i] - xFlat[i];
      sq += d * d;
    }
    out[c] = Math.sqrt(sq);
  }
  return out;
}

/** Run local KSL sign prediction using synced centroids with exact Python scoring parity. */
export function predictLocalLandmarks(
  landmarks: number[][][] | number[][] | Float32Array,
  weights: DecodedModelWeights
): Prediction {
  if (!weights || weights.numClasses === 0 || weights.labels.length === 0) {
    return {
      text: "model_unavailable",
      khmer_text: "",
      category: "",
      confidence: 0,
      model: "unloaded",
    };
  }

  const rawFlat = flattenLandmarks(landmarks);
  const x = adaptInputToModelDim(rawFlat, weights.featureDimension);
  if (!x) {
    return {
      text: "invalid_features",
      khmer_text: "",
      category: "",
      confidence: 0,
      model: "feature-mismatch",
    };
  }

  let maxAbs = 0;
  for (let i = 0; i < x.length; i++) {
    const v = Math.abs(x[i]);
    if (v > maxAbs) maxAbs = v;
  }
  if (maxAbs < 1e-3) {
    return {
      text: "waiting",
      khmer_text: "រង់ចាំ",
      category: "idle",
      confidence: 0,
      model: weights.modelVersion,
    };
  }

  const distances = computeClassDistancesFlat(
    x,
    weights.centroids,
    weights.numClasses,
    weights.featureDimension,
    weights.poseSpatialWeight
  );

  let bestIndex = 0;
  let minDist = distances[0];
  for (let i = 1; i < distances.length; i++) {
    if (distances[i] < minDist) {
      minDist = distances[i];
      bestIndex = i;
    }
  }

  const temp = weights.temperature > 0 ? weights.temperature : 0.35;
  const expNeg = new Float64Array(distances.length);
  let expSum = 0;
  for (let i = 0; i < distances.length; i++) {
    const delta = Math.max(0, Math.min(50, distances[i] - minDist));
    const val = Math.exp(-delta / temp);
    expNeg[i] = val;
    expSum += val;
  }
  const bestProb = expSum > 0 ? expNeg[bestIndex] / expSum : 0;
  const fitScale = weights.fitScale > 0 ? weights.fitScale : 3.2;
  const fitFactor = Math.max(0, Math.min(1, 1 - minDist / fitScale));
  let confidence = Math.round((0.4 * bestProb + 0.6 * fitFactor) * 1000) / 1000;
  confidence = Math.max(0.2, Math.min(weights.maxConfidence || 0.98, confidence));

  const labelKey = weights.labels[bestIndex];
  const fallbackEn = labelKey
    .replace(/_/g, " ")
    .replace(/^./, (ch) => ch.toUpperCase());
  const meta = weights.glossMetadata[labelKey] ?? {
    en: fallbackEn,
    kh: labelKey,
    category: "sign",
  };

  return {
    text: meta.en,
    khmer_text: meta.kh,
    category: meta.category,
    confidence,
    model: `${weights.modelVersion} (edge)`,
  };
}

let _memoryCachedPayload: ModelWeightsPayload | null = null;

function getStorage(): Storage | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function readStoredPayload(): ModelWeightsPayload | null {
  const storage = getStorage();
  if (storage) {
    try {
      const raw = storage.getItem(LOCAL_WEIGHTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ModelWeightsPayload;
        if (parsed && parsed.centroids_b64 && Array.isArray(parsed.labels)) {
          _memoryCachedPayload = parsed;
          return parsed;
        }
      }
    } catch {
      // Fall through to memory cache
    }
  }
  return _memoryCachedPayload;
}

export function saveCachedModelWeights(payload: ModelWeightsPayload): void {
  _memoryCachedPayload = payload;
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(LOCAL_WEIGHTS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearCachedModelWeights(): void {
  _memoryCachedPayload = null;
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(LOCAL_WEIGHTS_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function getCachedModelWeights(): DecodedModelWeights | null {
  const payload = readStoredPayload();
  if (!payload) return null;
  try {
    return decodeModelWeights(payload);
  } catch {
    return null;
  }
}

/**
 * Sync active model weights from `GET /api/v1/models/active/weights` using ETag revalidation.
 * Falls back cleanly to locally cached weights when offline or when the backend is unreachable.
 */
export async function syncActiveModelWeights(
  apiUrl: string,
  accessToken?: string,
  fetcher: typeof fetch = fetch,
  dtype: "float16" | "float32" = "float16"
): Promise<WeightSyncResult> {
  const cachedPayload = readStoredPayload();
  let cachedDecoded: DecodedModelWeights | null = null;
  if (cachedPayload) {
    try {
      cachedDecoded = decodeModelWeights(cachedPayload);
    } catch {
      cachedDecoded = null;
    }
  }

  const headers: Record<string, string> = {};
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  if (cachedPayload?.etag && cachedPayload.dtype === dtype) {
    headers["If-None-Match"] = cachedPayload.etag;
  }

  const url = `${apiUrl.replace(/\/$/, "")}/api/v1/models/active/weights?dtype=${encodeURIComponent(dtype)}`;

  try {
    const response = await fetcher(url, { method: "GET", headers });
    if (response.status === 304 && cachedDecoded) {
      return { weights: cachedDecoded, source: "not_modified" };
    }
    if (!response.ok) {
      return cachedDecoded
        ? { weights: cachedDecoded, source: "cache" }
        : { weights: null, source: "unavailable" };
    }
    const body = (await response.json()) as { data?: ModelWeightsPayload };
    const payload = body?.data;
    if (!payload || !payload.centroids_b64) {
      return cachedDecoded
        ? { weights: cachedDecoded, source: "cache" }
        : { weights: null, source: "unavailable" };
    }
    const headerEtag = response.headers?.get?.("etag");
    if (headerEtag && !payload.etag) {
      payload.etag = headerEtag;
    }
    saveCachedModelWeights(payload);
    return { weights: decodeModelWeights(payload), source: "network" };
  } catch {
    return cachedDecoded
      ? { weights: cachedDecoded, source: "cache" }
      : { weights: null, source: "unavailable" };
  }
}
