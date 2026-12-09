// Expansion is a view projection; authored nodes and execution edges stay unchanged.
export function expandedHierarchyView(project,expandedIds=[],{rootNodes,positions={}}={}){
  const all=project.nodes||[],byId=new Map(all.map(n=>[n.id,n])),children=new Map(),parent=new Map(),expanded=new Set(expandedIds);
  for(const node of all){const id=node.parentId&&byId.has(node.parentId)&&node.parentId!==node.id?node.parentId:'';parent.set(node.id,id);if(!children.has(id))children.set(id,[]);children.get(id).push(node);}
  const counts=new Map();
  function count(id,visiting=new Set()){
    if(counts.has(id))return counts.get(id);if(visiting.has(id))return 0;
    const chain=new Set(visiting);chain.add(id);const total=(children.get(id)||[]).reduce((sum,n)=>sum+1+count(n.id,chain),0);counts.set(id,total);return total;
  }
  const roots=rootNodes||(children.get('')||[]),trees=[],visited=new Set();let maxDepth=0;
  function walk(node,depth,list){
    if(visited.has(node.id))return;visited.add(node.id);maxDepth=Math.max(maxDepth,depth);
    list.push({...node,parentId:parent.get(node.id),depth,childCount:(children.get(node.id)||[]).length,descendantCount:count(node.id),expanded:expanded.has(node.id)});
    if(expanded.has(node.id))for(const child of children.get(node.id)||[])walk(child,depth+1,list);
  }
  for(const root of roots){const list=[];walk(root,0,list);trees.push({root,list});}
  const columns=[...new Set(roots.map(n=>n.x||0))].sort((a,b)=>a-b),bands=[...new Set(roots.map(n=>n.y||0))].sort((a,b)=>a-b),gap=400+Math.max(0,maxDepth-1)*76;
  const nodes=[];let top=78;
  for(const band of bands){
    const row=trees.filter(t=>(t.root.y||0)===band);let height=1;
    for(const {root,list} of row){height=Math.max(height,list.length);const left=48+columns.indexOf(root.x||0)*gap;
      list.forEach((node,index)=>nodes.push({...node,x:left+node.depth*76,y:top+index*136,...positions[node.id]}));}
    top+=height*136+72;
  }
  const visible=new Set(nodes.map(n=>n.id)),groups=new Map();
  function representative(id){const seen=new Set();while(byId.has(id)&&!seen.has(id)){if(visible.has(id))return id;seen.add(id);id=parent.get(id);}return null;}
  for(const edge of project.edges||[]){
    const from=representative(edge.from),to=representative(edge.to);if(!from||!to||from===to)continue;
    const key=JSON.stringify([from,to,edge.kind]);if(!groups.has(key))groups.set(key,{...edge,from,to,count:0,originalIds:[],labels:[]});
    const item=groups.get(key);item.count++;item.originalIds.push(edge.id);if(edge.label&&!item.labels.includes(edge.label))item.labels.push(edge.label);
  }
  const edges=[...groups.values()].map(edge=>({...edge,label:edge.labels.slice(0,2).join(' · ')+(edge.labels.length>2?` +${edge.labels.length-2}`:'')}));
  const hierarchy=nodes.filter(n=>visible.has(n.parentId)).map(n=>({id:`tree-${n.id}`,from:n.parentId,to:n.id,kind:'hierarchy'}));
  return {nodes,edges,hierarchy,hiddenCount:all.length-nodes.length,expandedCount:nodes.filter(n=>n.childCount&&n.expanded).length};
}

export function ancestorIds(nodes,id){
  const byId=new Map(nodes.map(n=>[n.id,n])),seen=new Set(),chain=[];let current=byId.get(id);
  while(current&&!seen.has(current.id)){seen.add(current.id);chain.unshift(current.id);current=byId.get(current.parentId);}
  return chain;
}
