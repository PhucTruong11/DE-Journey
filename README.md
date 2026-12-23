# DE Journey · Thư viện Data Engineering

Bắt đầu từ **một quyết định cần dữ liệu**. Chọn đối tượng cần đo, lần theo từng bản ghi tới báo cáo, rồi kiểm tra bằng chứng trước khi hành động. Toàn bộ kiến thức nằm trong Markdown, sơ đồ dùng Mermaid ngay trong bài.

**[Lộ trình Core và Advanced](DE_Hub/README.md)** · [Tra theo triệu chứng và công nghệ](05_System_Design_And_Ops/manual/04_stack_decisions.md) · [Bản đồ nguồn](DE_Hub/sources.md)

**[Luyện phỏng vấn DE](09_DE_Interview/README.md)** · [Viết SQL và Python](09_DE_Interview/10_live_coding.md) · [Bảo vệ hai dự án](09_DE_Interview/08_projects.md) · [Ba buổi phỏng vấn mô phỏng](09_DE_Interview/11_mock_interviews.md)

**Theo một lượt chạy** → [Input, output và điểm kiểm tra từng bước](04_Data_Processing/00_ELT_Flow/manual/12_stack_handoffs.md) → [ca trực LapLapTech](07_LapLapTech_Pipeline/09_Operations/README.md) · [ca trực Stock_Prediction](08_Stock_Prediction/09_Operations/README.md) · [tra sự cố theo triệu chứng](05_System_Design_And_Ops/03_Observability/manual/01_pipeline_operations.md).

## Chọn một tình huống để đọc

| Câu hỏi | Đọc theo thứ tự | Điều cần phân biệt |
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

| Khu vực | Tìm theo nhu cầu |
| --- | --- |
| [00 · Business và insight](00_Business_And_Insight/README.md) | Câu hỏi, hợp đồng chỉ số, domain, cây KPI, chi phí khách mới, phân tích và thử nghiệm |
| [01 · Nền tảng](01_Foundation/README.md) | Python, SQL, PostgreSQL, API, connector, Git, Linux |
| [02 · Lưu trữ](02_Data_Storage/README.md) | JSON, CSV, Parquet, kho dữ liệu, lịch sử, lakehouse và lựa chọn engine |
| [03 · Điều phối và phát hành](03_Orchestration_And_Deployment/README.md) | Airflow, Docker, CI/CD và chuyển từ truy vấn sang chỉ số dùng chung |
| [04 · Xử lý](04_Data_Processing/README.md) | Luồng ELT, dbt, Spark, Kafka, Databricks, Trino, Flink, Feast |
| [05 · Thiết kế và vận hành](05_System_Design_And_Ops/README.md) | Chất lượng, lineage, quản trị, quan sát, BI, chi phí, khôi phục và case dự án |
| [06 · AI/ML cho DE](06_AI_ML_For_DE/README.md) | Toán và dữ liệu, đánh giá ML, feature và nhãn, deep learning, MLOps, RAG, agent và MCP |
| [07 · Case study LapLapTech](07_LapLapTech_Pipeline/README.md) | Domain, insight, 12 bảng Gold, lựa chọn stack, kiến trúc, ELT, phục hồi và điều kiện thay đổi |
| [08 · Case study Stock_Prediction](08_Stock_Prediction/README.md) | Crypto & DeFi, nến và snapshot, đối soát liên sàn, Parquet, DuckDB, Silver và [so sánh với LapLapTech](05_System_Design_And_Ops/cases/laplaptech_vs_stock_prediction.md) |
| [09 · Luyện phỏng vấn DE](09_DE_Interview/README.md) | 72 câu kỹ năng, [88 câu theo 11 công ty](09_DE_Interview/12_companies_vn/README.md), 160 câu hỏi tiếp, 6 bài coding, 3 buổi theo cấp độ, [7 case 3 vòng](09_DE_Interview/12_companies_vn/rounds/README.md), [bản đồ công ty](09_DE_Interview/13_company_tiers_and_round_playbook.md), [ôn luyện thời đại AI](09_DE_Interview/14_ai_era_interview_and_study_optimization.md), [3 Drill AI](09_DE_Interview/15_ai_era_mock_drills.md), [8 DSA patterns](09_DE_Interview/16_dsa_patterns_for_de.md), [CV/Offer VN](09_DE_Interview/17_cv_portfolio_and_offer_vn.md) và [English Phrasebook](09_DE_Interview/18_english_interview_phrasebook.md) |

## Advanced · mở đúng nhánh khi gặp giới hạn

- **API sửa hoặc xóa dữ liệu cũ** → [chọn connector](01_Foundation/03_API/manual/03_connector_selection.md) → [watermark, lookback và replay](04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) → [CDC](04_Data_Processing/03_Kafka/manual/01_cdc_and_replay.md).
- **Nhiều nguồn hoặc định nghĩa thay đổi** → [dimension và hai trục thời gian](02_Data_Storage/03_Data_Warehouse/manual/02_shared_dimensions_and_history.md) → [đối soát](05_System_Design_And_Ops/01_Data_Quality/manual/01_profiling_and_quality_gates.md) → [phiên bản metric](05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/01_governance_and_metric_changes.md).
- **Vượt ngân sách, trễ hạn hoặc nhiều worker** → [ước lượng tải và SLO](05_System_Design_And_Ops/manual/03_design_review.md) → [Spark](04_Data_Processing/02_Spark/manual/README.md) → [phục hồi phân tán](05_System_Design_And_Ops/manual/05_distributed_recovery.md).
- **Dashboard đổi xu hướng** → [kiểm tra dữ liệu](05_System_Design_And_Ops/01_Data_Quality/manual/01_profiling_and_quality_gates.md) → [cơ cấu và thử nghiệm](00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) → [cách trình bày](05_System_Design_And_Ops/04_BI_And_Semantics/manual/01_dashboard_and_decisions.md).

Các số trong bài là dữ liệu minh họa. Ghi chú dự án lưu bằng chứng ở thời điểm ghi nhận. Hãy đọc điều kiện áp dụng trước khi dùng một thiết kế cho hệ thống thật.
