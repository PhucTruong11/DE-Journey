import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {expandedHierarchyView,ancestorIds} from '../src/expanded-diagram.js';
import {buildDEFlow} from '../src/de-flow-model.js';

const fixture=()=>({nodes:[{id:'airflow',label:'Airflow',x:48,y:78},{id:'dbt',label:'dbt',x:448,y:78},{id:'dag',parentId:'airflow'},{id:'task',parentId:'dag'},{id:'model',parentId:'dbt'}],edges:[{id:'e',from:'task',to:'model',kind:'data',label:'data'}]});
test('opening branches retains parents, siblings and aggregated execution edges on one canvas',()=>{
  const project=fixture(),before=structuredClone(project),view=expandedHierarchyView(project,['airflow']);
  assert.deepEqual(view.nodes.map(n=>n.id),['airflow','dag','dbt']);
  assert.equal(view.edges[0].from,'dag');assert.equal(view.edges[0].to,'dbt');
  assert.deepEqual(view.hierarchy.map(e=>[e.from,e.to]),[['airflow','dag']]);
  assert.equal(view.nodes.find(n=>n.id==='airflow').expanded,true);assert.equal(view.hiddenCount,2);assert.deepEqual(project,before);
  const all=expandedHierarchyView(project,['airflow','dag','dbt']);assert.equal(all.nodes.length,project.nodes.length);assert.equal(all.edges[0].from,'task');assert.equal(all.edges[0].to,'model');
  const closed=expandedHierarchyView(project,['dbt']);assert.deepEqual(closed.nodes.map(n=>n.id),['airflow','dbt','model']);
});
test('expanded forest layout does not overlap default node boxes and preserves view overrides',async()=>{
  const data=JSON.parse(await readFile(new URL('../dist/content.json',import.meta.url),'utf8'));
  for(const process of ['elt','etl']){
    const graph=buildDEFlow(data,{process,level:'scale'}),expanded=graph.nodes.map(n=>n.parentId).filter(Boolean),view=expandedHierarchyView(graph,expanded);
    assert.equal(view.nodes.length,graph.nodes.length);assert.equal(view.hiddenCount,0);assert.equal(view.hierarchy.length,graph.nodes.filter(n=>n.parentId).length);
    for(let i=0;i<view.nodes.length;i++)for(let j=i+1;j<view.nodes.length;j++){
      const a=view.nodes[i],b=view.nodes[j];assert.ok(a.x+240<=b.x||b.x+240<=a.x||a.y+112<=b.y||b.y+112<=a.y,`${process}: ${a.id} overlaps ${b.id}`);
    }
  }
  assert.deepEqual(expandedHierarchyView(fixture(),['airflow'],{positions:{dag:{x:900,y:500}}}).nodes.find(n=>n.id==='dag').x,900);
});
test('ancestor expansion is cycle safe and layout keeps orphan roots visible',()=>{
  const project=fixture();assert.deepEqual(ancestorIds(project.nodes,'task'),['airflow','dag','task']);
  assert.deepEqual(ancestorIds([{id:'a',parentId:'b'},{id:'b',parentId:'a'}],'a'),['b','a']);
  project.nodes.push({id:'orphan',parentId:'missing',x:848,y:78});assert.ok(expandedHierarchyView(project).nodes.some(n=>n.id==='orphan'));
});
