import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildDEFlow,relatedComponents,loadFlowPreferences} from '../src/de-flow-model.js';
import {hierarchyView} from '../src/diagram-model.js';

const data=JSON.parse(await readFile(new URL('../dist/content.json',import.meta.url),'utf8'));
test('ELT and ETL expose different transform/load boundaries without pre-load dbt',()=>{
  const elt=buildDEFlow(data),etl=buildDEFlow(data,{process:'etl'});
  const chain=graph=>graph.nodes.filter(n=>n.badge==='Bước chính').map(n=>n.stepId);
  assert.deepEqual(chain(elt),['contract','source','extract','load','clean','model','publish','serve']);
  assert.deepEqual(chain(etl),['contract','source','extract','transform','target','publish','serve']);
  assert.ok(elt.nodes.some(n=>n.id==='elt-model-dbt'));
  assert.ok(!etl.nodes.some(n=>n.parentId==='etl-transform'&&n.toolId==='dbt'));
  assert.equal(elt.edges[0].kind,'metadata');assert.equal(elt.edges.find(e=>e.from==='elt-load').to,'elt-clean');
  assert.equal(etl.edges.find(e=>e.from==='etl-transform').to,'etl-target');
  assert.equal(etl.nodes.find(n=>n.stepId==='target').stageLabel,'LOAD TARGET');
});

test('local/scale alternatives and support scopes remain explicit and bounded',()=>{
  const local=buildDEFlow(data),scale=buildDEFlow(data,{level:'scale'}),main=buildDEFlow(data,{support:false});
  assert.ok(!local.nodes.some(n=>n.nodeType==='technology'&&n.toolId==='spark'));
  for(const id of ['spark','bigquery','redshift','databricks','iceberg','lakekeeper','trino','flink','feast'])assert.ok(scale.nodes.some(n=>n.nodeType==='technology'&&n.toolId===id),id);
  assert.equal(main.nodes.filter(n=>!n.parentId).length,main.mainSteps);
  for(const graph of [local,scale,main]){
    const ids=new Set(graph.nodes.map(n=>n.id));assert.equal(ids.size,graph.nodes.length);assert.ok(graph.nodes.length<2000);
    for(const node of graph.nodes){if(node.parentId)assert.ok(ids.has(node.parentId));for(const doc of node.docIds)assert.ok(data.documents.some(d=>d.id===doc));assert.ok(Number.isFinite(node.x)&&Number.isFinite(node.y));}
    for(const edge of graph.edges){assert.ok(ids.has(edge.from)&&ids.has(edge.to));assert.ok(!graph.nodes.find(n=>n.id===edge.from).parentId,'No fake dependency between tool alternatives');}
  }
});

test('technology drilldown reaches real resource groups and section references',()=>{
  const graph=buildDEFlow(data);
  for(const id of ['elt-model-dbt','elt-orchestrate-airflow']){
    const scope=hierarchyView(graph,id);assert.ok(scope.nodes.length>=5);
    const resource=scope.nodes.find(n=>n.nodeType==='resource'),concepts=hierarchyView(graph,resource.id);
    assert.ok(concepts.nodes.length);assert.ok(concepts.nodes.every(n=>n.docIds.length===1&&n.section));
    assert.equal(concepts.ancestors.at(-2).id,id);
  }
  assert.ok(graph.nodes.some(n=>n.parentId.startsWith('elt-model-dbt-r')&&/snapshot/i.test(n.label)));
});

test('project matching uses canonical technology identity without inventing runtime health',()=>{
  const project={nodes:[{id:'raw',tech:'PostgreSQL',stage:'raw'},{id:'models',tech:'dbt · SQL',stage:'model'}]};
  assert.deepEqual(relatedComponents(project,{toolId:'dbt'}).map(n=>n.id),['models']);
  assert.deepEqual(relatedComponents(project,{toolId:'postgresql'}).map(n=>n.id),['raw']);
  assert.deepEqual(relatedComponents(project,{stage:'raw'}).map(n=>n.id),['raw']);
  assert.deepEqual(relatedComponents(null,{toolId:'dbt'}),[]);
});

test('browser layout preferences tolerate malformed/blocked storage and reject invalid coordinates',()=>{
  const storage=value=>({getItem:()=>value});
  for(const raw of ['null','[]','broken','"text"'])assert.deepEqual(loadFlowPreferences(storage(raw)),{});
  assert.deepEqual(loadFlowPreferences({getItem(){throw new Error('Blocked');}}),{});
  const value=loadFlowPreferences(storage(JSON.stringify({process:'etl',level:'scale',positions:{good:{x:40,y:90},bad:{x:-1,y:Infinity},script:{x:'1',y:5}}})));
  assert.deepEqual(value.positions,{good:{x:40,y:90}});assert.equal(value.process,'etl');assert.equal(value.level,'scale');
  const legacy=loadFlowPreferences({getItem:key=>key==='de-atlas-flow-v1'?JSON.stringify({process:'etl',level:'scale',positions:{old:{x:40,y:80}}}):null});
  assert.equal(legacy.process,'etl');assert.equal(legacy.level,'scale');assert.deepEqual(legacy.positions,{});
  const detail=loadFlowPreferences(storage(JSON.stringify({viewMode:'detail',expanded:['elt-model','bad.id',22],positions:{deep:{x:100,y:44000},outside:{x:1000001,y:1}}})));
  assert.equal(detail.viewMode,'detail');assert.deepEqual(detail.expanded,['elt-model']);assert.deepEqual(detail.positions,{deep:{x:100,y:44000}});
});
