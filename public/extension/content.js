(() => {
  if (window.__SIGNMATE_CALL_EXTENSION_LOADED__) return;
  window.__SIGNMATE_CALL_EXTENSION_LOADED__ = true;

  let isCapturing = false;
  let intervalId = null;
  let apiUrl = "http://localhost:8000";
  let token = "";
  let decodedWeights = null;
  let wsPort = null;
  let directWs = null;
  let wsReady = false;
  let lastFrameSentAt = 0;
  let prevGrayscaleSample = null;
  let lastAcceptedText = null;
  let sawMotionStroke = false;
  const landmarkWindow = [];

  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(["signmateApiUrl", "signmateToken"], (res) => {
      if (res.signmateApiUrl) apiUrl = res.signmateApiUrl;
      if (res.signmateToken) token = res.signmateToken;
    });
    if (chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== "local") return;
        if (changes.signmateApiUrl) {
          apiUrl = changes.signmateApiUrl.newValue || "http://localhost:8000";
        }
        if (changes.signmateToken) {
          token = changes.signmateToken.newValue || "";
        }
      });
    }
  }

  const hostBar = document.createElement("div");
  hostBar.id = "signmate-meeting-caption-overlay";
  hostBar.style.cssText = [
    "position: fixed",
    "bottom: 84px",
    "left: 50%",
    "transform: translateX(-50%)",
    "z-index: 2147483647",
    "min-width: 360px",
    "max-width: 680px",
    "padding: 12px 18px",
    "border-radius: 18px",
    "background: rgba(8, 12, 24, 0.92)",
    "backdrop-filter: blur(12px)",
    "border: 1px solid rgba(16, 185, 129, 0.45)",
    "box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55)",
    "color: #f8fafc",
    "font-family: system-ui, -apple-system, sans-serif",
    "display: flex",
    "align-items: center",
    "justify-content: space-between",
    "gap: 14px",
    "transition: all 0.2s ease",
  ].join(";");

  hostBar.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;">
      <span id="sm-status-dot" style="width:10px;height:10px;border-radius:999px;background:#64748b;display:inline-block;"></span>
      <div>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#34d399;font-weight:700;">
          SignMate Live Call Captions · Edge AI & WS Stream
        </div>
        <div id="sm-caption-text" style="font-size:15px;font-weight:800;color:#ffffff;margin-top:2px;">
          Ready for video call sign translation
        </div>
        <div id="sm-caption-sub" style="font-size:11px;color:#94a3b8;">
          Click Start to translate camera or participant video feed
        </div>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:6px;">
      <button id="sm-toggle-btn" style="padding:6px 12px;border-radius:10px;border:none;background:#10b981;color:#022c22;font-weight:700;font-size:12px;cursor:pointer;">
        Start KSL
      </button>
    </div>
  `;

  document.body.appendChild(hostBar);

  const dotEl = hostBar.querySelector("#sm-status-dot");
  const mainTextEl = hostBar.querySelector("#sm-caption-text");
  const subTextEl = hostBar.querySelector("#sm-caption-sub");
  const toggleBtn = hostBar.querySelector("#sm-toggle-btn");

  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 240;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  // Lightweight motion-energy estimator on downsampled luma pixels to suppress phantom idle captions
  function computePixelMotionEnergy() {
    if (!ctx) return 0;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const sampleStep = 16;
    const sample = [];
    for (let y = 0; y < canvas.height; y += sampleStep) {
      for (let x = 0; x < canvas.width; x += sampleStep) {
        const idx = (y * canvas.width + x) * 4;
        const luma = 0.299 * img[idx] + 0.587 * img[idx + 1] + 0.114 * img[idx + 2];
        sample.push(luma / 255);
      }
    }
    if (!prevGrayscaleSample || prevGrayscaleSample.length !== sample.length) {
      prevGrayscaleSample = sample;
      return 0;
    }
    let diffSum = 0;
    for (let i = 0; i < sample.length; i++) {
      diffSum += Math.abs(sample[i] - prevGrayscaleSample[i]);
    }
    prevGrayscaleSample = sample;
    return diffSum / sample.length;
  }

  function updatePredictionUI(pred, transportLabel = "Edge AI") {
    const edgeHelper = window.SignMateEdgePredictor;
    if (!pred || (!pred.text && !pred.label)) return;
    if (edgeHelper && edgeHelper.isNonSigningPrediction(pred)) {
      return;
    }
    const conf = pred.confidence || 0;
    if (conf < 0.5) return;

    const labelEn = pred.text || pred.label;
    if (labelEn === lastAcceptedText && !sawMotionStroke) return;

    lastAcceptedText = labelEn;
    sawMotionStroke = false;
    const labelKh = pred.khmer_text || pred.khmer_label || labelEn;
    const confPct = Math.round(conf * 100);
    const latency = lastFrameSentAt ? Math.max(1, Math.round(performance.now() - lastFrameSentAt)) : 0;
    mainTextEl.textContent = `${labelKh} (${labelEn})`;
    subTextEl.textContent = `${transportLabel} · ${confPct}% confidence${latency ? ` · ${latency}ms` : ""}`;
  }

  async function syncEdgeWeights() {
    const edgeHelper = window.SignMateEdgePredictor;
    if (!edgeHelper) return null;

    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
      return new Promise((resolve) => {
        chrome.runtime.sendMessage(
          { action: "SYNC_WEIGHTS", apiUrl, token, dtype: "float16" },
          (response) => {
            if (!chrome.runtime.lastError && response?.success && response.weights) {
              try {
                decodedWeights = edgeHelper.decodeModelWeights(response.weights);
                resolve(decodedWeights);
                return;
              } catch {
                // Fall through
              }
            }
            resolve(decodedWeights);
          }
        );
      });
    }

    try {
      const headers = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(`${apiUrl.replace(/\/$/, "")}/api/v1/models/active/weights?dtype=float16`, {
        method: "GET",
        headers,
      });
      if (res.ok) {
        const body = await res.json();
        if (body?.data) {
          decodedWeights = edgeHelper.decodeModelWeights(body.data);
        }
      }
    } catch {
      // Ignore offline sync errors
    }
    return decodedWeights;
  }

  function disconnectStream() {
    wsReady = false;
    if (wsPort) {
      try {
        wsPort.postMessage({ type: "DISCONNECT" });
        wsPort.disconnect();
      } catch {
        // Ignore
      }
      wsPort = null;
    }
    if (directWs) {
      try {
        directWs.close();
      } catch {
        // Ignore
      }
      directWs = null;
    }
  }

  function connectStream() {
    disconnectStream();
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.connect) {
      try {
        wsPort = chrome.runtime.connect({ name: "signmate-ws-stream" });
        wsPort.onMessage.addListener((msg) => {
          if (msg.type === "WS_OPEN") {
            wsReady = true;
            subTextEl.textContent = "WS Stream connected · Watching for KSL gestures";
          } else if (msg.type === "PREDICTION" && msg.payload) {
            const pred = msg.payload?.data || msg.payload?.prediction;
            updatePredictionUI(pred, "WS Dynamic Stream");
          } else if (msg.type === "WS_ERROR") {
            wsReady = false;
            subTextEl.textContent = msg.error || "Stream reconnecting...";
          } else if (msg.type === "WS_CLOSE") {
            wsReady = false;
          }
        });
        wsPort.postMessage({ type: "CONNECT", apiUrl, token });
        return;
      } catch {
        wsPort = null;
      }
    }

    // Direct WebSocket fallback when running outside extension worker context
    try {
      const wsBase = apiUrl.replace(/\/$/, "").replace(/^https:/i, "wss:").replace(/^http:/i, "ws:");
      const params = new URLSearchParams({ mode: "dynamic" });
      if (token) params.set("token", token);
      directWs = new WebSocket(`${wsBase}/api/v1/predictions/stream?${params.toString()}`);
      directWs.onopen = () => {
        wsReady = true;
        subTextEl.textContent = "WS Stream connected · Watching for KSL gestures";
      };
      directWs.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const pred = payload?.data || payload?.prediction;
          updatePredictionUI(pred, "WS Dynamic Stream");
        } catch {
          // Ignore malformed frame responses
        }
      };
      directWs.onclose = () => {
        wsReady = false;
      };
    } catch {
      wsReady = false;
    }
  }

  async function captureAndPredictFrame() {
    if (!isCapturing || !ctx) return;
    const videos = Array.from(document.querySelectorAll("video")).filter(
      (v) => v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0
    );
    if (videos.length === 0) {
      subTextEl.textContent = "Waiting for active video stream in call...";
      return;
    }

    const targetVideo = videos[0];
    ctx.drawImage(targetVideo, 0, 0, canvas.width, canvas.height);

    // Track motion energy to unlock repeated signs on stroke->hold and ignore stationary frames
    const motionEnergy = computePixelMotionEnergy();
    if (motionEnergy >= 0.03) {
      sawMotionStroke = true;
    }

    // Path 1: On-device Edge AI inference when local MediaPipe HandLandmarker + weights are loaded
    const localLandmarker = window.__SIGNMATE_HAND_LANDMARKER__;
    const edgeHelper = window.SignMateEdgePredictor;
    if (localLandmarker && decodedWeights && edgeHelper) {
      try {
        lastFrameSentAt = performance.now();
        const detection = localLandmarker.detectForVideo(targetVideo, lastFrameSentAt);
        const hands = detection?.landmarks || [];
        if (hands.length === 0) return;

        const frame = Array.from({ length: 42 }, () => [0, 0, 0]);
        hands.forEach((pts, idx) => {
          const handName = (detection.handedness?.[idx]?.[0]?.categoryName || "").toLowerCase();
          const offset = handName === "left" ? 0 : 21;
          for (let j = 0; j < Math.min(21, pts.length); j++) {
            frame[offset + j] = [pts[j].x, pts[j].y, pts[j].z];
          }
        });
        landmarkWindow.push(frame);
        if (landmarkWindow.length > 30) landmarkWindow.shift();

        // Resample rolling window to 30 frames
        const seq = Array.from({ length: 30 }, (_, i) => {
          const srcIdx = Math.min(
            landmarkWindow.length - 1,
            Math.round((i / 29) * (landmarkWindow.length - 1))
          );
          return landmarkWindow[srcIdx];
        });
        const localPred = edgeHelper.predictLocalLandmarks(seq, decodedWeights);
        updatePredictionUI(localPred, "Edge AI (Local)");
        return;
      } catch {
        // Fall through to persistent WebSocket stream
      }
    }

    // Path 2: Persistent WebSocket binary frame stream (/api/v1/predictions/stream?mode=dynamic)
    // Skip completely static frames to prevent phantom captions and conserve bandwidth
    if (motionEnergy < 0.004 && !sawMotionStroke) {
      return;
    }
    if (!wsReady) {
      connectStream();
      return;
    }

    canvas.toBlob(
      async (blob) => {
        if (!blob || !isCapturing) return;
        const buf = await blob.arrayBuffer();
        lastFrameSentAt = performance.now();
        if (wsPort && wsReady) {
          wsPort.postMessage({ type: "FRAME", bytes: Array.from(new Uint8Array(buf)) });
        } else if (directWs && directWs.readyState === WebSocket.OPEN) {
          directWs.send(buf);
        }
      },
      "image/jpeg",
      0.72
    );
  }

  toggleBtn.addEventListener("click", () => {
    isCapturing = !isCapturing;
    if (isCapturing) {
      dotEl.style.background = "#10b981";
      dotEl.style.boxShadow = "0 0 10px #10b981";
      toggleBtn.textContent = "Pause";
      toggleBtn.style.background = "#f59e0b";
      mainTextEl.textContent = "Listening for KSL gestures...";
      subTextEl.textContent = "Syncing Edge AI weights & connecting live stream...";
      prevGrayscaleSample = null;
      lastAcceptedText = null;
      sawMotionStroke = false;
      landmarkWindow.length = 0;

      void syncEdgeWeights();
      connectStream();
      intervalId = window.setInterval(captureAndPredictFrame, 120);
    } else {
      dotEl.style.background = "#64748b";
      dotEl.style.boxShadow = "none";
      toggleBtn.textContent = "Start KSL";
      toggleBtn.style.background = "#10b981";
      subTextEl.textContent = "Paused";
      if (intervalId) window.clearInterval(intervalId);
      disconnectStream();
    }
  });
})();
