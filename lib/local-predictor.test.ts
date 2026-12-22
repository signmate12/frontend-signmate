import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  FEATURE_DIM_V1,
  FEATURE_DIM_V2,
  adaptInputToModelDim,
  clearCachedModelWeights,
  computeClassDistancesFlat,
  decodeModelWeights,
  float16ToFloat32,
  getCachedModelWeights,
  predictLocalLandmarks,
  syncActiveModelWeights,
  type DecodedModelWeights,
  type ModelWeightsPayload,
} from "./local-predictor";

function makeHand(seedOffset: number): number[][] {
  const h: number[][] = [];
  for (let j = 0; j < 21; j++) {
    h.push([
      Math.fround(0.2 + 0.015 * j + 0.03 * Math.sin(j + seedOffset)),
      Math.fround(0.3 + 0.012 * j + 0.02 * Math.cos(j * 0.7 + seedOffset)),
      Math.fround(-0.05 + 0.004 * j),
    ]);
  }
  return h;
}

function makeEmptyHand(): number[][] {
  return Array.from({ length: 21 }, () => [0, 0, 0]);
}

function buildParityFixtures() {
  const c0: number[][][] = [];
  const c1: number[][][] = [];
  const c2: number[][][] = [];

  for (let t = 0; t < 30; t++) {
    c0.push([...makeEmptyHand(), ...makeHand(0.1 + t * 0.02)]);
    c1.push([...makeHand(2.0 + t * 0.03), ...makeEmptyHand()]);
    c2.push([...makeHand(4.0 + t * 0.01), ...makeHand(5.5 + t * 0.015)]);
  }

  const flattenSeq = (seq: number[][][]) => {
    const arr = new Float32Array(FEATURE_DIM_V1);
    let idx = 0;
    for (let t = 0; t < 30; t++) {
      for (let j = 0; j < 42; j++) {
        arr[idx++] = seq[t][j][0];
        arr[idx++] = seq[t][j][1];
        arr[idx++] = seq[t][j][2];
      }
    }
    return arr;
  };

  const c0Flat = flattenSeq(c0);
  const c1Flat = flattenSeq(c1);
  const c2Flat = flattenSeq(c2);

  const centroidsV1 = new Float32Array(3 * FEATURE_DIM_V1);
  centroidsV1.set(c0Flat, 0);
  centroidsV1.set(c1Flat, FEATURE_DIM_V1);
  centroidsV1.set(c2Flat, 2 * FEATURE_DIM_V1);

  const centroidsV2 = new Float32Array(3 * FEATURE_DIM_V2);
  centroidsV2.set(adaptInputToModelDim(c0Flat, FEATURE_DIM_V2)!, 0);
  centroidsV2.set(adaptInputToModelDim(c1Flat, FEATURE_DIM_V2)!, FEATURE_DIM_V2);
  centroidsV2.set(adaptInputToModelDim(c2Flat, FEATURE_DIM_V2)!, 2 * FEATURE_DIM_V2);

  const glossMetadata = {
    hello: { en: "Hello", kh: "សួស្តី", category: "greetings" },
    thank_you: { en: "Thank you", kh: "អរគុណ", category: "greetings" },
    family: { en: "Family", kh: "គ្រួសារ", category: "people_family" },
  };

  const weightsV1: DecodedModelWeights = {
    modelVersion: "parity-v1",
    featureSchema: "hands_126_v1",
    featureDimension: FEATURE_DIM_V1,
    frameWindow: 30,
    numClasses: 3,
    dtype: "float32",
    temperature: 0.35,
    minConfidence: 0.5,
    maxConfidence: 0.98,
    fitScale: 3.2,
    poseSpatialWeight: 0.35,
    labels: ["hello", "thank_you", "family"],
    glossMetadata,
    centroids: centroidsV1,
    etag: '"v1-etag"',
  };

  const weightsV2: DecodedModelWeights = {
    ...weightsV1,
    modelVersion: "parity-v2",
    featureSchema: "hands_pose_135_v2",
    featureDimension: FEATURE_DIM_V2,
    centroids: centroidsV2,
    etag: '"v2-etag"',
  };

  // Query A: right hand perturbed from c0
  const qRight = c0.map((frame, t) =>
    frame.map((pt, j) => {
      if (j < 21) return [...pt];
      const hj = j - 21;
      return [
        Math.fround(pt[0] + Math.fround(0.01 * Math.sin(hj * 0.5 + t * 0.1))),
        Math.fround(pt[1] + Math.fround(0.015 * Math.cos(hj * 0.3 + t * 0.1))),
        pt[2],
      ];
    })
  );

  // Query B: right hand mirrored version of c1 (left-only centroid)
  const qMirror = c1.map((frame) => [
    ...makeEmptyHand(),
    ...frame.slice(0, 21).map((pt) => [Math.fround(1.0 - pt[0]), pt[1], pt[2]]),
  ]);

  // Query C: bimanual perturbed from c2
  const qBoth = c2.map((frame, t) =>
    frame.map((pt, j) => [
      pt[0],
      Math.fround(pt[1] + Math.fround(0.02 * Math.sin(j * 0.25 + t * 0.05))),
      pt[2],
    ])
  );

  return { weightsV1, weightsV2, qRight, qMirror, qBoth };
}

function encodeFloat32Base64(arr: Float32Array): string {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  return Buffer.from(bytes).toString("base64");
}

function encodeFloat16Base64(values: number[]): string {
  // Minimal IEEE-754 float32 -> float16 encoder for test payloads
  const buf = new ArrayBuffer(values.length * 2);
  const view = new DataView(buf);
  const f32 = new Float32Array(1);
  const u32 = new Uint32Array(f32.buffer);

  for (let i = 0; i < values.length; i++) {
    f32[0] = values[i];
    const bits = u32[0];
    const sign = (bits >>> 16) & 0x8000;
    const exp = ((bits >>> 23) & 0xff) - 127 + 15;
    const mant = bits & 0x007fffff;
    let half = sign;
    if (exp >= 31) {
      half |= 0x7c00;
    } else if (exp > 0) {
      half |= (exp << 10) | (mant >>> 13);
    }
    view.setUint16(i * 2, half, true);
  }
  return Buffer.from(buf).toString("base64");
}

describe("local-predictor Python parity (< 1e-5 tolerance)", () => {
  const fixtures = buildParityFixtures();

  it("matches Python predictor.py on single-hand right query (Case A)", () => {
    const res = predictLocalLandmarks(fixtures.qRight, fixtures.weightsV1);
    expect(res.text).toBe("Hello");
    expect(res.khmer_text).toBe("សួស្តី");
    expect(Math.abs(res.confidence - 0.81)).toBeLessThan(1e-5);

    const flat = Float32Array.from(fixtures.qRight.flat(2));
    const dists = computeClassDistancesFlat(flat, fixtures.weightsV1.centroids, 3, FEATURE_DIM_V1);
    expect(Math.abs(dists[0] - 0.7320507168769836)).toBeLessThan(1e-5);
    expect(Math.abs(dists[1] - 1.9777494668960571)).toBeLessThan(1e-5);
    expect(Math.abs(dists[2] - 1.4640356302261353)).toBeLessThan(1e-5);
  });

  it("matches Python predictor.py on mirrored single-hand chirality (Case B)", () => {
    const res = predictLocalLandmarks(fixtures.qMirror, fixtures.weightsV1);
    expect(res.text).toBe("Thank you");
    expect(res.khmer_text).toBe("អរគុណ");
    expect(Math.abs(res.confidence - 0.98)).toBeLessThan(1e-5);

    const flat = Float32Array.from(fixtures.qMirror.flat(2));
    const dists = computeClassDistancesFlat(flat, fixtures.weightsV1.centroids, 3, FEATURE_DIM_V1);
    expect(Math.abs(dists[0] - 2.0249173641204834)).toBeLessThan(1e-5);
    expect(Math.abs(dists[1] - 1.0325239827579935e-6)).toBeLessThan(1e-5);
    expect(Math.abs(dists[2] - 2.1629819869995117)).toBeLessThan(1e-5);
  });

  it("matches Python predictor.py on bimanual two-hand query (Case C)", () => {
    const res = predictLocalLandmarks(fixtures.qBoth, fixtures.weightsV1);
    expect(res.text).toBe("Family");
    expect(res.khmer_text).toBe("គ្រួសារ");
    expect(Math.abs(res.confidence - 0.885)).toBeLessThan(1e-5);

    const flat = Float32Array.from(fixtures.qBoth.flat(2));
    const dists = computeClassDistancesFlat(flat, fixtures.weightsV1.centroids, 3, FEATURE_DIM_V1);
    expect(Math.abs(dists[0] - 5.532268047332764)).toBeLessThan(1e-5);
    expect(Math.abs(dists[1] - 5.426621437072754)).toBeLessThan(1e-5);
    expect(Math.abs(dists[2] - 0.6109468936920166)).toBeLessThan(1e-5);
  });

  it("matches Python predictor.py on hands_pose_135_v2 bimanual and single-hand queries (Cases D & E)", () => {
    const resD = predictLocalLandmarks(fixtures.qBoth, fixtures.weightsV2);
    expect(resD.text).toBe("Family");
    expect(Math.abs(resD.confidence - 0.88)).toBeLessThan(1e-5);

    const adaptedD = adaptInputToModelDim(Float32Array.from(fixtures.qBoth.flat(2)), FEATURE_DIM_V2)!;
    const distsD = computeClassDistancesFlat(adaptedD, fixtures.weightsV2.centroids, 3, FEATURE_DIM_V2, 0.35);
    expect(Math.abs(distsD[0] - 6.154739856719971)).toBeLessThan(1e-5);
    expect(Math.abs(distsD[1] - 6.035051345825195)).toBeLessThan(1e-5);
    expect(Math.abs(distsD[2] - 0.6392678022384644)).toBeLessThan(1e-5);

    const resE = predictLocalLandmarks(fixtures.qRight, fixtures.weightsV2);
    expect(resE.text).toBe("Hello");
    expect(Math.abs(resE.confidence - 0.851)).toBeLessThan(1e-5);

    const adaptedE = adaptInputToModelDim(Float32Array.from(fixtures.qRight.flat(2)), FEATURE_DIM_V2)!;
    const distsE = computeClassDistancesFlat(adaptedE, fixtures.weightsV2.centroids, 3, FEATURE_DIM_V2, 0.35);
    expect(Math.abs(distsE[0] - 0.7466530203819275)).toBeLessThan(1e-5);
    expect(Math.abs(distsE[1] - 2.8135626316070557)).toBeLessThan(1e-5);
    expect(Math.abs(distsE[2] - 2.0987331867218018)).toBeLessThan(1e-5);
  });

  it("returns waiting/idle for zeroed empty frames", () => {
    const empty = new Float32Array(FEATURE_DIM_V1);
    const res = predictLocalLandmarks(empty, fixtures.weightsV1);
    expect(res.text).toBe("waiting");
    expect(res.khmer_text).toBe("រង់ចាំ");
    expect(res.category).toBe("idle");
    expect(res.confidence).toBe(0);
  });
});

describe("float16 decoding and ETag weight sync caching", () => {
  beforeEach(() => {
    clearCachedModelWeights();
  });

  it("decodes IEEE 754 float16 special values and quantized weights accurately", () => {
    expect(float16ToFloat32(0x0000)).toBe(0);
    expect(float16ToFloat32(0x3c00)).toBe(1.0);
    expect(float16ToFloat32(0xbc00)).toBe(-1.0);
    expect(float16ToFloat32(0x3800)).toBe(0.5);

    const payload: ModelWeightsPayload = {
      model_version: "f16-demo",
      feature_schema: "hands_126_v1",
      feature_dimension: 4,
      frame_window: 30,
      num_classes: 1,
      dtype: "float16",
      temperature: 0.35,
      min_confidence: 0.5,
      max_confidence: 0.98,
      labels: ["hello"],
      gloss_metadata: { hello: { en: "Hello", kh: "សួស្តី", category: "greetings" } },
      centroids_b64: encodeFloat16Base64([0.25, -0.5, 1.0, 0.0]),
      etag: '"f16-1"',
    };
    const decoded = decodeModelWeights(payload);
    expect(decoded.centroids[0]).toBeCloseTo(0.25, 3);
    expect(decoded.centroids[1]).toBeCloseTo(-0.5, 3);
    expect(decoded.centroids[2]).toBeCloseTo(1.0, 3);
    expect(decoded.centroids[3]).toBeCloseTo(0.0, 3);
  });

  it("caches weights locally, revalidates with If-None-Match (304), and falls back offline", async () => {
    const arr = new Float32Array([0.1, 0.2, 0.3, 0.4]);
    const payload: ModelWeightsPayload = {
      model_version: "sync-v1",
      feature_schema: "hands_126_v1",
      feature_dimension: 4,
      frame_window: 30,
      num_classes: 1,
      dtype: "float32",
      temperature: 0.35,
      min_confidence: 0.5,
      max_confidence: 0.98,
      labels: ["hello"],
      gloss_metadata: { hello: { en: "Hello", kh: "សួស្តី", category: "greetings" } },
      centroids_b64: encodeFloat32Base64(arr),
      etag: '"etag-abc"',
    };

    const fetchMock = vi
      .fn()
      // 1st call: 200 OK
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ etag: '"etag-abc"' }),
        json: async () => ({ success: true, data: payload }),
      })
      // 2nd call: 304 Not Modified
      .mockResolvedValueOnce({
        ok: false,
        status: 304,
        headers: new Headers({ etag: '"etag-abc"' }),
      })
      // 3rd call: offline network error
      .mockRejectedValueOnce(new Error("Failed to fetch"));

    const first = await syncActiveModelWeights(
      "http://localhost:8000",
      "tok-1",
      fetchMock as unknown as typeof fetch,
      "float32"
    );
    expect(first.source).toBe("network");
    expect(first.weights?.modelVersion).toBe("sync-v1");
    expect(getCachedModelWeights()?.etag).toBe('"etag-abc"');

    const second = await syncActiveModelWeights(
      "http://localhost:8000",
      "tok-1",
      fetchMock as unknown as typeof fetch,
      "float32"
    );
    expect(second.source).toBe("not_modified");
    expect(fetchMock.mock.calls[1][1].headers["If-None-Match"]).toBe('"etag-abc"');

    const offline = await syncActiveModelWeights(
      "http://localhost:8000",
      "tok-1",
      fetchMock as unknown as typeof fetch,
      "float32"
    );
    expect(offline.source).toBe("cache");
    expect(offline.weights?.modelVersion).toBe("sync-v1");
  });
});
