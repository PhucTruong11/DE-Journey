import test from 'node:test';
import assert from 'node:assert/strict';
import {dataRoute} from '../src/project-preview.js';
import {simulation} from '../src/course.js';

const nodes=['api','python','table','report','job'].map(id=>({id,stage:id==='report'?'serve':'source'}));
const route=edges=>dataRoute({nodes,edges:edges.map(([from,to,kind='data'])=>({from,to,kind}))}).map(n=>n.id);

test('preview follows directed data edges to serving even when nodes are unordered',()=>{
  assert.deepEqual(route([['job','python','control'],['python','table'],['table','report'],['report','job','metadata'],['api','python']]),['api','python','table','report']);
});
test('preview skips missing nodes and avoids loops and disconnected control links',()=>{
  assert.deepEqual(route([['job','api','control'],['table','missing'],['job','job']]),[]);
  assert.deepEqual(route([['python','table'],['table','python']]),['python','table']);
});
test('all simulation steps explain inputs and outputs, including a rejected release',()=>{
  for(const domain of ['delivery','saas','retail'])for(const mode of ['etl','elt']){
    const steps=simulation(domain,mode,true);
    assert.ok(steps.every(s=>s.input&&s.output));
    assert.equal(steps[4].output,'Biên bản sai lệch');
    assert.equal(steps[5].input,'Phiên bản trước');
    assert.equal(steps[2].output,steps[2].id==='load'?'Raw Parquet và manifest':'Dữ liệu đã chuẩn hóa');
  }
});
