import {escapeHtml as e} from './state.js';
import {icon} from './icons.js';

const stages={
  contract:['Câu hỏi','target','Phạm vi & grain','iris'],
  source:['Nguồn dữ liệu','database','API · File · Database','blue'],
  extract:['Thu thập','bolt','Extract','cyan'],
  load:['Lưu dữ liệu thô','layers','Load · Bronze','iris'],
  clean:['Làm sạch','focus','Transform · Silver','orange'],
  model:['Mô hình hóa','cube','Transform · Gold','orange'],
  transform:['Biến đổi','cube','Clean & model','orange'],
  target:['Nạp vào đích','database','Load · Target','iris'],
  publish:['Kiểm định','shield','Validate & publish','green'],
  serve:['Phục vụ','monitor','BI · API · ML','blue'],
  orchestrate:['Điều phối','map','Airflow','iris'],
  govern:['Quản trị','branch','Metadata · Lineage','blue'],
  operate:['Vận hành','monitor','CI/CD · Giám sát','green'],
  stream:['Streaming & ML','bolt','Sự kiện · Feature','orange']
};
export const stageIcon=(stage,size=22)=>{
  const [,glyph,,color]=stages[stage]||stages.contract;
  return `<span class="stage-symbol hue-${color}">${icon(glyph,size)}</span>`;
};
export function flowOverview(graph,data,initial,showCanvas,onSelect){
  const roots=graph.nodes.filter(n=>!n.parentId);
  const main=roots.slice(0,graph.mainSteps),support=roots.slice(graph.mainSteps);
  const byId=new Map(graph.nodes.map(n=>[n.id,n]));
  const children=new Map();
  for(const n of graph.nodes){
    if(!children.has(n.parentId))children.set(n.parentId,[]);
    children.get(n.parentId).push(n);
  }
  const list=id=>children.get(id)||[];
  const button=(n,i)=>{
    const [name,,role,color]=stages[n.stepId];
    return `<button data-pick="${n.id}" class="route-stop hue-${color} ${n.used?'matched':''}">
      ${stageIcon(n.stepId)}<span><strong>${name}</strong><small>${role}</small></span>
      ${i==null?'':`<b>${String(i+1).padStart(2,'0')}</b>`}</button>`;
  };
  const root=document.createElement('section');
  root.className='route-overview';
  root.innerHTML=`<div class="route-board">
    <div class="route-grid">${main.map(button).join('')}</div>
    ${support.length?`<div class="route-support"><small>Nhánh bổ trợ</small>${support.map(n=>button(n)).join('')}</div>`:''}
    </div><div class="route-detail"></div>`;
  let selected=initial;
  function choose(node){
    if(!node)return;
    selected=node.id;
    onSelect(selected);
    const trail=[node];
    while(trail[0].parentId)trail.unshift(byId.get(trail[0].parentId));
    const step=trail[0],panel=root.querySelector('.route-detail');
    const tech=trail.find(n=>n.nodeType==='technology');
    const tools=list(step.id).filter(n=>n.nodeType==='technology');
    const docs=node.docIds.map(id=>data.documents.find(d=>d.id===id)).filter(Boolean);
    const [name,,,tone]=stages[step.stepId];
    const entry=(n,text)=>`<button data-pick="${n.id}" aria-pressed="${trail.includes(n)}" class="${n.used?'matched':''}">${e(text)} ${icon('right',14)}</button>`;
    for(const b of root.querySelectorAll('.route-board button'))b.setAttribute('aria-pressed',b.dataset.pick===step.id);
    panel.className='route-detail hue-'+tone;
    panel.innerHTML=`<div class="route-info">
      <div class="route-detail-title">${stageIcon(step.stepId,20)}<h2>${name}</h2>
        <button class="canvas-jump">${icon('map',16)} Mở trên canvas</button></div>
      <p>${e(step.description)}</p>
      <div class="route-options">${(tools.length?tools:list(step.id)).map(n=>entry(n,n.label)).join('')}</div>
      ${tech?.matches?.length?`<p class="tech-matches">${icon('projects',15)} ${tech.matches.map(e).join(' · ')}</p>`:''}
      ${trail.length>1?`<div class="route-path">${trail.slice(2).map(n=>entry(n,n.label)).join('')}</div>
        <p>${e(node.description)}</p><div class="route-options nested">${list(node.id).map(n=>entry(n,n.label)).join('')}</div>`:''}
      </div><aside><h3>${icon('book',17)} Tài liệu liên quan <small>${docs.length}</small></h3>
      ${docs.map(doc=>`<a href="#doc=${encodeURIComponent(doc.id)}${node.section?'&section='+encodeURIComponent(node.section):''}">${e(node.section?node.label:doc.title)}${icon('right',15)}</a>`).join('')}</aside>`;
    panel.querySelector('.canvas-jump').onclick=()=>showCanvas(node.id);
  }
  root.onclick=event=>{
    const b=event.target.closest('[data-pick]');
    if(!b)return;
    const inPanel=b.closest('.route-detail');
    const n=byId.get(b.dataset.pick);
    choose(n);
    if(inPanel){
      const current=[...root.querySelectorAll('.route-detail button[data-pick]')].find(button=>button.dataset.pick===n.id);
      current?.focus({preventScroll:true});
    }
    if(matchMedia('(max-width:700px)').matches&&!inPanel)root.querySelector('.route-detail').scrollIntoView({block:'nearest'});
  };
  root.ondblclick=event=>{
    const b=event.target.closest('.route-board [data-pick]');
    if(b)showCanvas(b.dataset.pick,true);
  };
  const select=id=>choose(byId.get(id)||main[0]);
  select(initial);
  return {root,select,get selected(){return selected;}};
}
