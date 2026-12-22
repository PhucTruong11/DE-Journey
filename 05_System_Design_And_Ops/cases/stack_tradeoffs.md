# Chọn stack qua bốn tình huống · từ laptop đến nhiều nhóm dùng chung dữ liệu

Giữ cùng câu hỏi “bao nhiêu phiên có so sánh sau khi xem laptop?” để thấy lúc nào lựa chọn thay đổi. [SQL đối chứng](../../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) có 11 sự kiện duy nhất, 5 phiên có xem, 4 chạm cả hai và 2 đúng thứ tự. Mọi phương án dưới đây phải trả **2/5**, kể cả khi giao lại một sự kiện. Các con số về tải, giá và kết quả thử dưới đây đều là giả định, chưa đo trên máy hay dự án thật.

| Bối cảnh | Lựa chọn khởi đầu | Yêu cầu khiến lựa chọn đổi |
| --- | --- | --- |
| Một người phân tích tệp xuất cuối ngày | Python → Parquet → DuckDB → tệp kết quả | Nhiều người cần truy cập theo vai trò và một bản dùng chung |
| Đã có nền tảng của nhóm | ClickHouse nguồn → Python → PostgreSQL → dbt, Airflow điều phối | Thiếu nhất quán khi mở báo cáo hoặc tải nền cản trở người đọc |
| Nhiều nhóm BI trên cloud | Kho được duyệt sẵn → dbt → mart → BI | Không đạt thời gian truy vấn, chi phí hoặc yêu cầu lưu trữ |
| Dữ liệu file dùng chung qua nhiều engine | Object storage → bảng Iceberg và catalog → engine theo nhu cầu | Phải chứng minh tương thích đọc, ghi, sửa và phục hồi |

## A. Một người, laptop 8 GB, chỉ đọc báo cáo sáng

**Giả định.** Nguồn xuất file đã loại trường nhạy cảm lúc 06:00, báo cáo phải có trước 07:00. Mỗi ngày 200.000 sự kiện × 500 byte tương ứng khoảng 100 MB trước nén. Lưu 90 ngày khoảng 9 GB, chưa tính bản sao và vùng tạm. Một lần xử lý thường đọc ba ngày, khoảng 300 MB dữ liệu logic.

1. Python kiểm danh sách file, checksum và schema. Lưu phiên bản đã nhận, ghi Parquet phân vùng theo ngày nhận ở máy chủ. Nếu nguồn vốn đã xuất Parquet hợp lệ thì bỏ công đoạn chuyển định dạng.
2. [DuckDB](../../02_Data_Storage/10_DuckDB/manual/README.md) đọc cột cần thiết, chọn bản mới nhất theo `shop × event_id` rồi tính theo `shop × session_id × ngày Việt Nam`. Kiểm B muộn hơn A trong cùng ngày.
3. Một tiến trình ghi bản kết quả mới ở đường dẫn riêng. Đối soát ID và số phiên rồi thay con trỏ công bố trên hệ thống tệp hỗ trợ thao tác đó. Nếu lỗi, giữ bản trước kèm ngày dữ liệu.
4. Dùng lịch chạy của máy có khóa chống chồng. Nếu máy thường tắt lúc 06:00, đổi nơi chạy sang máy luôn sẵn sàng hoặc thay thỏa thuận giao báo cáo.

**Vì sao chọn cách này?** Một người nhận file, chưa cần server chung hay cụm phân tán. Nguồn chỉ có file ngày nên thêm Kafka không làm dữ liệu có sớm hơn. 9 GB trên đĩa chưa đủ kết luận phải dùng Spark. Đo RAM đỉnh, dung lượng tạm và thời gian JOIN lúc dựng lại 90 ngày. Xem [mô hình đồng thời của DuckDB 1.4](https://www.duckdb.org/docs/1.4/connect/concurrency) khi cân nhắc nhiều tiến trình ghi.

**Điểm phải xử lý ngay.** Cửa sổ đọc lại 3 ngày không bao phủ sửa đổi ngày thứ 10. Nếu nguồn có manifest từng ngày, so phiên bản để tìm ngày bị sửa. Nếu nguồn có luồng thay đổi, dùng nó để tìm ID rồi tính lại cả phiên-ngày cũ và mới. Nếu không có cả hai, phải dự trù quét đối chiếu rộng hơn và công bố giới hạn phát hiện sai lệch.

## B. LapLapTech đã có hạ tầng, nên thay phần nào trước?

Theo [case study đối chiếu mã nguồn e6ac781](../../07_LapLapTech_Pipeline/README.md), ClickHouse là **nguồn**. Python nạp PostgreSQL, dbt dựng model, Airflow điều phối. Raw commit từng bảng. Ở bước công bố, runtime đối soát ứng viên rồi thay nội dung 12 bảng phục vụ trong một giao dịch. Asset là thông tin về kết quả task. Xem [cơ chế bảo vệ reader](../../07_LapLapTech_Pipeline/05_System_Architecture/README.md) và [bản lưu trước thay đổi](laplaptech_pipeline.md).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  subgraph Known["Luồng ELT"]
    C["ClickHouse"] --> P["Python"] --> R["PostgreSQL raw"]
    R --> D["dbt models"]
    A["Airflow"] -.-> P
    A -.-> D
  end
  subgraph Option["Công bố trong runtime e6ac781"]
    V["Gold ứng viên theo run"] --> G{"Đạt đối soát trong warehouse?"}
    G -->|Đạt| X["Commit 12 bảng Gold"]
    G -->|Lỗi| K["Giữ bản trước"]
  end
  D --> V
```

| Khiếu nại | Kiểm trước | Đề xuất nhỏ nhất |
| --- | --- | --- |
| Tỷ lệ là 80% trong khi mong 40% | So định nghĩa reach với thứ tự và sáu phiên đối chứng | Bổ sung mart đúng grain và đổi tên chỉ số |
| Nạp hết RAM | Tách đỉnh RAM của snapshot toàn bảng và [đường event theo block](../../07_LapLapTech_Pipeline/06_Ingestion_And_Modeling/README.md) | Giảm phần đọc dư ở đúng bước gây tràn, kiểm lại RAM và replay |
| Hai biểu đồ khác tổng sau một run lỗi | So phiên bản bảng và cache của hai truy vấn | Kiểm phạm vi ngày và grain, làm mới cache rồi đối chiếu trong cùng snapshot đọc |
| Dựng dashboard làm trễ nạp | Đo thời gian chờ, kế hoạch truy vấn, tải đọc và ghi khi đồng thời | Thử mart tổng hợp và index trước. Nếu vẫn trượt, so tách nơi phục vụ với tăng tài nguyên |

**Quyết định đề xuất.** Giữ stack đã có cho đến khi xác định đúng điểm nghẽn. Nếu định đọc phân tích trực tiếp từ ClickHouse, cần được chủ nguồn cho phép, thử tải tách biệt và xác định cách giữ lịch sử. Việc đã có kết nối đọc nguồn không tự cho phép tạo bảng hay tăng tải trên nguồn đó.

## C. Nhiều analyst cùng đọc, chọn PostgreSQL, BigQuery hay Redshift?

Đội giả định có 30 người đọc đồng thời. Số liệu ngày phải đúng trước 07:00. Mục tiêu p95 mở dashboard tối đa 3 giây trong khi đang nạp, khôi phục và kiểm lại trong 60 phút. Trần tổng chi phí quy đổi là 15 triệu VND/tháng. Bảng dưới là **dữ liệu mô phỏng cách ra quyết định**, không dùng để so tốc độ thị trường.

| Phương án | p95 khi tải đỉnh | Khôi phục | Chi phí/tháng | Điều kiện còn lại |
| --- | ---: | ---: | ---: | --- |
| PostgreSQL dùng mart đã tối ưu | 4,8 giây | 40 phút | 8 triệu | Đã được cấp quyền |
| BigQuery, mart phân vùng | 2,4 giây | 45 phút | 13 triệu | Đã được cấp quyền trên GCP |
| Redshift với dữ liệu phải chuyển sang AWS | 2,1 giây | 42 phút | 14 triệu | Chưa được phép chuyển dữ liệu |
| ClickHouse riêng cho dashboard | 1,2 giây | 80 phút | 11 triệu | Đã được cấp quyền |

Giả sử cả bốn cùng vượt kiểm số liệu và giờ giao trên bản mẫu được phép dùng. **Chọn BigQuery trong kịch bản này** vì đạt cả độ trễ, phục hồi, ngân sách và quyền. ClickHouse nhanh nhất ở phép đọc nhưng vượt hạn phục hồi. PostgreSQL rẻ nhất nhưng trượt p95. Redshift chưa đủ điều kiện nhận dữ liệu thật.

- Đổi duy nhất yêu cầu p95 thành 5 giây, giữ các yếu tố khác, PostgreSQL trở thành phương án rẻ nhất đạt yêu cầu.
- Nếu công ty đặt dữ liệu trên AWS và đã có [Redshift](../../02_Data_Storage/08_Redshift/manual/README.md), tính lại đường nạp, chi phí truyền, tải đồng thời và quy trình cấp quyền tại đó. Các số của môi trường GCP hết giá trị so sánh.
- Nếu [ClickHouse](../../02_Data_Storage/09_ClickHouse/manual/README.md) đạt hạn phục hồi sau khi bổ sung bản sao, tính cả chi phí bản sao và đo lag, xóa, sửa muộn trước khi đổi quyết định.

**Đo chi phí truy vấn.** Giả sử bảng đầu vào có 120 GB logic mỗi ngày. Mỗi truy vấn quét 30 ngày thay vì 1 ngày, 40 lần/ngày. Ước lượng 144 TB so với 4,8 TB/ngày theo hệ thập phân. Thử lọc cột phân vùng và dùng dry run để kiểm lượng quét thực tế theo [tài liệu BigQuery](https://docs.cloud.google.com/bigquery/docs/partitioned-tables?hl=en). Con số này chưa tính cột thực đọc, cache hay cơ chế tính phí.

## D. Khi nào cần Spark, Trino, bảng lake hoặc Databricks?

Đội ML cần dựng lại 180 ngày lịch sử trên file. Đội BI cần truy vấn SQL trên đúng phiên bản đã kiểm. Dữ liệu phải ở kho đối tượng được duyệt. Có hai nhóm cùng cập nhật các phân vùng khác nhau và có thể cùng sửa một ngày.

- **Bảng và catalog.** Khi cần snapshot dùng chung và kiểm soát xung đột, thử [Iceberg](../../02_Data_Storage/05_Iceberg/manual/README.md) cùng [Lakekeeper](../../02_Data_Storage/06_Lakekeeper/manual/README.md) nếu tổ chức chọn REST catalog này. Đo hành vi hai writer, đọc bản cũ trong lúc ghi và sửa sau commit. Thống nhất cách giữ snapshot cho replay.
- **Compute.** So [Spark](../../04_Data_Processing/02_Spark/manual/README.md) cho tác vụ ghép lịch sử lớn với phương án SQL hiện có trên cùng kỳ. Đo shuffle, spill, khóa lệch, khởi động và tổng chi phí hoàn thành. Thử [Trino](../../04_Data_Processing/05_Trino/manual/README.md) khi cần SQL trên nhiều nguồn, kiểm phần lọc được đẩy xuống và byte đi qua mạng.
- **Nền tảng.** Nếu tổ chức đã dùng [Databricks](../../04_Data_Processing/04_Databricks/manual/README.md), so phương án dùng job, compute và catalog đã vận hành với tự quản từng dịch vụ. Xác minh định dạng bảng và quyền tương thích trước khi cho engine khác ghi.

Nếu chỉ một nhóm ghi và người nhận cần một bản xuất tĩnh mỗi tháng, phương án file có manifest ở A vẫn đáng thử. Nếu chưa có phép đo cho thấy một máy trượt hạn, chưa có căn cứ để duyệt thêm cụm.

[Khung lựa chọn và tổng chi phí](../manual/06_selecting_a_stack.md) · [Khi hạn giao chuyển từ một ngày xuống vài giây](dispatch_and_reporting.md) · [Mục lục thiết kế](../README.md)
