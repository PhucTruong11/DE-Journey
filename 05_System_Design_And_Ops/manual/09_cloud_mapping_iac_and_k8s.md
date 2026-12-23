# 09 · Ánh xạ AWS ↔ GCP ↔ Azure, Terraform/IaC và Kubernetes cốt lõi cho DE

**Nguyên tắc 80/20.** Không cần học cả 3 cloud cùng lúc — nắm sâu **một** cloud (hoặc stack local tương đương) rồi dùng bảng ánh xạ này để đọc hiểu JD và trả lời phỏng vấn mượt mà ở bất kỳ nền tảng nào (NAB/VinFast dùng AWS, Haravan/GFG/MoMo hay nhắc GCP, MiTek dùng Azure/Fabric).

## 1. Bảng ánh xạ dịch vụ cốt lõi giữa 3 Cloud

| Vai trò trong pipeline DE | AWS | Google Cloud (GCP) | Microsoft Azure | Tương đương local (học tập) |
| --- | --- | --- | --- | --- |
| **Object Storage (Data Lake)** | Amazon S3 | Cloud Storage (GCS) | ADLS Gen2 | MinIO / local folder |
| **Cloud Data Warehouse** | Amazon Redshift | BigQuery | Synapse / Fabric DW | DuckDB / ClickHouse |
| **Serverless Spark / Big Data** | EMR Serverless / AWS Glue | Dataproc Serverless | Synapse Spark / Fabric / Databricks | PySpark local |
| **Managed Airflow** | MWAA | Cloud Composer | Data Factory / Fabric Pipelines *(orchestrator)* | Airflow Docker Compose |
| **Message Queue / Event Stream** | Kinesis / MSK (Kafka) | Pub/Sub | Event Hubs | Redpanda / Kafka local |
| **Data Catalog / Governance** | AWS Glue Catalog / Lake Formation | Dataplex / Data Catalog | Microsoft Purview / Unity Catalog | Lakekeeper / DataHub |
| **Secrets & IAM** | Secrets Manager / IAM | Secret Manager / IAM | Key Vault / Entra ID | Env vars / `.env` (gitignored) |
| **Container & Serverless Job** | ECS / EKS / Lambda | Cloud Run / GKE / Cloud Functions | ACA / AKS / Functions | Docker / Docker Compose |

## 2. Terraform / IaC — đủ dùng cho phỏng vấn DE

**IaC (Infrastructure as Code)** mô tả hạ tầng (bucket S3, IAM role, dataset BigQuery, MWAA/warehouse) bằng code có version trên Git thay vì bấm tay trên web console.

- **Tại sao interviewer hỏi:** tránh lỗi *"dev chạy được nhưng lên prod thiếu quyền/sai region"*, review thay đổi quyền qua PR, tái tạo môi trường staging nhanh chóng.
- **4 khái niệm bắt buộc hiểu:**
  1. `Declarative state` (`terraform state`): Terraform so *trạng thái mong muốn* trong code với *trạng thái thực tế* đã lưu remote (ví dụ S3 + lock table tránh 2 người chạy đè!).
  2. `terraform plan` trước `apply`: luôn xem trước tài nguyên nào sẽ **create / update / destroy** (đặc biệt cảnh giác lệnh `destroy` vô tình xóa bucket dữ liệu!).
  3. **Tách môi trường** (`dev / staging / prod`) bằng workspace/folder/tfvars riêng.
  4. **Không nhét secrets vào code Terraform hay file state công khai.**

## 3. Kubernetes (K8s) — vừa đủ cho DE (không sa đà làm DevOps)

Bạn chỉ cần giải thích đúng **5 khái niệm** khi gặp câu *"Airflow `KubernetesPodOperator` / Spark on K8s hoạt động ra sao?"*:

| Khái niệm | Giải thích 1 câu đúng trọng tâm |
| --- | --- |
| **Pod** | Đơn vị chạy nhỏ nhất (thường bọc 1 container job ETL/Spark executor) — chết là mất dữ liệu ghi trong ổ tạm |
| **Deployment vs Job / CronJob** | `Deployment` giữ service sống liên tục (web/API); `Job` chạy batch tới khi xong (`exit 0`); `CronJob` chạy `Job` theo lịch |
| **ConfigMap & Secret** | Tách cấu hình không nhạy cảm và mật khẩu/token ra khỏi Docker image |
| **Resource `requests` / `limits`** | `requests` để scheduler chọn node đủ RAM/CPU; vượt `limits` RAM bị **`OOMKilled` (exit code 137)**! |
| **Namespace** | Cô lập môi trường/team (`data-dev`, `data-prod`) và áp quota tài nguyên |

**Câu hỏi phỏng vấn kinh điển:** *"Task Airflow chạy trên KubernetesPodOperator báo exit code `137`?"* → Thường do container vượt `memory limit` bị Linux **OOM killer** dừng (đọc log + tăng `memory limit` hoặc sửa code Python/Spark giảm RAM, ví dụ streaming theo chunk thay vì load cả file vào list).

Đọc tiếp: [08 · FinOps & Security cho DE](08_finops_and_security_for_de.md) · [Docker](../../03_Orchestration_And_Deployment/02_Docker/manual/README.md) · [CI/CD & phát hành](../../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md).
