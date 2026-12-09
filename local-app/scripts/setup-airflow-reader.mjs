// Run only after approval to create a scoped service identity in the existing Airflow metadata.
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const directory=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','.data');
const container='airflow-platform-airflow-api-server-1',username='de_atlas_lap_reader',role='DEAtlasLapRead';
const resources=['DAG:laplaptech_pipeline','DAG Runs','Task Instances','Task Logs'];
function docker(args,input=''){
  return new Promise((resolve,reject)=>{
    const child=spawn('docker',['--context','desktop-linux','exec',...(input?['-i']:[]),container,...args],{windowsHide:true,stdio:['pipe','pipe','pipe']});
    let stdout='',size=0;const timer=setTimeout(()=>{child.kill();reject(new Error('Airflow setup command timed out; inspect identity before retrying.'));},30000);
    child.stdout.on('data',part=>{size+=part.length;if(size>1024*1024){child.kill();reject(new Error('Airflow setup output exceeded limit.'));}else stdout+=part;});
    child.stderr.on('data',()=>{});
    child.on('error',()=>{clearTimeout(timer);reject(new Error('Cannot access Docker CLI.'));});
    child.on('close',code=>{clearTimeout(timer);code===0?resolve(stdout):reject(new Error('Airflow identity setup failed; private command output was withheld.'));});
    child.stdin.end(input);
  });
}
const users=JSON.parse(await docker(['airflow','users','list','--output','json']));
const roles=JSON.parse(await docker(['airflow','roles','list','--output','json']));
await mkdir(directory,{recursive:true});
const credentialsPath=path.join(directory,'airflow-reader.json');let credentials;
try{credentials=JSON.parse(await readFile(credentialsPath,'utf8'));if(credentials.username!==username||typeof credentials.password!=='string')throw new Error('Existing reader file does not match this service identity.');}
catch(error){if(error.code!=='ENOENT')throw error;if(users.some(user=>user.username===username))throw new Error('Reader exists without its local credential; preserve it and recover credentials explicitly.');credentials={username,password:randomBytes(32).toString('base64url')};await writeFile(credentialsPath,JSON.stringify(credentials),{mode:0o600,flag:'wx'});}
if(!roles.some(item=>item.name===role))await docker(['airflow','roles','create',role]);
await docker(['airflow','roles','add-perms',role,'--action','can_read','--resource',...resources]);
if(!users.some(user=>user.username===username)){
  const script="import json,sys\nv=json.load(sys.stdin)\nsys.argv=['airflow','users','create','--username',v['username'],'--password',v['password'],'--role','DEAtlasLapRead','--firstname','DEAtlas','--lastname','LapReader','--email','de-atlas-lap-reader@localhost.invalid']\nfrom airflow.__main__ import main\nmain()";
  await docker(['python','-c',script],JSON.stringify(credentials));
}
const response=await fetch('http://127.0.0.1:8080/auth/token',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(credentials),signal:AbortSignal.timeout(5000)});
if(!response.ok)throw new Error(`Reader authentication failed (${response.status}); no admin fallback attempted.`);
const body=await response.json();if(typeof body.access_token!=='string')throw new Error('Reader token response invalid.');
await writeFile(path.join(directory,'airflow-viewer.token'),body.access_token,{mode:0o600});
console.log(JSON.stringify({username,role,actions:['can_read'],resources,credentialsStored:true,tokenStored:true,secretsPrinted:false}));
