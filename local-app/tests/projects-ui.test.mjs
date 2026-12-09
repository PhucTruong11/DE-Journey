import test from 'node:test';
import assert from 'node:assert/strict';
import {mountProjects} from '../src/projects.js';

// This DOM double exercises real UI callbacks; it does not model browser layout.
const decode=value=>String(value).replace(/&(amp|lt|gt|quot|#39);/g,(_,key)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}[key]));
class Element {
  constructor(tag='div'){this.tagName=tag;this.children=[];this.attributes={};this.dataset={};this.listeners={};this.style={};this.value='';this.disabled=false;this.checked=false;this.open=false;}
  get isConnected(){return this.connected||!!this.parent?.isConnected;}
  set className(value){this.attributes.class=value;}get className(){return this.attributes.class||'';}
  setAttribute(name,value=''){this.attributes[name]=String(value);if(name==='value')this.value=decode(value);if(name==='disabled')this.disabled=true;if(name==='checked')this.checked=true;if(name.startsWith('data-'))this.dataset[name.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=decode(value);}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node);}}
  replaceChildren(...nodes){this.children.forEach(child=>child.parent=null);this.children=[];this.append(...nodes);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(child=>child!==this);this.parent=null;}
  focus(){document.activeElement=this;}
  addEventListener(name,fn){(this.listeners[name]??=[]).push(fn);}
  showModal(){this.open=true;}
  close(){if(!this.open)return;this.open=false;for(const fn of this.listeners.close||[])fn();}
  set innerHTML(value){this.html=value;this.replaceChildren();const stack=[this];
    for(const match of value.matchAll(/<\/?([\w-]+)([^>]*)>|([^<]+)/g)){
      if(match[3]){const current=stack.at(-1);current.textContent=(current.textContent||'')+decode(match[3]);if(current.tagName==='textarea')current.value=current.textContent;continue;}
      const tag=match[1];if(match[0].startsWith('</')){const index=stack.findLastIndex(node=>node.tagName===tag);if(index>0)stack.length=index;continue;}
      const element=new Element(tag);for(const attr of match[2].matchAll(/([:\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g))element.setAttribute(attr[1],attr[2]??attr[3]??attr[4]??'');
      stack.at(-1).append(element);if(!['input','br','hr','img','meta','link'].includes(tag))stack.push(element);
    }
  }
  get innerHTML(){return this.html||'';}
  matches(selector){if(selector.includes(':not(:disabled)')){if(this.disabled)return false;selector=selector.replace(':not(:disabled)','');}const id=selector.match(/#([\w-]+)/),cls=selector.match(/\.([\w-]+)/),tag=selector.match(/^([\w-]+)/);if(id&&this.attributes.id!==id[1]||cls&&!this.className.split(' ').includes(cls[1])||tag&&this.tagName!==tag[1])return false;
    for(const [,name,,quoted,unquoted] of selector.matchAll(/\[([\w-]+)(?:=(['"]?)(.*?)\2)?\]/g)){if(!(name in this.attributes))return false;const expected=quoted??unquoted;if(expected!==undefined&&this.attributes[name]!==expected)return false;}return true;
  }
  querySelectorAll(selector){const choices=selector.split(',').map(s=>s.trim()),found=[];const visit=node=>{for(const child of node.children){if(choices.some(choice=>child.matches(choice)))found.push(child);visit(child);}};visit(this);return found;}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
}
const project=()=>({id:'project-a',name:'Pipeline',question:'Daily metric',description:'',repositoryPath:'D:/repo/original',repositoryUrl:'',status:'active',revision:1,nodes:[],edges:[],tasks:[],links:[],updatedAt:'2026-12-09T00:00:00Z'});
function environment(t){const originals=new Map(['document','window','fetch','confirm','FormData','setTimeout'].map(name=>[name,globalThis[name]])),body=new Element('body');body.connected=true;const listeners=new Map(),calls=[];let failSave=false;
  globalThis.document={body,activeElement:body,createElement:tag=>new Element(tag),querySelector:selector=>body.querySelector(selector),querySelectorAll:selector=>body.querySelectorAll(selector)};
  globalThis.window={addEventListener:(name,fn)=>listeners.set(fn,name),removeEventListener:(name,fn)=>listeners.delete(fn)};
  globalThis.confirm=()=>false;globalThis.setTimeout=()=>0;
  globalThis.FormData=class{constructor(form){this.values=form.querySelectorAll('[name]').map(input=>[input.attributes.name,input.value]);}[Symbol.iterator](){return this.values[Symbol.iterator]();}};
  globalThis.fetch=async(url,options)=>{calls.push({url,...options});if(options.method==='GET')return {ok:true,json:async()=>({projects:[project()]})};if(options.method==='PUT'){if(failSave)return {ok:false,status:500,json:async()=>({error:'Disk unavailable'})};return {ok:true,json:async()=>({...JSON.parse(options.body).project,id:'project-a',revision:2,updatedAt:'2026-12-09T00:01:00Z'})};}throw new Error('Unexpected request '+url);};
  t.after(()=>{for(const [name,value] of originals){if(value===undefined)delete globalThis[name];else globalThis[name]=value;}});
  return {body,calls,listeners,set failSave(value){failSave=value;},async mount(view='tracking'){const container=new Element();body.append(container);const controller=await mountProjects(container,{topics:[],documents:[]},'project-a',view);return {container,get root(){return container.children[0];},controller};}};
}
async function changePath(view,path){view.root.querySelector('#project-settings').onclick();const dialog=document.querySelectorAll('.project-dialog').at(-1),form=dialog.querySelector('form');form.querySelector('[name=repositoryPath]').value=path;await form.onsubmit({target:form,preventDefault(){}});}

test('unsaved repository path disables discovery and callback guard refuses a GET',async t=>{
  const env=environment(t),view=await env.mount();assert.equal(view.root.querySelector('#repo-discover').disabled,false);
  await changePath(view,'D:/repo/new-draft');const discover=view.root.querySelector('#repo-discover');assert.equal(discover.disabled,true);
  await discover.onclick();assert.equal(env.calls.some(call=>call.url.endsWith('/discovery')),false);assert.equal(document.querySelector('.toast').textContent,'Lưu đường dẫn repo mới trước khi đọc đề xuất.');assert.equal(view.controller.canLeave(),false);view.controller.destroy();
});
test('destroy closes only dialogs owned by that mounted workspace',async t=>{
  const env=environment(t),first=await env.mount('workflows'),second=await env.mount('workflows');
  first.root.querySelector('#project-settings').onclick();const firstDialog=document.querySelectorAll('.project-dialog').at(-1);
  second.root.querySelector('#project-settings').onclick();const secondDialog=document.querySelectorAll('.project-dialog').at(-1);
  const unrelated=document.createElement('dialog');unrelated.className='project-dialog';env.body.append(unrelated);unrelated.showModal();
  first.controller.destroy();assert.equal(firstDialog.open,false);assert.equal(secondDialog.open,true);assert.equal(unrelated.open,true);assert.equal(env.listeners.size,1);
  second.controller.destroy();assert.equal(secondDialog.open,false);assert.equal(unrelated.open,true);assert.equal(env.listeners.size,0);
});
test('failed save retains dirty draft and repository path for a successful retry',async t=>{
  const env=environment(t),view=await env.mount();await changePath(view,'D:/repo/keep-this-draft');env.failSave=true;
  await view.root.querySelector('#project-save').onclick();assert.equal(view.controller.canLeave(),false);assert.equal(view.root.querySelector('#project-save').disabled,false);assert.equal(view.root.inert,false);assert.equal(document.querySelector('.toast').textContent,'Disk unavailable');
  env.failSave=false;await view.root.querySelector('#project-save').onclick();const writes=env.calls.filter(call=>call.method==='PUT');assert.equal(writes.length,2);assert.equal(JSON.parse(writes[1].body).project.repositoryPath,'D:/repo/keep-this-draft');assert.equal(view.controller.canLeave(),true);assert.equal(view.root.querySelector('#repo-discover').disabled,false);view.controller.destroy();
});
