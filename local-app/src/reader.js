import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { escapeHtml as e, resolveLocal, persist, toast } from './state.js';

let readerVersion = 0;
export async function mountReader(container, doc, data, state, fragment = '') {
  const version = ++readerVersion;
  state.last = doc.id; persist(state);
  const topic = data.topics.find(t => t.id === doc.topicId);
  const siblings = data.documents.filter(d => d.topicId === doc.topicId).sort((a,b)=>(a.id.endsWith('README.md')?-1:0)-(b.id.endsWith('README.md')?-1:0)||a.id.localeCompare(b.id));
  const index = siblings.findIndex(d=>d.id===doc.id);
  container.innerHTML = `<div class="reader-toolbar"><a href="#library">← Thư viện kiến thức${topic ? ` / ${e(topic.title)}` : ''}</a><button id="mark-read" class="${state.read.has(doc.id) ? '' : 'primary-button'}" aria-pressed="${state.read.has(doc.id)}">${state.read.has(doc.id) ? '✓ Đã đọc · Bỏ đánh dấu' : 'Đánh dấu đã đọc'}</button></div><div class="reader-grid"><div class="reader-surface"><div class="doc-meta">${e(doc.id)}</div><article class="markdown" id="article"></article><div class="reader-next">${index>0 ? `<a href="#doc=${encodeURIComponent(siblings[index-1].id)}">← ${e(siblings[index-1].title)}</a>` : '<span></span>'}${index>=0 && index<siblings.length-1 ? `<a href="#doc=${encodeURIComponent(siblings[index+1].id)}">${e(siblings[index+1].title)} →</a>` : ''}</div></div><aside class="toc" aria-label="Mục lục bài học"><h2>TRONG BÀI NÀY</h2><div id="toc-links"></div><p class="sources-note">Nguồn và ngày đối chiếu nằm trong bài. Đây là tài liệu học, không xác nhận services đã triển khai.</p></aside></div>`;
  const article = container.querySelector('#article');
  article.innerHTML = DOMPurify.sanitize(marked.parse(doc.content, { gfm:true, async:false }), { FORBID_TAGS:['style','form','input','button','iframe','object'], FORBID_ATTR:['style'] });
  article.querySelectorAll('table').forEach(table=>{ const scroll=document.createElement('div');scroll.className='table-scroll';scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Bảng dữ liệu, cuộn ngang khi cần');table.replaceWith(scroll);scroll.append(table); });
  const ids = new Map();
  article.querySelectorAll('h1,h2,h3,h4').forEach(heading=>{
    const base=heading.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu,'').replace(/\s+/g,'-');
    const count=(ids.get(base)||0)+1;ids.set(base,count);heading.id=count===1?base:`${base}-${count}`;
    if(heading.tagName==='H2' || heading.tagName==='H3'){
      const a=document.createElement('a');a.href=`#${heading.id}`;a.textContent=heading.textContent;a.onclick=event=>{event.preventDefault();heading.scrollIntoView({block:'start'});};container.querySelector('#toc-links').append(a);
    }
  });
  article.querySelectorAll('a').forEach(link=>{
    const href=link.getAttribute('href')||'';
    if(/^https?:\/\//i.test(href)){ link.target='_blank';link.rel='noopener noreferrer';return; }
    const resolved=resolveLocal(doc.id,href);
    if(!resolved){link.removeAttribute('href');return;}
    if(href.startsWith('#')){link.onclick=event=>{event.preventDefault();const target=article.querySelectorAll('[id]');[...target].find(n=>n.id===resolved.fragment)?.scrollIntoView({block:'start'});};return;}
    if(data.documents.some(d=>d.id===resolved.path)) link.href=`#doc=${encodeURIComponent(resolved.path)}${resolved.fragment?`&section=${encodeURIComponent(resolved.fragment)}`:''}`;
    else if(data.assets[resolved.path]) {link.href=data.assets[resolved.path];link.target='_blank';link.rel='noopener';}
    else {link.removeAttribute('href');link.title=`Source path: ${resolved.path}`;}
  });
  article.querySelectorAll('img').forEach(img=>{
    const resolved=resolveLocal(doc.id,img.getAttribute('src')||'');
    if(resolved && data.assets[resolved.path]){img.src=data.assets[resolved.path];img.loading='lazy';}
    else {const notice=document.createElement('p');notice.textContent=img.alt || 'Ảnh không có trong bản local.';img.replaceWith(notice);}
  });
  container.querySelector('#mark-read').onclick=()=>{
    state.read.has(doc.id)?state.read.delete(doc.id):state.read.add(doc.id);
    if(!persist(state))toast('Trình duyệt không lưu được tiến độ. Phiên hiện tại vẫn dùng được.');
    const button=container.querySelector('#mark-read');const done=state.read.has(doc.id);button.textContent=done?'✓ Đã đọc · Bỏ đánh dấu':'Đánh dấu đã đọc';button.className=done?'':'primary-button';button.setAttribute('aria-pressed',String(done));
  };
  container.querySelectorAll('.markdown pre > code').forEach(code=>{
    if(!code.classList.contains('language-mermaid'))return;
    const source=code.textContent;const wrap=document.createElement('div');wrap.className='mermaid-wrap';
    const diagram=document.createElement('div');diagram.className='mermaid';diagram.textContent=source;
    const details=document.createElement('details');details.className='diagram-code';details.innerHTML='<summary>Xem mã sơ đồ Mermaid</summary>';
    const pre=document.createElement('pre');pre.textContent=source;details.append(pre);wrap.append(diagram,details);code.parentElement.replaceWith(wrap);
  });
  if(fragment) [...article.querySelectorAll('[id]')].find(n=>n.id===fragment)?.scrollIntoView({block:'start'});
  const diagrams=[...article.querySelectorAll('.mermaid')];
  if(diagrams.length){
    try{
      const {default:mermaid}=await import('mermaid');
      if(version!==readerVersion || !article.isConnected)return;
      mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:state.theme==='dark'?'dark':'default',fontFamily:'Segoe UI, sans-serif',flowchart:{htmlLabels:false},suppressErrorRendering:true});
      for(const node of diagrams){
        if(version!==readerVersion || !article.isConnected)break;
        const source=node.textContent;
        try{await mermaid.run({nodes:[node]});}
        catch{node.textContent='Không vẽ được sơ đồ này; mở mã Mermaid bên dưới để đọc flow.';node.classList.add('muted');node.dataset.diagramError='true';node.parentElement.querySelector('details').open=true;}
      }
    }catch{diagrams.forEach(node=>{node.textContent='Thư viện sơ đồ chưa tải được. Có thể đọc mã Mermaid bên dưới.';node.parentElement.querySelector('details').open=true;});}
  }
}
