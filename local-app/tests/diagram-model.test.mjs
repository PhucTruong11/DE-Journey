import test from 'node:test';
import assert from 'node:assert/strict';
import {hierarchyView,descendantCount,layoutNodes,edgeGeometry,groupTechnologies,placeEdgeBadges} from '../src/diagram-model.js';

const node=(id,parentId='',stage='model')=>({id,parentId,stage,label:id,tech:'dbt'});
const edge=(id,from,to,kind='data',label=id)=>({id,from,to,kind,label});

test('dense connection badges never overlap each other or node boxes, and exhausted space fails closed',()=>{
  const nodes=[{id:'left',x:40,y:50},{id:'right',x:440,y:50}],geometry=Array.from({length:80},()=>({geometry:{labelX:350,labelY:106}}));
  const before=structuredClone({nodes,geometry}),badges=placeEdgeBadges(geometry,nodes),shown=badges.filter(Boolean);
  const overlap=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
  assert.ok(shown.length>1);assert.ok(shown.length<geometry.length);
  shown.forEach((badge,index)=>{assert.ok(badge.x>=8&&badge.y>=8);assert.ok(!nodes.some(n=>overlap(badge,{...n,width:240,height:112})));assert.ok(!shown.slice(index+1).some(other=>overlap(badge,other)));});
  assert.deepEqual({nodes,geometry},before);assert.deepEqual(placeEdgeBadges(geometry,nodes),badges);
});

test('collapsed hierarchy aggregates relations by visible ancestors and keeps control/data distinct',()=>{
  const project={nodes:[node('source'),node('dbt'),node('bronze','dbt'),node('silver','dbt'),node('orders','bronze'),node('clean_orders','silver')],edges:[edge('a','source','orders'),edge('b','source','clean_orders'),edge('c','orders','clean_orders'),edge('d','source','orders','control')]};
  const before=structuredClone(project),view=hierarchyView(project);
  assert.deepEqual(view.nodes.map(n=>n.id),['source','dbt']);assert.equal(view.hiddenCount,4);
  assert.equal(view.edges.length,2);assert.equal(view.edges[0].count,2);assert.deepEqual(view.edges[0].originalIds,['a','b']);
  assert.equal(view.edges[0].to,'dbt');assert.equal(view.edges[1].kind,'control');assert.equal(view.nodes[1].descendantCount,4);
  const inside=hierarchyView(project,'dbt');assert.deepEqual(inside.nodes.map(n=>n.id),['bronze','silver']);
  assert.deepEqual(inside.ancestors.map(n=>n.id),['dbt']);assert.equal(inside.edges.length,1);assert.equal(inside.edges[0].from,'bronze');assert.equal(inside.edges[0].to,'silver');
  assert.deepEqual(hierarchyView(project,'bronze').ancestors.map(n=>n.id),['dbt','bronze']);assert.deepEqual(project,before);
});

test('legacy/orphan nodes remain visible and invalid hierarchy traversal terminates safely',()=>{
  const project={nodes:[{id:'legacy'},node('orphan','missing'),node('self','self'),node('a','b'),node('b','a')],edges:[edge('bad','missing','legacy')]};
  assert.deepEqual(hierarchyView(project,'missing').nodes.map(n=>n.id),['legacy','orphan','self']);
  assert.equal(hierarchyView(project).edges.length,0);assert.equal(descendantCount(project.nodes,'a'),1);
  assert.ok(hierarchyView(project,'a').ancestors.length<=2);
});

test('view layout is deterministic, stage-aware and does not overwrite authored positions',()=>{
  const nodes=[{...node('gold','','serve'),x:912,y:44},node('raw','','raw'),node('clean','','clean'),node('control','','control')];
  const before=structuredClone(nodes),layout=layoutNodes(nodes);
  assert.ok(layout.find(n=>n.id==='raw').x<layout.find(n=>n.id==='clean').x);
  assert.ok(layout.find(n=>n.id==='clean').x<layout.find(n=>n.id==='gold').x);
  assert.notEqual(layout.find(n=>n.id==='clean').y,layout.find(n=>n.id==='control').y);
  assert.deepEqual(layout,layoutNodes(nodes));assert.deepEqual(nodes,before);
  const grid=layoutNodes(Array.from({length:7},(_,i)=>node('n'+i,'group')),{mode:'grid'});
  assert.equal(new Set(grid.slice(0,3).map(n=>n.x)).size,3);assert.ok(grid[3].y>grid[0].y);
  const fullGrid=layoutNodes(Array.from({length:200},(_,i)=>node('n'+i)),{mode:'grid'});
  assert.ok(fullGrid.every(n=>n.x>=0&&n.x+240<=10000&&n.y>=0&&n.y+112<=10000));
});

test('edge geometry anchors at node ports, separates fanout and supports reversed/same-column links',()=>{
  const nodes=[{id:'a',x:40,y:50},{id:'b',x:440,y:20},{id:'c',x:440,y:210}],edges=[edge('ab','a','b'),edge('ac','a','c')];
  const first=edgeGeometry(edges[0],nodes,edges),second=edgeGeometry(edges[1],nodes,edges);
  assert.equal(first.fromPort.x,280);assert.equal(first.toPort.x,440);assert.notEqual(first.fromPort.y,second.fromPort.y);
  assert.match(first.path,/^M/);assert.equal(edgeGeometry(edge('back','b','a'),nodes).fromPort.x,440);
  const same=edgeGeometry(edge('same','b','c'),nodes);assert.equal(same.fromPort.x,680);assert.equal(same.toPort.x,680);assert.ok(same.labelX>680);
  const custom=edgeGeometry(edge('custom','a','b'),[{id:'a',x:0,y:0,width:300,height:150},{id:'b',x:500,y:0}]);assert.equal(custom.fromPort.x,300);assert.equal(custom.fromPort.y,75);
  for(const result of [first,second,same,custom])assert.ok([result.labelX,result.labelY,result.ribbonWidth].every(Number.isFinite));
  assert.ok(edgeGeometry({...edges[0],count:10},nodes).ribbonWidth>first.ribbonWidth);
  assert.equal(edgeGeometry(edge('bad','a','missing'),nodes),null);assert.equal(edgeGeometry(edge('loop','a','a'),nodes),null);
  const bypass=edgeGeometry(edge('long','a','c'),[{id:'a',x:0,y:0},{id:'b',x:400,y:0},{id:'c',x:800,y:0}]);
  assert.ok(bypass.labelY>112);assert.match(bypass.path,/ L/);
});

test('technology groups canonicalize aliases and composites without treating stage qualifiers as tools',()=>{
  const groups=groupTechnologies([{id:'a',tech:'dbt · PostgreSQL · raw'},{id:'b',tech:'Postgres, Python 3.13 / pandas + SQLAlchemy'},{id:'c',tech:'dbt source freshness · public_gold'},{id:'d',tech:'My Custom Tool'},{id:'e',tech:'Spark / PySpark'}]);
  const byId=new Map(groups.map(group=>[group.id,group]));
  assert.deepEqual(byId.get('postgresql').nodes.map(n=>n.id),['a','b']);assert.deepEqual(byId.get('dbt').nodes.map(n=>n.id),['a','c']);
  assert.equal(byId.get('python').label,'Python');assert.equal(byId.get('spark').nodes.length,1);
  assert.equal(byId.get('custom-my-custom-tool').label,'My Custom Tool');assert.ok(!groups.some(group=>/raw|public_gold|freshness/.test(group.label)));
});
