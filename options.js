const fields = ['owner', 'repo', 'token', 'branch', 'folder'];
const $ = (id) => document.getElementById(id);

chrome.storage.local.get([...fields, 'onlyAccepted']).then((saved) => {
  for (const field of fields) $(field).value = saved[field] || '';
  $('onlyAccepted').checked = saved.onlyAccepted !== false;
});

function show(message, error = false) {
  $('status').textContent = message;
  $('status').className = error ? 'error' : '';
}

$('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(fields.map((field) => [field, $(field).value.trim()]));

  // Accept a pasted repo URL in either box.
  const url = `${values.repo} ${values.owner}`.match(/github\.com[/:]([\w.-]+)\/([\w.-]+)/);
  if (url) [, values.owner, values.repo] = url;
  values.repo = values.repo.replace(/\.git$/, '');
  $('owner').value = values.owner;
  $('repo').value = values.repo;

  await chrome.storage.local.set({ ...values, onlyAccepted: $('onlyAccepted').checked });
  show('Saved. Testing...');
  const result = await chrome.runtime.sendMessage({ type: 'test' });
  if (result.ok) {
    show(`Connected to ${result.name} (${result.private ? 'private' : 'public'}), branch ${result.branch}. `
      + 'Refresh any open takeUforward tab, then submit.');
  } else {
    show(result.error, true);
  }
});
