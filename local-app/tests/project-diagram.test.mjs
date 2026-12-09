import test from 'node:test';
import assert from 'node:assert/strict';
import {mountProjectDiagram,flowSvg} from '../src/project-diagram.js';

// A bounded DOM double for event regressions; browser layout is verified separately.
class Element {
  constructor(dataset={}){this.dataset=dataset;this.style={};this.attrs={};this.scrollLeft=0;this.scrollTop=0;this.clientWidth=1000;this.classes=new Set();this.classList={toggle:(name,on)=>on?this.classes.add(name):this.classes.delete(name)};}
  setAttribute(name,value){this.attrs[name]=value;}
  focus(){this.focused=true;}
  addEventListener(name,fn){this['on'+name]=fn;}
  setPointerCapture(id){this.capture=id;}
  hasPointerCapture(id){return this.capture===id;}
  releasePointerCapture(){this.capture=null;}
  closest(selector){return selector==='[data-diagram-node]'&&this.dataset.diagramNode?this:null;}
  set innerHTML(value){this.html=value;this.buttons=[...value.matchAll(/data-diagram-node="([^"]+)"/g)].map(match=>new Element({diagramNode:match[1]}));this.recordButtons=[...value.matchAll(/data-record-open="([^"]*)"/g)].map(match=>new Element({recordOpen:match[1]}));this.closeButtons=[...value.matchAll(/data-record-close="([^"]+)"/g)].map(match=>new Element({recordClose:match[1]}));this.edgeButtons=[...value.matchAll(/data-edge-focus="([^"]+)"/g)].map(match=>new Element({edgeFocus:match[1]}));this.bySelector=new Map();}
  get innerHTML(){return this.html;}
  querySelector(selector){if(!this.bySelector)this.bySelector=new Map();if(!this.bySelector.has(selector)){const child=new Element();child.innerHTML='';this.bySelector.set(selector,child);}return this.bySelector.get(selector);}
  querySelectorAll(selector){if(selector==='[data-diagram-node]')return this.buttons?.length?this.buttons:this.bySelector?.get('#diagram-area')?.buttons||[];if(selector==='[data-record-open]')return this.recordButtons||[];if(selector==='[data-record-close]')return this.closeButtons||[];if(selector==='[data-edge-focus]')return this.edgeButtons?.length?this.edgeButtons:this.bySelector?.get('#diagram-connections')?.edgeButtons||[];return [];}
}
const fixture=()=>({nodes:[{id:'a',label:'API',tech:'Python',stage:'source',x:9,y:10,parentId:''},{id:'b',label:'Model',tech:'dbt',stage:'model',x:700,y:50,parentId:''},{id:'child',label:'Child',tech:'dbt',stage:'model',x:300,y:200,parentId:'b'}],edges:[{id:'e',from:'a',to:'b',kind:'data',label:'API → model'}]});
function mount(extra={}){const container=new Element(),project=fixture(),state={projection:'system',filter:'all',...extra.state},moves=[];mountProjectDiagram(container,project,{...extra,state,onMove:positions=>moves.push(positions)});const area=()=>container.querySelector('#diagram-area'),button=id=>area().buttons.find(b=>b.dataset.diagramNode===id);return {container,project,state,moves,area,button,viewport:()=>area().querySelector('.diagram-viewport')};}
function pointer(target,x=0,y=0){return {button:0,pointerId:1,target,clientX:x,clientY:y};}
function drag(view,id,cancel=false){const button=view.button(id),viewport=view.viewport();viewport.onpointerdown(pointer(button));button.onpointermove(pointer(button,40,20));(cancel?button.onpointercancel:button.onpointerup)();return button;}

test('leaf selection preserves DOM and keyboard expands/collapses branches without dropping siblings',()=>{
  const view=mount(),button=view.button('a');assert.equal(view.state.selected,'');button.onclick({detail:1,target:button});assert.equal(view.button('a'),button);assert.equal(view.state.selected,'a');
  button.onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(view.state.selected,'b');assert.equal(view.button('b').focused,true);
  view.button('b').onkeydown({key:'ArrowRight',preventDefault(){}});assert.ok(view.state.expanded.includes('b'));assert.deepEqual(view.area().buttons.map(b=>b.dataset.diagramNode),['a','b','child']);
  view.button('b').onkeydown({key:'ArrowLeft',preventDefault(){}});assert.deepEqual(view.area().buttons.map(b=>b.dataset.diagramNode),['a','b']);
});
test('drag commits only changed coordinates and suppresses its pointer click without consuming keyboard or later clicks',()=>{
  const view=mount(),before=structuredClone(view.project),button=drag(view,'b');assert.equal(view.moves.length,1);assert.deepEqual(view.moves[0],[{id:'b',x:488,y:98}]);assert.deepEqual(view.project,before);
  button.onclick({detail:1,target:button});assert.equal(view.state.selected,'');
  button.onclick({detail:0,target:button});assert.equal(view.state.selected,'b');
  const other=view.button('a');view.viewport().onpointerdown(pointer(other));other.onpointerup();other.onclick({detail:1,target:other});assert.equal(view.state.selected,'a');
});
test('pointer cancellation and lost capture restore preview without publishing coordinates',()=>{
  const view=mount(),button=drag(view,'a',true);assert.equal(view.moves.length,0);assert.equal(button.style.left,'48px');assert.equal(button.style.top,'78px');assert.equal(view.state.layout,'flow');
  const viewport=view.viewport();viewport.onpointerdown(pointer(button));button.onpointermove(pointer(button,40,20));button.onlostpointercapture();assert.equal(view.moves.length,0);assert.equal(button.style.left,'48px');
});
test('virtual technology groups expand inline after a single click and retain all other technologies',async()=>{
  const view=mount({state:{projection:'technology',filter:'all'}}),group=view.area().buttons[0],groupId=group.dataset.diagramNode,before=structuredClone(view.project);
  group.onclick({detail:1,target:group});await new Promise(resolve=>setTimeout(resolve,380));assert.equal(view.moves.length,0);assert.ok(view.button(groupId));assert.ok(view.button('a'));assert.ok(view.button('tech-dbt'));assert.deepEqual(view.project,before);
  view.button(groupId).onclick({detail:0,target:view.button(groupId)});assert.ok(!view.button('a'));assert.ok(view.button('tech-dbt'));
});

test('virtual tech cards can move as a view layout without writing authored model coordinates',()=>{
  const view=mount({state:{projection:'technology',filter:'all'}}),group=view.area().buttons[0],groupId=group.dataset.diagramNode,before=structuredClone(view.project);
  view.viewport().onpointerdown(pointer(group));group.onpointermove(pointer(group,55,25));group.onpointerup();
  assert.equal(view.moves.length,0);assert.deepEqual(view.project,before);assert.deepEqual(view.state.positions[groupId],{x:103,y:103});
  group.onclick({detail:1,target:group});assert.equal(view.state.parentId,'');
  group.onclick({detail:0,target:group});assert.ok(view.state.expanded.includes(groupId));assert.ok(view.button('a'));
  view.area().buttons[0].onkeydown({key:'Escape',preventDefault(){}});
  assert.match(view.area().innerHTML,/left:103px;top:103px/);assert.equal(view.state.positions[groupId].x,103);
});

test('catalog cards expand alongside other branches and expose no project editing controls',()=>{
  const view=mount({catalog:true,state:{expanded:[]},details:node=>`<p>Reference ${node.id}</p>`});
  view.button('b').onclick({detail:0,target:view.button('b')});assert.deepEqual(view.area().buttons.map(b=>b.dataset.diagramNode),['a','b','child']);
  const detail=view.container.querySelector('.diagram-inspector').innerHTML;
  assert.ok(detail.includes('Reference b'));assert.ok(!detail.includes('diagram-edit'));assert.ok(!detail.includes('diagram-delete'));
});

test('detail expands all parents and overview collapses them while focus keeps the rest of the graph',()=>{
  const view=mount(),before=structuredClone(view.project);
  view.container.querySelector('#diagram-detail').onclick();assert.equal(view.state.viewMode,'detail');assert.equal(view.area().buttons.length,3);
  view.container.querySelector('#diagram-overview').onclick();assert.equal(view.state.viewMode,'overview');assert.equal(view.area().buttons.length,2);
  view.container.querySelector('#diagram-list').onclick();assert.equal(view.state.mode,'list');assert.deepEqual(view.project,before);
});
test('SVG omits missing endpoints and escapes labels while retaining relation kinds',()=>{
  const project=fixture(),before=structuredClone(project);project.edges[0].label='<script>&';
  const svg=flowSvg(project.nodes,[...project.edges,{id:'missing',from:'no',to:'a',kind:'data'},{id:'legacy',from:'b',to:'a',kind:'old'}]);
  assert.ok(svg.markup.includes('&lt;script&gt;&amp;'));assert.ok(svg.markup.includes('data-kind="metadata"'));assert.ok(svg.markup.includes('data-from="a" data-to="b"'));assert.ok(!svg.markup.includes('NaN'));assert.equal(svg.width>=1160,true);assert.deepEqual(project.nodes,before.nodes);
  assert.ok([...svg.markup.matchAll(/<text\b[^>]*>(.*?)<\/text>/g)].every(match=>/^\d+$/.test(match[1])));
});

test('connection list retains full labels and toggles focus without editing the model',()=>{
  const view=mount(),before=structuredClone(view.project),panel=view.container.querySelector('#diagram-connections'),button=panel.edgeButtons[0];
  assert.match(panel.innerHTML,/API → model/);assert.match(panel.innerHTML,/Danh sách kết nối · 1/);
  button.onclick();assert.equal(view.state.edgeFocus,'e');assert.equal(button.attrs['aria-pressed'],'true');
  button.onclick();assert.equal(view.state.edgeFocus,'');
  button.onclick();view.button('a').onclick({detail:0});assert.equal(view.state.edgeFocus,'');assert.deepEqual(view.project,before);
});

test('double-click opens one record without toggling the branch; Canvas and close preserve graph state',async()=>{
  const view=mount(),button=view.button('b'),before=structuredClone(view.project);
  button.onclick({detail:1,target:button});button.onclick({detail:2,target:button});button.ondblclick();
  assert.deepEqual(view.state.records,['b']);assert.equal(view.state.activeRecord,'b');assert.deepEqual(view.state.expanded,[]);
  await new Promise(resolve=>setTimeout(resolve,380));assert.deepEqual(view.state.expanded,[]);
  view.container.recordButtons.find(b=>b.dataset.recordOpen==='').onclick();assert.equal(view.state.activeRecord,'');assert.ok(view.button('a'));
  view.button('a').onkeydown({key:'Enter',preventDefault(){}});assert.deepEqual(view.state.records,['b','a']);assert.equal(view.state.activeRecord,'a');
  view.container.closeButtons.find(b=>b.dataset.recordClose==='a').onclick();assert.deepEqual(view.state.records,['b']);assert.equal(view.state.activeRecord,'');assert.deepEqual(view.project,before);
});

test('zoom controls update percentage and reset to 100% without mutating model',()=>{
  const view=mount(),before=structuredClone(view.project);
  view.container.querySelector('#diagram-plus').onclick();assert.equal(view.state.zoom,1.1);assert.equal(view.container.querySelector('#diagram-zoom-reset').textContent,'110%');
  view.container.querySelector('#diagram-minus').onclick();assert.equal(view.state.zoom,1);
  view.container.querySelector('#diagram-minus').onclick();assert.equal(view.state.zoom,0.9);
  view.container.querySelector('#diagram-zoom-reset').onclick();assert.equal(view.state.zoom,1);assert.equal(view.container.querySelector('#diagram-zoom-reset').textContent,'100%');
  assert.deepEqual(view.project,before);
});
