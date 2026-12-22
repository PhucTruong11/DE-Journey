# LapLapTech Analytics · bản lưu ngày 08/12/2026

> **Bản lịch sử.** Mở [case study theo mã nguồn e6ac781](../../07_LapLapTech_Pipeline/README.md) để đọc phiên bản sau. Trong bản sau, event được đọc theo block, hai lookback dùng chung cấu hình, [công bố 12 bảng Gold trong một transaction](../../07_LapLapTech_Pipeline/05_System_Architecture/README.md) đã có trong runtime. Các mục planned và checklist bên dưới chỉ phản ánh lần lưu cũ.

Ghi chú kiến trúc chuyển từ mô hình project đã lưu trong DE Atlas. Nội dung phản ánh thiết kế và ghi chú tại lần lưu, không xác nhận trạng thái vận hành hiện tại.

## Câu hỏi nghiệp vụ

Theo ngày Việt Nam, người dùng quan tâm thương hiệu/cấu hình laptop nào và đi tới những bước hành vi nào? Event reach không chứng minh conversion theo thứ tự; không có dữ liệu đơn hàng để suy ra doanh số.

Batch ELT phân tích catalog laptop và hành vi người dùng. Mô hình được đối chiếu source trong checkout ngày 08/12/2026; chưa kiểm tra service, warehouse hoặc lượt chạy hiện tại.

## Thông tin mô hình

| Thuộc tính | Giá trị |
| --- | --- |
| Trạng thái tự quản lý | active |
| Phiên bản | 3 |
| Lần lưu | 2026-12-08T13:48:02.371Z |
| Snapshot kho mã | 2026-12-08T13:48:02.370Z |

Kho mã tham chiếu https://github.com/PhucTruong11/laplaptech_pipeline

## Kiến trúc đã khai báo

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    n0["Catalog + clickstream<br/>ClickHouse"]
    n1["Extract + validate + load<br/>Python · pandas · SQLAlchemy"]
    n2["Raw source state<br/>PostgreSQL · raw"]
    n3["Source → Bronze views<br/>dbt · PostgreSQL"]
    n4["Clean + event/session models<br/>dbt · SQL"]
    n5["Business marts<br/>dbt · public_gold"]
    n6["Analytics dashboard<br/>Streamlit · Plotly"]
    n7["Schedule + task graph<br/>Airflow · Cosmos"]
    n8["Isolated task containers<br/>Docker · Python 3.13"]
    n9["Freshness gate<br/>dbt source freshness"]
    n10["Models + tests + artifacts<br/>dbt · Cosmos manifest"]
    n11["Reconcile + run artifacts<br/>Python · PostgreSQL checks"]
    n12["Fixture regression<br/>GitHub Actions · PostgreSQL test"]
    n13["Versioned Gold publication<br/>Candidate → validate → publish"]
    n0 -->|"data · catalog snapshot + event window"| n1
    n1 -->|"data · per-table commit / id-version upsert"| n2
    n2 -->|"data · source() / pass-through views"| n3
    n3 -->|"data · ref() / parse · dedup · join"| n4
    n4 -->|"data · business aggregation"| n5
    n5 -->|"data · SELECT Gold · cache 300s"| n6
    n7 -.->|"control · BudgetDockerOperator"| n8
    n8 -.->|"control · ingest stage"| n1
    n2 -.->|"metadata · MAX server-received timestamp"| n9
    n9 -.->|"control · gate before models"| n10
    n10 -.->|"control · model tasks via manifest"| n4
    n10 -.->|"control · table model tasks"| n5
    n10 -.->|"control · tests → collect → reconcile"| n11
    n5 -.->|"metadata · counts · day/session totals"| n11
    n11 -.->|"metadata · validated Gold Asset; not atomic publish"| n7
    n12 -.->|"control · isolated fixture/replay checks"| n10
    n11 -.->|"control · PLANNED: validated release boundary"| n13
```

Cạnh data là luồng dữ liệu. Cạnh control và metadata biểu diễn điều phối hoặc thông tin quản trị. Quan hệ cha–con được ghi riêng trong từng thành phần.

## Contract từng thành phần

### Catalog + clickstream

Nguồn public có xác thực: 5 bảng catalog/benchmark và user_event_tracking. Đây là source ClickHouse, không phải warehouse ClickHouse local của project.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | source |
| Stage | source |
| Công nghệ | ClickHouse |
| Trạng thái mô hình | implemented |
| Grain | Catalog theo khóa từng entity; clickstream một event/version nguồn. |
| Khóa | Event: id. |
| Thời gian | event_local_timestamp khác event_received_on_server_timestamp; không đánh đồng thời điểm client với source nhận event. |
| Loading và recovery | Catalog full read; event chọn theo server timestamp hoặc recovery range [start,end). |
| Data quality | Nguồn còn dữ liệu mới phục hồi được; không xác nhận nguồn hoặc credential hiện đang hoạt động. |

Các file tham chiếu trong kho mã của project

- `ingestion/clickhouse_to_postgres.py`
- `docs/architecture/data_flow.md`

### Extract + validate + load

clickhouse-connect → DataFrame → PostgreSQL. Payload dict/list được serialize JSON; schema và event ID/version được kiểm tra trước commit. Extraction vẫn giữ batch trong RAM.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | ingestion |
| Stage | ingestion |
| Công nghệ | Python · pandas · SQLAlchemy |
| Trạng thái mô hình | implemented |
| Grain | Một logical source batch cho mỗi bảng. |
| Khóa | Event id + server timestamp dùng so version. |
| Thời gian | Watermark = MAX server timestamp ở raw; đọc lùi theo INGESTION_LOOKBACK_SECONDS, default 7200 giây. Effective env chưa được đọc. |
| Loading và recovery | Snapshot: transaction TRUNCATE/INSERT từng bảng. Event: staging, bỏ version cũ, DELETE/INSERT trong transaction và advisory table lock. |
| Data quality | ID rỗng hoặc timestamp không hữu hạn phải fail. Cùng ID/version mới nhất nhưng payload khác nhau phải fail; không chọn ngẫu nhiên. Schema drift lỗi; chưa có quarantine tự động. |

Các file tham chiếu trong kho mã của project

- `ingestion/clickhouse_to_postgres.py`
- `ingestion/settings.py`
- `requirements.lock.txt`

### Raw source state

6 bảng raw trong database project; không phải kho JSON/Parquet bất biến. Raw catalog là trạng thái mới nhất; event không giữ mọi version lịch sử.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | raw |
| Stage | raw |
| Công nghệ | PostgreSQL · raw |
| Trạng thái mô hình | implemented |
| Grain | Catalog row theo entity; event một row/current version theo id. |
| Khóa | user_event_tracking.id. |
| Thời gian | MAX(event_received_on_server_timestamp) là extraction watermark, không phải ingestion-run timestamp hoặc publish watermark. |
| Loading và recovery | Commit từng bảng; retry bảo vệ same ID/version. Một bảng đã commit không rollback cùng bảng khác hoặc dbt. |
| Data quality | Transaction/advisory lock bảo vệ writer cùng contract; chưa khóa toàn chu kỳ raw→Gold. Late row ngoài cutoff cần recovery có phạm vi. |

Các file tham chiếu trong kho mã của project

- `ingestion/clickhouse_to_postgres.py`
- `dbt/models/sources.yml`
- `docs/architecture/data_flow.md`

### Source → Bronze views

source(raw, table) → 6 Bronze pass-through views trong public_bronze. Layer logic cùng PostgreSQL, không phải một storage server riêng.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | bronze |
| Stage | raw |
| Công nghệ | dbt · PostgreSQL |
| Trạng thái mô hình | implemented |
| Grain | Giữ grain raw. |
| Khóa | Giữ khóa nguồn. |
| Thời gian | Giữ timestamp nguồn; chưa đổi business date. |
| Loading và recovery | View đọc raw hiện có; không có bản snapshot data riêng do chỉ tạo view. |
| Data quality | source() khai báo relation và dependency; không tự ingest. Source freshness kiểm event source, không xác nhận catalog completeness. |

Các file tham chiếu trong kho mã của project

- `dbt/dbt_project.yml`
- `dbt/models/bronze/bronze_user_event_tracking.sql`
- `dbt/models/sources.yml`

### Clean + event/session models

Parse JSON, cast epoch/numeric, chuẩn tên và enrich catalog. Event incremental theo id; các view downstream tạo session-day, comparison/device và các quan hệ phân tích.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | silver |
| Stage | clean |
| Công nghệ | dbt · SQL |
| Trạng thái mô hình | implemented |
| Grain | Event: id. Session-day: session_id + ngày server nhận theo Asia/Ho_Chi_Minh. Catalog: laptop_model_id. |
| Khóa | silver_user_event_tracking.unique_key=id; session-day composite key. |
| Thời gian | Có event_timestamp và server_timestamp riêng. Business date từ server_timestamp; lookback macro dùng chung tên env/default với ingestion. |
| Loading và recovery | Event incremental lookback từ MAX(server_timestamp) của Silver; ref() tạo graph phụ thuộc. Full-refresh/recovery cần khi correction nằm ngoài cửa sổ. |
| Data quality | ROW_NUMBER dedup; event thiếu event_name/session_id bị lọc. Sync columns không tự giải quyết semantic drift, malformed JSON hoặc historical corrections. |

Các file tham chiếu trong kho mã của project

- `dbt/models/silver/silver_user_event_tracking.sql`
- `dbt/models/silver/silver_session_day.sql`
- `dbt/models/silver/silver_laptop_model.sql`
- `dbt/macros/event_lookback_seconds.sql`
- `dbt/macros/business_time.sql`

### Business marts

12 Gold table models: daily KPI/funnel, brand/spec/CPU/GPU interest, comparison, search, benchmark và pin/interest. Aggregate theo question của từng mart.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | gold |
| Stage | model |
| Công nghệ | dbt · public_gold |
| Trạng thái mô hình | implemented |
| Grain | Daily KPI: một ngày. Các mart khác theo brand/config/laptop hoặc dimension được khai báo trong SQL. |
| Khóa | event_date cho daily KPI; kiểm khóa theo từng mart. |
| Thời gian | Daily KPI theo ngày server nhận ở Việt Nam. Cộng daily sessions qua ngày là session-days. |
| Loading và recovery | Table materialization theo từng model; Gold chưa publish nguyên graph bằng một transaction/version. |
| Data quality | Funnel là reach cùng session-day, chưa chứng minh trình tự. Search volume không tự chứng minh zero-result. Consumer có thể thấy mixed versions nếu build dở. |

Các file tham chiếu trong kho mã của project

- `dbt/dbt_project.yml`
- `dbt/models/gold/gold_daily_site_kpis.sql`
- `dbt/models/gold/gold_behavior_funnel_daily.sql`
- `dbt/models/model_tests.yml`
- `docs/architecture/data_flow.md`

### Analytics dashboard

Dashboard 5 tab đọc Gold bằng dashboard role giới hạn SELECT; dbt exposure khai báo 12 model phụ thuộc. Đây là consumer batch, không realtime streaming.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | dashboard |
| Stage | serve |
| Công nghệ | Streamlit · Plotly |
| Trạng thái mô hình | implemented |
| Grain | Theo bảng Gold được query và bộ lọc dashboard. |
| Khóa | Read-only consumer, không tạo ingestion key. |
| Thời gian | st.cache_data(ttl=300); refresh cache đọc lại Gold, không trigger pipeline. |
| Loading và recovery | Đọc public_gold; từng bảng cache độc lập. |
| Data quality | Cache có thể giữ bảng khác version; chưa có cache key theo publish version. Trạng thái HTTP/dashboard hiện tại chưa kiểm tra. |

Các file tham chiếu trong kho mã của project

- `streamlit_app/data.py`
- `streamlit_app/app.py`
- `dbt/models/exposures.yml`

### Schedule + task graph

DAG laplaptech_pipeline cấu hình 07:00/19:00 Asia/Ho_Chi_Minh, catchup=false, max_active_runs=1 và max_active_tasks=1. Checkout mode là cosmos khi kiểm tra; không xác nhận deployment đang chạy cùng release.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | airflow |
| Stage | control |
| Công nghệ | Airflow · Cosmos |
| Trạng thái mô hình | implemented |
| Grain | DAG run, task và attempt. |
| Khóa | run_id + task_id + try_number. |
| Thời gian | Lịch cron là read schedule, không phải event time. DAG unpaused/service running chưa được kiểm tra. |
| Loading và recovery | ingest → freshness → Cosmos models → dbt_tests → collect_dbt_results → reconcile. Raw/validated Gold Assets là metadata sự kiện task. |
| Data quality | Task lỗi chặn downstream; max_active_runs không tự chặn CLI writer. Asset không tạo atomic Gold publication. |

Các file tham chiếu trong kho mã của project

- `infra/laplaptech/dags/laplaptech_pipeline.py`
- `docs/plans/cosmos.md`
- `docs/guides/airflow.md`

### Isolated task containers

BudgetDockerOperator tạo workload container riêng; config mount read-only, artifacts mount riêng; UID 10001. Shared Airflow metadata tách khỏi warehouse phân tích.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | runtime |
| Stage | control |
| Công nghệ | Docker · Python 3.13 |
| Trạng thái mô hình | implemented |
| Grain | Container task attempt. |
| Khóa | Runtime image/release + run/task/attempt. |
| Thời gian | Task execution time khác source time. |
| Loading và recovery | Runtime cài dependency lock. File lock: dbt-core 1.12.3, dbt-postgres 1.11.0, Streamlit 1.62.0; không suy ra version image live. |
| Data quality | Policy/pool của shared platform quyết định budget; mô hình này không đổi service, lịch, RAM hoặc shared warehouse. |

Các file tham chiếu trong kho mã của project

- `infra/laplaptech/runtime.Dockerfile`
- `infra/laplaptech/dags/laplaptech_pipeline.py`
- `requirements.lock.txt`
- `AGENTS.md`

### Freshness gate

Kiểm MAX timestamp nguồn event trong raw trước khi transform. Cấu hình warn 24h / error 48h theo loaded_at_field = to_timestamp(server epoch).

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | freshness |
| Stage | control |
| Công nghệ | dbt source freshness |
| Trạng thái mô hình | implemented |
| Grain | Source table check. |
| Khóa | source.raw.user_event_tracking. |
| Thời gian | Source received timestamp, không phải thời điểm loader vừa commit. |
| Loading và recovery | Warn có thể tiếp tục; freshness error chặn build theo stage exit. |
| Data quality | Freshness pass không chứng minh completeness, key uniqueness hoặc metric đúng. Không suy ra kết quả freshness hôm nay. |

Các file tham chiếu trong kho mã của project

- `dbt/models/sources.yml`
- `scripts/run_airflow_stage.py`
- `infra/laplaptech/dags/laplaptech_pipeline.py`

### Models + tests + artifacts

ref()/source() tạo dependency graph; Cosmos đọc manifest release để tạo model tasks. Tests chạy sau graph, collector gom kết quả trước reconcile.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | dbt-system |
| Stage | control |
| Công nghệ | dbt · Cosmos manifest |
| Trạng thái mô hình | implemented |
| Grain | Model/test execution và artifact của attempt. |
| Khóa | dbt unique_id + run/task/attempt. |
| Thời gian | Execution timestamps không phải business date. |
| Loading và recovery | Release image/manifest phải đồng bộ. Source change chưa đồng nghĩa runtime đang được publish. |
| Data quality | Data tests cùng fixture/replay kiểm grain, IDs và totals. Parse/manifest hợp lệ chưa chứng minh SQL/data đang đúng. |

Các file tham chiếu trong kho mã của project

- `dbt/dbt_project.yml`
- `dbt/models/model_tests.yml`
- `infra/laplaptech/dags/laplaptech_pipeline.py`
- `scripts/run_cosmos.py`
- `docs/plans/cosmos.md`

### Reconcile + run artifacts

Kiểm inventory Raw/Bronze/Silver/Gold, raw duplicate IDs, event totals và daily session/timezone totals. Stage report, dbt artifacts và Cosmos summary được giữ theo run/attempt.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | reconcile |
| Stage | observe |
| Công nghệ | Python · PostgreSQL checks |
| Trạng thái mô hình | implemented |
| Grain | Một stage attempt và phạm vi warehouse được đối soát. |
| Khóa | PIPELINE_RUN_ID / task / attempt. |
| Thời gian | Báo cáo có thời điểm kiểm; report lịch sử không phải health hiện tại. |
| Loading và recovery | Reconcile success phát validated Gold Asset; fail không rollback các model đã commit. |
| Data quality | Chưa chạy đối soát trong lần tạo mô hình này. Artifacts có kết quả cũ không xác nhận pipeline còn đang healthy. |

Các file tham chiếu trong kho mã của project

- `scripts/run_airflow_stage.py`
- `scripts/run_cosmos.py`
- `docs/guides/testing.md`
- `docs/architecture/data_flow.md`

### Fixture regression

CI cài lock, unit/integration tests, dbt parse, fixture full build + replay và dashboard AppTest. Test database riêng; không ingest dataset nguồn thật.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | ci |
| Stage | control |
| Công nghệ | GitHub Actions · PostgreSQL test |
| Trạng thái mô hình | implemented |
| Grain | CI job và deterministic fixture run. |
| Khóa | Commit/CI run + fixture run. |
| Thời gian | CI execution time. |
| Loading và recovery | Pull request/push workflow; không thay scheduler ETL khi laptop tắt. |
| Data quality | Fixture/CI không chứng minh Docker Desktop, shared mounts hoặc source credential hiện hoạt động. Chưa chạy CI hay database tests lần này. |

Các file tham chiếu trong kho mã của project

- `.github/workflows/validate.yml`
- `scripts/run_dev_pipeline.py`
- `docs/guides/testing.md`

### Versioned Gold publication

Kế hoạch trong roadmap: xây Gold candidate riêng, validate, đổi pointer transaction và cache theo version; chưa có implementation hiện tại.

| Thuộc tính | Ghi chú |
| --- | --- |
| ID | publish-plan |
| Stage | serve |
| Công nghệ | Candidate → validate → publish |
| Trạng thái mô hình | planned |
| Grain | Một release Gold nhất quán. |
| Khóa | Publish version (chưa triển khai). |
| Thời gian | Publish timestamp tách source/event timestamp. |
| Loading và recovery | Chỉ publish sau tests/reconcile; cần diễn tập crash/retry/rollback. |
| Data quality | Giữ trạng thái planned; đường nối biểu thị thiết kế tương lai, không phải dataflow đang deployed. |

Các file tham chiếu trong kho mã của project

- `docs/plans/roadmap.md`

## Checklist đã lưu

- [ ] Đối chiếu runtime/release và run mới nhất bằng phạm vi read-only được chọn; chưa có live health connector.
- [ ] Theo roadmap: kiểm correction ngoài lookback, recovery raw và rebuild model phụ thuộc trong test DB riêng.
- [ ] Theo roadmap: thiết kế và kiểm Gold candidate → validate → publish cùng dashboard cache theo version.

Checklist giữ nguyên trạng thái tại lần lưu mô hình. File này có thể chỉnh sửa trực tiếp để bổ sung kiến thức và quyết định kiến trúc.

## Đọc tiếp theo câu hỏi phân tích

[Case giả lập về hành vi xem và so sánh](product_funnel.md) phân biệt reach và trình tự sự kiện trên một bộ số riêng. Đây là phương án phân tích bổ sung. Ghi chú dự án ở trên giữ nguyên phạm vi tại lần lưu.

[Quay lại thiết kế và vận hành](../README.md).
