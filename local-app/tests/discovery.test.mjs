import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {discoverProject} from '../discovery.mjs';
import {createProjectStore,validateProject} from '../projects.mjs';
import {startServer} from '../server.mjs';

async function fixture(t){
  const directory=await mkdtemp(path.join(tmpdir(),'atlas-discovery-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  const repository=path.join(directory,'repo');await mkdir(path.join(repository,'dbt','target'),{recursive:true});
  return {directory,repository,manifest:path.join(repository,'dbt','target','manifest.json')};
}
async function file(repository,name,content='not read as SQL/data'){
  const filename=path.join(repository,...name.split('/'));await mkdir(path.dirname(filename),{recursive:true});await writeFile(filename,content);
}
function resource(id,original_file_path,depends_on=[]){
  const resource_type=id.split('.')[0];
  return {unique_id:id,name:id.split('.').at(-1),resource_type,original_file_path,schema:'public',config:{materialized:'view',password:'secret-config-sentinel'},depends_on:{nodes:depends_on},raw_code:'secret-SQL-sentinel',compiled_code:'secret-compiled-sentinel',meta:{credentials:'secret-meta-sentinel'}};
}

test('manifest discovery projects hierarchy/dependencies while omitting SQL, secret fields and unsafe paths',async t=>{
  const f=await fixture(t);
  for(const name of ['models/sources.yml','models/bronze/orders.sql','models/silver/orders.sql','models/gold/orders.sql'])await file(f.repository,`dbt/${name}`);
  const source='source.app.raw.orders',bronze='model.app.bronze_orders',silver='model.app.silver_orders',gold='model.app.gold_orders';
  await writeFile(f.manifest,JSON.stringify({metadata:{generated_at:'2026-12-08T00:00:00Z',env:{password:'secret-env-sentinel'}},sources:{[source]:resource(source,'models/sources.yml')},nodes:{
    [bronze]:resource(bronze,'models/bronze/orders.sql',[source]),
    [silver]:resource(silver,'models\\silver\\orders.sql',[bronze]),
    [gold]:resource(gold,'models/gold/orders.sql',[silver,silver]),
    'model.app.unsafe':resource('model.app.unsafe','../../.env'),
    'test.app.secret':resource('test.app.secret','models/sources.yml'),
  }}));
  const proposal=await discoverProject({repositoryPath:f.repository});
  assert.equal(proposal.source,'dbt-manifest');assert.equal(proposal.state,'ready');
  assert.equal(proposal.manifestGeneratedAt,'2026-12-08T00:00:00.000Z');assert.ok(Number.isFinite(Date.parse(proposal.sourceModifiedAt)));
  assert.equal(proposal.nodes.find(node=>node.id==='sync-dbt').parentId,'');
  for(const name of ['bronze_orders','silver_orders','gold_orders']){
    const node=proposal.nodes.find(node=>node.label===name);assert.ok(node);assert.ok(node.parentId.startsWith('sync-dbt-'));assert.equal(node.grain,'');assert.equal(node.key,'');
  }
  assert.equal(proposal.edges.length,3);
  assert.deepEqual(proposal.nodes.find(node=>node.label==='silver_orders').evidence,['dbt/models/silver/orders.sql']);
  assert.equal(validateProject({name:'Preview only',nodes:proposal.nodes,edges:proposal.edges}).nodes.length,proposal.nodes.length);
  assert.doesNotMatch(JSON.stringify(proposal),/secret-|\.env|raw_code|compiled_code|password|credentials/);
  assert.deepEqual((await discoverProject({repositoryPath:f.repository})).nodes.map(node=>node.id),proposal.nodes.map(node=>node.id));
});

test('filename fallback never reads source contents or fabricates dependency edges',async t=>{
  const f=await fixture(t);
  await file(f.repository,'dbt/dbt_project.yml','password=secret-file-sentinel');
  await file(f.repository,'dbt/models/gold/revenue.sql','SELECT secret-file-sentinel');
  await file(f.repository,'infra/project/dags/daily.py','raise Exception("secret-file-sentinel")');
  await file(f.repository,'ingestion/source.py','secret-file-sentinel');
  await file(f.repository,'.env','secret-file-sentinel');
  await file(f.repository,'credentials.yml','secret-file-sentinel');
  const proposal=await discoverProject({repositoryPath:f.repository});
  assert.equal(proposal.source,'repo-files');assert.equal(proposal.state,'ready');assert.deepEqual(proposal.edges,[]);
  assert.ok(proposal.nodes.every(node=>node.status==='needs-review'));
  assert.ok(proposal.nodes.some(node=>node.tech==='Airflow'));
  assert.ok(proposal.nodes.some(node=>node.tech==='Python'));
  assert.doesNotMatch(JSON.stringify(proposal),/secret-file-sentinel|\.env|credentials\.yml/);
});

test('invalid, oversized or escaped manifests fail closed; discovery stays bounded',async t=>{
  const f=await fixture(t);
  await writeFile(f.manifest,'{bad');assert.equal((await discoverProject({repositoryPath:f.repository})).state,'unavailable');
  await writeFile(f.manifest,' '.repeat(16*1024*1024+1));assert.equal((await discoverProject({repositoryPath:f.repository})).state,'unavailable');
  await file(f.repository,'dbt/models/model.sql');
  const nodes=Object.fromEntries(Array.from({length:205},(_,i)=>{const id=`model.app.item_${String(i).padStart(3,'0')}`;return [id,resource(id,'models/model.sql')];}));
  await writeFile(f.manifest,JSON.stringify({nodes,sources:{}}));
  const proposal=await discoverProject({repositoryPath:f.repository});assert.equal(proposal.truncated,true);assert.ok(proposal.nodes.length<=200);
  assert.equal((await discoverProject({repositoryPath:path.join(f.directory,'missing')})).state,'unavailable');
  assert.equal((await discoverProject({})).state,'unavailable');
  const outside=path.join(f.directory,'outside');await mkdir(outside);await writeFile(path.join(outside,'manifest.json'),JSON.stringify({nodes,sources:{}}));
  await rm(f.manifest);
  try{await symlink(path.join(outside,'manifest.json'),f.manifest,process.platform==='win32'?'file':undefined);}
  catch(error){if(!['EPERM','EACCES'].includes(error.code))throw error;t.diagnostic('File symlink fixture unavailable on host; directory containment fixture follows.');return;}
  assert.equal((await discoverProject({repositoryPath:f.repository})).state,'unavailable');
});

test('source file links outside the repo are excluded even when manifest paths look relative',async t=>{
  const f=await fixture(t),outside=path.join(f.directory,'external-models');await mkdir(outside);await writeFile(path.join(outside,'orders.sql'),'outside-secret');
  try{await symlink(outside,path.join(f.repository,'dbt','models'),process.platform==='win32'?'junction':'dir');}
  catch(error){if(!['EPERM','EACCES'].includes(error.code))throw error;t.diagnostic('Directory-link fixture unavailable on host.');return;}
  const id='model.app.orders';await writeFile(f.manifest,JSON.stringify({nodes:{[id]:resource(id,'models/orders.sql')}}));
  const proposal=await discoverProject({repositoryPath:f.repository});assert.equal(proposal.state,'unavailable');assert.deepEqual(proposal.nodes,[]);
});

test('manifest directory links cannot redirect discovery into hidden or secret directories',async t=>{
  const f=await fixture(t),hidden=path.join(f.repository,'.private');await mkdir(hidden);
  await file(f.repository,'dbt/models/orders.sql');
  const id='model.app.orders';await writeFile(path.join(hidden,'manifest.json'),JSON.stringify({nodes:{[id]:resource(id,'models/orders.sql')}}));
  await rm(path.join(f.repository,'dbt','target'),{recursive:true});
  try{await symlink(hidden,path.join(f.repository,'dbt','target'),process.platform==='win32'?'junction':'dir');}
  catch(error){if(!['EPERM','EACCES'].includes(error.code))throw error;t.diagnostic('Directory-link fixture unavailable on host.');return;}
  const proposal=await discoverProject({repositoryPath:f.repository});assert.equal(proposal.state,'unavailable');assert.deepEqual(proposal.nodes,[]);
});

test('discovery API is GET-only and does not save a model, revision or snapshot',async t=>{
  const f=await fixture(t);await file(f.repository,'ingestion/source.py');
  const store=createProjectStore(path.join(f.directory,'state')),project=await store.create({name:'Linked repo',repositoryPath:f.repository});
  const before=await readFile(path.join(f.directory,'state','projects.json'),'utf8');
  const server=await startServer({port:0,projectDirectory:path.join(f.directory,'state')});t.after(()=>new Promise(resolve=>server.close(resolve)));
  const url=`http://127.0.0.1:${server.address().port}/api/projects/${project.id}/discovery`,headers={'X-Atlas-Client':'1','Content-Type':'application/json'};
  const result=await fetch(url,{headers});assert.equal(result.status,200);assert.equal((await result.json()).source,'repo-files');
  for(const method of ['POST','PUT','PATCH','DELETE'])assert.equal((await fetch(url,{method,headers,body:'{}'})).status,405);
  assert.equal((await fetch(url)).status,403);
  assert.equal(await readFile(path.join(f.directory,'state','projects.json'),'utf8'),before);
});
