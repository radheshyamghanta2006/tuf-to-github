// Runs inside the page. Watches the two judge calls the site already makes:
//   POST .../plus/judge/submit        -> your code, language, problem slug
//   GET  .../plus/judge/check-submit  -> the verdict, polled until completed
// It only reads them; requests and responses pass through unchanged.
(() => {
  if (window.__tufGithubSync) return;
  window.__tufGithubSync = true;

  const SUBMIT = /\/plus\/judge\/submit$/;
  const CHECK = /\/plus\/judge\/check-submit$/;
  const pending = new Map(); // submission_id -> submitted code

  const parse = (value) => {
    if (typeof value !== 'string') return value;
    try { return JSON.parse(value); } catch { return null; }
  };

  function classify(method, rawUrl) {
    try {
      const url = new URL(rawUrl, location.href);
      const verb = String(method || 'GET').toUpperCase();
      if (verb === 'POST' && SUBMIT.test(url.pathname)) return { kind: 'submit', url };
      if (verb === 'GET' && CHECK.test(url.pathname)) return { kind: 'check', url };
    } catch { /* not a URL we care about */ }
    return null;
  }

  function handle({ kind, url }, requestBody, responseBody) {
    const response = parse(responseBody);
    if (!response || !response.data) return;

    if (kind === 'submit') {
      const request = parse(requestBody);
      const id = response.data.submission_id;
      if (id && request && request.usercode && request.slug) {
        pending.set(String(id), {
          code: request.usercode,
          language: request.language,
          slug: request.slug,
        });
      }
      return;
    }

    if (response.data.completed !== true) return;
    const id = url.searchParams.get('submission_id');
    const submission = pending.get(id);
    if (!submission) return;
    pending.delete(id);
    window.postMessage({
      source: 'tuf-github-sync',
      submission: {
        ...submission,
        submissionId: id,
        status: response.data.status,
        time: response.data.time,
        memory: response.data.memory,
      },
    }, location.origin);
  }

  const safely = (fn) => {
    try { fn(); } catch (error) { console.warn('[TUF to GitHub]', error); }
  };

  // The site uses axios, which goes through XMLHttpRequest.
  const { open, send } = XMLHttpRequest.prototype;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__tufCall = classify(method, url);
    return open.call(this, method, url, ...rest);
  };
  XMLHttpRequest.prototype.send = function (body) {
    const call = this.__tufCall;
    if (call) {
      this.addEventListener('load', () => safely(() => {
        const textual = !this.responseType || this.responseType === 'text';
        handle(call, body, textual ? this.responseText : this.response);
      }), { once: true });
    }
    return send.call(this, body);
  };

  // Covers the site switching to fetch.
  const originalFetch = window.fetch;
  window.fetch = function (input, init) {
    let call = null;
    let body;
    safely(() => {
      const isRequest = input instanceof Request;
      call = classify((init && init.method) || (isRequest ? input.method : 'GET'),
        isRequest ? input.url : String(input));
      if (call && call.kind === 'submit') {
        body = init && init.body !== undefined ? init.body
          : isRequest ? input.clone().text() : undefined;
      }
    });
    const result = originalFetch.apply(this, arguments);
    if (call) {
      result.then(async (response) => {
        const [sent, received] = await Promise.all([body, response.clone().text()]);
        handle(call, sent, received);
      }).catch(() => { /* the page handles its own request errors */ });
    }
    return result;
  };
})();
