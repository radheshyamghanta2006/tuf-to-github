const $ = (id) => document.getElementById(id);
const element = (tag, props) => Object.assign(document.createElement(tag), props);

async function draw() {
  const { owner, repo, token, history = [] } = await chrome.storage.local.get(['owner', 'repo', 'token', 'history']);
  $('repo').textContent = owner && repo && token ? `Pushing to ${owner}/${repo}` : 'Not set up yet. Open Settings.';

  $('history').replaceChildren(...history.map((entry) => {
    const item = element('li');
    const label = `${entry.title} (${entry.language})`;
    item.append(entry.url
      ? element('a', { href: entry.url, target: '_blank', textContent: label })
      : element('span', { textContent: label }));
    item.append(element('small', {
      className: entry.state === 'failed' ? 'failed' : '',
      textContent: `${entry.state === 'failed' ? entry.error : entry.state} · ${new Date(entry.at).toLocaleString()}`,
    }));
    if (entry.state === 'failed') {
      const retry = element('button', { textContent: 'Retry' });
      retry.addEventListener('click', async () => {
        retry.disabled = true;
        await chrome.runtime.sendMessage({ type: 'retry', key: entry.key });
        draw();
      });
      item.append(retry);
    }
    return item;
  }));
}

$('settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
draw();
