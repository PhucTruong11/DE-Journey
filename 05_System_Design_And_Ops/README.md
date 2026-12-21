# Thiết kế và vận hành hệ thống dữ liệu

**Vận hành** · [Từ cảnh báo đến khôi phục](03_Observability/manual/01_pipeline_operations.md) · [Ca trực LapLapTech](../07_LapLapTech_Pipeline/09_Operations/README.md) · [Ca trực Stock_Prediction](../08_Stock_Prediction/09_Operations/README.md)

Một pipeline phục vụ được người dùng khi kết quả đúng phạm vi, đúng thời điểm và có thể giải thích hoặc phục hồi. Đọc lần lượt ba phần dưới đây khi thiết kế mới. Khi có sự cố, tra [công nghệ theo triệu chứng](manual/04_stack_decisions.md).

**Nếu đang chọn stack cho dự án mới**, bắt đầu từ [nghiên cứu domain](../00_Business_And_Insight/manual/05_domain_discovery.md) → [lọc phương án và tính chi phí](manual/06_selecting_a_stack.md) → [so sánh bốn phương án cho dữ liệu laptop](cases/stack_tradeoffs.md) → [xác định khi nào cần streaming](cases/dispatch_and_reporting.md).

## 1. Đặt ranh giới kiến trúc

| Câu hỏi thiết kế | Tài liệu |
| --- | --- |
| Dữ liệu lưu ở đâu, ai điều phối, ai chịu trách nhiệm? | [Data plane, control plane và metadata](manual/README.md) |
| Batch ELT, event và lakehouse phối hợp thế nào? | [Các sơ đồ tham chiếu](manual/01_reference_architectures.md) |
| Khi nào cần thêm engine, catalog hoặc feature store? | [Chọn nhánh theo yêu cầu](manual/02_extensions_and_learning_order.md) |
| Tải đỉnh, chi phí và thời gian khôi phục là bao nhiêu? | [Ước tính và chọn SLO](manual/03_design_review.md) |
| Khi nào xử lý hết dữ liệu tồn và làm sao chuyển kho an toàn? | [Tính tải, diễn tập phục hồi và đổi kho](manual/07_capacity_recovery_and_migration.md) |
| Làm sao ngăn worker cũ ghi đè bản mới? | [Phục hồi phân tán và quyền công bố](manual/05_distributed_recovery.md) |

## 2. Theo dõi từ nguồn đến người dùng

| Trách nhiệm | Cơ chế | Ví dụ có quyết định cụ thể |
| --- | --- | --- |
| Chất lượng | [Python, dbt và Great Expectations](01_Data_Quality/manual/README.md) | [Đủ tổng tiền, thiếu mã đơn](01_Data_Quality/manual/01_profiling_and_quality_gates.md) |
| Truy vết và quản trị | [OpenLineage và DataHub](02_Lineage_And_Catalog/manual/README.md) | [Đổi định nghĩa và kiểm quyền](02_Lineage_And_Catalog/manual/01_governance_and_metric_changes.md) |
| Quan sát | [Loki, Grafana, log và chỉ số](03_Observability/manual/README.md) | [Truy từ bản đang phục vụ về lô nguồn](../04_Data_Processing/00_ELT_Flow/manual/06_metadata_quality_operations.md) |
| Phát hành | [CI/CD, Jenkins và GitHub Actions](../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md) | [Đưa SQL thành chỉ số được quản lý](../03_Orchestration_And_Deployment/03_CI_CD/manual/01_query_to_release.md) |
| BI | [Looker, ngữ nghĩa và cache](04_BI_And_Semantics/manual/README.md) | [Trình bày kết quả cho Product](04_BI_And_Semantics/manual/01_dashboard_and_decisions.md) |

## 3. Tách bằng chứng dự án khỏi phương án thiết kế

[Case study LapLapTech](../07_LapLapTech_Pipeline/README.md) phân tích từ domain đến công bố Gold và thời điểm cần đổi stack theo mã nguồn ở commit `e6ac781`.

[Case study Stock_Prediction](../08_Stock_Prediction/README.md) theo dữ liệu Crypto & DeFi từ API tới Silver ở commit `b23dc73`. [So sánh hai dự án](cases/laplaptech_vs_stock_prediction.md) giải thích vì sao cùng một yêu cầu nạp bù và cùng công cụ dbt lại có cách xử lý khác nhau.

[Kiến trúc LapLapTech đã lưu](cases/laplaptech_pipeline.md) ghi nhận mô hình tại thời điểm lưu. [Luồng xem và so sánh laptop](cases/product_funnel.md) dùng sự kiện giả lập để đánh giá một phương án phân tích. [Trợ lý phân tích laptop](../06_AI_ML_For_DE/cases/02_laptop_assistant.md) mở rộng cùng bộ sự kiện để phân biệt kết quả SQL, dự đoán và tác động của can thiệp. Các tài liệu này không mô tả trạng thái chạy hiện tại.

[Quay lại lộ trình DE](../DE_Hub/README.md) · [Câu hỏi và KPI kinh doanh](../00_Business_And_Insight/README.md).
