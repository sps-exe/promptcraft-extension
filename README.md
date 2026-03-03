# PromptCraft Elite — Chrome Extension

> Enhance any AI prompt on ChatGPT, Claude, Grok, and more — right where you type.

---

## Quick Start (Load Unpacked)

1. **Open Chrome** → navigate to `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `/promptcraft-extension` folder
5. The PromptCraft icon appears in your toolbar

---

## Setup

1. Click the **PromptCraft icon** in the Chrome toolbar
2. Paste your **Groq API key** (`gsk_…`) — get one free at [console.groq.com](https://console.groq.com)
3. Click **Save** → status changes to **Connected ✓**

---

## How to Use

| Action | Result |
|---|---|
| Click into any AI chat textarea | Green **Enhance** button appears |
| Click **Enhance** | Prompt is replaced with the enhanced version |
| **⌘ + Shift + E** (Mac) / **Ctrl + Shift + E** (Win) | Enhances the focused textarea from keyboard |

### Works on
- ChatGPT (chatgpt.com)
- Claude (claude.ai)
- Grok (grok.x.ai)
- Gemini (gemini.google.com)
- Perplexity, Mistral, and any site with a textarea

---

## Settings

| Toggle | What it does |
|---|---|
| **Auto-Detect Mode** | Picks code/image/email/writing mode based on your prompt |
| **Strict Mode** | No expansions — compress and clarify only |
| **Creative Boost** | Richer vocabulary and vivid framing |

---

## Configure API Endpoint

By default the extension calls Groq directly. To use your own backend:

Open `background.js` and update:
```js
const CONFIG = {
  API_URL: "https://yourapp.com/api/enhance", // ← your endpoint
  ...
}
```

Your endpoint should accept `POST { prompt, settings }` and return `{ enhanced: "..." }`.

---

## File Structure

```
promptcraft-extension/
├── manifest.json     ← MV3 config, commands, permissions
├── background.js     ← Groq API calls, fallback model, settings
├── content.js        ← Floating button, textarea detection, MutationObserver
├── content.css       ← Injected button + toast styles
├── popup.html        ← Extension popup UI
├── popup.js          ← Settings save/load, API key test
├── styles.css        ← Popup dark theme styles
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Keyboard Shortcut

`⌘ + Shift + E` (Mac) / `Ctrl + Shift + E` (Windows/Linux)

To change it: `chrome://extensions/shortcuts`

---

## Troubleshooting

| Issue | Fix |
|---|---|
| Button doesn't appear | Make sure the textarea is at least 40px tall |
| "No API key" error | Open popup and save your Groq key |
| "Rate limit" error | Wait a few seconds, model auto-falls back |
| Button overlaps text | It auto-repositions on scroll and resize |
| ChatGPT doesn't detect change | The extension fires synthetic input events for React compatibility |
