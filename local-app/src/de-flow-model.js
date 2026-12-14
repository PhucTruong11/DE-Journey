import {groupTechnologies} from './diagram-model.js';

const steps={
  contract:['Câu hỏi & contract','source','question,grain,domain,flow','Quyết định kinh doanh → metric, grain, key, population, timezone và SLA. Chốt tiêu chí chấp nhận trước khi chọn stack.'],
  source:['Nguồn & input','source','api,formats','API/database/file/web capture → source contract, quyền truy cập, schema, định dạng và độ phủ dữ liệu.'],
  extract:['Extract / ingestion','ingestion','python,raw,incremental,cdc','Source scope → batch/event có định danh. Phân trang, retry có giới hạn, checkpoint và replay; watermark chỉ tiến sau khi ghi bền vững.'],
  load:['Load / raw landing','raw','raw,formats,incremental,lakehouse','Payload nguồn → raw/bronze + metadata batch. Giữ fidelity, lịch sử cần thiết và khả năng replay; raw không đồng nghĩa dữ liệu đã sạch.'],
  clean:['Clean / standardize','clean','clean,incremental','Raw → dữ liệu có kiểu và quy tắc chuẩn. Parse string/date/timezone, quarantine, dedup, schema drift và late corrections.'],
  model:['Model / marts','model','modeling,sql,dbt','Dữ liệu chuẩn → fact/dimension/mart đúng grain. Xử lý join fanout, history, incremental scope và metric definition.'],
  transform:['Transform trước đích','clean','clean,modeling,incremental','Extract → clean, dedup, join và model bằng Python/Spark trước khi load target. Có thể lưu bản extract riêng để replay; đây chưa phải load warehouse đích.'],
  target:['Load target','model','raw,modeling,incremental','Dữ liệu đã transform → bảng/file đích. Kiểm transaction boundary, upsert/replace, idempotency và load ledger.'],
  publish:['Validate → publish','model','publish,gx,architecture','Candidate → kiểm schema/key/time coverage, đối soát control totals → approved release. Có lỗi thì giữ publication boundary, không tự coi task xanh là metric đúng.'],
  serve:['Serve → insight','serve','looker,publish,feast','Approved release → SQL/BI/API/features. Kiểm semantic joins, freshness cho consumer và version đang được phục vụ.'],
  orchestrate:['Điều phối & recovery','control','airflow,runtime','Control plane gọi ingestion/compute/quality jobs theo dependencies, lịch và readiness. Retry, backfill và resource policy không thay cho idempotent writes.'],
  govern:['Metadata & lineage','control','lineage,dbt,architecture','Schema, owner, contracts và dataset/run evidence → catalog, lineage, impact analysis. Dependency graph và runtime evidence là hai nguồn riêng.'],
  operate:['Delivery & quan sát','observe','cicd,observe,runtime','Code/config → kiểm tra và phát hành; metrics/logs/alerts → điều tra sự cố theo project, run, task và input window.'],
  stream:['Nhánh streaming / ML','ingestion','kafka,flink,feast','Nhánh theo case: event log → xử lý state/event time → dữ liệu phục vụ hoặc features. Chọn sink/replay/checkpoint theo yêu cầu; không thay toàn bộ batch flow một cách tự động.'],
};
// Tool choices describe roles, not a stack that must be installed together.
const tools={
  source:[['api','HTTP API / crawling','api','local','Theo nguồn: HTTP/pages hoặc web capture có quyền và phạm vi rõ.'],['formats','JSON · CSV · Parquet','formats','local','Input serialization và schema; Parquet là file format, không tự cung cấp giao dịch bảng.']],
  extract:[['python','Python ingestion','python','local','Bắt đầu với bounded I/O, validation, retry, state và durable commit.'],['kafka','Kafka / Redpanda','kafka,cdc','scale','Nhánh event log khi cần retention, consumers độc lập và replay; không bắt buộc cho batch.']],
  load:[['postgresql','PostgreSQL','sql','local','Lựa chọn target/raw có SQL và transaction; thiết kế schema, key và commit.'],['duckdb','DuckDB + Parquet','duckdb','local','Lựa chọn phân tích local trên file; tự xác định writer/replay/publication protocol.'],['iceberg','Apache Iceberg','iceberg','scale','Bảng lake có metadata/snapshots; cần engine, storage và catalog phù hợp.'],['lakekeeper','Lakekeeper catalog','lakekeeper','scale','Iceberg REST Catalog; tách catalog khỏi object storage và compute.'],['bigquery','BigQuery','bigquery','scale','Cloud warehouse; cân nhắc partition, incremental và chi phí query.'],['redshift','Amazon Redshift','redshift','scale','Cloud warehouse MPP; cân nhắc COPY/MERGE, layout và capacity.'],['databricks','Databricks','databricks','scale','Nền tảng lakehouse, compute và governance; không phải một database local nhỏ.']],
  clean:[['python','Python','python','local','Làm sạch record và validate schema trước/ngoài SQL khi cần.'],['sql','SQL','sql,clean','local','Transform trong target: parse, safe casts, dedup và joins theo grain.'],['spark','Spark / PySpark','spark','scale','Phân tán xử lý khi dữ liệu/compute cần; hiểu shuffle, partition và recovery.']],
  model:[['dbt','dbt','dbt','local','Quản lý transformation graph và SQL trên adapter/target; không tự ingest source.'],['sql','SQL modeling','sql,modeling','local','Fact/dimension, join cardinality, window functions và reconciliation.'],['spark','Spark / PySpark','spark','scale','Model bằng distributed DataFrame/SQL khi phù hợp workload.'],['trino','Trino','trino','scale','SQL query/federation trên connector; write/transaction phụ thuộc connector.']],
  transform:[['python','Python transform','python,sql','local','Clean/model trước đích; output batch có contract để load lại an toàn.'],['spark','Spark / PySpark','spark','scale','Pre-load transforms phân tán; thiết kế schema, partition và commit.']],
  target:[['postgresql','PostgreSQL','sql','local','Load dữ liệu đã transform bằng transaction/upsert phù hợp.'],['duckdb','DuckDB + Parquet','duckdb','local','Target local gọn; phân biệt ghi file nguyên tử với table transaction.'],['bigquery','BigQuery','bigquery','scale','Target warehouse cho output đã transform.'],['redshift','Amazon Redshift','redshift','scale','Target warehouse; thiết kế load scope và merge semantics.'],['iceberg','Apache Iceberg','iceberg','scale','Target lake table qua engine/catalog tương thích.']],
  publish:[['dbt','dbt tests & artifacts','dbt','local','Kiểm resource/model đã build; reconcile/publish cần protocol của project.'],['gx','Great Expectations','gx','scale','Validation framework cho Python/Spark và quality evidence.']],
  serve:[['sql','SQL / dashboard consumer','sql,publish','local','Chỉ phục vụ relation/release đã duyệt; công cụ BI/API tùy consumer.'],['looker','Looker','looker','scale','Semantic layer, measures và joins cho BI có quản trị.'],['clickhouse','ClickHouse','clickhouse','scale','OLAP serving cho workload phù hợp; hiểu MergeTree và version semantics.'],['feast','Feast','feast','scale','Nhánh ML: point-in-time offline features và online retrieval khi cần.']],
  orchestrate:[['python','Python runner / lịch đơn giản','python','local','Khởi đầu với ít bước, metadata run rõ và cơ chế gọi lại an toàn.'],['airflow','Apache Airflow','airflow','local','Thêm khi cần nhiều dependencies, lịch/recovery và quan sát task; cân nhắc tài nguyên runtime.']],
  govern:[['dbt','dbt docs & manifest','dbt','local','Metadata/dependency của transformation graph; artifacts có phiên bản và thời điểm.'],['lineage','OpenLineage + DataHub','lineage','scale','Run/dataset events, catalog và impact xuyên hệ thống theo integration đã cấu hình.']],
  operate:[['runtime','Git · Linux · Docker','runtime','local','Version code/config và hiểu isolation/resources; không cần bật mọi service để xem flow.'],['cicd','GitHub Actions / Jenkins','cicd','local','Kiểm thay đổi và phát hành có evidence; chọn một CI theo môi trường.'],['observe','Grafana · Loki','observe','scale','Collectors/metrics/logs và dashboard giám sát; không tự có số liệu nếu chưa nối nguồn.']],
  stream:[['kafka','Kafka / Redpanda','kafka,cdc','scale','Event log: partition/key, offsets, retention và replay.'],['flink','Apache Flink','flink','scale','Engine stateful: event time, watermarks, checkpoints và sink guarantees.'],['feast','Feast','feast','scale','Feature serving: offline/online store và point-in-time lookup, khi project có ML consumer.']],
};
const title=value=>String(value).replace(/[`*]/g,'').replace(/^\d+\s*[.·:—-]\s*/,'').trim();
const slug=value=>String(value).replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/[`*]/g,'').trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu,'').replace(/\s+/g,'-');
const base=(id,label,parentId,stage,badge,description,topicIds=[])=>({id,label,parentId,stage,badge,description,topicIds,tech:'',status:'planned',evidence:[],x:48,y:78,docIds:[]});

const stepOrder=process=>process==='elt'?['contract','source','extract','load','clean','model','publish','serve']:['contract','source','extract','transform','target','publish','serve'];

export function buildDEFlow(data,{process='elt',level='local',support=true}={}){
  process=process==='etl'?'etl':'elt';level=level==='scale'?'scale':'local';
  const order=stepOrder(process);
  const nodes=[],edges=[];
  function documents(ids){return data.documents.filter(d=>ids.includes(d.topicId)).sort((a,b)=>a.id.localeCompare(b.id));}
  function addReferences(node){node.docIds=documents(node.topicIds).map(d=>d.id);}
  function addTool(step,definition){
    const [toolId,label,topics,minLevel,note]=definition;if(minLevel==='scale'&&level==='local')return;
    if(process==='etl'&&step==='publish'&&toolId==='dbt')return;
    const parentId=`${process}-${step}`,node=base(`${parentId}-${toolId}`,label,parentId,steps[step][1],minLevel==='scale'?'Tùy workload':'Lựa chọn local',note,topics.split(','));
    node.toolId=toolId;node.tech=label;node.nodeType='technology';node.condition=note;addReferences(node);nodes.push(node);
    const docs=node.topicIds.flatMap(id=>{
      const all=documents([id]),detail=all.filter(d=>!d.id.endsWith('/README.md'));
      return detail.length?detail:all;
    });
    for(const [index,doc] of docs.slice(0,12).entries()){
      const resource=base(`${node.id}-r${index}`,title(doc.title),node.id,node.stage,'Phân hệ',`Phân hệ từ tài liệu: ${doc.title}`,node.topicIds);resource.docIds=[doc.id];resource.nodeType='resource';resource.toolId=toolId;nodes.push(resource);
      const counts=new Map();
      for(const [hIndex,h] of doc.headings.entries()){
        if(h.level>4)continue;const name=slug(h.text),count=(counts.get(name)||0)+1;counts.set(name,count);
        if(h.level!==2)continue;
        const concept=base(`${resource.id}-h${hIndex}`,title(h.text),resource.id,node.stage,'Khái niệm',`Nội dung thuộc “${doc.title}”. Mở tài liệu để xem giải thích, case, sơ đồ và nguồn.`,node.topicIds);
        concept.docIds=[doc.id];concept.section=count===1?name:`${name}-${count}`;concept.nodeType='concept';concept.toolId=toolId;nodes.push(concept);
      }
    }
  }
  for(const [index,step] of [...order,...(support?['orchestrate','govern','operate',...(level==='scale'?['stream']:[])]:[])].entries()){
    const [label,stage,topics,description]=steps[step],main=index<order.length,node=base(`${process}-${step}`,`${main?String(index+1).padStart(2,'0'):'↳'} · ${label}`,'',stage,main?'Bước chính':'Bước bổ trợ',description,topics.split(',').filter(id=>level==='scale'||!['lakehouse','cdc','gx','lineage','observe','looker','feast'].includes(id)));
    node.stepId=step;node.nodeType='step';node.stageLabel=step==='target'?'LOAD TARGET':step==='contract'?'BUSINESS / CONTRACT':step==='transform'?'TRANSFORM':null;node.tech=main?'Input → xử lý → output':'Control / metadata / operations';addReferences(node);
    const extra=index-order.length,row=main?Math.floor(index/3):Math.ceil(order.length/3)+Math.floor(extra/3),column=main?(row%2?2-index%3:index%3):extra%3;
    node.x=48+column*400;node.y=78+row*190;nodes.push(node);
    for(const topicId of node.topicIds){
      const topic=data.topics.find(t=>t.id===topicId);if(!topic)continue;
      const concept=base(`${node.id}-step-${topicId}`,topic.title,node.id,stage,'Công việc / contract',topic.summary,[topicId]);concept.nodeType='work';addReferences(concept);nodes.push(concept);
    }
    for(const tool of tools[step]||[])addTool(step,tool);
  }
  for(let index=1;index<order.length;index++)edges.push({id:`${process}-edge-${index}`,from:`${process}-${order[index-1]}`,to:`${process}-${order[index]}`,kind:index===1?'metadata':'data',label:index===1?'scope / contract':'input → output'});
  if(support){
    for(const step of ['extract',...(process==='elt'?['clean','model']:['transform','target']),'publish'])edges.push({id:`${process}-control-${step}`,from:`${process}-orchestrate`,to:`${process}-${step}`,kind:'control',label:'schedule / recovery'});
    edges.push({id:`${process}-metadata`,from:`${process}-publish`,to:`${process}-govern`,kind:'metadata',label:'schema / lineage / evidence'},{id:`${process}-observe`,from:`${process}-orchestrate`,to:`${process}-operate`,kind:'metadata',label:'run / logs / metrics'});
  }
  // Child scopes show alternatives and concepts, not invented execution dependencies.
  const rows=new Map();for(const node of nodes.filter(n=>n.parentId)){const index=rows.get(node.parentId)||0;node.x=48+(index%3)*400;node.y=78+Math.floor(index/3)*148;rows.set(node.parentId,index+1);}
  return {name:`${process.toUpperCase()} process`,nodes,edges,process,level,mainSteps:order.length};
}

export function relatedComponents(project,node){
  if(!project)return [];
  if(node.toolId)return project.nodes.filter(n=>groupTechnologies([n]).some(group=>group.id===node.toolId));
  const stage=node.stage;return project.nodes.filter(n=>n.stage===stage);
}

export function loadFlowPreferences(storage){
  try{
    storage??=localStorage;
    const current=storage.getItem('de-atlas-flow-v2'),raw=current||storage.getItem('de-atlas-flow-v1');if(!raw||raw.length>250000)return {};
    const parsed=JSON.parse(raw);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return {};
    const positions=current?Object.fromEntries(Object.entries(parsed.positions||{}).filter(([id,p])=>/^[\w-]{1,200}$/.test(id)&&p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.y>=0&&p.x<=1000000&&p.y<=1000000).slice(0,1500)):{};
    const expanded=current&&Array.isArray(parsed.expanded)?parsed.expanded.filter(id=>typeof id==='string'&&/^[\w-]{1,200}$/.test(id)).slice(0,1500):undefined;
    return {process:parsed.process==='etl'?'etl':'elt',level:parsed.level==='scale'?'scale':'local',support:parsed.support!==false,positions,expanded,viewMode:current&&['overview','detail','custom'].includes(parsed.viewMode)?parsed.viewMode:'overview'};
  }catch{return {};}
}

export function renderStageNav(process,step){
  const menu=document.querySelector('#stage-nav');
  if(!menu)return;
  if(menu.dataset.mode!==process){
    menu.dataset.mode=process;
    document.querySelector('.path-label').textContent='Các bước '+process.toUpperCase();
    const labels={contract:'Câu hỏi & hợp đồng',source:'Nguồn dữ liệu',extract:'Thu thập',load:'Lưu dữ liệu thô',clean:'Làm sạch',model:'Mô hình hóa',transform:'Biến đổi',target:'Nạp vào đích',publish:'Kiểm định',serve:'Phục vụ dữ liệu'};
    menu.innerHTML=stepOrder(process).map((id,i)=>`<a data-step="${id}" href="#map?step=${id}&mode=${process}"><b>${String(i+1).padStart(2,'0')}</b>${labels[id]}</a>`).join('');
  }
  for(const a of menu.children)a.classList.toggle('active',a.dataset.step===step);
}
