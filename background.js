import { buildCommit } from './files.js';
import { commitFiles, testAccess } from './github.js';

// Keep the token away from content scripts.
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

const DEFAULTS = { owner: '', repo: '', token: '', branch: '', folder: '', onlyAccepted: true };

async function remember(entry) {
  const { history = [] } = await chrome.storage.local.get('history');
  const rest = history.filter((item) => item.key !== entry.key);
  await chrome.storage.local.set({ history: [entry, ...rest].slice(0, 15) });
  const failed = entry.state === 'failed';
  await chrome.action.setBadgeText({ text: failed ? '!' : '' });
  if (failed) await chrome.action.setBadgeBackgroundColor({ color: '#b3261e' });
}

async function push({ submission, problem }) {
  const config = await chrome.storage.local.get(DEFAULTS);
  if (config.onlyAccepted && submission.status !== 'Accepted') return { ok: true, skipped: true };

  const commit = buildCommit(submission, problem, config.folder);
  const entry = {
    key: `${commit.folder}|${submission.language}`,
    title: commit.title,
    language: submission.language,
    at: Date.now(),
  };

  try {
    if (!config.owner || !config.repo || !config.token) {
      throw new Error('Open the extension settings and add your GitHub username, repo and token.');
    }
    const result = await commitFiles(config, commit.files, commit.message);
    const url = `${result.web}/${commit.folder.split('/').map(encodeURIComponent).join('/')}`;
    await remember({ ...entry, state: result.unchanged ? 'unchanged' : 'pushed', url });
    return { ok: true, unchanged: result.unchanged, url };
  } catch (error) {
    // Keep the submission so it can be retried from the popup.
    await remember({ ...entry, state: 'failed', error: error.message, payload: { submission, problem } });
    return { ok: false, error: error.message };
  }
}

async function handle(message) {
  if (message.type === 'push') return push(message);
  if (message.type === 'retry') {
    const { history = [] } = await chrome.storage.local.get('history');
    const item = history.find((entry) => entry.key === message.key && entry.payload);
    return item ? push(item.payload) : { ok: false, error: 'Nothing to retry.' };
  }
  if (message.type === 'test') {
    return { ok: true, ...(await testAccess(await chrome.storage.local.get(DEFAULTS))) };
  }
  return { ok: false, error: 'Unknown request.' };
}

// One push at a time, so two commits never race for the same branch.
let queue = Promise.resolve();

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const run = queue.then(() => handle(message));
  queue = run.catch(() => {});
  run.then(sendResponse, (error) => sendResponse({ ok: false, error: error.message }));
  return true; // reply asynchronously
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.runtime.openOptionsPage();
});
