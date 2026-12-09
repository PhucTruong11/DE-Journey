import { readFile, realpath, stat, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const terminal=new Set(['success','failed','upstream_failed','skipped','removed']);
const iso=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():null;
const text=(value,max=300)=>typeof value==='string'?value.slice(0,max):'';
const number=value=>typeof value==='number'&&Number.isFinite(value)?value:null;
const samePath=(a,b)=>path.resolve(a).toLowerCase()===path.resolve(b).toLowerCase();
class RuntimeError extends Error {constructor(code){super(code);this.code=code;}}

async function boundedJson(filename,base,maximum=8*1024*1024){
  const root=await realpath(base),file=await realpath(filename);
  if(!file.startsWith(root+path.sep))throw new RuntimeError('artifact-path-denied');
  const info=await stat(file);
  if(!info.isFile()||info.size>maximum)throw new RuntimeError('artifact-size-limit');
  return JSON.parse(await readFile(file,'utf8'));
}
export function summarizeArtifact(artifact,kind){
  if(!artifact||!Array.isArray(artifact.results)||!iso(artifact.metadata?.generated_at))throw new RuntimeError('invalid-artifact');
  const results=artifact.results.slice(0,2000).filter(row=>typeof row?.unique_id==='string');
  const rows=results.filter(row=>kind==='freshness'?row.unique_id.startsWith('source.'):row.unique_id.startsWith('test.')).map(row=>({
    id:text(row.unique_id),status:text(row.status,40),failures:number(row.failures),
    ...(kind==='freshness'?{maxLoadedAt:iso(row.max_loaded_at),checkedAt:iso(row.snapshotted_at),ageSeconds:number(row.max_loaded_at_time_ago_in_s),criteria:{warn:row.criteria?.warn_after?{count:number(row.criteria.warn_after.count),period:text(row.criteria.warn_after.period,20)}:null,error:row.criteria?.error_after?{count:number(row.criteria.error_after.count),period:text(row.criteria.error_after.period,20)}:null}}:{}),
  }));
  const counts=Object.create(null);for(const row of rows)counts[row.status]=(counts[row.status]||0)+1;
  return {kind,source:'dbt-artifact',generatedAt:iso(artifact.metadata.generated_at),invocationId:text(artifact.metadata.invocation_id,100),dbtVersion:text(artifact.metadata.dbt_version,40),command:text(artifact.args?.which,40),counts,rows,truncated:artifact.results.length>2000};
}

// Only recognised dbt outcomes leave the server; raw log lines, SQL and exception messages do not.
export function summarizeDbtLog(payload,kind,task){
  if(!Array.isArray(payload?.content))throw new RuntimeError('invalid-log-response');
  const lines=payload.content.slice(0,10000).flatMap(row=>{const value=typeof row==='string'?row:row?.event;return typeof value==='string'?value.split('\n'):[];}).map(line=>line.replace(/\x1b\[[0-9;]*m/g,''));
  const complete=!payload.continuation_token&&payload.content.length<=10000&&terminal.has(task.state);
  const result={kind,source:'airflow-log-summary',taskId:task.id,attempt:task.attempt,taskState:task.state,command:task.id==='build'?'build':kind==='quality'?'test':'source freshness',runScoped:true,complete,rows:[],counts:null,status:'unknown'};
  if(kind==='freshness'){
    for(const line of lines){const match=/\b(PASS|WARN|ERROR(?: STALE)?)\s+freshness of ([A-Za-z0-9_.-]{1,300})\b/.exec(line);if(match)result.rows.push({id:match[2],status:match[1]==='PASS'?'pass':match[1]==='WARN'?'warn':'error'});}
    if(result.rows.length)result.status=result.rows.some(r=>r.status==='error')?'error':result.rows.some(r=>r.status==='warn')?'warn':complete&&task.state==='success'?'pass':'unknown';
  }else{
    for(const line of lines){if(!/\bPASS=\d+\s+WARN=\d+\s+ERROR=\d+\s+SKIP=\d+/.test(line))continue;const counts=Object.fromEntries([...line.matchAll(/\b(PASS|WARN|ERROR|SKIP|TOTAL|NO-OP)=(\d+)/g)].map(([,key,value])=>[key.toLowerCase(),Number(value)]));if(counts.total!==undefined)result.counts=counts;}
    const c=result.counts;
    if(c)result.status=c.error>0?'error':c.warn>0?'warn':complete&&task.state==='success'&&c.total>0&&c.pass===c.total?'pass':'unknown';
  }
  return result;
}

function validateConnection(value,directory,project){
  if(!value||!samePath(value.repositoryPath||'',project.repositoryPath||'')||!/^[A-Za-z0-9_-]{1,100}$/.test(value.dagId||''))throw new RuntimeError('invalid-connection');
  const url=new URL(value.airflowUrl);
  if(!['http:','https:'].includes(url.protocol)||!['127.0.0.1','localhost','[::1]'].includes(url.hostname)||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw new RuntimeError('local-airflow-url-required');
  if(value.tokenFile&&!path.isAbsolute(value.tokenFile))throw new RuntimeError('token-path-required');
  if(value.credentialsFile&&!path.isAbsolute(value.credentialsFile))throw new RuntimeError('credentials-path-required');
  if(value.artifactsDirectory&&!path.isAbsolute(value.artifactsDirectory))throw new RuntimeError('artifact-path-required');
  return {...value,airflowUrl:url.origin,tokenFile:value.tokenFile||path.join(directory,'airflow-viewer.token'),credentialsFile:value.credentialsFile||path.join(directory,'airflow-reader.json')};
}

async function readToken(filename){
  try {const info=await stat(filename);if(!info.isFile()||info.size>16384)throw new RuntimeError('invalid-reader-token');const token=(await readFile(filename,'utf8')).trim();if(!/^[A-Za-z0-9._~-]{1,16000}$/.test(token))throw new RuntimeError('invalid-reader-token');return token;}
  catch(error){if(error.code==='ENOENT')return '';throw new RuntimeError('reader-token-unavailable');}
}
async function getJson(base,route,token,fetchImpl,maximum=1024*1024,credentials){
  let response;
  try {response=await fetchImpl(base+route,{method:credentials?'POST':'GET',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(4000),headers:{Accept:'application/json',...(credentials?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},...(credentials?{body:JSON.stringify(credentials)}:{})});}
  catch{throw new RuntimeError('offline');}
  if(!response.ok){await response.body?.cancel();throw new RuntimeError(response.status===401?'authentication-required':response.status===403?'permission-denied':`airflow-http-${response.status}`);}
  const parts=[];let length=0;
  try{for await(const part of response.body){length+=part.length;if(length>maximum){await response.body.cancel().catch(()=>{});throw new RuntimeError('response-size-limit');}parts.push(part);}return JSON.parse(Buffer.concat(parts).toString('utf8'));}
  catch(error){if(error instanceof RuntimeError)throw error;throw new RuntimeError('invalid-airflow-response');}
}

function runSummary(run,dagId){
  if(run?.dag_id!==dagId||typeof run.dag_run_id!=='string'||run.dag_run_id.length>500)throw new RuntimeError('invalid-run-response');
  return {id:run.dag_run_id,state:text(run.state,40),logicalDate:iso(run.logical_date),queuedAt:iso(run.queued_at),startedAt:iso(run.start_date),endedAt:iso(run.end_date),runAfter:iso(run.run_after),type:text(run.run_type,40)};
}
function taskSummary(task,run,dagId){
  if(task?.dag_id!==dagId||task.dag_run_id!==run.id||typeof task.task_id!=='string'||task.task_id.length>300)throw new RuntimeError('invalid-task-response');
  return {id:task.task_id,state:text(task.state,40)||'none',attempt:Number.isInteger(task.try_number)?task.try_number:0,mapIndex:Number.isInteger(task.map_index)?task.map_index:-1,startedAt:iso(task.start_date),endedAt:iso(task.end_date),duration:number(task.duration)};
}

async function localArtifacts(project){
  const base=path.join(project.repositoryPath,'dbt','target'),result={scope:'uncorrelated-local',freshness:null,quality:null};
  for(const [kind,filename] of [['freshness','sources.json'],['quality','run_results.json']]){
    try{result[kind]=summarizeArtifact(await boundedJson(path.join(base,filename),project.repositoryPath),kind);}
    catch(error){result[kind]={source:'dbt-artifact',unavailable:true,reason:error.code==='ENOENT'?'not-found':error.code||'unreadable-artifact'};}
  }
  return result;
}

async function correlatedArtifact(config,run,task,kind){
  if(!config.artifactsDirectory||!task||task.attempt<1)return null;
  const base=config.artifactsDirectory,key=createHash('sha256').update(run.id).digest('hex').slice(0,20);
  const stage=kind==='freshness'?'freshness':task.id==='build'?'build':path.join('cosmos','tests');
  const folder=path.join(base,key,stage),actual=await realpath(folder),root=await realpath(base);
  if(!actual.startsWith(root+path.sep))throw new RuntimeError('artifact-path-denied');
  const directories=(await readdir(actual,{withFileTypes:true})).filter(entry=>entry.isDirectory()&&!entry.isSymbolicLink()&&new RegExp(`^attempt-${task.attempt}-[a-zA-Z0-9]+$`).test(entry.name));
  if(directories.length!==1)throw new RuntimeError(directories.length?'ambiguous-attempt-artifacts':'missing-attempt-artifacts');
  const attempt=path.join(actual,directories[0].name),report=await boundedJson(path.join(attempt,'report.json'),root);
  if(report.run_id!==run.id||report.attempt!==task.attempt||(kind==='freshness'?report.stage!=='freshness':task.id==='build'?report.stage!=='build':report.task_id!==task.id))throw new RuntimeError('artifact-run-mismatch');
  const result=summarizeArtifact(await boundedJson(path.join(attempt,'target',kind==='freshness'?'sources.json':'run_results.json'),root),kind);
  if(!result.generatedAt||!iso(report.started_at)||Date.parse(result.generatedAt)<Date.parse(report.started_at)-1000)throw new RuntimeError('artifact-time-mismatch');
  if(task.endedAt&&Date.parse(result.generatedAt)>Date.parse(task.endedAt)+60000)throw new RuntimeError('artifact-time-mismatch');
  if(kind==='quality'&&!['test','build'].includes(result.command))throw new RuntimeError('artifact-command-mismatch');
  const errors=result.rows.some(row=>['fail','error','runtime error'].includes(row.status)),warnings=result.rows.some(row=>row.status==='warn');
  const pass=result.rows.length>0&&!result.truncated&&task.state==='success'&&report.status==='success'&&result.rows.every(row=>row.status==='pass');
  return {...result,runScoped:true,runId:run.id,attempt:task.attempt,taskId:task.id,taskState:task.state,status:errors?'error':warnings?'warn':pass?'pass':'unknown',release:text(report.release,100)};
}

export function createRuntimeMonitor({directory,fetchImpl=fetch,now=()=>Date.now(),cacheMs=10000}={}){
  const cache=new Map(),inflight=new Map(),lastGood=new Map(),sessions=new Map();
  function expires(token){try{const value=JSON.parse(Buffer.from(token.split('.')[1],'base64url'));return typeof value.exp==='number'?value.exp*1000:0;}catch{return 0;}}
  async function authentication(config,force){
    const key=config.airflowUrl+'|'+config.credentialsFile,cached=sessions.get(key);
    if(!force&&cached?.until>now())return {token:cached.token,renewable:true};
    if(cached?.retryAt>now())throw new RuntimeError('reader-login-cooldown');
    const disk=await readToken(config.tokenFile);
    if(!force&&disk&&(!expires(disk)||expires(disk)>now()+30000))return {token:disk,renewable:false};
    let credentials;
    try{const info=await stat(config.credentialsFile);if(!info.isFile()||info.size>16384)throw new RuntimeError('invalid-reader-credentials');credentials=JSON.parse(await readFile(config.credentialsFile,'utf8'));}
    catch(error){if(error.code==='ENOENT')return {token:disk,renewable:false};throw new RuntimeError('reader-credentials-unavailable');}
    if(typeof credentials.username!=='string'||credentials.username.length>100||/^(admin|root|owner)$/i.test(credentials.username)||typeof credentials.password!=='string'||!credentials.password||credentials.password.length>4096)throw new RuntimeError('invalid-reader-credentials');
    try{
      const response=await getJson(config.airflowUrl,'/auth/token','',fetchImpl,32768,{username:credentials.username,password:credentials.password});
      if(typeof response.access_token!=='string'||!/^[A-Za-z0-9._~-]{1,16000}$/.test(response.access_token))throw new RuntimeError('invalid-reader-token');
      sessions.set(key,{token:response.access_token,until:Math.min(expires(response.access_token)||now()+300000,now()+900000)-30000});
      return {token:response.access_token,renewable:true};
    }catch(error){sessions.set(key,{retryAt:now()+60000});throw error;}
  }
  async function configuration(project){
    let config;
    try{const filename=path.join(directory,'runtime-connections.json');if((await stat(filename)).size>65536)throw new RuntimeError('runtime-config-size-limit');const saved=JSON.parse(await readFile(filename,'utf8'));config=saved.projects?.[project.id];}
    catch(error){if(error.code!=='ENOENT')throw new RuntimeError('runtime-config-unreadable');}
    if(!config&&project.repositoryPath&&samePath(project.repositoryPath,'D:/Dev/Project/laplaptech_pipeline'))config={repositoryPath:project.repositoryPath,dagId:'laplaptech_pipeline',airflowUrl:'http://127.0.0.1:8080'};
    return config?validateConnection(config,directory,project):null;
  }
  async function inspect(project,forceAuthentication=false){
    const checkedAt=new Date(now()).toISOString();let config;
    try{config=await configuration(project);}catch(error){return {checkedAt,connection:'configuration-error',reason:error.code,readOnly:true};}
    if(!config)return {checkedAt,connection:'not-configured',readOnly:true};
    let auth;try{auth=await authentication(config,forceAuthentication);}catch(error){return {checkedAt,connection:error.code==='offline'?'offline':error.code==='authentication-required'?'authentication-required':'configuration-error',reason:error.code,readOnly:true,dagId:config.dagId,airflowUrl:config.airflowUrl};}
    const token=auth.token;
    const output={checkedAt,readOnly:true,dagId:config.dagId,airflowUrl:config.airflowUrl,readerTokenConfigured:Boolean(token),artifactMirrorConfigured:Boolean(config.artifactsDirectory),connection:'offline',runs:[],tasks:[],freshness:null,quality:null,reconciliation:null,localArtifacts:await localArtifacts(project),stale:false};
    const root=`/api/v2/dags/${encodeURIComponent(config.dagId)}`;
    const [dagResult,runsResult,healthResult]=await Promise.allSettled([getJson(config.airflowUrl,root,token,fetchImpl),getJson(config.airflowUrl,`${root}/dagRuns?limit=5&offset=0&order_by=-id`,token,fetchImpl),getJson(config.airflowUrl,'/api/v2/monitor/health',token,fetchImpl)]);
    output.health=healthResult.status==='fulfilled'?Object.fromEntries(['metadatabase','scheduler','dag_processor'].map(key=>[key,text(healthResult.value[key]?.status,40)||'unknown'])):null;
    if(runsResult.status==='rejected'){
      if(runsResult.reason.code==='authentication-required'&&!forceAuthentication)return inspect(project,true);
      output.connection=runsResult.reason.code||'offline';const old=lastGood.get(project.id);
      if(old){output.lastObserved={checkedAt:old.checkedAt,runs:old.runs,tasks:old.tasks,freshness:old.freshness,quality:old.quality};output.stale=true;}
      return output;
    }
    try{
      if(!Array.isArray(runsResult.value.dag_runs))throw new RuntimeError('invalid-run-response');
      output.runs=runsResult.value.dag_runs.slice(0,5).map(run=>runSummary(run,config.dagId));
      output.connection='connected';output.paused=dagResult.status==='fulfilled'&&dagResult.value.dag_id===config.dagId&&typeof dagResult.value.is_paused==='boolean'?dagResult.value.is_paused:null;
      if(!output.runs.length){output.connection='no-runs';lastGood.set(project.id,output);return output;}
      const latest=output.runs[0],runRoot=`${root}/dagRuns/${encodeURIComponent(latest.id)}`;
      const taskPayload=await getJson(config.airflowUrl,`${runRoot}/taskInstances?limit=100&offset=0`,token,fetchImpl);
      if(!Array.isArray(taskPayload.task_instances))throw new RuntimeError('invalid-task-response');
      output.tasks=taskPayload.task_instances.slice(0,100).map(task=>taskSummary(task,latest,config.dagId));
      output.tasksTruncated=taskPayload.task_instances.length>100||(taskPayload.total_entries??output.tasks.length)>output.tasks.length;
      const sourceTask=output.tasks.find(task=>task.id==='freshness'),testTask=output.tasks.find(task=>task.id==='dbt_tests')||output.tasks.find(task=>task.id==='build');
      await Promise.all([['freshness',sourceTask],['quality',testTask]].map(async([kind,task])=>{
        if(!task||task.attempt<1){output[kind]={status:'unknown',reason:'task-not-started',taskState:task?.state||'missing'};return;}
        let artifactError;
        try{const artifact=await correlatedArtifact(config,latest,task,kind);if(artifact){output[kind]=artifact;return;}}catch(error){artifactError=error.code||'artifact-unavailable';}
        try{const payload=await getJson(config.airflowUrl,`${runRoot}/taskInstances/${encodeURIComponent(task.id)}/logs/${task.attempt}?full_content=true&map_index=${task.mapIndex}`,token,fetchImpl);output[kind]={...summarizeDbtLog(payload,kind,task),...(artifactError?{artifactWarning:artifactError}:{})};}
        catch(error){output[kind]={status:'unknown',taskId:task.id,taskState:task.state,reason:error.code||'logs-unavailable',artifactWarning:artifactError||null};}
      }));
      const reconcile=output.tasks.find(task=>task.id==='reconcile');output.reconciliation=reconcile?{taskState:reconcile.state,attempt:reconcile.attempt,source:'airflow-task-state'}:null;
      lastGood.set(project.id,output);return output;
    }catch(error){output.connection='partial';output.reason=error.code||'runtime-read-incomplete';return output;}
  }
  return {
    async read(project){
      const key=JSON.stringify([project.id,project.repositoryPath]);const saved=cache.get(key);
      if(saved&&now()-saved.at<cacheMs)return saved.value;
      if(inflight.has(key))return inflight.get(key);
      const pending=inspect(project).then(value=>{cache.set(key,{at:now(),value});return value;}).finally(()=>inflight.delete(key));inflight.set(key,pending);return pending;
    },
  };
}
