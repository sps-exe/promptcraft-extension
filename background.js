import { enhance } from './enhancer.js';
import { getSettings } from './settings.js';

async function improve(prompt) {
  const { apiKey, mode, strict, creative } = await getSettings();
  if (!apiKey) throw new Error('Click the PromptCraft icon in your toolbar and add a Groq API key first.');
  const result = await enhance(prompt, { apiKey, mode, strict, creative });
  await chrome.storage.local.set({ lastMode: result.mode });
  return result.text;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== 'improve') return false;
  improve(message.prompt).then(
    (text) => sendResponse({ text }),
    (error) => sendResponse({ error: error.message })
  );
  return true; // the answer comes later
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'enhance-prompt') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  // Pages without the content script have nobody listening, which is fine.
  if (tab) chrome.tabs.sendMessage(tab.id, { type: 'shortcut' }).catch(() => {});
});
