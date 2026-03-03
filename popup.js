// ============================================================
//  PromptCraft Elite — popup.js  (v3.0)
//  Mode selector + modifiers + API key + status badge
// ============================================================

const $ = (id) => document.getElementById(id);

const DEFAULTS = {
    apiKey: "",
    enhancementMode: "auto",
    strictMode: false,
    creativeBoost: false,
    lastMode: null,
};

// ── Load all settings ─────────────────────────────────────────
async function loadSettings() {
    const data = await chrome.storage.sync.get(DEFAULTS);

    if (data.apiKey) $("api-key-input").value = data.apiKey;

    $("mode-select").value = data.enhancementMode || "auto";
    $("toggle-strict").checked = data.strictMode;
    $("toggle-creative").checked = data.creativeBoost;
    $("last-mode").textContent = data.lastMode ? formatMode(data.lastMode) : "—";

    updateManualBadge(data.enhancementMode);

    if (data.apiKey) testApiKey(data.apiKey);
    else setStatus("no-key", "No Key");
}

// ── Mode selector ─────────────────────────────────────────────
function bindModeSelect() {
    $("mode-select").addEventListener("change", async (e) => {
        const mode = e.target.value;
        await chrome.storage.sync.set({ enhancementMode: mode });
        updateManualBadge(mode);
        // Notify all active content scripts about mode change
        notifyContentScripts({ type: "MODE_CHANGED", mode });
        if (mode !== "auto") showToast(`${formatMode(mode)} Mode Active`);
    });
}

function updateManualBadge(mode) {
    const badge = $("manual-badge");
    const badgeText = $("manual-badge-text");
    if (!badge) return;
    if (mode === "auto" || !mode) {
        badge.style.display = "none";
    } else {
        badgeText.textContent = `${formatMode(mode)} Mode Active`;
        badge.style.display = "flex";
    }
}

// ── Modifier toggles ──────────────────────────────────────────
function bindToggles() {
    const toggleMap = { strict: "strictMode", creative: "creativeBoost" };
    Object.entries(toggleMap).forEach(([name, key]) => {
        $(`toggle-${name}`).addEventListener("change", (e) => {
            chrome.storage.sync.set({ [key]: e.target.checked });
        });
    });
}

// ── API key ───────────────────────────────────────────────────
async function saveKey() {
    const key = $("api-key-input").value.trim();
    if (!key) { flashBtn($("save-key-btn"), "Empty!", true); return; }
    await chrome.storage.sync.set({ apiKey: key });
    flashBtn($("save-key-btn"), "Saved ✓", false);
    testApiKey(key);
}

async function testApiKey(key) {
    setStatus("checking", "Checking…");
    try {
        const r = await fetch("https://api.groq.com/openai/v1/models", {
            headers: { Authorization: `Bearer ${key}` },
        });
        if (r.ok) setStatus("connected", "Connected");
        else setStatus("error", r.status === 401 ? "Invalid Key" : `Error ${r.status}`);
    } catch { setStatus("error", "No Network"); }
}

// ── Status badge ──────────────────────────────────────────────
function setStatus(state, text) {
    $("api-status").className = `status-badge status-${state}`;
    $("status-text").textContent = text;
}

// ── Helpers ───────────────────────────────────────────────────
function flashBtn(btn, text, isError) {
    const orig = btn.textContent;
    btn.textContent = text;
    btn.style.background = isError ? "#7f1d1d" : "#166534";
    setTimeout(() => { btn.textContent = orig; btn.style.background = ""; }, 1800);
}

function formatMode(m) {
    const labels = {
        auto: "Auto", code: "Code", image: "Image",
        creative: "Creative", email: "Email",
        analytical: "Analytical", persona: "Persona",
    };
    return labels[m] || (m.charAt(0).toUpperCase() + m.slice(1));
}

// Mini in-popup toast
function showToast(msg) {
    const t = document.createElement("div");
    t.className = "popup-toast";
    t.textContent = msg;
    document.querySelector(".popup").appendChild(t);
    setTimeout(() => t.remove(), 2000);
}

function notifyContentScripts(msg) {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        if (tab?.id) chrome.tabs.sendMessage(tab.id, msg).catch(() => { });
    });
}

// ── React to storage changes (e.g. from content script) ──────
chrome.storage.onChanged.addListener((changes) => {
    if (changes.lastMode?.newValue) {
        $("last-mode").textContent = formatMode(changes.lastMode.newValue);
    }
});

// ── Init ──────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    loadSettings();
    bindModeSelect();
    bindToggles();
    $("save-key-btn").addEventListener("click", saveKey);
    $("api-key-input").addEventListener("keydown", e => {
        if (e.key === "Enter") saveKey();
    });
});
