import test from 'node:test';
import assert from 'node:assert/strict';
import { modelForSave, toMermaid, technologyTopics } from '../src/project-model.js';
import { validateProject } from '../projects.mjs';

test('portable model preserves authored contracts while excluding server snapshot metadata',()=>{
  const project={name:'Orders',id:'server-id',revision:7,updatedAt:'2026-12-08',snapshot:{files:[{path:'private-local-name'}]},nodes:[{id:'raw',label:'Raw',grain:'order/version',key:'order_id',evidence:['ingest.py']}],edges:[],tasks:[{id:'review',title:'Review grain',done:false}]};
  const output=modelForSave(project);
  assert.equal(output.revision,7);
  assert.equal(validateProject(JSON.parse(JSON.stringify(output))).nodes[0].grain,'order/version');
  assert.doesNotMatch(JSON.stringify(output),/snapshot|private-local-name|server-id|updatedAt/);
  assert.equal(project.snapshot.files.length,1);
});

test('Mermaid export separates graph identifiers from hostile labels and keeps edge semantics',()=>{
  const text=toMermaid({nodes:[{id:'end',label:'Raw "orders"\n%%{init: bad}%%',tech:'JSON <text>'},{id:'graph',label:'Marts [daily]',tech:'dbt'}],edges:[{from:'end',to:'graph',kind:'metadata',label:'key | version'}]});
  assert.equal(text.split('\n').length,4);
  assert.match(text,/n0\["Raw #34;orders#34;/);
  assert.match(text,/n0 -\.->\|"Metadata/);
  assert.match(text,/#124;/);
  assert.doesNotMatch(text,/<text>|%%\{init|\nend|\ngraph/);
});

test('Mermaid export preserves nested technology hierarchy and parent edge endpoints',()=>{
  const text=toMermaid({nodes:[{id:'parent{unsafe}',label:'Platform "lake"',tech:'S3'},{id:'dbt',parentId:'parent{unsafe}',label:'Transform <models>',tech:'dbt'},{id:'gold',parentId:'dbt',label:'Revenue',tech:'SQL'}],edges:[{from:'parent{unsafe}',to:'gold',kind:'data',label:'input'}]});
  assert.match(text,/  subgraph gn0\["Platform #34;lake#34; · S3"\]\n    n0\[/);
  assert.match(text,/    subgraph gn1\["Transform #60;models#62; · dbt"\]\n      n1\[/);
  assert.match(text,/      n2\["Revenue · SQL"\]\n    end\n  end/);
  assert.match(text,/  n0 -->\|"Dữ liệu · input"\| n2$/);
  assert.doesNotMatch(text,/parent\{unsafe\}|<models>/);
});

test('composite tech labels connect to relevant lessons without empty or substring false matches',()=>{
  const topics=['python','sql','airflow','runtime','dbt','bigquery','question'].map(id=>({id}));
  assert.deepEqual(technologyTopics('dbt · PostgreSQL',topics).map(t=>t.id),['sql','dbt']);
  assert.deepEqual(technologyTopics('Docker · Python 3.13',topics).map(t=>t.id),['python','runtime']);
  assert.deepEqual(technologyTopics('Airflow · Cosmos',topics).map(t=>t.id),['airflow']);
  assert.deepEqual(technologyTopics('unknown database',topics),[]);
  assert.deepEqual(technologyTopics('',topics),[]);
});
