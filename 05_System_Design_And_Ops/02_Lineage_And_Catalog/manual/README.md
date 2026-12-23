# Lineage và data catalog · OpenLineage + DataHub

**Đọc trước:** [metadata/quality/operations](../../../04_Data_Processing/00_ELT_Flow/manual/06_metadata_quality_operations.md), [dbt graph/artifacts](../../../04_Data_Processing/01_dbt/manual/05_execution_selection_and_artifacts.md), [Airflow DAG/tasks](../../../03_Orchestration_And_Deployment/01_Airflow/manual/02_dag_tasks_and_dependencies.md).
**Mục tiêu:** tìm dữ liệu thuộc ai, tới từ đâu, consumer nào bị ảnh hưởng và evidence nào là từ run thực tế.
Đây là thiết kế tham chiếu; không khẳng định repo có DataHub server hoặc mọi integration đã được instrument.

## 1. OpenLineage và DataHub nhận hai trách nhiệm

| Thành phần | Vai trò | Không thay |
| --- | --- | --- |
| OpenLineage specification | Mô hình/chuẩn events để trao đổi lineage metadata | Storage payload, scheduler hoặc giao diện catalog đầy đủ |
| Instrumentation/client/integration | Thu thập metadata ở producer và gửi events | Tự khám phá mọi custom script/UDF/column |
| DataHub | Metadata catalog/platform: discovery, ownership, schema, glossary và lineage | Engine tính dữ liệu hoặc bằng chứng source đủ |
| Table catalog như Iceberg REST catalog | Resolve namespaces/table metadata và commit theo protocol | Business glossary/impact graph toàn tổ chức |

DataHub và Lakekeeper đều có thể được gọi là catalog nhưng quản hai loại trách nhiệm khác nhau.
Một UI cho biết table tồn tại không có nghĩa consumer đã được cấp quyền data plane ở storage/engine.
Nguồn: [DataHub overview](https://docs.datahub.com/docs/features), [OpenLineage object model](https://openlineage.io/docs/spec/object-model/).

## 2. Object model của OpenLineage

| Object | Ý nghĩa | Case sales |
| --- | --- | --- |
| Dataset | Dataset identity thường có namespace + name | Raw orders hoặc mart daily_sales |
| Job | Công việc/logic có identity | Build daily-sales model/workflow task |
| Run | Một execution của job, có run ID | Invocation trên raw B27/code v7 |
| Facet | Metadata mở rộng cho dataset/job/run theo schema | Schema, version, column lineage hoặc quality metrics khi producer cung cấp |

RunEvent mô tả execution; JobEvent/DatasetEvent có thể mô tả design-time metadata, không gắn một run cụ thể.
Lineage từ declared dependencies trả lời graph dự kiến; runtime lineage cho biết observations mà instrumentation đã ghi lại.
Ghi schema/engine/tool version giúp diễn giải độ đầy đủ và những gaps của metadata.

## 3. Run lifecycle không phải data-quality status

START/RUNNING mô tả tiến triển; COMPLETE/FAIL/ABORT mô tả kết thúc theo semantics của job.
COMPLETE không tự có nghĩa business metric pass hoặc serving release đã được publish.
Các data quality assertions/results cần metadata/integration tương ứng; không đổi terminal event thành một nhãn PASS chung.
Nguồn: [OpenLineage run cycle](https://openlineage.io/docs/spec/run-cycle/).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TB
    P["Payload: raw -> clean -> models -> serving"]
    J["Instrumented Airflow / Spark / other jobs"] -. "run / inputs / outputs / facets" .-> O["OpenLineage events"]
    D["dbt artifacts / DB / BI metadata ingestion"] -.-> H["DataHub metadata platform"]
    O -. "supported endpoint / integration" .-> H
    H --> U["Search / owner / glossary / impact graph"]
    R["Release registry + quality evidence"] -. "configured metadata integration" .-> H
    J -. "thực thi" .-> P
```

Payload không cần đi qua DataHub/OpenLineage để được transform.
Backend nhận events, ingestion recipes và naming/identity mapping phải được cấu hình; không phải chỉ cài plugin là lineage toàn hệ thống đầy đủ.

## 4. DataHub liên kết metadata ra sao?

DataHub nhận metadata qua supported ingestion sources/APIs và integrations.
OpenLineage có REST endpoint hỗ trợ ở DataHub; plugin dành cho Spark/Airflow có capability và recommendation riêng.
Chọn integration theo versions/features, không giả mọi facets hay column-level lineage đều được chuyển đầy đủ.
Nguồn: [DataHub OpenLineage integration](https://docs.datahub.com/docs/lineage/openlineage).

| Metadata | Cần thống nhất | Nếu không |
| --- | --- | --- |
| Dataset identity | Platform, instance/environment, namespace, fully qualified name | Cùng table thành hai nodes hoặc dev gộp với prod |
| Ownership/glossary | Owner thực, domain, definition và update process | Tìm được bảng nhưng không biết hỏi ai |
| Table/column lineage | Producer support, SQL parsing, manual edges được quản | Custom code có thể tạo gaps |
| Dashboard relationships | BI integration và model/dashboard identities | Impact analysis dừng ở SQL table |
| Quality/release context | Check run, input version, freshness và timestamp | UI hiển thị result cũ như thể trạng thái hiện tại |

DataHub lineage có thể được tự động ingest hoặc bổ sung thủ công; capability phụ thuộc source.
Manual edges cần provenance/owner và policy chống metadata ingestion sau đó ghi đè ngoài ý muốn.
Nguồn: [DataHub lineage](https://docs.datahub.com/docs/features/feature-guides/lineage/), [ownership](https://docs.datahub.com/docs/ownership/ownership-types).

## 5. Case: đổi cột amount trong raw orders

Question: nếu source đổi `amount` từ VND sang nghìn VND, những metrics/consumers nào cần review?

1. Tra raw dataset đúng environment/instance và source contract owner.
2. Theo upstream/downstream đã thu được: raw → staging parser → line/order facts → daily mart → BI dataset/dashboard.
3. Kiểm column-level lineage nếu integration có; nếu thiếu, review SQL/macros/custom code, không kết luận cột không được dùng.
4. Nối input/schema/code versions với quality results và release registry để xác định output nào bị ảnh hưởng thật.
5. Hold/rebuild/reconcile đúng scope rồi publish; cập nhật definition/ownership và giữ provenance của change.

Lineage graph chỉ ra đường cần điều tra, không tự chuyển unit hoặc tạo backfill an toàn.
Full downstream graph có thể gồm consumer đọc động chưa instrument; ghi mức coverage đã biết khi đánh giá impact.
Không suy vì job COMPLETE mà mọi dashboard đã refresh hoặc dữ liệu mọi ngày đúng.

## 6. Missing events, retries và catalog stale

| Failure | Có thể xảy ra gì? | Recovery/observability |
| --- | --- | --- |
| Job chạy nhưng emitter lỗi | Data output có thật, lineage thiếu | Giữ run/job IDs và delivery status; replay metadata theo backend support |
| Retry tạo nhiều events | Cùng logical run/attempt được quan sát nhiều lần | Identity và dedup/update semantics theo emitter/backend |
| Nguồn đổi tên/schema | Nodes cũ và mới có thể chưa nối đúng | Identity migration và reconciliation theo nguồn |
| Catalog ingestion trễ | UI thiếu latest schema/lineage | Hiển thị metadata timestamps/ingestion status, kiểm engine gốc |
| Job code chứa dynamic SQL/UDF | Column lineage không đầy đủ | Manual evidence hoặc custom instrumentation có provenance |

Metadata delivery không nên bị bỏ qua chỉ vì data pipeline vẫn chạy; cần owner và policy fail-open/fail-closed theo mức quan trọng.
Nếu bắt buộc audit trước publication, gate cần kiểm evidence đó thực sự có; đây là requirement riêng, không mặc định của OpenLineage.

## 7. Lineage qua hai lần chạy khác nhau

Job `daily_sales` có thể run R1 dùng raw B26 rồi run R2 dùng raw B27; graph tĩnh raw_orders→daily_sales vẫn giống nhau.
Để biết báo cáo nào dùng refund mới, cần thêm run/input/output version hoặc references được producer/registry ghi lại.
Dataset node name đơn thuần không thay table snapshot ID hay batch manifest.

| Câu hỏi | Evidence tối thiểu |
| --- | --- |
| Job phụ thuộc những datasets nào? | Design/dependency graph và provenance |
| Run R2 đã đọc input nào? | Runtime events cùng input references/version khi được thu |
| Consumer đang dùng release nào? | Serving reference/release ledger, không chỉ terminal job status |
| Metadata còn mới không? | Timestamp/ingestion outcome của catalog và nguồn gốc metadata |

Không gọi một graph đầy đủ về hình vẽ là đầy đủ về coverage nếu custom transformations chưa được quan sát.

## 8. Học và vận hành theo mức cần thiết

Bắt đầu bằng dataset names/owner/grain/source và dbt artifacts có version; thêm runtime events khi cần nối nhiều execution systems.
Dùng DataHub khi discovery/ownership/impact analysis giữa nhiều teams/tools đã thành nhu cầu; không cần dựng catalog server chỉ để đọc roadmap local.
Không đưa credentials, query literals nhạy cảm hoặc payload PII vào lineage fields chỉ để tiện debug.

Đủ hiểu khi phân biệt design/run lineage, table catalog/data catalog và biết graph còn thiếu những đoạn nào.
Đọc tiếp [quality framework](../../01_Data_Quality/manual/README.md) và [logs/metrics/dashboard](../../03_Observability/manual/README.md).

Nguồn chính thức đối chiếu **08/12/2026**. Chưa chạy emitter/backend thực tế; mọi end-to-end lineage/quality UI cần xác nhận trên integrations/versions được triển khai.

[Đổi định nghĩa metric, quyền truy cập và trách nhiệm từng nhóm](01_governance_and_metric_changes.md) · [Vận hành](../../README.md).
