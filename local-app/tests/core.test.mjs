import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../server.mjs';
import { indexContent, proseOnly, validateTopics } from '../model.mjs';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('content metadata ignores code examples containing fake headings and links', () => {
  const markdown = '# Real\n```python\n# Code comment\n[imaginary](missing.md)\n```\n## Also real\n~~~text\n# Not a heading\n~~~';
  const prose = proseOnly(markdown);
  assert.match(prose, /# Real/);
  assert.match(prose, /## Also real/);
  assert.doesNotMatch(prose, /Code comment|imaginary|Not a heading/);
});
function get(port, url, { method = 'GET', host = `127.0.0.1:${port}` } = {}) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: url, method, headers: { host } }, response => {
      const parts = [];
      response.on('data', part => parts.push(part));
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(parts).toString() }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('prerequisites reject cycles, missing targets and duplicate IDs', () => {
  const stage = [{ id: 'start' }];
  const a = { id: 'a', title: 'A', stage: 'start', paths: ['README.md'], prerequisites: [] };
  const b = { id: 'b', title: 'B', stage: 'start', paths: ['README.md'], prerequisites: ['a'] };
  assert.doesNotThrow(() => validateTopics([a, b], stage));
  assert.throws(() => validateTopics([a, { ...b, prerequisites: ['missing'] }], stage), /Unknown prerequisite/);
  assert.throws(() => validateTopics([{ ...a, prerequisites: ['b'] }, b], stage), /cycle/);
  assert.throws(() => validateTopics([a, a], stage), /Duplicate/);
});

test('static server is loopback/read-only and cannot expose source files or traversal', async t => {
  const temp = await mkdtemp(path.join(tmpdir(), 'de-atlas-test-'));
  const dist = path.join(temp, 'dist');
  await mkdir(path.join(dist, 'assets'), { recursive: true });
  await Promise.all([
    writeFile(path.join(dist, 'index.html'), '<h1>Local learning</h1>'),
    writeFile(path.join(dist, 'content.json'), '{"documents":[]}'),
    writeFile(path.join(dist, 'styles.css'), 'body{}'),
    writeFile(path.join(dist, 'assets', 'app.js'), 'export {};'),
    writeFile(path.join(temp, 'private.txt'), 'must not be served'),
  ]);
  const server = await startServer({ port: 0, directory: dist });
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await rm(temp, { recursive: true, force: true }); });
  const port = server.address().port;
  assert.equal(server.address().address, '127.0.0.1');
  const home = await get(port, '/');
  assert.equal(home.status, 200);
  assert.match(home.body, /Local learning/);
  assert.match(home.headers['content-type'], /text\/html/);
  assert.match(home.headers['content-security-policy'], /script-src 'self'/);
  assert.equal(home.headers['x-content-type-options'], 'nosniff');
  assert.equal((await get(port, '/assets/app.js')).status, 200);
  assert.equal((await get(port, '/content.json', { method: 'HEAD' })).body, '');
  assert.equal((await get(port, '/', { method: 'POST' })).status, 405);
  assert.equal((await get(port, '/', { host: 'attacker.example' })).status, 403);
  for (const url of ['/../private.txt', '/assets/../../private.txt', '/%2e%2e/private.txt', '/assets/%2e%2e/%2e%2e/private.txt', '/assets/%252e%252e/private.txt', '/assets/%5c..%5cprivate.txt', '/.env', '/.git/config', '/.cleanup-backup/archive.zip', '/server.mjs', '/assets/', '/assets/%']) {
    const result = await get(port, url);
    assert.ok(result.status === 400 || result.status === 404, `${url}: ${result.status}`);
    assert.doesNotMatch(result.body, /must not be served/);
  }
  try {
    await symlink(path.join(temp, 'private.txt'), path.join(dist, 'assets', 'escape.js'));
  } catch (error) {
    if (!['EPERM', 'EACCES'].includes(error.code)) throw error;
    t.diagnostic('Host does not allow symlink creation; path containment checked with realpath in implementation.');
    return;
  }
  assert.equal((await get(port, '/assets/escape.js')).status, 404);
});

test('built content covers authored learning docs and contains no private paths', async () => {
  const { topics, stages } = await import('../topics.mjs');
  const authored = await indexContent(path.dirname(appRoot), topics, stages);
  const built = JSON.parse(await readFile(path.join(appRoot, 'dist', 'content.json'), 'utf8'));
  assert.deepEqual(built.documents.map(doc => doc.id), authored.documents.map(doc => doc.id));
  assert.ok(built.documents.length >= 68);
  for (const doc of built.documents) {
    assert.ok(doc.title && doc.content && Array.isArray(doc.headings) && Array.isArray(doc.sources));
    assert.doesNotMatch(doc.id, /(?:\.git|\.agents|\.cleanup-backup|node_modules)/);
    if (doc.id.startsWith('local-app/')) assert.ok(['local-app/README.md','local-app/RUNTIME.md','local-app/RUST_AND_MCP.md','local-app/MCP.md'].includes(doc.id));
    if (doc.topicId) assert.ok(topics.some(topic => topic.id === doc.topicId));
  }
  for (const [source, url] of Object.entries(built.assets)) {
    assert.match(source, /\.svg$/);
    assert.match(url, /^\/assets\/[a-zA-Z0-9_-]+\.svg$/);
    assert.ok((await readFile(path.join(appRoot, 'dist', url))).length > 0);
  }
  assert.ok(Number.isFinite(Date.parse(built.builtAt)));
});
