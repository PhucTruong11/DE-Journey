import {normalize,escapeHtml as e,findDocuments} from './state.js';
import {icon} from './icons.js';
const link=doc=>'#doc='+encodeURIComponent(doc.id);
function row(doc,topic){
  const minutes=Math.max(1,Math.round(doc.content.trim().split(/\s+/).length/220));
  return `<a class="doc-row" href="${link(doc)}">
    <span class="paper-icon">${icon(doc.topicId?'file':'library',18)}</span>
    <span class="doc-text"><strong>${e(doc.title)}</strong><small>${e(topic||'Tài liệu tổng quan')} · ${minutes} phút đọc</small></span>
    ${icon('right',16)}</a>`;
}
export function library(main,data){
  const topics=new Map(data.topics.map(t=>[t.id,t.title]));
  const docs=data.documents;
  main.innerHTML=`<h1>Thư viện kiến thức</h1>
    <p class="catalog-note">${topics.size} chủ đề · ${docs.filter(d=>d.topicId).length} bài viết · ${docs.filter(d=>!d.topicId).length} tài liệu tổng quan</p>
    <form class="library-tools" role="search">
      <label>${icon('search')}<input aria-label="Tìm trong tài liệu" type="search" id="library-query" placeholder="Tìm theo tên hoặc nội dung…"></label>
      <select aria-label="Lọc chủ đề" id="topic-filter"><option value="">Tất cả chủ đề</option>${data.topics.map(t=>`<option value="${e(t.id)}">${e(t.title)}</option>`).join('')}<option value="index">Tài liệu tổng quan</option></select>
    </form>
    <div class="catalog-total"><span id="library-count" aria-live="polite"></span><button type="button" hidden>Xóa bộ lọc</button></div>
    <div id="library-results"></div>`;
  const form=main.querySelector('.library-tools'),[search,topic]=form.elements;
  const clear=main.querySelector('.catalog-total button');
  function update(){
    const query=search.value.trim();
    const matches=(query?findDocuments(docs,query):docs).filter(d=>
      (!topic.value||topic.value===(d.topicId||'index')));
    clear.hidden=!(query||topic.value);
    main.querySelector('#library-count').textContent=`${matches.length} tài liệu`;
    main.querySelector('#library-results').innerHTML=matches.length
      ?`<div class="doc-list">${matches.map(d=>row(d,topics.get(d.topicId))).join('')}</div>`
      :'<div class="empty-state">Chưa có kết quả. Thử thay từ khóa hoặc xóa bộ lọc.</div>';
  }
  form.onsubmit=event=>event.preventDefault();
  form.oninput=update;
  clear.onclick=()=>{form.reset();update();search.focus();};
  update();
}

export function sources(main,data){
  const groups=new Map();
  for(const doc of data.documents)for(const url of doc.sources){
    let parsed;
    try{parsed=new URL(url);}catch{continue;}
    const host=parsed.hostname;
    if(!['http:','https:'].includes(parsed.protocol)||['127.0.0.1','localhost','[::1]'].includes(host))continue;
    if(!groups.has(host))groups.set(host,new Map());
    const entries=groups.get(host);
    if(!entries.has(url))entries.set(url,[]);
    if(!entries.get(url).includes(doc))entries.get(url).push(doc);
  }
  main.innerHTML=`<h1>Nguồn tham khảo</h1><p class="catalog-note">Chọn website để xem liên kết và các bài trích dẫn. Bạn cần mạng để mở trang bên ngoài.</p>
    <div class="library-tools"><label>${icon('search')}<input type="search" aria-label="Tìm nguồn" placeholder="Tìm website, công nghệ hoặc bài học…"></label></div>
    <p class="library-count" aria-live="polite"></p><div class="sources-list"></div>`;
  const search=main.querySelector('input');
  const sorted=[...groups].sort(([a],[b])=>a.localeCompare(b));
  function update(){
    const query=normalize(search.value.trim());
    let count=0,sites=0;
    const html=sorted.map(([host,entries])=>{
      const links=[...entries].filter(([url,docs])=>!query||normalize([url,...docs.map(d=>d.title)].join(' ')).includes(query));
      if(!links.length)return '';
      count+=links.length;sites++;
      return `<details ${query&&links.length<=5?'open':''}><summary>${icon('sources')}${e(host)} <small>${links.length} nguồn</small>${icon('down',16)}</summary>
        ${links.map(([url,docs])=>`<div><a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(url.slice(url.indexOf(host)+host.length)||'/')} ↗</a>
          ${docs.map(doc=>`<a href="${link(doc)}">${icon('book',15)} ${e(doc.title)}</a>`).join('')}</div>`).join('')}</details>`;
    }).join('');
    main.querySelector('.library-count').textContent=`${count} liên kết · ${sites} website`;
    main.querySelector('.sources-list').innerHTML=html||'<div class="empty-state">Chưa có nguồn phù hợp. Hãy thử tên công nghệ khác.</div>';
  }
  search.oninput=update;update();
}
