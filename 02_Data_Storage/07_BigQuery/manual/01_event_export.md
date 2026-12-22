# 01 · Đọc sự kiện GA4 trên BigQuery mà không nhân số đơn

Giả sử nhóm sản phẩm hỏi “phiên nào xem chi tiết rồi mua?”. Báo cáo đã tổng hợp theo ngày thường thiếu thứ tự sự kiện. Nếu có quyền sử dụng bản xuất sự kiện, hãy tách dữ liệu hành vi khỏi số tiền đã xác nhận ở backend. Đây là một nguồn ví dụ độc lập với dự án LapLapTech.

## Một dòng sự kiện có nhiều danh sách con

Theo [schema xuất GA4](https://support.google.com/analytics/answer/7029846?hl=en), `event_date` theo ngày của múi giờ đã cấu hình, `event_timestamp` tính bằng microsecond UTC khi Analytics nhận. Nhiều sự kiện có thể trùng timestamp. Lưu thêm thời điểm pipeline nhận bản xuất và ngày nghiệp vụ đã quy đổi. Chỉ dùng thứ tự nhận để trả lời câu hỏi về thứ tự nhận.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  S["Bảng ngày đã chọn"] --> E["Một dòng mỗi sự kiện trong bản xuất"]
  E --> P["Tách tham số cần dùng và kiểm key lặp"]
  E --> I["Mở items thành một dòng mỗi vị trí"]
  P --> F["Cờ hành vi trên mỗi phiên"]
  I --> T["Tổng hợp về giao dịch"]
  O["Đơn hàng và hoàn tiền ở backend"] --> R["Đối soát theo mã giao dịch được phép"]
  T --> R
  F --> D["Chỉ số hành vi"]
  R --> M["Chỉ số đơn và giá trị"]
```

Một purchase có 3 tham số và 2 sản phẩm giá 100.000 và 50.000 VND. Mở đồng thời hai mảng bằng hai phép `UNNEST` độc lập tạo 6 dòng. Cộng giá dòng hàng ra 450.000, cộng số tiền giao dịch lặp 6 lần ra 900.000. Kết quả đúng ở ví dụ không thuế, không phí là **2 dòng hàng và 150.000 VND**.

1. Đặt định danh dòng trong phạm vi bản xuất đã chốt. Kiểm xem nguồn có ID ổn định giữa các lần xuất không. Tránh dùng timestamp, tên sự kiện hoặc hash payload đơn lẻ để loại các hành vi hợp lệ trông giống nhau.
2. Giữ sự kiện cha, lấy từng key cần thiết trong `event_params` với kiểu tương ứng. Nếu key lặp, kiểm tra vi phạm trước khi chọn một giá trị. Mảng rỗng vẫn giữ sự kiện trong mẫu hành vi.
3. Tách `items` thành bảng con theo sự kiện × vị trí trong mảng cho bản xuất này. Gộp đúng đơn vị, kiểm số lượng, tiền tệ, thuế và chính sách hoàn trước khi đối chiếu đơn. Một lần gửi lại purchase chưa phải đơn thứ hai.
4. Ghép phiên theo quy ước nguồn. [Ví dụ truy vấn của Google](https://developers.google.com/analytics/bigquery/basic-queries) lấy `ga_session_id` từ tham số cùng `user_pseudo_id`. Xác định phạm vi property/stream khi cần. Gộp trên session ID trần dễ nhập nhầm hai người. Đo tỷ lệ thiếu ID, tôn trọng phạm vi đồng ý và giữ riêng nhóm không thể ghép.
5. Nếu cần phiên qua nửa đêm, đọc cả biên thời gian và gắn về ngày bắt đầu. Với phiên-ngày, ghi rõ một phiên có thể xuất hiện ở hai ngày.

## Cập nhật muộn và chi phí

- Chọn bảng ngày cụ thể và các cột cần thiết. Tách bản trong ngày khỏi bảng ngày đã chốt. Khi nguồn ngày thay bản trong ngày, thay thế lát tương ứng. Không nối cộng hai bản có cùng phạm vi.
- [Tài liệu schema](https://support.google.com/analytics/answer/7029846?hl=en) mô tả cập nhật bảng ngày tới ba ngày sau ngày sự kiện. Nếu chạy một lần mỗi ngày, tại D xem lại cả D−3, D−2, D−1 và D nếu đã có. Đối chiếu lô đã đọc, gắn nhãn tạm thời và chốt theo hợp đồng độ phủ. Thiếu sự kiện ngoài khả năng xuất của nguồn cần tín hiệu kiểm chứng khác.
- Khi bản xuất thay đổi, so cả ID biến mất nếu có khóa ổn định. Nếu không có, dựng lại cả lát. Tính lại các phiên chạm biên, cohort chịu ảnh hưởng và nhóm cũ khi thay đổi phân loại. Ghi số dòng cha, số dòng con, tỷ lệ thiếu phiên và số giao dịch không ghép được.
- Tracking bị giới hạn có thể khiến funnel quan sát khác số đơn thực. Đối chiếu đơn backend và ghi rõ phạm vi trước khi kết luận nhóm người dùng nào giảm mua.

Đọc [BigQuery và chi phí quét](README.md), [SQL thứ tự và cửa sổ quan sát](../../../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) và [thiết kế KPI](../../../00_Business_And_Insight/manual/03_metric_tree_and_unit_economics.md). Chủ đề nguồn từ [GA4 trong roadmap](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/ingestion/GA4.md).
