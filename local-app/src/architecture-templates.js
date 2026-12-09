import { layoutNodes } from './diagram-model.js';

// Templates are design suggestions, never evidence of an implemented system.
export const architectureTemplates = [
  {id:'blank',name:'Canvas trống',mode:'CUSTOM',level:'Tùy chọn',summary:'Tự dựng kiến trúc, nhóm node và hợp đồng dữ liệu.',fit:'Khi đã có thiết kế riêng hoặc cần mô hình hóa một repo hiện có.',tradeoff:'Tự xác định input/output, grain và ranh giới publish.',steps:[]},
  {id:'local-elt',name:'Batch ELT · máy cá nhân',mode:'ELT',level:'Khởi đầu',summary:'API → Python → raw → DuckDB / dbt → mart → dashboard.',fit:'Báo cáo theo giờ/ngày; dữ liệu vừa khả năng xử lý một máy.',tradeoff:'Một writer; chưa có ACID đa writer trên Parquet thuần.',steps:[
    ['source','API / CSV','API','source','Contract, pagination, rate limit','Chốt business key, schema và timezone của nguồn.'],
    ['ingest','Python ingestion','Python','ingestion','Retry, checkpoint, replay','Đọc theo cửa sổ có lookback; ghi thành công rồi mới nâng watermark.'],
    ['raw','Raw payload','Parquet','raw','Manifest, ingestion metadata','Giữ payload gốc ở JSON nếu cần; Parquet là bản typed. Lưu run_id và ingested_at.'],
    ['clean','Staging / clean','dbt','clean','source(), cast, dedup','Raw → kiểu dữ liệu chuẩn; parse lỗi vào quarantine, không âm thầm bỏ row.'],
    ['mart','Business marts','dbt','model','ref(), grain, tests','Chốt grain trước join; kiểm tra unique key và reconcile trước publish.'],
    ['serve','Analytics','DuckDB','serve','SQL, metrics, dashboard','Đọc mart đã qua quality gate; ghi định nghĩa metric và độ trễ cho người dùng.'] ]},
  {id:'warehouse-elt',name:'Cloud warehouse ELT',mode:'ELT',level:'Mở rộng',summary:'Extract → raw warehouse → dbt → semantic / BI.',fit:'Nhiều người dùng BI, cần SQL compute và phân quyền tập trung.',tradeoff:'Kiểm soát chi phí scan, partition và lịch chạy. BigQuery / Redshift là lựa chọn thay thế theo hệ sinh thái.',steps:[
    ['source','Operational sources','API','source','Schema, CDC / export','Chốt quyền truy cập, giới hạn nguồn và business key.'],
    ['ingest','Managed / Python extract','Python','ingestion','Incremental, landing','Checkpoint sau khi ghi raw bền vững; retry có idempotency.'],
    ['raw','Warehouse raw','BigQuery','raw','Partition, audit columns','Giữ lịch sử tải và payload cần replay; BigQuery có thể thay bằng Redshift.'],
    ['stage','Staging','dbt','clean','source(), freshness, cast','Freshness đo độ mới theo loaded_at; không thay cho đầy đủ dữ liệu.'],
    ['mart','Dimensional models','dbt','model','Incremental, snapshot, tests','Snapshot lưu lịch sử thay đổi; incremental cần unique key và late-data policy.'],
    ['bi','Metrics & BI','Looker','serve','Semantic model, access','Metric dùng một định nghĩa, kiểm soát fanout và quyền theo người dùng.'] ]},
  {id:'etl',name:'ETL · chuẩn hóa trước load',mode:'ETL',level:'Theo ràng buộc',summary:'Extract → validate / transform → load warehouse → BI.',fit:'Cần loại PII trước khi vào kho đích hoặc schema đích nghiêm ngặt.',tradeoff:'Vẫn cần landing có kiểm soát để replay; transform trước load tăng trách nhiệm ingestion.',steps:[
    ['source','Source contract','CSV','source','Delimiter, encoding, schema','Xác định ngày tháng, decimal và cách biểu diễn null.'],
    ['extract','Extract / landing','Python','ingestion','Bounded batches, audit','Landing riêng theo chính sách bảo mật; không mặc định lưu PII vô hạn.'],
    ['transform','Transform before load','Python','clean','Type, mask, dedup','Parse kiểu tường minh, mask PII, quarantine record vi phạm contract.'],
    ['target','Load curated target','PostgreSQL','model','Transaction, upsert','Staging table → reconcile → transaction publish; retry không tạo trùng.'],
    ['bi','Serving / BI','SQL','serve','Metric, permission','Truy vấn bảng đã publish; ETL không loại bỏ nhu cầu modeling.'] ]},
  {id:'lakehouse',name:'Lakehouse · open tables',mode:'ELT',level:'Phân tán',summary:'Object storage + Iceberg + catalog → Spark → Trino / BI.',fit:'Cần lịch sử bảng, nhiều engine truy cập và dữ liệu vượt một máy.',tradeoff:'Có chi phí vận hành catalog, compaction và snapshot retention; Databricks + Delta là một phương án khác.',steps:[
    ['source','Source / extracts','API','source','Contract, partitions','Định nghĩa snapshot nguồn và giới hạn cửa sổ dữ liệu.'],
    ['landing','Object storage landing','S3 / MinIO','raw','Immutable batches, manifest','Lưu payload và ingestion metadata; object storage không phải query engine.'],
    ['bronze','Bronze tables','Iceberg','raw','Snapshots, schema evolution','Table format quản lý commit; file Parquet đơn lẻ không có giao dịch cấp bảng.'],
    ['spark','Silver processing','Spark / PySpark','clean','Dedup, shuffle, partition','Chuẩn hóa kiểu và xử lý skew; tránh collect dữ liệu lớn về driver.'],
    ['gold','Gold tables','Iceberg','model','Grain, merge, quality gate','Publish snapshot khi checks và reconciliation đạt yêu cầu.'],
    ['sql','Federated SQL serving','Trino','serve','Predicate pushdown, access','Trino là query engine, không phải nơi lưu file hoặc scheduler.'],
    ['catalog','REST catalog','Lakekeeper','control','Namespace, authorization','Catalog quản lý pointer/commit và quyền; không thay object storage.'] ]},
  {id:'streaming',name:'Streaming · event time',mode:'STREAM',level:'Nâng cao',summary:'Events → Kafka / Redpanda → Flink → serving + archive.',fit:'Cần cảnh báo hoặc cập nhật liên tục với yêu cầu độ trễ rõ ràng.',tradeoff:'Exactly-once phụ thuộc source, checkpoint, transaction và sink; cần đường replay và xử lý late events.',steps:[
    ['source','Event producers','API','source','Event key, event time','Contract gồm event_id, occurred_at và schema version.'],
    ['broker','Durable event log','Kafka / Redpanda','ingestion','Partitions, retention, offsets','Chọn partition key; consumer group và offset không tự chống trùng ở sink.'],
    ['processor','Stateful processing','Flink','clean','Watermark, windows, state','Chọn allowed lateness, checkpoint và đường xử lý quá trễ; đo theo SLA.'],
    ['serving','Low latency analytics','ClickHouse','serve','Dedup, aggregate, retention','Thiết kế engine/table và idempotent write theo semantics của sink.'],
    ['archive','Replay / historical lake','Iceberg','raw','Replay, backfill, audit','Archive độc lập đường phục vụ; đối soát stream với historical batch.'] ]},
];

export function templateProject(templateId,name) {
  const template=architectureTemplates.find(t=>t.id===templateId);
  if(!template)throw new Error('Mẫu kiến trúc không tồn tại.');
  const nodes=[],edges=[];
  for(const [id,label,tech,stage,concepts,description] of template.steps){
    nodes.push({id,label,tech,stage,description,grain:'Cần xác định cho case của bạn.',key:'Cần chốt business key.',time:'Chốt event time / ingestion time / timezone.',loading:'',quality:'Chốt kiểm tra trước publish.',evidence:[],status:'planned',parentId:''});
    nodes.push({id:`${id}-contract`,label:concepts,tech,stage,parentId:id,description,grain:'',key:'',time:'',loading:'',quality:'',evidence:[],status:'planned'});
  }
  const main=template.steps.filter(s=>s[0]!=='catalog');
  for(let i=1;i<main.length;i++)edges.push({id:`flow-${i}`,from:main[i-1][0],to:main[i][0],kind:'data',label:template.id==='streaming'&&main[i][0]==='archive'?'Lưu lịch sử (nhánh song song)':'Input → output'});
  if(template.id==='streaming')edges[edges.length-1].from='processor';
  if(template.id==='lakehouse')for(const target of ['bronze','gold'])edges.push({id:`catalog-${target}`,from:'catalog',to:target,kind:'metadata',label:'Catalog / commit pointer'});
  if(template.steps.length){
    nodes.push({id:'orchestrator',label:template.mode==='STREAM'?'Batch / recovery orchestration':'Orchestration',tech:'Airflow',stage:'control',parentId:'',status:'planned',description:'Lập lịch và theo dõi phụ thuộc; không thực hiện transform thay engine.',evidence:[]});
    for(const target of template.mode==='STREAM'?['archive']:[main[1][0],main[Math.max(1,main.length-2)][0]])edges.push({id:`schedule-${target}`,from:'orchestrator',to:target,kind:'control',label:template.mode==='STREAM'?'Batch recovery được lập lịch riêng':'Schedule / dependency'});
  }
  return {name:name?.trim()||template.name,description:`MẪU THIẾT KẾ ${template.mode}. ${template.fit} ${template.tradeoff}`,question:'',repositoryPath:'',repositoryUrl:'',status:'planning',nodes:layoutNodes(nodes),edges,tasks:[{id:'scope',title:'Chốt câu hỏi, grain / key, SLA và ngân sách vận hành',done:false},{id:'contracts',title:'Chốt replay / late data, quality gate và publication boundary',done:false}],links:[]};
}
