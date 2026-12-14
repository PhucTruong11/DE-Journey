// Only explicit data edges participate in the preview.
export function dataRoute(project){
  const nodes=new Map((project.nodes||[]).map(n=>[n.id,n]));
  const next=new Map(),incoming=new Set();
  for(const {from,to,kind} of project.edges||[]){
    if(kind!=='data'||from===to||!nodes.has(from)||!nodes.has(to))continue;
    if(!next.has(from))next.set(from,[]);
    next.get(from).push(to);incoming.add(to);
  }
  const roots=[...next.keys()].filter(id=>!incoming.has(id));
  if(!roots.length&&next.size)roots.push(next.keys().next().value);
  const queue=[...roots],parent=new Map(roots.map(id=>[id,null]));
  let end;
  for(let i=0;i<queue.length;i++){
    const tail=queue[i];
    if(parent.get(tail)!=null){
      end=tail;
      if(nodes.get(tail).stage==='serve')break;
    }
    for(const to of next.get(tail)||[]){
      if(parent.has(to))continue;
      parent.set(to,tail);queue.push(to);
    }
  }
  const path=[];
  while(end!=null){path.push(nodes.get(end));end=parent.get(end);}
  return path.reverse();
}
