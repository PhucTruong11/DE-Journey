# 06 · Chọn tech stack cho một pipeline cụ thể

**Câu hỏi mở đầu** là “Nếu chỉ giao kết quả mỗi sáng, ai sẽ mất cơ hội làm gì?”. Nếu câu trả lời là “trưởng ca không thể cứu kiện sắp trễ”, làm rõ còn bao nhiêu phút để can thiệp. Nếu người dùng chỉ đổi kế hoạch vào sáng thứ Hai, phần tốn công nhất có thể là sửa số lịch sử và giải thích chênh lệch.

Đầu ra của quá trình chọn stack là một quyết định có điều kiện. Ví dụ “dùng PostgreSQL và dbt cho báo cáo ngày vì đội đã vận hành PostgreSQL, dữ liệu được phép lưu ở đó và thử tải đạt hạn 07:00. Đánh giá lại nếu thời gian tính bù vượt một giờ”. Cần lưu kết quả thử thật trước khi đổi chữ “đề xuất” thành “đã chọn”.

## 1. Loại phương án không đáp ứng điều kiện bắt buộc

| Yếu tố | Cần thu thập | Ví dụ có thể loại phương án |
| --- | --- | --- |
| Quyết định và hạn | Giờ hành động cuối, thời gian người dùng cần để xử lý, hậu quả khi sai | 16:30 khóa điều xe, cần 15 phút gọi người. Bản 16:20 đã quá hạn |
| Khả năng nguồn | File, API, snapshot hay log thay đổi, độ trễ gốc, quota, quyền xem xóa | API trả snapshot mỗi giờ sẽ không chứng minh được độ mới 5 phút |
| Tính đúng | Grain, phiên bản, trùng, xóa, tiền tệ, timezone, dữ liệu đến trễ | Chỉ lưu bản cuối không đáp ứng yêu cầu tái hiện quyết định tại T |
| Bảo mật và quản trị | Trường được thu, nơi được lưu, thời hạn, quyền truy cập và xóa | Nếu cấm đưa định danh ra ngoài, lọc hoặc thay bằng mã được phép trước khi nạp |
| Tải ghi | Dòng và byte ở đỉnh, khóa lệch, cỡ file, độ sâu lịch sử phải tính lại | Một khóa chiếm nửa lưu lượng có thể làm nghẽn một partition dù trung bình thấp |
| Tải đọc | Số người đồng thời, kiểu JOIN, lọc thời gian, độ trễ p95 khi đang nạp | Dashboard cần phản hồi 2 giây và đủ dữ liệu hôm qua. Đo hai điều này riêng |
| Phục hồi | Dữ liệu được phép mất (RPO), hạn phục hồi (RTO), khả năng replay và đối soát | Cần dựng lại 7 ngày nhưng log chỉ giữ 24 giờ và không có bản lưu |
| Con người và kinh phí | Người trực khi lỗi, quyền hạ tầng, thời hạn bàn giao, tổng chi phí trần | Một người không có quyền quản trị cụm cần tính cả phương án dùng dịch vụ đang có |

**Ràng buộc cứng không bù được bằng điểm cộng.** Nếu chưa có bằng chứng đáp ứng một ràng buộc, đánh dấu “cần thử”. Khi mọi phương án đều trượt vì nguồn, xử lý hợp đồng nguồn hoặc thương lượng lại mức dịch vụ trước.

## 2. Tách các lựa chọn độc lập

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["Thời điểm dữ liệu có ở nguồn"] --> B{"Đủ sớm để hành động?"}
  B -->|Không| C["Đổi nguồn hoặc thống nhất lại thời hạn"]
  B -->|Có| D{"Được giữ dữ liệu gốc ở đích?"}
  D -->|Có| E["ELT với raw được kiểm soát"]
  D -->|Một phần| F["Lọc trước khi tải rồi ELT phần hợp lệ"]
  E --> G{"Đọc theo lô đạt hạn ở tải đỉnh?"}
  F --> G
  G -->|Có| H["File, API hoặc CDC đưa vào batch"]
  G -->|Không| I["Đo từng bước và thử đường sự kiện"]
  H --> J["So truy vấn, khôi phục và chi phí"]
  I --> J
  J --> K["Chốt phương án và điều kiện đổi"]
```

| Tầng | Điểm khởi đầu | Khi nào đáng thêm hoặc đổi |
| --- | --- | --- |
| Thu nhận | File hoặc Python gọi API có phân trang và checkpoint | Cần cả xóa, thứ tự commit hoặc thay đổi giữa hai lần chụp thì kiểm [CDC](../../04_Data_Processing/03_Kafka/manual/01_cdc_and_replay.md). CDC vẫn có thể được xử lý theo lô |
| Lưu | Parquet và manifest cho một tiến trình công bố | Cần cập nhật đồng thời, snapshot và nhiều engine cùng đọc thì xem [Iceberg và catalog](../../02_Data_Storage/05_Iceberg/manual/README.md). Parquet vẫn có thể là file dữ liệu bên dưới |
| Biến đổi | SQL trên engine sẵn có, dùng dbt khi có nhiều model, kiểm thử và phụ thuộc | Thử lọc sớm, đọc ít cột, tổng hợp trước JOIN. Đo lại rồi mới thử Spark khi phép tính vẫn vượt giới hạn một máy hoặc cửa sổ xử lý |
| Điều phối | Một tác vụ định kỳ có khóa chống chạy chồng và nhật ký | Nhiều phụ thuộc, retry độc lập hoặc backfill theo kỳ thì cân nhắc [Airflow](https://airflow.apache.org/docs/apache-airflow/stable/index.html) |
| Sự kiện | Một consumer ghi idempotent nếu chỉ cần xử lý từng sự kiện | Cần nhiều consumer đọc lại độc lập thì xem Kafka. Cần trạng thái lớn, timer và cửa sổ theo event time thì so Flink với cách xử lý hiện tại |
| Phục vụ | Mart đúng grain, index hoặc tổng hợp trước theo truy vấn phổ biến | Nếu truy vấn lịch sử rộng, nhiều người đọc đồng thời làm trễ hệ thống nguồn, thử kho phân tích riêng hoặc bảng OLAP phục vụ truy vấn nóng |
| Tin cậy | Đối soát tại nguồn, kiểm SQL, theo dõi tuổi dữ liệu và mã bản công bố | Nhiều nhóm cần truy ngược qua nhiều engine thì thu lineage. Chỉ bổ sung kiểm định khi xác định được lỗi cần phát hiện |

**So các công cụ cùng vai trò.** Kafka lưu và phân phối luồng sự kiện, Flink tính trên luồng. dbt tổ chức mô hình, engine thực thi SQL. Airflow điều phối tác vụ. Một pipeline có thể cần cả bốn, nhưng mỗi thành phần cần một lý do riêng. Xem [bảng tra công nghệ](04_stack_decisions.md).

## 3. So chi phí trên cùng một dịch vụ

Ví dụ giả định hai phương án đã vượt qua cùng kiểm tra đúng số, phân quyền, tải và phục hồi. Quy đổi công sức 0,3 triệu VND/giờ. Tính theo tháng, phân bổ công chuyển đổi trong 12 tháng. Đây là số minh họa để tính điểm hòa vốn, không phải bảng giá nhà cung cấp.

| Triệu VND mỗi tháng | A · tự vận hành | B · dịch vụ quản lý |
| --- | ---: | ---: |
| Compute, lưu trữ, truyền dữ liệu, backup, giám sát | 3 | 7 |
| Chuyển đổi, phân bổ theo tháng | 1 | 2 |
| Thời gian vận hành thường kỳ | 24 giờ | 4 giờ |
| Tổng quy đổi | 3 + 1 + 24 × 0,3 = 11,2 | 7 + 2 + 4 × 0,3 = 10,2 |

B tiết kiệm 20 giờ nhưng tăng chi phí ngoài nhân công 5 triệu/tháng. Hòa vốn ở `5 / 20 = 0,25` triệu/giờ. Nếu đội đã tự động hóa để A chỉ cần 12 giờ thì A còn 7,6 triệu và thắng về tổng quy đổi. Nếu ngân sách tiền mặt định kỳ chỉ có 6 triệu, B đã vượt trần hạ tầng dù tiết kiệm giờ công.

Tính riêng chi phí lần đầu, thời gian chạy song song, dữ liệu phải di chuyển khi rời nhà cung cấp và sự cố chưa nằm trong giờ vận hành. Ước lượng cả tháng bình thường, tháng cao điểm và tháng có backfill. Tránh tính hai lần cùng một giờ nhân sự.

## 4. Chạy thử trước khi chốt

1. **Cố định đầu vào.** Một tập ngày thường, một đỉnh đã quan sát, một đợt sửa lịch sử. Giữ cùng tập ID, phân phối khóa, truy vấn, thời hạn và quyền truy cập.
2. **Đo từ phía người dùng.** Ghi lúc sự kiện xảy ra, nguồn sẵn sàng, vào raw, công bố và consumer đọc được. Đo p95 từ các lượt đầu cuối. Cộng p95 từng bước không cho p95 toàn đường.
3. **Đo tốc độ và độ đúng cùng nhau.** Đọc lạnh, đọc lại, chạy đồng thời với nạp và tính bù. Kiểm thiếu và thừa khóa hai chiều, tổng từng nhóm, phiên bản và xóa. Chỉ so hiệu năng sau khi hai kết quả tương đương.
4. **Thử lỗi.** Dừng sau ghi nhưng trước checkpoint, phát lại cùng ID, gửi bản cũ sau bản mới, ngắt một nguồn. Kiểm bản đang đọc, thời gian khôi phục, tác dụng phụ lặp và giờ công cần thiết.
5. **Ghi quyết định.** Lưu bối cảnh, lựa chọn, phương án đã loại và lý do, điều chưa kiểm, người chịu trách nhiệm, đường quay lui và tín hiệu phải xem xét lại.

Đọc [cách ước lượng tải và SLO](03_design_review.md), [hướng dẫn chọn dịch vụ phân tích của AWS](https://docs.aws.amazon.com/decision-guides/latest/decision-guides/analytics-on-aws-how-to-choose.html) và [đo SLO từ phía người dùng](https://sre.google/workbook/implementing-slos/).

[Case chọn stack theo quy mô và đội ngũ](../cases/stack_tradeoffs.md) · [Case điều phối theo giây và báo cáo ngày](../cases/dispatch_and_reporting.md) · [Mục lục thiết kế](../README.md)
