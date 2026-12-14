import {icon} from './icons.js';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { escapeHtml as e, resolveLocal, toast } from './state.js';

function enableZoom(node,svg){
  const button=document.createElement('button');
  button.className='zoom-open';button.type='button';
  button.innerHTML=icon('maximize',15)+' Phóng to';
  node.before(button);
  button.onclick=()=>{
    const viewer=document.createElement('dialog');
    viewer.className='diagram-zoom';
    viewer.setAttribute('aria-label','Xem sơ đồ');
    viewer.innerHTML=`<header><strong>Sơ đồ</strong><button aria-label="Thu nhỏ">−</button><output></output><button aria-label="Phóng lớn">+</button><button aria-label="Đóng sơ đồ">${icon('close',18)}</button></header>
      <div tabindex="0" role="region" aria-label="Cuộn để xem toàn bộ sơ đồ"></div>`;
    const [less,more,close]=viewer.querySelectorAll('button');
    const area=viewer.querySelector('div');
    const width=Math.max(100,svg.viewBox.baseVal.width||svg.clientWidth);
    const height=node.clientHeight;
    node.style.minHeight=height+'px';
    node.parentElement.append(viewer);area.append(svg);viewer.showModal();
    let scale=Math.min(1,Math.max(.5,area.clientWidth/width));
    function zoom(delta){
      scale=Math.min(3,Math.max(.25,scale+delta));
      viewer.querySelector('output').textContent=Math.round(scale*100)+'%';
      area.style.setProperty('--diagram-width',width*scale+'px');
      less.disabled=scale<=.25;more.disabled=scale>=3;
    }
    less.onclick=()=>zoom(-.25);more.onclick=()=>zoom(.25);
    close.onclick=()=>viewer.close();
    viewer.onclose=()=>{node.append(svg);node.style.minHeight='';viewer.remove();};
    zoom(0);
  };
}

let readerVersion = 0, cleanupReader = null;
export function closeReader(){readerVersion++;cleanupReader?.();cleanupReader=null;}
export async function mountReader(container, doc, data, state, fragment = '') {
  cleanupReader?.();cleanupReader=null;
  const version = ++readerVersion;
  const topic = data.topics.find(t => t.id === doc.topicId);
  const siblings = topic ? data.documents.filter(d=>d.topicId) : [doc];
  const index = siblings.findIndex(d=>d.id===doc.id);
  const wordCount = doc.content.trim().split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(1, Math.round(wordCount / 220));
  container.innerHTML = `<div class="reader-toolbar"><a href="${topic?'#learn?topic='+topic.id:'#library'}">← ${topic?'Lộ trình':'Thư viện kiến thức'}${topic ? ` / ${e(topic.title)}` : ''}</a><a class="reader-library" href="#library">${icon('library',16)} Thư viện</a></div><div class="reader-grid"><div class="reader-surface"><div class="doc-meta"><span title="${e(doc.id)}">${topic?e(topic.title):'Tài liệu tham khảo'}</span><span class="doc-read-time">~${readMinutes} phút đọc</span></div><details class="mobile-toc" hidden><summary>Mục lục bài học</summary></details><article class="markdown" id="article"></article><div class="reader-next">${index>0 ? `<a href="#doc=${encodeURIComponent(siblings[index-1].id)}">← ${e(siblings[index-1].title)}</a>` : '<span></span>'}${index>=0 && index<siblings.length-1 ? `<a href="#doc=${encodeURIComponent(siblings[index+1].id)}">${e(siblings[index+1].title)} →</a>` : ''}</div></div><aside class="toc" aria-label="Mục lục bài học"><h2>TRONG BÀI NÀY</h2><div id="toc-links"></div><p class="sources-note">Nguồn và ngày đối chiếu nằm trong bài. Đây là tài liệu học, không xác nhận services đã triển khai.</p></aside></div><button id="reader-top" class="back-to-top" type="button" hidden aria-label="Lên đầu bài">↑ Đầu trang</button>`;
  const article = container.querySelector('#article');
  article.innerHTML = DOMPurify.sanitize(marked.parse(doc.content, { gfm:true, async:false }), { FORBID_TAGS:['style','form','input','button','iframe','object'], FORBID_ATTR:['style'] });
  article.querySelectorAll('table').forEach(table=>{ const scroll=document.createElement('div');scroll.className='table-scroll';scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Bảng dữ liệu, cuộn ngang khi cần');table.replaceWith(scroll);scroll.append(table); });
  const ids = new Map(), tocLinks = new Map(), headings = [];
  article.querySelectorAll('h1,h2,h3,h4').forEach(heading=>{
    const base=heading.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu,'').replace(/\s+/g,'-');
    const count=(ids.get(base)||0)+1;ids.set(base,count);heading.id=count===1?base:`${base}-${count}`;
    if(heading.tagName==='H2' || heading.tagName==='H3'){
      const a=document.createElement('a');a.href=`#${heading.id}`;a.textContent=heading.textContent;if(heading.tagName==='H3')a.className='toc-sub';
      a.onclick=event=>{event.preventDefault();heading.scrollIntoView({block:'start'});setActiveToc(heading.id);};
      container.querySelector('#toc-links').append(a);tocLinks.set(heading.id,a);headings.push(heading);
    }
  });
  const menu=container.querySelector('.mobile-toc');
  for(const heading of headings.filter(h=>h.tagName==='H2')){
    const link=tocLinks.get(heading.id).cloneNode(true);
    link.onclick=event=>{event.preventDefault();menu.open=false;heading.scrollIntoView({block:'start'});};
    menu.append(link);menu.hidden=false;
  }
  function setActiveToc(id){
    for(const [key,link] of tocLinks)link.classList.toggle('is-active',key===id);
  }
  let observer = null;
  if(headings.length && typeof IntersectionObserver === 'function'){
    setActiveToc(headings[0].id);
    observer = new IntersectionObserver(entries=>{
      const visible = entries.filter(item=>item.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);
      if(visible.length)setActiveToc(visible[0].target.id);
    },{rootMargin:'-80px 0px -70% 0px',threshold:0});
    headings.forEach(h=>observer.observe(h));
  }
  const topButton = container.querySelector('#reader-top');
  const onScroll = ()=>{ if(!article.isConnected){cleanupReader?.();cleanupReader=null;return;} if(topButton)topButton.hidden = window.scrollY < 480; };
  if(topButton && typeof window !== 'undefined'){
    topButton.onclick = ()=>window.scrollTo({top:0,behavior:'smooth'});
    window.addEventListener('scroll', onScroll, {passive:true});
    onScroll();
  }
  cleanupReader = ()=>{ observer?.disconnect(); if(typeof window !== 'undefined')window.removeEventListener('scroll', onScroll); };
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
  container.querySelectorAll('.markdown pre > code').forEach(code=>{
    if(code.classList.contains('language-mermaid')){
      const source=code.textContent;const wrap=document.createElement('div');wrap.className='mermaid-wrap';
      const diagram=document.createElement('div');diagram.className='mermaid';diagram.textContent=source;
      const details=document.createElement('details');details.className='diagram-code';details.innerHTML='<summary>Xem mã sơ đồ Mermaid</summary>';
      const pre=document.createElement('pre');pre.textContent=source;details.append(pre);wrap.append(diagram,details);code.parentElement.replaceWith(wrap);
      return;
    }
    const pre=code.parentElement,langMatch=[...code.classList].find(c=>c.startsWith('language-')),lang=langMatch?langMatch.slice(9):'';
    const wrap=document.createElement('div');wrap.className='code-block';
    const header=document.createElement('div');header.className='code-block-header';
    const tag=document.createElement('span');tag.className='code-lang';tag.textContent=lang||'code';
    const copy=document.createElement('button');copy.type='button';copy.className='code-copy';copy.textContent='Sao chép';
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(code.textContent);copy.textContent='✓ Đã chép';copy.classList.add('copied');setTimeout(()=>{copy.textContent='Sao chép';copy.classList.remove('copied');},1800);}
      catch{toast('Trình duyệt không cho phép sao chép tự động.');}
    };
    header.append(tag,copy);pre.replaceWith(wrap);wrap.append(header,pre);
  });
  if(fragment) [...article.querySelectorAll('[id]')].find(n=>n.id===fragment)?.scrollIntoView({block:'start'});
  const diagrams=[...article.querySelectorAll('.mermaid')];
  if(diagrams.length){
    try{
      const {default:mermaid}=await import('mermaid');
      if(version!==readerVersion || !article.isConnected)return;
      const dark=state.theme==='dark';
      mermaid.initialize({
        startOnLoad:false,
        securityLevel:'strict',
        theme:'base',
        look:'classic',
        fontFamily:'Segoe UI, system-ui, -apple-system, sans-serif',
        flowchart:{htmlLabels:false,curve:'basis',nodeSpacing:38,rankSpacing:48,padding:14,wrappingWidth:260},
        themeVariables:dark?{
          darkMode:true,
          background:'#1c2025',
          primaryColor:'#15191e',
          primaryTextColor:'#edf1f5',
          primaryBorderColor:'#465360',
          secondaryColor:'#153b34',
          secondaryTextColor:'#edf1f5',
          secondaryBorderColor:'#6ee7cc',
          tertiaryColor:'#222830',
          tertiaryTextColor:'#edf1f5',
          tertiaryBorderColor:'#3c4752',
          lineColor:'#7b8fa3',
          textColor:'#edf1f5',
          edgeLabelBackground:'#1c2025',
          clusterBkg:'#13161a',
          clusterBorder:'#36404a',
          titleColor:'#edf1f5',
          fontSize:'13px',
          dropShadow:'none',
        }:{
          darkMode:false,
          background:'#f5f7f9',
          primaryColor:'#ffffff',
          primaryTextColor:'#17232d',
          primaryBorderColor:'#b5c3d0',
          secondaryColor:'#dff4ed',
          secondaryTextColor:'#17232d',
          secondaryBorderColor:'#086b57',
          tertiaryColor:'#eaf0f5',
          tertiaryTextColor:'#17232d',
          tertiaryBorderColor:'#c5d0dc',
          lineColor:'#66798b',
          textColor:'#17232d',
          edgeLabelBackground:'#f5f7f9',
          clusterBkg:'#eef2f6',
          clusterBorder:'#c8d3de',
          titleColor:'#17232d',
          fontSize:'13px',
          dropShadow:'none',
        },
        themeCSS:`.node rect,.node polygon,.node circle,.node ellipse,.node path,.cluster rect{filter:none!important;stroke-width:1.3px!important}.flowchart-link,.edgePath .path{stroke-width:1.5px!important}.edgeLabel rect,.labelBkg{opacity:1!important;fill:${dark?'#1c2025':'#f5f7f9'}!important}`,
        suppressErrorRendering:true,
      });
      for(const node of diagrams){
        if(version!==readerVersion || !article.isConnected)break;
        try{
          await mermaid.run({nodes:[node]});
          const svg=node.querySelector('svg');
          if(svg){
            enableZoom(node,svg);
            svg.querySelectorAll('[filter],[style*="filter"]').forEach(el=>{el.removeAttribute('filter');el.style.filter='none';});
            svg.querySelectorAll('.node rect').forEach(rect=>{if(!rect.getAttribute('rx')){rect.setAttribute('rx','8');rect.setAttribute('ry','8');}});
            svg.querySelectorAll('.cluster rect').forEach(rect=>{rect.setAttribute('rx','10');rect.setAttribute('ry','10');});
            svg.querySelectorAll('.edgeLabel rect, rect.labelBkg').forEach(rect=>{
              const w=parseFloat(rect.getAttribute('width')||'0'),h=parseFloat(rect.getAttribute('height')||'0');
              const x=parseFloat(rect.getAttribute('x')||'0'),y=parseFloat(rect.getAttribute('y')||'0');
              if(w>0&&h>0){rect.setAttribute('x',String(x-5));rect.setAttribute('y',String(y-2));rect.setAttribute('width',String(w+10));rect.setAttribute('height',String(h+4));rect.setAttribute('rx','4');rect.setAttribute('ry','4');}
            });
          }
        }
        catch{node.textContent='Không vẽ được sơ đồ này; mở mã Mermaid bên dưới để đọc flow.';node.classList.add('muted');node.dataset.diagramError='true';node.parentElement.querySelector('details').open=true;}
      }
    }catch{diagrams.forEach(node=>{node.textContent='Thư viện sơ đồ chưa tải được. Có thể đọc mã Mermaid bên dưới.';node.parentElement.querySelector('details').open=true;});}
  }
}
