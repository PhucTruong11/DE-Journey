# 09 · LapLapTech trong một ca vận hành

**Tình huống minh họa** — 07:15 giờ Việt Nam, Product mở Overview và thấy tỷ lệ so sánh giảm. Có hai việc cần quyết định theo thứ tự. Kỳ báo cáo đã đủ dữ liệu chưa? Nếu đã đủ, tỷ lệ giảm vì thay đổi hành vi hay do cách tính?

Đường đi theo [DAG ở e6ac781](https://github.com/PhucTruong11/laplaptech_pipeline/blob/e6ac781cab0fa3ba0f25ddadbf907a428231f8b3/infra/laplaptech/dags/laplaptech_pipeline.py). Giờ dưới đây là ví dụ và lịch trong mã. Tài liệu không xác nhận scheduler đang bật.

## Lần từ tab Overview về nguồn

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["Overview · chọn ngày và bộ lọc"] --> B["Cache 300 giây hoặc đọc Gold"]
  B --> C["gold_daily_site_kpis · một ngày"]
  C --> D["silver_session_day · một phiên-ngày"]
  D --> E["Silver event · từng ID và tên trang"]
  E --> F["Bronze và Raw event"]
  F --> G["ClickHouse · sự kiện nguồn"]
  C --> H["Đối chiếu bản công bố theo run"]
  H --> I["Kết quả model, test và reconcile"]
```

Đọc theo chiều mũi tên khi điều tra. Pipeline ghi dữ liệu theo chiều ngược lại. Người xem có thể tự kiểm Gold trong phạm vi được cấp. Với dữ liệu bên dưới Gold, dùng báo cáo kiểm tra do pipeline tạo hoặc nhờ người phụ trách tầng đó đối chiếu.

## Trước, trong và sau một lượt chạy

| Bước | Thành phần thực hiện | Dấu hiệu nên lấy | Nếu chưa đạt |
| --- | --- | --- | --- |
| 0. Chốt ngày | Product và người trực | Ngày D theo giờ server nhận ở Việt Nam, bộ lọc, phiên đọc gần nhất | Đừng so phần đầu ngày hiện tại với trọn ngày hôm qua |
| 1. Xếp lịch | Airflow | Run tương ứng lịch 07:00 hoặc 19:00, task chờ và attempt | Kiểm lần chạy trước và tài nguyên được cấp. Không mở thêm writer |
| 2. Ingest | Python, ClickHouse, PostgreSQL | Từng snapshot trong 5 bảng danh mục, ID event mới, trùng và bị loại | Xác minh đến bảng nào đã commit. Event lỗi không hoàn tác snapshot trước đó |
| 3. Freshness | dbt | Tuổi MAX giờ nhận của nguồn event. Xem phạm vi thực được kiểm | Có event mới vẫn cần kiểm khoảng trống giữa ngày và các snapshot riêng |
| 4. Build | Cosmos, dbt-postgres | Release, graph, model và kết quả đúng attempt | Tìm model lỗi đầu tiên. Downstream bị skip chưa chứng minh model đó lỗi logic |
| 5. Tests và collect | Các task trong nhánh Cosmos | Đủ kết quả model/test của cùng lượt, đúng schema ứng viên | Kiểm thiếu artifact hoặc selection trước khi kết luận dữ liệu sai |
| 6. Reconcile và publish | Bước công bố PostgreSQL | 6 Raw, 6 Bronze, 13 Silver, 12 Gold ứng viên. So ID, số sự kiện, phiên và pageview theo ngày, kiểm run có quyền công bố | Chặn ứng viên sai. Nếu mất phản hồi, kiểm biên bản commit trước khi đề xuất retry |
| 7. Đọc lại | Reader và Streamlit | Khoảng ngày, tử số, mẫu số, thời điểm mới nhất và cache | So cùng khoảng trên một lần đọc mới. Refresh chỉ làm mới cách đọc Gold |

Bảng trình bày nhánh Cosmos theo model. DAG cũng có cách nhóm các bước build. Kiểm đúng cách chạy của release trước khi kết luận một task bị thiếu. [Mã đối soát và công bố](https://github.com/PhucTruong11/laplaptech_pipeline/blob/e6ac781cab0fa3ba0f25ddadbf907a428231f8b3/scripts/run_airflow_stage.py) và [luồng đọc 5 tab](../05_System_Architecture/README.md) giải thích hai phía của transaction.

## Chẩn đoán bằng SQL · so hai ngày có quy mô khác nhau

[Model ngày](https://github.com/PhucTruong11/laplaptech_pipeline/blob/e6ac781cab0fa3ba0f25ddadbf907a428231f8b3/dbt/models/gold/gold_daily_site_kpis.sql) giữ cả tử lẫn mẫu. Ví dụ tự chứa sau dùng dữ liệu dựng riêng và chạy được trên DuckDB. Đối chiếu cùng các trường ở `public_gold.gold_daily_site_kpis` khi có báo cáo phù hợp.

```sql
WITH daily(event_date, sessions_with_detail_view, detail_and_comparison) AS (
  VALUES (DATE '2026-05-20', 10, 8),
         (DATE '2026-05-21', 90, 18),
         (DATE '2026-05-22', 0, 0)
)
SELECT SUM(detail_and_comparison) AS both_pages,
       SUM(sessions_with_detail_view) AS details,
       ROUND(100.0 * SUM(detail_and_comparison)
             / NULLIF(SUM(sessions_with_detail_view), 0), 2) AS period_pct,
       ROUND(AVG(100.0 * detail_and_comparison
             / NULLIF(sessions_with_detail_view, 0)), 2) AS mean_daily_pct
FROM daily
```

**Kết quả** — 26/100 = 26% trên toàn kỳ, trong khi trung bình hai ngày có mẫu là 50%. Ngày 22 có hàng với mẫu 0. Nếu xóa cả hàng đó, hai tỷ lệ vẫn giữ nguyên nhưng độ phủ ngày đã thay đổi. Trước khi dùng kết quả, đối chiếu lịch ngày dự kiến với báo cáo nguồn để phân biệt ngày không có hoạt động và ngày mất dữ liệu.

## Ba sự cố có cùng màn hình

### A. Gold đã đúng nhưng Overview vẫn cũ

Giả sử cache được tạo 07:11:00 và phiên mới commit 07:12:00. Lúc 07:15 bản cache mới 240 giây, vẫn trong thời hạn 300 giây. Mở lần đọc mới cùng bộ lọc, so ngày và tổng sau khi tải lại. Nếu khớp, xử lý thông tin hiển thị độ mới. Không cần nạp lại nguồn. Một truy vấn bắt đầu trước commit cũng có thể tiếp tục thấy phiên cũ trong snapshot của nó.

### B. Raw đủ ID nhưng KPI chưa nhận event bổ sung

Giả sử MAX Silver là 10:30, lookback 2 giờ và event được bổ sung mang giờ nhận 08:15. [Cửa sổ Silver bắt đầu 08:30](../06_Ingestion_And_Modeling/README.md). Thu bằng chứng theo ID từ báo cáo kiểm, kiểm điều kiện loại event và múi giờ. Xác định phiên-ngày bị ảnh hưởng. Nếu event đã thay ngày hoặc ID phiên, phải kiểm cả nhóm cũ và mới. Phương án phục hồi cần dựng lại các quan hệ liên quan, đối soát rồi mới cho đọc.

### C. Tất cả tầng khớp nhưng Product hỏi “đã bấm nút sau khi xem?”

Tỷ lệ trên đo cùng có hai kiểu trang. Để trả lời câu hỏi về thứ tự, cần [kiểm chuỗi sự kiện](../03_Grain_And_Metrics/README.md). Để gán cho nút, cần định danh thao tác và lượt hiển thị. Ghi nhận thiếu bằng chứng nghiệp vụ, tránh ghi lỗi ingestion hoặc tự thay định nghĩa KPI cũ.

## Bàn giao kết quả

> Ví dụ sau khi đối chiếu. Khoảng 20–22/05 có 100 phiên-ngày xem chi tiết, 26 phiên-ngày có thêm trang so sánh. Phép đo chưa xác định thứ tự. Ngày 22 có mẫu số 0, đang chờ xác nhận độ phủ. Tạm hoãn kết luận về nút cho tới khi xác nhận ngày 22 và tracking.

[Kiểm định và phục hồi](../07_Quality_And_Recovery/README.md) · [Airflow và dbt](../../03_Orchestration_And_Deployment/01_Airflow/manual/06_airflow_dbt_release.md) · [Cùng bài toán ở Stock](../../08_Stock_Prediction/09_Operations/README.md) · [Mục lục](../README.md)
