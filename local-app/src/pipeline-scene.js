import { OrthographicCamera } from 'three/src/cameras/OrthographicCamera.js';
import { Vector3 } from 'three/src/math/Vector3.js';

// Six projected objects, one SVG. Only a running simulation animates the active edge.
export function drawPipeline(steps,active,tilt,compact=false) {
  const angle=tilt*Math.PI/180, camera=new OrthographicCamera(-1,1,1,-1,.1,2000);
  camera.position.set(Math.cos(angle),Math.SQRT2*Math.sin(angle),Math.cos(angle)).multiplyScalar(500);
  camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const round=n=>Math.round(n*10)/10;
  const narrow=compact==='narrow',columns=narrow?2:compact?3:6;
  const w=columns*164,h=compact?206:212,height=h*6/columns;
  const anchors=steps.map((_,i)=>{
    const row=Math.floor(i/columns),col=row%2?columns-1-i%columns:i%columns;
    return [col*164+82,row*h+96];
  });
  const palette=[
    ['#2d70ed','#1748c2','#91d5ff'],['#0eaaa2','#04736f','#7ff5dc'],
    ['#8058ed','#5232c7','#d1adff'],['#f29b35','#de5b22','#ffdd83'],
    ['#1fa979','#067051','#8af3c0'],['#5070f4','#3931cd','#a8c4ff'],
    ['#ec5c53','#bb3132','#ffbda0']
  ];
  const defs=palette.map(([base,shade,light],i)=>
    `<linearGradient id="side${i}" x2="0.3" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
    <linearGradient id="top${i}" x2=".85" y2=".75"><stop stop-color="${light}"/><stop offset="1" stop-color="${base}"/></linearGradient>`).join('');
  const P=(x,y,z)=>{
    const p=new Vector3(x,y,z).project(camera);
    return [round(p.x),round(-p.y)];
  };
  const poly=(points,fill,stroke='#ffffff4d')=>`<polygon points="${points.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width=".75" stroke-linejoin="round"/>`;
  const face=(x,y,z,w,d)=>[P(x-w/2,y,z-d/2),P(x+w/2,y,z-d/2),P(x+w/2,y,z+d/2),P(x-w/2,y,z+d/2)];
  function block(x,y,z,w,h,d,tone){
    const b=face(x,y,z,w,d),t=face(x,y+h,z,w,d);
    const plain=typeof tone==='string';
    return poly([b[1],b[2],t[2],t[1]],plain?tone:palette[tone][1])
      +poly([b[2],b[3],t[3],t[2]],plain?tone:'url(#side'+tone+')')
      +poly(t,plain?tone:'url(#top'+tone+')');
  }
  function drum(y,r,tone){
    const [,cy]=P(0,y,0),top=P(0,y+16,0)[1],ry=round(r*Math.sin(angle));
    return `<path d="M${-r} ${top}V${cy}a${r} ${ry} 0 0 0 ${2*r} 0V${top}" fill="url(#barrel)"/>
      <ellipse cy="${top}" rx="${r}" ry="${ry}" fill="url(#top${tone})" stroke="#ffffff88"/>
      <ellipse cy="${top}" rx="${r*.78}" ry="${ry*.78}" fill="none" stroke="#ffffff55"/>
      <circle cx="-17" cy="${cy+ry*.42}" r="1.65" fill="#fff"/>`;
  }
  function model(id,c,held){
    switch(id){
      case 'source':return [0,1,2].map(i=>block(0,7+i*18,0,55,15,43,c)+block(-17,13+i*18,22,4,3,1,'#aaffef')+block(-9,13+i*18,22,3,3,1,'white')+block(12,13+i*18,22,16,2,1,'#abdbff')).join('');
      case 'extract':return [0,1,2].map(i=>block(0,8+i*16,0,58-i*6,8,58-i*6,c)).join('')+
        `<path d="M0 -68V-43m-10-8 10 9 10-9" fill="none" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 -68v18" stroke="${palette[c][0]}" stroke-width="6" stroke-linecap="round"/>`;
      case 'target':case 'load':return [0,1,2].map(i=>drum(9+i*18,32,c)).join('');
      case 'model':case 'transform':return [[-14,-14],[14,-14],[-14,14],[14,14]].map(([x,z])=>block(x,7,z,25,24,25,c)).join('')+block(0,40,0,26,25,26,c);
      case 'publish':return `<g transform="translate(0,-34)"><path d="M0 -36L32 -21V-3Q32 21 0 36Q-32 21 -32 -3V-21Z" fill="${palette[c][1]}"/><path d="M0 -37L30 -23V-6Q30 17 0 32Q-30 17 -30 -6V-23Z" fill="url(#top${c})" stroke="#ffffff99"/><path d="M0 -30L24 -19V-5Q24 12 0 25Q-24 12 -24 -5V-19Z" fill="url(#side${c})" stroke="#ffffff99"/><path d="${held?'M-9 -12L9 6M-9 6L9 -12':'M-12 -4L-3 5L13 -12'}" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="5" fill="none"/></g>`;
      default:return [24,42,63].map((h,i)=>block((i-1)*16,7,(1-i)*12,14,h,15,c)).join('');
    }
  }
  let links='',nodes='';
  steps.forEach(({id,name,tech,held},i)=>{
    const [x,y]=anchors[i],tone=held?6:i,c=palette[tone][0],on=i===active;
    if(i){
      const [a,b]=anchors[i-1],mid=(a+x)/2;
      const bend=a>w/2?87:-87;
      const path=x===a?`M${a} ${b}C${a+bend} ${b} ${x+bend} ${y} ${x} ${y}`:`M${a} ${b}H${x}`;
      links+=`<path stroke="${held?c:i<=active?'var(--accent)':'var(--wire)'}" stroke-width="${i<=active?3.5:2.5}" d="${path}" ${held?'stroke-dasharray="4 5"':''}/>
        <path d="M-4 -4L1 0L-4 4" stroke="${held?c:i<=active?'var(--accent)':'var(--wire-tip)'}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x===a?x+bend*.75:mid},${(y+b)/2}) rotate(${x===a?90:x<a?180:0})"/>
        <path class="packet${i===active+1&&!held?' flowing':''}" d="${path}" stroke="${c}" stroke-linecap="round" pathLength="100" stroke-width="6" stroke-dasharray="1 99"/>`;
    }
    nodes+=`<g transform="translate(${x} ${y})" class="station${on?' current':''}">
      <circle cx="-54" cy="-71" r="11" fill="${on?'var(--accent)':'var(--panel)'}" stroke="${on?'var(--accent)':'var(--line)'}"/>
      <text x="-54" y="-67" fill="${on?'var(--panel)':'var(--muted)'}" font-size="12" font-weight="650">${i+1}</text>
      <ellipse cy="10" rx="72" ry="38" fill="url(#shadow)"/>
      ${on?poly(face(0,-3,0,92,92),c+'1b',c):''}
      ${block(0,-2,0,74,8,74,on?c:'var(--slab)')}
      ${poly(face(0,6,0,74,74),'var(--slab-top)',on?c:'var(--slab)')}
      ${poly(face(0,6,0,62,62),c+'26','none')}
      ${model(id,tone,held)}
      <text y="65" font-size="${compact===true?18:16}" fill="${on?'var(--accent)':'var(--text)'}" font-weight="650">${name}</text>
      <text y="87" font-size="${compact===true?16:13.5}" fill="var(--muted)">${tech}</text>
    </g>`;
  });
  return `<svg viewBox="0 0 ${w} ${height}" aria-hidden="true" text-anchor="middle">
    <defs>${defs}
      <linearGradient id="barrel"><stop stop-color="#8b66ed"/><stop offset=".22" stop-color="#af90ff"/><stop offset=".62" stop-color="#8058ed"/><stop offset="1" stop-color="#5232c7"/></linearGradient>
      <radialGradient id="shadow"><stop stop-color="#213656" stop-opacity=".26"/><stop offset="1" stop-color="#213656" stop-opacity="0"/></radialGradient>
    </defs><g fill="none">${links}</g>${nodes}</svg>`+anchors.map(([x,y],i)=>`<button type="button" class="station-hit" style="left:${x/w*100}%;top:${y/height*100}%;width:${140/w*100}%;height:${185/height*100}%" data-station="${i}" aria-pressed="${i===active}" aria-label="Bước ${i+1} · ${steps[i].name} · ${steps[i].tech}"></button>`).join('');
}
