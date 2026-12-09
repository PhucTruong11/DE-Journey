import { escapeHtml as e, toast,loadState } from './state.js';
import { laplaptechSeed } from '../project-seed.mjs';
import { modelForSave, toMermaid, technologyTopics } from './project-model.js';
import { mountRuntime } from './runtime.js';
import { mountProjectDiagram, componentIcon } from './project-diagram.js';
import { groupTechnologies, layoutNodes } from './diagram-model.js';
import { projectMetrics, mergeDiscovery } from './workspace-model.js';
import { mountPortfolio } from './portfolio.js';
import { mountNodeRecord } from './node-record.js';
import { mountConnections } from './workspace-tools.js';

const stages = { source:'Nguồn', ingestion:'Ingestion', raw:'Raw / Bronze', clean:'Clean / Silver', model:'Model / Gold', serve:'Serving', control:'Điều phối', observe:'Quan sát' };
const statuses = { planning:'Đang thiết kế', active:'Đang phát triển', paused:'Tạm dừng', completed:'Hoàn thành' };
const nodeStatuses = { planned:'Dự kiến', implemented:'Đã có code', 'needs-review':'Cần rà soát' };
const kinds = { data:'Dữ liệu', control:'Điều phối', metadata:'Metadata' };
const id = () => crypto.randomUUID();
const options = (values, value) => Object.entries(values).map(([key,label]) => `<option value="${e(key)}" ${key===value?'selected':''}>${e(label)}</option>`).join('');
const date = value => value ? new Date(value).toLocaleString('vi-VN') : 'Chưa kiểm tra';
const field = (name,label,value='',type='text') => `<label class="project-field">${e(label)}<input name="${name}" type="${type}" value="${e(String(value))}" ${name==='name'||name==='label'?'required':''} ${type==='number'?'min="0" max="10000" step="1"':''}></label>`;
const area = (name,label,value='') => `<label class="project-field">${e(label)}<textarea name="${name}" rows="3">${e(value)}</textarea></label>`;

async function api(url, method='GET', project) {
  const response = await fetch(`/api/projects${url}`, { method, headers:{'X-Atlas-Client':'1',...(method!=='GET'?{'Content-Type':'application/json'}:{})}, ...(project===undefined?{}:{body:JSON.stringify(project)}) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `Không thực hiện được (${response.status}).`);
  return result;
}
function download(name, value, type='application/json') {
  const url=URL.createObjectURL(new Blob([value],{type})),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function openModal(title, content, submit, button='Lưu') {
  const dialog=document.createElement('dialog');dialog.className='project-dialog';dialog.setAttribute('aria-label',title);
  dialog.innerHTML=`<form><div class="search-heading"><h2>${e(title)}</h2><button type="button" class="icon-button" aria-label="Đóng biểu mẫu">×</button></div><div class="project-form">${content}</div><p class="form-error" role="alert"></p><div class="project-actions"><button type="button" data-cancel>Hủy</button><button class="primary-button" type="submit">${e(button)}</button></div></form>`;
  document.body.append(dialog);
  dialog.querySelectorAll('button[type=button]').forEach(button=>button.onclick=()=>dialog.close());
  const opener=document.activeElement;
  dialog.addEventListener('close',()=>{dialog.remove();if(opener?.isConnected)opener.focus();else (document.querySelector('#project-save:not(:disabled),#project-new')||document.querySelector('main'))?.focus();},{once:true});
  dialog.querySelector('form').onsubmit=async event=>{
    event.preventDefault();const button=dialog.querySelector('[type=submit]');button.disabled=true;
    try { await submit(Object.fromEntries(new FormData(event.target)));dialog.close(); }
    catch(error){dialog.querySelector('.form-error').textContent=error.message;}
    finally {button.disabled=false;}
  };
  dialog.showModal();dialog.querySelector('input,textarea,select')?.focus();return dialog;
}
function projectFields(project={}) {
  return field('name','Tên project',project.name)+area('question','Câu hỏi / quyết định cần hỗ trợ',project.question)+area('description','Mục tiêu & phạm vi',project.description)+field('repositoryPath','Đường dẫn repo local (đọc cấu hình file)',project.repositoryPath)+field('repositoryUrl','URL repo (HTTPS, tùy chọn)',project.repositoryUrl)+`<label class="project-field">Trạng thái tự quản lý<select name="status">${options(statuses,project.status||'planning')}</select></label><p class="muted">Liên kết repo chỉ đọc tên và thời điểm sửa file. Model kiến trúc được bạn kiểm soát; trạng thái này không phải health check.</p>`;
}

export async function mountProjects(container,data,projectId='',initialView='',readState=loadState()) {
  const root=document.createElement('section');root.className='project-workspace';container.replaceChildren(root);
  const ownedDialogs=new Set();
  function modal(...args){const dialog=openModal(...args);ownedDialogs.add(dialog);dialog.addEventListener('close',()=>ownedDialogs.delete(dialog),{once:true});return dialog;}
  let project,projects=[],dirty=false,saving=false,refreshing=false,disposeRuntime,diagram,proposal,techId='',savedRepositoryPath='';
  let tab=['overview','architecture','stack','tracking','runtime','workflows','mcp'].includes(initialView)?initialView:'overview';
  const diagramState={projection:'technology',filter:'all',zoom:1};
  const beforeUnload=event=>{if(dirty){event.preventDefault();event.returnValue='';}};
  window.addEventListener('beforeunload',beforeUnload);
  const controller={canLeave:()=>!dirty||confirm('Có thay đổi mô hình chưa lưu. Rời trang và bỏ thay đổi?'),destroy:()=>{disposeRuntime?.();window.removeEventListener('beforeunload',beforeUnload);ownedDialogs.forEach(dialog=>dialog.close());}};
  const alive=()=>root.isConnected;
  const knowledge=tech=>technologyTopics(tech,data.topics).map(topic=>{const doc=data.documents.find(d=>d.topicId===topic.id&&d.id.endsWith('README.md'))||data.documents.find(d=>d.topicId===topic.id);return doc?`<a class="chip" href="#doc=${encodeURIComponent(doc.id)}">Học ${e(topic.title)} ↗</a>`:'';}).join(' ');
  function changed(){dirty=true;render();}
  function updateSave(){const button=root.querySelector('#project-save');if(button){button.disabled=!dirty||saving;button.textContent=saving?'Đang lưu…':dirty?'Lưu thay đổi':'Đã lưu';}const note=root.querySelector('.project-save-note');if(note)note.textContent=dirty?'Bản nháp có thay đổi. Bấm Lưu thay đổi để ghi xuống máy.':'Mô hình lưu trên máy · trạng thái thiết kế và runtime được theo dõi riêng.';}
  async function save(){
    if(saving)return;saving=true;root.inert=true;updateSave();
    try{project=await api(`/${project.id}`,'PUT',{project:modelForSave(project)});savedRepositoryPath=project.repositoryPath;dirty=false;projects=projects.map(p=>p.id===project.id?project:p);toast('Đã lưu mô hình trên máy.');if(alive())render();}
    catch(error){toast(error.message);throw error;}
    finally{saving=false;root.inert=refreshing;updateSave();}
  }
  async function create(value){const created=await api('','POST',{project:modelForSave(value)});if(alive())location.hash=`projects?id=${created.id}`;}
  function newProject(){modal('Tạo hoặc liên kết project',projectFields(),create,'Tạo project');}
  function seed(){modal('Liên kết laplaptech_pipeline',`<p>Kiến trúc khởi đầu có file bằng chứng. Repo được liên kết ở chế độ đọc.</p><code class="repo-path">${e(laplaptechSeed.repositoryPath)}</code>${field('name','Tên project',laplaptechSeed.name)}`,values=>create({...laplaptechSeed,name:values.name}),'Tạo từ kiến trúc repo');}
  function importModel(){
    const form=modal('Nhập mô hình JSON','<label class="project-field">Chọn file JSON<input type="file" accept=".json,application/json" id="model-file"></label>'+area('model','Nội dung JSON')+'<p class="muted">Tạo project có ID riêng; giữ hierarchy, contract và liên kết project trong file.</p>',async values=>{let value;try{value=JSON.parse(values.model);}catch{throw new Error('JSON không hợp lệ.');}await create(value.project||value);},'Nhập project');
    form.querySelector('#model-file').onchange=async event=>{try{const file=event.target.files[0];if(!file)return;if(file.size>1024*1024)throw new Error('File vượt quá 1 MiB.');form.querySelector('[name=model]').value=await file.text();}catch(error){form.querySelector('.form-error').textContent=error.message;}};
  }
  function nodeForm(node,parentId=''){
    const editing=!!node;node||={id:id(),label:'',tech:'',stage:'ingestion',parentId,x:48,y:78,status:'planned',evidence:[]};
    const blocked=new Set([node.id]);let previous;do{previous=blocked.size;project.nodes.forEach(n=>{if(blocked.has(n.parentId))blocked.add(n.id);});}while(previous!==blocked.size);
    const parents={'':'Gốc / không có nhóm cha',...Object.fromEntries(project.nodes.filter(n=>!blocked.has(n.id)).map(n=>[n.id,n.label]))};
    modal(editing?'Chi tiết thành phần':'Thêm thành phần',field('label','Tên thành phần',node.label)+field('tech','Công nghệ (Python, dbt, BigQuery…)',node.tech)+`<label class="project-field">Nhóm / node cha<select name="parentId">${options(parents,node.parentId||'')}</select></label><label class="project-field">Stage<select name="stage">${options({...stages,...(!stages[node.stage]?{[node.stage]:node.stage}:{})},node.stage)}</select></label><label class="project-field">Triển khai (tự xác nhận)<select name="status">${options(nodeStatuses,node.status)}</select></label>`+area('description','Vai trò / input → output',node.description)+field('grain','Grain (một row là gì)',node.grain)+field('key','Business key / dedup key',node.key)+field('time','Event time / ingestion time / timezone',node.time)+area('loading','Incremental / watermark / lookback / replay',node.loading)+area('quality','Quality gate / publication boundary',node.quality)+area('evidence','File bằng chứng (tương đối, mỗi dòng một file)',(node.evidence||[]).join('\n'))+`<div class="project-two">${field('x','Vị trí X',node.x,'number')}${field('y','Vị trí Y',node.y,'number')}</div>`,values=>{
      if(!values.label.trim())throw new Error('Nhập tên thành phần.');
      const value={...node,...values,x:Number(values.x),y:Number(values.y),evidence:values.evidence.split('\n').map(s=>s.trim()).filter(Boolean)};
      if(editing)project.nodes=project.nodes.map(n=>n.id===node.id?value:n);else{if(project.nodes.length>=200)throw new Error('Giới hạn 200 node trong một project.');project.nodes.push(value);}
      diagramState.selected=value.id;changed();
    },'Áp dụng vào bản nháp');
  }
  function deleteNode(node){
    const removed=new Set([node.id]);let previous;do{previous=removed.size;project.nodes.forEach(n=>{if(removed.has(n.parentId))removed.add(n.id);});}while(previous!==removed.size);
    const links=project.edges.filter(link=>removed.has(link.from)||removed.has(link.to));
    if(!confirm(`Bỏ “${node.label}”, ${removed.size-1} node con và ${links.length} kết nối khỏi bản nháp?`))return;
    project.nodes=project.nodes.filter(n=>!removed.has(n.id));project.edges=project.edges.filter(link=>!removed.has(link.from)&&!removed.has(link.to));diagramState.selected='';changed();
  }
  function edgeForm(edge){
    if(project.nodes.length<2){toast('Cần ít nhất hai node để nối.');return;}
    const editing=!!edge,first=project.nodes.find(n=>n.id===diagramState.selected)||project.nodes[0];edge||={id:id(),from:first.id,to:project.nodes.find(n=>n.id!==first.id).id,kind:'data',label:''};
    const choices=Object.fromEntries(project.nodes.map(n=>[n.id,n.label]));
    modal(editing?'Sửa kết nối':'Kết nối thành phần',`<label class="project-field">Từ<select name="from">${options(choices,edge.from)}</select></label><label class="project-field">Đến<select name="to">${options(choices,edge.to)}</select></label><label class="project-field">Loại luồng<select name="kind">${options(kinds,edge.kind)}</select></label>`+field('label','Payload / ý nghĩa kết nối',edge.label),values=>{
      if(values.from===values.to)throw new Error('Chọn hai thành phần khác nhau.');if(!editing&&project.edges.length>=500)throw new Error('Giới hạn 500 kết nối.');
      const value={...edge,...values};if(editing)project.edges=project.edges.map(link=>link.id===edge.id?value:link);else project.edges.push(value);changed();
    },'Áp dụng kết nối');
  }
  function exportModel(mermaid=false){const value=mermaid?toMermaid(project):JSON.stringify({version:1,project:modelForSave(project)},null,2);modal(mermaid?'Xuất Mermaid':'Xuất mô hình JSON',`<label class="project-field">Nội dung<textarea rows="14" readonly>${e(value)}</textarea></label><p class="muted">JSON giữ node con, contract, checklist và liên kết. Snapshot repo không được xuất.</p>`,()=>download(mermaid?'pipeline.mmd':`${project.name.replace(/[^a-z0-9_-]/gi,'_')}.json`,value,mermaid?'text/plain':'application/json'),'Tải file');}
  function render(){
    if(!alive()||!project)return;disposeRuntime?.();disposeRuntime=null;diagram=null;
    const metrics=projectMetrics(project);
    root.innerHTML=`<a class="project-back" href="#projects">← Workspace / tất cả project</a><header class="project-header"><div class="project-header-main"><span class="project-avatar">${componentIcon('model')}</span><div><div class="eyebrow">PROJECT WORKSPACE</div><h1>${e(project.name)}</h1><p>${e(project.question||project.description||'Xác định câu hỏi → mô hình hóa input/output → theo dõi hệ thống.')}</p></div></div><div class="project-header-actions"><button id="project-settings">Thông tin</button><button class="primary-button" id="project-save">Lưu thay đổi</button></div></header><div class="project-meta-row"><span class="project-badge">${e(statuses[project.status])}</span><span>${metrics.nodes} thành phần · ${metrics.technologies} tech · ${metrics.edges} kết nối</span><span>${metrics.completedTasks}/${metrics.tasks} việc hoàn tất</span><span>Model ${e(date(project.updatedAt))} · rev ${project.revision}</span></div><nav class="project-nav" aria-label="Màn hình project">${Object.entries({overview:'Tổng quan',architecture:'Kiến trúc & flow',stack:'Tech explorer',workflows:'Liên kết project',mcp:'MCP & kết nối',tracking:'Sync & theo dõi',runtime:'Runtime · chỉ đọc'}).map(([key,label])=>`<button data-tab="${key}" aria-pressed="${tab===key}">${label}</button>`).join('')}<span class="toolbar-spacer"></span><button id="project-export">JSON ↗</button><button id="project-mermaid">Mermaid ↗</button></nav><div id="project-content"></div><p class="project-save-note" role="status"></p>`;
    root.querySelector('#project-save').onclick=()=>save().catch(()=>{});
    root.querySelector('#project-settings').onclick=()=>modal('Thông tin project',projectFields(project),values=>{Object.assign(project,values);proposal=null;changed();},'Áp dụng thông tin');
    root.querySelectorAll('[data-tab]').forEach(button=>button.onclick=()=>{tab=button.dataset.tab;render();});
    root.querySelector('#project-export').onclick=()=>exportModel();root.querySelector('#project-mermaid').onclick=()=>exportModel(true);
    if(tab==='overview')overview();else if(tab==='architecture')architecture();else if(tab==='stack')stack();else if(tab==='workflows')workflows();else if(tab==='mcp')mountConnections(root.querySelector('#project-content'),project.id);else if(tab==='runtime')disposeRuntime=mountRuntime(root.querySelector('#project-content'),project);else tracking();updateSave();
  }
  function overview(){
    const m=projectMetrics(project),content=root.querySelector('#project-content'),incoming=projects.flatMap(p=>(p.links||[]).filter(l=>p.id!==project.id&&l.targetProjectId===project.id));
    content.innerHTML=`<div class="overview-stats"><div class="overview-stat"><span>THÀNH PHẦN / TECH</span><strong>${m.nodes} / ${m.technologies}</strong><small>${m.edges} kết nối kiến trúc</small></div><div class="overview-stat"><span>CÔNG VIỆC HOÀN TẤT</span><strong>${m.completedTasks} / ${m.tasks}</strong><small>Checklist do bạn cập nhật</small></div><div class="overview-stat"><span>LIÊN KẾT PROJECT</span><strong>${incoming.length} / ${project.links.length}</strong><small>Đi vào / đi ra</small></div><div class="overview-stat"><span>MODEL ĐÃ LƯU</span><strong>rev ${project.revision}</strong><small>${e(date(project.updatedAt))}</small></div></div><div class="tracking-grid"><section class="project-card"><h2>Mục tiêu & phạm vi</h2><p>${e(project.question||'Chưa ghi câu hỏi doanh nghiệp.')}</p><p>${e(project.description||'Chưa ghi mô tả phạm vi.')}</p><h3>Repo đã liên kết</h3><code class="repo-path">${e(project.repositoryPath||'Chưa liên kết repo local')}</code><p>Snapshot file: ${e(date(project.snapshot?.checkedAt))}</p><p class="muted">Trạng thái thiết kế và snapshot file chưa xác nhận service đang chạy. Xem Runtime để đọc bằng chứng vận hành.</p></section><section class="project-card"><h2>Điều hướng quản lý</h2><div class="crm-actions">${Object.entries({architecture:'Kiến trúc & hồ sơ node',stack:'Thành phần / công nghệ',tracking:'Sync repo & công việc',workflows:'Workflow giữa project',mcp:'MCP · quyền đọc project',runtime:'Run / freshness / quality · chỉ đọc'}).map(([key,label])=>`<button data-overview-view="${key}">${label} ↗</button>`).join('')}</div><h3>Việc đang mở</h3><ul>${project.tasks.filter(t=>!t.done).slice(0,8).map(t=>`<li>${e(t.title)}</li>`).join('')||'<li>Không có việc đang mở.</li>'}</ul></section></div>`;
    content.querySelectorAll('[data-overview-view]').forEach(button=>button.onclick=()=>{tab=button.dataset.overviewView;render();});
  }
  function architecture(){
    const content=root.querySelector('#project-content');content.innerHTML=`<div class="sync-toolbar"><p>Đi từ nhóm công nghệ đến từng thành phần. Chọn node để xem contract, input/output và file bằng chứng.</p><button id="node-new">Thêm node</button><button id="edge-new">Nối node</button></div><div id="project-diagram"></div>`;
    content.querySelector('#node-new').onclick=()=>nodeForm();content.querySelector('#edge-new').onclick=()=>edgeForm();
    diagram=mountProjectDiagram(content.querySelector('#project-diagram'),project,{state:diagramState,knowledge,renderContent:(panel,node,view)=>mountNodeRecord(panel,node,{data,project:view,readState,onEdit:node=>nodeForm(project.nodes.find(n=>n.id===node.id))}),onEdit:nodeForm,onCreateChild:node=>nodeForm(null,node.id),onDelete:deleteNode,onEditEdge:edgeForm,onDeleteEdge:edgeId=>{project.edges=project.edges.filter(link=>link.id!==edgeId);changed();},onMove:positions=>{const coords=new Map(positions.map(p=>[p.id,p]));project.nodes.forEach(n=>{const p=coords.get(n.id);if(p){n.x=p.x;n.y=p.y;}});dirty=true;updateSave();}});
  }
  function focusNode(nodeId){tab='architecture';render();diagram?.focus(nodeId);}
  function stack(){
    const content=root.querySelector('#project-content'),groups=groupTechnologies(project.nodes);if(!groups.length){content.innerHTML='<div class="empty-state">Thêm thành phần có tech để khám phá hệ thống.</div>';return;}
    const group=groups.find(g=>g.id===techId)||groups[0];techId=group.id;
    const topics=technologyTopics(group.label,data.topics),topicIds=new Set(topics.map(t=>t.id)),docs=data.documents.filter(d=>topicIds.has(d.topicId));
    const componentTree=node=>`<li><button data-focus-node="${e(node.id)}"><strong>${e(node.label)}</strong><small>${e(stages[node.stage]||node.stage)} · ${e(nodeStatuses[node.status])}</small></button>${project.nodes.some(n=>n.parentId===node.id)?`<ul>${project.nodes.filter(n=>n.parentId===node.id).map(componentTree).join('')}</ul>`:''}</li>`;
    const memberIds=new Set(group.nodes.map(n=>n.id)),roots=group.nodes.filter(n=>!memberIds.has(n.parentId));
    content.innerHTML=`<div class="technology-explorer"><nav class="technology-list" aria-label="Công nghệ trong project">${groups.map(g=>`<button class="technology-item" data-tech="${e(g.id)}" aria-pressed="${group.id===g.id}"><span><strong>${e(g.label)}</strong><small>${g.nodes.length} thành phần trong model</small></span><span aria-hidden="true">↗</span></button>`).join('')}</nav><section class="technology-detail"><div class="eyebrow">TECHNOLOGY / PROJECT CONTEXT</div><h2>${e(group.label)}</h2><p>Từ công nghệ đến thành phần thực tế, rồi đến tài liệu hệ thống. Chọn một thành phần để mở đúng nhánh trên canvas.</p>${knowledge(group.label)}<h3>Thành phần & node con</h3><ul class="technology-tree">${roots.map(componentTree).join('')}</ul><h3>Hệ thống & khái niệm cần học</h3><div class="technology-concepts">${docs.map(doc=>`<details class="technology-concept"><summary>${e(doc.title)}</summary><ul>${doc.headings.filter(h=>h.level===2).map(h=>`<li>${e(h.text)}</li>`).join('')}</ul><a href="#doc=${encodeURIComponent(doc.id)}">Mở tài liệu & nguồn chính thức ↗</a></details>`).join('')||'<p>Chưa có tài liệu tương ứng trong thư viện. Bạn vẫn có thể ghi contract trên node.</p>'}</div></section></div>`;
    content.querySelectorAll('[data-tech]').forEach(button=>button.onclick=()=>{techId=button.dataset.tech;stack();});content.querySelectorAll('[data-focus-node]').forEach(button=>button.onclick=()=>focusNode(button.dataset.focusNode));
  }
  function linkForm(link){
    const targets=projects.filter(p=>p.id!==project.id);if(!targets.length){toast('Tạo hoặc liên kết thêm một project để nối workflow.');return;}
    const editing=!!link;link||={id:id(),targetProjectId:targets[0].id,kind:'workflow',label:''};
    const choices=Object.fromEntries(targets.map(p=>[p.id,p.name]));if(!choices[link.targetProjectId])choices[link.targetProjectId]='Project chưa được liên kết';
    modal(editing?'Sửa liên kết project':'Nối workflow giữa project',`<p>Hướng liên kết: ${e(project.name)} → project đích.</p><label class="project-field">Project đích<select name="targetProjectId">${options(choices,link.targetProjectId)}</select></label><label class="project-field">Quan hệ<select name="kind">${options({workflow:'Workflow / phụ thuộc',data:'Chia sẻ dữ liệu',reference:'Tham chiếu kiến trúc'},link.kind)}</select></label>`+field('label','Ý nghĩa / dữ liệu bàn giao',link.label),values=>{if(editing)project.links=project.links.map(l=>l.id===link.id?{...link,...values}:l);else{if(project.links.length>=100)throw new Error('Giới hạn 100 liên kết project.');project.links.push({...link,...values});}changed();},'Áp dụng vào bản nháp');
  }
  function workflows(){
    const content=root.querySelector('#project-content'),incoming=projects.flatMap(p=>(p.id===project.id?[]:p.links||[]).filter(l=>l.targetProjectId===project.id).map(link=>({owner:p,link})));
    content.innerHTML=`<div class="sync-toolbar"><p>Liên kết thể hiện phụ thuộc và dữ liệu bàn giao giữa các project. Đây là bản đồ thiết kế; không tự chạy workflow.</p><button class="primary-button" id="workflow-new">Nối project +</button><a href="#projects">Mở bản đồ tổng quan ↗</a></div><h2>Đi ra từ project này</h2><div class="workflow-link-list">${project.links.map(link=>{const target=projects.find(p=>p.id===link.targetProjectId);return `<div class="workflow-link"><span class="workflow-direction">→</span><div><strong>${target?`<a href="#projects?id=${e(target.id)}">${e(target.name)} ↗</a>`:'Project đích chưa được liên kết'}</strong><small>${e({workflow:'Workflow',data:'Dữ liệu',reference:'Tham chiếu'}[link.kind])} · ${e(link.label||'Chưa ghi nội dung bàn giao')}</small>${!target?`<code>${e(link.targetProjectId)}</code>`:''}</div><button data-edit-workflow="${e(link.id)}">Sửa</button><button data-delete-workflow="${e(link.id)}" aria-label="Bỏ liên kết ${e(target?.name||link.targetProjectId)}">×</button></div>`;}).join('')||'<p class="empty-state">Chưa có liên kết đi ra.</p>'}</div><h2>Project liên kết đến đây</h2><div class="workflow-link-list">${incoming.map(({owner,link})=>`<a class="workflow-link" href="#projects?id=${e(owner.id)}"><span class="workflow-direction">←</span><div><strong>${e(owner.name)}</strong><small>${e(link.label||link.kind)} · sửa liên kết tại project nguồn</small></div><span>↗</span></a>`).join('')||'<p class="muted">Chưa có project nguồn liên kết tới đây.</p>'}</div>`;
    content.querySelector('#workflow-new').onclick=()=>linkForm();content.querySelectorAll('[data-edit-workflow]').forEach(button=>button.onclick=()=>linkForm(project.links.find(l=>l.id===button.dataset.editWorkflow)));content.querySelectorAll('[data-delete-workflow]').forEach(button=>button.onclick=()=>{project.links=project.links.filter(l=>l.id!==button.dataset.deleteWorkflow);changed();});
  }
  async function discover(){
    if(project.repositoryPath!==savedRepositoryPath){toast('Lưu đường dẫn repo mới trước khi đọc đề xuất.');return;}
    const button=root.querySelector('#repo-discover'),repositoryPath=project.repositoryPath;if(button)button.disabled=true;
    try{const result=await api(`/${project.id}/discovery`);if(alive()&&repositoryPath===project.repositoryPath){proposal=result;if(tab==='tracking')tracking();}}
    catch(error){toast(error.message);}finally{if(button?.isConnected)button.disabled=false;}
  }
  function syncPreview(){
    if(!proposal)return '';const existing=new Set(project.nodes.map(n=>n.id)),byId=new Map(proposal.nodes.map(n=>[n.id,n]));
    const depth=node=>{let n=node,d=0;while(n.parentId&&byId.has(n.parentId)&&d<20){d++;n=byId.get(n.parentId);}return d;};
    return `<section class="sync-preview"><div class="sync-origin"><strong>${proposal.source==='dbt-manifest'?'dbt manifest':'File repo'} · ${proposal.state==='ready'?'Đề xuất đã sẵn sàng':'Chưa có đề xuất'}</strong><p>Đọc lúc ${e(date(proposal.checkedAt))}${proposal.manifestGeneratedAt?` · Manifest generate ${e(date(proposal.manifestGeneratedAt))}`:''}${proposal.sourceModifiedAt?` · File sửa ${e(date(proposal.sourceModifiedAt))}`:''}</p><p>Metadata mô tả dependency đã generate; chưa xác nhận run hiện tại hoặc dữ liệu mới.</p></div>${proposal.warnings?.length?`<ul class="sync-conflict">${proposal.warnings.map(w=>`<li>${e(w)}</li>`).join('')}</ul>`:''}${proposal.truncated?'<p class="sync-conflict">Đề xuất đã chạm giới hạn; chỉ hiển thị phần nằm trong phạm vi đọc.</p>':''}<div class="sync-summary"><div><strong>${proposal.nodes.length}</strong><small>node đề xuất</small></div><div><strong>${proposal.edges.length}</strong><small>kết nối dependency</small></div><div><strong>${proposal.nodes.filter(n=>existing.has(n.id)).length}</strong><small>node đã có, sẽ giữ nguyên</small></div></div>${proposal.nodes.length?`<div class="project-actions"><button id="sync-select-all">Chọn node mới</button><button id="sync-select-none">Bỏ chọn</button></div><div class="sync-candidates">${proposal.nodes.map(node=>`<label class="sync-candidate" style="--depth:${depth(node)}"><input type="checkbox" data-sync-node="${e(node.id)}" ${existing.has(node.id)?'disabled':'checked'}><span><strong>${e(node.label)}</strong><small>${e(node.tech)} · ${e(stages[node.stage]||node.stage)}${existing.has(node.id)?' · Đã có trong model':''}</small>${node.evidence.map(file=>`<code>${e(file)}</code>`).join('')}</span></label>`).join('')}</div><div class="sync-toolbar"><p>Chỉ thêm node mới và nhóm cha cần thiết. Giữ nguyên ghi chú, contract, vị trí và node đang có; không tự xóa hay cập nhật chúng.</p><button class="primary-button" id="sync-apply">Thêm lựa chọn vào bản nháp</button></div>`:'<p>Kiểm tra đường dẫn repo và generate manifest từ quy trình của project khi bạn cần cập nhật metadata.</p>'}</section>`;
  }
  function tracking(){
    const snapshot=project.snapshot,content=root.querySelector('#project-content');
    content.innerHTML=`<section class="project-card"><div class="sync-toolbar"><div><div class="eyebrow">SOURCE → PREVIEW → DRAFT → SAVE</div><h2>Đồng bộ kiến trúc từ repo</h2></div><span class="toolbar-spacer"></span><button id="repo-discover" ${!project.repositoryPath||project.repositoryPath!==savedRepositoryPath?'disabled':''}>Đọc repo & đề xuất</button></div><code class="repo-path">${e(project.repositoryPath||'Thêm đường dẫn repo trong Thông tin project')}</code>${project.repositoryPath!==savedRepositoryPath?'<p class="sync-conflict">Lưu đường dẫn repo mới trước khi đọc đề xuất.</p>':''}<p class="muted">Đọc metadata dbt nếu có, hoặc tên file cấu hình. Không thực thi code và không trigger pipeline.</p>${syncPreview()}</section><div class="tracking-grid"><section class="project-card"><h2>Việc cần theo dõi</h2><p class="muted">Checklist do bạn cập nhật.</p><form id="task-form" class="task-form"><label class="sr-only" for="task-title">Việc cần làm</label><input id="task-title" maxlength="240" required placeholder="Xác nhận grain của mart…"><button type="submit">Thêm</button></form><div class="task-list">${project.tasks.map(task=>`<div class="task-row"><label><input type="checkbox" data-task="${e(task.id)}" ${task.done?'checked':''}><span>${e(task.title)}</span></label><button data-remove-task="${e(task.id)}" aria-label="Xóa việc ${e(task.title)}">×</button></div>`).join('')||'<p>Chưa có việc nào.</p>'}</div></section><section class="project-card"><div class="project-actions"><h2>Snapshot file repo</h2><button id="repo-refresh" ${!project.repositoryPath||dirty?'disabled':''}>Làm mới snapshot</button></div>${dirty?'<p class="muted">Lưu bản nháp trước khi cập nhật snapshot.</p>':''}${project.repositoryUrl?`<a href="${e(project.repositoryUrl)}" target="_blank" rel="noopener noreferrer">Mở repo ↗</a>`:''}<p>Đọc file: <strong>${e(date(snapshot?.checkedAt))}</strong></p><p class="muted">Snapshot theo tên, kích thước, thời điểm sửa; độc lập với đề xuất graph và runtime.</p>${snapshot?`<p>${snapshot.files.length} file trong phạm vi${snapshot.limitReached?' · chạm giới hạn quét':''}.</p><div class="snapshot-changes">${snapshot.changes?`<h3>Từ ${e(date(snapshot.changes.since))}</h3><p>${snapshot.changes.added.length} mới · ${snapshot.changes.modified.length} đổi metadata · ${snapshot.changes.removed.length} không còn thấy.</p>${snapshot.changes.partial?'<p>Phạm vi quét chưa đầy đủ; không thể kết luận file đã xóa.</p>':''}${[['Thêm',snapshot.changes.added],['Đổi metadata',snapshot.changes.modified],['Không còn thấy',snapshot.changes.removed]].map(([label,files])=>`<details><summary>${label} · ${files.length}</summary>${files.map(file=>`<code>${e(file)}</code>`).join('')}</details>`).join('')}`:'<p>Snapshot đầu làm mốc so sánh metadata.</p>'}</div><div class="tech-signals">${snapshot.signals.map(signal=>`<details><summary>${e(signal.tech)} · ${signal.files.length} file</summary>${signal.files.map(file=>`<code>${e(file)}</code>`).join('')}</details>`).join('')}</div><details><summary>File & thời điểm sửa</summary><div class="snapshot-files">${snapshot.files.map(file=>`<div><code>${e(file.path)}</code><small>${e(date(file.modifiedAt))} · ${file.size} bytes</small></div>`).join('')}</div></details>`:'<p>Chưa có snapshot.</p>'}</section></div><div class="project-danger"><p>Xóa model trong Atlas; repo gốc được giữ nguyên.</p><button id="project-delete">Xóa project khỏi Atlas</button></div>`;
    content.querySelector('#repo-discover').onclick=discover;
    content.querySelector('#sync-select-all')?.addEventListener('click',()=>content.querySelectorAll('[data-sync-node]:not(:disabled)').forEach(input=>input.checked=true));content.querySelector('#sync-select-none')?.addEventListener('click',()=>content.querySelectorAll('[data-sync-node]').forEach(input=>input.checked=false));
    content.querySelector('#sync-apply')?.addEventListener('click',()=>{try{
      const selected=[...content.querySelectorAll('[data-sync-node]:checked')].map(input=>input.dataset.syncNode);if(!selected.length){toast('Chọn ít nhất một node mới.');return;}
      const positioned=structuredClone(proposal);for(const parentId of new Set(positioned.nodes.map(n=>n.parentId||''))){const nodes=layoutNodes(positioned.nodes.filter(n=>(n.parentId||'')===parentId),{mode:'grid'}),coords=new Map(nodes.map(n=>[n.id,n]));positioned.nodes=positioned.nodes.map(n=>coords.get(n.id)||n);}
      const result=mergeDiscovery(project,positioned,selected);project=result.project;diagramState.projection='system';diagramState.parentId=positioned.nodes.find(n=>!n.parentId)?.id||'';diagramState.layout='flow';changed();toast(`Đã thêm ${result.addedNodes} node, ${result.addedEdges} kết nối vào bản nháp. Bấm Lưu để giữ.`);
    }catch(error){toast(error.message);}});
    content.querySelector('#task-form').onsubmit=event=>{event.preventDefault();const input=content.querySelector('#task-title');if(!input.value.trim())return;if(project.tasks.length>=200){toast('Giới hạn 200 việc.');return;}project.tasks.push({id:id(),title:input.value.trim(),done:false});changed();root.querySelector('#task-title').focus();};
    content.querySelectorAll('[data-task]').forEach(input=>input.onchange=()=>{const taskId=input.dataset.task;project.tasks.find(task=>task.id===taskId).done=input.checked;changed();root.querySelector(`[data-task="${CSS.escape(taskId)}"]`)?.focus();});content.querySelectorAll('[data-remove-task]').forEach(button=>button.onclick=()=>{project.tasks=project.tasks.filter(task=>task.id!==button.dataset.removeTask);changed();root.querySelector('#task-title').focus();});
    content.querySelector('#repo-refresh').onclick=async()=>{refreshing=true;root.inert=true;try{project=await api(`/${project.id}/refresh`,'POST',{revision:project.revision});projects=projects.map(p=>p.id===project.id?project:p);toast('Snapshot đã cập nhật; model giữ nguyên.');render();}catch(error){toast(error.message);}finally{refreshing=false;root.inert=false;}};
    content.querySelector('#project-delete').onclick=async()=>{if(!confirm(`Xóa mô hình “${project.name}” khỏi Atlas? Repo được giữ nguyên.`))return;try{await api(`/${project.id}`,'DELETE',{revision:project.revision});dirty=false;if(alive())location.hash='projects';}catch(error){toast(error.message);}};
  }
  try{
    root.innerHTML='<div class="loading" role="status">Đang tải workspace…</div>';({projects}=await api(''));if(!alive())return controller;
    if(projectId){project=projects.find(p=>p.id===projectId);if(!project)throw new Error('Không tìm thấy project.');savedRepositoryPath=project.repositoryPath;project.links||=[];render();}
    else mountPortfolio(root,projects,{onCreate:newProject,onSeed:seed,onImport:importModel});
  }catch(error){if(alive())root.innerHTML=`<div class="empty-state"><h1>Workspace chưa sẵn sàng.</h1><p>${e(error.message)}</p><a href="#projects">Mở danh sách project</a></div>`;}
  return controller;
}
