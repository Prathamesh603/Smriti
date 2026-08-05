const API_BASE = "http://127.0.0.1:8000/api";
let currentUrl = "";

async function checkServer() {
  try {
    const res = await fetch(`${API_BASE}/stats`);
    if (res.ok) {
      updateStatus(true);
      document.getElementById("saveBtn").disabled = false;
      
      // Get current tab URL
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) {
        currentUrl = tab.url;
        document.getElementById("urlDisplay").textContent = currentUrl;
      }
    } else {
      updateStatus(false);
    }
  } catch {
    updateStatus(false);
  }
}

function updateStatus(connected) {
  const statusEl = document.getElementById("status");
  const statusText = document.getElementById("statusText");
  if (connected) {
    statusEl.className = "status-bar connected";
    statusText.textContent = "Connected to Smriti";
  } else {
    statusEl.className = "status-bar disconnected";
    statusText.textContent = "Smriti server not running";
  }
}

function showResult(message, isError = false) {
  const resultEl = document.getElementById("result");
  resultEl.className = `result ${isError ? "error" : "success"}`;
  resultEl.innerHTML = message;
  setTimeout(() => { resultEl.className = "result"; }, 5000);
}

async function saveToMemory() {
  if (!currentUrl) {
    showResult("❌ No URL to save.", true);
    return;
  }
  
  const btn = document.getElementById("saveBtn");
  btn.disabled = true;
  btn.innerHTML = `<div class="spinner"></div><span>Saving...</span>`;
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https?:/.test(tab.url || "")) {
      throw new Error("This page cannot be captured. Open a normal http(s) web page and try again.");
    }

    // Content scripts are not injected into tabs that were already open when
    // the extension was reloaded, so inject it again for this user-initiated
    // capture. `activeTab` limits that access to the current tab only.
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    const extraction = await chrome.tabs.sendMessage(tab.id, { action: "extract" });
    if (!extraction?.success || !extraction.data?.content) {
      throw new Error(extraction?.error || "No readable page content was found.");
    }

    const res = await fetch(`${API_BASE}/store`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: extraction.data.url,
        title: extraction.data.title,
        content: extraction.data.content,
        timestamp: extraction.data.metadata?.captured_at,
        extra: {
          source_hint: extraction.data.source,
          page_metadata: extraction.data.metadata || {}
        }
      })
    });
    
    const result = await res.json();
    
    if (res.ok) {
      showResult(`✅ Saved raw page data<br>Source: ${result.source} · Tags: ${(result.tags || []).join(", ")}`);
    } else {
      showResult(`❌ Error: ${result.detail || "Unknown error"}`, true);
    }
  } catch (err) {
    showResult(`❌ Error: ${err.message}`, true);
  }
  
  btn.disabled = false;
  btn.innerHTML = `<span>💾 Save to Memory</span>`;
}

document.addEventListener("DOMContentLoaded", async () => {
  await checkServer();
  document.getElementById("saveBtn").addEventListener("click", saveToMemory);
});
