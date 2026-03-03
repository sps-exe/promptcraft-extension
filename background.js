// ============================================================
//  PromptCraft Elite — background.js  (v2.0)
//  Receives ENHANCE_PROMPT, routes to Groq with forceMode.
// ============================================================

const CONFIG = {
    API_URL: null,  // Set to your endpoint URL to bypass Groq direct
    GROQ_ENDPOINT: "https://api.groq.com/openai/v1/chat/completions",
    PRIMARY_MODEL: "llama-3.3-70b-versatile",
    FALLBACK_MODEL: "llama-3.1-8b-instant",
    TIMEOUT_MS: 12000,
};

// ── Mode temperatures ─────────────────────────────────────────
const MODE_TEMPS = {
    code: 0.2, analytical: 0.3, email: 0.4,
    chat: 0.6, image: 0.75, video: 0.75,
    creative: 0.9, writing: 0.9, persona: 0.7,
};

// ── Mode-specific system prompt additions ─────────────────────
const MODE_INSTRUCTIONS = {
    code: "Format: code-focused. Output must be implementation-ready. Preserve language choice. No prose explanations — only the enhanced prompt.",
    image: "Format: visual descriptor. Plain text only — NO markdown headers, bold, or bullets. Use comma-separated cinematic/technical descriptors. Think Midjourney/DALL-E.",
    video: "Format: video/cinematic prompt. Plain text only — NO markdown. Include: scene description, camera movement (pan/dolly), shot type, lighting, color grade, mood, duration hint. Think Sora/Runway.",
    creative: "Format: creative writing. Enrich with sensory detail, strong verbs, and atmosphere. Preserve the narrative intent exactly.",
    email: "Format: professional email prompt. Preserve the recipient relationship, urgency, and tone intent.",
    analytical: "Format: research/analysis prompt. Add precision, scope definition, and output format requirements.",
    persona: "Format: role-play / character setup. Preserve the character's voice. Add consistency constraints.",
    auto: "",
};

// ── Detect mode from prompt text (used only when mode=auto) ──
function detectMode(prompt) {
    const p = prompt.toLowerCase();
    if (/\b(python|javascript|function|code|bug|reverse|algorithm|def |const |class )\b/.test(p)) return "code";
    if (/\b(8k|render|cinematic|photograph|portrait|neon|dutch tilt|aspect ratio|shot|lens|f\/)\b/.test(p)) return "image";
    if (/\b(email|professor|prof|dear|sincerely|formal letter|apology|subject:)\b/.test(p)) return "email";
    if (/\b(write|story|poem|novel|creative|narrative|fiction|character)\b/.test(p)) return "creative";
    if (/\b(analyze|research|report|explain|summarize|compare|evaluate)\b/.test(p)) return "analytical";
    if (/\b(act as|you are|roleplay|persona|character named)\b/.test(p)) return "persona";
    return "chat";
}

// ── Build system prompt ───────────────────────────────────────
function buildSystemPrompt(mode, settings) {
    const modeNote = MODE_INSTRUCTIONS[mode] || "";
    const strictNote = settings.strictMode
        ? "STRICT MODE: Do not expand scope. Compress and clarify only. No creative additions."
        : "";
    const creativeNote = settings.creativeBoost && !settings.strictMode
        ? "CREATIVE BOOST: Enrich with vivid language, stronger vocabulary, and imaginative framing."
        : "";

    return [
        "You are PromptCraft Elite, a precision prompt engineering system.",
        "",
        "TASK: Transform the raw user prompt into a high-performance, LLM-ready prompt.",
        "",
        "RULES:",
        "- Output ONLY the enhanced prompt. No preamble. No explanation. No markdown wrapper.",
        "- Preserve the original intent exactly — never change scope or add hallucinated details.",
        "- Eliminate vagueness. Add expert-level specificity.",
        "- Never address the user. Never explain what you did.",
        modeNote,
        strictNote,
        creativeNote,
        "",
        "FINAL CHECK: Verify the output strictly matches the original intent before responding.",
    ].filter(Boolean).join("\n");
}

// ── Groq fetch with timeout ───────────────────────────────────
async function callGroq(apiKey, systemPrompt, userPrompt, model, temperature) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CONFIG.TIMEOUT_MS);
    try {
        const resp = await fetch(CONFIG.GROQ_ENDPOINT, {
            method: "POST",
            signal: controller.signal,
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model,
                temperature,
                max_tokens: 1024,
                top_p: 0.9,
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Enhance this prompt:\n\n${userPrompt}` },
                ],
            }),
        });
        if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            const e = new Error(err?.error?.message || resp.statusText);
            e.status = resp.status;
            throw e;
        }
        const data = await resp.json();
        return data.choices?.[0]?.message?.content?.trim() || "";
    } finally {
        clearTimeout(timer);
    }
}

// ── Custom endpoint ───────────────────────────────────────────
async function callCustomEndpoint(prompt, settings, forceMode) {
    const resp = await fetch(CONFIG.API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, settings, forceMode }),
    });
    if (!resp.ok) throw new Error(`API error: ${resp.status}`);
    const data = await resp.json();
    return { text: data.enhanced || data.text || "", mode: data.mode || forceMode };
}

// ── Main enhance function ─────────────────────────────────────
async function enhance(prompt, settings) {
    // ── STEP 1: Resolve the effective mode ────────────────────
    // Priority: Manual selection > auto-detect
    const requestedMode = settings.enhancementMode || "auto";
    const forceMode = requestedMode !== "auto" ? requestedMode : null;
    const effectiveMode = forceMode ?? detectMode(prompt);

    console.log(`[PromptCraft] mode="${effectiveMode}" forceMode=${forceMode ?? "null"}`);

    // ── STEP 2: Use custom endpoint if configured ─────────────
    if (CONFIG.API_URL) {
        return callCustomEndpoint(prompt, settings, forceMode);
    }

    // ── STEP 3: Direct Groq call ──────────────────────────────
    const { apiKey } = await chrome.storage.sync.get("apiKey");
    if (!apiKey) throw new Error("No API key. Click the PromptCraft icon to add one.");

    const systemPrompt = buildSystemPrompt(effectiveMode, settings);
    const temperature = MODE_TEMPS[effectiveMode] ?? 0.7;

    let text;
    try {
        text = await callGroq(apiKey, systemPrompt, prompt, CONFIG.PRIMARY_MODEL, temperature);
    } catch (err) {
        if (err.status === 429 || err.status === 503) {
            console.warn("[PromptCraft] Falling back to", CONFIG.FALLBACK_MODEL);
            text = await callGroq(apiKey, systemPrompt, prompt, CONFIG.FALLBACK_MODEL, temperature);
        } else {
            throw err;
        }
    }

    return { text, mode: effectiveMode };
}

// ── Message listener ──────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type !== "ENHANCE_PROMPT") return false;

    const { prompt, settings } = msg;
    if (!prompt?.trim()) {
        sendResponse({ success: false, error: "Prompt is empty." });
        return true;
    }

    enhance(prompt, settings || {})
        .then(({ text, mode }) =>
            sendResponse({ success: true, enhanced: text, mode })
        )
        .catch(err => {
            console.error("[PromptCraft] Error:", err.message);
            sendResponse({ success: false, error: err.message });
        });

    return true; // async response
});

// ── Keyboard shortcut relay ───────────────────────────────────
chrome.commands.onCommand.addListener(async (cmd) => {
    if (cmd !== "enhance-prompt") return;
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) chrome.tabs.sendMessage(tab.id, { type: "KEYBOARD_ENHANCE" });
});
