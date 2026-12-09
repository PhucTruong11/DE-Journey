import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {createRuntimeMonitor,summarizeArtifact,summarizeDbtLog} from '../runtime.mjs';
import {nextPollDelayMs} from '../src/runtime.js';
import {createProjectStore} from '../projects.mjs';
import {startServer} from '../server.mjs';

const runId='manual__2026-12-08T12:00:00+00:00';
const dagId='laplaptech_pipeline';
const run={dag_id:dagId,dag_run_id:runId,state:'failed',start_date:'2026-12-08T12:00:00Z',end_date:'2026-12-08T12:05:00Z',logical_date:null};
const task=(id,state='success',attempt=1)=>({dag_id:dagId,dag_run_id:runId,task_id:id,state,try_number:attempt,map_index:-1,start_date:'2026-12-08T12:01:00Z',end_date:'2026-12-08T12:04:00Z'});
const artifact=(kind)=>({metadata:{generated_at:'2026-12-08T12:03:00Z',invocation_id:'fixture-invocation',dbt_version:'1.12.3',env:{secret:'never return'}},args:{which:'test',password:'never return'},results:[{unique_id:kind==='freshness'?'source.laplaptech.raw.events':'test.laplaptech.unique_events',status:'pass',failures:0,compiled_code:'private SQL',message:'sensitive query sample',max_loaded_at:'2026-12-08T11:00:00Z',snapshotted_at:'2026-12-08T12:03:00Z'}]});
async function fixture(t){
  const directory=await mkdtemp(path.join(tmpdir(),'atlas-runtime-'));t.after(()=>rm(directory,{recursive:true,force:true}));
  const repo=path.join(directory,'repo');await mkdir(repo);
  const project={id:'lap',repositoryPath:repo,name:'Fixture'};
  const connection={repositoryPath:repo,dagId,airflowUrl:'http://127.0.0.1:8080',tokenFile:path.join(directory,'reader.token')};
  await writeFile(connection.tokenFile,'reader-token-sentinel');
  const configure=()=>writeFile(path.join(directory,'runtime-connections.json'),JSON.stringify({projects:{lap:connection}}));await configure();
  return {directory,repo,project,connection,configure};
}
function remote({failure=false,failTasks=false}={}){
  const calls=[];
  const fetchImpl=async(url,options)=>{
    calls.push({url,options});
    if(failure)throw new Error('private connection string');
    if(url.endsWith('/logs/1?full_content=true&map_index=-1'))return Response.json({content:[{event:url.includes('/freshness/')?'1 of 1 WARN freshness of raw.events ........ [WARN in 0.1s]':'Done. PASS=46 WARN=0 ERROR=1 SKIP=0 TOTAL=47'},{event:'password private-query-and-data'}],continuation_token:null});
    if(url.includes('/taskInstances?')){if(failTasks)return Response.json({detail:'private error'},{status:403});return Response.json({task_instances:[task('freshness'),task('dbt_tests','failed'),task('reconcile','upstream_failed')],total_entries:3});}
    if(url.includes('/dagRuns?'))return Response.json({dag_runs:[run],total_entries:1});
    return Response.json({dag_id:dagId,is_paused:true});
  };
  return {calls,fetchImpl};
}

test('runtime uses only bounded GETs scoped to the configured DAG and sanitizes log evidence',async t=>{
  const f=await fixture(t),upstream=remote();const monitor=createRuntimeMonitor({directory:f.directory,fetchImpl:upstream.fetchImpl});
  const result=await monitor.read(f.project);
  assert.equal(result.connection,'connected');assert.equal(result.runs[0].id,runId);assert.equal(result.tasks.length,3);
  assert.equal(result.freshness.status,'warn');assert.equal(result.quality.status,'error');assert.equal(result.quality.counts.error,1);
  assert.equal(result.reconciliation.taskState,'upstream_failed');
  assert.ok(upstream.calls.every(call=>call.options.method==='GET'&&(call.url.startsWith('http://127.0.0.1:8080/api/v2/dags/laplaptech_pipeline')||call.url==='http://127.0.0.1:8080/api/v2/monitor/health')));
  assert.ok(upstream.calls.every(call=>call.options.headers.Authorization==='Bearer reader-token-sentinel'));
  assert.ok(upstream.calls.some(call=>call.url.includes('limit=5&offset=0&order_by=-id')));
  assert.doesNotMatch(JSON.stringify(result),/reader-token-sentinel|private-query|password|compiled_code/);
});

test('offline/auth failures stay explicit and cached past observations are marked stale',async t=>{
  const f=await fixture(t);let clock=Date.now(),down=false,calls=0;
  const live=remote();const monitor=createRuntimeMonitor({directory:f.directory,now:()=>clock,fetchImpl:async(...args)=>{calls++;if(down)throw new Error('offline secret');return live.fetchImpl(...args);}});
  const first=await monitor.read(f.project);const readCount=calls;await monitor.read(f.project);assert.equal(calls,readCount);
  down=true;clock+=10001;const offline=await monitor.read(f.project);
  assert.equal(offline.connection,'offline');assert.equal(offline.stale,true);assert.equal(offline.lastObserved.checkedAt,first.checkedAt);assert.equal(offline.lastObserved.runs[0].id,runId);
  const denied=createRuntimeMonitor({directory:f.directory,fetchImpl:async()=>Response.json({detail:'secret payload'},{status:401})});
  const unauthorized=await denied.read(f.project);assert.equal(unauthorized.connection,'authentication-required');assert.equal(unauthorized.lastObserved,undefined);assert.doesNotMatch(JSON.stringify(unauthorized),/secret payload/);
  const limited=createRuntimeMonitor({directory:f.directory,fetchImpl:remote({failTasks:true}).fetchImpl});
  const partial=await limited.read(f.project);assert.equal(partial.connection,'partial');assert.equal(partial.reason,'permission-denied');assert.equal(partial.tasks.length,0);
});

test('dbt log pass requires the correct successful terminal attempt and complete summary',()=>{
  const payload={content:['Done. PASS=47 WARN=0 ERROR=0 SKIP=0 TOTAL=47'],continuation_token:null};
  const ok={id:'dbt_tests',state:'success',attempt:2};
  assert.equal(summarizeDbtLog(payload,'quality',ok).status,'pass');
  assert.equal(summarizeDbtLog(payload,'quality',{...ok,state:'failed'}).status,'unknown');
  assert.equal(summarizeDbtLog({...payload,continuation_token:'next-secret'},'quality',ok).status,'unknown');
  assert.equal(summarizeDbtLog({content:['Connected successfully'],continuation_token:null},'freshness',ok).status,'unknown');
  const local=summarizeArtifact(artifact('quality'),'quality');assert.equal(local.rows.length,1);assert.equal(local.runScoped,undefined);
  assert.doesNotMatch(JSON.stringify(local),/private SQL|sensitive|password|secret/);
});

test('run-scoped artifacts require exact run/try and never fall back to a previous successful attempt',async t=>{
  const f=await fixture(t),root=path.join(f.directory,'artifacts');f.connection.artifactsDirectory=root;await f.configure();
  const key=createHash('sha256').update(runId).digest('hex').slice(0,20),folder=path.join(root,key,'freshness','attempt-1-abc');await mkdir(path.join(folder,'target'),{recursive:true});
  await writeFile(path.join(folder,'report.json'),JSON.stringify({run_id:'different-run',stage:'freshness',attempt:1,status:'success',started_at:'2026-12-08T12:01:00Z'}));
  await writeFile(path.join(folder,'target','sources.json'),JSON.stringify(artifact('freshness')));
  const upstream=remote(),monitor=createRuntimeMonitor({directory:f.directory,fetchImpl:upstream.fetchImpl,cacheMs:0});
  let result=await monitor.read(f.project);assert.equal(result.freshness.source,'airflow-log-summary');assert.equal(result.freshness.artifactWarning,'artifact-run-mismatch');
  await writeFile(path.join(folder,'report.json'),JSON.stringify({run_id:runId,stage:'freshness',attempt:1,status:'success',started_at:'2026-12-08T12:01:00Z'}));
  result=await monitor.read(f.project);assert.equal(result.freshness.source,'dbt-artifact');assert.equal(result.freshness.status,'pass');
  const retry=remote();const newer=createRuntimeMonitor({directory:f.directory,cacheMs:0,fetchImpl:async(url,opts)=>url.includes('/taskInstances?')?Response.json({task_instances:[task('freshness','failed',2)],total_entries:1}):url.includes('/logs/2')?Response.json({content:[],continuation_token:null}):retry.fetchImpl(url,opts)});
  result=await newer.read(f.project);assert.equal(result.freshness.status,'unknown');assert.equal(result.freshness.artifactWarning,'missing-attempt-artifacts');
});

test('connection configuration rejects remote hosts and runtime API rejects mutation methods',async t=>{
  const f=await fixture(t);f.connection.airflowUrl='https://external.example';await f.configure();let fetched=false;
  const monitor=createRuntimeMonitor({directory:f.directory,fetchImpl:()=>{fetched=true;throw new Error();}});
  assert.equal((await monitor.read(f.project)).connection,'configuration-error');assert.equal(fetched,false);
  const store=createProjectStore(f.directory),p=await store.create({name:'Read-only monitor'});
  const server=await startServer({port:0,projectDirectory:f.directory,runtimeMonitor:{read:async()=>({connection:'fixture',readOnly:true})}});t.after(()=>new Promise(resolve=>server.close(resolve)));
  const url=`http://127.0.0.1:${server.address().port}/api/projects/${p.id}/runtime`,headers={'X-Atlas-Client':'1','Content-Type':'application/json'};
  assert.equal((await fetch(url,{headers})).status,200);
  for(const method of ['POST','PUT','PATCH','DELETE'])assert.equal((await fetch(url,{method,headers,body:'{}'})).status,405);
  assert.equal((await fetch(url)).status,403);
  assert.equal((await store.list())[0].revision,1);
});

test('local artifacts remain uncorrelated and oversized API responses cannot become passing evidence',async t=>{
  const f=await fixture(t);await mkdir(path.join(f.repo,'dbt','target'),{recursive:true});
  await writeFile(path.join(f.repo,'dbt','target','run_results.json'),JSON.stringify(artifact('quality')));
  const offline=createRuntimeMonitor({directory:f.directory,fetchImpl:async()=>{throw new Error('offline');}});
  const result=await offline.read(f.project);assert.equal(result.connection,'offline');assert.equal(result.quality,null);
  assert.equal(result.localArtifacts.quality.rows[0].status,'pass');assert.equal(result.localArtifacts.quality.runScoped,undefined);
  const huge=createRuntimeMonitor({directory:f.directory,fetchImpl:async()=>new Response('x'.repeat(1024*1024+1))});
  assert.equal((await huge.read(f.project)).connection,'response-size-limit');
  const upstream=remote();const partial=createRuntimeMonitor({directory:f.directory,fetchImpl:async(url,opts)=>url.includes('/taskInstances?')?Response.json({task_instances:[task('freshness')],total_entries:140}):upstream.fetchImpl(url,opts)});
  assert.equal((await partial.read(f.project)).tasksTruncated,true);
});

test('reader session renews only through the auth endpoint; pipeline operations remain GET-only',async t=>{
  const f=await fixture(t);await writeFile(path.join(f.directory,'airflow-reader.json'),JSON.stringify({username:'de_atlas_lap_reader',password:'fixture-private-password'}));
  let clock=Date.now(),logins=0;const calls=[],upstream=remote();
  const jwt=()=>['fixture',Buffer.from(JSON.stringify({exp:Math.floor(clock/1000)+120})).toString('base64url'),'signature'].join('.');
  await writeFile(f.connection.tokenFile,['fixture',Buffer.from(JSON.stringify({exp:1})).toString('base64url'),'expired'].join('.'));
  const monitor=createRuntimeMonitor({directory:f.directory,now:()=>clock,cacheMs:0,fetchImpl:async(url,options)=>{
    calls.push({url,method:options.method});
    if(url.endsWith('/auth/token')){logins++;assert.equal(options.method,'POST');assert.deepEqual(JSON.parse(options.body),{username:'de_atlas_lap_reader',password:'fixture-private-password'});return Response.json({access_token:jwt()});}
    assert.equal(options.method,'GET');return upstream.fetchImpl(url,options);
  }});
  const first=await monitor.read(f.project);assert.equal(first.connection,'connected');assert.equal(logins,1);
  await monitor.read(f.project);assert.equal(logins,1);
  clock+=121000;await monitor.read(f.project);assert.equal(logins,2);
  assert.ok(calls.every(call=>call.method==='GET'||call.url==='http://127.0.0.1:8080/auth/token'));
  assert.doesNotMatch(JSON.stringify(first),/fixture-private-password|signature|access_token/);
  await writeFile(path.join(f.directory,'airflow-reader.json'),JSON.stringify({username:'admin',password:'must-not-be-used'}));clock+=121000;
  assert.equal((await monitor.read(f.project)).connection,'configuration-error');assert.equal(logins,2);
});

test('runtime polling applies exponential backoff when offline and pauses on auth/config errors',()=>{
  assert.equal(nextPollDelayMs('connected',0),30000);
  assert.equal(nextPollDelayMs('no-runs',0),30000);
  assert.equal(nextPollDelayMs('offline',1),30000);
  assert.equal(nextPollDelayMs('offline',2),60000);
  assert.equal(nextPollDelayMs('offline',3),120000);
  assert.equal(nextPollDelayMs('offline',4),240000);
  assert.equal(nextPollDelayMs('offline',5),300000);
  assert.equal(nextPollDelayMs('offline',10),300000);
  assert.equal(nextPollDelayMs('authentication-required',1),null);
  assert.equal(nextPollDelayMs('permission-denied',1),null);
  assert.equal(nextPollDelayMs('not-configured',1),null);
  assert.equal(nextPollDelayMs('configuration-error',1),null);
});
