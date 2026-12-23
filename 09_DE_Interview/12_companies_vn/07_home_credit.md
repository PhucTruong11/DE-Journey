# Home Credit Vietnam · tín dụng tiêu dùng, dữ liệu đúng thời điểm và chuyển kho

Dựa trên các tin tuyển dụng và giới thiệu công nghệ công khai của [Home Credit Vietnam](https://www.homecredit.vn/), vai trò Data Engineer tập trung vào **Python, SQL, PySpark/Databricks, Apache Airflow, dbt**, hiện đại hóa kho dữ liệu cũ sang kiến trúc Lakehouse và cung cấp dữ liệu tin cậy cho phân tích rủi ro tín dụng lẫn mô hình ML.

**Đề mô phỏng (Nhóm B/D · tài chính tiêu dùng đa quốc gia tại VN).** Hệ thống xử lý hồ sơ vay, lịch sử trả nợ và dữ liệu đối chiếu tín dụng. Mọi số liệu, bảng và yêu cầu đều là giả định tự luyện; một số câu có gợi ý trả lời song ngữ.

## Q121 · Cơ bản

**Vì sao bảng trạng thái "khách hàng hiện tại" không dùng được để huấn luyện mô hình dự đoán vỡ nợ trên hồ sơ 6 tháng trước?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Vì bảng hiện tại chứa thông tin xảy ra **sau** ngày xét duyệt (như số ngày trễ hạn phát sinh sau khi đã giải ngân). Đưa nó vào tập train gây **rò rỉ dữ liệu tương lai (data leakage)**: mô hình đạt điểm rất cao khi kiểm thử offline nhưng sập khi chấm hồ sơ mới thật.

<details>
<summary>Hỏi tiếp — Cần lưu thêm mốc thời gian nào để tái tạo đúng trạng thái cũ?</summary>

Cần tách `effective_time` (khi sự kiện nghiệp vụ có hiệu lực) và `recorded_time` (khi hệ thống thực sự nhận được bản ghi đó), để chỉ chọn thông tin *đã biết* tại đúng thời điểm chấm điểm.

</details>

</details>

## Q122 · Cơ bản

**How do you explain the difference between a failed Airflow task and a silent data quality failure in a credit pipeline?**

<details>
<summary>Đối chiếu câu trả lời</summary>

A failed task stops execution and triggers alerts immediately (e.g., timeout, bad SQL syntax). A silent quality failure exits green (`exit 0`) while shipping wrong data—such as missing a source partition, duplicated loan IDs, or NULL credit scores mapped to `0`. Silent failures require explicit reconciliation and contract checks before publishing.

<details>
<summary>Hỏi tiếp — What should happen to downstream risk dashboards when a quality check fails?</summary>

Hold the release pointer on the last verified snapshot, publish an explicit stale-data notice with scope and `as_of`, and quarantine the bad batch so credit teams do not approve or reject loans on corrupted metrics.

</details>

</details>

## Q123 · Ứng dụng · SQL

**Viết SQL lấy đúng `pit_overdue_days` (số ngày quá hạn đã được hệ thống ghi nhận gần nhất tính tới `app_day`) cho từng hồ sơ vay. Tuyệt đối không dùng snapshot có `recorded_day > app_day`.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đầu ra mong đợi trên DuckDB: `A1 → 0`, `A2 → NULL`, `A3 → 15`.

```sql
WITH applications(app_id, cust_id, app_day) AS (
  VALUES ('A1', 'C1', 10), ('A2', 'C2', 10), ('A3', 'C1', 20)
),
bureau_snapshots(cust_id, recorded_day, overdue_days) AS (
  VALUES ('C1', 5, 0), ('C1', 12, 30), ('C1', 18, 15), ('C2', 11, 5)
)
SELECT a.app_id, a.cust_id, b.overdue_days AS pit_overdue_days
FROM applications a
LEFT JOIN bureau_snapshots b
  ON a.cust_id = b.cust_id AND b.recorded_day <= a.app_day
QUALIFY ROW_NUMBER() OVER (
  PARTITION BY a.app_id ORDER BY b.recorded_day DESC NULLS LAST
) = 1
ORDER BY a.app_id;
```

<details>
<summary>Hỏi tiếp — Có nên thay `NULL` ở `A2` thành `0` ngay trong bước feature engineering?</summary>

Không tự ý. `NULL` nghĩa là *chưa có lịch sử được biết tại ngày 10*, khác hẳn `0` (*có hồ sơ và đúng hạn*). Cần giữ cờ riêng `has_bureau_history` hoặc xử lý theo chính sách đã duyệt với Risk/ML.

</details>

</details>

## Q124 · Ứng dụng

**Khi chuyển bảng lịch sử trả góp từ kho dữ liệu cũ sang Databricks Delta Lake, làm sao chạy song song an toàn mà không làm gián đoạn đội Risk?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Chạy **shadow run** song song với cùng input snapshot và cutoff. Đối chiếu theo từng khóa hợp đồng (`loan_id × installment_no`), tổng gốc/lãi/phạt, phân bố NULL và quyền truy cập theo từng bảng trước khi chuyển từng nhóm consumer theo đợt.

<details>
<summary>Hỏi tiếp — Giữ kế hoạch rollback trong bao lâu?</summary>

Ít nhất qua một chu kỳ khóa sổ/báo cáo trọng yếu (ví dụ cuối tháng), kèm tiêu chí cắt chuyển rõ ràng và bản sao đầu vào để có thể quay lại mà không mất thay đổi mới.

</details>

</details>

## Q125 · Ứng dụng

**Một job PySpark trên Databricks chạy 40 phút thì chậm dần ở stage cuối rồi báo Executor OOM. Bạn khoanh vùng thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Mở Spark UI kiểm tra: (1) một vài task đọc gấp 20–100 lần byte so với trung vị (data skew ở `JOIN`/`GROUP BY` trên khóa `NULL` hoặc đối tác lớn), (2) shuffle spill ra disk, (3) số lượng partition quá ít sau thao tác `repartition`/`coalesce`. Ưu tiên lọc sớm, tách khóa NULL/hot key hoặc bật AQE trước khi vội tăng kích thước cluster.

<details>
<summary>Hỏi tiếp — Khi nào không nên bật `broadcast` cho bảng dimension?</summary>

Khi bảng dimension sau filter vẫn đủ lớn để làm tràn RAM Driver/Executor hoặc gây timeout broadcast; kiểm dung lượng thực tế trong bộ nhớ chứ không chỉ nhìn kích thước file Parquet nén trên đĩa.

</details>

</details>

## Q126 · Chuyên sâu

**Khách hàng gửi yêu cầu xóa/ẩn danh thông tin cá nhân (CCCD, SĐT) nhưng đội kiểm toán tài chính vẫn yêu cầu giữ lịch sử giao dịch 5 năm. Thiết kế Lakehouse thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Tách **PII vault** (bảng danh tính được mã hóa và kiểm quyền chặt) khỏi bảng sự kiện tài chính dùng `surrogate/tokenized_customer_id`. Khi có yêu cầu xóa, xử lý ở lớp PII (hoặc crypto-shredding xóa khóa mã hóa của cá nhân đó nếu phù hợp quy định) trong khi số tiền và khóa ẩn danh phục vụ đối soát kế toán vẫn nguyên vẹn.

<details>
<summary>Hỏi tiếp — Time travel trên Delta Lake/Iceberg ảnh hưởng gì tới yêu cầu xóa PII?</summary>

Các snapshot cũ vẫn giữ dữ liệu trước khi `DELETE` cho đến khi hết hạn `VACUUM`/expire snapshot. Phải đặt quy định retention/vacuum khớp cam kết pháp lý và kiểm cả bản export phụ/cache/log.

</details>

</details>

## Q127 · Chuyên sâu

**Airflow DAG tính điểm rủi ro bị miss SLA 15 phút vì job backfill lịch sử dùng chung cluster Databricks. Bạn thiết kế cô lập tài nguyên thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Tách compute pool/job cluster (hoặc Airflow pool + queue ưu tiên) giữa **SLA-critical production** và **backfill/ad-hoc**. Giới hạn số task backfill đồng thời, chia backfill theo partition nhỏ có thể tạm dừng/chạy tiếp và đặt cảnh báo sớm từ bước source readiness.

<details>
<summary>Hỏi tiếp — Nếu nguồn trả chậm khiến phải trễ thật, gửi gì cho Risk?</summary>

Báo rõ phạm vi hợp đồng chưa đủ, độ trễ dự kiến, phiên dữ liệu đã kiểm gần nhất đang dùng tạm và thời điểm cập nhật tiếp theo — không để team tự suy đoán.

</details>

</details>

## Q128 · Chuyên sâu

**Đội ML muốn đưa hàng chục cột hành vi thanh toán mới vào feature store mỗi ngày. Làm sao chứng minh dữ liệu đó vừa đúng nghĩa, vừa ổn định trước khi lên production?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Gắn mỗi feature với **feature contract**: grain, định nghĩa SQL versioned (dbt/Spark), cửa sổ quan sát, `recorded_at`, owner và kiểm tra lệch phân bố (drift/missing rate) theo cohort. Chạy backfill point-in-time đối chiếu với sample tính tay độc lập trước khi cấp cho mô hình chấm điểm thật.

<details>
<summary>Hỏi tiếp — Feature `avg_days_late_30d` đột ngột nhảy từ 2 lên 15 chỉ trong 1 ngày?</summary>

Không vội kết luận khách xấu đi; kiểm upstream schema/đơn vị (phút vs ngày vs giờ), thay đổi tỷ lệ NULL và lỗi `JOIN` trước, rồi mới tách theo kênh/sản phẩm để điều tra biến động thật.

</details>

</details>

## Tự đánh giá

Trọng tâm tài chính tiêu dùng là **tính đúng tại thời điểm biết (`point-in-time`), tách PII khỏi lịch sử tài chính và vận hành Spark/Airflow ổn định dưới SLA**. Ôn [feature/label đúng thời điểm](../../06_AI_ML_For_DE/manual/03_features_labels_and_time.md) và [Spark](../../04_Data_Processing/02_Spark/manual/README.md).

[Mục lục theo công ty](README.md) · [Bản đồ 4 nhóm công ty VN](../13_company_tiers_and_round_playbook.md)
