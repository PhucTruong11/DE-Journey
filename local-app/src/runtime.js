import {escapeHtml as e} from './state.js';

const date=value=>value?new Date(value).toLocaleString('vi-VN'):'—';
const connectionLabels={connected:'Đã đọc Airflow API',offline:'Không truy cập được Airflow','authentication-required':'Cần token chỉ đọc','permission-denied':'Tài khoản không có quyền đọc','no-runs':'DAG chưa có run',partial:'Đọc chưa đầy đủ','not-configured':'Chưa cấu hình connector','configuration-error':'Cấu hình chưa hợp lệ'};
const stateLabels={success:'Thành công',failed:'Lỗi',upstream_failed:'Bị chặn bởi upstream',up_for_retry:'Chờ retry',queued:'Trong hàng đợi',running:'Đang chạy',scheduled:'Đã lên lịch',skipped:'Bỏ qua',none:'Chưa chạy',pass:'Pass',warn:'Cảnh báo',error:'Lỗi kiểm tra',unknown:'Chưa đủ bằng chứng'};
const badge=(state,live=true)=>`<span class="runtime-badge ${live&&['pass','success'].includes(state)?'good':live&&['error','failed'].includes(state)?'bad':''}">${e(stateLabels[state]||state||'Chưa biết')}</span>`;

function evidence(value,kind,live){
  if(!value)return '<p class="muted">Chưa đọc được bằng chứng của run này.</p>';
  const source=value.source==='dbt-artifact'?'dbt artifact':value.source==='airflow-log-summary'?'Tóm tắt dbt từ task log':'Chưa có kết quả dbt';
  const counts=value.counts?Object.entries(value.counts).map(([key,count])=>`<span><b>${e(String(count))}</b> ${e(key)}</span>`).join(''):'';
  return `${badge(value.status||'unknown',live)}<p class="runtime-meta">${e(source)}${value.taskId?` · ${e(value.taskId)} · attempt ${value.attempt}`:''}${value.taskState?` · task ${e(value.taskState)}`:''}</p>${value.generatedAt?`<p class="runtime-meta">Artifact: ${e(date(value.generatedAt))}</p>`:''}${counts?`<div class="runtime-counts">${counts}</div>`:''}${value.reason?`<p class="muted">Chưa xác minh được: ${e(value.reason)}.</p>`:''}${value.artifactWarning?`<p class="muted">Artifact mirror: ${e(value.artifactWarning)}. Đang dùng bằng chứng task log nếu có.</p>`:''}${value.source==='airflow-log-summary'?'<p class="muted">Đây là kết quả trích từ log đúng run/attempt, không thay thế toàn bộ artifacts. Không hiển thị raw log hoặc SQL.</p>':''}${value.rows?.length?`<div class="runtime-table" role="region" tabindex="0" aria-label="${kind==='freshness'?'Chi tiết freshness':'Chi tiết data tests'}"><table><thead><tr><th>${kind==='freshness'?'Source':'Data test'}</th><th>Kết quả</th>${kind==='freshness'?'<th>Max loaded at</th><th>Lúc kiểm tra</th>':'<th>Số vi phạm</th>'}</tr></thead><tbody>${value.rows.map(row=>`<tr><td><code>${e(row.id)}</code></td><td>${badge(row.status,live&&value.runScoped)}</td>${kind==='freshness'?`<td>${e(date(row.maxLoadedAt))}</td><td>${e(date(row.checkedAt))}</td>`:`<td>${row.failures??'—'}</td>`}</tr>`).join('')}</tbody></table></div>`:''}${value.truncated?'<p class="muted">Kết quả vượt giới hạn hiển thị; không suy ra toàn bộ checks đã pass.</p>':''}`;
}

const BASE_POLL_MS=30000,MAX_BACKOFF_MS=300000;
const PAUSE_CONNECTIONS=new Set(['authentication-required','permission-denied','not-configured','configuration-error']);
export function nextPollDelayMs(connection,failureStreak=0){
  if(PAUSE_CONNECTIONS.has(connection))return null;
  if(!connection||connection==='connected'||connection==='no-runs'||connection==='partial')return BASE_POLL_MS;
  return Math.min(MAX_BACKOFF_MS,BASE_POLL_MS*(2**Math.min(Math.max(0,failureStreak-1),4)));
}

export function mountRuntime(container,project){
  let disposed=false,busy=false,automatic=true,result=null,showAll=false,failureStreak=0,timer=null,nextDueAt=0;let requestController;
  container.innerHTML=`<div class="runtime-toolbar"><div><div class="eyebrow">RUNTIME / READ ONLY</div><h2>Run, freshness & data quality</h2><p>Quan sát bằng chứng đã có. Theo dõi không tạo run hoặc chạy lại dbt.</p></div><div class="project-actions"><label class="runtime-auto"><input id="runtime-auto" type="checkbox" checked> Tự làm mới</label><button id="runtime-refresh">Kiểm tra ngay</button></div></div><p id="runtime-checking" class="runtime-meta" role="status">Đang đọc trạng thái…</p><div id="runtime-result"></div>`;
  const body=container.querySelector('#runtime-result'),button=container.querySelector('#runtime-refresh'),check=container.querySelector('#runtime-checking');
  function clearPoll(){if(timer){clearTimeout(timer);timer=null;}}
  function schedulePoll(){
    clearPoll();
    if(disposed||!automatic)return;
    const delay=nextPollDelayMs(result?.connection,failureStreak);
    if(delay===null){nextDueAt=0;return;}
    nextDueAt=Date.now()+delay;
    if(typeof document!=='undefined'&&document.hidden)return;
    timer=setTimeout(()=>{timer=null;if(!disposed&&automatic&&!(typeof document!=='undefined'&&document.hidden))refresh(false);},delay);
  }
  function statusSummary(){
    if(!automatic)return 'cập nhật thủ công';
    const delay=nextPollDelayMs(result?.connection,failureStreak);
    if(delay===null)return 'tạm dừng tự làm mới (cần sửa cấu hình/quyền rồi bấm Kiểm tra ngay)';
    const seconds=Math.round(delay/1000);
    return delay>BASE_POLL_MS?`tự thử lại sau ${seconds} giây (backoff)`:`tự làm mới mỗi ${seconds} giây khi tab hiển thị`;
  }
  function render(){
    if(disposed||!result)return;
    const current=result.connection==='connected'||result.connection==='no-runs',observed=current||result.connection==='partial'?result:result.lastObserved;
    const run=observed?.runs?.[0],tasks=observed?.tasks||[],failed=tasks.filter(t=>t.state==='failed'),blocked=tasks.filter(t=>t.state==='upstream_failed'),retrying=tasks.filter(t=>t.state==='up_for_retry');
    check.textContent=`Kiểm tra: ${date(result.checkedAt)} · cache tối đa 10 giây · ${statusSummary()}`;
    body.innerHTML=`<div class="runtime-connection ${current?'connected':''}" role="status"><strong>${e(connectionLabels[result.connection]||'Không đọc được trạng thái')}</strong><span>${result.dagId?`DAG ${e(result.dagId)}`:''}${typeof result.paused==='boolean'?` · lịch ${result.paused?'đang pause':'đang bật'}`:''}</span>${result.airflowUrl?`<a href="${e(result.airflowUrl)}/dags/${encodeURIComponent(result.dagId)}" target="_blank" rel="noopener noreferrer">Mở Airflow ↗</a>`:''}</div>${!current?`<div class="bottom-note">${result.connection==='offline'?'API Airflow chưa truy cập được. Docker Engine đang bật không có nghĩa các service Airflow đã chạy. Atlas giữ nguyên lifecycle và lịch pipeline.':result.connection==='authentication-required'||result.connection==='permission-denied'?'Cần token của tài khoản Viewer hoặc role được giới hạn DAG này. Token chỉ đặt ở file local phía server; không nhập vào model hoặc gửi qua chat.':'Kiểm tra cấu hình connector và quyền đọc. Không tự chuyển sang tài khoản admin.'}${result.reason?` Mã: ${e(result.reason)}.`:''}</div>`:''}${result.stale?`<div class="runtime-stale">Bằng chứng bên dưới được quan sát lần cuối ${e(date(observed.checkedAt))}; không phải trạng thái hiện tại.</div>`:''}<div class="runtime-cards"><section class="project-card"><h3>Run được tạo gần nhất</h3>${run?`${badge(run.state,current)}<code class="runtime-run-id">${e(run.id)}</code><dl class="runtime-dates"><dt>Bắt đầu</dt><dd>${e(date(run.startedAt))}</dd><dt>Kết thúc</dt><dd>${e(date(run.endedAt))}</dd><dt>Logical date</dt><dd>${e(date(run.logicalDate))}</dd></dl>`:'<p>Chưa có run được xác minh qua API.</p>'}</section><section class="project-card"><h3>Task cần chú ý</h3><div class="runtime-counts"><span><b>${observed?failed.length:'—'}</b> lỗi</span><span><b>${observed?blocked.length:'—'}</b> bị chặn</span><span><b>${observed?retrying.length:'—'}</b> chờ retry</span></div><p class="muted">Task xanh không tự chứng minh freshness hoặc metric đúng.</p>${observed?.tasksTruncated?'<p class="muted">Danh sách task chưa đầy đủ; các số đếm là phạm vi đã đọc.</p>':''}</section><section class="project-card"><h3>Source freshness của run</h3>${evidence(observed?.freshness,'freshness',current)}</section><section class="project-card"><h3>Data quality của run</h3>${evidence(observed?.quality,'quality',current)}${observed?.reconciliation?`<p class="runtime-meta">Task reconcile: ${e(observed.reconciliation.taskState)}. Đây là trạng thái task, chưa phải số liệu đối soát chi tiết.</p>`:''}</section></div>${tasks.length?`<section class="project-card"><div class="project-actions"><h2>Tasks · ${e(run.id)}</h2><button id="runtime-tasks-filter">${showAll?'Chỉ task cần chú ý':'Tất cả tasks'}</button></div><div class="runtime-table" role="region" tabindex="0" aria-label="Trạng thái task Airflow"><table><thead><tr><th>Task</th><th>Trạng thái</th><th>Try</th><th>Bắt đầu</th><th>Kết thúc</th></tr></thead><tbody>${tasks.filter(task=>showAll||['failed','upstream_failed','up_for_retry'].includes(task.state)).map(task=>`<tr><td><code>${e(task.id)}</code>${task.mapIndex>=0?` [${task.mapIndex}]`:''}</td><td>${badge(task.state,current)}</td><td>${task.attempt}</td><td>${e(date(task.startedAt))}</td><td>${e(date(task.endedAt))}</td></tr>`).join('')||'<tr><td colspan="5">Không có task lỗi/chờ retry trong phạm vi đã đọc.</td></tr>'}</tbody></table></div></section>`:''}${observed?.runs?.length?`<details class="project-card runtime-history"><summary>5 run gần đây · xếp theo thứ tự tạo mới nhất</summary><div class="runtime-table"><table><thead><tr><th>Run ID</th><th>State</th><th>Bắt đầu</th><th>Kết thúc</th></tr></thead><tbody>${observed.runs.map(item=>`<tr><td><code>${e(item.id)}</code></td><td>${badge(item.state,current)}</td><td>${e(date(item.startedAt))}</td><td>${e(date(item.endedAt))}</td></tr>`).join('')}</tbody></table></div></details>`:''}${result.localArtifacts?`<details class="project-card runtime-history"><summary>Artifacts local · chưa gắn với Airflow run</summary><p class="muted">Đọc từ dbt/target của repo. Có thể là CLI/test hoặc kết quả cũ. Những kết quả này không được dùng để đánh dấu run mới nhất pass.</p><h3>Freshness tại thời điểm artifact</h3>${evidence(result.localArtifacts.freshness,'freshness',false)}<h3>Data tests tại thời điểm artifact</h3>${evidence(result.localArtifacts.quality,'quality',false)}</details>`:''}<div class="bottom-note">Theo dõi giới hạn ở DAG đã liên kết. Connector gọi GET API và đọc artifacts có sẵn; không có thao tác trigger, clear, retry, unpause, build hoặc backfill.</div>`;
    const qualityNote=document.createElement('p');qualityNote.className='runtime-meta';qualityNote.textContent='Data quality chỉ mô tả checks trong lần gọi dbt được quan sát; chưa xác minh đủ inventory của release. Với legacy dbt build, tổng trong log còn gồm model/seed, không chỉ data tests.';body.querySelector('.runtime-cards .project-card:last-child')?.append(qualityNote);
    const statusLine=body.querySelector('.runtime-connection span');if(statusLine&&typeof result.paused==='boolean')statusLine.textContent=`DAG ${result.dagId} · ${result.paused?'paused':'unpaused'}`;
    if(result.health){const health=document.createElement('p');health.className='runtime-meta';health.textContent=`Control plane: metadata ${result.health.metadatabase} · scheduler ${result.health.scheduler} · DAG processor ${result.health.dag_processor}. Unpaused không đồng nghĩa scheduler đang hoạt động.`;body.querySelector('.runtime-connection').after(health);}
    if(run?.endedAt){const observedAt=document.createElement('p');observedAt.className='runtime-meta';const hours=Math.max(0,Math.floor((Date.now()-Date.parse(run.endedAt))/3600000));observedAt.textContent=`Kết quả checks thuộc run kết thúc ${date(run.endedAt)} (${hours} giờ trước), không phải kiểm freshness/data quality mới tại thời điểm mở web.`;body.querySelector('.runtime-cards').before(observedAt);}
    body.querySelector('#runtime-tasks-filter')?.addEventListener('click',()=>{showAll=!showAll;render();body.querySelector('#runtime-tasks-filter').focus();});
  }
  async function refresh(manual=false){
    if(disposed||busy||!container.isConnected)return;
    clearPoll();if(manual)failureStreak=0;
    busy=true;button.disabled=true;check.textContent='Đang đọc API và artifacts…';requestController=new AbortController();
    try{
      const response=await fetch(`/api/projects/${encodeURIComponent(project.id)}/runtime`,{headers:{'X-Atlas-Client':'1'},signal:requestController.signal});
      if(!response.ok)throw new Error();
      const next=await response.json();
      if(!disposed){
        result=next;
        failureStreak=(next.connection==='connected'||next.connection==='no-runs'||next.connection==='partial')?0:failureStreak+1;
        render();
      }
    }catch(error){
      if(!disposed&&error.name!=='AbortError'){
        failureStreak+=1;
        const old=result;const previous=old&&(old.connection==='connected'||old.connection==='partial'||old.connection==='no-runs'?old:old.lastObserved);
        result={checkedAt:new Date().toISOString(),connection:'atlas-unavailable',dagId:old?.dagId,airflowUrl:old?.airflowUrl,localArtifacts:old?.localArtifacts,...(previous?{lastObserved:previous,stale:true}:{})};
        render();
        check.textContent=`Mất kết nối connector Atlas. Bằng chứng cũ chưa được xác minh lại · ${statusSummary()}`;
      }
    }finally{busy=false;if(!disposed){button.disabled=false;schedulePoll();}}
  }
  const onVisibility=()=>{
    if(disposed||!automatic)return;
    if(document.hidden){clearPoll();return;}
    const delay=nextPollDelayMs(result?.connection,failureStreak);
    if(delay===null)return;
    if(Date.now()>=nextDueAt)refresh(false);
    else{clearPoll();timer=setTimeout(()=>{timer=null;if(!disposed&&automatic&&!document.hidden)refresh(false);},Math.max(500,nextDueAt-Date.now()));}
  };
  button.onclick=()=>refresh(true);
  container.querySelector('#runtime-auto').onchange=event=>{automatic=event.target.checked;if(automatic)schedulePoll();else clearPoll();render();};
  if(typeof document!=='undefined')document.addEventListener('visibilitychange',onVisibility);
  refresh(true);
  return ()=>{disposed=true;clearPoll();requestController?.abort();if(typeof document!=='undefined')document.removeEventListener('visibilitychange',onVisibility);};
}
