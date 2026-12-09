import {groupTechnologies,layoutNodes} from './diagram-model.js';

export function projectMetrics(project){
  const nodes=project.nodes||[],tasks=project.tasks||[],links=project.links||[],completedTasks=tasks.filter(task=>task.done).length;
  return {nodes:nodes.length,edges:(project.edges||[]).length,technologies:groupTechnologies(nodes).length,stages:new Set(nodes.map(node=>node.stage).filter(Boolean)).size,tasks:tasks.length,completedTasks,pendingTasks:tasks.length-completedTasks,workflowLinks:links.length};
}

export function technologyProject(project){
  const copy=structuredClone(project),nodes=copy.nodes||[],ids=new Set(nodes.map(node=>node.id)),groups=new Map();
  for(const node of nodes){
    if(node.parentId&&ids.has(node.parentId)&&node.parentId!==node.id)continue;
    const primary=groupTechnologies([node])[0]||{id:'unassigned',label:'Chưa chọn công nghệ',topicId:''};
    if(!groups.has(primary.id)){
      let id='tech-'+primary.id;while(ids.has(id))id+='-group';ids.add(id);
      groups.set(primary.id,{id,label:primary.label,tech:primary.label,topicId:primary.topicId,parentId:'',stage:node.stage||'model',description:'Nhóm công nghệ từ mô hình project. Chọn để xem các thành phần bên trong.',grain:'',key:'',time:'',loading:'',quality:'',status:'planned',evidence:[],x:0,y:0,virtual:true});
    }
    const group=groups.get(primary.id);
    if(['dbt','spark','trino','databricks'].includes(primary.id))group.stage='model';
    else if(['airflow','cosmos','docker','github-actions','jenkins'].includes(primary.id))group.stage='control';
    else if(['streamlit','plotly','looker'].includes(primary.id))group.stage='serve';
    else if(node.stage==='source')group.stage='source';
    node.parentId=group.id;
  }
  return {...copy,nodes:[...layoutNodes([...groups.values()]),...nodes]};
}

export function mergeDiscovery(project,proposal,selectedIds){
  const copy=structuredClone(project),existing=new Set(copy.nodes.map(node=>node.id)),proposed=new Map((proposal.nodes||[]).map(node=>[node.id,node]));
  const selected=new Set(selectedIds),added=new Map(),visiting=new Set();let skippedNodes=0;
  function include(id){
    if(existing.has(id)||added.has(id))return;
    if(visiting.has(id))throw new Error('Đề xuất có vòng lặp phân cấp. Hãy kiểm tra lại trước khi áp dụng.');
    const node=proposed.get(id);if(!node)throw new Error('Đề xuất thiếu nhóm cha cần thiết cho node đã chọn.');
    visiting.add(id);
    if(node.parentId)include(node.parentId);
    visiting.delete(id);added.set(id,structuredClone(node));
    if(copy.nodes.length+added.size>200)throw new Error('Mô hình vượt giới hạn 200 node. Chọn ít thành phần hơn để đồng bộ.');
  }
  for(const id of selected){if(existing.has(id)||!proposed.has(id))skippedNodes++;else include(id);}
  copy.nodes.push(...added.values());
  const ids=new Set(copy.nodes.map(node=>node.id)),edgeIds=new Set(copy.edges.map(edge=>edge.id)),relations=new Set(copy.edges.map(edge=>JSON.stringify([edge.from,edge.to,edge.kind])));let addedEdges=0;
  for(const edge of proposal.edges||[]){
    const key=JSON.stringify([edge.from,edge.to,edge.kind]);
    if((!added.has(edge.from)&&!added.has(edge.to))||!ids.has(edge.from)||!ids.has(edge.to)||edge.from===edge.to||edgeIds.has(edge.id)||relations.has(key))continue;
    if(copy.edges.length>=500)throw new Error('Mô hình vượt giới hạn 500 kết nối. Chọn ít thành phần hơn để đồng bộ.');
    copy.edges.push(structuredClone(edge));edgeIds.add(edge.id);relations.add(key);addedEdges++;
  }
  return {project:copy,addedNodes:added.size,addedEdges,skippedNodes};
}

export function portfolioGraph(projects){
  const ids=new Set(projects.map(project=>project.id)),edges=[],dangling=[];
  for(const project of projects)for(const link of project.links||[]){
    if(link.targetProjectId===project.id||!ids.has(link.targetProjectId)){
      dangling.push({projectId:project.id,linkId:link.id,targetProjectId:link.targetProjectId,label:link.label,kind:link.kind,reason:link.targetProjectId===project.id?'self-link':'missing-project'});continue;
    }
    edges.push({id:`${project.id}-${link.id}`,from:project.id,to:link.targetProjectId,kind:{workflow:'control',data:'data',reference:'metadata'}[link.kind]||'metadata',label:link.label,originalLinkId:link.id,workflow:link.kind==='workflow'});
  }
  const incoming=new Map(projects.map(project=>[project.id,0])),depth=new Map(projects.map(project=>[project.id,0]));
  for(const edge of edges)if(edge.workflow)incoming.set(edge.to,incoming.get(edge.to)+1);
  const queue=projects.filter(project=>incoming.get(project.id)===0).map(project=>project.id);
  for(let index=0;index<queue.length;index++)for(const edge of edges)if(edge.workflow&&edge.from===queue[index]){
    depth.set(edge.to,Math.max(depth.get(edge.to),depth.get(edge.from)+1));incoming.set(edge.to,incoming.get(edge.to)-1);if(incoming.get(edge.to)===0)queue.push(edge.to);
  }
  const cycleAffected=projects.filter(project=>incoming.get(project.id)>0).map(project=>project.id),rows=[0,0,0];
  const nodes=projects.map(project=>{
    const column=cycleAffected.includes(project.id)?1:Math.min(2,depth.get(project.id)),groups=groupTechnologies(project.nodes||[]);
    return {id:project.id,projectId:project.id,label:project.name,tech:groups.slice(0,3).map(group=>group.label).join(' · '),description:project.question||project.description||'',status:project.status,stage:['source','model','serve'][column],parentId:'',x:48+column*400,y:78+rows[column]++*158,metrics:projectMetrics(project),virtual:true};
  });
  return {nodes,edges,dangling,cycleAffected};
}
