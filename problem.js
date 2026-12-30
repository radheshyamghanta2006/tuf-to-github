// Turns the takeUforward problem panel into Markdown for the README.
(() => {
  const PANEL = '[class*="ProblemPanel-module"][class*="__content"]';
  // Interactive widgets and promos that are not part of the question.
  const SKIP = 'script,style,svg,button,input,label,[class*="gamification"],[class*="ExplainProblemCta"]';

  const escapeText = (text) => text
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\*/g, '\\*')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;');

  const children = (node) => [...node.childNodes].map(render).join('');

  function render(node) {
    if (node.nodeType === 3) return escapeText(node.textContent);
    if (node.nodeType !== 1 || node.matches(SKIP)) return '';

    const tag = node.tagName.toLowerCase();
    const inner = () => children(node).trim();
    const wrap = (mark) => (inner() ? `${mark}${inner()}${mark}` : '');

    switch (tag) {
      case 'p': return `\n\n${inner()}\n\n`;
      case 'br': return '\n';
      case 'strong': case 'b': return wrap('**');
      case 'em': case 'i': return wrap('*');
      case 'code': return `\`${node.textContent}\``;
      case 'pre': return `\n\n\`\`\`\n${node.textContent.replace(/\n+$/, '')}\n\`\`\`\n\n`;
      case 'sup': case 'sub': return `<${tag}>${inner()}</${tag}>`;
      case 'h1': case 'h2': case 'h3': case 'h4': return `\n\n### ${inner()}\n\n`;
      case 'ul': case 'ol': {
        const items = [...node.children].filter((c) => c.tagName === 'LI')
          .map((li, i) => `${tag === 'ol' ? `${i + 1}.` : '-'} ${children(li).trim().replace(/\n+/g, ' ')}`);
        return `\n\n${items.join('\n')}\n\n`;
      }
      case 'a': {
        const href = node.getAttribute('href');
        return href ? `[${inner()}](${new URL(href, 'https://takeuforward.org').href})` : inner();
      }
      case 'img': {
        const src = node.getAttribute('src');
        return src ? `\n\n![${node.getAttribute('alt') || 'figure'}](${new URL(src, 'https://takeuforward.org').href})\n\n` : '';
      }
      case 'tr': return `\n| ${[...node.children].map((c) => children(c).trim().replace(/\|/g, '\\|')).join(' | ')} |`;
      case 'table': {
        const rows = [...node.querySelectorAll('tr')].map((tr) => render(tr).trim());
        if (!rows.length) return '';
        const columns = node.querySelector('tr').children.length;
        rows.splice(1, 0, `|${' --- |'.repeat(columns)}`);
        return `\n\n${rows.join('\n')}\n\n`;
      }
      case 'section': return renderSection(node);
      case 'div': return `\n${children(node)}\n`;
      default: return children(node);
    }
  }

  // Examples read best as a code block; everything else renders normally.
  function renderSection(section) {
    const heading = section.querySelector('h3');
    const title = heading ? heading.textContent.trim() : '';
    if (/^example/i.test(title) && !section.querySelector('img,table')) {
      const lines = [...section.querySelectorAll('p,pre')]
        .map((p) => p.textContent.replace(/\u00a0/g, ' ').trim())
        .filter(Boolean);
      if (lines.length) return `\n\n### ${title}\n\n\`\`\`\n${lines.join('\n')}\n\`\`\`\n\n`;
    }
    return `\n\n${children(section)}\n\n`;
  }

  function read(doc) {
    const panel = doc.querySelector(PANEL);
    if (!panel) return null;
    const heading = panel.parentElement.querySelector('h1') || doc.querySelector('h1');
    let title = '';
    if (heading) {
      const copy = heading.cloneNode(true);
      [...copy.children].forEach((badge) => badge.remove()); // e.g. the POTD badge
      title = copy.textContent.trim();
    }
    const body = children(panel)
      .split('\n').map((line) => line.replace(/[ \t]+$/, '').replace(/^[ \t]+(?!\d+\. |- )/, ''))
      .join('\n').replace(/\n{3,}/g, '\n\n').trim();
    return body ? { title, body } : null;
  }

  async function load(slug) {
    const path = `/practice/dsa/${slug}`;
    // The server-rendered page is the same whichever tab you have open.
    try {
      const response = await fetch(path, { credentials: 'include' });
      if (response.ok) {
        const found = read(new DOMParser().parseFromString(await response.text(), 'text/html'));
        if (found) return { ...found, url: `${location.origin}${path}` };
      }
    } catch { /* fall back to the page on screen */ }

    const onThisProblem = location.pathname.split('/').includes(slug);
    const live = onThisProblem ? read(document) : null;
    const url = onThisProblem ? `${location.origin}${location.pathname}` : `${location.origin}${path}`;
    return { title: '', body: '', ...live, url };
  }

  globalThis.TUFProblem = { load, read };
})();
