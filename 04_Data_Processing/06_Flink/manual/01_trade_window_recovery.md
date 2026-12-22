# Kafka → Flink → nơi nhận kết quả · khi một giao dịch tới sau giờ chốt

**Yêu cầu minh họa** — hiển thị khối lượng giao dịch đã ghi nhận trong từng khoảng 5 phút, cho phép sửa số khi sự kiện đến trễ và tránh gửi lại cảnh báo cũ sau sự cố. Đây là phương án mở rộng. [Stock_Prediction](../../../08_Stock_Prediction/README.md) hiện thu nến 1h và 1d. Không thể suy ra chính xác từng giao dịch 5 phút từ nến giờ.

## 1. Chọn nguồn đúng với câu hỏi

Nếu chỉ cần nến 5 phút sau khi đóng, so chi phí lấy nến 5 phút từ nguồn có hỗ trợ với tự tổng hợp từng giao dịch. Nếu cần hiển thị thay đổi ngay trong cửa sổ hoặc tự kiểm logic giao dịch, nguồn phải cung cấp sự kiện đủ chi tiết, ID ổn định và cách lấy bù khi đứt kết nối.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  A["Feed giao dịch"] --> P["Producer · kiểm hợp đồng"]
  P --> K["Kafka · phân vùng theo sàn và cặp"]
  K --> F["Flink · kiểm trùng theo trade ID"]
  F --> W["Cửa sổ 5 phút theo event time"]
  W --> U["Ghi theo khóa cửa sổ và phiên sửa"]
  W --> L["Sự kiện quá trễ"]
  L --> R["Đối soát batch từ lịch sử"]
  R --> U
  U --> C["Dashboard và thông báo"]
  F -.-> S["Checkpoint · vị trí đọc và trạng thái"]
  W -.-> S
```

| Đối tượng | Khóa ví dụ | Phạm vi của khóa |
| --- | --- | --- |
| Giao dịch nguồn | `venue, instrument, trade_id` | Chống ghi lại cùng giao dịch nếu nguồn bảo đảm ID trong phạm vi này |
| Kafka record | `topic, partition, offset` | Xác định vị trí trong log. Producer có thể phát cùng giao dịch thành hai offset |
| Trạng thái tính | `venue, instrument` và thời gian cửa sổ | Gom các sự kiện cùng sàn, cặp và kỳ. Cần quy định tuổi lưu ID chống trùng |
| Kết quả | `venue, instrument, window_start, interval` | Mỗi phiên sửa thay kết quả cùng khóa. Lưu phiên bản tăng dần có quy tắc phân xử giữa batch và stream |
| Thông báo | Khóa cửa sổ, phiên quy tắc và loại chuyển trạng thái | Quy định riêng cảnh báo đầu tiên, sửa và thu hồi |

Giữ thời điểm giao dịch, thời điểm producer nhận và thời điểm hệ thống ghi kết quả. Chênh lệch thứ nhất giúp tìm trễ nguồn, chênh lệch thứ hai giúp tìm ùn tắc xử lý. Sắp theo offset trong một partition không đảm bảo thứ tự thời gian giao dịch.

## 2. Tính tay một cửa sổ rồi mới thiết kế state

Ví dụ dùng UTC, cửa sổ `[10:00, 10:05)`. Giả định chiến lược watermark theo thời gian sự kiện lớn nhất đã thấy trừ khoảng 30 giây, một partition đang phát, cho phép cập nhật thêm 2 phút sau mốc kết thúc theo tiến độ watermark. Đây là quy tắc minh họa do ứng dụng chọn.

| Thứ tự nhận | Event time | ID | Lượng tài sản gốc | Kết quả cho cửa sổ 10:00 |
| --- | --- | --- | ---: | --- |
| 1 | 10:01:00 | A | 2 | 2 |
| 2 | 10:04:50 | B | 3 | 5 |
| 3 | 10:04:50 | B | 3 | Vẫn 5 do trùng ID |
| 4 | 10:05:00 | C | 7 | C thuộc cửa sổ kế tiếp |
| 5 | 10:05:40 | D | 1 | Watermark khoảng 10:05:10. Phát tổng 5 ở phiên 1 |
| 6 | 10:04:20 | E | 4 | Còn trong hạn sửa. Phát tổng 9 ở phiên 2 |
| 7 | 10:07:45 | F | 1 | Watermark khoảng 10:07:15. Có thể kết thúc lưu state cửa sổ cũ |
| 8 | 10:03:00 | G | 6 | Đưa vào luồng sửa muộn. Sau khi kiểm lịch sử, tổng đúng là 15 ở phiên 3 |

Khi nhận phiên 2, sink phải lưu 9. Nếu cộng 5 và 9 sẽ thành 14. Nếu phiên 1 tới lại sau phiên 2, kiểm phiên trước khi ghi. Khi batch sửa thành 15, cần một nơi cấp phiên chung hoặc quy ước rõ batch đã chốt thắng bản stream cũ.

Một input im lặng có thể giữ watermark của operator ở mốc thấp. [Flink mô tả cách xử lý input idle](https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/event-time/generating_watermarks/). Trước khi coi partition im lặng là bình thường, kiểm heartbeat và kết nối. Khi partition hoạt động lại, dữ liệu cũ có thể chuyển thành sự kiện muộn.

## 3. Điều gì xảy ra nếu tiến trình chết sau khi ghi 9?

1. Kiểm checkpoint hoàn tất gần nhất và thời gian giữ log. [Flink checkpoint](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/stateful-stream-processing/) lưu trạng thái nhất quán với vị trí đọc để có thể phục hồi khi nguồn phát lại được.
2. Nếu checkpoint mới nhất còn ở trước E, E có thể đi qua operator lần nữa. Khi sink đã nhận 9, cần cơ chế giao dịch tương thích checkpoint hoặc ghi lặp an toàn theo khóa và phiên. Kiểm thêm trường hợp retry cùng phiên nhưng khác nội dung.
3. Nếu thông báo đã gửi, replay có thể gửi lần hai. Lưu ID thông báo và trạng thái chuyển giao riêng. Hiệu lực giao dịch của Kafka có giới hạn khi ghi ra dịch vụ khác. Xem [Kafka delivery semantics](https://kafka.apache.org/41/design/design/).
4. Nếu log đã hết hạn trước vị trí cần khôi phục, xác định khoảng mất theo partition. Phục hồi bằng nguồn lịch sử có ID tương đương. Khi chỉ có nến giờ, ghi nhận thiếu dữ liệu chi tiết.

## 4. Phân loại chậm hoặc sai

| Tín hiệu | Bước phân biệt | Hướng xử lý |
| --- | --- | --- |
| Consumer lag tăng trên một partition | So số sự kiện mỗi khóa và thời gian ghi sink | Tìm khóa nóng. Tăng parallelism không tự chia được một khóa có state |
| Lag thấp, cửa sổ chưa đóng | So watermark từng input, thời gian nguồn và heartbeat | Tìm partition idle hoặc timestamp sai đơn vị |
| Checkpoint lâu, sink ghi chậm | So thời gian checkpoint, backpressure, số lần retry và throughput | Đánh giá sink trước khi tăng số worker |
| Tổng tăng sau khôi phục | So ID trùng, TTL, phiên sink và thông báo | Tái tính từ event duy nhất, kiểm cả số lượng giao dịch và tổng volume |
| Số giờ không khớp batch | So cùng sàn, cặp, đơn vị, biên UTC và số cửa sổ thực có dữ liệu | Chỉ so 12 khoảng 5 phút với 1 giờ khi cùng quy ước khoảng trống và nguồn |

## 5. Nếu chuyển thành feature cho ML

Một model chấm lúc 10:06 có thể chỉ biết tổng 5, ngay cả khi sau này lịch sử cho thấy 15. Lưu `available_at` của mỗi phiên và chọn phiên đã khả dụng tại giờ chấm. Ví dụ phiên 2 lúc 10:06:20 và phiên 3 lúc 11:00 đều phải bị loại cho mẫu 10:06. [Feast point-in-time joins](https://docs.feast.dev/getting-started/concepts/point-in-time-joins) tra theo timestamp và TTL. Nếu nguồn feature chỉ giữ bản cuối gắn mốc mở cửa sổ, cần sửa mô hình lịch sử trước khi dùng Feast.

[Flink](README.md) · [Kafka và CDC](../../03_Kafka/manual/01_cdc_and_replay.md) · [Feast](../../07_Feast/manual/README.md) · [Bản đồ các bước](../../00_ELT_Flow/manual/12_stack_handoffs.md)
