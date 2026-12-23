export const DEFAULTS = {
  apiKey: '',
  mode: 'auto',
  strict: false,
  creative: false,
  lastMode: ''
};

export async function getSettings() {
  // Version 1 kept the key in synced storage, which copies it to the user's other computers.
  const { apiKey } = await chrome.storage.sync.get('apiKey');
  if (apiKey) {
    await chrome.storage.local.set({ apiKey });
    await chrome.storage.sync.clear();
  }
  return chrome.storage.local.get(DEFAULTS);
}
