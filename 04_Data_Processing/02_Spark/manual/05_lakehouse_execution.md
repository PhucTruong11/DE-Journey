# PySpark → Iceberg → Trino · theo dấu một lần sửa nến

**Tình huống giả định.** Kho nến ban đầu có một writer local. Khi nhiều nhóm cần backfill và đọc cùng lúc, một nhóm đề nghị dùng Spark để ghi và Trino để phục vụ SQL. Trước khi thử, chốt một tiêu chí đơn giản. Một nến được sửa phải xuất hiện đúng một lần trên cả hai engine ở cùng một phiên bảng.

[Stock_Prediction hiện dùng Parquet, DuckDB và dbt](../../../08_Stock_Prediction/05_System_Architecture/README.md). Các thành phần dưới đây minh họa phương án mở rộng, chưa phải hạ tầng của dự án.

## 1. Tách luồng metadata khỏi luồng dữ liệu

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
sequenceDiagram
  participant D as Spark driver
  participant C as Lakekeeper
  participant W as Spark executors
  participant S as Object storage
  participant T as Trino
  D->>C: Tải bảng và metadata hiện hành
  C-->>D: Tham chiếu bảng ở S40
  D->>W: Chia công việc đọc và biến đổi
  W->>S: Đọc file liên quan và ghi file mới
  W-->>D: Thông tin file đã tạo
  D->>S: Chuẩn bị metadata snapshot mới
  D->>C: Yêu cầu commit với điều kiện trên phiên gốc
  alt Được chấp nhận
    C-->>D: Bảng tiến tới S41
    T->>C: Tra bảng và phiên cần đọc
    T->>S: Đọc metadata và file của S41
  else Xung đột
    C-->>D: Cần tải lại trạng thái
    D->>D: Kiểm tra phạm vi xung đột trước khi thử lại
  end
```

S40 và S41 là tên minh họa. Sơ đồ rút gọn giao thức ở mức trách nhiệm. Tùy cấu hình, thao tác ghi file metadata cuối có thể do dịch vụ catalog thực hiện. [Lakekeeper](https://docs.lakekeeper.io/) cung cấp Iceberg REST Catalog. [Trino Iceberg connector](https://trino.io/docs/current/connector/iceberg.html) cần truy cập được catalog và nơi chứa dữ liệu. Quyền tra tên bảng và quyền đọc file cần kiểm riêng.

| Thành phần | Đầu vào và việc thực hiện | Bằng chứng nên giữ |
| --- | --- | --- |
| PySpark | Người viết mô tả filter, JOIN, window và output. Driver lập kế hoạch, executors thực hiện các task | Physical plan, stage ID, số dòng và byte đọc |
| Object storage | Lưu file dữ liệu và metadata. Một file mới có thể tồn tại trước commit | Đường dẫn, kích thước, định danh lô |
| Iceberg | Snapshot mô tả trạng thái bảng. Manifest giúp xác định file thuộc phiên nào | ID snapshot, cha, loại thao tác, file thêm và loại |
| Lakekeeper | Giải tên namespace, bảng, kiểm quyền và điều kiện commit | Catalog, warehouse, định danh bảng, kết quả commit |
| Trino | Coordinator lập kế hoạch, worker đọc dữ liệu theo connector | ID truy vấn, snapshot được đối chiếu, số split và byte thực đọc |

## 2. Chọn đúng bản ghi trước khi phân tán

Bảng đích có khóa `symbol, venue, interval, bar_ts`. Dữ liệu đến có ba phiên bản của cùng một nến.

| Giá đóng minh họa | Receipt UTC | Cách xử lý |
| ---: | --- | --- |
| 100 | 11:05 | Phiên đã lưu |
| 101 | 12:00 | Bản sửa đủ điều kiện nếu không có xung đột |
| 99 | 10:59 | Bản đến qua replay muộn, thời điểm nhận gốc vẫn cũ |

Nếu thêm bản 102 cùng receipt 12:00, dừng khóa đó để xác minh. Sắp xếp tùy tiện bằng tên file sẽ làm mất dấu xung đột. Sau khi khử trùng, so tiếp với bản đích. Chỉ chọn bản đến mới hơn. [Hợp đồng receipt ở dự án local](../../../08_Stock_Prediction/06_Ingestion_And_Modeling/README.md) vẫn hữu ích khi chuyển engine.

**Đọc physical plan theo thứ tự xử lý.**

1. **Scan** — chiếu các cột cần dùng và lọc khoảng ngày. Xem số file thực đọc. Nếu chỉ lọc ngày hiện tại trong khi sửa nến hôm trước, pipeline có thể rất nhanh nhưng sai.
2. **Exchange** — phân phối lại theo khóa của phép JOIN hoặc window. Một mã có lưu lượng lớn có thể làm một task xử lý hầu hết dữ liệu. Xem kích thước shuffle và chênh lệch thời gian task.
3. **Join** — nếu dimension nhỏ sau khi lọc hiệu lực, cân nhắc broadcast sau khi đo bộ nhớ. Hai dòng mapping cùng hiệu lực vẫn nhân nến cho dù JOIN chạy nhanh.
4. **Write** — nhóm theo phân vùng lưu trữ. Số partition của Spark trong lúc tính và partition spec của bảng có vai trò riêng. Đo kích thước file thực tạo sau ghi.

[Spark SQL Performance Tuning](https://spark.apache.org/docs/latest/sql-performance-tuning.html) mô tả thống kê, chiến lược JOIN và Adaptive Query Execution. Ví dụ 199 task mất 6 giây, 1 task mất 160 giây. Kiểm kích thước partition của task chậm, spill và dữ liệu lệch trước khi tăng số worker. Nếu mọi task đều chờ mở file nhỏ, giải pháp có thể nằm ở bố trí file.

## 3. Một commit thành công được kiểm như thế nào?

| Điểm dừng | Reader có thể thấy gì? | Quyết định vận hành |
| --- | --- | --- |
| Executor ghi xong nhưng chưa commit | Phiên cũ, file mới có thể tồn tại | Đọc metadata bảng. Không lấy danh sách file trong thư mục làm danh sách đã công bố |
| Client timeout sau yêu cầu commit | Chưa biết giao dịch có được chấp nhận | Tra lịch sử snapshot và dấu vết lô trước khi gửi lại |
| Hai writer cùng sửa một khóa | Tùy kiểu thao tác và mức cô lập, có thể xung đột hoặc ghi dữ liệu sai nghiệp vụ | Đọc lại phiên mới, đối chiếu khóa và receipt, tính lại vùng ảnh hưởng. Không giả định Iceberg tự thực thi unique key |
| Spark thấy 101, Trino thấy 100 | Query cũ có thể đang đọc S40 hoặc trỏ tới catalog khác | So định danh bảng, ID snapshot, thời điểm truy vấn, quyền và cache. Đọc lại cùng phiên bằng truy vấn mới |
| Bảng giá mới, bảng phí cũ | Hai bảng có lịch sử commit riêng | Dùng bản kê phát hành ghép các snapshot đã kiểm với nhau nếu báo cáo cần đồng nhất |

**Kỳ vọng sau sửa một khóa** — không tăng tổng số dòng, không đổi số khóa, chỉ giá của khóa được duyệt và metadata liên quan thay đổi. Nếu sửa close ngày D, kiểm lại lợi suất ngày D và D+1. Xác minh replay cùng receipt giữ nguyên kết quả nghiệp vụ. Snapshot ID có thể đổi do bảo trì dù số liệu không đổi.

## 4. Bảo trì là một phần của chi phí

Giả sử có 24 file mỗi giờ cho một ngày, tổng 576 file. Mỗi file 2 MiB, tổng khoảng 1.152 MiB. Ở mục tiêu minh họa 128 MiB mỗi file, khối lượng tương đương 9 file nếu có thể gộp chung. Không thể kết luận sẽ ra đúng 9 khi còn ranh giới partition, phân bố lệch và nén.

- **Compaction** viết lại file nhỏ. Kiểm tổng từng ngày và tập khóa trước/sau, đo số file mở và độ trễ đọc.
- **Expire snapshots** thu hẹp lịch sử có thể truy vấn. Kiểm thời hạn rollback, nhánh tham chiếu và reader còn dùng snapshot nào.
- **Orphan files** chỉ xem xét sau khi loại trừ file của writer đang chạy và commit chưa rõ kết quả. Quét trước, rà danh sách với thời gian ghi dài nhất rồi mới duyệt dọn. [Hướng dẫn bảo trì Iceberg](https://iceberg.apache.org/docs/latest/maintenance/) giải thích ba thao tác riêng này.

## 5. Nếu chọn nền tảng khác

[Databricks](../../04_Databricks/manual/01_platform_flow_and_publication.md) là một lựa chọn để quản lý compute, job và dữ liệu. [Medallion](https://docs.databricks.com/aws/en/lakehouse/medallion) mô tả các tầng chất lượng. Khi đổi nền tảng, đối chiếu vai trò ở từng tầng trước khi đối chiếu tên Bronze hoặc Silver. Với [BigQuery](../../../02_Data_Storage/07_BigQuery/manual/README.md) hoặc [Redshift](../../../02_Data_Storage/08_Redshift/manual/README.md), thử cùng phép sửa muộn và tải đọc BI trên bảng native. Đo dữ liệu quét, tài nguyên tính, chi phí vận hành catalog và thời gian phục hồi. Trường hợp một người đọc local nên giữ DuckDB làm mốc so sánh.

[Spark](README.md) · [Iceberg](../../../02_Data_Storage/05_Iceberg/manual/README.md) · [Trino](../../05_Trino/manual/README.md) · [Bản đồ các bước](../../00_ELT_Flow/manual/12_stack_handoffs.md)
