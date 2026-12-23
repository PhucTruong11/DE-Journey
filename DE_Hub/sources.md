# Bản đồ nguồn đọc thêm theo câu hỏi DE

[Thư viện](../README.md) · [Lộ trình chính](README.md)

## Mã nguồn hai case study

| Case trong thư viện | Mốc mã đối chiếu | Đọc để kiểm chứng |
| --- | --- | --- |
| [LapLapTech](../07_LapLapTech_Pipeline/README.md) | [e6ac781](https://github.com/PhucTruong11/laplaptech_pipeline/tree/e6ac781cab0fa3ba0f25ddadbf907a428231f8b3) | Phiên-ngày, mô hình dbt, điều phối và giao dịch công bố Gold |
| [Stock_Prediction](../08_Stock_Prediction/README.md) | [b23dc73](https://github.com/PhucTruong11/crypto-quantamental-pipeline/tree/b23dc7354b993ba850e974d13e18259f7416b8ec) | Hợp đồng nến, lịch sử nguồn, cập nhật theo receipt và test Silver |

[Bài so sánh hai dự án](../05_System_Design_And_Ops/cases/laplaptech_vs_stock_prediction.md) phân biệt các lựa chọn đã có trong mã với phương án thay thế.

## Nguồn tham khảo cho lộ trình

Đợt tổng hợp 18/12/2026 dùng hai mốc cố định của **tunguyenn99**. Các liên kết dưới đây trỏ tới nguồn gốc từng chủ đề. Số liệu, câu hỏi, sơ đồ và truy vấn minh họa trong các bài bổ sung được biên soạn riêng cho DE Journey.

## Lộ trình theo vai trò → trách nhiệm trong pipeline

Đối chiếu [data-road-map-by-roles tại 6ccc86c](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23) với [các nhóm công nghệ](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack). Dùng phần giao nhau giữa các vai trò để xác định đầu ra cần bàn giao. Chức danh có thể thay đổi giữa các nhóm.

| Đọc từ nguồn | Khi cần hiểu | Đọc trong DE Journey |
| --- | --- | --- |
| [Data Analyst](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/roadmap_viet/ROADMAP-DA.md) | Ai ra quyết định, giả thuyết nào cần phân biệt? | [Câu hỏi](../00_Business_And_Insight/manual/00_focus_question_and_insight.md) → [chẩn đoán](../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) |
| [BI](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/roadmap_viet/ROADMAP-BI.md) và [BI tools](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/bi-tools) | Bộ lọc và cách trình bày thay đổi ý nghĩa ra sao? | [Dashboard và quyết định](../05_System_Design_And_Ops/04_BI_And_Semantics/manual/01_dashboard_and_decisions.md) |
| [BI Engineer](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/roadmap_viet/ROADMAP-BI-ENGINEER.md) | Liên kết nhiều fact, lịch sử, lịch làm mới và quyền | [Dimension dùng chung](../02_Data_Storage/03_Data_Warehouse/manual/02_shared_dimensions_and_history.md) → [SLO](../05_System_Design_And_Ops/manual/03_design_review.md) |
| [Analytics Engineer](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/roadmap_viet/ROADMAP-AE.md) và [dbt](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/transformation/DBT.md) | Tổ chức model, test, macro, lịch sử và ngữ nghĩa | [Hệ thống dbt](../04_Data_Processing/01_dbt/manual/README.md) → [quản trị metric](../05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/01_governance_and_metric_changes.md) |
| [DA sang AE](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/roadmap_viet/ROADMAP-SWITCH-DA-TO-AE.md) | Khi nào truy vấn một lần cần thành mô hình dùng chung? | [Từ SQL đến phát hành](../03_Orchestration_And_Deployment/03_CI_CD/manual/01_query_to_release.md) |
| [Python, SQL và Git](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/fundamentals) · [ingestion](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/ingestion) | Ai giữ state khi đọc nguồn? | [Nền tảng](../01_Foundation/README.md) → [chọn connector](../01_Foundation/03_API/manual/03_connector_selection.md) → [GA4](../02_Data_Storage/07_BigQuery/manual/01_event_export.md) |
| [Storage](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/storage) · [orchestration](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/orchestration) · [hạ tầng](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/infrastructure) | Tách nơi lưu, nơi xử lý và nơi điều phối | [Kho và engine](../02_Data_Storage/README.md) → [Airflow và triển khai](../03_Orchestration_And_Deployment/README.md) |
| [Data quality](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/governance/DATA-QUALITY.md) · [OpenMetadata](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/governance/OPENMETADATA.md) | Truy vết và chặn thay đổi ảnh hưởng người đọc | [Đối soát](../05_System_Design_And_Ops/01_Data_Quality/manual/01_profiling_and_quality_gates.md) → [catalog và lineage](../05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/README.md) |

Ở mốc này, mục lục nguồn có nhắc `ROADMAP-DG.md` nhưng [thư mục tiếng Việt](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23/roadmap_viet) có năm bài vai trò và chuyển đổi. Dùng hai tài liệu trong `techstack/governance` cho phần quản trị. Không dùng số lương, thời gian lên cấp hoặc ví dụ cài đặt của nguồn làm chuẩn kỹ thuật.

## Tủ sách Xóm Data → chủ đề cần đào sâu

Đã đối chiếu [thu_vien_cua_xom_data tại 25c0a20](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c), chọn 11 tài liệu theo mục lục và các phần đọc mẫu. Bảng chỉ đường tới nhóm tài liệu để người đọc tìm theo tên. Bài kỹ thuật dẫn thêm nguồn chính thức tại nơi cần tra hành vi của công cụ.

| Nhóm nguồn và tên tài liệu | Nên tìm phần nào? | Nối vào đâu? |
| --- | --- | --- |
| [Analytical Thinking](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/01_Data_Foundations/Analytical_Thinking) · *Thinking with Data*, *Product Growth Metrics Cheat Sheet* | Khoanh phạm vi, lập luận và chỉ số thu hút khách | [Cây KPI và hiệu quả từng khách](../00_Business_And_Insight/manual/03_metric_tree_and_unit_economics.md) |
| [Statistics and Math](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/01_Data_Foundations/Statistics_and_Math) · *Practical Statistics for Data Scientists*, bản 2 | Khám phá dữ liệu, biến thiên, chọn mẫu và thử nghiệm | [Kiểm biến động](../05_System_Design_And_Ops/01_Data_Quality/manual/01_profiling_and_quality_gates.md) · [A/B](../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) |
| [SQL](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/02_Data_Tools/SQL) · *SQL for Data Analysis* | Chuỗi thời gian, cohort và thử nghiệm | [Window](../01_Foundation/02_SQL/manual/03_windows_for_analysis.md) · [hai truy vấn về hành vi](../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) |
| [Trực quan hóa](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/03_Data_Visualization) · *10 Visualization Tips*, *From Blah to Boardroom* | Chọn biểu đồ, đặt tiêu đề và dẫn chứng cho người ra quyết định | [Từ mart đến một trang BI](../05_System_Design_And_Ops/04_BI_And_Semantics/manual/01_dashboard_and_decisions.md) |
| [Phân tích ứng dụng](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/04_Data_Science_and_Analytics) · *Data Science for Business* | Tách bài toán doanh nghiệp, phép đo và giá trị hành động | [Quyết định sản phẩm](../05_System_Design_And_Ops/cases/product_funnel.md) |
| [Data Warehousing](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/05_Data_Engineering/Data_Warehousing) · *The Data Warehouse Toolkit*, bản 2 | Quy trình nghiệp vụ, fact bán lẻ và lịch sử dimension | [Chọn grain](../02_Data_Storage/03_Data_Warehouse/manual/01_modeling_for_questions.md) · [bridge và lịch sử](../02_Data_Storage/03_Data_Warehouse/manual/02_shared_dimensions_and_history.md) |
| [ETL and Pipelines](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/05_Data_Engineering/ETL_and_Pipelines) · *Fundamentals of Data Engineering* | Vòng đời từ hệ nguồn đến serving, ràng buộc xuyên các bước | [Luồng ELT](../04_Data_Processing/00_ELT_Flow/manual/README.md) · [thiết kế hệ thống](../05_System_Design_And_Ops/manual/README.md) |
| [ETL and Pipelines](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/05_Data_Engineering/ETL_and_Pipelines) · *Designing Data-Intensive Applications*, *Rebuilding Reliable Data Pipelines Through Modern Tools* | Dữ liệu phân tán và dẫn xuất, khoanh vùng lỗi của job và luồng phụ thuộc | [Khôi phục phân tán](../05_System_Design_And_Ops/manual/05_distributed_recovery.md) · [quan sát hệ thống](../05_System_Design_And_Ops/03_Observability/manual/README.md) |

## Từ định nghĩa của doanh nghiệp tới lựa chọn kiến trúc

- [Ba cặp chỉ số](../00_Business_And_Insight/cases/same_data_different_decisions.md) dẫn tới báo cáo của Etsy và Airbnb cùng định nghĩa của Shopify, STR và Stripe. Các phép tính minh họa dùng dữ liệu riêng.
- [Khung chọn công nghệ](../05_System_Design_And_Ops/manual/06_selecting_a_stack.md) nối hướng dẫn của AWS và Google SRE với [quyết định theo tải](../05_System_Design_And_Ops/cases/stack_tradeoffs.md) và [phân tích vận hành của Uber](../05_System_Design_And_Ops/cases/dispatch_and_reporting.md).

## AI/ML trong DE → đối chiếu thiết kế với mã

[VinUni](https://vinuni.edu.vn/aithucchien/) công bố mục tiêu, quy trình tuyển chọn và cấu trúc chương trình AI Thực chiến. [Lịch ôn và bài tự kiểm](../06_AI_ML_For_DE/vinuni/README.md) do thư viện tự biên soạn. Đối chiếu phần toán với [Mathematics for Machine Learning](https://mml-book.github.io/) và phần đánh giá mô hình với [An Introduction to Statistical Learning](https://www.statlearning.com/).

[Bảng đối chiếu bốn bài toán](../06_AI_ML_For_DE/cases/01_platform_comparison.md) liên kết tới đúng phiên bản README, tài liệu kiến trúc, DAG và mã huấn luyện đã tham khảo. Đường dẫn Agent Harness bị rút gọn nên giữ cả hai ứng viên có README trùng nhau.

| Câu hỏi | Bài đọc và nguồn chuyên môn trong bài |
| --- | --- |
| Xếp hạng, xác suất hay quyết định? | [Đánh giá ML và calibration](../06_AI_ML_For_DE/manual/02_ml_and_evaluation.md) · [Thời điểm dữ liệu khả dụng](../06_AI_ML_For_DE/manual/03_features_labels_and_time.md) |
| Giao model nào, phục hồi ra sao? | [Serving, registry và phát hành](../06_AI_ML_For_DE/manual/05_serving_and_mlops.md) |
| Trợ lý được xem gì và gọi gì? | [RAG và truy xuất](../06_AI_ML_For_DE/manual/06_rag_pipeline.md) · [MCP và quyền](../06_AI_ML_For_DE/manual/07_agents_and_mcp.md) |

Khi cần thiết kế cho một hệ thống cụ thể, ưu tiên hợp đồng nguồn, phiên bản triển khai, bằng chứng kiểm thử và tài liệu chính thức tương ứng. Bản đồ này không lưu bản sao PDF, bộ đề thi hay lịch theo dõi học tập.
