# 02 · Bán lẻ, thuê bao và giao vận cần ba mô hình khác nhau

Một dashboard “theo ngày” có thể cần ba loại bảng khác nhau. Đơn hàng ghi nhận giao dịch, thuê bao cần biết trạng thái tại một thời điểm, giao vận cần theo dõi một quy trình kéo dài nhiều ngày. Chốt **khi nào một dòng xuất hiện và khi nào dòng đó thay đổi** trước khi chọn công cụ.

Khi bắt đầu ở doanh nghiệp mới, xem [cách tìm hiểu quy trình thực tế](05_domain_discovery.md) và [cùng giao dịch qua góc nhìn hai công ty](../cases/same_data_different_decisions.md).

## Phỏng vấn người dùng dữ liệu

Giả sử trưởng kênh web nói “doanh thu giảm, xem lại pipeline”. Hỏi lần lượt ai sẽ thay đổi quyết định, vào giờ nào, so với mốc nào, trường hợp nào phải hoãn và ai xác nhận số chuẩn. Nếu hành động là đổi ngân sách quảng cáo sáng mai, cần tách lượng đơn, giá trị đơn và hoàn tiền. Nếu hành động là phát hiện đơn bị kẹt trong 5 phút, báo cáo doanh thu theo ngày trả lời nhầm câu hỏi.

| Phần phải chốt | Ví dụ bán lẻ | Nếu bỏ qua |
| --- | --- | --- |
| Đối tượng và ngoại lệ | Đơn hợp lệ của một shop, loại đơn thử, tiền VND nguyên | Trộn đơn thử hoặc cộng khác đơn vị |
| Thời gian | Ngày đặt đơn ở Asia/Ho_Chi_Minh, khoảng từ 00:00 đến trước 00:00 hôm sau | Một order có thể rơi sang ngày khác |
| As-of | Mọi nguồn đã xác nhận đủ đến mốc T, lưu thời gian nhận riêng | Nhầm dữ liệu đến trễ với doanh thu giảm |
| Chủ sở hữu | Sales duyệt định nghĩa, Payments duyệt trạng thái refund, DE chịu trách nhiệm đối soát | Không ai quyết định khi hai nguồn bất đồng |
| Hành động | Hoãn phân bổ nếu thiếu nguồn, phân tích theo kênh khi đã đủ | Ra quyết định từ một bản phát hành dở dang |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["Quyết định và thời hạn"] --> B{"Đang đo gì?"}
  B -->|Giao dịch| C["Một dòng cho mỗi line hoặc refund"]
  B -->|Trạng thái| D["Một tài khoản tại cuối kỳ"]
  B -->|Quy trình| E["Một kiện với các mốc xử lý"]
  C --> F["Đối soát trong cùng phạm vi và as-of"]
  D --> F
  E --> F
  F --> G{"Đủ bằng chứng?"}
  G -->|Có| H["Công bố kèm phiên bản và giới hạn diễn giải"]
  G -->|Chưa| I["Giữ bản trước và ghi lý do"]
```

## Bán lẻ · Vì sao doanh thu thuần của web giảm?

Dùng đúng [bộ số của chương 10](../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md). Ngày 20, O1/web gồm L1 100.000 và L2 50.000. Ngày 21, O2/app có L3 80.000. R1 hoàn thành ngày 27, trả 20.000 cho L1, được giao hai lần cùng phiên bản. Tính theo ngày đặt đơn.

1. Giữ hai lần nhận ở raw. Kiểm tra hai payload cùng phiên bản có cùng nội dung. Một refund hợp lệ tạo một khoản giảm.
2. Gom refund theo line trước khi nối, rồi tính lại cả O1. Kết quả web là 130.000, app là 80.000, tổng 210.000 VND. Đối chiếu độc lập với 230.000 tiền hàng trừ 20.000 hoàn thành công.
3. So **hai bản của cùng ngày 20** thấy web giảm 13,33% so với bản 150.000. Đây là điều chỉnh do hoàn tiền. Chưa có bằng chứng lượng đơn mới giảm hay quảng cáo kém hiệu quả. Nếu cần đánh giá chiến dịch, so các cohort cùng tuổi, cùng phạm vi tracking và cùng quy tắc ghi nhận refund.

Thiếu L2 sẽ cho 160.000 toàn shop. Cả hai số 160.000 và 210.000 đều có thể qua kiểm tra kiểu dữ liệu và khóa. Hợp đồng còn cần số line, tập ID, tổng nguồn theo kênh và phiên bản input. Không bù thiếu bằng số 0.

## SaaS · Bao nhiêu tài khoản đầu tháng còn trả phí?

Trưởng nhóm giữ chân khách hàng muốn chọn cohort để gọi lại. Quy ước minh họa lấy hai ảnh chụp tại 00:00 ngày 01/11 và 01/12 theo giờ Việt Nam. Khoảng hiệu lực là `[valid_from, valid_to)`, một gói hết hạn đúng 01/12 lúc 00:00 đã rời tập cuối kỳ. Một tài khoản có thể có nhiều gói, chỉ cần một gói trả phí còn hiệu lực. Gói thử không thuộc mẫu.

| Tài khoản | Đầu tháng | Cuối kỳ | Trong tử số? |
| --- | --- | --- | --- |
| A | 2 gói | 1 gói | Có, tính một lần |
| B | 1 gói | 0 gói | Không |
| C | 1 gói | 1 gói | Có |
| D | 0 gói | 1 gói | Không, khách mới |

Tạo tập đầu kỳ {A, B, C}, cuối kỳ {A, C, D}. Giao hai tập là {A, C}. **Retention theo tài khoản = 2/3 = 66,7%**. Lấy số cuối chia số đầu sẽ ra 100% và che mất B. Nếu mẫu đầu rỗng, báo không xác định. Đây là retention theo hai mốc, tài khoản rời rồi quay lại giữa kỳ vẫn có thể được tính.

Lưu lịch sử theo subscription và phiên bản hiệu lực, kiểm tra khoảng chồng nhau trong cùng subscription, sau đó tạo snapshot duy nhất theo account × mốc. Nếu nhận muộn bản hủy của C có hiệu lực trước 01/12, tính lại snapshot và mọi cohort tham chiếu nó. Nếu nguồn cuối kỳ chỉ gửi A, D trong khi ledger đòi ba account, **giữ bản trước**. Không tự kết luận C đã rời đi.

Nếu muốn dùng tập tài khoản rời đi để hỗ trợ chăm sóc khách hàng, xem [Reverse ETL về CRM và kiểm tra lại quyền trước khi ghi](../../05_System_Design_And_Ops/manual/01_reference_architectures.md).

## Giao vận · Tuyến nào cần điều thêm xe?

Trưởng ca cần tỷ lệ giao đúng hẹn của các kiện có hạn giao trong ngày D. Đóng mẫu tại 00:00 hôm sau theo giờ Việt Nam, loại kiện hủy hợp lệ trước hạn theo quy ước. Khóa là nhà vận chuyển × mã kiện. Giữ deadline đã cam kết, không thay bằng deadline được gia hạn sau khi trễ.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  P["Lịch hẹn theo kiện"] --> K["Tập kiện đến hạn"]
  S["Các lần quét"] --> V["Loại trùng và chọn lần giao thành công đầu tiên"]
  K --> J["LEFT JOIN theo kiện"]
  V --> J
  J --> M["Đúng hẹn / trễ / chưa giao"]
  M --> R["Tổng theo tuyến và ngày hẹn"]
```

Ba kiện P1, P2, P3 đều hẹn 17:00. P1 giao 16:55, P2 giao 17:10, P3 chưa có lần giao thành công. Với nguồn quét đã đủ đến mốc chốt, tỷ lệ là **1/3 = 33,3%**. INNER JOIN bỏ P3 cho 1/2. Nếu manifest thiếu phân vùng quét, chưa thể phân biệt chưa giao và chưa nhận dữ liệu. Giữ kết quả cũ, lấy lại phân vùng thiếu trước khi điều xe.

Bảng trạng thái một dòng mỗi kiện lưu các mốc nhận, phân loại và giao. Event log riêng lưu từng lần thử để điều tra. Khi có sửa tuyến, tính lại cả nhóm cũ lẫn nhóm mới. Để tìm nguyên nhân, phân rã thời gian chờ tại kho và thời gian trên đường theo tuyến. Ba kiện chỉ đủ minh họa cách tính.

Đối chiếu [SQL tính retention](../../01_Foundation/02_SQL/manual/06_sql_case_and_reconciliation.md), [kiểm định mẫu số bằng dbt](../../04_Data_Processing/01_dbt/manual/06_sales_elt_case.md) và [Airflow retry qua nửa đêm](../../03_Orchestration_And_Deployment/01_Airflow/manual/05_elt_case.md).

## Ma trận dùng chung giữa các domain

| Quy trình | Grain gốc | Lịch dùng | Được cộng thế nào? |
| --- | --- | --- | --- |
| Bán hàng | Shop × line | Ngày đặt đơn | Cộng tiền cùng currency sau khi xử lý refund |
| Thuê bao | Account × mốc | Mốc chụp | Đếm theo mốc, không cộng số dư qua các mốc |
| Giao vận | Carrier × kiện | Ngày hẹn | Cộng tử và mẫu trước khi tính lại tỷ lệ |

Mã khách của shop, account SaaS và người nhận hàng thuộc ba không gian định danh. Nếu cần ghép, phải có bảng ánh xạ được phép sử dụng, thời gian hiệu lực và tỷ lệ không khớp. Không suy ra cùng một người từ tên giống nhau.

Đọc tiếp [chọn kiến trúc theo giới hạn](../../05_System_Design_And_Ops/manual/03_design_review.md). Các số và chính sách trong bài là ví dụ. Cơ sở mô hình hóa đối chiếu ngày 14/12/2026 theo [quy trình thiết kế của Kimball](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/four-4-step-design-process/), [grain](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/grain/), [periodic snapshot](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/periodic-snapshot-fact-table/) và [accumulating snapshot](https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/accumulating-snapshot-fact-table/).

[Tiếp theo · phân rã doanh số, CAC và đóng góp D30](03_metric_tree_and_unit_economics.md) · [Chỉ mục nghiệp vụ](../README.md).
