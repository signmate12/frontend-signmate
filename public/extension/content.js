(() => {
  if (window.__SIGNMATE_CALL_EXTENSION_LOADED__) return;
  window.__SIGNMATE_CALL_EXTENSION_LOADED__ = true;

  let isCapturing = false;
  let intervalId = null;
  let apiUrl = "http://localhost:8000";
  let token = "";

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
          SignMate Live Call Captions · KSL AI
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
  const ctx = canvas.getContext("2d");

  function updatePredictionUI(pred) {
    if (pred && (pred.text || pred.label)) {
      const labelEn = pred.text || pred.label;
      const labelKh = pred.khmer_text || pred.khmer_label || labelEn;
      const conf = Math.round((pred.confidence || 0) * 100);
      mainTextEl.textContent = `${labelKh} (${labelEn})`;
      subTextEl.textContent = `EMA Stabilized · ${conf}% confidence · Live Call Feed`;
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
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);

    // Try background worker message first (bypasses mixed-content and page CORS)
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
      try {
        chrome.runtime.sendMessage(
          { action: "PREDICT_FRAME", dataUrl, apiUrl, token },
          (response) => {
            if (chrome.runtime.lastError) {
              subTextEl.textContent = chrome.runtime.lastError.message || "Extension worker error";
              return;
            }
            if (!response || !response.success) {
              subTextEl.textContent = response?.error || "Prediction request failed";
              return;
            }
            if (response.data) {
              const payload = response.data;
              const pred = payload?.data || payload?.prediction;
              updatePredictionUI(pred);
            }
          }
        );
        return;
      } catch (_e) {
        // Fallback to direct fetch below
      }
    }

    // Direct fetch fallback
    canvas.toBlob(
      async (blob) => {
        if (!blob) return;
        const formData = new FormData();
        formData.append("file", blob, "call-frame.jpg");
        const headers = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        try {
          const response = await fetch(`${apiUrl.replace(/\/$/, "")}/api/v1/predictions/image`, {
            method: "POST",
            headers,
            body: formData,
          });
          if (!response.ok) return;
          const payload = await response.json();
          const pred = payload?.data || payload?.prediction;
          updatePredictionUI(pred);
        } catch (_err) {
          // Ignore transient network errors during live stream
        }
      },
      "image/jpeg",
      0.8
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
      subTextEl.textContent = "Streaming video call frames to SignMate AI";
      intervalId = window.setInterval(captureAndPredictFrame, 900);
    } else {
      dotEl.style.background = "#64748b";
      dotEl.style.boxShadow = "none";
      toggleBtn.textContent = "Start KSL";
      toggleBtn.style.background = "#10b981";
      subTextEl.textContent = "Paused";
      if (intervalId) window.clearInterval(intervalId);
    }
  });
})();
