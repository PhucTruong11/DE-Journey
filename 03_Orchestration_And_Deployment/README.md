# Orchestration và deployment cho DE

**Vận hành** · [Tra một lần chạy từ Airflow tới artifact dbt](01_Airflow/manual/06_airflow_dbt_release.md) · [Từ cảnh báo đến khôi phục](../05_System_Design_And_Ops/03_Observability/manual/01_pipeline_operations.md)

| Chủ đề | Vai trò | Đọc |
| --- | --- | --- |
| Airflow | DAG/tasks, assets/events, dependencies, logical intervals, retry/backfill và run state | [Airflow](01_Airflow/manual/README.md) |
| Docker | Đóng gói runtime, image/process, volumes, environment và networking | [Docker](02_Docker/manual/README.md) |
| CI/CD | Kiểm chứng/promotion logic, contracts và môi trường trước publish | [CI/CD](03_CI_CD/manual/README.md) |

GitHub Actions là một implementation của CI/CD; không cần một track trùng. Học một orchestrator chính rồi so sánh alternatives theo requirement. Kubernetes, IaC và quản trị cluster không thuộc phần cần học trước của track này.

[Kiến trúc data/control plane](../05_System_Design_And_Ops/manual/README.md) · [Flow ELT](../04_Data_Processing/00_ELT_Flow/manual/README.md).

[Từ một truy vấn SQL đến lần phát hành có thể kiểm chứng](03_CI_CD/manual/01_query_to_release.md) · [Phục hồi khi nhiều worker cùng ghi](../05_System_Design_And_Ops/manual/05_distributed_recovery.md) · [Lộ trình](../DE_Hub/README.md).
