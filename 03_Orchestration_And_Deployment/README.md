# Orchestration và deployment cho DE

| Chủ đề | Vai trò | Đọc |
| --- | --- | --- |
| Airflow | DAG/tasks, assets/events, dependencies, logical intervals, retry/backfill và run state | [Airflow](01_Airflow/manual/README.md) |
| Docker | Đóng gói runtime, image/process, volumes, environment và networking | [Docker](02_Docker/manual/README.md) |
| CI/CD | Kiểm chứng/promotion logic, contracts và môi trường trước publish | [CI/CD](03_CI_CD/manual/README.md) |

GitHub Actions là một implementation của CI/CD; không cần một track trùng. Học một orchestrator chính rồi so sánh alternatives theo requirement. Kubernetes, IaC và quản trị cluster không thuộc phần cần học trước của track này.

[Kiến trúc data/control plane](../05_System_Design_And_Ops/manual/README.md) · [Flow ELT](../04_Data_Processing/00_ELT_Flow/manual/README.md).
