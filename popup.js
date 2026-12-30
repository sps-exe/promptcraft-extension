import { MODES } from './enhancer.js';
import { getSettings } from './settings.js';

const $ = (id) => document.getElementById(id);
const save = (changes) => chrome.storage.local.set(changes);
const labelOf = (id) => MODES.find((mode) => mode.id === id)?.label ?? 'None yet';

function setStatus(state, text) {
  $('api-status').className = `status-${state}`;
  $('status-text').textContent = text;
}

async function checkKey(apiKey) {
  if (!apiKey) {
    setStatus('no-key', 'No key');
    return;
  }
  if (!/^[\x21-\x7e]+$/.test(apiKey)) {
    setStatus('error', 'Wrong key');
    return;
  }
  setStatus('checking', 'Checking...');
  try {
    const response = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: `Bearer ${apiKey}` } });
    if (response.ok) setStatus('connected', 'Connected');
    else setStatus('error', response.status === 401 ? 'Wrong key' : 'Groq problem');
  } catch {
    setStatus('error', 'Offline');
  }
}

const settings = await getSettings();
$('api-key-input').value = settings.apiKey;
$('mode-select').append(...MODES.map((mode) => new Option(mode.label, mode.id)));
$('mode-select').value = settings.mode;
$('toggle-strict').checked = settings.strict;
$('toggle-creative').checked = settings.creative;
$('last-mode').textContent = labelOf(settings.lastMode);
// Browsers drop a shortcut that is already taken, so show the one that really works.
const [command] = (await chrome.commands.getAll()).filter(({ name }) => name === 'enhance-prompt');
$('shortcut').textContent = command?.shortcut
  ? `${command.shortcut} improves the prompt you are writing`
  : 'Set a shortcut at chrome://extensions/shortcuts';
checkKey(settings.apiKey);

$('key-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const apiKey = $('api-key-input').value.trim();
  await save({ apiKey });
  checkKey(apiKey);
});
$('mode-select').addEventListener('change', (event) => save({ mode: event.target.value }));

// The two options pull in opposite directions, so only one can be on.
$('toggle-strict').addEventListener('change', (event) => {
  if (event.target.checked) $('toggle-creative').checked = false;
  save({ strict: event.target.checked, creative: $('toggle-creative').checked });
});
$('toggle-creative').addEventListener('change', (event) => {
  if (event.target.checked) $('toggle-strict').checked = false;
  save({ creative: event.target.checked, strict: $('toggle-strict').checked });
});
