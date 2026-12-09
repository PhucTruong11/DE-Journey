import test from 'node:test';
import assert from 'node:assert/strict';
import {technologyProject,mergeDiscovery,portfolioGraph,projectMetrics} from '../src/workspace-model.js';

const node=(id,parentId='',tech='dbt',stage='model')=>({id,label:id,parentId,tech,stage,x:90,y:70,description:'Authored note',evidence:[]});
const edge=(id,from,to,kind='data')=>({id,from,to,kind,label:'Authored link'});
const project=(id)=>({id,name:id,status:'active',nodes:[],edges:[],tasks:[],links:[]});

test('technology roots use primary canonical tools and preserve explicit nested contracts',()=>{
  const source={...project('one'),nodes:[node('raw','','Postgres · raw','raw'),node('transform','','dbt · PostgreSQL'),node('child','transform','SQL'),node('scheduler','','Airflow · Cosmos','control')],edges:[edge('a','raw','child')]};
  const before=structuredClone(source),view=technologyProject(source);
  assert.equal(view.nodes.find(n=>n.id==='raw').parentId,'tech-postgresql');
  assert.equal(view.nodes.find(n=>n.id==='transform').parentId,'tech-dbt');
  assert.equal(view.nodes.find(n=>n.id==='child').parentId,'transform');
  assert.equal(view.nodes.find(n=>n.id==='tech-airflow').stage,'control');
  assert.ok(!view.nodes.some(n=>n.id==='tech-sql'));assert.deepEqual(view.edges,source.edges);
  assert.equal(view.nodes.find(n=>n.id==='child').description,'Authored note');assert.deepEqual(source,before);
  const collision=technologyProject({...project('other'),nodes:[node('tech-dbt')]});
  assert.equal(collision.nodes.filter(n=>n.id==='tech-dbt').length,1);assert.notEqual(collision.nodes.find(n=>!n.virtual).parentId,'tech-dbt');
});

test('discovery merge adds selected descendants and required parents without replacing authored data',()=>{
  const original={...project('one'),nodes:[node('manual')],edges:[],links:[{id:'saved',targetProjectId:'elsewhere',kind:'data',label:'Keep me'}]};
  const proposal={nodes:[node('root'),node('stage','root'),{...node('leaf','stage'),description:'Discovered file'}, {...node('manual'),description:'Must not overwrite'}],edges:[edge('flow','manual','leaf'),edge('same-relation','manual','leaf'),edge('missing','leaf','unselected')]};
  const before=structuredClone(original),result=mergeDiscovery(original,proposal,['leaf','manual','unknown']);
  assert.equal(result.addedNodes,3);assert.equal(result.addedEdges,1);assert.equal(result.skippedNodes,2);
  assert.equal(result.project.nodes.find(n=>n.id==='manual').description,'Authored note');
  assert.equal(result.project.nodes.find(n=>n.id==='manual').x,90);assert.equal(result.project.nodes.find(n=>n.id==='leaf').parentId,'stage');
  assert.deepEqual(result.project.links,original.links);assert.deepEqual(original,before);
  const again=mergeDiscovery(result.project,proposal,['leaf']);assert.equal(again.addedNodes,0);assert.equal(again.addedEdges,0);
});

test('discovery merge rejects missing parent/cycles/size limits and preserves colliding edge IDs',()=>{
  const original={...project('one'),nodes:[node('a'),node('b')],edges:[edge('occupied','a','b')]};
  assert.throws(()=>mergeDiscovery(original,{nodes:[node('child','missing')],edges:[]},['child']),/nhóm cha/);
  assert.throws(()=>mergeDiscovery(original,{nodes:[node('c','d'),node('d','c')],edges:[]},['c']),/vòng lặp/);
  const full={...project('full'),nodes:Array.from({length:200},(_,i)=>node('n'+i))};
  assert.throws(()=>mergeDiscovery(full,{nodes:[node('extra')],edges:[]},['extra']),/200 node/);
  const result=mergeDiscovery(original,{nodes:[node('c')],edges:[edge('occupied','b','c')]},['c']);
  assert.equal(result.addedEdges,0);assert.deepEqual(result.project.edges,original.edges);
  const dense={...original,edges:Array.from({length:500},(_,index)=>edge('e'+index,'a','b'))};
  assert.throws(()=>mergeDiscovery(dense,{nodes:[node('c')],edges:[edge('extra-edge','b','c')]},['c']),/500 kết nối/);
});

test('discovery addition preserves previously removed relations between existing nodes',()=>{
  const original={...project('one'),nodes:[node('a'),node('b')],edges:[]};
  const proposal={nodes:[node('a'),node('b'),node('group'),node('c','group')],edges:[edge('removed-before','a','b'),edge('parent-input','a','group'),edge('new-input','b','c')]};
  const result=mergeDiscovery(original,proposal,['c']);
  assert.equal(result.addedNodes,2);
  assert.deepEqual(result.project.edges.map(edge=>edge.id),['parent-input','new-input']);
  assert.deepEqual(original.edges,[]);
  assert.equal(mergeDiscovery(result.project,proposal,['a','b']).addedEdges,0);
});

test('portfolio derives dependency columns and reports dangling references without fabricated endpoints',()=>{
  const a={...project('a'),nodes:[node('n')],tasks:[{done:true},{done:false}],links:[{id:'ab',targetProjectId:'b',kind:'workflow',label:'Build after source'},{id:'gone',targetProjectId:'missing',kind:'reference',label:'Archived project'}]};
  const b={...project('b'),links:[{id:'bc',targetProjectId:'c',kind:'workflow',label:'Publish'}]},c=project('c'),before=structuredClone([a,b,c]);
  const graph=portfolioGraph([a,b,c]);assert.equal(graph.nodes[0].x,48);assert.equal(graph.nodes[1].x,448);assert.equal(graph.nodes[2].x,848);
  assert.equal(graph.edges[0].kind,'control');assert.equal(graph.dangling.length,1);assert.equal(graph.dangling[0].reason,'missing-project');
  assert.equal(graph.nodes[0].metrics.pendingTasks,1);assert.equal(graph.nodes[0].metrics.technologies,1);assert.deepEqual([a,b,c],before);
  const cycle=portfolioGraph([{...a,links:[{id:'ab',targetProjectId:'b',kind:'workflow'}]},{...b,links:[{id:'ba',targetProjectId:'a',kind:'workflow'}]}]);
  assert.deepEqual(cycle.cycleAffected,['a','b']);assert.ok(cycle.nodes.every(n=>Number.isFinite(n.x)&&n.stage==='model'));
});

test('project metrics reflect saved nodes/relationships/checklist only',()=>{
  const metrics=projectMetrics({...project('one'),nodes:[node('a','','dbt'),node('b','','dbt · PostgreSQL','raw')],edges:[edge('e','a','b')],tasks:[{done:true},{done:false}],links:[]});
  assert.deepEqual(metrics,{nodes:2,edges:1,technologies:2,stages:2,tasks:2,completedTasks:1,pendingTasks:1,workflowLinks:0});
});
