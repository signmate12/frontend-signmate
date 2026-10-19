document.addEventListener("DOMContentLoaded", () => {
  const apiUrlInput = document.getElementById("api-url");
  const apiTokenInput = document.getElementById("api-token");
  const saveBtn = document.getElementById("save-btn");
  const statusMsg = document.getElementById("status-msg");

  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(["signmateApiUrl", "signmateToken"], (res) => {
      if (res.signmateApiUrl) apiUrlInput.value = res.signmateApiUrl;
      if (res.signmateToken) apiTokenInput.value = res.signmateToken;
    });
  }

  saveBtn.addEventListener("click", () => {
    const signmateApiUrl = apiUrlInput.value.trim() || "http://localhost:8000";
    const signmateToken = apiTokenInput.value.trim();
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ signmateApiUrl, signmateToken }, () => {
        statusMsg.style.display = "block";
        setTimeout(() => {
          statusMsg.style.display = "none";
        }, 2000);
      });
    }
  });
});
