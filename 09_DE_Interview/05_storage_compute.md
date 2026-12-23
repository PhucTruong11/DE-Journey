# 05 · Warehouse, lakehouse và Spark

Luôn chốt kích thước dữ liệu, kiểu truy vấn, số reader và writer, thời gian phải trả kết quả và năng lực vận hành trước khi chọn engine.

## Q33 · Cơ bản

**Parquet, Iceberg và catalog giải quyết ba việc gì?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Parquet tổ chức dữ liệu trong file theo cột. Iceberg mô tả bảng và snapshot tham chiếu tới tập file. Catalog như Lakekeeper cho engine tra bảng và phối hợp commit metadata.

<details>
<summary>Hỏi tiếp — Đọc một thư mục bằng glob có tương đương đọc bảng Iceberg?</summary>

Có thể đọc cả file cũ hoặc file chưa commit và bỏ qua delete file. Phải đọc qua metadata của snapshot đúng phiên.

</details>

</details>

## Q34 · Cơ bản

**Spark, PySpark, Trino và Databricks nằm ở đâu trong kiến trúc?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

PySpark là giao diện Python cho Spark. Spark thực hiện tính toán phân tán. Trino phân phối truy vấn SQL qua connector. Databricks là nền tảng quản lý nhiều thành phần dữ liệu và compute.

<details>
<summary>Hỏi tiếp — Truy vấn một file nhỏ nên dùng gì?</summary>

Dùng DuckDB hoặc engine đã sẵn có làm mốc. Đo thời gian khởi động và số người dùng trước khi chọn cụm phân tán.

</details>

</details>

## Q35 · Ứng dụng

**Vì sao lọc một ngày trên lake vẫn đọc quá nhiều?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Kiểm biểu thức lọc trên cột partition, khả năng đẩy điều kiện xuống connector, thống kê file, số file nhỏ và cột chọn. Xem số byte đọc thực tế, không chỉ thời gian cuối.

<details>
<summary>Hỏi tiếp — Thêm partition theo user_id có tốt không?</summary>

Nếu rất nhiều ID, dễ sinh thư mục và file nhỏ. Thử phân vùng theo thời gian và sắp xếp hoặc bucket theo nhu cầu truy vấn, đo số file được bỏ qua.

</details>

</details>

## Q36 · Ứng dụng

[C3 · Bảo vệ phương án xử lý lệch khóa](20_decision_cases.md#c3--spark-chậm-tăng-máy-liệu-có-kịp) khi không thể tăng RAM.

**Stage Spark có 199 task 5 giây, một task 3 phút. Xử lý thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

So shuffle read, spill, GC, số dòng và executor của task chậm. Kiểm tần suất khóa và NULL. Nếu lệch khóa, cân nhắc gộp sớm, tách nhóm nóng hoặc AQE theo plan thực tế.

<details>
<summary>Hỏi tiếp — Chia khóa nóng thành 10 phần có luôn đúng?</summary>

Chỉ khi có cách ghép lại đúng. Với AVG cần sum và count. Với distinct phải xét phần giao. Với JOIN cần phân bổ phía còn lại tương thích để không mất hoặc nhân dòng.

</details>

</details>

## Q37 · Ứng dụng

**Broadcast JOIN nhanh hơn shuffle trong trường hợp nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Khi một phía sau lọc đủ nhỏ cho bộ nhớ worker và chi phí sao chép thấp hơn phân phối hai bên. Kiểm kích thước trong bộ nhớ sau giải mã và các join đồng thời.

<details>
<summary>Hỏi tiếp — Nếu dimension có hai dòng cho cùng khóa?</summary>

Broadcast chỉ đổi cách chuyển dữ liệu. Chốt phiên bản có hiệu lực, kiểm tính duy nhất và số dòng output trước khi tối ưu.

</details>

</details>

## Q38 · Chuyên sâu

**BigQuery, Redshift và ClickHouse đều chạy SQL. Bạn so chúng bằng workload nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Chọn truy vấn đại diện gồm quét theo ngày, JOIN lớn, dashboard đồng thời và correction cũ. BigQuery đo byte quét, slot và partition pruning. Redshift xem phân phối, data movement và hàng đợi. ClickHouse xem sort key, số phần dữ liệu đọc và merge nền.

<details>
<summary>Hỏi tiếp — Làm sao tránh benchmark thiên lệch?</summary>

Dùng cùng dữ liệu và yêu cầu đúng số, tách cache nóng và lạnh, lặp nhiều lần, so p95, chi phí đọc ghi và độ trễ sau correction. Kiểm kết quả trước khi so tốc độ.

</details>

</details>

## Q39 · Chuyên sâu

**ClickHouse ReplacingMergeTree vừa nhận bản sửa nhưng truy vấn thấy cả hai bản. Có lỗi không?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Quá trình loại bản trùng trong merge nền có thể chưa diễn ra. Xác minh ORDER BY dùng đúng khóa thay thế, cột version và cách truy vấn lấy bản hiện hành. Đánh giá FINAL trên phạm vi đại diện.

<details>
<summary>Hỏi tiếp — Vì sao đưa updated_at vào khóa sắp xếp có thể phá logic?</summary>

Nếu mỗi phiên có timestamp khác, tuple ORDER BY khác nên các phiên không cùng khóa để thay. Tách khóa thực thể khỏi phiên bản.

</details>

</details>

## Q40 · Chuyên sâu

**Hai writer sửa cùng một partition Iceberg. Một writer timeout sau commit. Bạn làm gì?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Kiểm lịch sử snapshot, mã lô và file liên quan. Xác định commit đã công bố hay chưa. Nếu xung đột, đọc trạng thái mới và đánh giá lại tập khóa trước khi thử tiếp. Không ghi lại mù quáng.

<details>
<summary>Hỏi tiếp — Một snapshot thành công có bảo đảm hai bảng giá và phí cùng phiên không?</summary>

Chưa đủ. Cần bản kê ghép snapshot của cả hai bảng, đối soát xong mới cho consumer đọc và bảo vệ thời hạn giữ snapshot.

</details>

</details>

## Tự đánh giá

Tự chấm bằng cách vẽ đường đọc file và đường commit metadata riêng. Đọc [Spark tuning](https://spark.apache.org/docs/latest/sql-performance-tuning.html), [Iceberg reliability](https://iceberg.apache.org/docs/latest/reliability/), [BigQuery](https://docs.cloud.google.com/bigquery/docs/best-practices-performance-compute), [Redshift](https://docs.aws.amazon.com/redshift/latest/dg/c_best-practices-best-dist-key.html) và [ReplacingMergeTree](https://clickhouse.com/docs/engines/table-engines/mergetree-family/replacingmergetree).

[Mục lục](README.md) · [Tiếp theo · Kafka, Flink và CDC](06_streaming.md)
