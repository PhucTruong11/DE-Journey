import test from 'node:test';
import assert from 'node:assert/strict';
import { architectureTemplates,templateProject } from '../src/architecture-templates.js';
import { validateProject } from '../projects.mjs';

test('every recipe is an independent valid project with planned hierarchy and real edge endpoints',()=>{
  for(const template of architectureTemplates){
    const model=validateProject(templateProject(template.id,'My pipeline'));
    assert.equal(model.name,'My pipeline');assert.equal(model.status,'planning');assert.equal(model.repositoryPath,'');
    assert.ok(model.nodes.every(n=>n.status==='planned'&&n.evidence.length===0));
    if(template.id!=='blank')assert.ok(model.nodes.some(n=>n.parentId));
    const changed=templateProject(template.id);changed.tasks[0].done=true;
    assert.equal(templateProject(template.id).tasks[0].done,false);
  }
  assert.throws(()=>templateProject('invalid'));
});
test('ETL transforms before target load; ELT loads raw before cleaning; streaming archive is a branch',()=>{
  const etl=templateProject('etl'),elt=templateProject('local-elt'),stream=templateProject('streaming');
  assert.ok(etl.edges.some(e=>e.from==='transform'&&e.to==='target'));
  assert.ok(elt.edges.some(e=>e.from==='raw'&&e.to==='clean'));
  assert.ok(stream.edges.some(e=>e.from==='processor'&&e.to==='archive'));
  assert.ok(!stream.edges.some(e=>e.from==='serving'&&e.to==='archive'));
});
