import {escapeHtml as e} from './state.js';
import {layoutNodes,edgeGeometry,placeEdgeBadges} from './diagram-model.js';
import {expandedHierarchyView,ancestorIds} from './expanded-diagram.js';
import {technologyProject} from './workspace-model.js';

const stages={source:'SOURCE',ingestion:'INGEST',raw:'RAW / BRONZE',clean:'CLEAN / SILVER',model:'MODEL / GOLD',serve:'SERVING',control:'CONTROL PLANE',observe:'OBSERVABILITY'};
const states={implemented:'Có code',planned:'Dự kiến','needs-review':'Cần rà soát'};
const kinds={data:'Dữ liệu',control:'Điều phối',metadata:'Metadata'};
export function componentIcon(stage='model'){
  const body=['source','raw'].includes(stage)?'<ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v14c0 4 14 4 14 0V5M5 12c0 4 14 4 14 0"/>':stage==='control'?'<path d="M5 5h5v5H5zM14 14h5v5h-5zM8 10v7h6M16 14V7h-6"/>':stage==='serve'?'<path d="M3 4h18v13H3zM8 21h8M12 17v4M7 12l3-3 3 2 4-4"/>':'<path d="M7 5h10v5H7zM4 19h6v-5H4zM14 19h6v-5h-6zM12 10v2M7 14v-2h10v2"/>';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${body}</svg>`;
}
export function flowSvg(nodes,edges,markerPrefix='flow',selected='',hierarchy=[],options={}){
  const geometry=edges.map(edge=>({edge,geometry:edgeGeometry(edge,nodes,edges)})).filter(item=>item.geometry);
  const badges=options.skipBadges?[]:placeEdgeBadges(geometry,nodes);
  const width=Math.max(1160,...nodes.map(n=>n.x+320),...geometry.map(x=>x.geometry.labelX+120));
  const height=Math.max(530,...nodes.map(n=>n.y+165),...geometry.map(x=>x.geometry.labelY+60),...badges.filter(Boolean).map(b=>b.y+b.height+24));
  const defs=Object.entries({data:'var(--accent)',control:'var(--flow-violet)',metadata:'var(--amber)'}).map(([kind,color])=>`<marker id="${e(markerPrefix)}-${kind}" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1L11 6L1 11z" fill="${color}"/></marker>`).join('');
  const badgeMarkup=[];
  const paths=geometry.map(({edge,geometry:g},index)=>{
    const kind=Object.hasOwn(kinds,edge.kind)?edge.kind:'metadata',label=String(edge.label||kinds[kind]),badge=badges[index],code=String(index+1).padStart(2,'0');
    const attributes=`data-from="${e(edge.from)}" data-to="${e(edge.to)}" data-edge-id="${e(edge.id)}"`,relation=!selected||edge.from===selected||edge.to===selected?'is-related':'is-muted';
    if(badge)badgeMarkup.push(`<g ${attributes} class="diagram-edge-group diagram-edge-badge ${relation}"><rect x="${badge.x}" y="${badge.y}" width="${badge.width}" height="${badge.height}" rx="6"/><text class="diagram-edge-label" x="${badge.x+badge.width/2}" y="${badge.y+15}">${code}</text></g>`);
    return `<g ${attributes} class="diagram-edge-group ${relation}">${kind==='data'?`<path class="diagram-ribbon" data-kind="data" d="${g.path}" style="stroke-width:${g.ribbonWidth+5}px"/>`:''}<path class="diagram-link" data-kind="${kind}" d="${g.path}" marker-end="url(#${e(markerPrefix)}-${kind})"/><circle class="diagram-port" data-kind="${kind}" cx="${g.fromPort.x}" cy="${g.fromPort.y}" r="3.5"/><circle class="diagram-port" data-kind="${kind}" cx="${g.toPort.x}" cy="${g.toPort.y}" r="3.5"/><title>${e(code+' · '+kinds[kind]+': '+label+(edge.count>1?` (${edge.count} kết nối gộp)`:''))}</title></g>`;
  }).join('');
  const byId=new Map(nodes.map(n=>[n.id,n]));
  const tree=hierarchy.map(edge=>{const from=byId.get(edge.from),to=byId.get(edge.to);if(!from||!to)return '';const rail=from.x+18,end=to.y+56;return `<path class="diagram-tree-link ${edge.from===selected||edge.to===selected?'is-related':''}" d="M${rail},${from.y+112} V${end} H${to.x}"><title>${e((from.label||from.id)+' → '+(to.label||to.id)+' · quan hệ cha–con')}</title></path>`;}).join('');
  return {width,height,markup:`<svg class="diagram-edges" width="${width}" height="${height}" aria-hidden="true"><defs>${defs}</defs>${tree}${paths}${badgeMarkup.join('')}</svg>`};
}

export function mountProjectDiagram(container,project,options={}){
  const state=options.state||{};state.projection??='technology';state.parentId??='';state.filter??='data';state.zoom??=1;state.selected??='';state.layout??='flow';state.mode??='graph';
  const marker='diagram-'+crypto.randomUUID();let scene,displayed,edges,source,overviewIds=[],parentIds=[],dragClick=null,clickTimer,lastClick,lastGraphic={width:1160,height:530},dragRaf=0;
  state.records??=[];state.activeRecord??='';
  const model=()=>state.projection==='technology'?technologyProject(project):project;
  function scope(){source=model();
    const parents=new Set(source.nodes.map(n=>n.parentId).filter(Boolean));parentIds=[...parents];
    const roots=source.nodes.filter(n=>!n.parentId||!source.nodes.some(p=>p.id===n.parentId));overviewIds=options.catalog?roots.filter(n=>parents.has(n.id)).map(n=>n.id):[];
    state.expanded??=overviewIds;state.viewMode??='overview';
    if(state.viewMode==='detail')state.expanded=parentIds;
    let nodes=source.nodes;
    if(state.filter==='data'){
      const all=source.nodes,byId=new Map(all.map(n=>[n.id,n])),keep=new Set();
      for(const node of all.filter(n=>!['control','observe'].includes(n.stage))){let current=node,seen=new Set();while(current&&!seen.has(current.id)){keep.add(current.id);seen.add(current.id);current=byId.get(current.parentId);}}
      nodes=nodes.filter(n=>keep.has(n.id));
    }
    const visibleRoots=roots.filter(n=>nodes.some(item=>item.id===n.id));
    scene=expandedHierarchyView({...source,nodes},state.expanded,{rootNodes:options.catalog?visibleRoots:layoutNodes(visibleRoots),positions:state.positions});
    displayed=scene.nodes;
    const ids=new Set(displayed.map(n=>n.id));edges=scene.edges.filter(link=>ids.has(link.from)&&ids.has(link.to)&&(state.filter==='all'||link.kind==='data'));
    if(!edges.some(edge=>edge.id===state.edgeFocus))state.edgeFocus='';
    if(!ids.has(state.selected))state.selected='';
    scene.ancestors=ancestorIds(source.nodes,state.selected).map(id=>source.nodes.find(n=>n.id===id));state.parentId='';
  }
  function keepScroll(){const viewport=container.querySelector('.diagram-viewport'),left=viewport?.scrollLeft||0,top=viewport?.scrollTop||0;render();const next=container.querySelector('.diagram-viewport');if(next){next.scrollLeft=left;next.scrollTop=top;}}
  function setView(view){state.viewMode=view;state.expanded=view==='detail'?parentIds:[...overviewIds];state.positions={};state.selected='';render();options.onView?.('expand');}
  function reveal(id){const node=displayed.find(n=>n.id===id),viewport=container.querySelector('.diagram-viewport');if(node&&viewport){viewport.scrollLeft=Math.max(0,node.x*state.zoom-80);viewport.scrollTop=Math.max(0,node.y*state.zoom-80);}container.querySelectorAll('[data-diagram-node]').forEach(button=>{if(button.dataset.diagramNode===id)button.focus({preventScroll:true});});}
  function open(id){if(!id){setView('overview');return;}state.expanded=[...new Set([...state.expanded,...ancestorIds(source.nodes,id)])];state.viewMode='custom';state.selected=id;render();reveal(id);options.onView?.('scope');}
  function toggle(id){state.expanded=state.expanded.includes(id)?state.expanded.filter(item=>item!==id):[...state.expanded,id];state.viewMode='custom';state.selected=id;keepScroll();container.querySelectorAll('[data-diagram-node]').forEach(button=>{if(button.dataset.diagramNode===id)button.focus({preventScroll:true});});options.onView?.('expand');}
  function rememberCanvas(){if(!state.activeRecord){const viewport=container.querySelector('.diagram-viewport');state.canvasScroll={left:viewport?.scrollLeft||0,top:viewport?.scrollTop||0};}}
  function activateRecord(id){clearTimeout(clickTimer);rememberCanvas();state.activeRecord=id;render();const panel=container.querySelector(id?'#node-record-panel':'#diagram-scene');panel?.focus?.({preventScroll:true});panel?.scrollIntoView?.({block:'start'});}
  function openRecord(id){
    clearTimeout(clickTimer);if(dragClick?.id===id&&Date.now()<dragClick.until)return;
    if(lastClick?.id===id){state.expanded=lastClick.expanded;state.viewMode=lastClick.viewMode;}lastClick=null;
    if(!state.records.includes(id))state.records.push(id);if(state.activeRecord===id)return;
    state.selected=id;activateRecord(id);
  }
  function clickNode(node,event){
    if(event.detail&&dragClick?.id===node.id&&Date.now()<dragClick.until){dragClick=null;return;}dragClick=null;
    if(event.detail>=2||(event.detail&&lastClick?.id===node.id&&Date.now()-lastClick.time<500)){openRecord(node.id);return;}
    clearTimeout(clickTimer);lastClick={id:node.id,time:Date.now(),expanded:[...state.expanded],viewMode:state.viewMode};select(node.id);
    if(node.childCount){if(!event.detail){lastClick=null;toggle(node.id);}else clickTimer=setTimeout(()=>{if(container.isConnected!==false)toggle(node.id);},350);}
  }
  function select(id,focus=false){
    state.selected=id;state.edgeFocus='';
    container.querySelectorAll('[data-diagram-node]').forEach(button=>{const selected=button.dataset.diagramNode===id;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));if(selected&&focus)button.focus({preventScroll:true});});
    highlightConnections();
    inspector();
    if(focus)reveal(id);
  }
  function highlightConnections(){
    container.querySelectorAll('.diagram-edge-group').forEach(group=>{const related=state.edgeFocus?group.dataset.edgeId===state.edgeFocus:!state.selected||group.dataset.from===state.selected||group.dataset.to===state.selected;group.classList.toggle('is-related',related);group.classList.toggle('is-muted',!related);group.classList.toggle('is-highlighted',!!state.edgeFocus&&related);});
    container.querySelectorAll('[data-edge-focus]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.edgeFocus===state.edgeFocus)));
  }
  function connectionList(){
    const panel=container.querySelector('#diagram-connections'),byId=new Map(displayed.map(n=>[n.id,n]));
    panel.innerHTML=`<summary>Danh sách kết nối · ${edges.length}</summary><p class="muted">Mã số theo góc nhìn hiện tại. Chọn một dòng để tô sáng đường nối; bấm lại để bỏ chọn. Khi canvas quá dày, mã có thể được ẩn nhưng nội dung vẫn đầy đủ ở đây.</p><div class="diagram-connection-list">${edges.map((edge,index)=>`<button data-edge-focus="${e(edge.id)}" aria-pressed="${edge.id===state.edgeFocus}"><span class="connection-code">${String(index+1).padStart(2,'0')}</span><span><strong>${e(byId.get(edge.from)?.label)} → ${e(byId.get(edge.to)?.label)}</strong><small>${e(kinds[edge.kind]||kinds.metadata)}${edge.count>1?` · ${edge.count} kết nối gộp`:''}</small><span class="connection-description">${e(edge.labels?.length?edge.labels.join(' · '):edge.label||'Chưa ghi mô tả kết nối.')}</span></span></button>`).join('')||'<p>Không có kết nối trong bộ lọc này.</p>'}</div>`;
    panel.ontoggle=()=>{state.connectionsOpen=panel.open;};
    panel.querySelectorAll('[data-edge-focus]').forEach(button=>button.onclick=()=>{state.edgeFocus=state.edgeFocus===button.dataset.edgeFocus?'':button.dataset.edgeFocus;highlightConnections();});
  }
  function nodeCard(node){return `<button class="diagram-node ${node.used?'is-used':''} ${node.id===state.selected?'selected':''}" data-diagram-node="${e(node.id)}" style="left:${node.x}px;top:${node.y}px" aria-pressed="${node.id===state.selected}" ${node.childCount?`aria-expanded="${node.expanded}"`:''} title="${e(node.label)}${node.childCount?' · Nhấp bung/thu · Nhấp đúp mở nội dung':''}"><span class="diagram-icon">${componentIcon(node.stage)}</span><span class="diagram-node-meta">${e(node.stageLabel||stages[node.stage]||node.stage)}<span>${e(node.badge||(node.virtual?'Nhóm tech':states[node.status]||node.status))}</span></span><strong class="diagram-node-title">${e(node.label)}</strong><span class="diagram-node-footer"><span>${e(node.tech||node.badge||'Chưa gắn tech')}</span>${node.childCount?`<span class="diagram-node-children">${node.expanded?'−':'+'} ${node.childCount} node con</span>`:''}</span></button>`;}
  function applyZoom(nextZoom,anchor){
    const previous=state.zoom;
    state.zoom=Math.round(Math.max(.35,Math.min(1.5,nextZoom))*100)/100;
    const label=container.querySelector('#diagram-zoom-reset');if(label)label.textContent=`${Math.round(state.zoom*100)}%`;
    const area=container.querySelector('#diagram-area'),viewport=area?.querySelector('.diagram-viewport'),size=area?.querySelector('.map-size'),canvas=area?.querySelector('.map-canvas');
    if(state.mode==='graph'&&size&&canvas&&viewport){
      const ratio=state.zoom/previous;
      size.style.width=`${lastGraphic.width*state.zoom}px`;size.style.height=`${lastGraphic.height*state.zoom}px`;
      canvas.style.transform=`scale(${state.zoom})`;
      if(anchor){viewport.scrollLeft=Math.max(0,(viewport.scrollLeft+anchor.x)*ratio-anchor.x);viewport.scrollTop=Math.max(0,(viewport.scrollTop+anchor.y)*ratio-anchor.y);}
      return;
    }
    draw();
  }
  function render(){
    clearTimeout(clickTimer);if(dragRaf&&typeof cancelAnimationFrame==='function'){cancelAnimationFrame(dragRaf);dragRaf=0;}
    scope();const crumbs=[{id:'',label:options.catalog?'Flow DE':state.projection==='technology'?'Tech stack':'System architecture'},...scene.ancestors];
    state.records=[...new Set(state.records)].filter(id=>source.nodes.some(n=>n.id===id));if(!state.records.includes(state.activeRecord))state.activeRecord='';
    container.innerHTML=`<nav class="record-tabs" aria-label="Các hồ sơ đang mở"><button data-record-open="" aria-pressed="${!state.activeRecord}">Canvas</button>${state.records.map(id=>`<span class="record-tab"><button data-record-open="${e(id)}" aria-pressed="${state.activeRecord===id}">${e(source.nodes.find(n=>n.id===id)?.label||id)}</button><button data-record-close="${e(id)}" aria-label="Đóng hồ sơ ${e(source.nodes.find(n=>n.id===id)?.label||id)}">×</button></span>`).join('')}</nav><div id="diagram-scene" tabindex="-1" ${state.activeRecord?'hidden':''}><nav class="project-breadcrumbs" aria-label="Cấp sơ đồ">${crumbs.map((crumb,index)=>`${index?'<span aria-hidden="true">/</span>':''}<button data-scope="${e(crumb.id)}" ${index===crumbs.length-1?'aria-current="page"':''}>${e(crumb.label)}</button>`).join('')}<span class="toolbar-spacer"></span><span>${displayed.length} / ${source.nodes.length} node · ${scene.expandedCount} nhánh đang mở</span></nav><section class="project-workbench"><div class="workbench-toolbar"><strong>${options.catalog?'Flow DE':'Project flow'}</strong><div class="segmented" ${options.catalog?'hidden':''}><button data-projection="technology" aria-pressed="${state.projection==='technology'}">Theo tech</button><button data-projection="system" aria-pressed="${state.projection==='system'}">Theo cấu trúc</button></div><label class="sr-only" for="diagram-filter">Luồng hiển thị</label><select id="diagram-filter" ${options.catalog?'hidden':''}><option value="data">Luồng dữ liệu</option><option value="all">Toàn hệ thống</option></select><span class="toolbar-spacer"></span><div class="segmented" role="group" aria-label="Mức chi tiết"><button id="diagram-overview" aria-pressed="${state.viewMode==='overview'}">Tổng quan</button><button id="diagram-detail" aria-pressed="${state.viewMode==='detail'}">Chi tiết · bung hết</button></div><button id="diagram-list">${state.mode==='list'?'Canvas':'Danh sách'}</button><button id="diagram-auto">Xếp luồng</button><div class="map-controls"><button id="diagram-minus" aria-label="Thu nhỏ diagram">−</button><button id="diagram-zoom-reset" class="zoom-readout" title="Đặt lại tỉ lệ 100%" aria-label="Tỉ lệ thu phóng hiện tại, bấm để về 100%">${Math.round(state.zoom*100)}%</button><button id="diagram-plus" aria-label="Phóng to diagram">+</button><button id="diagram-fit">Vừa ngang</button></div></div><details id="diagram-connections" class="diagram-connections" ${state.connectionsOpen?'open':''}></details><div class="workbench-layout"><div class="workbench-canvas" id="diagram-area"></div><aside class="diagram-inspector" aria-label="Chi tiết node"></aside></div><div class="diagram-legend"><span><i class="legend-line"></i>Dữ liệu</span><span><i class="legend-line control"></i>Điều phối</span><span><i class="legend-line metadata"></i>Metadata</span><span><i class="legend-line hierarchy"></i>Phân cấp</span><span>Nhấp bung/thu · Nhấp đúp/Enter mở hồ sơ · Kéo ô để bố trí · Ctrl + cuộn để zoom</span></div></section></div><section id="node-record-panel" tabindex="-1" ${!state.activeRecord?'hidden':''}></section>`;
    container.querySelector('#diagram-filter').value=state.filter;
    container.querySelectorAll('[data-scope]').forEach(button=>button.onclick=()=>open(button.dataset.scope));
    container.querySelectorAll('[data-projection]').forEach(button=>button.onclick=()=>{state.projection=button.dataset.projection;state.expanded=undefined;state.viewMode='overview';state.positions={};state.selected='';render();});
    container.querySelector('#diagram-filter').onchange=event=>{state.filter=event.target.value;render();};
    container.querySelector('#diagram-overview').onclick=()=>setView('overview');container.querySelector('#diagram-detail').onclick=()=>setView('detail');
    container.querySelector('#diagram-list').onclick=()=>{state.mode=state.mode==='list'?'graph':'list';render();};
    container.querySelector('#diagram-auto').onclick=()=>{state.layout='flow';for(const node of displayed)delete state.positions?.[node.id];render();options.onView?.();};
    container.querySelector('#diagram-minus').onclick=()=>applyZoom(state.zoom-.1);
    container.querySelector('#diagram-plus').onclick=()=>applyZoom(state.zoom+.1);
    container.querySelector('#diagram-zoom-reset').onclick=()=>applyZoom(1);
    container.querySelector('#diagram-fit').onclick=()=>{const area=container.querySelector('#diagram-area');const available=Math.max(240,(area?.clientWidth||1000)-24);applyZoom(Math.min(1,available/lastGraphic.width));};
    draw();inspector();
    container.querySelectorAll('[data-record-open]').forEach(button=>button.onclick=()=>activateRecord(button.dataset.recordOpen));
    container.querySelectorAll('[data-record-close]').forEach(button=>button.onclick=()=>{const id=button.dataset.recordClose;state.records=state.records.filter(item=>item!==id);if(state.activeRecord===id)state.activeRecord='';render();container.querySelector('[data-record-open=""]')?.focus();});
    const viewport=container.querySelector('.diagram-viewport');if(viewport&&state.canvasScroll){viewport.scrollLeft=state.canvasScroll.left;viewport.scrollTop=state.canvasScroll.top;}
    if(state.activeRecord){const node=source.nodes.find(n=>n.id===state.activeRecord),panel=container.querySelector('#node-record-panel');if(options.renderContent)options.renderContent(panel,node,source);else panel.innerHTML=`<h2>${e(node.label)}</h2><p>${e(node.description||node.tech||'Chưa có nội dung bổ sung.')}</p>`;}
  }
  function draw(){
    connectionList();
    const area=container.querySelector('#diagram-area');if(!displayed.length){area.innerHTML='<div class="empty-state">Chưa có thành phần trong cấp/bộ lọc này. Chọn Toàn hệ thống hoặc thêm node.</div>';return;}
    if(state.mode==='list')area.innerHTML=`<div class="list-map">${displayed.map(n=>`<button class="list-topic" data-diagram-node="${e(n.id)}" aria-pressed="${n.id===state.selected}"><strong>${e(n.label)}</strong><span>${e(n.tech)} · ${n.childCount} node con</span></button>`).join('')}</div>`;
    else {const graphic=flowSvg(displayed,edges,marker,state.selected,scene.hierarchy);lastGraphic={width:graphic.width,height:graphic.height};area.innerHTML=`<div class="diagram-viewport" tabindex="0" aria-label="Sơ đồ project có thể cuộn"><div class="map-size" style="width:${graphic.width*state.zoom}px;height:${graphic.height*state.zoom}px"><div class="map-canvas" style="width:${graphic.width}px;height:${graphic.height}px;transform:scale(${state.zoom})">${graphic.markup}${!options.catalog&&!state.expanded.length?['NGUỒN & DỮ LIỆU VÀO','XỬ LÝ & ĐIỀU PHỐI','PHỤC VỤ & QUAN SÁT'].map((label,i)=>`<span class="diagram-stage-caption" style="left:${48+i*400}px">${label}</span>`).join(''):''}${displayed.map(nodeCard).join('')}</div></div></div>`;
      const viewport=area.querySelector('.diagram-viewport');
      const refreshEdges=(fast=false)=>{const svg=area.querySelector('.diagram-edges');if(!svg)return;const next=flowSvg(displayed,edges,marker,state.selected,scene.hierarchy,{skipBadges:fast&&edges.length>20});lastGraphic={width:next.width,height:next.height};svg.outerHTML=next.markup;highlightConnections();};
      const scheduleEdges=()=>{if(typeof requestAnimationFrame==='function'){if(dragRaf)return;dragRaf=requestAnimationFrame(()=>{dragRaf=0;refreshEdges(true);});}else refreshEdges(false);};
      viewport.addEventListener?.('wheel',event=>{if(!event.ctrlKey&&!event.metaKey)return;event.preventDefault();const rect=viewport.getBoundingClientRect?.()||{left:0,top:0};applyZoom(state.zoom+(event.deltaY<0?.1:-.1),{x:event.clientX-rect.left,y:event.clientY-rect.top});},{passive:false});
      viewport.onpointerdown=event=>{
        if(event.button!==0||event.isPrimary===false)return;dragClick=null;const button=event.target.closest('[data-diagram-node]'),node=button&&displayed.find(n=>n.id===button.dataset.diagramNode),canMove=node&&(node.virtual||options.onMove);
        const sx=event.clientX,sy=event.clientY,scrollLeft=viewport.scrollLeft,scrollTop=viewport.scrollTop,ox=node?.x,oy=node?.y;let dragging=false;const target=button||viewport;target.setPointerCapture(event.pointerId);
        target.onpointermove=move=>{if(!dragging&&Math.abs(move.clientX-sx)+Math.abs(move.clientY-sy)<6)return;clearTimeout(clickTimer);lastClick=null;if(!dragging){dragging=true;if(!canMove)viewport.classList.toggle('dragging',true);}if(canMove){node.x=Math.round(Math.max(0,Math.min(options.catalog?1000000:10000,ox+(move.clientX-sx)/state.zoom)));node.y=Math.round(Math.max(0,Math.min(options.catalog?1000000:10000,oy+(move.clientY-sy)/state.zoom)));button.style.left=`${node.x}px`;button.style.top=`${node.y}px`;scheduleEdges();}else{viewport.scrollLeft=scrollLeft-(move.clientX-sx);viewport.scrollTop=scrollTop-(move.clientY-sy);}};
        const end=cancelled=>{target.onpointermove=null;target.onpointerup=null;target.onpointercancel=null;target.onlostpointercapture=null;if(target.hasPointerCapture?.(event.pointerId))target.releasePointerCapture(event.pointerId);viewport.classList.toggle('dragging',false);if(dragRaf&&typeof cancelAnimationFrame==='function'){cancelAnimationFrame(dragRaf);dragRaf=0;}if(!dragging)return;
          if(cancelled){if(canMove){node.x=ox;node.y=oy;button.style.left=`${ox}px`;button.style.top=`${oy}px`;refreshEdges(false);}else{viewport.scrollLeft=scrollLeft;viewport.scrollTop=scrollTop;}return;}
          if(canMove)refreshEdges(false);
          dragClick={id:node?.id,until:Date.now()+500};if(canMove){state.layout='manual';state.positions={...state.positions,[node.id]:{x:node.x,y:node.y}};if(!node.virtual)options.onMove?.([{id:node.id,x:node.x,y:node.y}]);else options.onView?.('layout');}
        };target.onpointerup=()=>end(false);target.onpointercancel=()=>end(true);target.onlostpointercapture=()=>end(true);
      };
    }
    highlightConnections();
    area.querySelectorAll('[data-diagram-node]').forEach(button=>{button.onclick=event=>{const node=displayed.find(n=>n.id===button.dataset.diagramNode);if(node)clickNode(node,event);};button.ondblclick=()=>openRecord(button.dataset.diagramNode);
      button.onkeydown=event=>{const index=displayed.findIndex(n=>n.id===button.dataset.diagramNode),current=displayed[index];let next;
        if(event.key==='Enter'){event.preventDefault();openRecord(current.id);return;}
        if((event.key==='Escape'||event.key==='ArrowLeft')&&current.expanded&&current.childCount){event.preventDefault();toggle(current.id);return;}
        if(event.key==='ArrowRight'&&current.childCount&&!current.expanded){event.preventDefault();toggle(current.id);return;}
        if((event.key==='Escape'||event.key==='ArrowLeft')&&current.parentId){event.preventDefault();select(current.parentId,true);return;}
        if(event.key==='Home')next=displayed[0];else if(event.key==='End')next=displayed.at(-1);else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
          if(state.mode==='list')next=displayed[Math.max(0,Math.min(displayed.length-1,index+(['ArrowLeft','ArrowUp'].includes(event.key)?-1:1)))];
          else {const horizontal=['ArrowLeft','ArrowRight'].includes(event.key),direction=['ArrowLeft','ArrowUp'].includes(event.key)?-1:1;next=displayed.filter(n=>n.id!==current.id&&direction*(horizontal?n.x-current.x:n.y-current.y)>0).sort((a,b)=>{const score=n=>Math.abs(horizontal?n.x-current.x:n.y-current.y)+2*Math.abs(horizontal?n.y-current.y:n.x-current.x);return score(a)-score(b);})[0];}
        }else return;
        event.preventDefault();if(next)select(next.id,true);
      };
    });
  }
  function inspector(){
    const panel=container.querySelector('.diagram-inspector'),node=displayed.find(n=>n.id===state.selected);
    if(options.catalog){
      panel.innerHTML=node?`<div class="detail-kicker">${e(node.badge||'FLOW DE')}</div><h2>${e(node.label)}</h2><p>${e(node.description)}</p><button id="diagram-content">Mở nội dung node ↗</button>${options.details?.(node)||''}`:'<div class="detail-kicker">PROCESS EXPLORER</div><h2>Từ flow đến hệ thống.</h2><p>Nhấp bước hoặc tech để bung node con ngay cạnh các nhánh khác. Chi tiết bung mọi phân hệ/concept. Kéo ô để bố trí; kéo nền để di chuyển.</p>';
      if(node)panel.querySelector('#diagram-content')?.addEventListener('click',()=>openRecord(node.id));return;
    }
    if(!node){panel.innerHTML='<div class="detail-kicker">COMPONENT INSPECTOR</div><h2>Đi theo từng nhánh.</h2><p>Chọn tech hoặc node để xem input/output, contract và nguồn bằng chứng.</p>';return;}
    const authored=project.nodes.find(n=>n.id===node.id),related=(project.edges||[]).filter(link=>link.from===node.id||link.to===node.id);
    panel.innerHTML=`<div class="detail-kicker">${e(node.virtual?'TECHNOLOGY GROUP':stages[node.stage]||node.stage)}</div><h2>${e(node.label)}</h2><p>${e(node.description||'Thành phần trong mô hình project.')}</p><div class="inspector-actions"><button id="diagram-content">Mở nội dung node ↗</button>${node.childCount?`<button class="primary-button" id="diagram-open">Mở ${node.expanded?'−':'+'} ${node.childCount} node con</button>`:''}${authored?'<button id="diagram-edit">Sửa node</button><button id="diagram-child">Thêm node con</button>':''}</div>${options.knowledge?.(node.tech)||''}<dl class="inspector-kv">${[['Grain',node.grain],['Key',node.key],['Event / ingest time',node.time],['Load & replay',node.loading],['Quality / publish',node.quality]].filter(([,value])=>value).map(([key,value])=>`<dt>${e(key)}</dt><dd>${e(value)}</dd>`).join('')}</dl><section class="inspector-section"><h3>File bằng chứng</h3>${node.evidence?.length?`<ul class="inspector-evidence">${node.evidence.map(file=>`<li><code>${e(file)}</code></li>`).join('')}</ul>`:'<p>Nhóm hiển thị được suy ra từ tech đã gắn trên model; chưa có file riêng.</p>'}</section><section class="inspector-section"><h3>Liên kết ${node.virtual?'ở cấp này':'của node'}</h3>${node.virtual?`<p>${edges.filter(link=>link.from===node.id||link.to===node.id).length} nhánh tổng hợp. Mở nhóm để xem kết nối chi tiết.</p>`:related.map(link=>`<div class="inspector-connection"><button data-edit-edge="${e(link.id)}">${e(project.nodes.find(n=>n.id===link.from)?.label)} → ${e(project.nodes.find(n=>n.id===link.to)?.label)}<small>${e(kinds[link.kind])} · ${e(link.label)}</small></button><button data-remove-edge="${e(link.id)}" aria-label="Bỏ kết nối ${e(link.label||kinds[link.kind])}">×</button></div>`).join('')||'<p>Chưa có kết nối ở cấp này.</p>'}</section>${authored?'<div class="inspector-actions"><button id="diagram-delete">Xóa node</button></div>':''}`;
    panel.querySelector('#diagram-content')?.addEventListener('click',()=>openRecord(node.id));panel.querySelector('#diagram-open')?.addEventListener('click',()=>toggle(node.id));panel.querySelector('#diagram-edit')?.addEventListener('click',()=>options.onEdit?.(authored));panel.querySelector('#diagram-child')?.addEventListener('click',()=>options.onCreateChild?.(authored));panel.querySelector('#diagram-delete')?.addEventListener('click',()=>options.onDelete?.(authored));
    panel.querySelectorAll('[data-edit-edge]').forEach(button=>button.onclick=()=>options.onEditEdge?.(project.edges.find(link=>link.id===button.dataset.editEdge)));panel.querySelectorAll('[data-remove-edge]').forEach(button=>button.onclick=()=>options.onDeleteEdge?.(button.dataset.removeEdge));
  }
  render();
  return {open,openRecord,focus(nodeId){state.filter='all';open(nodeId);},state};
}
