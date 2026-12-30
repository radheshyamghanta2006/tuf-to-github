// Decides where each submission goes and what the files contain.
const EXTENSIONS = {
  cpp: 'cpp', 'c++': 'cpp', c: 'c', java: 'java', python: 'py', python3: 'py', py: 'py',
  javascript: 'js', js: 'js', typescript: 'ts', ts: 'ts', csharp: 'cs', 'c#': 'cs',
  go: 'go', golang: 'go', rust: 'rs', kotlin: 'kt', swift: 'swift', ruby: 'rb', php: 'php',
  dart: 'dart', scala: 'scala', sql: 'sql', mysql: 'sql', postgresql: 'sql', postgres: 'sql',
};

export const extensionFor = (language) => EXTENSIONS[String(language).toLowerCase()] || 'txt';

const titleFromSlug = (slug) => slug.split('-').filter(Boolean)
  .map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');

export function cleanFolder(path) {
  return String(path || '').split(/[\\/]+/)
    .map((part) => part.trim())
    .filter((part) => part && part !== '.' && part !== '..')
    .join('/');
}

export function buildCommit(submission, problem, baseFolder) {
  const title = problem.title || titleFromSlug(submission.slug);
  const number = title.match(/^(\d+)\./);
  const name = number ? `${number[1].padStart(4, '0')}-${submission.slug}` : submission.slug;
  const folder = [cleanFolder(baseFolder), name].filter(Boolean).join('/');

  const readme = [
    `# ${title}`,
    `[Open on takeUforward](${problem.url})`,
    problem.body || '_The question text could not be read; use the link above._',
  ].join('\n\n');

  const stats = [
    `Status: ${submission.status}`,
    submission.time && `Time: ${submission.time}`,
    submission.memory && `Memory: ${submission.memory}`,
  ].filter(Boolean).join('\n');

  return {
    title,
    folder,
    message: `Solve ${title} (${submission.language})\n\n${stats}`,
    files: [
      { path: `${folder}/README.md`, content: `${readme}\n` },
      { path: `${folder}/solution.${extensionFor(submission.language)}`, content: `${submission.code.replace(/\s+$/, '')}\n` },
    ],
  };
}
