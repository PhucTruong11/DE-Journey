# 02 · Dùng chung dimension, phân bổ nhiều chiều và sửa lịch sử

**Quyết định.** Marketing muốn doanh số theo chiến dịch. Kế toán muốn tổng thuần khớp đến đồng. Nhóm dữ liệu cần trả lời được cả “lúc đó báo cáo ghi gì?” và “với thông tin đã sửa, ngày đó thực tế thuộc kênh nào?”.

## Core · ma trận quy trình và chiều phân tích

Mỗi hàng là một quy trình với grain riêng. Mỗi cột là một chiều có ý nghĩa đã thống nhất. Dấu gạch ngang nghĩa là không có liên hệ trực tiếp theo hợp đồng ví dụ. Cần kiểm khóa, mức chi tiết và lịch trước khi so hai hàng.

| Quy trình | Ngày | Shop | Khách | Sản phẩm | Chiến dịch |
| --- | --- | --- | --- | --- | --- |
| Bán hàng, một line | Ngày đặt | Có | Theo đơn | SKU tại lúc đặt | Phân bổ qua đơn |
| Hoàn, một refund cho một line | Ngày hoàn và ngày đặt gốc | Có | Theo đơn gốc | SKU gốc | Theo quy tắc hoàn |
| Chi quảng cáo, một ngày × shop × chiến dịch × tiền tệ | Ngày chi | Có | — | — | Mã chuẩn |
| Tồn cuối ngày, một shop × kho × SKU | Ngày chốt | Có | — | SKU | — |

Cùng dimension ngày có thể đóng vai trò ngày đặt, hoàn hoặc chốt. Mã `campaign_id` của hai nền tảng phải có phạm vi hoặc được ánh xạ sang khóa chung. Khi so chi với thuần theo ngày, gộp từng fact về **shop × ngày đã chọn × chiến dịch × tiền tệ** rồi mới ghép, giữ cả chiến dịch có chi và chưa có đơn. Không gắn toàn bộ chi từng ngày cho từng khách.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  L["Line và hoàn đã đối chiếu"] --> O["Thuần theo đơn"]
  B["Bridge đơn và chiến dịch có trọng số"] --> A["Phân bổ theo quy tắc đã duyệt"]
  O --> A
  A --> F["Thuần theo ngày và chiến dịch"]
  C["Chi từ nhiều nền tảng"] --> G["Chi theo cùng bộ chiều"]
  F --> J["Ghép hai tập tổng hợp"]
  G --> J
  J --> V["Đối chiếu tổng và nhóm chưa gán"]
```

## Advanced · bridge nhiều-nhiều

Bộ số [bán lẻ](../../../00_Business_And_Insight/manual/02_business_domains.md) cho O1 thuần 130.000 VND và O2 thuần 80.000 VND. O1 chạm cả C1 và C2. Nếu gán toàn bộ tiền cho mỗi lượt chạm rồi giữ O2, tổng thành 340.000. Có thể báo “doanh số có liên quan” cho từng chiến dịch, nhưng chỉ cộng toàn hệ thống sau khi xử lý giao nhau.

Quy ước minh họa phân bổ 60% và 40%, O2 vào nhóm chưa gán. Giữ `rule_version` và thời gian hiệu lực của mapping. Trọng số là quy ước báo cáo, chưa đo tác động tăng thêm. Trước khi JOIN phải kiểm từng đơn có đủ mapping, không trùng cặp, không có trọng số NULL hoặc âm, tổng bằng 10.000 điểm cơ bản.

```sql
WITH orders(order_id, net_vnd) AS (
  VALUES ('O1', 130000), ('O2', 80000)
), bridge(order_id, campaign, weight_bp) AS (
  VALUES ('O1', 'C1', 6000), ('O1', 'C2', 4000), ('O2', 'UNKNOWN', 10000)
), allocated AS (
  SELECT b.campaign, CAST(o.net_vnd AS BIGINT) * b.weight_bp AS vnd_bp
  FROM orders AS o JOIN bridge AS b ON o.order_id = b.order_id
)
SELECT campaign, SUM(vnd_bp) AS amount_in_vnd_bp
FROM allocated GROUP BY campaign ORDER BY campaign
```

Ví dụ SQL cho một shop và một phiên bản quy tắc. Kết quả theo **VND × điểm cơ bản** là 780.000.000, 520.000.000 và 800.000.000. Chia 10.000 khi trình bày cho C1 = 78.000 VND, C2 = 52.000 VND, UNKNOWN = 80.000 VND. Tổng = 210.000 VND kể cả nhóm chưa gán. Giới hạn số nguyên phải đủ cho phép nhân trước tổng hợp.

Nếu cần tiền nguyên trên từng dòng, 1 đồng chia đôi không thể làm tròn độc lập. Với khoản dương, lấy phần nguyên mỗi dòng rồi phát phần dư theo phần lẻ giảm dần, hòa thì chọn mã chiến dịch tăng dần. Với hoàn âm, phân bổ trị tuyệt đối rồi trả dấu theo chính sách đã duyệt. Nếu cần đảo đúng khoản gốc, lưu chi tiết phân bổ ban đầu. So tổng theo **từng đơn** trước khi so toàn ngày.

## Advanced · hai trục thời gian

Một đơn bán ngày 20. Ngày 25 mới nhận đính chính rằng từ ngày 18 khách thuộc nhóm Pro thay vì Basic. Lưu thời gian nghiệp vụ `valid` và thời gian hệ thống biết `recorded`. Cả hai là khoảng nửa mở, ở đây biên là 00:00 giờ Việt Nam trong cùng tháng. ∞ nghĩa là chưa có mốc kết thúc.

| Khách | Nhóm | Có hiệu lực | Được hệ thống tin trong |
| --- | --- | --- | --- |
| K1 | Basic | [01, ∞) | [01, 25) |
| K1 | Basic | [01, 18) | [25, ∞) |
| K1 | Pro | [18, ∞) | [25, ∞) |

- Báo cáo ngày 22 cho đơn ngày 20 chọn dòng 1. Chạy lại với ngày biết 26 chọn dòng 3. Đơn ngày 17 nhìn từ 26 vẫn chọn dòng 2.
- Lọc `recorded_from <= as_of < recorded_to` và `valid_from <= sold_at < valid_to` theo nghĩa toán học. Trong SQL tách mỗi khoảng thành hai điều kiện và xử lý biên mở NULL. Phải có đúng một dòng khớp trong phạm vi tenant với mỗi đơn đủ điều kiện. Kiểm chồng hiệu lực **tại cùng thời điểm biết**.
- Nếu fact lưu khóa thay thế đã chốt, đổi dimension đơn thuần có thể chưa sửa phân nhóm cũ. Tìm các đơn trong khoảng bị sửa, dựng lại quan hệ và mart ở cả nhóm cũ lẫn mới. So tổng toàn shop không đổi và delta hai nhóm triệt tiêu. Lưu release ban đầu theo quyền lưu giữ.
- Nếu chỉ cần nhãn hiện tại, một bản current có thể đủ. Nếu cần biết nhãn có hiệu lực và không cần tái hiện cách từng báo cáo cũ hiểu lịch sử, có thể giữ SCD2 theo hiệu lực. Hai trục thêm chi phí sửa khoảng và kiểm soát lịch sử.

Xem [mô hình theo câu hỏi](01_modeling_for_questions.md), [snapshot dbt](../../../04_Data_Processing/01_dbt/manual/04_snapshots_and_testing_system.md) và [đổi định nghĩa chỉ số](../../../05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/01_governance_and_metric_changes.md). Tham khảo Kimball về [bus matrix](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/enterprise-data-warehouse-bus-matrix/), [conformed dimensions](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/conformed-dimension/), [bridge](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/multivalued-dimension-bridge-table/) và Martin Fowler về [bitemporal history](https://martinfowler.com/articles/bitemporal-history.html).
