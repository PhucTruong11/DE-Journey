import {escapeHtml as e, normalize} from './state.js';
import {projectMetrics, portfolioGraph} from './workspace-model.js';
import {icon} from './icons.js';
import {dataRoute} from './project-preview.js';
import {groupTechnologies} from './diagram-model.js';
import {flowSvg, componentIcon} from './project-diagram.js';

const statuses={planning:'Đang thiết kế',active:'Đang phát triển',paused:'Tạm dừng',completed:'Hoàn thành'};
const views={cards:'Dạng thẻ',table:'Danh sách',workflow:'Workflow'};
const projectHref=id=>`#projects?id=${encodeURIComponent(id)}`;
const badge=project=>`<span class="project-badge" data-status="${e(project.status)}">${e(statuses[project.status]||project.status||'Chưa đặt trạng thái')}</span>`;
function date(value){
  const parsed=new Date(value);
  return value&&Number.isFinite(parsed.getTime())?new Intl.DateTimeFormat('vi-VN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'}).format(parsed):'Chưa có';
}
const stages={
  source:['Nguồn','database','blue'],ingestion:['Thu thập','bolt','cyan'],raw:['Dữ liệu thô','layers','iris'],clean:['Làm sạch','focus','cyan'],
  model:['Mô hình','cube','orange'],serve:['Phục vụ','monitor','green'],control:['Điều phối','map','iris'],observe:['Quan sát','monitor','orange']
};
function miniFlow(project){
  const path=dataRoute(project);
  if(!path.length)return `<div class="preview-empty">${icon('map',28)} Chưa có kết nối dữ liệu</div>`;
  const fold=path.length>5;
  const items=fold?[...path.slice(0,3),null,...path.slice(3,-1),path.at(-1)]:path;
  return `<div class="preview-line">${items.map((n,i)=>{
    if(!n)return `<span class="preview-gap ${path.length<=8?'compact-only':''}" title="${e(path.slice(3,-1).map(item=>item.label).join(' → '))}">+ ${path.length-4}</span>`;
    const middle=fold&&i>3&&i<items.length-1;
    if(middle&&path.length>8)return '';
    const [stage,glyph,tone]=stages[n.stage]||['Thành phần','cube','iris'];
    const title=groupTechnologies([n])[0]?.label||n.label;
    const layer=n.label.match(/\b(bronze|silver|gold)\b/i)?.[0];
    return `<span class="preview-item hue-${tone}${middle?' desktop-only':''}" title="${e(n.label)}"><span class="stage-symbol hue-${tone}">${icon(glyph,24)}</span>
      <strong>${e(title)}</strong><small>${e(layer||stage)}</small></span>`;
  }).join('')}</div>`;
}
function stat(glyph,tone,title,value,sub){
  return `<section class="stat-tile hue-${tone}"><span class="stage-symbol hue-${tone}">${icon(glyph,20)}</span><div><span>${title}</span><strong>${value}</strong></div><small>${sub}</small></section>`;
}

/** Local portfolio views. Saved architecture and repo snapshots are not runtime health. */
export function mountPortfolio(container,projects,{onCreate,onSeed,onImport}={}){
  const state={query:'',status:'all',view:'cards'},graph=portfolioGraph(projects);
  const metrics=projects.map(projectMetrics),sum=key=>metrics.reduce((total,item)=>total+item[key],0);
  const linked=projects.filter(project=>project.repositoryPath||project.repositoryUrl).length;
  const snapshotted=projects.filter(project=>project.snapshot?.checkedAt).length;
  const action=(id,label,callback,primary=false)=>callback?`<button id="${id}"${primary?' class="primary-button"':'' }>${icon(primary?'plus':id==='portfolio-import'?'upload':'branch',16)} ${label}</button>`:'';
  container.innerHTML=`<section class="atlas-overview" aria-label="Tổng quan project">
    <header class="page-heading"><div><h1>Dự án của tôi</h1><p>Quản lý kiến trúc, kho mã và kết nối giữa các pipeline.</p></div><div class="project-header-actions">${action('portfolio-seed','Mẫu LapLapTech',onSeed)}${action('portfolio-import','Nhập JSON',onImport)}${action('portfolio-create','Tạo dự án',onCreate,true)}</div></header>
    <div class="portfolio-metrics" aria-label="Thống kê mô hình đã lưu">
      ${stat('projects','iris','Dự án',projects.length,projects.filter(p=>p.status==='active').length+' đang phát triển')}
      ${stat('cube','blue','Thành phần',sum('nodes'),sum('edges')+' kết nối kiến trúc')}
      ${stat('branch','green','Kho mã đã liên kết',linked,snapshotted+' dự án đã quét kho mã')}
      ${stat('map','orange','Liên kết dự án',graph.edges.length,graph.nodes.length+' dự án trong workspace')}
    </div>
    <div class="overview-toolbar"><label class="sr-only" for="portfolio-search">Tìm dự án hoặc công nghệ</label><label class="portfolio-search-box">${icon('search',17)}<input id="portfolio-search" type="search" placeholder="Tìm dự án, câu hỏi, công nghệ…" autocomplete="off"></label><label class="sr-only" for="portfolio-status">Trạng thái mô hình</label><select id="portfolio-status"><option value="all">Mọi trạng thái</option>${Object.entries(statuses).map(([value,label])=>`<option value="${value}">${label}</option>`).join('')}</select><div class="switch" role="group" aria-label="Cách xem dự án">${Object.entries(views).map(([view,label])=>`<button data-portfolio-view="${view}" aria-pressed="${view===state.view}">${icon(({cards:'grid',table:'list',workflow:'map'})[view],16)}${label}</button>`).join('')}</div></div>
    <div class="portfolio-result-count" role="status" aria-live="polite"></div><div class="portfolio-content"></div>
    <p class="portfolio-source-note">Sơ đồ trích một nhánh từ mô hình đã lưu. Mở kiến trúc để xem các nhánh và kết nối còn lại.</p>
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
      const href=e(projectHref(project.id)),snapshot=project.snapshot?.checkedAt;
      return `<article class="project-entry">
        <header><span class="stage-symbol hue-iris">${icon('projects',23)}</span>
          <div><h2><a href="${href}">${e(project.name)}</a></h2>
          <small>${metric.nodes} thành phần · ${metric.technologies} công nghệ · ${metric.edges} kết nối</small></div>${badge(project)}</header>
        <a href="${href}&view=architecture" class="preview-surface" aria-label="Mở kiến trúc ${e(project.name)}">
          <div><span>${icon('map',15)} Nhánh dữ liệu</span><span>Xem kiến trúc ${icon('arrow',15)}</span></div>${miniFlow(project)}</a>
        <p>${e(project.question||project.description||'Chưa có câu hỏi nghiệp vụ.')}</p>
        <footer><span title="Lần lưu mô hình">${icon('clock',15)} ${e(date(project.updatedAt))}</span>
          <a href="${href}&view=tracking" title="${snapshot?e(date(snapshot)):'Chưa có bản quét'}">${icon('branch',15)} ${snapshot?'Đã quét kho mã':'Xem kho mã'}</a>
          <a class="entry-link" href="${href}">Mở dự án ${icon('arrow',16)}</a></footer>
        </article>`;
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
    resultCount.textContent=`${visible.length} / ${projects.length} dự án${state.query||state.status!=='all'?' khớp bộ lọc':''}`;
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
