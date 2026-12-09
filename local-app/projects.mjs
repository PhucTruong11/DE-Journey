import { randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, realpath, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

export class ProjectError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const invalid = message => { throw new ProjectError(400, message); };
const record = value => value && typeof value === 'object' && !Array.isArray(value);
function text(value = '', name, max = 4000) {
  if (typeof value !== 'string' || value.length > max || value.includes('\0')) invalid(`${name}: invalid text`);
  return value;
}
function list(value = [], name, max) {
  if (!Array.isArray(value) || value.length > max) invalid(`${name}: invalid list`);
  return value;
}
function choice(value, options, name) {
  if (!options.includes(value)) invalid(`${name}: invalid value`);
  return value;
}
function identifier(value, name) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(value)) invalid(`${name}: invalid identifier`);
  return value;
}
function unique(items, name) {
  if (new Set(items.map(item => item.id)).size !== items.length) invalid(`${name}: duplicate identifier`);
  return items;
}
function relativeEvidence(value) {
  const result = text(value, 'evidence', 500).replaceAll('\\', '/');
  const workflow = /^\.github\/workflows\/[a-zA-Z0-9][a-zA-Z0-9_.-]{0,150}\.ya?ml$/.test(result);
  if (!result || result.startsWith('/') || (!workflow && result.split('/').some(p => p === '..' || p.startsWith('.'))) || /^[a-z]+:/i.test(result)) invalid('evidence: use a relative repository source path; hidden paths are restricted to .github/workflows/*.yml');
  return result;
}

// Unknown fields are discarded; server-owned revision/snapshot are never accepted from imports.
export function validateProject(value) {
  if (!record(value)) invalid('project must be an object');
  const name = text(value.name, 'name', 160).trim();
  if (!name) invalid('name is required');
  const repositoryPath = text(value.repositoryPath, 'repositoryPath', 1000).trim();
  if (repositoryPath && (!path.isAbsolute(repositoryPath) || repositoryPath.startsWith('\\\\') || repositoryPath.startsWith('//') || path.resolve(repositoryPath) === path.parse(path.resolve(repositoryPath)).root)) invalid('repositoryPath must be a local absolute directory below a filesystem root');
  const repositoryUrl = text(value.repositoryUrl, 'repositoryUrl', 1000).trim();
  if (repositoryUrl) {
    let url;
    try { url = new URL(repositoryUrl); } catch { invalid('repositoryUrl must use https'); }
    if (url.protocol !== 'https:' || url.username || url.password) invalid('repositoryUrl must use https without credentials');
  }
  const nodes = unique(list(value.nodes, 'nodes', 200).map(node => {
    if (!record(node)) invalid('node must be an object');
    const result = { id: identifier(node.id, 'node.id') };
    for (const field of ['label', 'tech', 'stage', 'description', 'grain', 'key', 'time', 'loading', 'quality']) result[field] = text(node[field], `node.${field}`, field === 'label' || field === 'tech' || field === 'stage' ? 160 : 4000);
    if (!result.label.trim()) invalid('node.label is required');
    for (const axis of ['x', 'y']) {
      const coordinate = node[axis] ?? 0;
      if (typeof coordinate !== 'number' || !Number.isFinite(coordinate) || coordinate < 0 || coordinate > 10000) invalid(`node.${axis}: invalid coordinate`);
      result[axis] = coordinate;
    }
    result.status = choice(node.status ?? 'planned', ['planned', 'implemented', 'needs-review'], 'node.status');
    result.evidence = list(node.evidence, 'evidence', 30).map(relativeEvidence);
    result.parentId = node.parentId === undefined || node.parentId === '' ? '' : identifier(node.parentId, 'node.parentId');
    return result;
  }), 'nodes');
  const nodeIds = new Set(nodes.map(node => node.id));
  const parents = new Map(nodes.map(node => [node.id, node.parentId]));
  for (const node of nodes) {
    if (node.parentId && !nodeIds.has(node.parentId)) invalid('node.parentId does not exist');
    const visited = new Set([node.id]);
    for (let parent = node.parentId; parent; parent = parents.get(parent)) {
      if (visited.has(parent)) invalid('node hierarchy contains a cycle');
      visited.add(parent);
    }
  }
  const edges = unique(list(value.edges, 'edges', 500).map(edge => {
    if (!record(edge)) invalid('edge must be an object');
    const result = { id: identifier(edge.id, 'edge.id'), from: identifier(edge.from, 'edge.from'), to: identifier(edge.to, 'edge.to'), kind: choice(edge.kind ?? 'data', ['data', 'control', 'metadata'], 'edge.kind'), label: text(edge.label, 'edge.label', 160) };
    if (!nodeIds.has(result.from) || !nodeIds.has(result.to)) invalid('edge endpoint does not exist');
    return result;
  }), 'edges');
  const tasks = unique(list(value.tasks, 'tasks', 200).map(task => {
    if (!record(task) || typeof task.done !== 'boolean') invalid('task must include a boolean done');
    const title = text(task.title, 'task.title', 500).trim();
    if (!title) invalid('task.title is required');
    return { id: identifier(task.id, 'task.id'), title, done: task.done };
  }), 'tasks');
  const links = unique(list(value.links, 'links', 100).map(link => {
    if (!record(link)) invalid('project link must be an object');
    return { id: identifier(link.id, 'link.id'), targetProjectId: identifier(link.targetProjectId, 'link.targetProjectId'), kind: choice(link.kind ?? 'workflow', ['workflow', 'data', 'reference'], 'link.kind'), label: text(link.label, 'link.label', 240) };
  }), 'links');
  return { name, description: text(value.description, 'description'), question: text(value.question, 'question'), repositoryPath, repositoryUrl, status: choice(value.status ?? 'planning', ['planning', 'active', 'paused', 'completed'], 'status'), nodes, edges, tasks, links };
}

const excluded = /^(?:\.|node_modules$|data$|logs?$|target$|dist$|build$|venv$|__pycache__$|site-packages$|secrets?$|credentials?$)/i;
const secretName = /(?:secret|credential|password|token|private|\.pem$|\.key$|\.pfx$|\.p12$)/i;
const sourceExtension = new Set(['.md', '.py', '.sql', '.yml', '.yaml', '.toml', '.mjs', '.js', '.ts', '.rs']);
async function linkedRoot(directory) {
  try {
    const root = await realpath(directory);
    if (root.startsWith('\\\\') || root.startsWith('//') || !(await stat(root)).isDirectory() || root === path.parse(root).root) invalid('repositoryPath must point to a local directory below a filesystem root');
    return root;
  } catch (error) {
    if (error instanceof ProjectError) throw error;
    throw new ProjectError(400, 'Linked repository directory is unavailable');
  }
}
export async function repositorySnapshot(directory, previous = null) {
  if (!directory) invalid('Link a repository directory before refreshing');
  const root = await linkedRoot(directory), files = [], signals = new Map();
  let limitReached = false, visited = 0;
  async function walk(folder, depth) {
    let entries;
    try {
      const actual = await realpath(folder);
      if (actual !== root && !actual.startsWith(`${root}${path.sep}`)) { limitReached = true; return; }
      entries = await readdir(actual, { withFileTypes: true });
    }
    catch { limitReached = true; return; }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (++visited > 3000 || files.length >= 300) { limitReached = true; return; }
      if (excluded.test(entry.name) || secretName.test(entry.name) || entry.isSymbolicLink()) continue;
      const filename = path.join(folder, entry.name);
      if (entry.isDirectory()) {
        if (depth < 5) await walk(filename, depth + 1); else limitReached = true;
        continue;
      }
      if (!entry.isFile() || (!sourceExtension.has(path.extname(entry.name).toLowerCase()) && !/^Dockerfile$/i.test(entry.name))) continue;
      let actual, metadata;
      try { actual = await realpath(filename); if (!actual.startsWith(`${root}${path.sep}`)) continue; metadata = await stat(actual); }
      catch { limitReached = true; continue; }
      if (!metadata.isFile() || metadata.size > 2 * 1024 * 1024) continue;
      const relative = path.relative(root, actual).split(path.sep).join('/');
      files.push({ path: relative, size: metadata.size, modifiedAt: metadata.mtime.toISOString() });
      const technologies = [];
      if (entry.name === 'dbt_project.yml') technologies.push('dbt');
      if (/^(?:Dockerfile|docker-compose.*\.ya?ml|compose\.ya?ml)$/i.test(entry.name)) technologies.push('Docker');
      if (relative.split('/').includes('dags') && entry.name.endsWith('.py')) technologies.push('Airflow (filename signal)');
      if (entry.name.endsWith('.py')) technologies.push('Python');
      if (entry.name.endsWith('.sql')) technologies.push('SQL');
      for (const tech of technologies) { if (!signals.has(tech)) signals.set(tech, []); signals.get(tech).push(relative); }
    }
  }
  await walk(root, 0);
  let changes = null;
  if (previous) {
    const before = new Map(previous.files.map(file => [file.path, file]));
    const after = new Map(files.map(file => [file.path, file]));
    changes = {
      since: previous.checkedAt,
      added: files.filter(file => !before.has(file.path)).map(file => file.path),
      modified: files.filter(file => { const old = before.get(file.path); return old && (old.size !== file.size || old.modifiedAt !== file.modifiedAt); }).map(file => file.path),
      removed: previous.files.filter(file => !after.has(file.path)).map(file => file.path),
      partial: Boolean(previous.limitReached || limitReached),
    };
  }
  return { source: 'file-snapshot', checkedAt: new Date().toISOString(), files, signals: [...signals].map(([tech, paths]) => ({ tech, files: paths })), limitReached, changes };
}

export function createProjectStore(directory) {
  const filename = path.join(path.resolve(directory), 'projects.json');
  let queue = Promise.resolve();
  async function read() {
    let body;
    try { body = await readFile(filename, 'utf8'); }
    catch (error) { if (error.code === 'ENOENT') return []; throw new ProjectError(500, 'Project storage is unavailable'); }
    try {
      const saved = JSON.parse(body);
      if (saved.version !== 1 || !Array.isArray(saved.projects) || saved.projects.length > 100) throw new Error();
      const projects = saved.projects.map(project => {
        const authored = validateProject(project);
        identifier(project.id, 'id');
        if (!Number.isInteger(project.revision) || project.revision < 1 || !Number.isFinite(Date.parse(project.updatedAt)) || !(project.snapshot === null || record(project.snapshot))) throw new Error();
        return { ...authored, id: project.id, revision: project.revision, updatedAt: project.updatedAt, snapshot: project.snapshot };
      });
      unique(projects, 'projects');
      return projects;
    } catch { throw new ProjectError(500, 'Project storage is invalid; preserve projects.json and restore a valid backup'); }
  }
  async function save(projects) {
    await mkdir(path.dirname(filename), { recursive: true });
    const temporary = `${filename}.${randomUUID()}.tmp`;
    await writeFile(temporary, JSON.stringify({ version: 1, projects }, null, 2), { encoding: 'utf8', flag: 'wx', mode: 0o600 });
    await rename(temporary, filename);
  }
  function mutate(action) {
    const pending = queue.then(async () => {
      const projects = await read();
      const result = await action(projects);
      await save(projects);
      return result;
    });
    queue = pending.catch(() => {});
    return pending;
  }
  function current(projects, id, revision) {
    const project = projects.find(p => p.id === id);
    if (!project) throw new ProjectError(404, 'Project not found');
    if (!Number.isInteger(revision) || revision !== project.revision) throw new ProjectError(409, 'Project changed. Reload it before saving to avoid overwriting another edit.');
    return project;
  }
  return {
    async list() { await queue; return read(); },
    create(value) { return mutate(async projects => {
      if (projects.length >= 100) invalid('Project limit reached (100)');
      const authored = validateProject(value);
      if (authored.repositoryPath) await linkedRoot(authored.repositoryPath);
      const project = { ...authored, id: randomUUID(), revision: 1, updatedAt: new Date().toISOString(), snapshot: null };
      projects.push(project);
      return project;
    }); },
    update(id, value) { return mutate(async projects => {
      const old = current(projects, id, value?.revision), authored = validateProject(value);
      if (authored.repositoryPath) await linkedRoot(authored.repositoryPath);
      const project = { ...authored, id, revision: old.revision + 1, updatedAt: new Date().toISOString(), snapshot: authored.repositoryPath === old.repositoryPath ? old.snapshot : null };
      projects[projects.indexOf(old)] = project;
      return project;
    }); },
    remove(id, revision) { return mutate(projects => { const old = current(projects, id, revision); projects.splice(projects.indexOf(old), 1); return { ok: true }; }); },
    refresh(id, revision) { return mutate(async projects => { const old = current(projects, id, revision); const project = { ...old, snapshot: await repositorySnapshot(old.repositoryPath, old.snapshot), revision: old.revision + 1, updatedAt: new Date().toISOString() }; projects[projects.indexOf(old)] = project; return project; }); },
  };
}
