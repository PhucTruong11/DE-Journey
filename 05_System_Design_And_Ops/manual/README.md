# System architecture cho DE

Mục tiêu là ghép đúng trách nhiệm từ focus question đến dữ liệu phục vụ quyết định. Học các ranh giới, input/output, failure paths và trade-offs; không cần học toàn bộ application architecture, mọi cloud service hoặc MLOps để bắt đầu.

Khi đã hiểu ba mặt bên dưới, dùng [bản thiết kế có số liệu](03_design_review.md) và [bảng tra theo lỗi](04_stack_decisions.md) để quyết định có cần mở rộng. Đối chiếu 14/12/2026 với [Google SRE về SLO](https://sre.google/workbook/implementing-slos/) để chọn mục tiêu có thể kiểm chứng từ phía người dùng.

## Ba mặt phải vẽ rõ

| Mặt | Trách nhiệm | Ví dụ |
| --- | --- | --- |
| Data plane | Payload được lấy, giữ, xử lý và phục vụ ở đâu | Python loader, raw tables/files, engine, facts/marts, BI |
| Control plane | Workload chạy lúc nào, dependencies, retry/backfill, release | Airflow hoặc platform jobs, task/run state |
| Metadata/governance | Ý nghĩa, lineage, quyền, ownership và trạng thái dữ liệu | Metric spec, schema, batch/run ledger, catalog |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    Q["Question + metric/grain"] --> A["Architecture + contracts"]
    A --> E["Extract / load raw"] --> C["Clean"] --> M["Model"]
    M --> G{"Quality / publish"} --> S["Serve / insight"]
    O["Control: schedule / retry / backfill"] -.-> E
    O -.-> C
    O -.-> G
    D["Metadata / security / ownership"] -.-> E
    D -.-> M
    D -.-> S
```

## Những quyết định cần học

| Quyết định | Điều cần giải thích |
| --- | --- |
| Question → data product | Ai dùng, quyết định gì, freshness/coverage cần tới đâu? |
| Stage và contract | Input/output, grain, key, version, failure policy của mỗi node là gì? |
| Storage/compute | Dữ liệu nằm đâu, engine nào đọc/ghi; file/table format/catalog khác nhau thế nào? |
| Batch/stream | Requirement nào cần event log/stateful processing thay vì batch đủ dùng? |
| State/recovery | Raw replay, source cursor, sink commit, idempotency, late updates và backfill |
| Publish/serve | Consumer đọc version nào; khi candidate fail thì nhìn thấy gì? |
| Security/cost | IAM/grants, secrets, network boundary, retention; cost theo storage/compute/egress/concurrency |
| Deployment | Logic/environment version, kiểm tra trước release và cách rollback |

Không đoán stack từ trend. Với mỗi công nghệ, ghi một trách nhiệm nó nhận, input/output và lý do cần thêm vào case cụ thể.

Đọc [các kiến trúc tham chiếu và cách ghép graph/evidence](01_reference_architectures.md), [metadata/quality/operations](../../04_Data_Processing/00_ELT_Flow/manual/06_metadata_quality_operations.md) và [roadmap tổng](../../DE_Hub/README.md). Phần graph phân biệt SQL query, dbt resources, Airflow DAG/assets và Spark execution; case điều tra nối IDs/artifacts tới release consumer thực sự đọc.

[Phục hồi phân tán, outbox và quyền công bố](05_distributed_recovery.md) · [FinOps & Security/IAM cho DE](08_finops_and_security_for_de.md) · [Ánh xạ AWS/GCP/Azure, IaC & K8s](09_cloud_mapping_iac_and_k8s.md) · [Case sản phẩm](../cases/product_funnel.md) · [Chỉ mục vận hành](../README.md).
