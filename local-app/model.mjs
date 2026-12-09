import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

export const LEARNING_SCOPES = ['README.md', 'DE_Hub', '01_Foundation', '02_Data_Storage', '03_Orchestration_And_Deployment', '04_Data_Processing', '05_System_Design_And_Ops', 'local-app/README.md', 'local-app/RUNTIME.md', 'local-app/RUST_AND_MCP.md', 'local-app/MCP.md'];
const posix = value => value.split(path.sep).join('/');
const within = (root, file) => file === root || file.startsWith(`${root}${path.sep}`);

export function proseOnly(content) {
  let fence = null;
  return content.split('\n').map(line => {
    const marker = line.match(/^\s*(`{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = null;
      return '';
    }
    return fence ? '' : line;
  }).join('\n');
}

async function enumerate(root, relative) {
  const target = path.join(root, relative);
  if (!within(root, await realpath(target))) throw new Error(`Source escapes repository: ${relative}`);
  if ((await stat(target)).isFile()) return [relative];
  const files = [];
  for (const entry of await readdir(target, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) throw new Error(`Symlink excluded from content: ${relative}/${entry.name}`);
    if (entry.name.startsWith('.')) continue;
    const child = posix(path.join(relative, entry.name));
    if (entry.isDirectory()) files.push(...await enumerate(root, child));
    else if (/\.(md|svg)$/i.test(entry.name)) files.push(child);
  }
  return files;
}

export function validateTopics(topics, stages) {
  const stageIds = new Set(stages.map(stage => stage.id));
  const byId = new Map(topics.map(topic => [topic.id, topic]));
  if (stageIds.size !== stages.length || byId.size !== topics.length) throw new Error('Duplicate topic or stage ID');
  for (const topic of topics) {
    if (!topic.id || !topic.title || !stageIds.has(topic.stage)) throw new Error(`Invalid topic/stage: ${topic.id}`);
    if (!Array.isArray(topic.paths) || !topic.paths.length) throw new Error(`Missing content paths: ${topic.id}`);
    for (const prerequisite of topic.prerequisites ?? []) {
      if (!byId.has(prerequisite)) throw new Error(`Unknown prerequisite ${prerequisite} for ${topic.id}`);
    }
  }
  const complete = new Set();
  const visiting = new Set();
  function visit(id) {
    if (visiting.has(id)) throw new Error(`Prerequisite cycle at ${id}`);
    if (complete.has(id)) return;
    visiting.add(id);
    for (const dependency of byId.get(id).prerequisites ?? []) visit(dependency);
    visiting.delete(id);
    complete.add(id);
  }
  for (const id of byId.keys()) visit(id);
}

export async function indexContent(repositoryRoot, topics, stages) {
  const root = await realpath(repositoryRoot);
  validateTopics(topics, stages);
  const files = (await Promise.all(LEARNING_SCOPES.map(scope => enumerate(root, scope)))).flat().sort();
  const markdownFiles = files.filter(file => file.endsWith('.md'));
  for (const topic of topics) {
    for (const sourcePath of topic.paths) {
      if (typeof sourcePath !== 'string' || sourcePath.includes('\\') || sourcePath.split('/').includes('..')) throw new Error(`Invalid topic path: ${sourcePath}`);
      if (!markdownFiles.some(file => file === sourcePath || file.startsWith(`${sourcePath.replace(/\/$/, '')}/`))) {
        throw new Error(`No learning documents for ${topic.id}: ${sourcePath}`);
      }
    }
  }
  const documents = [];
  for (const id of markdownFiles) {
    const content = await readFile(path.join(root, id), 'utf8');
    const prose = proseOnly(content);
    const title = prose.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? path.basename(id, '.md');
    const topic = topics.find(item => item.paths.some(sourcePath => id === sourcePath || id.startsWith(`${sourcePath.replace(/\/$/, '')}/`)));
    const headings = [...prose.matchAll(/^(#{1,6})\s+(.+)$/gm)].map(match => ({ level: match[1].length, text: match[2].trim() }));
    const sources = [...new Set([...prose.matchAll(/\]\((https?:\/\/[^\s)]+)\)/g)].map(match => match[1]))];
    for (const match of prose.matchAll(/\[[^\]\n]*\]\(([^)\n]+)\)/g)) {
      let href = match[1].split('#')[0].trim().replace(/^<|>$/g, '');
      if (!href || /^(?:https?:|mailto:|data:)/i.test(href)) continue;
      href = decodeURIComponent(href);
      const destination = path.resolve(root, path.dirname(id), href);
      if (!within(root, destination)) throw new Error(`Link escapes repository: ${id} -> ${href}`);
      try { await stat(destination); } catch { throw new Error(`Broken link: ${id} -> ${href}`); }
    }
    documents.push({ id, title, content, topicId: topic?.id ?? null, headings, sources });
  }
  return { documents, topics, stages, svgFiles: files.filter(file => file.endsWith('.svg')) };
}
