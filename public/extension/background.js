// Background Service Worker for SignMate Video Call Extension (Manifest V3)
// Syncs active model weights via ETag and bridges persistent WebSocket streaming
// (/api/v1/predictions/stream?mode=dynamic) with zero HTTP /predictions/image polling.

const WEIGHTS_STORAGE_KEY = "signmateEdgeWeights";

chrome.runtime.onInstalled.addListener(() => {
  console.log("SignMate Video Call Extension v1.3.0 installed (Edge AI + WebSocket Stream).");
});

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.action === "SYNC_WEIGHTS") {
    handleSyncWeights(request)
      .then((result) => sendResponse({ success: true, ...result }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function getStoredWeights() {
  return new Promise((resolve) => {
    if (!chrome.storage || !chrome.storage.local) return resolve(null);
    chrome.storage.local.get([WEIGHTS_STORAGE_KEY], (res) => {
      resolve(res[WEIGHTS_STORAGE_KEY] || null);
    });
  });
}

async function saveStoredWeights(payload) {
  return new Promise((resolve) => {
    if (!chrome.storage || !chrome.storage.local) return resolve();
    chrome.storage.local.set({ [WEIGHTS_STORAGE_KEY]: payload }, () => resolve());
  });
}

async function handleSyncWeights({ apiUrl, token, dtype = "float16" }) {
  const baseEndpoint = (apiUrl || "http://localhost:8000").replace(/\/$/, "");
  const cached = await getStoredWeights();
  const headers = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (cached && cached.etag && cached.dtype === dtype) {
    headers["If-None-Match"] = cached.etag;
  }

  try {
    const response = await fetch(
      `${baseEndpoint}/api/v1/models/active/weights?dtype=${encodeURIComponent(dtype)}`,
      { method: "GET", headers }
    );
    if (response.status === 304 && cached) {
      return { source: "not_modified", weights: cached };
    }
    if (!response.ok) {
      if (cached) return { source: "cache", weights: cached };
      throw new Error(`Weights sync returned HTTP ${response.status}`);
    }
    const body = await response.json();
    const payload = body?.data;
    if (!payload || !payload.centroids_b64) {
      if (cached) return { source: "cache", weights: cached };
      throw new Error("Invalid weights payload from API");
    }
    const etagHeader = response.headers.get("etag");
    if (etagHeader && !payload.etag) payload.etag = etagHeader;
    await saveStoredWeights(payload);
    return { source: "network", weights: payload };
  } catch (err) {
    if (cached) return { source: "cache", weights: cached };
    throw err;
  }
}

function buildStreamWsUrl(apiUrl, token) {
  const base = (apiUrl || "http://localhost:8000").replace(/\/$/, "");
  const wsBase = base.replace(/^https:/i, "wss:").replace(/^http:/i, "ws:");
  const params = new URLSearchParams({ mode: "dynamic" });
  if (token) {
    params.set("token", token);
  }
  return `${wsBase}/api/v1/predictions/stream?${params.toString()}`;
}

// Persistent WebSocket stream bridge for CSP-restricted video call tabs
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "signmate-ws-stream") return;
  let socket = null;

  const cleanup = () => {
    if (socket) {
      try {
        socket.close();
      } catch {
        // Ignore close errors
      }
      socket = null;
    }
  };

  port.onMessage.addListener((msg) => {
    if (msg.type === "CONNECT") {
      cleanup();
      const wsUrl = buildStreamWsUrl(msg.apiUrl, msg.token);
      try {
        socket = new WebSocket(wsUrl);
        socket.onopen = () => {
          port.postMessage({ type: "WS_OPEN" });
        };
        socket.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            port.postMessage({ type: "PREDICTION", payload });
          } catch {
            // Ignore malformed messages
          }
        };
        socket.onerror = () => {
          port.postMessage({ type: "WS_ERROR", error: "WebSocket stream error" });
        };
        socket.onclose = (ev) => {
          port.postMessage({ type: "WS_CLOSE", code: ev.code, reason: ev.reason });
          socket = null;
        };
      } catch (err) {
        port.postMessage({ type: "WS_ERROR", error: err.message });
      }
      return;
    }

    if (msg.type === "FRAME" && socket && socket.readyState === WebSocket.OPEN) {
      if (Array.isArray(msg.bytes)) {
        socket.send(new Uint8Array(msg.bytes));
      }
      return;
    }

    if (msg.type === "DISCONNECT") {
      cleanup();
    }
  });

  port.onDisconnect.addListener(cleanup);
});
