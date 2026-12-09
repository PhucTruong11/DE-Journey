# Nhánh kiến trúc DE · học theo prerequisite và requirement

Đây là chỉ dẫn chọn nhánh sau core flow, không phải checklist cài một enterprise stack. Mục tiêu vẫn là question → metric/grain → nhận input → raw → clean/state → model → quality/publish → consumer.

## 1. Main path trước, thêm tools khi giải quyết được requirement

| Bước cốt lõi | Phải hiểu | Tài liệu |
| --- | --- | --- |
| Question/contract | Ai quyết định gì; grain, key, scope/currency/time basis | [Question](../../04_Data_Processing/00_ELT_Flow/manual/00_focus_question_and_insight.md), [metric/grain](../../04_Data_Processing/00_ELT_Flow/manual/01_metrics_grain_contract.md) |
| Source/ingest/raw | Coverage, raw fidelity, durable commit và state | [Raw/ingestion](../../04_Data_Processing/00_ELT_Flow/manual/03_extract_load_raw.md) |
| Clean/source state | Types/domain, schema drift, dedup/version/delete, quarantine | [Clean](../../04_Data_Processing/00_ELT_Flow/manual/04_clean_standardize.md), [incremental/late data](../../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) |
| Model | Facts/dimensions, JOIN cardinality, history và measures | [SQL](../../01_Foundation/02_SQL/manual/README.md), [warehouse modeling](../../02_Data_Storage/03_Data_Warehouse/manual/README.md) |
| Gate/publish/serve | Reconcile cùng input/as-of, consumer nhìn release nào, retry outcome | [Case ingest → publish](../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md) |

Python, SQL và formats giúp triển khai các trách nhiệm đó. dbt tổ chức transforms; Airflow điều phối workflows; Spark/Trino/Flink nhận compute phù hợp. Chỉ hiểu “build chạy xanh” chưa đủ để quyết định publish.

## 2. Các nhánh có prerequisites riêng

| Nhánh | Đọc trước | Học để giải quyết | Có thể dừng ở đâu? |
| --- | --- | --- | --- |
| Iceberg + Lakekeeper | Parquet, object storage, lakehouse, table commit/concurrency | Shared open tables, snapshots, evolution và catalog/access | Hiểu architecture và protocol; chưa cần chạy catalog server |
| Kafka → Flink | Event identity/time, state, replay, checkpoint, sink contract | Stateful stream computation và late/out-of-order inputs | Batch đủ freshness thì chưa cần stream engine |
| Feast | Canonical feature definitions, historical/availability time, entity keys | Historical feature retrieval và online serving theo contract | Nếu chưa có model/online consumer, giữ curated datasets có thể đủ |
| GX | Schema/domain, grain, population, reconciliation và severity | Reusable validations/evidence/gates trên data backends phù hợp | Existing checks đủ requirement thì không bắt buộc thêm framework |
| OpenLineage + DataHub | Dataset identity, jobs/runs, model graph, ownership | Metadata exchange, discovery và impact graph giữa systems | Dataset docs/run registry nhỏ có thể đáp ứng giai đoạn đầu |
| Jenkins | Git, CI/CD, artifact/version/promotion, credentials scopes | Một implementation để thực hiện change-delivery pipeline | GitHub Actions/GitLab CI phù hợp thì giữ implementation đó |
| Loki + Grafana | Structured logs, metrics, run/release IDs, SLO và incident workflow | Query chéo logs/metrics, dashboard và alert evaluation theo config | Ledger/logs nhỏ có thể đủ; thêm stack theo nhu cầu quan sát |

Sources, API/SDKs, feature support và ngày đối chiếu được dẫn tại manual từng nhánh. Các nhánh có thể giao nhau nhưng không phải chuỗi nâng cấp 1–1.

## 3. Bản đồ trách nhiệm tham chiếu

```mermaid
---
config:
  look: classic
---
flowchart LR
    Q["Question + metric/grain"] --> I["Source ingestion"]
    I --> R["Raw + manifest/state"] --> C["Clean/current state/history"]
    C --> M["Facts / dimensions / marts"] --> G{"Quality + publish"}
    G --> S["SQL / BI / API consumers"]
    R -. "lake tables khi cần" .-> T["Iceberg + REST catalog như Lakekeeper"]
    T -. "shared tables" .-> M
    E["Event log như Kafka"] --> F["Flink: stateful computation"]
    F --> C
    M -. "feature definitions + history" .-> FE["Feast: offline / online access"]
    FE --> ML["Training / online model consumer"]
    DQ["GX / dbt tests / boundary validation"] -. "checks + evidence" .-> C
    DQ -.-> G
    OL["OpenLineage producers + DataHub metadata"] -. "identity / lineage / ownership" .-> R
    OL -.-> M
    OP["Logs/metrics -> Loki/Prometheus -> Grafana"] -. "observe / investigate" .-> I
    OP -.-> S
    CI["CI/CD: Actions / Jenkins theo deployment"] -. "versioned changes" .-> I
    CI -.-> M
```

Đường nét đứt mô tả trách nhiệm liên quan, không nói payload phải đi qua mọi service. Figure chứa các lựa chọn để học; một implementation cụ thể cần chọn boundaries/engines tương thích và budget vận hành riêng.

## 4. Đối chiếu patterns theo trách nhiệm

| Trách nhiệm | Pattern gọn có thể dùng | Lựa chọn khác khi requirement thay đổi | Phần không tự được thay thế |
| --- | --- | --- | --- |
| Table state trên lake | Versioned files + complete manifests hoặc local/managed DB | [Iceberg](../../02_Data_Storage/05_Iceberg/manual/README.md) + [Lakekeeper](../../02_Data_Storage/06_Lakekeeper/manual/README.md) theo catalog design | Source coverage, dedup đúng và cross-table publication |
| Batch/SQL | Python readers + local SQL engine; dbt nếu cần project graph | [Spark/PySpark](../../04_Data_Processing/02_Spark/manual/README.md), [Trino](../../04_Data_Processing/05_Trino/manual/README.md) theo compute/query needs | Metric/grain/types/timezone semantics |
| Stream computation | Bounded batch hoặc processor nhỏ có state protocol rõ | [Flink](../../04_Data_Processing/06_Flink/manual/README.md) khi state/event-time/workload cần | Source replay/retention và sink recovery contract |
| ML inputs | Curated feature tables có lịch sử và availability context | [Feast](../../04_Data_Processing/07_Feast/manual/README.md) khi cần feature retrieval/materialization/serving | Leakage prevention, feature logic, model lifecycle |
| Quality | Boundary validation + SQL/business assertions | [GX](../01_Data_Quality/manual/README.md) và dbt checks phối hợp theo backend | Contract, test scope/severity và gate action |
| Discovery/lineage | Dataset docs/owner + versioned model/run artifacts | [OpenLineage + DataHub](../02_Lineage_And_Catalog/manual/README.md) với integrations được kiểm | Metadata identity/coverage và missing/custom-code lineage |
| CI/CD | Existing hosted hoặc self-hosted runner workflow | [Jenkins hoặc CI khác](../../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md) theo hosting/control requirement | Artifact integrity, isolation, promotion và data recovery |
| Observability | Structured logs, run/release ledger và bounded metrics | [Loki + Grafana](../03_Observability/manual/README.md), metrics backend/exporters phù hợp | Instrumentation, cardinality/retention và incident response |

Không có quy tắc “local = không chuẩn, enterprise = chuẩn hơn”. Hệ thống nhỏ vẫn cần đúng contract; thêm nhiều services có thể tăng overhead khi chưa giải quyết nhu cầu thực. Jenkins không phải bước nâng cấp bắt buộc từ Actions; GX không tự thay mọi dbt test; Feast không phải một Redis cache tùy ý.

## 5. Case xuyên branches: refund muộn và consumer cần biết gì?

O1 có sales150000 VND và successful refund20000 cho một line, nhận muộn sau ngày đặt đơn. Input canonical đúng cho net130000; aggregate phải giữ đủ các lines của order và các orders của affected daily group.

| Requirement thêm vào case | Branch bổ sung có ích | Evidence vẫn phải giữ |
| --- | --- | --- |
| Nhiều engines đọc/ghi tables trên object storage | Iceberg/table catalog với compatible writers/readers | Table snapshot IDs, conflicts/retry outcome, release references |
| Consumer cần cập nhật liên tục theo events | Kafka/Flink/stateful sink theo semantics hỗ trợ | Event IDs/time, source positions, checkpoint và late-data policy |
| ML model cần feature tại thời điểm quyết định | Feast/historical retrieval và online freshness | Entity keys, feature definition/version, event/availability time và input-as-of |
| Rule amount/key phải kiểm trên Python/Spark backend | GX validations bên cạnh các assertions khác | Dataset version, selected scope, failed rows/severity và gate decision |
| Sửa amount schema, cần tìm downstream consumers | OpenLineage/DataHub cùng artifacts/ownership | Dataset identities, observed/declared edges, integration coverage và metadata timestamps |
| Candidate không publish và cần điều tra | Run ledger + logs/metrics qua observability stack phù hợp | Run/batch/query/release IDs và trạng thái serving pointer thật |
| Logic refund đổi và cần rollout/backfill | CI/CD implementation đang dùng | Tested artifact, affected consumers/window, promotion và rollback/data-repair plan |

Mỗi branch chỉ bổ sung capability cho requirement đó. Data quality của output và privacy/access cần được xác nhận tại những boundaries liên quan; diagram hoặc terminal job state không thay runtime evidence.

## 6. Bằng chứng của repo này và các ví dụ được dán

Repo DE-Journey là tài liệu học và web đọc nội dung local. Các services/catalogs/brokers/feature stores trong case là architecture references; chưa có bằng chứng chúng đang vận hành ở đây.

Các mô tả tham khảo về máy8GB, `39+ dbt tests`, `state.ingestion_runs`, `serving.asset_baseline_7d`, detector/Redpanda, `.github/workflows/ci.yml` hoặc local `os.replace` thuộc ngữ cảnh dự án khác nếu chưa được kiểm trong checkout này. Chúng không được dùng làm trạng thái triển khai, benchmark hoặc test result của DE-Journey.

Ngay cả pattern local rename một file cũng không tự tạo transaction nhiều files hay semantics object-store. Khi chọn lakehouse/stream/feature tools, kiểm compatibility và phạm vi guarantees từ tài liệu đúng version, không ánh xạ những ví dụ trên thành đường nâng cấp tự động.

## 7. Cách dùng roadmap local

Mở [DE Atlas local](http://127.0.0.1:4173) sau khi khởi động theo [hướng dẫn](../../local-app/README.md). Chọn node để đọc materials trong repo; prerequisites là quan hệ học tập, không phải deployment dependencies của services.

Học main flow trước để theo được một record tới metric cuối; mở lake/stream/features/governance/ops khi case tạo ra câu hỏi cụ thể. Quality, metadata và observability vẫn cần hiểu từ đầu dù chưa cài GX/DataHub/Grafana. Progress trong browser là ghi chú học tập của người dùng, không phải chứng chỉ đã triển khai/kiểm chứng một hệ thống dữ liệu.

Nhánh bổ sung được biên soạn **08/12/2026**. Sources chính thức và giới hạn version nằm trong từng manual được liên kết; ngày build UI chỉ là thời điểm tạo bản đọc web. Không thực hiện ingestion, backfill hoặc thay shared services trong phần tài liệu này.
