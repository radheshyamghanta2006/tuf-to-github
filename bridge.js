// Passes a finished submission to the background worker and shows the result.
(() => {
  let box;
  let timer;

  function toast(message, { link, error, keep } = {}) {
    if (!box) {
      box = document.createElement('div');
      box.id = 'tuf-github-toast';
      box.style.cssText = 'position:fixed;right:20px;bottom:56px;z-index:2147483647;max-width:340px;'
        + 'padding:12px 16px;border-radius:8px;font:13px/1.45 system-ui,sans-serif;color:#fff;'
        + 'box-shadow:0 6px 24px rgba(0,0,0,.4)';
    }
    box.style.background = error ? '#8e1c1c' : '#1f2328';
    box.textContent = message;
    if (link) {
      const a = document.createElement('a');
      a.href = link;
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.textContent = ' View on GitHub';
      a.style.cssText = 'color:#79c0ff;text-decoration:underline';
      box.append(a);
    }
    document.documentElement.append(box);
    clearTimeout(timer);
    if (!keep) timer = setTimeout(() => box.remove(), error ? 12000 : 6000);
  }

  window.addEventListener('message', async (event) => {
    if (event.source !== window || event.origin !== location.origin) return;
    if (!event.data || event.data.source !== 'tuf-github-sync') return;

    const { submission } = event.data;
    if (!/^[a-z0-9-]+$/i.test(submission.slug || '')) return;

    try {
      const problem = await globalThis.TUFProblem.load(submission.slug);
      const result = await chrome.runtime.sendMessage({ type: 'push', submission, problem });
      if (result.skipped) return;
      if (!result.ok) toast(`GitHub push failed: ${result.error}`, { error: true });
      else if (result.unchanged) toast('Already on GitHub, nothing changed.', { link: result.url });
      else toast('Pushed to GitHub.', { link: result.url });
    } catch (error) {
      toast(`GitHub push failed: ${error.message}. Refresh this page and submit again.`, { error: true });
    }
  });
})();
