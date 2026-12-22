// Standalone Edge AI Predictor & Velocity Boundary Gate for SignMate Chrome Extension (MV3)
(() => {
  if (typeof window === "undefined") return;

  const FRAME_WINDOW = 30;
  const HAND_FRAME_DIM = 126;
  const POSE_SPATIAL_DIM = 9;
  const V2_FRAME_DIM = 135;
  const FEATURE_DIM_V1 = FRAME_WINDOW * HAND_FRAME_DIM;
  const FEATURE_DIM_V2 = FRAME_WINDOW * V2_FRAME_DIM;
  const DEFAULT_LEFT_SHOULDER = [0.35, 0.72, 0.0];
  const DEFAULT_RIGHT_SHOULDER = [0.65, 0.72, 0.0];
  const MOTION_KEYPOINTS = [0, 4, 8, 12, 16, 20, 21, 25, 29, 33, 37, 41];
  const SUPPRESSED_LABELS = new Set([
    "waiting",
    "non_signing",
    "not signing",
    "background",
    "model_unavailable",
    "invalid_features",
    "unsupported_static_model",
  ]);

  function float16ToFloat32(half) {
    const sign = (half & 0x8000) !== 0 ? -1 : 1;
    const exp = (half >> 10) & 0x1f;
    const frac = half & 0x03ff;
    if (exp === 0) {
      if (frac === 0) return sign === -1 ? -0 : 0;
      return sign * Math.pow(2, -14) * (frac / 1024);
    }
    if (exp === 0x1f) return frac === 0 ? sign * Infinity : NaN;
    return sign * Math.pow(2, exp - 15) * (1 + frac / 1024);
  }

  function decodeCentroidsBase64(b64, dtype, expectedCount) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    if (dtype === "float16") {
      const count = Math.floor(bytes.byteLength / 2);
      if (expectedCount && count !== expectedCount) {
        throw new Error(`Centroid count mismatch: expected ${expectedCount}, got ${count}`);
      }
      const out = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        out[i] = float16ToFloat32(view.getUint16(i * 2, true));
      }
      return out;
    }

    const count = Math.floor(bytes.byteLength / 4);
    if (expectedCount && count !== expectedCount) {
      throw new Error(`Centroid count mismatch: expected ${expectedCount}, got ${count}`);
    }
    const out = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      out[i] = view.getFloat32(i * 4, true);
    }
    return out;
  }

  function decodeModelWeights(payload) {
    const expected = payload.num_classes * payload.feature_dimension;
    return {
      modelVersion: payload.model_version,
      featureSchema: payload.feature_schema,
      featureDimension: payload.feature_dimension,
      frameWindow: payload.frame_window || FRAME_WINDOW,
      numClasses: payload.num_classes,
      dtype: payload.dtype || "float16",
      temperature: payload.temperature ?? 0.35,
      minConfidence: payload.min_confidence ?? 0.5,
      maxConfidence: payload.max_confidence ?? 0.98,
      fitScale: payload.fit_scale ?? 3.2,
      poseSpatialWeight: payload.pose_spatial_weight ?? 0.35,
      labels: [...payload.labels],
      glossMetadata: { ...(payload.gloss_metadata || {}) },
      centroids: decodeCentroidsBase64(payload.centroids_b64, payload.dtype || "float16", expected),
      etag: payload.etag || "",
    };
  }

  function normalizeHand63(src, srcOffset, dst, dstOffset) {
    const wx = src[srcOffset];
    const wy = src[srcOffset + 1];
    const wz = src[srcOffset + 2];
    const mx = src[srcOffset + 27] - wx;
    const my = src[srcOffset + 28] - wy;
    const mz = src[srcOffset + 29] - wz;
    let scale = Math.hypot(mx, my, mz);
    if (scale < 1e-4) scale = 1.0;
    const inv = 1.0 / scale;
    for (let j = 0; j < 21; j++) {
      const b = j * 3;
      dst[dstOffset + b] = (src[srcOffset + b] - wx) * inv;
      dst[dstOffset + b + 1] = (src[srcOffset + b + 1] - wy) * inv;
      dst[dstOffset + b + 2] = (src[srcOffset + b + 2] - wz) * inv;
    }
  }

  function maxAbsHand(arr, baseOffset, frameStride, handOffset) {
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

  function adaptInputToModelDim(flat, targetDim) {
    if (flat.length === targetDim) return flat;
    if (flat.length === FEATURE_DIM_V1 && targetDim === FEATURE_DIM_V2) {
      const out = new Float32Array(FEATURE_DIM_V2);
      const shMidX = 0.5 * (DEFAULT_LEFT_SHOULDER[0] + DEFAULT_RIGHT_SHOULDER[0]);
      const shMidY = 0.5 * (DEFAULT_LEFT_SHOULDER[1] + DEFAULT_RIGHT_SHOULDER[1]);
      const shMidZ = 0.5 * (DEFAULT_LEFT_SHOULDER[2] + DEFAULT_RIGHT_SHOULDER[2]);
      const shWidth = 0.3;
      for (let t = 0; t < FRAME_WINDOW; t++) {
        const s = t * HAND_FRAME_DIM;
        const d = t * V2_FRAME_DIM;
        out.set(flat.subarray(s, s + HAND_FRAME_DIM), d);
        let maxL = 0;
        let maxR = 0;
        for (let i = 0; i < 63; i++) maxL = Math.max(maxL, Math.abs(flat[s + i]));
        for (let i = 63; i < 126; i++) maxR = Math.max(maxR, Math.abs(flat[s + i]));
        const hasL = maxL > 1e-3;
        const hasR = maxR > 1e-3;
        if (hasL) {
          out[d + 126] = (flat[s] - shMidX) / shWidth;
          out[d + 127] = (flat[s + 1] - shMidY) / shWidth;
          out[d + 128] = (flat[s + 2] - shMidZ) / shWidth;
        }
        if (hasR) {
          out[d + 129] = (flat[s + 63] - shMidX) / shWidth;
          out[d + 130] = (flat[s + 64] - shMidY) / shWidth;
          out[d + 131] = (flat[s + 65] - shMidZ) / shWidth;
        }
        if (hasL && hasR) {
          out[d + 132] = (flat[s + 63] - flat[s]) / shWidth;
          out[d + 133] = (flat[s + 64] - flat[s + 1]) / shWidth;
          out[d + 134] = (flat[s + 65] - flat[s + 2]) / shWidth;
        }
      }
      return out;
    }
    if (flat.length === FEATURE_DIM_V2 && targetDim === FEATURE_DIM_V1) {
      const out = new Float32Array(FEATURE_DIM_V1);
      for (let t = 0; t < FRAME_WINDOW; t++) {
        out.set(flat.subarray(t * V2_FRAME_DIM, t * V2_FRAME_DIM + HAND_FRAME_DIM), t * HAND_FRAME_DIM);
      }
      return out;
    }
    return null;
  }

  function computeHandDists(x, centroids, numClasses, frameStride) {
    const hasLeft = maxAbsHand(x, 0, frameStride, 0) > 1e-3;
    const hasRight = maxAbsHand(x, 0, frameStride, 63) > 1e-3;
    const classStride = FRAME_WINDOW * frameStride;
    const distances = new Float32Array(numClasses);
    const cLeft = new Float32Array(FRAME_WINDOW * 63);
    const cRight = new Float32Array(FRAME_WINDOW * 63);

    if ((hasRight && !hasLeft) || (hasLeft && !hasRight)) {
      const activeOff = hasRight ? 63 : 0;
      const xNorm = new Float32Array(FRAME_WINDOW * 63);
      const xMirror = new Float32Array(FRAME_WINDOW * 63);
      for (let t = 0; t < FRAME_WINDOW; t++) {
        normalizeHand63(x, t * frameStride + activeOff, xNorm, t * 63);
        for (let j = 0; j < 21; j++) {
          const idx = t * 63 + j * 3;
          xMirror[idx] = -xNorm[idx];
          xMirror[idx + 1] = xNorm[idx + 1];
          xMirror[idx + 2] = xNorm[idx + 2];
        }
      }
      for (let c = 0; c < numClasses; c++) {
        const cBase = c * classStride;
        const cHasL = maxAbsHand(centroids, cBase, frameStride, 0) > 1e-3;
        const cHasR = maxAbsHand(centroids, cBase, frameStride, 63) > 1e-3;
        for (let t = 0; t < FRAME_WINDOW; t++) {
          normalizeHand63(centroids, cBase + t * frameStride, cLeft, t * 63);
          normalizeHand63(centroids, cBase + t * frameStride + 63, cRight, t * 63);
        }
        let sLD = 0, sLM = 0, sRD = 0, sRM = 0;
        for (let t = 0; t < FRAME_WINDOW; t++) {
          const off = t * 63;
          let qLD = 0, qLM = 0, qRD = 0, qRM = 0;
          for (let i = 0; i < 63; i++) {
            const xn = xNorm[off + i], xm = xMirror[off + i];
            const cl = cLeft[off + i], cr = cRight[off + i];
            const a = xn - cl, b = xm - cl, d = xn - cr, e = xm - cr;
            qLD += a * a; qLM += b * b; qRD += d * d; qRM += e * e;
          }
          sLD += Math.sqrt(qLD); sLM += Math.sqrt(qLM);
          sRD += Math.sqrt(qRD); sRM += Math.sqrt(qRM);
        }
        const dL = Math.min(sLD / FRAME_WINDOW, sLM / FRAME_WINDOW);
        const dR = Math.min(sRD / FRAME_WINDOW, sRM / FRAME_WINDOW);
        distances[c] = Math.min(cHasL || !cHasR ? dL : Infinity, cHasR || !cHasL ? dR : Infinity);
      }
      return distances;
    }

    const xL = new Float32Array(FRAME_WINDOW * 63);
    const xR = new Float32Array(FRAME_WINDOW * 63);
    for (let t = 0; t < FRAME_WINDOW; t++) {
      normalizeHand63(x, t * frameStride, xL, t * 63);
      normalizeHand63(x, t * frameStride + 63, xR, t * 63);
    }
    for (let c = 0; c < numClasses; c++) {
      const cBase = c * classStride;
      for (let t = 0; t < FRAME_WINDOW; t++) {
        normalizeHand63(centroids, cBase + t * frameStride, cLeft, t * 63);
        normalizeHand63(centroids, cBase + t * frameStride + 63, cRight, t * 63);
      }
      let sum = 0;
      for (let t = 0; t < FRAME_WINDOW; t++) {
        const off = t * 63;
        let sq = 0;
        for (let i = 0; i < 63; i++) {
          const dl = xL[off + i] - cLeft[off + i];
          const dr = xR[off + i] - cRight[off + i];
          sq += dl * dl + dr * dr;
        }
        sum += Math.sqrt(sq);
      }
      distances[c] = sum / FRAME_WINDOW;
    }
    return distances;
  }

  function predictLocalLandmarks(flatOrNested, weights) {
    if (!weights || !weights.numClasses) {
      return { text: "model_unavailable", khmer_text: "", category: "idle", confidence: 0, model: "unloaded" };
    }
    const flat = flatOrNested instanceof Float32Array ? flatOrNested : Float32Array.from(flatOrNested.flat(2));
    const x = adaptInputToModelDim(flat, weights.featureDimension);
    if (!x) {
      return { text: "invalid_features", khmer_text: "", category: "idle", confidence: 0, model: "feature-mismatch" };
    }
    let maxAbs = 0;
    for (let i = 0; i < x.length; i++) maxAbs = Math.max(maxAbs, Math.abs(x[i]));
    if (maxAbs < 1e-3) {
      return { text: "waiting", khmer_text: "រង់ចាំ", category: "idle", confidence: 0, model: weights.modelVersion };
    }

    let distances;
    if (weights.featureDimension === FEATURE_DIM_V2) {
      const handDists = computeHandDists(x, weights.centroids, weights.numClasses, V2_FRAME_DIM);
      const classStride = FRAME_WINDOW * V2_FRAME_DIM;
      distances = new Float32Array(weights.numClasses);
      for (let c = 0; c < weights.numClasses; c++) {
        const cBase = c * classStride;
        let sD = 0, sM = 0;
        for (let t = 0; t < FRAME_WINDOW; t++) {
          const xOff = t * V2_FRAME_DIM + HAND_FRAME_DIM;
          const cOff = cBase + t * V2_FRAME_DIM + HAND_FRAME_DIM;
          let qD = 0, qM = 0;
          for (let p = 0; p < POSE_SPATIAL_DIM; p++) {
            const xp = x[xOff + p], cp = weights.centroids[cOff + p];
            const xm = p === 0 || p === 3 || p === 6 ? -xp : xp;
            const d1 = xp - cp, d2 = xm - cp;
            qD += d1 * d1; qM += d2 * d2;
          }
          sD += Math.sqrt(qD); sM += Math.sqrt(qM);
        }
        distances[c] = handDists[c] + (weights.poseSpatialWeight ?? 0.35) * Math.min(sD / FRAME_WINDOW, sM / FRAME_WINDOW);
      }
    } else {
      distances = computeHandDists(x, weights.centroids, weights.numClasses, HAND_FRAME_DIM);
    }

    let bestIndex = 0;
    let minDist = distances[0];
    for (let i = 1; i < distances.length; i++) {
      if (distances[i] < minDist) {
        minDist = distances[i];
        bestIndex = i;
      }
    }

    const temp = weights.temperature || 0.35;
    const expNeg = new Float64Array(distances.length);
    let expSum = 0;
    for (let i = 0; i < distances.length; i++) {
      const val = Math.exp(-Math.max(0, Math.min(50, distances[i] - minDist)) / temp);
      expNeg[i] = val;
      expSum += val;
    }
    const prob = expSum > 0 ? expNeg[bestIndex] / expSum : 0;
    const fit = Math.max(0, Math.min(1, 1 - minDist / (weights.fitScale || 3.2)));
    let confidence = Math.round((0.4 * prob + 0.6 * fit) * 1000) / 1000;
    confidence = Math.max(0.2, Math.min(weights.maxConfidence || 0.98, confidence));

    const labelKey = weights.labels[bestIndex];
    const meta = weights.glossMetadata[labelKey] || {
      en: labelKey.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()),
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

  function isNonSigningPrediction(pred) {
    if (!pred) return true;
    const normalized = String(pred.text || pred.label || "").trim().toLowerCase();
    return pred.category === "idle" || SUPPRESSED_LABELS.has(normalized);
  }

  function computeFrameMotionEnergy(prevFrame, currFrame) {
    if (!prevFrame || !currFrame) return 0;
    let total = 0;
    let active = 0;
    for (const idx of MOTION_KEYPOINTS) {
      const p0 = prevFrame[idx];
      const p1 = currFrame[idx];
      if (!p0 || !p1) continue;
      if (Math.abs(p0[0]) + Math.abs(p0[1]) + Math.abs(p0[2]) < 1e-3) continue;
      if (Math.abs(p1[0]) + Math.abs(p1[1]) + Math.abs(p1[2]) < 1e-3) continue;
      total += Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      active += 1;
    }
    return active > 0 ? total / active : 0;
  }

  window.SignMateEdgePredictor = {
    decodeModelWeights,
    predictLocalLandmarks,
    isNonSigningPrediction,
    computeFrameMotionEnergy,
  };
})();
