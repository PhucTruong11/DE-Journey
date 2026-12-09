import test from 'node:test';
import assert from 'node:assert/strict';
import {nodeDocuments} from '../src/node-record.js';
test('node records use explicit document scope or canonical tech topics without reading repo contents',()=>{
  const data={topics:[{id:'dbt'},{id:'sql'}],documents:[{id:'sql/README.md',topicId:'sql'},{id:'dbt/detail.md',topicId:'dbt'},{id:'dbt/README.md',topicId:'dbt'}]};
  assert.deepEqual(nodeDocuments({docIds:['dbt/detail.md'],tech:'SQL'},data).map(d=>d.id),['dbt/detail.md']);
  assert.deepEqual(nodeDocuments({tech:'dbt'},data).map(d=>d.id),['dbt/README.md','dbt/detail.md']);
  assert.deepEqual(nodeDocuments({tech:'unknown'},data),[]);
  assert.equal(nodeDocuments({tech:'dbt · PostgreSQL'},data)[0].id,'dbt/README.md');
});
