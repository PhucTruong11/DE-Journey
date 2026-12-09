import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createProjectStore, repositorySnapshot, validateProject } from '../projects.mjs';
import { startServer } from '../server.mjs';
import { laplaptechSeed } from '../project-seed.mjs';

const model = () => ({ name: 'Revenue ELT', nodes: [{ id: 'raw', label: 'Raw orders', tech: 'Python / Parquet', stage: 'raw', x: 10, y: 20, evidence: ['src/ingest.py'] }, { id: 'mart', label: 'Revenue mart', tech: 'dbt', stage: 'model', x: 300, y: 20 }], edges: [{ id: 'build', from: 'raw', to: 'mart', kind: 'data', label: 'Build' }], tasks: [{ id: 'contract', title: 'Review grain', done: false }] });
async function temporary(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'atlas-project-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}
test('project validation rejects invalid graphs, coordinates and paths', () => {
  assert.equal(validateProject({ name: 'Minimal' }).nodes.length, 0);
  for (const invalid of [
    { ...model(), name: '' },
    { ...model(), nodes: [model().nodes[0], model().nodes[0]] },
    { ...model(), edges: [{ id: 'a', from: 'missing', to: 'raw' }] },
    { ...model(), nodes: [{ id: 'a', label: 'A', x: Infinity }] },
    { ...model(), nodes: [{ id: 'a', label: 'A', evidence: ['../../.env'] }] },
    { ...model(), repositoryPath: '../other' },
    { ...model(), repositoryPath: '\\\\server\\share' },
    { ...model(), repositoryUrl: 'javascript:alert(1)' },
    { ...model(), repositoryUrl: 'https://token:secret@example.com' },
    { ...model(), tasks: [{ id: 'a', title: 'Task', done: 'yes' }] },
  ]) assert.throws(() => validateProject(invalid));
  assert.equal(validateProject({ ...model(), id: 'forged', revision: 999, snapshot: { forged: true } }).snapshot, undefined);
});
test('file-evidenced project seed permits safe workflow evidence without allowing other hidden paths', () => {
  const seed = validateProject(laplaptechSeed);
  assert.ok(seed.nodes.some(node => node.evidence.includes('.github/workflows/validate.yml')));
  for (const evidence of ['.env', '.git/config', '.cosmos/runtime.yml', '.github/config.yml', '.github/workflows/../../.env', '.github/workflows/invalid.py', '.github/workflows/.hidden.yml']) {
    assert.throws(() => validateProject({ name: 'Unsafe evidence', nodes: [{ id: 'a', label: 'A', evidence: [evidence] }] }));
  }
});

test('hierarchy validation and portable project links preserve legacy defaults without accepting cycles', async t => {
  const basic = model();
  assert.equal(validateProject(basic).nodes[0].parentId, '');
  assert.deepEqual(validateProject(basic).links, []);
  const hierarchy = { ...basic, nodes: [{ ...basic.nodes[0], parentId: 'mart' }, basic.nodes[1]], links: [{ id:'related', targetProjectId:'portable-other-project', kind:'workflow', label:'Downstream consumer' }] };
  assert.equal(validateProject(hierarchy).links[0].targetProjectId, 'portable-other-project');
  for (const nodes of [
    [{ ...basic.nodes[0], parentId: 'missing' }, basic.nodes[1]],
    [{ ...basic.nodes[0], parentId: 'raw' }, basic.nodes[1]],
    [{ ...basic.nodes[0], parentId: 'mart' }, { ...basic.nodes[1], parentId: 'raw' }],
  ]) assert.throws(() => validateProject({ ...basic, nodes }));
  assert.throws(() => validateProject({ ...basic, links:[{ id:'x', targetProjectId:'../bad', kind:'data' }] }));
  assert.throws(() => validateProject({ ...basic, links:[{ id:'x', targetProjectId:'other', kind:'execute' }] }));
  const directory = await temporary(t);
  const legacy = { ...basic, id:'legacy', revision:1, updatedAt:'2026-12-09T00:00:00Z', snapshot:null };
  const original = JSON.stringify({version:1,projects:[legacy]});
  await writeFile(path.join(directory,'projects.json'),original);
  const restored = (await createProjectStore(directory).list())[0];
  assert.equal(restored.nodes[0].parentId,''); assert.deepEqual(restored.links,[]);
  assert.equal(await readFile(path.join(directory,'projects.json'),'utf8'), original);
});
test('project store persists models, rejects stale writes and preserves corrupt storage', async t => {
  const directory = await temporary(t), store = createProjectStore(directory);
  assert.deepEqual(await store.list(), []);
  const first = await store.create({ ...model(), id: 'forged', revision: 30, snapshot: { forged: true } });
  assert.notEqual(first.id, 'forged');
  assert.equal(first.revision, 1);
  assert.equal(first.snapshot, null);
  assert.deepEqual(await createProjectStore(directory).list(), [first]);
  const concurrent = await Promise.allSettled([store.update(first.id, { ...first, name: 'A' }), store.update(first.id, { ...first, name: 'B' })]);
  assert.equal(concurrent.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(concurrent.find(r => r.status === 'rejected').reason.status, 409);
  const updated = (await store.list())[0];
  assert.equal(updated.revision, 2);
  await assert.rejects(store.remove(updated.id, 1), { status: 409 });
  assert.deepEqual(await store.remove(updated.id, updated.revision), { ok: true });
  await writeFile(path.join(directory, 'projects.json'), '{corrupt');
  await assert.rejects(store.list(), /invalid/);
  await assert.rejects(store.create({ name: 'Do not overwrite' }), /invalid/);
  assert.equal(await readFile(path.join(directory, 'projects.json'), 'utf8'), '{corrupt');
});
test('repository refresh inspects bounded file metadata without exposing content or changing the model', async t => {
  const directory = await temporary(t), repository = path.join(directory, 'repo');
  await mkdir(path.join(repository, 'dags'), { recursive: true });
  await mkdir(path.join(repository, 'data'), { recursive: true });
  await mkdir(path.join(repository, '.git'), { recursive: true });
  for (const stage of ['raw', 'bronze', 'silver', 'gold']) {
    await mkdir(path.join(repository, 'dbt', 'models', stage), { recursive: true });
    await writeFile(path.join(repository, 'dbt', 'models', stage, 'orders.sql'), 'SELECT 1');
  }
  await Promise.all([
    writeFile(path.join(repository, 'dbt_project.yml'), 'secret content must never leave file'),
    writeFile(path.join(repository, 'dags', 'orders.py'), 'credentials = "not returned"'),
    writeFile(path.join(repository, '.env'), 'SECRET=never'),
    writeFile(path.join(repository, 'credentials.yml'), 'SECRET=never'),
    writeFile(path.join(repository, 'data', 'customers.sql'), 'private payload'),
    writeFile(path.join(repository, '.git', 'config'), 'private remote'),
  ]);
  const store = createProjectStore(path.join(directory, 'store'));
  const initial = await store.create({ ...model(), repositoryPath: repository });
  const result = await store.refresh(initial.id, initial.revision);
  assert.deepEqual(result.nodes, initial.nodes);
  assert.deepEqual(result.edges, initial.edges);
  assert.equal(result.snapshot.source, 'file-snapshot');
  assert.equal(result.snapshot.changes, null);
  assert.equal(result.snapshot.files.length, 6);
  for (const stage of ['raw', 'bronze', 'silver', 'gold']) assert.ok(result.snapshot.files.some(file => file.path === `dbt/models/${stage}/orders.sql`));
  assert.ok(result.snapshot.signals.some(signal => signal.tech === 'dbt'));
  assert.ok(result.snapshot.files.every(file => typeof file.size === 'number' && file.modifiedAt && !('content' in file)));
  assert.doesNotMatch(JSON.stringify(result.snapshot), /secret content|SECRET|credentials|private payload|\.git|\.env/);
  await writeFile(path.join(repository, 'README.md'), '# Updated architecture');
  await writeFile(path.join(repository, 'dags', 'orders.py'), '# metadata changed; content is still never read');
  await rm(path.join(repository, 'dbt_project.yml'));
  const refreshed = await store.refresh(result.id, result.revision);
  assert.equal(refreshed.snapshot.files.length, 6);
  assert.deepEqual(refreshed.snapshot.changes, { since: result.snapshot.checkedAt, added: ['README.md'], modified: ['dags/orders.py'], removed: ['dbt_project.yml'], partial: false });
  assert.deepEqual(refreshed.nodes, initial.nodes);
  assert.deepEqual(refreshed.edges, initial.edges);
  const partial = await repositorySnapshot(repository, { ...refreshed.snapshot, limitReached: true });
  assert.deepEqual(partial.changes, { since: refreshed.snapshot.checkedAt, added: [], modified: [], removed: [], partial: true });
  const relinkedRepository = path.join(directory, 'other-repo');
  await mkdir(relinkedRepository);
  const relinked = await store.update(refreshed.id, { ...refreshed, repositoryPath: relinkedRepository });
  assert.equal(relinked.snapshot, null);
  assert.equal((await store.refresh(relinked.id, relinked.revision)).snapshot.changes, null);
  await assert.rejects(repositorySnapshot(path.join(directory, 'missing')), { status: 400 });
});
test('repository metadata scan skips directory links outside the linked repository', async t => {
  const directory = await temporary(t), repository = path.join(directory, 'repo'), outside = path.join(directory, 'outside');
  await mkdir(repository); await mkdir(outside);
  await writeFile(path.join(outside, 'outside-model.sql'), 'must not be inspected');
  try { await symlink(outside, path.join(repository, 'escaped-models'), process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) {
    if (!['EPERM', 'EACCES'].includes(error.code)) throw error;
    t.diagnostic('Host does not allow directory links; per-folder realpath containment remains implemented.');
    return;
  }
  const snapshot = await repositorySnapshot(repository);
  assert.deepEqual(snapshot.files, []);
  assert.doesNotMatch(JSON.stringify(snapshot), /outside-model/);
});
function api(port, url, { method = 'GET', body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? undefined : JSON.stringify(body);
    const call = request({ host: '127.0.0.1', port, path: url, method, headers: { 'X-Atlas-Client': '1', ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}), ...headers } }, response => {
      const parts = [];
      response.on('data', part => parts.push(part));
      response.on('end', () => { const text = Buffer.concat(parts).toString(); let value; try { value = JSON.parse(text); } catch { value = text; } resolve({ status: response.statusCode, headers: response.headers, value }); });
    });
    call.on('error', reject); call.end(data);
  });
}
test('project API protects cross-site access and enforces JSON, limits and revisions', async t => {
  const directory = await temporary(t), server = await startServer({ port: 0, directory, projectDirectory: path.join(directory, 'store') });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const port = server.address().port;
  assert.equal((await api(port, '/api/projects', { headers: { 'X-Atlas-Client': '' } })).status, 403);
  assert.equal((await api(port, '/api/projects', { headers: { Origin: 'https://attacker.example' } })).status, 403);
  assert.equal((await api(port, '/api/projects', { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  assert.equal((await api(port, '/api/projects', { headers: { Host: 'attacker.example' } })).status, 403);
  assert.equal((await api(port, '/api/projects', { method: 'OPTIONS' })).status, 405);
  const created = await api(port, '/api/projects', { method: 'POST', body: { project: model() }, headers: { Origin: `http://127.0.0.1:${port}` } });
  assert.equal(created.status, 201);
  assert.equal(created.headers['access-control-allow-origin'], undefined);
  assert.equal((await api(port, '/api/projects')).value.projects.length, 1);
  assert.equal((await api(port, `/api/projects/${created.value.id}`, { method: 'PUT', body: { project: { ...created.value, revision: 0 } } })).status, 409);
  assert.equal((await api(port, '/api/projects', { method: 'POST', body: { project: { name: 'too long', description: 'x'.repeat(1024 * 1024) } } })).status, 413);
  assert.equal((await api(port, '/api/projects', { method: 'POST', body: { project: model() }, headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await api(port, `/api/projects/${created.value.id}`, { method: 'DELETE', body: { revision: created.value.revision } })).status, 200);
});
