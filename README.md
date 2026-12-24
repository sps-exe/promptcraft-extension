# PromptCraft for the browser

A Chrome extension that turns a rough prompt into a clear one, right inside the AI chat you are using.

You type "plan my bakery's instagram", press **Enhance**, and the text box now holds a prompt that says what to cover and in what form, with gaps for the facts only you know. You check it and press send.

There is also a [web version](https://sps-exe.github.io/promptcraft-web/) that needs no install.

![A rough prompt in a chat box is replaced by the corrected one](docs/film.webp)

The film shows the real extension on a practice chat page, with a prepared answer.

<img src="docs/popup.webp" alt="The PromptCraft popup with the key, the kind of prompt and two options" width="340">

## Where it works

ChatGPT, Claude, Gemini, Grok, Perplexity, Mistral, Copilot and DeepSeek.

It runs only on those sites. It cannot see any other page you visit.

## Install

It is not on the Chrome Web Store, so you load it yourself:

1. [Download the code](https://github.com/sps-exe/promptcraft-extension/archive/refs/heads/main.zip) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder.
4. Click the PromptCraft icon and paste a free [Groq API key](https://console.groq.com/keys).
5. Reload any AI chat that was already open.

This also works in Edge, Brave and other Chromium browsers.

## Use it

Write your prompt, then click **Enhance** above the text box or press `Alt+Shift+E`. The popup shows the shortcut, and you can change it at `chrome://extensions/shortcuts`. Press `Ctrl+Z` to get your own words back.

| Option | What it does |
|---|---|
| Kind of prompt | Detects the kind of prompt (code, picture, email...) or lets you pick one |
| Only shorten and clarify | Makes the prompt shorter and clearer, adds nothing |
| More vivid wording | Uses more vivid, specific wording |

## How it works

- **It behaves like a paste.** Chat sites use rich text editors that ignore text placed there by code. PromptCraft hands the new prompt over as a paste, so the site keeps the line breaks and undo works.
- **It never overwrites newer text.** If you keep typing while it works, the result goes to your clipboard instead.
- **Your key stays with you.** It is stored on your computer and sent only to Groq, which writes the new prompt.
- **One shared core.** `enhancer.js` is an exact copy of the file in [promptcraft-web](https://github.com/sps-exe/promptcraft-web), where its tests live.

## Project layout

```
manifest.json    where the extension runs and what it may do
content.js       the button, and swapping the text in the chat box
background.js    talks to Groq
enhancer.js      modes, instructions and the Groq request
settings.js      saved options
fonts/           Patrick Hand (SIL Open Font License)
popup.*          the settings popup
```

## Known limits

- Chat sites change their pages often. If the button stops appearing on one, please [open an issue](https://github.com/sps-exe/promptcraft-extension/issues).
- Groq's free plan has a limit per minute and per day.

Built by [Shaurya Pratap Singh](https://github.com/sps-exe).
