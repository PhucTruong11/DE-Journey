# Cùng dữ liệu giao vận, ba hạn quyết định

Một đơn vị giao hàng có ba khách hàng nội bộ. Quản lý xem kết quả hôm qua, trưởng kho điều người cho ca hiện tại, điều phối viên cần biết ngay khi một kiện có nguy cơ lỡ xe. Họ cần ba loại đầu ra, có thể dùng chung nguồn.

| Người sử dụng | Mốc cần | Một dòng đại diện cho | Đề xuất đầu tiên |
| --- | --- | --- | --- |
| Quản lý vùng | 07:00 hôm sau | Tuyến × ngày cam kết | Batch ELT đã đối soát |
| Trưởng kho | 16:15, dữ liệu cũ tối đa 5 phút | Kho × kiện còn việc × mốc đọc | Đọc phần thay đổi mỗi 2 phút |
| Điều phối viên | 30 giây từ lúc quét hoặc lúc đến hạn kiểm đến khi thấy cảnh báo | Kiện × chuyến × loại rủi ro × lần phát sinh | Sự kiện đẩy và consumer, bổ sung xử lý trạng thái nếu cần |

Giả định mỗi kiện có khóa `carrier × parcel_id`, mỗi lần quét có `event_id` và phiên bản tăng khi sửa. Đổi chuyến giữ lịch sử chuyến cũ. Đo thời điểm quét tại thiết bị, lúc nguồn ghi nhận, lúc ingest và lúc người dùng đọc. Chuẩn hóa về UTC khi lưu, tính ngày cam kết ở `Asia/Ho_Chi_Minh`. Mục tiêu thời gian chỉ dùng để thiết kế ví dụ.

## 1. Báo cáo chính thức

Lấy đầy đủ danh sách kiện đến hạn trong ngày D, giữ cả kiện chưa có scan. Chốt trạng thái theo thời điểm giao, loại hủy hợp lệ trước hạn. Với ba kiện hẹn 17:00, giao 16:55, 17:10 và chưa giao, kết quả là [1/3 đúng hẹn](../../00_Business_And_Insight/manual/02_business_domains.md) nếu đã xác nhận đủ nguồn. Kết quả này dành cho đánh giá tuyến sau kỳ.

**Stack.** Python nạp file và phần thay đổi vào PostgreSQL, dbt kiểm khóa và tính mart. Nếu có nhiều phụ thuộc, Airflow điều phối nhận dữ liệu → kiểm độ mới → dựng bảng → test → đối soát → công bố. Với một job đơn giản có thể dùng lịch sẵn có. Không cần trạng thái liên tục cho phép tính đã có hạn sáng hôm sau.

**Điểm dễ sai.** Dùng ngày giao làm mẫu sẽ làm rơi kiện chưa giao. Dùng giờ nhận tại kho thay giờ giao sẽ biến một scan ngoại tuyến thành giao trễ. Nếu chưa xác nhận đủ nguồn quét thì giữ bản trước và ghi rõ kỳ thiếu.

## 2. Danh sách điều người trong ca

Nguồn hỗ trợ API thay đổi có cursor bền vững, gồm cả hủy. Đặt ngân sách đầu cuối như sau. Đây là giới hạn thiết kế từng bước, phải đo cả đường thực tế.

| Bước | Thời gian dự trù |
| --- | ---: |
| Thiết bị gửi lên nguồn | 40 giây |
| Chờ lượt đọc kế tiếp | 120 giây |
| Đọc thay đổi và upsert | 45 giây |
| Tính lại danh sách và kiểm | 35 giây |
| Làm mới màn hình | 30 giây |
| Tổng | 270 giây |

Còn 30 giây so với hạn 300 giây. Chuyển sang gọi mỗi 5 phút nâng tổng lên 450 giây, vượt hạn dù lịch chạy nghe có vẻ khớp. Nếu một máy quét giữ sự kiện 10 phút mới gửi, phải xử lý phía nguồn hoặc cung cấp kênh thủ công.

**Stack.** Một tiến trình đọc thay đổi có khóa chống chồng, PostgreSQL giữ phiên bản hiện tại và lịch sử. Lưu cursor cùng lần ghi bền vững ở raw. Theo dõi mốc công bố riêng để có thể dựng lại danh sách nếu lỗi sau ingest. Nếu API chỉ cho lọc `updated_at`, cần phân trang ổn định, xử lý đồng hạng, đọc lùi theo phân phối trễ và cơ chế phát hiện xóa.

Tại 16:15, nếu danh sách còn [45 kiện cho 3 người](../../00_Business_And_Insight/manual/05_domain_discovery.md), hiển thị cả tuổi dữ liệu. Khi thiếu nguồn hoặc hết hạn thì trưởng ca xác minh tại kho. Nếu hành động cần biết một kiện cụ thể vẫn chưa xuất, kiểm lại trạng thái mới nhất ngay trước khi điều người.

## 3. Cảnh báo trong 30 giây

Ngay cả khi bỏ thời gian chờ lượt đọc, riêng bước đầu của đường 2 đã dự trù 40 giây. Trước khi chọn broker, cần xác nhận thiết bị có thể đẩy sự kiện sớm hơn. Giả sử nguồn mới giao trong 5 giây, hệ thống còn 25 giây để tính và chuyển cảnh báo.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  E["Máy quét và nguồn cam kết"] --> Q["Luồng sự kiện có khóa"]
  Q --> A["Lưu bản gốc để replay"]
  Q --> W["Kiểm trùng và trạng thái theo kiện"]
  W --> G{"Còn nguy cơ ở chuyến hiện tại?"}
  G -->|Có| O["Ghi cảnh báo và khóa chống lặp"]
  G -->|Đã hết| C["Đóng hoặc đính chính cảnh báo"]
  O --> U["Màn hình điều phối"]
  C --> U
  A --> B["Đối soát theo ngày"]
  P["Danh sách kiện phải giao"] --> B
  B --> M["Mart chính thức có phiên bản"]
  U -.-> T["Đo thời gian từ quét đến màn hình"]
```

**Không phải cảnh báo nào cũng cần cùng công cụ.**

- Với sự kiện “kiện bị đưa nhầm cửa” đã có mã cửa đúng và cửa vừa quét, một consumer kiểm quy tắc và ghi kết quả có thể đủ. Nếu đã có hàng đợi bảo đảm gửi lại, thử kênh đó trước.
- Khi cần nhóm cảnh báo, nhóm lưu lịch sử và nhóm phân tích đọc lại độc lập, cân nhắc [Kafka](../../04_Data_Processing/03_Kafka/manual/README.md). Chọn khóa ổn định theo kiện, theo dõi lag từng partition. Không giả định mọi kiện có cùng thứ tự toàn cục.
- Khi cần ghép thay đổi chuyến, phát hiện **thiếu** scan sau một mốc và quản lý nhiều bộ đếm theo kiện, thử [Flink](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/) so với worker có bộ lập lịch và trạng thái bền vững. Dùng timer theo thời gian thực cho hạn phải báo. Watermark theo event time giúp xử lý sự kiện trễ, có thể đứng khi nguồn im lặng.
- Màn hình tra cứu trạng thái một kiện có thể đọc bảng theo khóa. Nếu cần phân tích nhiều chiều trên lịch sử dài, đo thêm OLAP. [Uber Engineering mô tả một trường hợp dùng Kafka, Pinot và Presto](https://www.uber.com/us/en/blog/engineering-sql-support-on-apache-pinot/) để phục vụ phân tích vận hành với dữ liệu mới. Đó là ví dụ kỹ thuật đã công bố, không phải kết quả đo cho tình huống này.

### Một sự kiện đến trễ làm thay đổi điều gì?

Giả định P7 phải có scan lên xe trước 16:10. Lúc 16:10:00 chưa nhận scan. Hệ thống phát cảnh báo “chưa có bằng chứng lên xe”. Lúc 16:10:12 nhận scan xảy ra lúc 16:09:55. Nếu đồng hồ thiết bị tin cậy, kiện đã lên xe đúng giờ. Đóng cảnh báo và lưu độ trễ nguồn 17 giây. Đường cấp dữ liệu đã vượt ngân sách nguồn 5 giây, dù báo cáo nghiệp vụ cuối ngày vẫn đúng.

Lưu lịch sử những gì điều phối viên đã thấy tại thời điểm đó. Khóa chống lặp phải ổn định qua retry, chẳng hạn `carrier × parcel × trip × rule × episode`. Ghi thay đổi trạng thái cùng bản ghi chờ gửi trong một giao dịch. Bên nhận kiểm khóa trước khi tạo thông báo. Nếu kênh ngoài không hỗ trợ chống lặp, theo dõi xác nhận và đối soát trường hợp chưa rõ đã gửi. Khi replay lịch sử, mặc định dựng lại dữ liệu trong vùng riêng, không gửi lại cảnh báo cũ.

## 4. Thử khả năng bắt kịp và cách quyết định

Giả sử đỉnh kéo dài 600 sự kiện/giây. Dừng consumer 10 phút tạo tồn 360.000 sự kiện. Muốn bắt kịp trong 20 phút trong khi vẫn có 600 sự kiện mới mỗi giây, cần xử lý trung bình ít nhất `600 + 360.000 / 1.200 = 900` sự kiện/giây. Với 750 sự kiện/giây, phần dư 150 cần 40 phút. Cần thêm dư địa cho retry, khóa lệch, ghi đích và kiểm lại kết quả.

Bắt kịp trong 20 phút không làm các cảnh báo quá hạn 30 giây trở thành đạt. Ghi nhận vi phạm và chuyển ca sang phương án dự phòng. Đo riêng số kiện đủ điều kiện được cảnh báo đúng giờ, tỷ lệ cảnh báo sai, số thông báo lặp và mức chênh với kết quả cuối ngày.

**Quyết định.** Nếu chỉ có quản lý vùng và trưởng kho, dùng chung raw cùng PostgreSQL và hai lịch xử lý. Khi đã xác nhận điều phối viên có thể hành động trong 30 giây và nguồn đáp ứng được, bổ sung đường sự kiện độc lập. Giữ đường batch làm căn cứ chốt ngày và kiểm lại sai lệch.

[So các lựa chọn công nghệ](stack_tradeoffs.md) · [Nguyên tắc phục hồi phân tán](../manual/05_distributed_recovery.md) · [Mục lục hệ thống](../README.md)
