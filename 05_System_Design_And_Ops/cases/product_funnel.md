# Từ xem laptop đến so sánh · một quyết định đi qua cả pipeline

**Product muốn biết nên ưu tiên sửa nút so sánh hay kiểm tra cách ghi nhận sự kiện.** Tình huống mô phỏng lấy cảm hứng từ [ghi chú LapLapTech](laplaptech_pipeline.md). Phần dưới đề xuất cách đo, chưa xác nhận có các cột, quy tắc hoặc cơ chế phát hành này trong dự án. Không có dữ liệu đơn hàng để kết luận về doanh thu.

## 1. Chọn câu hỏi đúng với dữ liệu

| Câu hỏi | Cần có | Có thể kết luận |
| --- | --- | --- |
| Bao nhiêu phiên có quan tâm cả hai chức năng? | Cùng phiên-ngày có xem A và so sánh B | Mức tiếp cận đồng thời |
| Bao nhiêu phiên có B sau A? | Đồng hồ và quy tắc thứ tự đáng tin | Trình tự quan sát trên đồng hồ đã chọn |
| Có so sánh đúng chiếc vừa xem? | Mã máy A và tập mã tại B | Cần kiểm thành viên tập, không nhân phiên theo số máy |
| Đổi nút có làm tăng sử dụng? | Phân nhóm hợp lệ, hiển thị, hành vi và cửa sổ đủ | Cần thiết kế đo tác động |
| Có bán được nhiều hơn? | Đơn hợp lệ, hoàn tiền, liên kết được phép và thiết kế đánh giá | Chưa thể trả lời bằng clickstream riêng |

**Quy ước cho lần phân tích đầu.** Một shop, một ngày D theo `Asia/Ho_Chi_Minh`, nhận sự kiện theo khoảng nửa mở từ 00:00 D đến trước 00:00 D+1. Tính một lần cho mỗi phiên-ngày có A, kể cả khi B đã xuất hiện trước đó. Chỉ công nhận có B với giờ nhận lớn hơn giờ nhận A. Không khẳng định thứ tự thật trên thiết bị. Theo dõi số giờ trùng, đến trễ và thiếu mã phiên riêng. Chốt khi có bằng chứng nguồn đủ, muộn hơn hạn báo cáo thì ghi rõ kỳ đang bị giữ.

## 2. Qua từng lớp dữ liệu

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  C["Catalog theo phiên bản"] --> K["Một liên kết máy hợp lệ theo mốc đã chọn"]
  E["Event và thời điểm nhận"] --> R["Lô nhận có bằng chứng phạm vi"]
  R --> S["Chọn version theo ID và cách ly xung đột"]
  S --> F["Một dòng mỗi shop, phiên và ngày"]
  S --> I["Quan hệ event và laptop"]
  K --> I
  I --> T["Nhánh phân tích theo máy"]
  F --> M["Số phiên A, cả hai, B sau A"]
  M --> Q{"Đối soát và đọc thử"}
  Q -->|Đủ| P["Phát hành cùng định nghĩa"]
  Q -->|Thiếu| H["Giữ bản tốt và ghi độ cũ"]
  P --> D["Dashboard và quyết định Product"]
  T --> V{"Khớp catalog và bản phát hành?"}
  V -->|Đạt| D
  V -->|Lỗi| Z["Ẩn phần theo máy và báo lý do"]
```

Giữ nhánh theo máy độc lập với chỉ số toàn phiên. Nếu một lần so sánh có ba máy, bảng quan hệ có thể có ba dòng. Truy vấn cả site vẫn đếm một phiên. Nếu chỉ có catalog hiện tại, ghi rõ nhãn theo danh mục hiện tại. Không suy ra cấu hình lịch sử. Nhánh theo máy phải vượt kiểm tra riêng trước khi hiển thị cùng phiên bản.

| Bước | Một dòng và khóa | Bằng chứng cần bàn giao |
| --- | --- | --- |
| Nguồn → raw | Một lần nhận theo batch và vị trí nguồn, hoặc current nếu nguồn đích chỉ lưu bản mới | Quyền, biên trích, số sự kiện, phiên bản catalog, phạm vi còn replay được |
| Raw → chuẩn hóa | Shop × event sau chọn version | Mâu thuẫn cùng version, thiếu ID phiên, thời điểm nhận và thời điểm nạp |
| Chuẩn hóa → phiên | Shop × session × ngày nhận, nếu ID chỉ duy nhất theo thiết bị phải thêm phạm vi | Giờ A đầu, B bất kỳ, B sau A, cờ hòa thời gian, không lấy thứ tự ID thay thời gian |
| Phiên → mart | Shop × ngày × phân khúc duy nhất | Tử, mẫu, số bị loại, tỷ lệ không xác định khi mẫu rỗng |
| Mart → BI | Một bản được duyệt và cùng bộ lọc | ID phát hành, phiên bản công thức, mốc đủ, truy vấn và quyền thực tế |

## 3. Đối chiếu bằng sáu phiên

[Bộ SQL minh họa](../../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) có 11 sự kiện của 6 phiên. S5 chỉ có B, nên còn 5 phiên có A. Trong đó S1, S2, S3, S4 chạm cả hai. S1 và S3 có B sau A. S4 hòa thời gian. S6 chỉ có A.

- **Cùng mẫu, khác định nghĩa.** Reach cả hai là 4/5. B sau A là 2/5. Chênh 40 điểm phần trăm là do phép đo. Không kể câu chuyện “hôm nay giảm một nửa”.
- **Giả lập thiếu dữ liệu.** Nếu chưa nhận B thứ hai của S3, reach vẫn 4/5, thứ tự chỉ còn 1/5. Manifest yêu cầu 11 sự kiện nhưng mới có 10. Phải giữ kết quả kỳ này, tránh diễn giải thành hành vi xấu đi.
- **Phục hồi.** Khi B đến, tính lại S3 từ toàn bộ phiên, thay nhóm tương ứng rồi kiểm 11 ID duy nhất, 5 mẫu, 4 reach, 2 đúng thứ tự. Giao lại sự kiện cùng ID và nội dung vẫn cho kết quả cũ. Đổi ngày nhận của một event cần tính lại hai ngày.
- **Thiếu bằng chứng nguồn.** Nếu nguồn không cung cấp tổng độc lập, ghi rõ mức tin cậy, đối chiếu với hệ ghi log và tỷ lệ thiếu theo bản ứng dụng. Không tự tạo manifest từ chính 10 dòng rồi kết luận đủ.

## 4. Bàn giao và theo dõi

| Người nhận | Hành động | Điều kiện thay đổi quyết định |
| --- | --- | --- |
| DE | Kiểm độ phủ, độ lệch đồng hồ và cách tái tạo phiên | Thiếu nguồn thì phục hồi trước khi công bố |
| Analytics Engineer | Giữ hai định nghĩa và kiểm chênh theo session | Không chuyển dashboard nếu mất mẫu khi JOIN |
| DA/BI | So bản ứng dụng, nhóm máy, tỉ lệ trùng giờ và tỷ lệ phiên thiếu ID | Cần cùng phạm vi và cùng phiên bản khi so kỳ |
| Product | Xác minh có ghi nhận đủ lần nút hiển thị và thao tác | Khi đủ dữ liệu mới quyết định có thử nghiệm giao diện |

Đọc [kiểm tra trước phát hành](../../03_Orchestration_And_Deployment/03_CI_CD/manual/01_query_to_release.md), [cách trình bày](../04_BI_And_Semantics/manual/01_dashboard_and_decisions.md) và [điều kiện thiết kế A/B](../../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md). Nếu nguồn là GA4, xem [phương án xử lý bản xuất](../../02_Data_Storage/07_BigQuery/manual/01_event_export.md).
