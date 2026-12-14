import {icon} from './icons.js';
import {flowOverview} from './flow-overview.js';
import {escapeHtml as e,toast} from './state.js';
import {mountProjectDiagram} from './project-diagram.js';
import {renderStageNav,buildDEFlow,relatedComponents,loadFlowPreferences} from './de-flow-model.js';
import {mountNodeRecord} from './node-record.js';

export function mountMap(container,data,state,openDoc,initialStage='',mode=''){
  container.className='project-workspace de-flow-view';
  const preferences=loadFlowPreferences(),settings={process:'elt',level:'local',support:true,...preferences};
  if(['etl','elt'].includes(mode)&&mode!==settings.process)Object.assign(settings,{process:mode,positions:{},expanded:undefined,viewMode:'overview'});
  const diagramState={projection:'system',filter:'all',zoom:1,layout:'flow',positions:settings.positions||{},expanded:settings.expanded,viewMode:settings.viewMode||'overview'};
  let projects=[],projectId='',projectState='loading',diagram,graph,storageFailed=false,openingLink=true;
  const stageMap={discover:'contract',foundation:'source',ingest:'extract',model:'model',compute:'clean',operate:'serve'};
  const docHref=(doc,node)=>`#doc=${encodeURIComponent(doc.id)}${node.section?`&section=${encodeURIComponent(node.section)}`:''}`;
  const currentProject=()=>projects.find(p=>p.id===projectId);
  function persist(){
    try{localStorage.setItem('de-atlas-flow-v2',JSON.stringify({process:settings.process,level:settings.level,support:settings.support,positions:diagramState.positions,expanded:diagramState.expanded,viewMode:diagramState.viewMode}));}
    catch{if(!storageFailed){storageFailed=true;toast('Bố cục vẫn dùng được trong phiên này; trình duyệt không lưu được vị trí.');}}
  }
  function details(node){
    const docs=node.docIds.map(id=>data.documents.find(d=>d.id===id)).filter(Boolean),project=currentProject(),components=relatedComponents(project,node);
    const sources=[...new Set(docs.flatMap(doc=>doc.sources||[]))].filter(url=>{try{return ['https:','http:'].includes(new URL(url).protocol);}catch{return false;}}).slice(0,8);
    return `<section class="inspector-section"><h3>Giải thích, case & nguồn</h3><div class="detail-docs">${docs.slice(0,12).map(doc=>`<a href="${docHref(doc,node)}">${e(node.section?node.label:doc.title)}<small>Mở tài liệu ↗</small></a>`).join('')||'<p>Chưa có tài liệu tương ứng trong bản build.</p>'}</div>${sources.length?`<details class="flow-sources"><summary>Nguồn được dẫn trong tài liệu</summary>${sources.map(url=>`<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(new URL(url).hostname)} ↗</a>`).join('')}</details>`:''}</section><section class="inspector-section"><h3>${project?'Đối chiếu project':'Áp dụng vào project'}</h3>${project?`<p>${e(project.name)} · ${components.length} thành phần liên quan theo ${node.toolId?'công nghệ':'stage'} đã gắn trên model.</p><ul class="flow-project-components">${components.slice(0,8).map(n=>`<li><strong>${e(n.label)}</strong><small>${e(n.tech)} · ${e(n.stage)}</small></li>`).join('')}</ul><a class="chip" href="#projects?id=${e(project.id)}&view=stack">Tech & contract ↗</a> <a class="chip" href="#projects?id=${e(project.id)}&view=architecture">Kiến trúc project ↗</a><p class="muted">Đối chiếu model đã lưu; không xác nhận các service đang chạy.</p>`:'<p>Chọn project ở thanh trên để đối chiếu thành phần và mở kiến trúc/contract của project.</p><a class="chip" href="#projects">Mở workspace project ↗</a>'}</section>`;
  }
  let canvas=false,overview;
  function syncNavigation(graph,id){
    const root=graph.nodes.find(n=>n.nodeType==='step'&&(id===n.id||id.startsWith(n.id+'-')));
    renderStageNav(graph.process,root?.stepId);
  }
  function render(){
    graph=buildDEFlow(data,settings);const project=currentProject();
    if(project)for(const node of graph.nodes.filter(n=>n.nodeType==='technology')){
      node.matches=relatedComponents(project,node).map(n=>n.label);
      node.used=node.matches.length>0;
      if(node.used)node.badge=`${node.matches.length} thành phần liên quan`;
    }
    const ids=new Set(graph.nodes.map(n=>n.id));
    diagramState.records=(diagramState.records||[]).filter(id=>ids.has(id));
    if(!ids.has(diagramState.activeRecord))diagramState.activeRecord='';
    if(!ids.has(diagramState.selected))diagramState.selected='';
    const tools=graph.nodes.filter(n=>n.nodeType==='technology');
    container.innerHTML=`<header class="flow-heading"><div><h1>Flow DE</h1><p>${settings.process==='elt'?'Nạp dữ liệu thô vào kho, sau đó làm sạch và mô hình hóa.':'Làm sạch và mô hình hóa trước khi nạp vào hệ thống đích.'}</p></div>
      <div class="switch"><button data-layout="overview">${icon('grid',16)} Tổng quan</button><button data-layout="canvas">${icon('map',16)} Canvas</button></div></header>
      <div class="map-shell">
      <section class="route-filters" aria-label="Thiết lập quy trình">
        <div class="switch" role="group" aria-label="Quy trình xử lý">${['elt','etl'].map(p=>`<button data-process="${p}" aria-pressed="${settings.process===p}">${p.toUpperCase()}</button>`).join('')}</div>
        <select id="flow-level" aria-label="Mức triển khai"><option value="local">Cá nhân</option><option value="scale">Mở rộng</option></select>
        <label><input type="checkbox" id="flow-support" ${settings.support?'checked':''}> Nhánh bổ trợ</label>
        <select id="flow-tech" aria-label="Đi tới công nghệ"><option value="">Tìm công nghệ…</option>${graph.nodes.filter(n=>!n.parentId&&tools.some(t=>t.parentId===n.id)).map(step=>`<optgroup label="${e(step.label)}">${tools.filter(t=>t.parentId===step.id).map(tool=>`<option value="${e(tool.id)}">${e(tool.label)}</option>`).join('')}</optgroup>`).join('')}</select>
      </section>
      <div id="de-flow-diagram" hidden></div>
      <div class="flow-context-bar"><label>${icon('projects',17)} Đối chiếu dự án<select id="flow-project"><option value="">Chọn dự án…</option>${projects.map(p=>`<option value="${e(p.id)}">${e(p.name)}</option>`).join('')}</select></label>
      <span role="status">${projectState==='loading'?'Đang tải…':projectState==='error'?'Chưa đọc được danh sách dự án.':project?'Dấu xanh chỉ công nghệ tìm thấy trong dự án, ở bất kỳ bước nào.':projects.length+' dự án đã lưu'}</span>${projectState==='error'?'<button id="flow-project-retry">Thử lại</button>':''}
      <a href="${project?`#projects?id=${e(project.id)}&view=architecture`:'#projects'}">${project?'Xem kiến trúc':'Dự án của tôi'} ↗</a></div></div>`;
    container.querySelector('#flow-level').value=settings.level;container.querySelector('#flow-project').value=projectId;
    const target=container.querySelector('#de-flow-diagram');
    diagram=null;
    function switchLayout(on,id,record=false){
      canvas=on;
      target.hidden=!on;overview.root.hidden=on;
      for(const b of container.querySelectorAll('[data-layout]'))b.setAttribute('aria-pressed',String((b.dataset.layout==='canvas')===on));
      if(!on){
        if(diagramState.selected)overview.select(diagramState.selected);
        return;
      }
      if(!diagram)diagram=mountProjectDiagram(target,graph,{catalog:true,state:diagramState,details,renderContent:(panel,node,view)=>mountNodeRecord(panel,node,{data,project:view,readState:state}),onMove:persist,onView:reason=>{if(!openingLink)persist();if(reason==='scope')target.scrollIntoView({block:'start'});}});
      if(id){if(record)diagram.openRecord(id);else diagram.open(id);}
    }
    const prev=overview?.selected;
    const previousStep=prev?.split('-')[1];
    overview=flowOverview(graph,data,prev,(id,record)=>{
      diagramState.activeRecord='';diagramState.mode='graph';
      switchLayout(true,id,record);
    },id=>syncNavigation(graph,id));
    if(prev&&!ids.has(prev)){
      const step=({target:'load',transform:'model',load:'target',model:'transform',clean:'transform'})[previousStep]||previousStep;
      overview.select(settings.process+'-'+(ids.has(settings.process+'-'+previousStep)?previousStep:step));
    }
    target.before(overview.root);
    switchLayout(canvas);
    for(const b of container.querySelectorAll('[data-layout]'))b.onclick=()=>{
      if((b.dataset.layout==='canvas')===canvas)return;
      diagramState.activeRecord='';diagramState.mode='graph';
      switchLayout(!canvas,overview.selected);
    };
    container.querySelectorAll('[data-process]').forEach(button=>button.onclick=()=>{if(settings.process===button.dataset.process)return;settings.process=button.dataset.process;diagramState.records=[];diagramState.activeRecord='';diagramState.parentId='';diagramState.selected='';diagramState.expanded=undefined;diagramState.viewMode='overview';diagramState.positions={};render();persist();});
    container.querySelector('#flow-level').onchange=event=>{settings.level=event.target.value;diagramState.parentId='';diagramState.selected='';diagramState.expanded=undefined;diagramState.viewMode='overview';diagramState.positions={};render();persist();};
    container.querySelector('#flow-support').onchange=event=>{settings.support=event.target.checked;render();persist();};
    container.querySelector('#flow-tech').onchange=event=>{
      const id=event.target.value;if(!id)return;
      if(canvas){diagramState.activeRecord='';diagramState.mode='graph';diagram.open(id);}
      else {overview.select(id);overview.root.querySelector('.route-detail').scrollIntoView({block:'nearest'});}
      event.target.value='';
    };
    container.querySelector('#flow-project').onchange=event=>{projectId=event.target.value;render();};
    container.querySelector('#flow-project-retry')?.addEventListener('click',loadProjects);
  }
  async function loadProjects(){
    projectState='loading';
    try{const response=await fetch('/api/projects',{headers:{'X-Atlas-Client':'1'}});if(!response.ok)throw new Error('Project API unavailable');const result=await response.json();projects=result.projects;projectState='ready';}
    catch{projectState='error';}
    if(!container.isConnected)return;
    const dropdown=container.querySelector('#flow-project');
    dropdown.insertAdjacentHTML('beforeend',projects.map(p=>`<option value="${e(p.id)}">${e(p.name)}</option>`).join(''));
    const status=container.querySelector('.flow-context-bar [role=status]');
    status.textContent=projectState==='error'?'Chưa đọc được danh sách dự án.':projects.length+' dự án đã lưu';
    if(projectState==='error'){
      const retry=document.createElement('button');retry.textContent='Thử lại';
      retry.onclick=()=>{retry.remove();loadProjects();};status.after(retry);
    }
  }
  render();if(initialStage){let step=stageMap[initialStage]||initialStage;if(settings.process==='etl'&&['model','clean'].includes(step))step='transform';if(settings.process==='etl'&&step==='load')step='target';if(step)overview.select(`${settings.process}-${step}`);}
  openingLink=false;
  loadProjects();
}
