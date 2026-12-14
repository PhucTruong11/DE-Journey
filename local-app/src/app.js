import { loadState, persist, escapeHtml as e, findDocuments, toast } from './state.js';
import { icon, mark } from './icons.js';
import {renderStageNav} from './de-flow-model.js';
import { mountMap } from './map.js';
import { mountLearn } from './learn.js';
import { library, sources } from './library.js';
import { curriculum } from './course.js';
import { mountReader, closeReader } from './reader.js';
import { mountProjects } from './projects.js';

const main=document.querySelector('main'),state=loadState();let data,workspaceController,currentHash='',routeSequence=0;
document.documentElement.dataset.theme=state.theme;
const dialog=document.querySelector('#search-dialog');
const labels={learn:'Lộ trình DE',projects:'Dự án của tôi',map:'Flow DE',library:'Thư viện',sources:'Nguồn tham khảo',doc:'Tài liệu'};
const $=selector=>document.querySelector(selector);
$('#drawer-close').onclick=()=>{closeMobile();$('#menu').focus();};
$('#mobile-brand').innerHTML=mark();
$('.brand').innerHTML=mark()+'<span>DE Atlas</span>';
for(const slot of document.querySelectorAll('[data-icon]'))slot.innerHTML=icon(slot.dataset.icon,slot.dataset.icon==='right'?14:18);
const navigation=keys=>keys.map(id=>`<a href="#${id}" data-nav="${id}" title="${labels[id]}">${icon(id,19)}<span>${labels[id]}</span></a>`).join('');
$('#study-nav').innerHTML=navigation(['learn','library','sources']);
$('#work-nav').innerHTML=navigation(['map','projects']);
const mobile=matchMedia('(max-width: 900px)');
function toggleSidebar(open){
  const narrow=mobile.matches;
  $('#sidebar').classList.toggle('open',narrow&&open);
  $('#sidebar').inert=narrow&&!open;
  document.body.classList.toggle('compact-nav',!narrow&&!open);
  const menu=$('#menu');
  const symbol=narrow?'menu':'panel';
  if(menu.dataset.symbol!==symbol){menu.innerHTML=icon(symbol,20);menu.dataset.symbol=symbol;}
  menu.title=open?'Thu gọn điều hướng':'Mở điều hướng';
  menu.setAttribute('aria-label',menu.title);
  menu.setAttribute('aria-expanded',String(open));
}
toggleSidebar(!mobile.matches);
mobile.addEventListener('change',()=>toggleSidebar(!mobile.matches));
function closeMobile(){
  if(mobile.matches)toggleSidebar(false);
}
$('#menu').onclick=()=>{
  const open=$('#menu').getAttribute('aria-expanded')!=='true';
  toggleSidebar(open);
  if(mobile.matches&&open)$('#sidebar .brand').focus();
};
document.addEventListener('click',event=>{
  if(!mobile.matches||event.composedPath().includes($('#menu')))return;
  if(!event.target.closest('#sidebar')||event.target.closest('#sidebar a'))closeMobile();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&$('#sidebar').classList.contains('open')){closeMobile();$('#menu').focus();}
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch();}
});
function openDoc(doc){if(doc)location.hash=`doc=${encodeURIComponent(doc.id)}`;}
function heading(kicker,title,description,action=''){return `<div class="page-heading"><div><div class="eyebrow">${e(kicker)}</div><h1>${e(title)}</h1><p>${e(description)}</p></div>${action}</div>`;}
function route(){
  if(!data)return;
  if(workspaceController){if(!workspaceController.learning&&location.hash===currentHash)return;if(!workspaceController.canLeave()){history.replaceState(null,'',currentHash);return;}workspaceController.destroy();workspaceController=null;}
  closeReader();currentHash=location.hash;const sequence=++routeSequence;
  const hash=location.hash.slice(1);const params=new URLSearchParams(hash.startsWith('doc=')?hash:hash.split('?')[1]||'');const docId=params.get('doc');const key=docId?'doc':hash.split('?')[0]||'learn';
  if(key==='progress'){location.replace('#library');return;}
  if(['tasks','studio','operations','connections'].includes(key)){location.replace('#projects');return;}
  document.querySelector('#page-label').textContent=labels[key]||labels.map;
  document.querySelectorAll('[data-nav]').forEach(a=>{a.classList.toggle('active',a.dataset.nav===key);if(a.dataset.nav===key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  closeMobile();
  $('#crumb').textContent=['projects','map'].includes(key)?'Không gian làm việc':'Tra cứu';
  main.dataset.view=key;
  if(key!=='map'&&key!=='learn')renderStageNav('elt');
  window.scrollTo(0,0);
  if(docId){const doc=data.documents.find(d=>d.id===docId);if(doc){document.title=`${doc.title} · DE Atlas`;mountReader(main,doc,data,state,params.get('section')||'');}else main.innerHTML=heading('KHÔNG TÌM THẤY','Bài học chưa có trong bản build này.','Thử mở thư viện hoặc build lại sau khi cập nhật Markdown.')+'<a href="#library">Mở thư viện →</a>';}
  else if(key==='learn'){document.title='Lộ trình DE · DE Atlas';workspaceController=mountLearn(main,data,params);}
  else if(key==='library'){document.title=`${labels[key]} · DE Atlas`;library(main,data);}
  else if(key==='sources'){document.title='Nguồn chính thức · DE Atlas';sources(main,data);}
  else if(key==='projects'){document.title='Dự án của tôi · DE Atlas';mountProjects(main,data,params.get('id')||'',params.get('view')||'',state).then(controller=>{if(sequence===routeSequence)workspaceController=controller;else controller.destroy();});}
  else {document.title='Flow DE · DE Atlas';main.innerHTML='<div id="map-container"></div>';mountMap(main.querySelector('#map-container'),data,state,openDoc,params.get('step')||params.get('stage')||'',params.get('mode'));}
}
function syncThemeLabel(){
  const button=document.querySelector('#theme');if(!button)return;
  button.innerHTML=icon(state.theme==='dark'?'sun':'moon',19);
  button.title=state.theme==='dark'?'Chuyển giao diện sáng':'Chuyển giao diện tối';
  button.setAttribute('aria-label',button.title);
}
syncThemeLabel();
document.querySelector('#theme').onclick=()=>{
  state.theme=state.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=state.theme;
  syncThemeLabel();
  if(!persist(state))toast('Không lưu được giao diện; vẫn áp dụng trong phiên này.');
  if(data&&location.hash.startsWith('#doc=')&&main.querySelector('.mermaid-wrap')){
    const offset=window.scrollY;
    route();
    window.scrollTo(0,offset);
  }
};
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
  results.innerHTML=docs.length?`<div class="search-meta">${docs.length} kết quả · ↑↓ di chuyển · Enter mở</div>`+docs.map((doc,i)=>`<a href="#doc=${encodeURIComponent(doc.id)}" class="${i===0?'search-active':''}"><strong>${e(doc.title)}</strong><small>${e(data.topics.find(t=>t.id===doc.topicId)?.title||'Tài liệu')} · ${Math.max(1,Math.round(doc.content.split(/\s+/).length/220))} phút đọc</small></a>`).join(''):'<p>Không tìm thấy kết quả. Thử từ khóa khác hoặc không dấu.</p>';
}
function openSearch(){if(document.querySelector('dialog[open],.simulation.expanded'))return;dialog.showModal();const input=document.querySelector('#search-input');input.focus();input.select();renderSearch(input.value);}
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
  const course=curriculum(data);
  const ordered=course.flatMap(ch=>ch.docs);
  data.topics=course.flatMap(ch=>ch.ids.map(id=>data.topics.find(t=>t.id===id)));
  data.documents=[...ordered,...data.documents.filter(d=>!d.topicId)];
  $('#build-info').textContent=`${data.topics.length} chủ đề · ${data.documents.length} tài liệu`;
  route();
}catch{main.innerHTML=heading('KHÔNG TẢI ĐƯỢC NỘI DUNG','Bản local chưa sẵn sàng.','Chạy build rồi mở lại qua server local. Nếu vừa cập nhật, hãy tải lại trang.')+'<button id="reload">Tải lại trang</button>';document.querySelector('#reload').onclick=()=>location.reload();}
