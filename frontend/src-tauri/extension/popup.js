const API_BASE = "http://127.0.0.1:18473/api";
const DASHBOARD_URL = "http://127.0.0.1:5173";
let currentUrl = "";
let currentTitle = "";

const ICON_SAVE =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/><line x1="12" y1="7" x2="12" y2="13"/><line x1="9.5" y1="10" x2="14.5" y2="10"/></svg>';
const ICON_CHECK =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>';
const ICON_ALERT =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';

async function checkServer() {
  try {
    const res = await fetch(`${API_BASE}/stats`);
    if (res.ok) {
      updateStatus(true);

      // Vault size + quick actions only make sense when the server is up.
      try {
        const stats = await res.json();
        const total = stats.total || stats.total_memories || 0;
        document.getElementById("memCount").textContent = Number(total).toLocaleString();
      } catch {
        document.getElementById("memCount").textContent = "—";
      }
      document.getElementById("quickRow").style.display = "flex";

      // Current tab info
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) {
        currentUrl = tab.url || "";
        currentTitle = tab.title || "Untitled page";
        document.getElementById("pageTitle").textContent = currentTitle;
        document.getElementById("pageTitle").title = currentTitle;
        document.getElementById("urlDisplay").textContent = currentUrl;
        document.getElementById("urlDisplay").title = currentUrl;
        if (/^https?:/.test(currentUrl)) {
          document.getElementById("saveBtn").disabled = false;
        } else {
          document.getElementById("pageTitle").textContent = "This page can't be captured";
        }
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
    document.getElementById("pageTitle").textContent = "Start the backend to capture pages";
    document.getElementById("urlDisplay").textContent = "python run_backend.py  ·  port 18473";
  }
}

function showResult(head, meta = "", isError = false) {
  const resultEl = document.getElementById("result");
  resultEl.className = `result ${isError ? "error" : "success"}`;
  resultEl.innerHTML =
    `<div class="result-head">${isError ? ICON_ALERT : ICON_CHECK}<span>${head}</span></div>` +
    (meta ? `<div class="result-meta">${meta}</div>` : "");
  setTimeout(() => { resultEl.className = "result"; }, 6000);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

async function saveToMemory() {
  if (!currentUrl) {
    showResult("No page to save.", "", true);
    return;
  }

  const btn = document.getElementById("saveBtn");
  btn.disabled = true;
  btn.innerHTML = `<div class="spinner"></div><span>Reading page…</span>`;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https?:/.test(tab.url || "")) {
      throw new Error("This page cannot be captured. Open a normal http(s) web page and try again.");
    }

    // Content scripts are not injected into tabs that were already open when
    // the extension was reloaded, so inject it again for this user-initiated
    // capture. `activeTab` limits that access to the current tab only.
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    btn.innerHTML = `<div class="spinner"></div><span>Summarizing…</span>`;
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
      const tags = (result.tags || []).map(escapeHtml).join(" · ");
      showResult(
        "Saved to your memory",
        `Source: ${escapeHtml(result.source || "web")}${tags ? ` &nbsp;·&nbsp; ${tags}` : ""}`
      );
    } else {
      showResult("Could not save", escapeHtml(result.detail || "Unknown error"), true);
    }
  } catch (err) {
    showResult("Could not save", escapeHtml(err.message), true);
  }

  btn.disabled = false;
  btn.innerHTML = `${ICON_SAVE}<span>Save to Memory</span>`;
}

document.addEventListener("DOMContentLoaded", async () => {
  await checkServer();
  document.getElementById("saveBtn").addEventListener("click", saveToMemory);
  document.getElementById("dashBtn").addEventListener("click", () => {
    chrome.tabs.create({ url: DASHBOARD_URL });
  });
});
