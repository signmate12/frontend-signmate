// Background Service Worker for SignMate Video Call Extension (Manifest V3)
chrome.runtime.onInstalled.addListener(() => {
  console.log("SignMate Video Call Extension installed successfully.");
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "PREDICT_FRAME") {
    handlePredictFrame(request)
      .then((data) => sendResponse({ success: true, data }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }
});

async function handlePredictFrame({ dataUrl, apiUrl, token }) {
  const baseEndpoint = (apiUrl || "http://localhost:8000").replace(/\/$/, "");
  
  // Convert Data URL to Blob
  const res = await fetch(dataUrl);
  const blob = await res.blob();

  const formData = new FormData();
  formData.append("file", blob, "call-frame.jpg");

  const headers = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${baseEndpoint}/api/v1/predictions/image`, {
    method: "POST",
    headers,
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Prediction API returned HTTP ${response.status}`);
  }

  return await response.json();
}
