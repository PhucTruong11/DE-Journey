import { escapeHtml as e, toast } from './state.js';
import { architectureTemplates,templateProject } from './architecture-templates.js';
import { mountProjectDiagram } from './project-diagram.js';
import { mountNodeRecord } from './node-record.js';
import { mountRuntime } from './runtime.js';

async function get(url){const response=await fetch(url,{headers:{'X-Atlas-Client':'1'}});const body=await response.json();if(!response.ok)throw new Error(body.error||'Không đọc được workspace.');return body;}
const link=(project,view='overview')=>`#projects?id=${encodeURIComponent(project.id)}&view=${view}`;
const heading=(title,description)=>`<header class="page-heading"><div><div class="eyebrow">WORKSPACE / DESIGN & OPERATIONS</div><h1>${title}</h1><p>${description}</p></div><a href="#projects" class="primary-button">Workspace project ↗</a></header>`;

export async function mountWorkspaceTools(container,data,mode,params,readState){
  const root=document.createElement('section');root.className='project-workspace workspace-tools';container.replaceChildren(root);
  let disposed=false,disposeRuntime,formChanged=false,templateId=architectureTemplates.some(t=>t.id===params.get('template'))?params.get('template'):'local-elt';
  const beforeUnload=event=>{if(formChanged){event.preventDefault();event.returnValue='';}};
  window.addEventListener('beforeunload',beforeUnload);
  const controller={canLeave:()=>!formChanged||confirm('Thông tin project chưa được tạo. Rời Studio và bỏ bản nháp?'),destroy:()=>{disposed=true;disposeRuntime?.();window.removeEventListener('beforeunload',beforeUnload);}};
  if(mode==='studio'){
    const draft={name:'',question:'',repositoryPath:''};
    function render(){
      const selected=architectureTemplates.find(t=>t.id===templateId),model=templateProject(templateId);
      root.innerHTML=heading('Architecture Studio','Chọn kiến trúc theo case, xem trước flow rồi tạo canvas riêng để tùy chỉnh.')+`<div class="studio-layout"><aside class="template-list" aria-label="Mẫu kiến trúc">${architectureTemplates.map(t=>`<button class="template-choice ${t.id===templateId?'selected':''}" data-template="${t.id}" aria-pressed="${t.id===templateId}"><span class="eyebrow">${t.mode} · ${t.level}</span><strong>${e(t.name)}</strong><small>${e(t.summary)}</small></button>`).join('')}</aside><div class="studio-preview"><section class="project-card"><div class="eyebrow">ARCHITECTURE RECIPE / ${selected.mode}</div><h2>${e(selected.name)}</h2><dl class="studio-facts"><dt>Phù hợp</dt><dd>${e(selected.fit)}</dd><dt>Đánh đổi</dt><dd>${e(selected.tradeoff)}</dd><dt>Thiết kế</dt><dd>${model.nodes.length} node · ${model.edges.length} kết nối · tất cả đang dự kiến</dd></dl><form id="studio-create"><div class="studio-fields"><label class="project-field">Tên project<input name="name" required maxlength="160" placeholder="Ví dụ: sales_analytics"></label><label class="project-field">Câu hỏi doanh nghiệp<input name="question" maxlength="4000" placeholder="Quyết định nào cần dữ liệu?"></label><label class="project-field">Repo local (tùy chọn)<input name="repositoryPath" placeholder="D:\\Dev\\Project\\my_pipeline"></label></div><div class="project-actions"><span class="muted">Tạo bản riêng → kéo node, thêm nhánh, nối flow và lưu.</span><button class="primary-button" type="submit">Tạo project từ ${selected.id==='blank'?'canvas trống':'mẫu này'} ↗</button></div><p class="form-error" role="alert"></p></form></section><div id="studio-diagram"></div></div></div>`;
      root.querySelectorAll('[data-template]').forEach(button=>button.onclick=()=>{for(const [key,value] of new FormData(root.querySelector('form')))draft[key]=value;templateId=button.dataset.template;render();});
      for(const key of Object.keys(draft))root.querySelector(`[name="${key}"]`).value=draft[key];
      root.querySelector('form').oninput=()=>{formChanged=true;};
      const canvas=root.querySelector('#studio-diagram');
      if(model.nodes.length)mountProjectDiagram(canvas,model,{state:{projection:'system',filter:'all',zoom:.7},renderContent:(panel,node,view)=>mountNodeRecord(panel,node,{data,project:view,readState})});
      else canvas.innerHTML='<div class="empty-state"><h3>Kiến trúc bắt đầu từ câu hỏi.</h3><p>Tạo project rồi thêm node nguồn, ingestion, raw, clean, model và serving theo case.</p></div>';
      root.querySelector('form').onsubmit=async event=>{
        event.preventDefault();const form=event.currentTarget,button=form.querySelector('[type=submit]'),values=Object.fromEntries(new FormData(form));button.disabled=true;root.inert=true;
        try{const response=await fetch('/api/projects',{method:'POST',headers:{'X-Atlas-Client':'1','Content-Type':'application/json'},body:JSON.stringify({project:{...templateProject(templateId,values.name),question:values.question,repositoryPath:values.repositoryPath}})});const created=await response.json();if(!response.ok)throw new Error(created.error||'Không tạo được project.');formChanged=false;if(!disposed){toast('Đã tạo model thiết kế riêng.');location.hash=link(created,'architecture');}}
        catch(error){if(!disposed)form.querySelector('.form-error').textContent=error.message;}finally{button.disabled=false;root.inert=false;}
      };
    }
    render();return controller;
  }
  root.innerHTML=heading('Vận hành','Chọn một project để đọc run, task lỗi, freshness và quality.')+'<div id="hub-content" role="status">Đang đọc registry…</div>';
  const body=root.querySelector('#hub-content');
  try{
    const {projects}=await get('/api/projects');if(disposed)return controller;body.removeAttribute('role');
    if(!projects.length){body.innerHTML='<div class="empty-state">Chưa có project. <a href="#studio">Chọn kiến trúc để bắt đầu ↗</a></div>';return controller;}
    if(mode==='operations'){
      body.innerHTML=`<section class="project-card"><label class="project-field">Project cần quan sát<select id="ops-project"><option value="">Chọn project…</option>${projects.map(p=>`<option value="${e(p.id)}">${e(p.name)}</option>`).join('')}</select></label><p class="muted">Chỉ project đang chọn được đọc trạng thái. Model thiết kế không chứng minh hạ tầng đang online.</p></section><div id="ops-runtime"></div>`;
      const select=body.querySelector('select'),panel=body.querySelector('#ops-runtime');
      select.value=projects.some(p=>p.id===params.get('id'))?params.get('id'):'';
      function show(){disposeRuntime?.();disposeRuntime=null;panel.replaceChildren();const project=projects.find(p=>p.id===select.value);if(project){disposeRuntime=mountRuntime(panel,project);panel.insertAdjacentHTML('afterbegin',`<p><a href="${link(project,'runtime')}">Mở hồ sơ ${e(project.name)} ↗</a></p>`);}else panel.innerHTML='<div class="empty-state">Chọn project để kiểm tra kết nối runtime chỉ đọc.</div>';}
      select.onchange=show;show();
    }
  }catch(error){if(!disposed)body.textContent=error.message;}
  return controller;
}
