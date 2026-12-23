# Lộ trình DE · từ câu hỏi tới quyết định

[Thư viện](../README.md) · [Nguồn và chủ đề được chọn](sources.md) · [Tra theo lỗi từng công nghệ](../05_System_Design_And_Ops/manual/04_stack_decisions.md)

[Luyện phỏng vấn theo chủ đề](../09_DE_Interview/README.md) · [Watermark và replay](../09_DE_Interview/19_watermark_cases.md) · [Bảo vệ quyết định](../09_DE_Interview/20_decision_cases.md) · [12 bài SQL](../09_DE_Interview/21_sql/README.md) · [SQL và Python](../09_DE_Interview/10_live_coding.md) · [Mô phỏng phỏng vấn](../09_DE_Interview/11_mock_interviews.md)

[Phỏng vấn mô phỏng theo 11 công ty tại VN (Q73–Q160)](../09_DE_Interview/12_companies_vn/README.md) · [Bản đồ vòng phỏng vấn Vừa→Lớn / Local→Global](../09_DE_Interview/13_company_tiers_and_round_playbook.md) · [Tối ưu kiến thức thời đại AI](../09_DE_Interview/14_ai_era_interview_and_study_optimization.md) · [8 DSA patterns](../09_DE_Interview/16_dsa_patterns_for_de.md) · [CV & Offer VN](../09_DE_Interview/17_cv_portfolio_and_offer_vn.md) · [English Phrasebook](../09_DE_Interview/18_english_interview_phrasebook.md)

**Core 00–05** theo một lô dữ liệu đến khi người dùng đọc được kết quả. **Advanced 06 và các nhánh** dành cho trường hợp phải xử lý lịch sử, tải lớn, nhiều consumer hoặc cần bằng chứng mạnh hơn cho quyết định. Các bước ở đây là thứ tự đọc, độc lập với số thư mục. [Nhánh AI/ML](../06_AI_ML_For_DE/README.md) có thể đọc ngay sau Core. [Tra cứu riêng phần nghiệp vụ và insight](../00_Business_And_Insight/README.md).

| Muốn lần theo một ví dụ | Điểm vào | Điểm đối chiếu |
| --- | --- | --- |
| Bán lẻ | [Ngày bán và hoàn tiền](../00_Business_And_Insight/manual/02_business_domains.md) | [Hai ngày bán cộng lại 210.000 VND](../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md) |
| SaaS | [Tập tài khoản ở hai mốc](../00_Business_And_Insight/manual/02_business_domains.md) | [Còn 2 trong 3 tài khoản cũ](../01_Foundation/02_SQL/manual/06_sql_case_and_reconciliation.md) |
| Giao vận | [Tập kiện đến hạn](../00_Business_And_Insight/manual/02_business_domains.md) | [1 trong 3 kiện đúng giờ](../04_Data_Processing/01_dbt/manual/06_sales_elt_case.md) |
| Hành vi sản phẩm | [Từ xem đến so sánh laptop](../05_System_Design_And_Ops/cases/product_funnel.md) | [4 phiên có cả hai bước, 2 phiên đúng thứ tự](../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) |

**Theo một dự án từ đầu đến cuối** → [LapLapTech](../07_LapLapTech_Pipeline/README.md) → [chốt câu hỏi](../07_LapLapTech_Pipeline/02_Business_Questions_And_Insights/README.md) → [chọn grain](../07_LapLapTech_Pipeline/03_Grain_And_Metrics/README.md) → [lý do chọn stack](../07_LapLapTech_Pipeline/04_Tech_Stack/README.md) → [kiến trúc](../07_LapLapTech_Pipeline/05_System_Architecture/README.md) → [điều kiện thay đổi](../07_LapLapTech_Pipeline/08_When_To_Change/README.md).

**Theo một nến từ API đến Silver** → [Stock_Prediction](../08_Stock_Prediction/README.md) → [phạm vi phân tích](../08_Stock_Prediction/01_Domain/README.md) → [grain và SQL](../08_Stock_Prediction/03_Grain_And_Metrics/README.md) → [kiến trúc lake](../08_Stock_Prediction/05_System_Architecture/README.md) → [nạp tăng dần](../08_Stock_Prediction/06_Ingestion_And_Modeling/README.md) → [đối soát](../08_Stock_Prediction/07_Quality_And_Recovery/README.md).

**Đặt hai dự án cạnh nhau** → [từ câu hỏi nghiệp vụ đến quyết định chọn PostgreSQL hoặc Parquet và DuckDB](../05_System_Design_And_Ops/cases/laplaptech_vs_stock_prediction.md).

## Đọc theo luồng vận hành

| Muốn hiểu | Đọc theo thứ tự |
| --- | --- |
| Core · một lượt chạy | [Từ nguồn tới người đọc](../04_Data_Processing/00_ELT_Flow/manual/12_stack_handoffs.md) → [Airflow, Docker và dbt](../03_Orchestration_And_Deployment/01_Airflow/manual/06_airflow_dbt_release.md) → [kiểm độ trễ và sự cố](../05_System_Design_And_Ops/03_Observability/manual/01_pipeline_operations.md) |
| Cùng quy trình, hai domain | [Phiên-ngày và phiên Gold](../07_LapLapTech_Pipeline/09_Operations/README.md) ↔ [Nến đóng, receipt và độ phủ phí](../08_Stock_Prediction/09_Operations/README.md) |
| Advanced · khi yêu cầu thay đổi | [Spark ghi bảng, Trino đọc cùng snapshot](../04_Data_Processing/02_Spark/manual/05_lakehouse_execution.md) · [Kafka và Flink sửa cửa sổ trễ](../04_Data_Processing/06_Flink/manual/01_trade_window_recovery.md) |

## 00 · Quyết định, chỉ số và kiến trúc

1. [Focus question và insight](../00_Business_And_Insight/manual/00_focus_question_and_insight.md): ai quyết định gì, thông tin cần tìm và điều chưa biết.
2. [Metric, grain và contract](../00_Business_And_Insight/manual/01_metrics_grain_contract.md): thế nào là đúng; một row đại diện gì; keys/time/currency/scope.
3. [Nghiên cứu domain](../00_Business_And_Insight/manual/05_domain_discovery.md) và [so sánh cửa hàng với sàn, nền tảng đặt phòng với khách sạn, giữ khách với giữ giá trị](../00_Business_And_Insight/cases/same_data_different_decisions.md).
4. [Ba domain](../00_Business_And_Insight/manual/02_business_domains.md) để so transaction, periodic snapshot và accumulating snapshot.
5. [Architecture và stage I/O](../04_Data_Processing/00_ELT_Flow/manual/02_elt_architecture_and_stage_io.md): source → extract/load raw → clean/model → gate/publish → serving.
6. [Chọn stack và tính tổng chi phí](../05_System_Design_And_Ops/manual/06_selecting_a_stack.md) → [giữ hay đổi stack của LapLapTech](../05_System_Design_And_Ops/cases/stack_tradeoffs.md) → [chọn batch, lô nhỏ hay luồng sự kiện](../05_System_Design_And_Ops/cases/dispatch_and_reporting.md).

[Từ cây KPI đến chi phí trên mỗi khách](../00_Business_And_Insight/manual/03_metric_tree_and_unit_economics.md) giúp tách số đơn, giá trị đơn và hoàn tiền. Nếu kết quả thay đổi, xác định cần kiểm dữ liệu gì trước khi điều chỉnh ngân sách.

Khi chuyển sang ingestion/modeling, đọc tiếp [03 · Ingestion và raw](../04_Data_Processing/00_ELT_Flow/manual/03_extract_load_raw.md) và [04 · Clean/standardize](../04_Data_Processing/00_ELT_Flow/manual/04_clean_standardize.md). Đây là phần input contract mà Python/SQL/dbt sẽ cùng sử dụng.

## 01 · Nhận dữ liệu bằng Python và kiểm soát việc chạy

| Chương | Nội dung | Mốc hiểu |
| --- | --- | --- |
| [01 · Python cho ELT](../01_Foundation/01_Python/manual/01_python_for_elt.md) | Execution/types/records, missing/NULL, functions, iteration/context | Biết code chạy khi nào, data được giữ đâu và hàm nhận/trả gì |
| [02 · I/O và reliability](../01_Foundation/01_Python/manual/02_data_io_and_reliability.md) | JSON/CSV/Parquet, money/time, HTTP/pages/auth, bounded memory | Parsing và request thành công khác dữ liệu hợp lệ/đầy đủ |
| [03 · State và recovery](../01_Foundation/01_Python/manual/03_state_and_recovery.md) | Cursor/ties, raw commit/checkpoint, retry/replay, late updates/deletes | Giải thích crash giữa raw commit và state, không mất/nhân data |
| [04 · Orders ingestion case](../01_Foundation/01_Python/manual/04_ingestion_case.md) | API → raw → target SQL, metadata và failure paths | Nhìn được cả flow thay vì từng request rời |

Đọc kèm [API](../01_Foundation/03_API/manual/README.md) và [JSON/CSV/Parquet](../02_Data_Storage/01_Data_Formats/manual/README.md). OOP sâu, ML và mọi thư viện Python không thuộc phần trước của trục này.

Đi sâu theo nhu cầu: [HTTP → raw contract](../01_Foundation/03_API/manual/01_http_to_raw_contract.md), [bytes/types/formats/schema drift](../02_Data_Storage/01_Data_Formats/manual/01_representation_schema_and_drift.md), [lookback/incremental/dedup/watermark](../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md).

[Chọn connector theo cách đọc và ghi](../01_Foundation/03_API/manual/03_connector_selection.md) khi cần quản lý thay đổi, xóa và nạp lại. Với dữ liệu hành vi, xem [GA4 trên BigQuery](../02_Data_Storage/07_BigQuery/manual/01_event_export.md).

Nếu nguồn là website, đọc [02 · Crawling/source collection](../01_Foundation/03_API/manual/02_crawling_and_source_collection.md): crawl tìm/duyệt pages, scrape lấy fields; ingestion chịu trách nhiệm raw commit/state/coverage. Không cần tạo một nhánh học riêng trùng Python/API.

## 02 · SQL và mô hình phân tích

| Chương | Nội dung | Mốc hiểu |
| --- | --- | --- |
| [01 · Query và grain](../01_Foundation/02_SQL/manual/01_query_and_grain.md) | Logical flow, NULL, JOIN/cardinality, CTE/window, money/time | Biết phép lọc/JOIN/aggregate đổi population và grain thế nào |
| [02 · JOIN cho phân tích](../01_Foundation/02_SQL/manual/02_joins_for_analysis.md) | Cardinality, JOIN types, NULL, EXISTS/anti-join, historical matching | Enrich/filter đúng population; không nhân sales hoặc ghép sai version |
| [03 · Window cho phân tích](../01_Foundation/02_SQL/manual/03_windows_for_analysis.md) | Partition/order/frame, ranking, LAG/LEAD, running/moving metrics | Đúng ties, denominator và ngày thiếu trước khi diễn giải tăng trưởng |
| [04 · Modeling và state](../01_Foundation/02_SQL/manual/04_modeling_and_state.md) | Facts/dimensions/history, source versions, upsert/delete, transaction/publish | Current state khác history và cách giữ metric khi update |
| [05 · PostgreSQL architecture](../01_Foundation/02_SQL/manual/05_postgresql_architecture.md) | Read path, buffers/MVCC, indexes, plans và source extraction | Phân biệt đúng/nhanh và tác động của query lên nguồn |
| [06 · Case và reconciliation](../01_Foundation/02_SQL/manual/06_sql_case_and_reconciliation.md) | Items/refunds/payments → line → order → day | Chứng minh grain/totals, biết giới hạn mỗi check |

**Nhánh phân tích.** [07 · Funnel theo thứ tự và cohort D7](../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) → [phân tích cơ cấu và thử nghiệm](../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md).

Đọc kèm [warehouse modeling](../02_Data_Storage/03_Data_Warehouse/manual/01_modeling_for_questions.md). Khi chuyển engine, kiểm lại phép ép kiểu, mức cô lập giao dịch và hành vi của DDL.

Khi ghép nhiều nguồn, xem [ma trận quy trình, bridge và hai trục thời gian](../02_Data_Storage/03_Data_Warehouse/manual/02_shared_dimensions_and_history.md).

Trước modeling, đọc [cleaning/schema evolution case](../04_Data_Processing/00_ELT_Flow/manual/11_cleaning_and_schema_evolution_case.md): input string/date/unit đổi, field/value swap, latest version lỗi và scope bị hold tác động trực tiếp tới số liệu cuối.

Đối chiếu cách đọc [DuckDB và Parquet](../02_Data_Storage/10_DuckDB/manual/README.md) với PostgreSQL khi cần chạy trên laptop.

## 03 · Tổ chức mô hình và kiểm thử với dbt

| Chương | Nội dung | Mốc hiểu |
| --- | --- | --- |
| [01 · Project và model graph](../04_Data_Processing/01_dbt/manual/01_project_and_model_graph.md) | Source YAML/ref → compiled relations, dependencies/selection, adapter/target | `source()` không ingest; `ref()` tạo dependency khác chọn ancestors để build |
| [02 · Materialization, quality, history](../04_Data_Processing/01_dbt/manual/02_materialization_quality_and_history.md) | View/table timeline, incremental lookback/keys/full-group recompute và quality/history | View thấy upstream nào; table apply input nào; incremental không thay capture changes |
| [03 · Jinja, macros và packages](../04_Data_Processing/01_dbt/manual/03_jinja_macros_and_packages.md) | Sinh SQL, tái dùng expression, context và dependencies | Macro tạo SQL khác row-level UDF; đọc được SQL sau compile |
| [04 · Snapshots và testing system](../04_Data_Processing/01_dbt/manual/04_snapshots_and_testing_system.md) | SCD history, data/unit tests, contracts và freshness | Mỗi loại kiểm tra chứng minh gì; snapshot có giới hạn lịch sử nào |
| [05 · Execution, selection và artifacts](../04_Data_Processing/01_dbt/manual/05_execution_selection_and_artifacts.md) | Commands, graph selection, state/artifacts và run evidence | Biết resources nào được chạy, results nào cần giữ và scope nào chưa kiểm tra |
| [06 · Sales ELT case](../04_Data_Processing/01_dbt/manual/06_sales_elt_case.md) | Raw/staging/core/marts, late refunds và serving boundary | Biết model nào phải tính lại và evidence nào cho publish |

Đọc SQL/grain trước. Học macro/Jinja để đọc và tái dùng SQL; custom materialization hoặc package framework phức tạp để khi có requirement. Chọn adapter/runtime tương thích theo deployment.

## 04 · Điều phối và phục hồi với Airflow

| Chương | Nội dung | Mốc hiểu |
| --- | --- | --- |
| [01 · Architecture và task design](../03_Orchestration_And_Deployment/01_Airflow/manual/01_architecture_and_task_design.md) | Components/control plane, task I/O, XCom, Connections | Scheduler không thay loader/compute; payload và metadata đi đường nào |
| [02 · DAG, tasks và dependencies](../03_Orchestration_And_Deployment/01_Airflow/manual/02_dag_tasks_and_dependencies.md) | DagRun/TaskInstance, TaskFlow/operators/sensors, branching/mapping | Định nghĩa workflow khác một lần chạy; dependencies khác payload transport |
| [03 · Scheduling và recovery](../03_Orchestration_And_Deployment/01_Airflow/manual/03_scheduling_and_recovery.md) | Logical/data intervals, readiness, retries, catchup/backfill/concurrency | Run lúc nào khác xử lý dữ liệu kỳ nào; retry không tự làm sink idempotent |
| [04 · Assets và event scheduling](../03_Orchestration_And_Deployment/01_Airflow/manual/04_assets_and_event_scheduling.md) | Asset/event, inlets/outlets, update-driven schedules và readiness | Có update khác đúng batch/partition; chọn boundary phát sự kiện phù hợp |
| [05 · ELT case](../03_Orchestration_And_Deployment/01_Airflow/manual/05_elt_case.md) | Dependencies và failure/recovery/publish cho daily sales | Task fail thì chạy lại gì, consumer còn thấy release nào |

Đọc [Docker](../03_Orchestration_And_Deployment/02_Docker/manual/README.md), [CI/CD](../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md), [Git](../01_Foundation/04_Git/manual/README.md), [runtime](../01_Foundation/05_Linux/manual/README.md) khi tới environment/deployment boundary.

## 05 · Kiểm định, công bố và diễn giải kết quả

[Khảo sát nguồn và kiểm tập khóa](../05_System_Design_And_Ops/01_Data_Quality/manual/01_profiling_and_quality_gates.md) → [đưa truy vấn vào bản phát hành](../03_Orchestration_And_Deployment/03_CI_CD/manual/01_query_to_release.md) → [kiểm nghĩa và quyền](../05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/01_governance_and_metric_changes.md) → [dashboard và hành động](../05_System_Design_And_Ops/04_BI_And_Semantics/manual/01_dashboard_and_decisions.md).

- [System concepts](../05_System_Design_And_Ops/manual/README.md): data/control plane, contracts, state, recovery, security và cost.
- [Flow và các graph phối hợp](../05_System_Design_And_Ops/manual/01_reference_architectures.md): warehouse ELT, lakehouse/events, dbt graph → Airflow workflow → engine execution và evidence.
- [Case architecture](../04_Data_Processing/00_ELT_Flow/manual/08_case_architectures.md): question → grain → stage I/O → trade-offs.
- [Metadata/quality/operations](../04_Data_Processing/00_ELT_Flow/manual/06_metadata_quality_operations.md): owner, lineage, freshness, release và recovery.
- [Ingest → freshness → build → reconcile → publish](../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md): đi qua từng stage bằng case sales/refund, source/ref, materialization, gate và failure/recovery cụ thể.

Đến đây, hãy thử lần theo một bản ghi đến chỉ số cuối. Ở mỗi bước, xác định dữ liệu có thể bị mất hoặc nhân lên ở đâu, bằng chứng nào giúp điều tra và người dùng có thể quyết định gì.

Chốt kiến trúc bằng [ước lượng dung lượng, chi phí, SLO và recovery](../05_System_Design_And_Ops/manual/03_design_review.md). Nếu nguồn chỉ trả trạng thái hiện tại, đọc Kafka rồi xem [CDC từ snapshot tới replay](../04_Data_Processing/03_Kafka/manual/01_cdc_and_replay.md).

## 06 · Advanced với Spark và hệ phân tán

Đọc phần mở đầu [Spark/PySpark](../04_Data_Processing/02_Spark/manual/README.md): Spark là engine, PySpark là Python API, Spark SQL xử lý structured data trong Spark.

| Chương | Nội dung | Mốc hiểu |
| --- | --- | --- |
| [01 · Execution architecture](../04_Data_Processing/02_Spark/manual/01_execution_architecture.md) | Driver/executors, action/job/stage/task và evidence | Phân biệt control/data arrows và nơi làm việc thật |
| [02 · DataFrame/SQL/layout](../04_Data_Processing/02_Spark/manual/02_dataframe_sql_and_layout.md) | Column/UDF, schema, parse, joins, collection, partitions và write | Biết logic chạy ở đâu; tối ưu plan không thay business correctness |
| [03 · Reliability/performance/streaming](../04_Data_Processing/02_Spark/manual/03_reliability_performance_streaming.md) | Retry/commit, scan/shuffle/skew, state/watermark/checkpoint | Có lý do cho từng quyết định scale/state/recovery |
| [04 · Sales case](../04_Data_Processing/02_Spark/manual/04_sales_case_and_design_choices.md) | Cùng metric/grain qua Spark và các tech phối hợp | Engine đổi nhưng định nghĩa và evidence vẫn rõ |

Đọc SQL và flow trước; không cần cài cluster để hiểu architecture. [Kafka](../04_Data_Processing/03_Kafka/manual/README.md) và [Databricks](../04_Data_Processing/04_Databricks/manual/README.md) giải thích broker và platform khi ghép event/lakehouse architecture.

[Khôi phục khi nhiều worker và nhiều nơi ghi](../05_System_Design_And_Ops/manual/05_distributed_recovery.md) nối thứ tự dữ liệu, log, checkpoint và phát hành. Với truy vấn liên nguồn, xem [Trino](../04_Data_Processing/05_Trino/manual/README.md).

## AI/ML cho DE · từ dữ liệu đã kiểm đến quyết định

**Nhánh chuẩn bị AI Thực chiến VinUni** · [Tự kiểm 45 phút](../06_AI_ML_For_DE/vinuni/01_self_assessment.md) → [Lịch ôn 7 ngày hoặc 8 tuần](../06_AI_ML_For_DE/vinuni/README.md) → [Dự báo lô trễ](../06_AI_ML_For_DE/cases/03_pipeline_delay.md) → [Trợ lý ca trực](../06_AI_ML_For_DE/cases/04_incident_assistant.md).

Bắt đầu với [lập trình, toán và xử lý dữ liệu](../06_AI_ML_For_DE/manual/01_programming_math_and_data.md). Có hai đường đọc trong [bản đồ AI/ML](../06_AI_ML_For_DE/README.md).

- **Dự đoán** → [chọn mục tiêu và đo sai số](../06_AI_ML_For_DE/manual/02_ml_and_evaluation.md) → [SQL dựng feature và label đúng thời điểm](../06_AI_ML_For_DE/manual/03_features_labels_and_time.md) → [batch, API và MLOps](../06_AI_ML_For_DE/manual/05_serving_and_mlops.md).
- **Trợ lý dữ liệu** → [deep learning và embedding](../06_AI_ML_For_DE/manual/04_deep_learning_and_embeddings.md) → [RAG có dẫn chứng](../06_AI_ML_For_DE/manual/06_rag_pipeline.md) → [agent và MCP](../06_AI_ML_For_DE/manual/07_agents_and_mcp.md).

Đối chiếu [ví điện tử, khách sạn, bán hàng đa kênh và trợ lý phân tích](../06_AI_ML_For_DE/cases/01_platform_comparison.md). Xem [trợ lý laptop](../06_AI_ML_For_DE/cases/02_laptop_assistant.md) để biết khi nào có thể trả lời một phần và khi nào phải giữ kết quả.

## Nhánh nâng cao theo nhu cầu

| Nhánh | Prerequisites | Thứ tự đọc |
| --- | --- | --- |
| Reverse ETL về CRM | Mart đã duyệt, định danh, quyền và điều kiện hiện tại | [Đồng bộ cờ và kiểm biên nhận](../05_System_Design_And_Ops/manual/01_reference_architectures.md) → [chống tác động trùng](../05_System_Design_And_Ops/manual/05_distributed_recovery.md) |
| Lake tables/catalog | Formats, raw, lakehouse, commit/concurrency | [Iceberg](../02_Data_Storage/05_Iceberg/manual/README.md) → [Lakekeeper](../02_Data_Storage/06_Lakekeeper/manual/README.md), rồi writer/reader Spark/Trino theo case |
| Stream có state | Event key/time, source replay, checkpoint và sink semantics | [Kafka](../04_Data_Processing/03_Kafka/manual/README.md) → [Flink](../04_Data_Processing/06_Flink/manual/README.md) |
| ML feature serving | Canonical models/history, availability time, consumer feature contract | [Feast](../04_Data_Processing/07_Feast/manual/README.md): offline/online và point-in-time retrieval |
| Data quality | Types/keys/grain, coverage và reconciliation | [Great Expectations](../05_System_Design_And_Ops/01_Data_Quality/manual/README.md), đặt cạnh Python/dbt checks theo stage |
| Lineage/catalog | Dataset identity, model graph, runtime IDs/artifacts | [OpenLineage + DataHub](../05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/README.md) |
| Change delivery và operations | Git/runtime, versioned artifacts, run/release evidence | [CI/CD + Jenkins](../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md), [Loki + Grafana](../05_System_Design_And_Ops/03_Observability/manual/README.md) |

Đọc [nhánh, trade-offs và case tích hợp](../05_System_Design_And_Ops/manual/02_extensions_and_learning_order.md) trước khi ghép tools. Publish/serving là trách nhiệm phải hiểu kể cả khi chưa dùng dbt, Airflow hoặc Spark. Không cần hoàn thành mọi nhánh để có pipeline đúng.

## Tra nhanh khái niệm

[Case study LapLapTech](../07_LapLapTech_Pipeline/README.md) đối chiếu mã nguồn ở commit `e6ac781` với [bản ghi ngày 08/12](../05_System_Design_And_Ops/cases/laplaptech_pipeline.md). Khi phân tích project mới, ghi câu hỏi, grain, stage, input/output và quyết định kiến trúc bằng Markdown trong thư mục chủ đề phù hợp.

Nhánh nền tảng phân tích: [BigQuery](../02_Data_Storage/07_BigQuery/manual/README.md), [Redshift](../02_Data_Storage/08_Redshift/manual/README.md), [ClickHouse](../02_Data_Storage/09_ClickHouse/manual/README.md), [Databricks platform flow](../04_Data_Processing/04_Databricks/manual/01_platform_flow_and_publication.md) và [Looker/semantic layer](../05_System_Design_And_Ops/04_BI_And_Semantics/manual/README.md). Chọn theo workload và consumer, không cần học/cài cả stack cùng lúc.

| Muốn hiểu | Đọc ở đâu? |
| --- | --- |
| Ingestion/crawling/clean là stage hay data layer? | [Stage/layer map](../04_Data_Processing/00_ELT_Flow/manual/02_elt_architecture_and_stage_io.md), [crawling case](../01_Foundation/03_API/manual/02_crawling_and_source_collection.md) |
| Spark, PySpark và Trino khác nhau và phối hợp ra sao? | [Spark/PySpark](../04_Data_Processing/02_Spark/manual/README.md), [Trino architecture/case](../04_Data_Processing/05_Trino/manual/README.md) |
| Ingestion khác raw; modeling nhận input gì? | [Raw và stage handoff](../04_Data_Processing/00_ELT_Flow/manual/03_extract_load_raw.md) |
| Clean string/text/date/money, source đổi kiểu hoặc swap cột thì làm gì? | [Clean rules](../04_Data_Processing/00_ELT_Flow/manual/04_clean_standardize.md), [schema evolution case](../04_Data_Processing/00_ELT_Flow/manual/11_cleaning_and_schema_evolution_case.md) |
| API pages, nested JSON, CSV headers, Parquet schema chuyển thành records ra sao? | [API → raw](../01_Foundation/03_API/manual/01_http_to_raw_contract.md), [formats/schema](../02_Data_Storage/01_Data_Formats/manual/01_representation_schema_and_drift.md) |
| Lookback, incremental loading/modeling, dedup, watermark và late data liên hệ thế nào? | [State và late data](../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) |
| Freshness/build/reconcile/publish khác nhau và retry ở đâu? | [Case xuyên stages](../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md) |
| Vì sao JOIN đúng key mà totals vẫn sai? | [SQL · JOIN và cardinality](../01_Foundation/02_SQL/manual/02_joins_for_analysis.md) |
| Xếp hạng, chọn version, so kỳ trước, chạy tổng/moving average | [SQL · Window cho phân tích](../01_Foundation/02_SQL/manual/03_windows_for_analysis.md) |
| Model/source/seed khác macro thế nào? | [dbt · Project graph](../04_Data_Processing/01_dbt/manual/01_project_and_model_graph.md), [macro/Jinja](../04_Data_Processing/01_dbt/manual/03_jinja_macros_and_packages.md) |
| Snapshot khác incremental; test khác contract/freshness? | [dbt · Snapshots và tests](../04_Data_Processing/01_dbt/manual/04_snapshots_and_testing_system.md) |
| DAG/task/operator/sensor khác nhau thế nào? | [Airflow · DAG và tasks](../03_Orchestration_And_Deployment/01_Airflow/manual/02_dag_tasks_and_dependencies.md) |
| Chạy theo asset update có bảo đảm data đủ không? | [Airflow · Assets](../03_Orchestration_And_Deployment/01_Airflow/manual/04_assets_and_event_scheduling.md) |
| Python, SQL expression và UDF chạy ở đâu trong Spark? | [Spark · DataFrame và UDF](../04_Data_Processing/02_Spark/manual/02_dataframe_sql_and_layout.md) |
| Một task xanh nhưng metric sai thì điều tra đâu? | [Ghép graph và evidence](../05_System_Design_And_Ops/manual/01_reference_architectures.md) |
| Data Lake, Data Warehouse và Lakehouse khác nhau ra sao? | [So sánh 3 kiến trúc & Iceberg/Delta/Hudi](../02_Data_Storage/04_Data_Lakehouse/manual/01_warehouse_lake_lakehouse_comparison.md), [Zones & tránh Data Swamp](../02_Data_Storage/02_Data_Lake/manual/01_zones_layout_and_governance.md) |
| Nên chọn Star Schema, Snowflake, Galaxy hay OBT? | [So sánh 5 lược đồ modeling & SQL mẫu](../02_Data_Storage/03_Data_Warehouse/manual/03_star_snowflake_galaxy_and_obt.md) |

[Quay lại thư viện](../README.md) · [Bảng đối chiếu nguồn và nội dung](sources.md)
