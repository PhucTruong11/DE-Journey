import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {curriculum,simulation,evidence,domains} from '../src/course.js';
import {drawPipeline} from '../src/pipeline-scene.js';
import {buildDEFlow} from '../src/de-flow-model.js';

const data=JSON.parse(await readFile(new URL('../dist/content.json',import.meta.url),'utf8'));
const chapters=curriculum(data),topics=chapters.flatMap(ch=>ch.topics);
test('all lessons and topics occur once, with prerequisites before dependent topics',()=>{
  const seen=new Set();
  for(const topic of topics){
    assert.ok(topic.docs.length,topic.id);
    assert.ok(topic.docs.every(d=>d.sources.length),topic.id);
    assert.ok(!seen.has(topic.id),topic.id);
    for(const id of topic.prerequisites)assert.ok(seen.has(id),topic.id+' requires '+id);
    seen.add(topic.id);
  }
  assert.deepEqual(seen,new Set(data.topics.map(t=>t.id)));
  assert.deepEqual(chapters.flatMap(c=>c.docs.map(d=>d.id)).sort(),data.documents.filter(d=>d.topicId).map(d=>d.id).sort());
  assert.equal(chapters[0].docs[0].topicId,'question');
  assert.ok(topics.find(t=>t.id==='sql').docs[0].id.endsWith('README.md'));
});
test('all manuals are reachable on the course and ELT map, including Kafka alongside CDC',()=>{
  const graph=buildDEFlow(data,{level:'scale'});
  const docs=new Set(graph.nodes.flatMap(n=>n.docIds));
  for(const d of data.documents){
    if(d.id.includes('/manual/')){assert.ok(d.topicId,d.id);assert.ok(docs.has(d.id),d.id);}
  }
  const children=graph.nodes.filter(n=>n.parentId==='elt-extract-kafka');
  assert.ok(children.some(n=>n.docIds[0].endsWith('/README.md')));
  assert.ok(children.some(n=>n.docIds[0].includes('01_cdc')));
});
test('each stage has a real DE flow destination in its own mode',()=>{
  for(const mode of ['etl','elt']){
    const graph=buildDEFlow(data,{process:mode});
    const list=simulation('retail',mode,false);
    assert.deepEqual(list.slice(2,4).map(s=>s.id),mode==='elt'?['load','model']:['transform','target']);
    for(const step of list){
      assert.ok(graph.nodes.some(n=>n.stepId===step.id));
      assert.ok(topics.some(t=>t.id===step.topic));
    }
  }
});
for(const [domain,expected,partial] of [['retail','210.000 ₫','160.000 ₫'],['saas','66,7%','33,3%'],['delivery','33,3%','0,0%']]){
  test(domain+' reconciles independent controls and withholds incomplete reports',()=>{
    assert.ok(domains[domain]);
    assert.equal(evidence(domain,false).output,expected);
    assert.equal(evidence(domain,true).output,partial);
    for(const mode of ['etl','elt']){
      const complete=simulation(domain,mode,false),broken=simulation(domain,mode,true);
      assert.equal(complete.at(-1).result,expected);
      assert.equal(broken[4].result,'Chặn phát hành');
      assert.equal(broken[5].result,'Giữ bản trước');
      assert.deepEqual(broken.map(s=>s.held),[false,false,false,false,true,true]);
    }
  });
}
test('scene geometry responds to camera tilt and every layout preserves six keyboard targets',()=>{
  for(const layout of [true,false,'narrow']){
    const list=simulation('delivery','etl',true);
    const svg=drawPipeline(list,4,20,layout);
    assert.notEqual(svg,drawPipeline(list,4,47,layout));
    assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
    assert.equal(svg.match(/data-station=/g).length,6);
    assert.equal(svg.match(/aria-pressed="true"/g).length,1);
    assert.equal(svg.match(/class="packet/g).length,5);
  }
});
