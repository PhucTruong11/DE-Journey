# 03 · Từ mục tiêu kinh doanh đến cây KPI và hiệu quả từng khách hàng

**Quyết định minh họa.** Sáng thứ Hai, trưởng nhóm tăng trưởng phải chọn giữa tăng ngân sách thu hút khách mới và sửa bước thanh toán. Báo cáo chỉ cho biết doanh số thuần giảm 12%. Cần xác định phần giảm đến từ số đơn, giá trị đơn hay hoàn tiền trước khi đề xuất hành động.

## Chốt đơn vị và kỳ so sánh

Một shop, VND, hai kỳ A và B dài 28 ngày, mỗi kỳ có bốn lần mỗi thứ trong tuần, ngày theo `Asia/Ho_Chi_Minh`. Mỗi đơn hợp lệ được gắn về ngày đặt, loại đơn thử và hủy theo chính sách đã chốt. Chốt trạng thái và tổng tiền đã hoàn thành công của **mỗi đơn** tại tuổi 14 ngày, chỉ nhận các sự kiện trong `[đặt đơn, đặt đơn + 14 ngày)`. So hai kỳ sau khi nguồn xác nhận đủ qua mốc cuối. Lưu cả thời điểm biết thông tin để tái tạo bản cũ.

Chỉ số này tên `net_sales_d14`. [Báo cáo điều chỉnh đến hiện tại](02_business_domains.md) có thể tính cả khoản hoàn phát sinh 20 ngày sau mua. Hai báo cáo có thể cùng đúng và khác số. Đặt tên rõ trên biểu đồ.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  N["Doanh số thuần D14"] --> G["Tiền hàng sau giảm giá"]
  N --> R["Trừ tiền đã hoàn trong 14 ngày"]
  G --> O["Số đơn hợp lệ"]
  G --> A["Tiền hàng trung bình mỗi đơn"]
  O -.-> V["Phiên có thể theo dõi"]
  O -.-> C["Phiên có đơn và số đơn mỗi phiên mua"]
  O -.-> U["Đơn không ghép được với phiên"]
  R --> I["Số đơn được hoàn"]
  R --> M["Tiền hoàn trung bình mỗi đơn được hoàn"]
```

Đường liền chỉ các thành phần số học. Đường đứt cần thêm dữ liệu liên kết. Một phiên có thể tạo hai đơn và một đơn có thể không có phiên. Khi mỗi đơn ghép tối đa một phiên, số đơn bằng **số phiên mua × số đơn trung bình mỗi phiên mua + số đơn chưa ghép**. Với số phiên mua bằng 0, lấy số đơn ghép được trực tiếp. Đừng biến tỷ lệ phiên mua thành tỷ lệ đơn trên phiên.

## Tách chênh lệch và kiểm tra tổng

| Chỉ số giả lập | Kỳ A | Kỳ B | Quy tắc tổng hợp |
| --- | ---: | ---: | --- |
| Đơn | 100 | 80 | Một dòng mỗi shop × đơn đủ điều kiện |
| Tiền hàng trung bình mỗi đơn | 100.000 | 110.000 | Tổng tiền hàng chia tổng đơn |
| Tiền hàng | 10.000.000 | 8.800.000 | Cộng dòng hàng, tránh lặp vì payment |
| Tiền hoàn D14 | 500.000 | 440.000 | Một lần cho mỗi refund thành công |
| Thuần D14 | 9.500.000 | 8.360.000 | Tiền hàng trừ tiền hoàn |

Chọn quy ước thay **số đơn trước**, sau đó thay giá trị trung bình. Giữ cùng một thứ tự khi báo cáo nhiều kỳ.

1. Thay số đơn ở mức giá A làm giảm `(80 − 100) × 100.000 = −2.000.000`.
2. Thay giá trị trung bình trên 80 đơn làm tăng `80 × (110.000 − 100.000) = 800.000`.
3. Hoàn ít hơn làm tăng `500.000 − 440.000 = 60.000`.
4. Tổng thay đổi `−1.140.000`, khớp `8.360.000 − 9.500.000`. Chia cho 9.500.000 được −12%.

Đảo thứ tự sẽ phân bổ phần tương tác khác đi. Tiền hoàn cùng bằng 5% tiền hàng ở cả hai kỳ. Chưa có cơ sở khen chất lượng sản phẩm tốt lên từ việc giảm 60.000 tiền hoàn. Ưu tiên kiểm tra khả năng ghi nhận đơn và tỷ lệ mua theo kênh trước khi tăng chi.

## Từ tăng trưởng đến hiệu quả kinh tế

Ví dụ độc lập của một nhóm khách mới. Quy ước thu hút khách theo lần mua hợp lệ đầu tiên trong toàn lịch sử shop. Cần biết ngày bắt đầu lịch sử và cách nối định danh. Khi chỉ có 90 ngày gần nhất, đổi nhãn thành “lần đầu quan sát trong 90 ngày”. Nếu dùng nhiều kênh, chốt quy tắc phân bổ trước khi cộng chi phí.

| Câu hỏi | Số liệu và phép tính | Dữ liệu DE phải bảo vệ |
| --- | --- | --- |
| Mỗi khách mới tốn bao nhiêu? | Chi thu hút 3 triệu / 50 khách mới = CAC 60.000 VND | Phạm vi chi phí và cohort cùng chiến dịch, loại trùng khách, giữ khách chưa gắn kênh |
| Mỗi khách tạo được bao nhiêu trong 30 ngày? | Thuần 6 triệu trừ giá vốn ròng và phí biến đổi 3,5 triệu, chia 50 = 50.000 VND | Tổng hợp theo khách trước, tính cả người không quay lại, không trừ chi thu hút hai lần |
| Đã bù chi phí chưa? | Đóng góp sau chi thu hút = −10.000 mỗi khách tại D30 | Theo dõi đóng góp lũy kế trên **cùng 50 khách** đến D60, D90 |
| Nếu báo cáo quảng cáo đẹp thì sao? | Doanh số gán cho quảng cáo / chi quảng cáo là ROAS | Doanh số được gán, biên đóng góp và tác động tăng thêm trả lời ba câu khác nhau |

D30 chưa phải giá trị vòng đời (LTV). Dự phóng xa hơn cần giả định giữ chân, chi phí và cách xử lý cohort chưa đủ tuổi. Khi hai kênh cùng nhận công cho một đơn, so báo cáo phân bổ với [bridge phân bổ và tổng chuẩn](../../02_Data_Storage/03_Data_Warehouse/manual/02_shared_dimensions_and_history.md).

## Bàn giao từ nghiệp vụ tới người đọc báo cáo

- **Business** duyệt định nghĩa đơn, mốc D14, ngoại lệ và hành động nếu số liệu thiếu. Đặt chỉ số bảo vệ như tỷ lệ hoàn, chi phí trên khách và lỗi thanh toán.
- **DE** kiểm độ phủ đơn, line, refund và quyền ghép. Phát hiện sửa muộn bằng version nguồn, tính lại đơn cùng kỳ cũ và mới khi đổi kênh.
- **Analytics Engineering** lưu cả tử và mẫu trong mart, đối soát từng nhóm với ledger, ghi phiên bản metric. Chỉ trả tỷ lệ khi mẫu có nghĩa.
- **DA/BI** phân rã theo cùng kỳ, kiểm thay đổi cơ cấu, công bố giả thuyết cạnh bằng chứng. Ghi hạn đánh giá lại sau khi can thiệp.

Đọc tiếp [hiệu ứng cơ cấu và thử nghiệm](04_diagnosis_and_experiments.md) và [bàn giao cho dashboard](../../05_System_Design_And_Ops/04_BI_And_Semantics/manual/01_dashboard_and_decisions.md). Khung câu hỏi dựa trên nhóm [tư duy phân tích của Xóm Data](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/01_Data_Foundations/Analytical_Thinking). Các số và quy ước D14, D30 do bài này đặt ra.
