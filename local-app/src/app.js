import { loadState, persist, escapeHtml as e, findDocuments, toast } from './state.js';
import { mountMap } from './map.js';
import { mountReader } from './reader.js';
import { mountProjects } from './projects.js';
import { mountWorkspaceTools } from './workspace-tools.js';

const main=document.querySelector('main'),state=loadState();let data,workspaceController,currentHash='',routeSequence=0;
document.documentElement.dataset.theme=state.theme;
const dialog=document.querySelector('#search-dialog');
const labels={projects:'Workspace project',studio:'Architecture Studio',operations:'Vận hành',connections:'MCP & kết nối',map:'Flow DE',library:'Thư viện kiến thức',progress:'Tiến độ của bạn',sources:'Nguồn chính thức',doc:'Bài học'};
function openDoc(doc){if(doc)location.hash=`doc=${encodeURIComponent(doc.id)}`;}
const validRead=()=>data.documents.filter(d=>state.read.has(d.id));
function heading(kicker,title,description,action=''){return `<div class="page-heading"><div><div class="eyebrow">${e(kicker)}</div><h1>${e(title)}</h1><p>${e(description)}</p></div>${action}</div>`;}
function stats(){const docs=data.documents.length,read=validRead().length;return `<div class="stats"><div class="stat"><div class="stat-label">Chủ đề kết nối</div><div class="stat-value">${data.topics.length}<small>chủ đề</small></div><div class="stat-note">Từ nền tảng đến nhánh mở rộng</div></div><div class="stat"><div class="stat-label">Thư viện của bạn</div><div class="stat-value">${docs}<small>tài liệu</small></div><div class="stat-note">Markdown có thể đọc và sửa trong repo</div></div><div class="stat"><div class="stat-label">Tiến độ đã đánh dấu</div><div class="stat-value">${read}<small>/ ${docs} bài</small></div><div class="stat-note">${Math.round(read/docs*100)}% · lưu riêng trong trình duyệt</div></div><div class="stat"><div class="stat-label">Các bước kiến trúc</div><div class="stat-value">06<small>chặng</small></div><div class="stat-note">Concept trước · công nghệ theo case</div></div></div>`;}
function rows(documents){return `<div class="doc-list">${documents.map(doc=>`<a class="doc-row" href="#doc=${encodeURIComponent(doc.id)}"><span class="doc-text"><strong>${e(doc.title)}</strong><small>${e(data.topics.find(t=>t.id===doc.topicId)?.title || 'Chỉ mục & lộ trình')} · ${e(doc.id)}</small></span><span class="doc-state ${state.read.has(doc.id)?'complete':''}">${state.read.has(doc.id)?'✓ Đã đọc':'Đọc bài ↗'}</span></a>`).join('')}</div>`;}
function library(progress=false){
  main.innerHTML=heading(progress?'LEARNING LOG':'KNOWLEDGE LIBRARY',progress?'Mỗi bước hiểu thêm một chút.':'Thư viện kiến thức','Đọc theo lộ trình hoặc tìm đúng concept bạn đang cần.')+(progress?stats():'')+`<div class="library-tools"><label class="sr-only" for="library-query">Tìm trong tài liệu</label><input id="library-query" type="search" placeholder="Tìm trong tên và nội dung bài học…"><label class="sr-only" for="topic-filter">Lọc chủ đề</label><select id="topic-filter"><option value="">Tất cả chủ đề</option>${data.topics.map(t=>`<option value="${t.id}">${e(t.title)}</option>`).join('')}</select>${progress?'<label class="sr-only" for="read-filter">Trạng thái đọc</label><select id="read-filter"><option value="all">Tất cả trạng thái</option><option value="read">Đã đọc</option><option value="unread">Chưa đọc</option></select>':''}</div><p id="library-count" class="library-count" aria-live="polite"></p><div id="library-results"></div>`;
  function update(){const query=main.querySelector('#library-query').value,topic=main.querySelector('#topic-filter').value,readFilter=main.querySelector('#read-filter')?.value;let docs=query.trim()?findDocuments(data.documents,query):data.documents;docs=docs.filter(d=>(!topic||d.topicId===topic)&&(!readFilter||readFilter==='all'||(readFilter==='read')===state.read.has(d.id)));main.querySelector('#library-count').textContent=`${docs.length} tài liệu phù hợp`;main.querySelector('#library-results').innerHTML=docs.length?rows(docs):'<div class="empty-state">Chưa có tài liệu phù hợp. Thử bỏ bớt từ khóa hoặc đổi bộ lọc.</div>';}
  main.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',update));update();
}
function sources(){
  const groups=new Map();
  for(const doc of data.documents) for(const url of doc.sources){try{const host=new URL(url).hostname;if(['127.0.0.1','localhost','[::1]'].includes(host))continue;if(!groups.has(host))groups.set(host,new Map());if(!groups.get(host).has(url))groups.get(host).set(url,doc);}catch{}}
  main.innerHTML=heading('SOURCE DIRECTORY','Đi từ nguồn gốc.','Các liên kết được trích từ tài liệu; ngày đối chiếu và giới hạn nằm trong từng bài.')+`<div class="bottom-note">Nguồn này là tài liệu tham khảo; link không tự chứng minh một service/version đã chạy trong repo. Cần mạng khi mở website nguồn.</div>`+[...groups].sort((a,b)=>a[0].localeCompare(b[0])).map(([host,links])=>`<h2 class="source-domain">${e(host)} <span class="muted">/ ${links.size} nguồn</span></h2><div class="doc-list">${[...links].map(([url,doc])=>`<div class="doc-row"><span class="doc-text"><a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(decodeURI(new URL(url).pathname))||'Trang chủ'} ↗</a><small>Được dẫn trong <a href="#doc=${encodeURIComponent(doc.id)}">${e(doc.title)}</a></small></span></div>`).join('')}</div>`).join('');
}
function route(){
  if(!data)return;
  if(workspaceController){if(location.hash===currentHash)return;if(!workspaceController.canLeave()){history.replaceState(null,'',currentHash);return;}workspaceController.destroy();workspaceController=null;}
  currentHash=location.hash;const sequence=++routeSequence;
  const hash=location.hash.slice(1);const params=new URLSearchParams(hash.startsWith('doc=')?hash:hash.split('?')[1]||'');const docId=params.get('doc');const key=docId?'doc':hash.split('?')[0]||'map';
  if(key==='tasks'){location.replace('#projects');return;}
  document.querySelector('#page-label').textContent=labels[key]||labels.map;
  document.querySelectorAll('[data-nav]').forEach(a=>{a.classList.toggle('active',a.dataset.nav===key);if(a.dataset.nav===key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  document.querySelector('#sidebar').classList.remove('open');document.querySelector('#menu').setAttribute('aria-expanded','false');
  window.scrollTo(0,0);
  if(docId){const doc=data.documents.find(d=>d.id===docId);if(doc){document.title=`${doc.title} · DE Atlas`;mountReader(main,doc,data,state,params.get('section')||'');}else main.innerHTML=heading('KHÔNG TÌM THẤY','Bài học chưa có trong bản build này.','Thử mở thư viện hoặc build lại sau khi cập nhật Markdown.')+'<a href="#library">Mở thư viện →</a>';}
  else if(key==='library'||key==='progress'){document.title=`${labels[key]} · DE Atlas`;library(key==='progress');}
  else if(key==='sources'){document.title='Nguồn chính thức · DE Atlas';sources();}
  else if(key==='projects'){document.title='Workspace project · DE Atlas';mountProjects(main,data,params.get('id')||'',params.get('view')||'',state).then(controller=>{if(sequence===routeSequence)workspaceController=controller;else controller.destroy();});}
  else if(['studio','operations','connections'].includes(key)){document.title=`${labels[key]} · DE Atlas`;mountWorkspaceTools(main,data,key,params,state).then(controller=>{if(sequence===routeSequence)workspaceController=controller;else controller.destroy();});}
else {document.title='Flow DE · DE Atlas';main.innerHTML=heading('DE PROCESS / PROJECT OPERATIONS','Từ quy trình đến hệ thống.','Thiết kế flow ETL/ELT, đi sâu vào tech stack và đối chiếu với project của bạn.','<a class="primary-button" href="#projects">Quản lý project ↗</a>')+'<div id="map-container"></div>';mountMap(main.querySelector('#map-container'),data,state,openDoc,params.get('step')||params.get('stage')||'');}
}
function syncThemeLabel(){
  const button=document.querySelector('#theme');if(!button)return;
  button.innerHTML=state.theme==='dark'?'☀ <span>Chuyển giao diện sáng</span>':'☾ <span>Chuyển giao diện tối</span>';
}
syncThemeLabel();
document.querySelector('#theme').onclick=()=>{
  state.theme=state.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=state.theme;
  syncThemeLabel();
  if(!persist(state))toast('Không lưu được giao diện; vẫn áp dụng trong phiên này.');
  if(data&&location.hash.startsWith('#doc=')&&main.querySelector('.mermaid-wrap'))route();
};
document.querySelector('#menu').onclick=()=>{const expanded=document.querySelector('#sidebar').classList.toggle('open');document.querySelector('#menu').setAttribute('aria-expanded',String(expanded));};
document.addEventListener('click',event=>{if(document.querySelector('#sidebar').classList.contains('open')&&!event.target.closest('#sidebar,#menu')){document.querySelector('#sidebar').classList.remove('open');document.querySelector('#menu').setAttribute('aria-expanded','false');}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){document.querySelector('#sidebar').classList.remove('open');document.querySelector('#menu').setAttribute('aria-expanded','false');}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch();}});
let searchIndex=-1;
function updateSearchActive(){
  const links=[...document.querySelectorAll('#search-results a')];
  links.forEach((a,i)=>{const active=i===searchIndex;a.classList.toggle('search-active',active);if(active)a.scrollIntoView({block:'nearest'});});
}
function renderSearch(query){
  if(!data)return;
  const results=document.querySelector('#search-results');
  if(!query.trim()){searchIndex=-1;results.innerHTML='<p>Tìm toàn bộ nội dung Markdown, hỗ trợ tiếng Việt có hoặc không dấu. Dùng ↑ ↓ để chọn và Enter để mở.</p>';return;}
  const docs=findDocuments(data.documents,query).slice(0,30);
  searchIndex=docs.length?0:-1;
  results.innerHTML=docs.length?`<div class="search-meta">${docs.length} kết quả · ↑↓ di chuyển · Enter mở</div>`+docs.map((doc,i)=>`<a href="#doc=${encodeURIComponent(doc.id)}" class="${i===0?'search-active':''}"><strong>${e(doc.title)}</strong><small>${e(data.topics.find(t=>t.id===doc.topicId)?.title||'Tài liệu')} · ${e(doc.id)}</small></a>`).join(''):'<p>Không tìm thấy kết quả. Thử từ khóa khác hoặc không dấu.</p>';
}
function openSearch(){if(document.querySelector('.project-dialog[open]'))return;dialog.showModal();const input=document.querySelector('#search-input');input.focus();input.select();renderSearch(input.value);}
document.querySelector('#search-open').onclick=openSearch;document.querySelector('#search-close').onclick=()=>dialog.close();
document.querySelector('#search-input').oninput=event=>renderSearch(event.target.value);
document.querySelector('#search-input').onkeydown=event=>{
  const links=[...document.querySelectorAll('#search-results a')];if(!links.length)return;
  if(event.key==='ArrowDown'){event.preventDefault();searchIndex=(searchIndex+1)%links.length;updateSearchActive();}
  else if(event.key==='ArrowUp'){event.preventDefault();searchIndex=(searchIndex-1+links.length)%links.length;updateSearchActive();}
  else if(event.key==='Enter'){event.preventDefault();const target=links[Math.max(0,searchIndex)];if(target){dialog.close();location.hash=target.getAttribute('href');}}
};
document.querySelector('#search-results').onclick=event=>{if(event.target.closest('a'))dialog.close();};
document.querySelector('.skip-link').onclick=event=>{event.preventDefault();main.focus();};
window.addEventListener('hashchange',route);
try{
  const response=await fetch('/content.json');if(!response.ok)throw new Error('content');data=await response.json();
  state.read=new Set([...state.read].filter(id=>data.documents.some(d=>d.id===id)));
  document.querySelector('#topic-count').textContent=data.topics.length;
document.querySelector('#stage-nav').innerHTML=[['contract','Câu hỏi & contract'],['source','Nguồn & input'],['extract','Extract / ingestion'],['load','Load / raw'],['clean','Clean / standardize'],['model','Model / marts'],['publish','Validate / publish'],['serve','Serve / insight']].map(([id,title],index)=>`<a href="#map?step=${id}"><b>${String(index+1).padStart(2,'0')}</b>${e(title)}</a>`).join('');
  document.querySelector('#build-info').textContent=`${data.documents.length} tài liệu · nguồn và ngày đối chiếu trong từng bài`;
  route();
}catch{main.innerHTML=heading('KHÔNG TẢI ĐƯỢC NỘI DUNG','Bản local chưa sẵn sàng.','Chạy build rồi mở lại qua server local. Nếu vừa cập nhật, hãy tải lại trang.')+'<button id="reload">Tải lại trang</button>';document.querySelector('#reload').onclick=()=>location.reload();}
