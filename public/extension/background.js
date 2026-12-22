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
// Includes 25-second ping/pong heartbeat and exponential-backoff auto-reconnect
// so Render/proxy idle timeouts never freeze live captions.
const WS_HEARTBEAT_INTERVAL_MS = 25000;
const WS_RECONNECT_BASE_MS = 1000;
const WS_RECONNECT_MAX_MS = 15000;

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "signmate-ws-stream") return;
  let socket = null;
  let heartbeatTimer = null;
  let reconnectTimer = null;
  let reconnectAttempts = 0;
  let intentionalClose = false;
  let lastConnectConfig = null;

  const stopTimers = () => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  const cleanup = () => {
    intentionalClose = true;
    stopTimers();
    if (socket) {
      try {
        socket.close();
      } catch {
        // Ignore close errors
      }
      socket = null;
    }
  };

  const openSocket = (config) => {
    stopTimers();
    intentionalClose = false;
    lastConnectConfig = config;
    const wsUrl = buildStreamWsUrl(config.apiUrl, config.token);
    try {
      socket = new WebSocket(wsUrl);
      socket.onopen = () => {
        reconnectAttempts = 0;
        heartbeatTimer = setInterval(() => {
          if (socket && socket.readyState === WebSocket.OPEN) {
            try {
              socket.send(JSON.stringify({ type: "ping", ts: Date.now() }));
            } catch {
              // Ignore transient send errors
            }
          }
        }, WS_HEARTBEAT_INTERVAL_MS);
        try {
          port.postMessage({ type: "WS_OPEN" });
        } catch {
          cleanup();
        }
      };
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload && payload.type === "pong") {
            return;
          }
          port.postMessage({ type: "PREDICTION", payload });
        } catch {
          // Ignore malformed messages
        }
      };
      socket.onerror = () => {
        try {
          port.postMessage({ type: "WS_ERROR", error: "WebSocket stream error" });
        } catch {
          cleanup();
        }
      };
      socket.onclose = (ev) => {
        stopTimers();
        socket = null;
        try {
          port.postMessage({ type: "WS_CLOSE", code: ev.code, reason: ev.reason });
        } catch {
          return;
        }
        if (!intentionalClose && lastConnectConfig && ev.code !== 1008) {
          const delay = Math.min(
            WS_RECONNECT_MAX_MS,
            WS_RECONNECT_BASE_MS * Math.pow(2, reconnectAttempts)
          );
          reconnectAttempts += 1;
          reconnectTimer = setTimeout(() => {
            if (!intentionalClose && lastConnectConfig) {
              openSocket(lastConnectConfig);
            }
          }, delay);
        }
      };
    } catch (err) {
      try {
        port.postMessage({ type: "WS_ERROR", error: err.message });
      } catch {
        cleanup();
      }
    }
  };

  port.onMessage.addListener((msg) => {
    if (msg.type === "CONNECT") {
      if (socket) {
        intentionalClose = true;
        try {
          socket.close();
        } catch {
          // Ignore
        }
        socket = null;
      }
      openSocket({ apiUrl: msg.apiUrl, token: msg.token });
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
