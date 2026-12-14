import {renderStageNav} from './de-flow-model.js';
import {icon} from './icons.js';
import { curriculum,domains,simulation } from './course.js';
import {escapeHtml as e} from './state.js';

const num=i=>String(i).padStart(2,'0');
const docLink=d=>'#doc='+encodeURIComponent(d.id);

export function mountLearn(root,data,params){
  const course=curriculum(data);
  const selected=course.find(ch=>ch.ids.includes(params.get('topic')))||course[0];
  let domain=Object.hasOwn(domains,params.get('case'))?params.get('case'):'retail';
  let process=params.get('mode')==='etl'?'etl':'elt',missing=params.get('missing')==='1';
  let active=Math.min(5,Math.max(0,parseInt(params.get('at'),10)||0)),timer,draw,compact,stop=false;
  const subjects=['target','code','database','layers','map','bolt','cube','database','layers','bolt','focus','monitor'];
  root.innerHTML=`<div class="learn">
    <div class="learn-title"><div><h1>Lộ trình Data Engineering</h1><p>${icon('layers',16)} 7 chặng chính <i></i> 5 nhánh chuyên sâu <i></i> ${course.flatMap(c=>c.docs).length} bài viết</p></div>
      <a class="primary-button" id="learn-flow" href="#map">${icon('map',17)} Flow DE ${icon('arrow',17)}</a>
    </div>
    <section class="simulation" aria-label="Mô phỏng pipeline">
      <div class="sim-top"><h2>${icon('cube',21)} Mô phỏng pipeline</h2>
        <div class="sim-controls">
          <label class="case-select">${icon('bag',16)}<select aria-label="Tình huống kinh doanh" id="domain">${Object.entries(domains).map(([key,d])=>`<option value="${key}">${d.label}</option>`).join('')}</select>${icon('down',16)}</label>
          <div class="switch" role="group" aria-label="Thứ tự xử lý"><button data-mode="elt">ELT</button><button data-mode="etl">ETL</button></div>
          <button class="icon-button" id="expand" aria-label="Phóng to mô phỏng" title="Phóng to mô phỏng" aria-pressed="false">${icon('maximize')}</button>
        </div>
      </div>
      <div class="scene-shell">
        <div class="sim-question" id="question"></div>
        <div class="process-order" id="order"></div>
        <div class="scene" id="scene" role="group" aria-label="Chọn bước trên sơ đồ"></div>
        <div class="playback">
          <button id="play"></button>
          <div class="stepper"><button id="prev" aria-label="Bước trước">${icon('left')}</button><span id="position"></span><button id="next" aria-label="Bước sau">${icon('right')}</button></div>
          <label class="failure-toggle"><input type="checkbox" id="missing"> Thiếu dữ liệu</label>
          <label class="tilt">${icon('cube',16)} Góc nhìn<input aria-label="Góc nhìn 3D" id="tilt" type="range" min="20" max="47" value="32"></label>
        </div>
      </div>
      <div id="explain" aria-live="polite"></div>
    </section>
    <div class="course-heading"><h2>Tra cứu theo chủ đề</h2>
      <div class="switch" role="group" aria-label="Phạm vi tra cứu"><button data-track="core">Lộ trình chính</button><button data-track="branch">Chuyên sâu</button></div>
    </div>
    <div class="syllabus">${course.map(ch=>{
      return `<details id="chapter-${ch.index}" data-section="${ch.branch?'branch':'core'}" ${ch===selected?'open':''}>
        <summary><span class="topic-icon tone-${ch.index%5}">${icon(subjects[ch.index],21)}</span>
        <span class="chapter-title"><small>${ch.branch?'Nhánh '+String.fromCharCode(65+ch.index-7):'Chặng '+num(ch.index)}</small>${e(ch.title)}</span>
        <small class="chapter-count">${ch.docs.length} tài liệu</small>${icon('down')}</summary>
        <div class="chapter-body"><p>${e(ch.goal)}</p>
        ${ch.topics.map(t=>`<div class="unit" id="topic-${t.id}"><div><h3>${e(t.title)}</h3><small>${e(t.summary)}</small>
        ${t.prerequisites.length?`<small>Đọc trước · ${t.prerequisites.map(id=>`<a data-prereq="${id}" href="#learn?topic=${id}">${e(data.topics.find(t=>t.id===id).title)}</a>`).join(', ')}</small>`:''}</div>
        <div>${t.docs.map(d=>`<a href="${docLink(d)}">${icon('file',16)}${e(d.title)}${icon('right',15)}</a>`).join('')}</div></div>`).join('')}
        </div></details>`;
    }).join('')}</div></div>`;
  const get=id=>root.querySelector('#'+id),scene=get('scene'),play=get('play');
  const panel=root.querySelector('.simulation');
  function track(value){
    for(const b of root.querySelectorAll('[data-track]'))b.setAttribute('aria-pressed',b.dataset.track===value);
    for(const group of root.querySelectorAll('[data-section]'))group.hidden=group.dataset.section!==value;
  }
  track(selected.branch?'branch':'core');
  root.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>track(b.dataset.track));
  const expand=get('expand');
  function fullscreen(on){
    panel.classList.toggle('expanded',on);
    document.body.classList.toggle('simulation-open',on);
    for(const el of document.querySelectorAll('#sidebar,.topbar,.learn-title,.syllabus,.course-heading,.app-footer')){
      el.inert=on||(el.id==='sidebar'&&matchMedia('(max-width: 900px)').matches);
    }
    expand.innerHTML=icon(on?'minimize':'maximize');
    expand.title=on?'Thu nhỏ mô phỏng':'Phóng to mô phỏng';
    expand.setAttribute('aria-label',expand.title);
    expand.setAttribute('aria-pressed',on);
  }
  expand.onclick=()=>fullscreen(!panel.classList.contains('expanded'));
  const escape=event=>{
    if(event.key==='Escape'&&panel.classList.contains('expanded')){fullscreen(false);expand.focus();}
  };
  document.addEventListener('keydown',escape);
  get('domain').value=domain;get('missing').checked=missing;
  const steps=()=>simulation(domain,process,missing);
  function paint(){
    const list=steps(),focused=scene.contains(document.activeElement);
    scene.innerHTML=draw?draw(list,active,Number(get('tilt').value),compact):list.map((s,i)=>`<button data-station="${i}" aria-pressed="${active===i}">${i+1} · ${s.name}</button>`).join('');
    if(focused)scene.querySelector('[data-station="'+active+'"]').focus({preventScroll:true});
  }
  function pause(){
    clearInterval(timer);timer=null;scene.classList.remove('playing');
    play.innerHTML=active===5?icon('reset',16)+' Phát lại':icon('play',15)+' Phát từng bước';
  }
  function update(){
    const s=steps()[active],c=domains[domain];
    renderStageNav(process,s.id);
    get('learn-flow').href='#map?mode='+process+'&step='+s.id;
    const sequence=process==='elt'?['Extract','Load','Transform']:['Extract','Transform','Load'];
    get('order').innerHTML=sequence.map((label,i)=>`<button data-phase="${i+1}" aria-pressed="${active===i+1}">${label}</button>`).join(icon('arrow',15))+
      `<span>${process==='elt'?'Biến đổi trong kho':'Biến đổi trước khi nạp'}</span>`;
    get('question').innerHTML=`<strong>${c.question}</strong><span>${c.owner} · Dữ liệu mẫu</span>`;
    root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===process));
    get('prev').disabled=active===0;get('next').disabled=active===5;
    get('position').innerHTML='<b>'+num(active+1)+'</b> / 06';
    if(active===5||!timer)pause();
    paint();
    get('explain').innerHTML=`<div class="step-copy"><h3><b>${num(active+1)}</b> ${s.name} <small>${s.tech}</small></h3>
      <div class="artifact"><span>${s.input}</span>${icon('arrow',16)}<span>${s.output}</span></div><p>${s.detail}</p>
      <a href="#learn?topic=${s.topic}&case=${domain}&mode=${process}&at=${active}&missing=${+missing}">${icon('book',16)} Tài liệu liên quan</a>
      <a href="#map?step=${s.id}&mode=${process}">${icon('map',16)} Xem Flow DE</a></div>
      <div class="sim-value ${s.held?'hold':''}"><small>${icon(s.held?'focus':'layers',16)} ${s.caption}</small><strong>${s.result}</strong></div>`;
  }
  function save(){
    history.replaceState(null,'',`#learn?case=${domain}&mode=${process}&at=${active}&missing=${+missing}`);
  }
  function select(index){pause();active=index;update();save();}
  root.querySelector('.syllabus').onclick=event=>{
    const link=event.target.closest('[data-prereq]');
    if(link)link.href=`#learn?topic=${link.dataset.prereq}&case=${domain}&mode=${process}&at=${active}&missing=${+missing}`;
  };
  get('domain').onchange=event=>{domain=event.target.value;select(0);};
  get('missing').onchange=event=>{missing=event.target.checked;select(4);};
  root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(process!==b.dataset.mode){process=b.dataset.mode;select(2);}});
  get('prev').onclick=()=>select(active-1);get('next').onclick=()=>select(active+1);
  get('order').onclick=event=>{
    const b=event.target.closest('[data-phase]');
    if(b){select(Number(b.dataset.phase));get('order').querySelector('[aria-pressed=true]').focus({preventScroll:true});}
  };
  get('tilt').oninput=paint;
  scene.onclick=event=>{const b=event.target.closest('[data-station]');if(b)select(Number(b.dataset.station));};
  play.onclick=()=>{
    if(timer){pause();return;}
    if(active===5)select(0);
    play.innerHTML=icon('pause',16)+' Tạm dừng';scene.classList.add('playing');
    timer=setInterval(()=>{active++;update();save();},4800);
  };
  const hide=()=>{if(document.hidden)pause();};
  document.addEventListener('visibilitychange',hide);
  const layout=()=>{
    const width=scene.parentElement.clientWidth;
    scene.classList.toggle('compact',width<790);
    return width<325?'narrow':width<790;
  };
  const resize=new ResizeObserver(()=>{const small=layout();if(compact!==small){compact=small;paint();}});
  resize.observe(scene.parentElement);
  get('tilt').disabled=true;
  import('./pipeline-scene.js').then(module=>{
    if(stop)return;
    draw=module.drawPipeline;compact=layout();paint();get('tilt').disabled=false;
  }).catch(()=>{if(!stop){draw=null;paint();}});
  update();
  if(selected.ids.includes(params.get('topic'))){
    const unit=get('topic-'+params.get('topic'));
    unit.classList.add('target-unit');unit.scrollIntoView({block:'center'});
  }
  return {learning:true,canLeave:()=>true,destroy(){stop=true;if(panel.classList.contains('expanded'))fullscreen(false);document.removeEventListener('keydown',escape);pause();resize.disconnect();document.removeEventListener('visibilitychange',hide);}};
}
