# 01 · Từ mart đến một trang ra quyết định

Một biểu đồ cần trả lời được **ai sẽ làm gì khác đi sau khi xem**. Với [case so sánh laptop](../../cases/product_funnel.md), Product đang cân nhắc đổi vị trí nút. Người vận hành cần biết báo cáo có đáng tin. Hai nhóm này cần hai mức chi tiết.

## Core · mẫu trang cho Product

> **2 trong 5 phiên có bước so sánh sau khi xem chi tiết.** Nếu chỉ yêu cầu có cả hai sự kiện, kết quả là 4 trong 5. Một phiên xảy ra theo chiều ngược và một phiên có hai mốc thời gian bằng nhau. Cần kiểm cách ghi nhận thứ tự trước khi đánh giá giao diện.

| Vị trí | Người xem cần biết | Cách thể hiện |
| --- | --- | --- |
| Đầu trang | Đây là kỳ nào, dữ liệu đã đủ chưa? | Ngày kinh doanh, múi giờ, mốc đủ, định nghĩa và trạng thái tạm hoặc đã duyệt |
| Số chính | Bao nhiêu phiên làm B sau A? | Ghi 2/5 cạnh 40%. Nếu mẫu 0 thì ghi “không có phiên đủ điều kiện” |
| So sánh | Vì sao hai số khác nhau? | Hai thanh ngang chung gốc 0 với nhãn “có cả hai” và “B sau A” |
| Giải thích | Phiên còn lại thuộc loại nào? | 2 đúng thứ tự, 1 đảo, 1 hòa, 1 thiếu B trong bộ số này |
| Quyết định | Cần thêm bằng chứng gì? | Chủ tracking kiểm đồng hồ và ghi nhận lần hiển thị, Product xem lại sau kỳ đủ tiếp theo |

Khi một phiên có nhiều cặp A, B, chốt thứ tự ưu tiên cho **nhóm loại trừ nhau**. Ví dụ xếp phiên có cặp hợp lệ trước, sau đó phiên chỉ hòa hoặc có hòa nhưng không có cặp hợp lệ, rồi phiên chỉ có B trước A, cuối cùng thiếu B. Nếu dùng cờ độc lập để điều tra, một phiên có thể có nhiều cờ. Không cộng chúng thành phễu.

## Chọn biểu đồ theo phép so sánh

| Câu hỏi | Biểu diễn | Sai lệch dễ tạo |
| --- | --- | --- |
| Giảm ở ngày nào? | Đường theo thời gian, chú thích thay đổi tracking và ngày thiếu | Nối qua ngày mất nguồn khiến đường có vẻ liên tục |
| Nhóm nào đóng góp nhiều nhất? | Thanh sắp theo đóng góp tuyệt đối, ghi cả quy mô | Kênh 1/1 trông vượt trội nếu chỉ hiển thị % |
| Tập khách mới và quay lại khác nhau ra sao? | Hai đường hoặc các biểu đồ nhỏ cùng thang đo và tổng có trọng số | Tổng thay đổi do [cơ cấu](../../../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md) |
| Cohort nào còn quay lại? | Hàng là ngày bắt đầu, cột là tuổi, ghi số đủ điều kiện | Tô ô chưa đủ tuổi giống 0% |
| Thời gian xử lý lệch ra sao? | Phân phối và các phân vị, kèm số đang chờ | Chỉ dùng trung bình hoặc loại những lần chưa hoàn tất |

Dùng nhãn trực tiếp và ký hiệu đi kèm màu. Đồ thị đường khi phóng trục phải ghi rõ thang. Giữ cùng đơn vị, bộ lọc và mẫu số. Khi có quá nhiều nhóm, gom “khác” theo quy tắc cố định, vẫn cho phép đối chiếu tổng.

## Advanced · hợp đồng giữa mart và lớp ngữ nghĩa

- Lưu `ordered_n` và `eligible_n` theo nhóm **rời nhau**. Tỷ lệ là tổng tử chia tổng mẫu trên cùng phạm vi. Hai nhóm 2/5 và 1/1 cho 3/6 = 50%, trung bình hai tỷ lệ ra 70%. Nếu một phiên thuộc nhiều sản phẩm, quay lại bảng phiên để đếm ở phạm vi cần xem.
- Tách lọc **trước** khi xác định phiên và lọc trên kết quả **sau** khi dựng phiên. Chỉ lấy event B trước khi dựng sẽ xóa cả dấu vết A. Lọc sản phẩm tại B có thể đổi mẫu thành chỉ những phiên đã so sánh.
- Giữ điểm truy vết gồm metric ID, release, SQL đã chạy, quyền, bộ lọc, timezone và ngày làm mới cache. Kiểm trang tổng, drill-down và bản xuất với cùng quyền. Nếu bản cũ vẫn được phục vụ, hiển thị đúng ngày bản đó và lý do kỳ mới bị giữ.
- Phản hồi từ người xem phải quay về đúng owner. Mẫu sai chuyển cho người quản lý định nghĩa và mô hình, nguồn thiếu chuyển DE, hướng hành động chuyển Product. Sau can thiệp dùng lại đúng metric và khoảng đo đã chốt.

Đối chiếu [Looker và semantic model](README.md), [kiểm soát thay đổi metric](../../02_Lineage_And_Catalog/manual/01_governance_and_metric_changes.md), [nguyên tắc dashboard của Microsoft](https://learn.microsoft.com/en-us/power-bi/create-reports/service-dashboards-design-tips) và [nhóm trực quan hóa của Xóm Data](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/03_Data_Visualization).
