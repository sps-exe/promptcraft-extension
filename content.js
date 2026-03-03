// PromptCraft Elite — content.js (v4 — simple & reliable)
// Strategy: inject button INSIDE the textarea's parent container
// as a position:absolute child. No body appending. No rAF loops.
// This is how Grammarly works.

(function () {
    "use strict";
    if (window.__pc4) return;
    window.__pc4 = true;

    // ── Config ────────────────────────────────────────────────
    const BTN_ID = "pc-enhance-btn";
    const WRAP_ID = "pc-btn-wrap";

    // Ordered by priority — most specific sites first
    const SELECTORS = [
        "#prompt-textarea",           // ChatGPT
        "[contenteditable][data-lexical-editor]", // Grok / Lexical
        "div[role='textbox']",        // Claude, Gemini
        ".ProseMirror",               // Generic ProseMirror
        ".public-DraftEditor-content",// Draft.js
        "textarea",                   // Anything else
    ];

    let injectedInto = null; // The element we last injected the button into
    let isEnhancing = false;
    let currentMode = "auto";

    const MODE_COLORS = {
        auto: "", code: "#4A7C9E", image: "#7C4A9E",
        creative: "#9E7C4A", email: "#4A9E7C",
        analytical: "#9E4A7C", persona: "#7C9E4A",
    };

    // ── Find the main prompt textarea ─────────────────────────
    function findInput() {
        for (const sel of SELECTORS) {
            let els;
            try { els = document.querySelectorAll(sel); } catch { continue; }
            for (const el of els) {
                if (el.id === BTN_ID || el.id === WRAP_ID) continue;
                if (!isGoodInput(el)) continue;
                return el;
            }
        }
        return null;
    }

    function isGoodInput(el) {
        if (!el || !el.isConnected) return false;
        const r = el.getBoundingClientRect();
        // Must have reasonable size
        if (r.width < 100 || r.height < 20) return false;
        // Must be visible
        const s = window.getComputedStyle(el);
        if (s.display === "none" || s.visibility === "hidden") return false;
        return true;
    }

    // ── Read text ─────────────────────────────────────────────
    function getText(el) {
        const text = el.tagName === "TEXTAREA" ? el.value : (el.innerText || el.textContent || "");
        return text.trim();
    }

    // ── Write text ────────────────────────────────────────────
    function setText(el, text) {
        el.focus();
        if (el.tagName === "TEXTAREA") {
            const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
            if (setter) setter.call(el, text);
            else el.value = text;
            el.dispatchEvent(new Event("input", { bubbles: true }));
        } else {
            // contenteditable — select all then execCommand
            const sel = window.getSelection();
            const r = document.createRange();
            r.selectNodeContents(el);
            sel.removeAllRanges();
            sel.addRange(r);
            if (!document.execCommand("insertText", false, text)) {
                el.innerText = text;
                el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
            }
        }
    }

    // ── Inject the button ─────────────────────────────────────
    function inject(inputEl) {
        // Don't re-inject if already there for this element
        if (injectedInto === inputEl && document.getElementById(BTN_ID)) return;

        // Remove old button
        document.getElementById(WRAP_ID)?.remove();

        // Make the input's parent position:relative so we can
        // anchor the button inside it with position:absolute
        const parent = inputEl.parentElement;
        if (!parent) return;

        const parentPos = window.getComputedStyle(parent).position;
        if (parentPos === "static") parent.style.position = "relative";

        // Create wrapper
        const wrap = document.createElement("div");
        wrap.id = WRAP_ID;
        Object.assign(wrap.style, {
            position: "absolute",
            bottom: "8px",
            right: "8px",
            zIndex: "9999",
            display: "flex",
            alignItems: "center",
            gap: "4px",
            pointerEvents: "all",
        });

        // Mode badge
        const badge = document.createElement("span");
        badge.id = "pc-badge";
        styleEl(badge, {
            display: "none",
            padding: "2px 6px",
            borderRadius: "4px",
            background: "rgba(91,146,121,0.2)",
            border: "1px solid rgba(91,146,121,0.4)",
            color: "#8FC0A9",
            fontFamily: "system-ui, sans-serif",
            fontSize: "10px",
            fontWeight: "800",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            lineHeight: "1",
        });

        // Button
        const btn = document.createElement("button");
        btn.id = BTN_ID;
        btn.type = "button";
        btn.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:4px"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>Enhance`;
        styleEl(btn, {
            display: "inline-flex",
            alignItems: "center",
            padding: "5px 11px",
            border: "none",
            borderRadius: "7px",
            background: "linear-gradient(135deg,#5B9279,#3D6B5A)",
            color: "#fff",
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: "12px",
            fontWeight: "700",
            cursor: "pointer",
            boxShadow: "0 1px 6px rgba(0,0,0,0.3)",
            letterSpacing: "0.01em",
            lineHeight: "1",
            whiteSpace: "nowrap",
            userSelect: "none",
            transition: "opacity .15s",
        });

        btn.onmouseover = () => { btn.style.opacity = "0.85"; };
        btn.onmouseout = () => { btn.style.opacity = "1"; };
        btn.onmousedown = (e) => e.preventDefault(); // keep textarea focus
        btn.onclick = () => handleClick(inputEl);

        wrap.appendChild(badge);
        wrap.appendChild(btn);
        parent.appendChild(wrap);

        injectedInto = inputEl;
        updateBadge();
    }

    function styleEl(el, styles) {
        Object.assign(el.style, styles);
    }

    // ── Update mode badge ─────────────────────────────────────
    function updateBadge() {
        const badge = document.getElementById("pc-badge");
        if (!badge) return;
        const labels = { code: "CODE", image: "IMAGE", video: "VIDEO", creative: "CREATIVE", email: "EMAIL", analytical: "ANALYTICAL", persona: "PERSONA" };

        if (!currentMode || currentMode === "auto" || !labels[currentMode]) {
            badge.style.display = "none";
            badge.textContent = "";
        } else {
            badge.textContent = labels[currentMode];
            badge.style.display = "inline-block";
        }
    }

    // ── Enhance click ─────────────────────────────────────────
    async function handleClick(inputEl) {
        if (isEnhancing) return;

        // Re-find input in case DOM shifted
        const target = inputEl?.isConnected ? inputEl : findInput();
        const text = target ? getText(target) : "";

        if (!text) { showToast("Type a prompt first!", "warn"); return; }

        isEnhancing = true;
        const btn = document.getElementById(BTN_ID);
        if (btn) { btn.textContent = "Enhancing…"; btn.style.opacity = "0.6"; btn.disabled = true; }

        const settings = await chrome.storage.sync.get({
            enhancementMode: "auto", strictMode: false, creativeBoost: false,
        });

        chrome.runtime.sendMessage({ type: "ENHANCE_PROMPT", prompt: text, settings }, (resp) => {
            isEnhancing = false;
            const b = document.getElementById(BTN_ID);

            if (chrome.runtime.lastError || !resp?.success) {
                showToast(resp?.error || chrome.runtime.lastError?.message || "Failed", "error");
                if (b) resetBtn(b);
                return;
            }

            const dest = target?.isConnected ? target : findInput();
            if (dest) setText(dest, resp.enhanced);
            if (resp.mode) chrome.storage.sync.set({ lastMode: resp.mode });

            if (b) {
                b.textContent = "✓ Done";
                b.style.opacity = "1";
                b.disabled = false;
                setTimeout(() => resetBtn(b), 2000);
            }
            showToast("✦ Enhanced!", "success");
        });
    }

    function resetBtn(b) {
        b.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-right:4px"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>Enhance`;
        b.style.opacity = "1";
        b.disabled = false;
    }

    // ── Toast ─────────────────────────────────────────────────
    function showToast(msg, type = "success") {
        document.getElementById("pc-toast")?.remove();
        const t = document.createElement("div");
        t.id = "pc-toast";
        styleEl(t, {
            position: "fixed",
            bottom: "20px",
            right: "20px",
            zIndex: "2147483647",
            padding: "8px 14px",
            borderRadius: "8px",
            fontFamily: "system-ui, sans-serif",
            fontSize: "13px",
            fontWeight: "600",
            color: "#fff",
            background: type === "error" ? "rgba(40,16,16,.96)" : type === "warn" ? "rgba(38,30,10,.96)" : "rgba(20,25,22,.96)",
            border: `1px solid ${type === "error" ? "rgba(239,68,68,.4)" : type === "warn" ? "rgba(245,158,11,.4)" : "rgba(91,146,121,.35)"}`,
            boxShadow: "0 4px 20px rgba(0,0,0,.4)",
            backdropFilter: "blur(10px)",
            pointerEvents: "none",
        });
        t.textContent = msg;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 2600);
    }

    // ── Keyboard shortcut ─────────────────────────────────────
    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.type === "KEYBOARD_ENHANCE") {
            const el = injectedInto?.isConnected ? injectedInto : findInput();
            if (el) handleClick(el);
            else showToast("No prompt field found", "warn");
        }
        if (msg.type === "MODE_CHANGED") {
            currentMode = msg.mode;
            updateBadge();
        }
    });

    // ── Storage sync ──────────────────────────────────────────
    chrome.storage.sync.get({ enhancementMode: "auto" }, ({ enhancementMode }) => {
        currentMode = enhancementMode;
    });
    chrome.storage.onChanged.addListener((ch) => {
        if (ch.enhancementMode) { currentMode = ch.enhancementMode.newValue; updateBadge(); }
    });

    // ── Scan & inject ─────────────────────────────────────────
    let lastHref = location.href;

    function scan() {
        // Reset on SPA navigation
        if (location.href !== lastHref) {
            lastHref = location.href;
            injectedInto = null;
            document.getElementById(WRAP_ID)?.remove();
        }
        const el = findInput();
        if (el) inject(el);
    }

    // Poll every 800ms — simple and reliable
    setInterval(scan, 800);

    // Also react to DOM changes
    new MutationObserver(() => scan()).observe(document.body, {
        childList: true, subtree: true,
    });

    // Initial scan
    scan();
})();
