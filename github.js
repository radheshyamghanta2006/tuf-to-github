// Minimal GitHub client: writes several files as one commit.
const API = 'https://api.github.com';

export class GitHubError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const EXPLAIN = {
  401: 'GitHub rejected the token (wrong or expired). Make a new one and save it in the extension settings.',
  403: 'The token is not allowed to do this. It needs "Contents: Read and write" on this repo.',
  404: 'Repo or branch not found. Check the username and repo name, and that the token includes this repo.',
};

async function request(config, method, path, body) {
  const response = await fetch(`${API}/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}${path}`, {
    method,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new GitHubError(response.status, EXPLAIN[response.status] || data.message || `GitHub error ${response.status}`);
  }
  return data;
}

const toBase64 = (text) => {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
};

const encodePath = (path) => path.split('/').map(encodeURIComponent).join('/');

export async function commitFiles(config, files, message) {
  const repo = await request(config, 'GET', '');
  const branch = config.branch || repo.default_branch;
  const web = `${repo.html_url}/tree/${encodePath(branch)}`;

  for (let attempt = 1; ; attempt++) {
    let head;
    try {
      head = (await request(config, 'GET', `/git/ref/heads/${encodePath(branch)}`)).object.sha;
    } catch (error) {
      // A brand-new repo has no commits yet; the first file has to create one.
      if (error.status !== 409 || attempt > 1) throw error;
      await request(config, 'PUT', `/contents/${encodePath(files[0].path)}`, {
        message, content: toBase64(files[0].content),
      });
      continue;
    }

    const parent = await request(config, 'GET', `/git/commits/${head}`);
    const tree = await request(config, 'POST', '/git/trees', {
      base_tree: parent.tree.sha,
      tree: files.map((file) => ({ path: file.path, mode: '100644', type: 'blob', content: file.content })),
    });
    if (tree.sha === parent.tree.sha) return { unchanged: true, web };

    const commit = await request(config, 'POST', '/git/commits', { message, tree: tree.sha, parents: [head] });
    try {
      await request(config, 'PATCH', `/git/refs/heads/${encodePath(branch)}`, { sha: commit.sha });
      return { unchanged: false, web };
    } catch (error) {
      // Someone else pushed in between: rebuild on the new head.
      if (error.status !== 422 || attempt >= 3) throw error;
    }
  }
}

// Creating a loose blob changes nothing visible but proves the token can write.
export async function testAccess(config) {
  const repo = await request(config, 'GET', '');
  try {
    await request(config, 'POST', '/git/blobs', { content: 'access check', encoding: 'utf-8' });
  } catch (error) {
    if (error.status !== 409) throw error; // 409 = empty repo, which is fine
  }
  return { name: repo.full_name, branch: config.branch || repo.default_branch, private: repo.private };
}
