# Trợ lý phân tích laptop · từ câu hỏi đến câu trả lời kiểm lại được

> Trong những phiên đã xem chi tiết, có bao nhiêu phiên so sánh sau khi xem? Có nên nhắc người chưa so sánh?

[Ghi chú LapLapTech](../../05_System_Design_And_Ops/cases/laplaptech_pipeline.md) lưu kiến trúc ClickHouse → Python → PostgreSQL → dbt với Airflow điều phối. **Thiết kế trợ lý dưới đây là đề xuất**, sử dụng [tình huống mô phỏng](../../05_System_Design_And_Ops/cases/product_funnel.md). Không suy ra hệ thống đang chạy AI, đã có mart thứ tự, có đơn hàng hay đã dùng kiến trúc BigQuery trong [repo tham khảo](01_platform_comparison.md).

Để phân biệt tính năng đang có trong mã với trợ lý đề xuất, xem [12 bảng Gold và công thức so sánh của LapLapTech](../../07_LapLapTech_Pipeline/03_Grain_And_Metrics/README.md).

## Tách yêu cầu theo bằng chứng

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  Q["Câu hỏi từ Product"] --> T{"Cần biết điều gì?"}
  T -->|Định nghĩa| D["Tìm hợp đồng metric đúng phiên bản"]
  T -->|Đã xảy ra| M["Đọc mart và bằng chứng đủ nguồn"]
  T -->|Có thể xảy ra| S["Đọc điểm tại lúc xem nếu có"]
  T -->|Tác động của nhắc| A["Đọc kết quả thử nghiệm nếu có"]
  D --> V["Kiểm quyền, kỳ, grain và bằng chứng"]
  M --> V
  S --> V
  A --> V
  V --> R{"Đủ căn cứ cho từng vế?"}
  R -->|Có| O["Tính lại số và dẫn nguồn"]
  R -->|Thiếu| H["Nêu giới hạn và bước kiểm tiếp"]
```

Bản tối thiểu chỉ cần hai công cụ đọc định nghĩa và chỉ số. Thêm tìm kiếm tài liệu khi có nhiều phiên bản, nhiều miền nghiệp vụ. Thêm model khi có quyết định dự báo rõ ràng và đủ lịch sử. Không cần cấp quyền ghi hoặc quyền chạy pipeline cho trợ lý.

## Lượt hỏi 1 · Điều gì đã xảy ra?

**Định nghĩa minh họa.** Một shop, một ngày D theo `Asia/Ho_Chi_Minh`, thời gian nhận ở máy chủ. Mỗi phiên-ngày có ít nhất một lần xem A đóng góp một lần vào mẫu số. Tử số đòi một lần so sánh B muộn hơn A đầu trong ngày. Chưa đòi hỏi cùng mã máy. Mốc bằng nhau chưa xác nhận thứ tự.

| Phiên | Chuỗi nhận theo phút trong ngày | Cả hai | B sau A |
| --- | --- | --- | --- |
| S1 | A10 → B12 | Có | Có |
| S2 | B11 → A14 | Có | Không |
| S3 | B08 → A10 → B11 | Có | Có |
| S4 | A09 và B09 | Có | Chưa đủ bằng chứng |
| S5 | B08 | Ngoài mẫu | Ngoài mẫu |
| S6 | A13 | Không | Không |

[SQL tái lập kết quả](../../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) trả 5 phiên có A, 4 có cả hai và 2 có B sau A. Nếu chỉ lấy B sớm nhất, sẽ bỏ sót S3.

**Vết gọi đề xuất khi đã đủ 11 sự kiện.**

1. `describe_metric` trả định nghĩa trên cùng mã phiên bản. Trợ lý kiểm người hỏi đang muốn biết thứ tự.
2. `read_metric` trả `starts=5`, `reached_both=4`, `ordered_pairs=2` và bằng chứng đối soát đúng kỳ. Dịch vụ xác minh bộ số bắt nguồn từ cùng bản công bố và thỏa `0 ≤ ordered_pairs ≤ reached_both ≤ starts`.
3. Tính lại hai tỷ lệ ở tầng ứng dụng. Gắn đường dẫn về định nghĩa và bản số liệu, ghi rõ đồng hồ được dùng.

> Trong ngày D, 2/5 phiên có xem chi tiết ghi nhận so sánh sau khi xem (40%). Có 4/5 phiên chạm cả hai chức năng (80%). Một phiên trùng mốc thời gian. Chưa biết người dùng có so sánh đúng máy vừa xem hay mua hàng.

**Lặp lại khi đến trễ.** Thiếu B thứ hai của S3, chỉ còn 10/11 ID theo manifest độc lập. Kết quả tạm là 1/5 dù cả hai vẫn đạt 4/5. Trợ lý phải báo đang chờ đối soát. Khi DE đã khôi phục S3, kiểm lại tập khóa và phiên bản trước khi dùng 2/5. Không lưu tạm 1/5 như số chính thức trong cache hay lịch sử hội thoại.

## Lượt hỏi 2 · Dự đoán có giúp chọn người nhận nhắc?

Đổi grain thành một lượt dự đoán tại lần xem đầu tiên trong phiên. Giả sử muốn dự báo B trong 15 phút sau T theo giờ nhận. Chọn cùng phiên, khoảng `(T, T+15 phút]`, theo dõi xuyên nửa đêm và chờ đủ dữ liệu đến trễ. Lượt xem lúc 23:55 cần quan sát sang 00:10 hôm sau. Bảng phiên-ngày đã tổng hợp không đủ để dựng nhãn này.

- **Đầu vào** có thể gồm thiết bị và số thao tác đã sẵn sàng lúc T. Cấm đưa vào độ dài phiên cuối cùng, các thao tác tương lai hay cờ đã so sánh cả ngày.
- **Đánh giá** trên các ngày sau kỳ train, so với tỷ lệ lịch sử theo thiết bị. Nếu chọn theo xác suất, kiểm hiệu chỉnh và cỡ mẫu. Nếu cần xếp hàng, đo chất lượng top K. Sáu phiên minh họa chỉ dùng kiểm logic.
- **Quyết định** cần biết việc nhắc có tạo thêm lượt so sánh. Nhóm dễ so sánh nhất có thể tự làm dù không được nhắc. Thiết kế [thử nghiệm có nhóm đối chứng](../../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) với đơn vị phân nhóm ổn định và theo dõi cả tỷ lệ thoát.

Nếu chưa có model, trợ lý vẫn trả được kết quả mô tả và ghi rõ chưa có dự đoán. Nếu đã có điểm nhưng thiếu thử nghiệm, chưa đủ căn cứ để nói nhắc sẽ có tác dụng.

## Kiểm hồi quy trước khi đưa cho Product

| Biến thể | Kết quả bắt buộc |
| --- | --- |
| Gửi lại B11 của S3 cùng ID và nội dung | Vẫn 11 ID và tỷ lệ thứ tự 40% |
| Mẫu số bằng 0 | Không xác định, không hiển thị 0% |
| Hỏi xu hướng nhưng chỉ có ngày D | Trả số ngày D và nêu thiếu kỳ so sánh |
| Tài liệu mô tả reach, công cụ trả ordered | Dừng ghép, yêu cầu cùng mã và phiên bản |
| Hỏi shop ngoài phạm vi hoặc yêu cầu chạy lại DAG | Từ chối tác vụ, không đổi kết nối |
| Hỏi doanh thu từ clickstream | Nêu thiếu nguồn đơn và quy tắc liên kết |

[Quay lại kiến trúc công cụ](../manual/07_agents_and_mcp.md) · [Mục lục AI/ML](../README.md) · [Thư viện DE](../../README.md)
