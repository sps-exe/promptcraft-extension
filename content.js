// Puts one floating button above the chat box and replaces its text on click.
// The button lives in <body>, so it never disturbs the site's own layout.

const CHAT_BOX = '#prompt-textarea, [contenteditable="true"][role="textbox"], [contenteditable="true"].ProseMirror, [contenteditable="true"][data-lexical-editor], textarea';
const LABEL = 'Enhance';

const button = document.createElement('button');
button.type = 'button';
button.id = 'promptcraft-button';
button.textContent = LABEL;
button.hidden = true;
button.title = 'Improve this prompt with PromptCraft';

let working = false;

const isVisible = (element) => {
  const { width, height } = element.getBoundingClientRect();
  return width >= 100 && height >= 16 && getComputedStyle(element).visibility !== 'hidden';
};

function findChatBox() {
  const focused = document.activeElement?.closest(CHAT_BOX);
  if (focused && isVisible(focused)) return focused;
  const boxes = [...document.querySelectorAll(CHAT_BOX)].filter(isVisible);
  // Most chat boxes are rich editors. A plain textarea next to one is usually a feedback form.
  return boxes.findLast((box) => !(box instanceof HTMLTextAreaElement)) ?? boxes.at(-1) ?? null;
}

/** The part of the box that can be seen: long prompts scroll inside a smaller parent. */
function visibleArea(box) {
  let { top, bottom, right } = box.getBoundingClientRect();
  for (let parent = box.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (!/auto|scroll|hidden/.test(getComputedStyle(parent).overflowY)) continue;
    const limits = parent.getBoundingClientRect();
    top = Math.max(top, limits.top);
    bottom = Math.min(bottom, limits.bottom);
  }
  return { top, bottom, right: Math.min(right, innerWidth - 8) };
}

/** True when the button would hide something the user can click. */
function coversControl(left, top) {
  const width = button.offsetWidth;
  const height = button.offsetHeight;
  return [0, width / 2, width].some((x) => [2, height - 2].some((y) => document
    .elementsFromPoint(left + x, top + y)
    .some((element) => element !== button && element.closest('button, a, input, select, [role="button"]'))));
}

function placeButton() {
  const box = findChatBox();
  button.hidden = !box;
  if (!box) return;
  // Inside an open <dialog>, anything outside it is unreachable.
  const home = box.closest('dialog') ?? document.body;
  if (button.parentElement !== home) home.append(button);

  const { top, bottom, right } = visibleArea(box);
  const left = right - button.offsetWidth;
  const height = button.offsetHeight;
  const above = top - height - 12;
  const below = bottom + 12;
  const spots = [[left, above], [left - 60, above], [left - 140, above], [left, below], [left - 60, below]]
    .filter(([x, y]) => x >= 8 && y >= 8 && y + height <= innerHeight - 8);
  const [x, y] = spots.find((spot) => !coversControl(...spot)) ?? spots[0] ?? [left, Math.max(8, top)];
  button.style.left = `${x}px`;
  button.style.top = `${y}px`;
}

const readText = (box) => (box instanceof HTMLTextAreaElement ? box.value : box.innerText).trim();
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Replaces everything in a way the site's editor notices and Ctrl+Z can undo. */
async function replaceText(box, text) {
  box.focus();
  if (box instanceof HTMLTextAreaElement) {
    box.select();
    document.execCommand('insertText', false, text);
    return;
  }
  getSelection().selectAllChildren(box);
  await wait(50); // rich editors learn about a new selection a moment later
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/plain', text);
  // Rich editors handle a paste themselves and keep the line breaks.
  const handled = !box.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  if (!handled) document.execCommand('insertText', false, text);
}

function notify(message, isError = false) {
  document.getElementById('promptcraft-toast')?.remove();
  const toast = document.createElement('div');
  toast.id = 'promptcraft-toast';
  toast.setAttribute('role', 'status');
  toast.classList.toggle('error', isError);
  toast.textContent = message;
  document.body.append(toast);
  setTimeout(() => toast.remove(), isError ? 6000 : 3000);
}

const squash = (text) => text.replace(/\s+/g, '');

async function askExtension(prompt) {
  try {
    return await chrome.runtime.sendMessage({ type: 'improve', prompt });
  } catch {
    return { error: 'PromptCraft was updated. Reload this page to keep using it.' };
  }
}

async function improve() {
  if (working) return;
  const box = findChatBox();
  const original = box ? readText(box) : '';
  if (!original) {
    notify('Write a prompt first.', true);
    return;
  }

  working = true;
  button.disabled = true;
  button.textContent = 'Working…';
  try {
    const { text, error } = await askExtension(original);
    if (error) {
      notify(error, true);
      return;
    }

    // Never overwrite something the user typed in the meantime.
    if (box.isConnected && readText(box) === original) {
      await replaceText(box, text);
      await wait(150);
      if (squash(readText(box)) === squash(text)) {
        notify('Done. Press Ctrl+Z (⌘Z on Mac) to undo.');
        return;
      }
    }
    const copied = await navigator.clipboard.writeText(text).then(() => true, () => false);
    notify(copied ? 'The text box changed, so the new prompt was copied instead. Paste it where you like.' : 'The new prompt could not be inserted. Please try again.', !copied);
  } finally {
    working = false;
    button.disabled = false;
    button.textContent = LABEL;
  }
}

button.addEventListener('mousedown', (event) => event.preventDefault()); // keeps the cursor in the chat box
button.addEventListener('click', improve);
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'shortcut') improve();
});

addEventListener('resize', placeButton);
addEventListener('scroll', placeButton, { capture: true, passive: true });
document.addEventListener('focusin', placeButton);
document.addEventListener('input', () => requestAnimationFrame(placeButton));
setInterval(placeButton, 500); // chat sites rebuild the box when you switch conversations
placeButton();
