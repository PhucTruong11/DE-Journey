import {escapeHtml as e, normalize} from './state.js';
import {projectMetrics, portfolioGraph} from './workspace-model.js';
import {flowSvg, componentIcon} from './project-diagram.js';

const statuses={planning:'Đang thiết kế',active:'Đang phát triển',paused:'Tạm dừng',completed:'Hoàn thành'};
const views={cards:'Thẻ project',table:'Danh sách',workflow:'Workflow'};
const projectHref=id=>`#projects?id=${encodeURIComponent(id)}`;
const badge=project=>`<span class="project-badge" data-status="${e(project.status)}">${e(statuses[project.status]||project.status||'Chưa đặt trạng thái')}</span>`;
function date(value){
  const parsed=new Date(value);
  return value&&Number.isFinite(parsed.getTime())?new Intl.DateTimeFormat('vi-VN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'}).format(parsed):'Chưa có';
}
function miniFlow(project){
  const nodes=project.nodes||[],ordered=[...nodes.filter(node=>!node.parentId),...nodes.filter(node=>node.parentId)];
  const labels=[...new Set(ordered.map(node=>node.tech||node.label).filter(Boolean))].slice(0,3);
  return labels.length?labels.map((label,index)=>`${index?'<span aria-hidden="true">→</span>':''}<span class="mini-node" title="${e(label)}">${e(label)}</span>`).join(''):'<span>Chưa mô hình hóa thành phần</span>';
}

/** Local portfolio views. Saved architecture and repo snapshots are not runtime health. */
export function mountPortfolio(container,projects,{onCreate,onSeed,onImport}={}){
  const state={query:'',status:'all',view:'cards'},graph=portfolioGraph(projects);
  const metrics=projects.map(projectMetrics),sum=key=>metrics.reduce((total,item)=>total+item[key],0);
  const linked=projects.filter(project=>project.repositoryPath||project.repositoryUrl).length;
  const snapshotted=projects.filter(project=>project.snapshot?.checkedAt).length;
  const action=(id,label,callback,primary=false)=>callback?`<button id="${id}"${primary?' class="primary-button"':''}>${label}</button>`:'';
  container.innerHTML=`<section class="atlas-overview" aria-label="Tổng quan project">
    <header class="page-heading"><div><div class="eyebrow">PROJECT WORKSPACE</div><h1>Các project, một góc nhìn.</h1><p>Từ câu hỏi nghiệp vụ đến kiến trúc, công nghệ và những kết nối giữa các pipeline.</p></div><div class="project-header-actions"><a href="#studio">Chọn kiến trúc ↗</a>${action('portfolio-seed','Liên kết laplaptech',onSeed)}${action('portfolio-import','Nhập JSON',onImport)}${action('portfolio-create','Tạo project +',onCreate,true)}</div></header>
    <div class="overview-stats" aria-label="Thống kê mô hình đã lưu">
      <div class="overview-stat"><span>PROJECT ĐÃ LƯU</span><strong>${projects.length}</strong><p>${projects.filter(project=>project.status==='active').length} đang phát triển · trạng thái tự quản lý</p></div>
      <div class="overview-stat"><span>THÀNH PHẦN KIẾN TRÚC</span><strong>${sum('nodes')}</strong><p>${sum('edges')} kết nối trong project</p></div>
      <div class="overview-stat"><span>REPO ĐÃ LIÊN KẾT</span><strong>${linked}</strong><p>${snapshotted} project có snapshot file</p></div>
      <div class="overview-stat"><span>CHECKLIST HOÀN THÀNH</span><strong>${sum('completedTasks')}<small> / ${sum('tasks')}</small></strong><p>${sum('pendingTasks')} việc đang chờ cập nhật</p></div>
    </div>
    <div class="overview-toolbar"><label class="sr-only" for="portfolio-search">Tìm project hoặc công nghệ</label><input id="portfolio-search" type="search" placeholder="Tìm tên project, câu hỏi, công nghệ…" autocomplete="off"><label class="sr-only" for="portfolio-status">Trạng thái mô hình</label><select id="portfolio-status"><option value="all">Mọi trạng thái</option>${Object.entries(statuses).map(([value,label])=>`<option value="${value}">${label}</option>`).join('')}</select><div class="segmented" role="group" aria-label="Cách xem project">${Object.entries(views).map(([view,label])=>`<button data-portfolio-view="${view}" aria-pressed="${view===state.view}">${label}</button>`).join('')}</div></div>
    <div class="portfolio-result-count" role="status" aria-live="polite"></div><div class="portfolio-content"></div>
    <p class="portfolio-source-note">Trạng thái và checklist thuộc mô hình đã lưu. Snapshot chỉ phản ánh file trong repo tại thời điểm quét; mở từng project để xem bằng chứng vận hành trong Runtime.</p>
  </section>`;
  for(const [id,callback] of [['portfolio-create',onCreate],['portfolio-seed',onSeed],['portfolio-import',onImport]]){
    const button=container.querySelector(`#${id}`);if(button)button.onclick=()=>callback();
  }
  const content=container.querySelector('.portfolio-content'),resultCount=container.querySelector('.portfolio-result-count');
  function visibleProjects(){
    const words=normalize(state.query).trim().split(/\s+/).filter(Boolean);
    return projects.filter(project=>{
      const text=normalize([project.name,project.description,project.question,...(project.nodes||[]).flatMap(node=>[node.label,node.tech])].filter(Boolean).join(' '));
      return (state.status==='all'||project.status===state.status)&&words.every(word=>text.includes(word));
    });
  }
  function cards(visible){
    return `<div class="project-grid">${visible.map(project=>{
      const metric=projectMetrics(project);
      return `<a class="project-tile" href="${e(projectHref(project.id))}"><div class="project-tile-header"><span class="project-avatar">${componentIcon('model')}</span><div>${badge(project)}<h2>${e(project.name)}</h2><small>${metric.nodes} thành phần · ${metric.technologies} công nghệ · ${metric.completedTasks}/${metric.tasks} việc</small></div></div><p>${e(project.question||project.description||'Bắt đầu từ câu hỏi nghiệp vụ, xác định grain và các stage của pipeline.')}</p><div class="project-mini-flow" aria-label="Một số thành phần công nghệ">${miniFlow(project)}</div><div class="project-tile-footer"><span>Model đã lưu<br><time>${e(date(project.updatedAt))}</time></span><span>Snapshot repo<br><time>${project.snapshot?.checkedAt?e(date(project.snapshot.checkedAt)):'Chưa quét'}</time></span><span class="project-open" aria-hidden="true">Mở project ↗</span></div></a>`;
    }).join('')}</div>`;
  }
  function table(visible){
    return `<div class="portfolio-table" tabindex="0" role="region" aria-label="Danh sách project, cuộn ngang để xem các cột"><table><caption class="sr-only">Mô hình, checklist và snapshot của từng project</caption><thead><tr><th scope="col">Project / câu hỏi nghiệp vụ</th><th scope="col">Trạng thái đã lưu</th><th scope="col">Kiến trúc</th><th scope="col">Checklist</th><th scope="col">Snapshot repo</th><th scope="col">Model đã lưu</th></tr></thead><tbody>${visible.map(project=>{
      const metric=projectMetrics(project);
      return `<tr><td><a href="${e(projectHref(project.id))}"><strong>${e(project.name)}</strong></a><small>${e(project.question||project.description||'Chưa ghi câu hỏi nghiệp vụ')}</small></td><td>${badge(project)}</td><td>${metric.nodes} thành phần · ${metric.technologies} tech</td><td>${metric.completedTasks}/${metric.tasks} việc</td><td>${project.snapshot?.checkedAt?e(date(project.snapshot.checkedAt)):'Chưa quét'}</td><td>${e(date(project.updatedAt))}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }
  function workflow(visible){
    const shown=portfolioGraph(visible),geometry=flowSvg(shown.nodes,shown.edges,'portfolio'),visibleIds=new Set(visible.map(project=>project.id));
    const hiddenLinks=graph.edges.filter(edge=>visibleIds.has(edge.from)!==visibleIds.has(edge.to)).length;
    const warning=graph.dangling.length||graph.cycleAffected.length?`<details class="portfolio-warnings"><summary>Cần rà soát kết nối${graph.dangling.length?` · ${graph.dangling.length} đích không hợp lệ`:''}${graph.cycleAffected.length?` · ${graph.cycleAffected.length} project ảnh hưởng bởi vòng lặp`:''}</summary><ul>${graph.dangling.map(link=>`<li>${e(projects.find(project=>project.id===link.projectId)?.name||link.projectId)}: ${e(link.label||'Kết nối không có nhãn')} → ${e(link.targetProjectId)} (${link.reason==='self-link'?'trỏ về chính project':'không tìm thấy project đích'}).</li>`).join('')}${graph.cycleAffected.length?`<li>Workflow có vòng lặp hoặc phụ thuộc vào vòng lặp: ${graph.cycleAffected.map(id=>e(projects.find(project=>project.id===id)?.name||id)).join(', ')}. Cần kiểm tra thứ tự phụ thuộc.</li>`:''}</ul></details>`:'';
    return `${warning}<section class="project-workbench portfolio-workflow" aria-label="Workflow giữa các project"><div class="workbench-toolbar"><strong>Project workflow</strong><span class="muted">${shown.nodes.length} project · ${shown.edges.length} kết nối đã khai báo</span><span class="toolbar-spacer"></span><span class="portfolio-map-hint">Chọn một project để mở kiến trúc</span></div><div class="diagram-viewport portfolio-viewport" tabindex="0" role="region" aria-label="Sơ đồ workflow, cuộn để xem toàn bộ"><div class="map-size" style="width:${geometry.width}px;height:${geometry.height}px"><div class="map-canvas" style="width:${geometry.width}px;height:${geometry.height}px">${geometry.markup}${['KHỞI ĐẦU / ĐỘC LẬP','PHỤ THUỘC · CẤP 1','PHỤ THUỘC · CẤP 2+'].map((label,index)=>`<span class="diagram-stage-caption" style="left:${48+index*400}px">${label}</span>`).join('')}${shown.nodes.map(node=>{
      const incoming=graph.edges.filter(edge=>edge.to===node.id).length,outgoing=graph.edges.filter(edge=>edge.from===node.id).length;
      return `<button class="diagram-node portfolio-project-node" data-project-id="${e(node.projectId)}" style="left:${node.x}px;top:${node.y}px" title="Mở project ${e(node.label)}"><span class="diagram-icon">${componentIcon(node.stage)}</span><span class="diagram-node-meta">${e(statuses[node.status]||node.status)}</span><strong class="diagram-node-title">${e(node.label)}</strong><span class="portfolio-node-tech">${e(node.tech||'Chưa gắn tech stack')}</span><span class="diagram-node-footer"><span>${incoming} vào · ${outgoing} ra</span><span>${node.metrics.nodes} thành phần ↗</span></span></button>`;
    }).join('')}</div></div></div><div class="diagram-legend"><span><i></i>Luồng dữ liệu</span><span><i class="control"></i>Workflow phụ thuộc</span><span><i class="metadata"></i>Tham chiếu</span><span>Vị trí theo phụ thuộc workflow${hiddenLinks?` · ${hiddenLinks} kết nối tới project đang ẩn bởi bộ lọc`:''}. Không phản ánh lưu lượng hoặc runtime.</span></div></section>${shown.edges.length?'':'<p class="portfolio-map-note">Chưa có kết nối giữa các project đang hiển thị. Mở project → Liên kết workflow để khai báo hướng và ý nghĩa của kết nối.</p>'}`;
  }
  function draw(){
    const visible=visibleProjects();
    resultCount.textContent=`${visible.length} / ${projects.length} project${state.query||state.status!=='all'?' khớp bộ lọc':''}`;
    container.querySelectorAll('[data-portfolio-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.portfolioView===state.view)));
    content.innerHTML=visible.length?({cards,table,workflow}[state.view])(visible):`<div class="empty-state"><h2>${projects.length?'Không tìm thấy project':'Bắt đầu với pipeline đầu tiên.'}</h2><p>${projects.length?'Thử tìm bằng tên công nghệ hoặc đổi trạng thái.':'Tạo mô hình từ câu hỏi nghiệp vụ, liên kết repo hiện có hoặc nhập một mô hình JSON.'}</p>${projects.length?'<button data-clear-filter>Xóa bộ lọc</button>':''}</div>`;
    content.querySelector('[data-clear-filter]')?.addEventListener('click',()=>{state.query='';state.status='all';container.querySelector('#portfolio-search').value='';container.querySelector('#portfolio-status').value='all';draw();container.querySelector('#portfolio-search').focus();});
    content.querySelectorAll('[data-project-id]').forEach(button=>{button.onclick=()=>{location.hash=projectHref(button.dataset.projectId).slice(1);};});
  }
  container.querySelector('#portfolio-search').oninput=event=>{state.query=event.target.value;draw();};
  container.querySelector('#portfolio-status').onchange=event=>{state.status=event.target.value;draw();};
  container.querySelectorAll('[data-portfolio-view]').forEach(button=>{button.onclick=()=>{state.view=button.dataset.portfolioView;draw();};});
  draw();
}
