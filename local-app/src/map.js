import {escapeHtml as e,toast} from './state.js';
import {mountProjectDiagram} from './project-diagram.js';
import {buildDEFlow,relatedComponents,loadFlowPreferences} from './de-flow-model.js';
import {mountNodeRecord} from './node-record.js';

export function mountMap(container,data,state,openDoc,initialStage=''){
  container.className='project-workspace de-flow-view';
  const preferences=loadFlowPreferences(),settings={process:'elt',level:'local',support:true,...preferences};
  const diagramState={projection:'system',filter:'all',zoom:1,layout:'flow',positions:settings.positions||{},expanded:settings.expanded,viewMode:settings.viewMode||'overview'};
  let projects=[],projectId='',projectState='loading',diagram,graph,storageFailed=false;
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
    return `<section class="inspector-section"><h3>Giải thích, case & nguồn</h3><div class="detail-docs">${docs.slice(0,12).map(doc=>`<a href="${docHref(doc,node)}">${e(node.section?node.label:doc.title)}<small>${state.read.has(doc.id)?'Đã đánh dấu đọc':'Mở tài liệu'} ↗</small></a>`).join('')||'<p>Chưa có tài liệu tương ứng trong bản build.</p>'}</div>${sources.length?`<details class="flow-sources"><summary>Nguồn được dẫn trong tài liệu</summary>${sources.map(url=>`<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(new URL(url).hostname)} ↗</a>`).join('')}</details>`:''}</section><section class="inspector-section"><h3>${project?'Đối chiếu project':'Áp dụng vào project'}</h3>${project?`<p>${e(project.name)} · ${components.length} thành phần liên quan theo ${node.toolId?'công nghệ':'stage'} đã gắn trên model.</p><ul class="flow-project-components">${components.slice(0,8).map(n=>`<li><strong>${e(n.label)}</strong><small>${e(n.tech)} · ${e(n.stage)}</small></li>`).join('')}</ul><a class="chip" href="#projects?id=${e(project.id)}&view=stack">Tech & contract ↗</a> <a class="chip" href="#projects?id=${e(project.id)}&view=architecture">Kiến trúc project ↗</a><p class="muted">Đối chiếu model đã lưu; không xác nhận các service đang chạy.</p>`:'<p>Chọn project ở thanh trên để đối chiếu thành phần và mở kiến trúc/contract của project.</p><a class="chip" href="#projects">Mở workspace project ↗</a>'}</section>`;
  }
  function render(){
    graph=buildDEFlow(data,settings);const project=currentProject();
    if(project)for(const node of graph.nodes.filter(n=>n.nodeType==='step'||n.nodeType==='technology')){const count=relatedComponents(project,node).length;node.used=count>0;if(count&&node.nodeType==='technology')node.badge=`${count} thành phần liên quan`;}
    const main=graph.nodes.filter(n=>!n.parentId&&n.badge==='Bước chính'),tools=graph.nodes.filter(n=>n.nodeType==='technology');
    container.innerHTML=`<section class="flow-command-bar" aria-label="Thiết lập quy trình"><div class="flow-process-switch segmented" role="group" aria-label="Quy trình xử lý"><button data-process="elt" aria-pressed="${settings.process==='elt'}">ELT <small>Load → transform</small></button><button data-process="etl" aria-pressed="${settings.process==='etl'}">ETL <small>Transform → load</small></button></div><label>Mức triển khai<select id="flow-level"><option value="local">Cá nhân / local</option><option value="scale">Thêm lựa chọn team / scale</option></select></label><label class="flow-support"><input type="checkbox" id="flow-support" ${settings.support?'checked':''}> Bước bổ trợ</label><label>Đi tới công nghệ<select id="flow-tech"><option value="">Chọn tech / phân hệ…</option>${graph.nodes.filter(n=>!n.parentId).map(step=>`<optgroup label="${e(step.label)}">${tools.filter(t=>t.parentId===step.id).map(tool=>`<option value="${e(tool.id)}">${e(tool.label)}</option>`).join('')}</optgroup>`).join('')}</select></label></section><div class="flow-context-bar"><label>Đối chiếu project<select id="flow-project"><option value="">Flow tham chiếu · chưa chọn project</option>${projects.map(p=>`<option value="${e(p.id)}">${e(p.name)}</option>`).join('')}</select></label><span role="status">${projectState==='loading'?'Đang đọc danh sách project…':projectState==='error'?'Chưa đọc được project từ server local.':project?`${project.nodes.length} thành phần · model revision ${project.revision}`:`${projects.length} project đã liên kết`}</span>${projectState==='error'?'<button id="flow-project-retry">Thử lại</button>':''}<a href="${project?`#projects?id=${e(project.id)}`:'#projects'}">${project?'Mở project':'Quản lý project'} ↗</a></div><div class="flow-explanation"><strong>${settings.process==='elt'?'Extract → Load raw → Transform trong target':'Extract → Transform trước đích → Load target'}</strong><p>${settings.process==='elt'?'Giữ raw để replay, rồi clean/model bằng SQL/dbt hoặc engine phù hợp trong nền tảng đích.':'Python/Spark clean và model trước khi load đích. Bản extract lưu để replay là nhánh tùy chọn, không đổi thứ tự ETL.'} ${settings.level==='local'?'Bắt đầu với ít công cụ, một target và publication boundary rõ.':'Các công nghệ mở rộng là lựa chọn theo workload; không phải stack phải cài cùng lúc.'}</p></div><nav class="flow-step-strip" aria-label="Đi tới bước chính">${main.map(n=>`<button data-flow-step="${e(n.id)}">${e(n.label)}</button>`).join('')}</nav><div id="de-flow-diagram"></div><p class="flow-footnote">Flow mô tả thiết kế và lựa chọn triển khai. Tổng quan hiển thị bước chính và lựa chọn công nghệ. Chi tiết bung toàn bộ phân hệ/concept; nhấp từng ô để bung hoặc thu tại chỗ. Đường phân cấp không phải execution dependency. Vị trí ô được lưu trong trình duyệt; kéo nền hoặc dùng con lăn để pan.</p>`;
    container.querySelector('#flow-level').value=settings.level;container.querySelector('#flow-project').value=projectId;
    diagram=mountProjectDiagram(container.querySelector('#de-flow-diagram'),graph,{catalog:true,state:diagramState,details,renderContent:(panel,node,view)=>mountNodeRecord(panel,node,{data,project:view,readState:state}),onMove:persist,onView:reason=>{persist();if(reason==='scope')container.querySelector('#de-flow-diagram').scrollIntoView({block:'start'});}});
    container.querySelectorAll('[data-process]').forEach(button=>button.onclick=()=>{settings.process=button.dataset.process;diagramState.parentId='';diagramState.selected='';diagramState.expanded=undefined;diagramState.viewMode='overview';diagramState.positions={};render();persist();});
    container.querySelector('#flow-level').onchange=event=>{settings.level=event.target.value;diagramState.parentId='';diagramState.selected='';diagramState.expanded=undefined;diagramState.viewMode='overview';diagramState.positions={};render();persist();};
    container.querySelector('#flow-support').onchange=event=>{settings.support=event.target.checked;render();persist();};
    container.querySelector('#flow-tech').onchange=event=>{if(event.target.value)diagram.open(event.target.value);};
    container.querySelectorAll('[data-flow-step]').forEach(button=>button.onclick=()=>diagram.open(button.dataset.flowStep));
    container.querySelector('#flow-project').onchange=event=>{projectId=event.target.value;render();};
    container.querySelector('#flow-project-retry')?.addEventListener('click',loadProjects);
  }
  async function loadProjects(){
    projectState='loading';render();
    try{const response=await fetch('/api/projects',{headers:{'X-Atlas-Client':'1'}});if(!response.ok)throw new Error('Project API unavailable');const result=await response.json();projects=result.projects;projectState='ready';}
    catch{projectState='error';}
    if(container.isConnected)render();
  }
  render();if(initialStage){let step=stageMap[initialStage]||initialStage;if(settings.process==='etl'&&['model','clean'].includes(step))step='transform';if(settings.process==='etl'&&step==='load')step='target';if(step)diagram.open(`${settings.process}-${step}`);}
  loadProjects();
}
