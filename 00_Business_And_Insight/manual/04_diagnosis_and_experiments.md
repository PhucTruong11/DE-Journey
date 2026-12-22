# 04 · Khi tỷ lệ chung giảm dù từng nhóm đều tăng

**Câu hỏi.** Có nên hoàn tác thay đổi ở màn hình thanh toán? Hãy kiểm tra việc ghi nhận, cơ cấu người dùng và độ bất định trước khi gán nguyên nhân. Các số dưới đây là minh họa độc lập với [ví dụ doanh số D14](03_metric_tree_and_unit_economics.md).

## Core · loại trừ lỗi đo trước

Cố định hai kỳ trọn vẹn cùng tuổi dữ liệu. Một phiên đủ điều kiện thuộc đúng một nhóm khách tại đầu phiên, một lần mua hợp lệ trong cửa sổ đã chốt là đủ để đánh dấu phiên mua. Chốt múi giờ và cách xử lý phiên qua ngày. Nếu chưa đủ thời gian theo dõi hoặc thiếu phân vùng sự kiện, hoãn kết luận. So tỷ lệ thiếu mã phiên, tỷ lệ đơn ghép được và phiên bản tracking theo ứng dụng.

| Nhóm | Phiên A | Có mua A | Tỷ lệ A | Phiên B | Có mua B | Tỷ lệ B |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Khách quay lại | 800 | 160 | 20% | 200 | 44 | 22% |
| Khách mới | 200 | 10 | 5% | 800 | 48 | 6% |
| Tổng | 1.000 | 170 | 17% | 1.000 | 92 | 9,2% |

Muốn đánh giá quảng cáo, cần thêm chiều nguồn truy cập độc lập. Định nghĩa khách quay lại dựa trên lịch sử **trước** lúc bắt đầu phiên. Phải tách nhóm chưa biết nếu thiếu ánh xạ.

- Tỷ lệ chung giảm **7,8 điểm phần trăm**. Mức thay đổi tương đối là `(9,2 − 17) / 17 ≈ −45,9%`.
- Giữ trọng số A, áp tỷ lệ B được `0,8 × 22% + 0,2 × 6% = 18,8%`. Với cơ cấu cũ, tỷ lệ tăng 1,8 điểm.
- Thay cơ cấu A bằng B ở tỷ lệ B làm giảm `9,2 − 18,8 = −9,6` điểm. Hai phần cộng lại đúng −7,8 điểm. Đây là một cách phân rã, chọn trọng số khác sẽ phân bổ tương tác khác.
- Nếu một nhóm mới chỉ có ở B, không có tỷ lệ A để so trực tiếp. Tách đóng góp của nhóm chưa so được, ghi tỷ trọng của phần so sánh được.

Đây là ví dụ đảo chiều khi gộp nhóm (nghịch lý Simpson). Đề xuất kiểm tra nguồn khách mới và thay đổi cách định danh trước. Số liệu chưa xác định tác động của giao diện.

## Phân phối, mùa vụ và bất thường

Cùng số trung bình 10 phút, tập `[10,10,10,10,10]` và `[1,1,1,1,46]` có trung vị 10 và 1 phút. Nếu cần kiểm soát đơn chậm, báo cả tỷ lệ quá hạn, số quan sát và nhóm chưa hoàn tất. Chỉ đo đơn đã xong sẽ bỏ qua các đơn kẹt lâu nhất.

| Dấu hiệu | Kiểm trước | Diễn giải có điều kiện |
| --- | --- | --- |
| Phiên hôm nay giảm | So cùng giờ, cùng thứ, lễ và mức hoàn tất nguồn | Ngày dở dang chưa so được với cả hôm qua |
| p95 tăng mạnh | Kiểm đơn vị, ngoại lệ, quy tắc nội suy và số mẫu | Tính lại từ quan sát hoặc bản tóm tắt hỗ trợ gộp. Trung bình p95 từng ngày không cho p95 tháng |
| Doanh số và số lần gửi email cùng tăng | Kiểm mùa bán hàng, chọn đối tượng và khuyến mãi đồng thời | Quan sát đồng biến chỉ tạo giả thuyết |
| Chỉ một nền tảng giảm | So thay đổi SDK, đồng ý tracking và đối soát backend | Thiếu quan sát có thể phụ thuộc nhóm, loại NULL có thể làm lệch kết quả |

## Advanced · thiết kế dữ liệu cho A/B

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  U["Tập đủ điều kiện trước thử nghiệm"] --> A["Gán ngẫu nhiên theo account"]
  A --> X["Ghi nhận lần hiển thị và phiên bản"]
  A --> J["Một dòng mỗi account đã gán"]
  X -.-> J
  O["Kết quả trong 7 ngày sau gán"] --> J
  J --> G{"Đủ cửa sổ và phân nhóm hợp lệ?"}
  G -->|Chưa| H["Điều tra mất log hoặc lỗi gán"]
  G -->|Đủ| M["Chênh lệch, bất định và chỉ số bảo vệ"]
```

1. Chốt trước giả thuyết, thay đổi tối thiểu đáng triển khai, tỷ lệ chia, thời lượng, mức sai lầm chấp nhận, cách xử lý nhiều metric và quy tắc dừng. Ví dụ một shop thử giảm thao tác checkout, dùng tỷ lệ account mua trong 7 ngày và theo dõi lỗi thanh toán.
2. Lưu `experiment_id × account_id` duy nhất trong một lần phân nhóm cố định, thêm biến thể, thời điểm gán và phiên bản. Nếu mỗi tenant có không gian ID riêng, thêm tenant. Một người được gán hai biến thể là lỗi cần tra.
3. Giữ cả account đã gán nhưng không mở màn hình khi ước lượng theo phân bổ ban đầu (intention-to-treat). Gộp nhiều lượt mua thành cờ 0/1 mỗi account. Chỉ gán 0 khi nguồn kết quả đủ qua cuối cửa sổ. Không dùng số lượt click như số người độc lập.
4. Với chia ngẫu nhiên độc lập 50/50, quan sát 6.000 và 4.000 thay vì kỳ vọng 5.000 mỗi bên cho `χ² = 1.000² / 5.000 + 1.000² / 5.000 = 400`, một bậc tự do. Điều tra lệch tỷ lệ mẫu (SRM) tại điểm gán, sau nối và sau lọc. Kiểm thiết kế có chia theo tầng hoặc đổi tỷ lệ giữa chừng trước khi chọn kỳ vọng.
5. Đóng tập sau 7 ngày cho từng account và thêm độ trễ nguồn theo hợp đồng. Corrections có hiệu lực trong kỳ làm thay đổi kết quả của account đó, cần phát hành phiên bản sửa kèm nguyên nhân.

**Ví dụ khác, tập đã qua kiểm tra.** A có 100/1.000, B có 120/1.000. Chênh lệch quan sát +2 điểm phần trăm. Với hai nhóm độc lập, cỡ mẫu đủ lớn, một lần phân tích cố định, sai số chuẩn xấp xỉ `√(0,10×0,90/1000 + 0,12×0,88/1000) = 0,01399`. Khoảng Wald 95% cho B trừ A xấp xỉ `0,02 ± 1,96 × 0,01399`, tức **−0,74 đến +4,74 điểm**. Khoảng chứa 0 và các giá trị có ý nghĩa kinh doanh. Chưa đủ cơ sở khẳng định cải thiện hoặc tương đương. Với biến cố hiếm, phân nhóm theo cụm hoặc xem kết quả nhiều lần, phải chọn phương pháp phù hợp thiết kế.

Đọc [SQL funnel và cohort](../../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) để thấy mẫu số thay đổi qua JOIN. Cơ sở đối chiếu gồm [Microsoft Research về SRM](https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/), [NIST về kiểm định độ phù hợp](https://www.itl.nist.gov/div898/handbook/eda/section3/eda35f.htm) và [so hai tỷ lệ](https://www.itl.nist.gov/div898/handbook/prc/section3/prc33.htm).

[Trình bày kết quả trên dashboard](../../05_System_Design_And_Ops/04_BI_And_Semantics/manual/01_dashboard_and_decisions.md) · [Chỉ mục nghiệp vụ](../README.md).
