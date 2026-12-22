# 01 · Quản trị định nghĩa và thay đổi metric

Hai dashboard cùng ghi “tỷ lệ so sánh”. Trang cũ đếm phiên có cả A và B. Trang mới chỉ tính B xảy ra sau A. Cả hai cùng là số thập phân, cùng khóa, cùng nguồn. Kiểm tra schema sẽ không phát hiện việc người xem đổi câu hỏi.

## Core · mỗi định nghĩa cần một nơi tra cứu

| Thuộc tính | `reach_both_v1` | `ordered_compare_v2` |
| --- | --- | --- |
| Hành động | Ước lượng mức quan tâm đồng thời | Xem luồng từ chi tiết sang so sánh |
| Đơn vị và mẫu | Phiên-ngày có A trong một shop | Cùng tập, cùng múi giờ máy chủ |
| Tử số | Có B bất kỳ | Tồn tại B sau A, loại thời điểm bằng nhau khỏi tử |
| Khi mẫu rỗng | Không xác định | Không xác định |
| Kiểm soát | Cùng cutoff và phiên bản dữ liệu | Thêm kiểm thứ tự, giờ trùng và ngoại lệ qua ngày |
| Giá trị ở [bộ dữ liệu SQL](../../../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) | 4/5 | 2/5 |

Giữ mã metric ổn định, tên hiển thị phân biệt, công thức, owner, diễn giải, phiên bản, lịch cập nhật, grain, phép tổng hợp, ngày có thể tính từ lịch sử và danh sách nơi sử dụng. Một **glossary** giúp tìm nghĩa thuật ngữ. **Lineage** cho biết bảng, cột và báo cáo nào có thể bị ảnh hưởng. **Quyền truy cập** cần thực thi tại nơi cấp và đọc dữ liệu.

## Ai xử lý điều gì?

| Bên phụ trách trong ví dụ | Quyết định | Bằng chứng bàn giao |
| --- | --- | --- |
| Product | Định nghĩa hành vi, thời hạn và hành động | Bản duyệt metric và trường hợp ngoại lệ |
| Chủ nguồn | Vòng đời event, sequence và thay đổi tracking | Schema phiên bản, tỷ lệ mất định danh, lịch đổi |
| DE | Tiếp nhận, lịch sử và khả năng khôi phục | Batch, quyền, tập ngày đủ dữ liệu và quy trình sửa |
| Analytics Engineer | Logic tính và quan hệ giữa mô hình | Model, test dữ liệu, kết quả so hai bản trên cùng nguồn |
| DA và BI | Diễn giải, bộ lọc, cách trình bày | Báo cáo mẫu, SQL thực tế, danh sách người dùng chịu ảnh hưởng |
| Người quản trị dữ liệu | Phạm vi dùng, lưu và thu hồi | Quyết định cấp quyền, thời hạn, nơi cần gỡ hoặc cập nhật |

Một người có thể kiêm nhiều vai trò. Phải xác định ai chốt được nghĩa khi hai nhóm bất đồng.

## Advanced · đổi định nghĩa không làm mất đường quay lại

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["Yêu cầu đổi định nghĩa"] --> B["Tra lineage và hỏi consumer ngoài catalog"]
  B --> C["Giữ v1 và dựng v2 tách biệt"]
  C --> D["So cùng batch, cùng phạm vi, cùng quyền"]
  D --> E{"Giải thích hết chênh lệch?"}
  E -->|Chưa| H["Giữ v1 và điều tra theo phiên"]
  E -->|Có| F["Duyệt nhãn và chuyển từng consumer"]
  F --> G["Kiểm cache, export, truy vấn và ngày ngừng v1"]
```

Ở ví dụ, S2 đảo thứ tự và S4 trùng giờ giải thích trọn chênh 2 phiên. Nếu bản mới mất thêm S6 ở mẫu, tạm dừng dù tỷ lệ trông hợp lý. Nếu dữ liệu cũ thiếu độ phân giải thời gian, để trống phần trước mốc có thể tính và chú thích đoạn đứt trên biểu đồ. Không nối v1 và v2 thành chuỗi xu hướng liên tục.

Khi chuyển consumer, ghim bộ `metric_version + release_id + semantic_version`. Nếu cần quay lại, khôi phục cả định nghĩa, dashboard và cache tương thích, xác nhận người dùng thực sự thấy bản cũ. Nếu hai định nghĩa đều phục vụ quyết định riêng, giữ cả hai với tên khác nhau.

## Phạm vi quyền và vòng đời

- Chỉ lấy định danh cần cho mục đích đã duyệt. Nếu chỉ cần đếm phiên thì tránh xuất địa chỉ email. Mã hóa hoặc băm ID còn có thể nối ngược qua bảng mapping, cần kiểm soát bảng đó.
- Kiểm bằng hai danh tính thử trong môi trường cô lập. Người đọc shop A không nhìn thấy shop B qua phép nối, drill-down, tải file hoặc cache. Kiểm luôn tổng sau lọc quyền. Không gửi hàng chi tiết vào log hoặc catalog tìm kiếm.
- Lập danh sách nơi chứa bản sao từ raw đến bản xuất. Khi gỡ quyền hoặc hết hạn lưu, xử lý theo chính sách tại từng nơi, kiểm tra đường phát lại không đưa dữ liệu đã loại trở lại. Đánh dấu khoảng lịch sử không còn tái tạo được.

Tham khảo [glossary của OpenMetadata](https://docs.open-metadata.org/latest/how-to-guides/data-governance/glossary), [roadmap quản trị dữ liệu](https://github.com/tunguyenn99/data-road-map-by-roles/tree/6ccc86c09001afc972b6c0979ed379e8baa5ca23/techstack/governance) và [OpenLineage, DataHub](README.md). Đọc tiếp [quy trình đưa truy vấn vào bản phát hành](../../../03_Orchestration_And_Deployment/03_CI_CD/manual/01_query_to_release.md).
