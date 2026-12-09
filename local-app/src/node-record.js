import {escapeHtml as e,loadState} from './state.js';
import {technologyTopics} from './project-model.js';
import {mountReader} from './reader.js';
import {ancestorIds} from './expanded-diagram.js';
import {groupTechnologies} from './diagram-model.js';

export function nodeDocuments(node,data){
  const ids=node.docIds||[],topics=[...new Set([...groupTechnologies([node]).map(g=>g.topicId).filter(Boolean),...technologyTopics(node.tech||'',data.topics).map(t=>t.id)])];
  return data.documents.filter(doc=>ids.length?ids.includes(doc.id):topics.includes(doc.topicId)).sort((a,b)=>(ids.length?ids.indexOf(a.id)-ids.indexOf(b.id):topics.indexOf(a.topicId)-topics.indexOf(b.topicId))||(a.id.endsWith('README.md')?-1:0)-(b.id.endsWith('README.md')?-1:0)||a.id.localeCompare(b.id));
}

export function mountNodeRecord(container,node,{data,project,readState=loadState(),onEdit}={}){
  const docs=nodeDocuments(node,data);let tab=docs.length?'content':'overview',docId='';
  const relatedIds=new Set(project.nodes.filter(n=>ancestorIds(project.nodes,n.id).includes(node.id)).map(n=>n.id));
  const links=project.edges.filter(edge=>relatedIds.has(edge.from)||relatedIds.has(edge.to)),parent=project.nodes.find(n=>n.id===node.parentId),children=project.nodes.filter(n=>n.parentId===node.id);
  function render(){
    container.innerHTML=`<header class="node-record-header"><div><div class="eyebrow">NODE RECORD · ${e(node.badge||node.stage||'COMPONENT')}</div><h2>${e(node.label)}</h2><p>${e(node.tech||node.description||'Thành phần trong mô hình.')}</p></div>${onEdit&&!node.virtual?'<button data-record-edit>Sửa node</button>':''}</header><nav class="project-nav" aria-label="Mục quản lý node">${Object.entries({overview:'Tổng quan',content:`Nội dung (${docs.length})`,relations:`Kết nối (${links.length})`,evidence:'Bằng chứng'}).map(([id,label])=>`<button data-record-section="${id}" aria-pressed="${tab===id}">${label}</button>`).join('')}</nav><section class="node-record-body"></section>`;
    container.querySelectorAll('[data-record-section]').forEach(button=>button.onclick=()=>{tab=button.dataset.recordSection;render();});
    container.querySelector('[data-record-edit]')?.addEventListener('click',()=>onEdit(node));
    const body=container.querySelector('.node-record-body');
    if(tab==='overview')body.innerHTML=`<p class="node-description">${e(node.description||'Chưa ghi mô tả. Bạn có thể bổ sung contract trong project.')}</p><dl class="inspector-kv">${[['Grain',node.grain],['Business / dedup key',node.key],['Event / ingest time',node.time],['Loading / replay',node.loading],['Quality / publish',node.quality]].filter(([,v])=>v).map(([key,value])=>`<dt>${e(key)}</dt><dd>${e(value)}</dd>`).join('')}</dl><div class="overview-stats"><div class="overview-stat"><span>NODE CON TRỰC TIẾP</span><strong>${children.length}</strong></div><div class="overview-stat"><span>RELATION LIÊN QUAN NHÁNH</span><strong>${links.length}</strong></div><div class="overview-stat"><span>TÀI LIỆU THAM CHIẾU</span><strong>${docs.length}</strong></div></div><p class="muted">Thông tin model/tài liệu; không xác nhận service đang chạy hoặc data quality đang pass.</p>`;
    else if(tab==='content'){
      if(!docs.length){body.innerHTML='<div class="empty-state">Chưa có tài liệu tương ứng trong thư viện. Mô tả và contract nằm ở Tổng quan; file repo nằm ở Bằng chứng.</div>';return;}
      const doc=docs.find(d=>d.id===docId)||docs[0];docId=doc.id;
      body.innerHTML=`<label class="node-document-choice">Tài liệu<select data-record-doc>${docs.map(d=>`<option value="${e(d.id)}" ${d.id===doc.id?'selected':''}>${e(d.title)}</option>`).join('')}</select></label><div class="node-document-reader"></div>`;
      body.querySelector('[data-record-doc]').onchange=event=>{docId=event.target.value;render();};
      mountReader(body.querySelector('.node-document-reader'),doc,data,readState,node.section||'').catch(()=>{if(body.isConnected)body.querySelector('.node-document-reader').textContent='Không hiển thị được tài liệu. Thử chọn tài liệu khác.';});
    }else if(tab==='relations')body.innerHTML=`<h3>Quan hệ phân cấp</h3><p>Node cha: ${e(parent?.label||'Cấp gốc')}</p><ul>${children.map(n=>`<li>${e(n.label)}</li>`).join('')||'<li>Không có node con trực tiếp.</li>'}</ul><h3>Luồng dữ liệu / điều phối / metadata</h3><div class="workflow-link-list">${links.map(edge=>`<div class="workflow-link"><div><strong>${e(project.nodes.find(n=>n.id===edge.from)?.label||edge.from)} → ${e(project.nodes.find(n=>n.id===edge.to)?.label||edge.to)}</strong><small>${e(edge.kind)} · ${e(edge.label||'Chưa ghi ý nghĩa')}</small></div></div>`).join('')||'<p>Không có execution edge liên quan nhánh này. Quan hệ cha–con không tự tạo execution dependency.</p>'}</div>`;
    else body.innerHTML=`<h3>File bằng chứng trong repo</h3><ul class="inspector-evidence">${(node.evidence||[]).map(file=>`<li><code>${e(file)}</code></li>`).join('')||'<li>Chưa gắn file repo; không đọc hoặc thực thi source tự động.</li>'}</ul><h3>Tài liệu trong thư viện</h3><ul class="inspector-evidence">${docs.map(doc=>`<li><code>${e(doc.id)}</code></li>`).join('')||'<li>Chưa có tài liệu tương ứng.</li>'}</ul>`;
  }
  render();
}
