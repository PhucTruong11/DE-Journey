# DE Journey · Thư viện Data Engineering (Phiên bản 2026)

Bắt đầu từ **một quyết định cần dữ liệu**. Chọn đối tượng cần đo, chốt grain và hợp đồng chỉ số, lần theo từng bản ghi tới báo cáo, rồi kiểm chứng bằng bằng chứng trước khi công bố hoặc hành động. Toàn bộ thư viện viết bằng **Markdown thuần**, mọi sơ đồ dùng **Mermaid** hiển thị trực tiếp và các ví dụ SQL/Python được kiểm chứng thực thi trên **DuckDB** và **Python stdlib 3.10+**.

| Quy mô thư viện | Chi tiết (đã kiểm chứng) |
| --- | --- |
| **Tài liệu & Sơ đồ** | **207 file Markdown** (10 khu vực `00`–`09` + `DE_Hub`) · **171 sơ đồ Mermaid** chuẩn nền phẳng |
| **Case study thực tế** | [LapLapTech](07_LapLapTech_Pipeline/README.md) (12 bảng Gold, ClickHouse/Postgres/dbt/Airflow) · [Stock_Prediction](08_Stock_Prediction/README.md) (Crypto & DeFi, Parquet/DuckDB Silver) |
| **Luyện phỏng vấn DE** | **160 câu chính + 160 câu đào sâu** (`Q01–Q160`) · **11 công ty VN** (Vừa → Lớn, Local → Global) · **7 case trọn 3 vòng (90p)** · **12 bài SQL (`S01–S12`)** · **4 case watermark (`W1–W4`)** · **5 case quyết định (`C1–C5`)** · **3 Drill thời đại AI** · **8 DSA patterns** |

### Lối vào nhanh

- **Học bài bản từ đầu:** [Lộ trình Core và Advanced](DE_Hub/README.md) · [Bản đồ nguồn chính thức](DE_Hub/sources.md) · [Tra theo triệu chứng và công nghệ](05_System_Design_And_Ops/manual/04_stack_decisions.md)
- **Ôn phỏng vấn ngay:** [Trung tâm phỏng vấn DE](09_DE_Interview/README.md) · [Bản đồ 4 nhóm công ty VN](09_DE_Interview/13_company_tiers_and_round_playbook.md) · [Tối ưu kiến thức thời đại AI](09_DE_Interview/14_ai_era_interview_and_study_optimization.md) · [CV, Portfolio & Offer VN](09_DE_Interview/17_cv_portfolio_and_offer_vn.md) · [English Phrasebook](09_DE_Interview/18_english_interview_phrasebook.md)
- **Luyện tay trực tiếp:** [12 bài SQL theo dạng đề](09_DE_Interview/21_sql/README.md) · [Viết SQL & Python](09_DE_Interview/10_live_coding.md) · [8 DSA patterns cho DE](09_DE_Interview/16_dsa_patterns_for_de.md) · [3 Drill thời đại AI](09_DE_Interview/15_ai_era_mock_drills.md)
- **Theo một lượt chạy end-to-end:** [Input, output & điểm kiểm tra từng bước](04_Data_Processing/00_ELT_Flow/manual/12_stack_handoffs.md) → [Ca trực LapLapTech](07_LapLapTech_Pipeline/09_Operations/README.md) · [Ca trực Stock_Prediction](08_Stock_Prediction/09_Operations/README.md) · [Tra sự cố theo triệu chứng](05_System_Design_And_Ops/03_Observability/manual/01_pipeline_operations.md)

---

## Bản đồ 10 khu vực kiến thức (`00` → `09`)

| Khu vực | Số bài | Nội dung cốt lõi & tài liệu nổi bật |
| --- | --- | --- |
| [00 · Business & Insight](00_Business_And_Insight/README.md) | 8 | Câu hỏi trọng tâm, hợp đồng chỉ số & grain, 3 domain, cây KPI, phân tích cơ cấu, A/B test và [so sánh KPI cùng dữ liệu](00_Business_And_Insight/cases/same_data_different_decisions.md) |
| [01 · Nền tảng](01_Foundation/README.md) | 23 | [Python ELT, testing, typing & concurrency/GIL](01_Foundation/01_Python/manual/README.md) · [SQL grain, JOIN, Window, PostgreSQL & query plan](01_Foundation/02_SQL/manual/README.md) · [API & connectors](01_Foundation/03_API/manual/README.md) · [Git](01_Foundation/04_Git/manual/README.md) · [Linux CLI](01_Foundation/05_Linux/manual/README.md) |
| [02 · Lưu trữ & Modeling](02_Data_Storage/README.md) | 20 | Parquet/JSON/CSV · [Data Lake zones & tránh Data Swamp](02_Data_Storage/02_Data_Lake/manual/01_zones_layout_and_governance.md) · [Star/Snowflake/Galaxy/OBT](02_Data_Storage/03_Data_Warehouse/manual/03_star_snowflake_galaxy_and_obt.md) · [OLTP vs OLAP & Indexing](02_Data_Storage/03_Data_Warehouse/manual/05_oltp_olap_row_columnar_indexing.md) · [Warehouse vs Lake vs Lakehouse](02_Data_Storage/04_Data_Lakehouse/manual/01_warehouse_lake_lakehouse_comparison.md) · Iceberg, Lakekeeper, BigQuery, Redshift, ClickHouse, DuckDB |
| [03 · Điều phối & Phát hành](03_Orchestration_And_Deployment/README.md) | 11 | [Airflow (DAG, recovery, Assets)](03_Orchestration_And_Deployment/01_Airflow/manual/README.md) · [Docker & Compose](03_Orchestration_And_Deployment/02_Docker/manual/README.md) · [CI/CD & phát hành chỉ số](03_Orchestration_And_Deployment/03_CI_CD/manual/README.md) |
| [04 · Xử lý dữ liệu](04_Data_Processing/README.md) | 34 | [Luồng ELT (`02–12`)](04_Data_Processing/00_ELT_Flow/manual/README.md) · [dbt (graph, incremental, snapshots, tests)](04_Data_Processing/01_dbt/manual/README.md) · [Spark/PySpark & Lakehouse](04_Data_Processing/02_Spark/manual/README.md) · [Kafka & CDC](04_Data_Processing/03_Kafka/manual/README.md) · Databricks, Trino, Flink, Feast |
| [05 · Thiết kế & Vận hành](05_System_Design_And_Ops/README.md) | 24 | Data Quality (GX/dbt/MAD), Lineage/Catalog, Observability, BI Semantics, [Capacity/Recovery/Migration](05_System_Design_And_Ops/manual/07_capacity_recovery_and_migration.md), [FinOps & Security/IAM](05_System_Design_And_Ops/manual/08_finops_and_security_for_de.md), [Ánh xạ AWS/GCP/Azure, IaC & K8s](05_System_Design_And_Ops/manual/09_cloud_mapping_iac_and_k8s.md) và các case chọn stack |
| [06 · AI/ML cho DE](06_AI_ML_For_DE/README.md) | 20 | [Ôn AI Thực chiến VinUni](06_AI_ML_For_DE/vinuni/README.md), toán & dữ liệu, đánh giá ML, [feature/label đúng thời điểm](06_AI_ML_For_DE/manual/03_features_labels_and_time.md), deep learning, MLOps, [RAG pipeline](06_AI_ML_For_DE/manual/06_rag_pipeline.md) và [Agents & MCP](06_AI_ML_For_DE/manual/07_agents_and_mcp.md) |
| [07 · Case study LapLapTech](07_LapLapTech_Pipeline/README.md) | 10 | Domain → câu hỏi → grain & 12 bảng Gold → stack → kiến trúc → ingestion/modeling → quality/recovery → ca trực & ngưỡng nâng cấp |
| [08 · Case study Stock_Prediction](08_Stock_Prediction/README.md) | 10 | Crypto & DeFi, nến & snapshot, đối soát liên sàn, Parquet/DuckDB Silver, ca trực và [so sánh với LapLapTech](05_System_Design_And_Ops/cases/laplaptech_vs_stock_prediction.md) |
| [09 · Luyện phỏng vấn DE](09_DE_Interview/README.md) | 44 | 72 câu kỹ năng (`Q01–Q72`), [88 câu 11 công ty (`Q73–Q160`)](09_DE_Interview/12_companies_vn/README.md), [7 case 3 vòng](09_DE_Interview/12_companies_vn/rounds/README.md), [4 case watermark](09_DE_Interview/19_watermark_cases.md), [5 case quyết định](09_DE_Interview/20_decision_cases.md), [12 bài SQL](09_DE_Interview/21_sql/README.md), [3 Drill AI](09_DE_Interview/15_ai_era_mock_drills.md), [8 DSA patterns](09_DE_Interview/16_dsa_patterns_for_de.md), CV/Offer & English |

---

## Chọn một tình huống để đọc ngay

| Câu hỏi thực tế | Đọc theo thứ tự | Điều cần phân biệt |
| --- | --- | --- |
| Nhận một dự án mới thì tìm hiểu domain ra sao? | [Theo dấu một đơn qua năm bộ phận](00_Business_And_Insight/manual/05_domain_discovery.md) → [so sánh KPI của các công ty](00_Business_And_Insight/cases/same_data_different_decisions.md) | Cùng dữ liệu nhưng quyền hành động, nguồn chuẩn và đồng hồ khác nhau |
| Chọn tech stack nào cho pipeline? | [Tiêu chí và chi phí](05_System_Design_And_Ops/manual/06_selecting_a_stack.md) → [bốn tình huống chọn stack](05_System_Design_And_Ops/cases/stack_tradeoffs.md) → [ba hạn giao vận](05_System_Design_And_Ops/cases/dispatch_and_reporting.md) | Độ mới của nguồn, tốc độ xử lý và độ trễ truy vấn là ba phép đo |
| Vì sao doanh số thuần giảm? | [Quyết định và grain](00_Business_And_Insight/manual/02_business_domains.md) → [đơn và hoàn muộn](04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md) → [cây KPI](00_Business_And_Insight/manual/03_metric_tree_and_unit_economics.md) | Một ngày bị điều chỉnh khác với hai kỳ kinh doanh tăng giảm |
| Tổng khách trả phí đứng yên, có mất khách không? | [Hai mốc thuê bao](00_Business_And_Insight/manual/02_business_domains.md) → [SQL giao hai tập](01_Foundation/02_SQL/manual/06_sql_case_and_reconciliation.md) → [cohort D7](01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) | Khách mới có thể bù vào số khách rời đi |
| Có bao nhiêu kiện đến hạn giao đúng giờ? | [Mốc cam kết](00_Business_And_Insight/manual/02_business_domains.md) → [giữ đủ mẫu số](04_Data_Processing/01_dbt/manual/06_sales_elt_case.md) → [điều phối khi đến muộn](03_Orchestration_And_Deployment/01_Airflow/manual/05_elt_case.md) | Thiếu bản ghi giao thành công khác với thiếu cả lô dữ liệu |
| Người dùng có so sánh laptop sau khi xem? | [LapLapTech từ domain tới dashboard](07_LapLapTech_Pipeline/README.md) → [case mô phỏng](05_System_Design_And_Ops/cases/product_funnel.md) → [bàn giao kết quả](05_System_Design_And_Ops/04_BI_And_Semantics/manual/01_dashboard_and_decisions.md) | Có cả hai sự kiện chưa chứng minh đúng thứ tự hay có mua hàng |
| Giá tăng mà phí giao thức giảm, số liệu đã đủ chưa? | [Stock_Prediction](08_Stock_Prediction/README.md) → [kiểm tra hai kỳ phí](08_Stock_Prediction/02_Business_Questions_And_Insights/README.md) → [đối soát Silver](08_Stock_Prediction/07_Quality_And_Recovery/README.md) | Tổng một phần, giá trị 0 và chỉ số thiếu có ý nghĩa khác nhau |
| Vì sao hai dự án cùng dùng Python và dbt lại chọn kiến trúc khác nhau? | [So sánh LapLapTech và Stock_Prediction](05_System_Design_And_Ops/cases/laplaptech_vs_stock_prediction.md) | Giao dịch công bố 12 bảng và khả năng tái hiện dữ liệu tại giờ chốt giải quyết hai nhu cầu khác nhau |
| Nên dùng SQL, ML hay trợ lý AI? | [Cách chọn theo câu hỏi](06_AI_ML_For_DE/README.md) → [bốn kiến trúc tham khảo](06_AI_ML_For_DE/cases/01_platform_comparison.md) → [trợ lý laptop](06_AI_ML_For_DE/cases/02_laptop_assistant.md) | Kết quả đã ghi nhận, dự đoán và tác động của can thiệp cần bằng chứng riêng |
| Cắt 50% chi phí cloud và bảo vệ PII/ACL thế nào? | [FinOps & Security/IAM](05_System_Design_And_Ops/manual/08_finops_and_security_for_de.md) → [Ánh xạ AWS/GCP/Azure](05_System_Design_And_Ops/manual/09_cloud_mapping_iac_and_k8s.md) | Giữ nguyên raw replay, quality gate & quyền truy cập trước khi hạ tần suất refresh |
| Sắp phỏng vấn thời đại AI (No-AI, AI-Allowed hay Take-home Defense)? | [Bản đồ công ty VN](09_DE_Interview/13_company_tiers_and_round_playbook.md) → [Chiến lược 80/20 thời đại AI](09_DE_Interview/14_ai_era_interview_and_study_optimization.md) → [3 Drill thực chiến](09_DE_Interview/15_ai_era_mock_drills.md) | Gõ cú pháp nhanh không thay được khả năng bắt lỗi ngầm và chứng minh độ đúng |

---

## Core · từ nhu cầu đến số liệu dùng được

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  B["Quyết định, người dùng và hạn chót"] --> Q["Chỉ số, đối tượng, grain và mốc thời gian"]
  Q --> S["Quyền đọc, dữ liệu cần lấy và bằng chứng đủ nguồn"]
  S --> R["Nạp raw và giữ dấu vết lô"]
  R --> C["Làm sạch, chọn phiên bản và xử lý dòng lỗi"]
  C --> M["SQL và dbt tạo fact, dimension và mart"]
  M --> G{"Khớp khóa, tổng và kỳ báo cáo?"}
  G -->|Chưa| H["Giữ bản đã duyệt và sửa đúng phạm vi"]
  H --> C
  H -.-> S
  G -->|Đạt| P["Công bố phiên bản cho người dùng"]
  P --> I["Đọc kết quả, nêu giới hạn và chọn hành động"]
  I -.-> Q
  P --> ML["Dự đoán từ feature có tại thời điểm quyết định"]
  Q -.-> RAG["Tra định nghĩa và tài liệu đúng quyền"]
  ML --> I
  RAG --> I
  A["Điều phối, theo dõi và phục hồi"] -.-> R
  A -.-> G
```

Sơ đồ dùng ELT cho phần dữ liệu được phép lưu ở đích. Khi cần loại trường nhạy cảm trước khi nạp, xem [ranh giới ETL và ELT](04_Data_Processing/00_ELT_Flow/manual/02_elt_architecture_and_stage_io.md). Khi có lỗi, quay về bước đầu tiên sai. Một phép JOIN nhân dòng chỉ cần sửa và tính lại từ đầu vào đủ tin cậy.

---

## Trung tâm Luyện Phỏng Vấn DE (`09_DE_Interview/`)

| Nhóm ôn luyện | Nội dung & điểm vào |
| --- | --- |
| **Theo kỹ năng (`Q01–Q72`)** | 9 chủ đề từ Business/Grain, SQL, Python, Airflow/dbt, Storage/Spark, Streaming, System Design đến [Bảo vệ 2 dự án](09_DE_Interview/08_projects.md) và Hành vi/AI ([Mục lục](09_DE_Interview/README.md)) |
| **Theo 11 công ty VN (`Q73–Q160`)** | [MoMo, VNGGames, FPT Software, NAB, Viettel, Haravan, Home Credit, KMS, VinFast, Shopee, Global Fashion Group](09_DE_Interview/12_companies_vn/README.md) · [7 case trọn 3 vòng 90 phút](09_DE_Interview/12_companies_vn/rounds/README.md) |
| **Giải tình huống chuyên sâu** | [4 case watermark (`W1–W4`)](09_DE_Interview/19_watermark_cases.md) · [5 case bảo vệ quyết định (`C1–C5`)](09_DE_Interview/20_decision_cases.md) · [3 buổi mô phỏng Junior/Middle/Senior](09_DE_Interview/11_mock_interviews.md) |
| **Thực hành Code & DSA** | [12 bài SQL (`S01–S12`)](09_DE_Interview/21_sql/README.md) · [Live coding SQL & Python](09_DE_Interview/10_live_coding.md) · [8 DSA patterns cho DE](09_DE_Interview/16_dsa_patterns_for_de.md) |
| **Chiến lược, Thời đại AI & Offer** | [4 nhóm công ty VN (Vừa→Lớn, Local→Global)](09_DE_Interview/13_company_tiers_and_round_playbook.md) · [Tối ưu học thời đại AI](09_DE_Interview/14_ai_era_interview_and_study_optimization.md) · [3 Drill AI](09_DE_Interview/15_ai_era_mock_drills.md) · [CV, Portfolio & Offer VN](09_DE_Interview/17_cv_portfolio_and_offer_vn.md) · [English Phrasebook](09_DE_Interview/18_english_interview_phrasebook.md) |

---

## Advanced · mở đúng nhánh khi gặp giới hạn

- **API sửa hoặc xóa dữ liệu cũ** → [chọn connector](01_Foundation/03_API/manual/03_connector_selection.md) → [watermark, lookback và replay](04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) → [CDC](04_Data_Processing/03_Kafka/manual/01_cdc_and_replay.md).
- **Nhiều nguồn hoặc định nghĩa thay đổi** → [dimension và hai trục thời gian](02_Data_Storage/03_Data_Warehouse/manual/02_shared_dimensions_and_history.md) → [đối soát](05_System_Design_And_Ops/01_Data_Quality/manual/01_profiling_and_quality_gates.md) → [phiên bản metric](05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/01_governance_and_metric_changes.md).
- **Vượt ngân sách, trễ hạn hoặc nhiều worker** → [ước lượng tải và SLO](05_System_Design_And_Ops/manual/03_design_review.md) → [FinOps & Security](05_System_Design_And_Ops/manual/08_finops_and_security_for_de.md) → [Spark](04_Data_Processing/02_Spark/manual/README.md) → [phục hồi phân tán](05_System_Design_And_Ops/manual/05_distributed_recovery.md).
- **Dashboard đổi xu hướng** → [kiểm tra dữ liệu](05_System_Design_And_Ops/01_Data_Quality/manual/01_profiling_and_quality_gates.md) → [cơ cấu và thử nghiệm](00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) → [cách trình bày](05_System_Design_And_Ops/04_BI_And_Semantics/manual/01_dashboard_and_decisions.md).
- **Đa cloud, hạ tầng bằng code & container** → [Ánh xạ AWS/GCP/Azure, Terraform & K8s](05_System_Design_And_Ops/manual/09_cloud_mapping_iac_and_k8s.md) → [Docker](03_Orchestration_And_Deployment/02_Docker/manual/README.md) → [CI/CD](03_Orchestration_And_Deployment/03_CI_CD/manual/README.md).

---

*Các số liệu trong bài tập và tình huống phỏng vấn là dữ liệu minh họa phục vụ suy luận; đề theo công ty được biên soạn từ nguồn công khai và không đại diện cho đề tuyển dụng hay hạ tầng nội bộ. Ghi chú dự án lưu bằng chứng tại thời điểm ghi nhận — luôn đối chiếu điều kiện áp dụng trước khi đưa vào hệ thống thực tế.*
