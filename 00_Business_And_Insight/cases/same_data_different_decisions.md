# Cùng dữ liệu, khác quyết định · cửa hàng, sàn, khách sạn và SaaS

Ba cặp dưới đây tách **quy tắc đã công bố của doanh nghiệp** khỏi **bộ số và kiến trúc minh họa**. Các tên bảng, thời gian, mức phí và phương án công nghệ là giả định riêng. Không suy ra stack nội bộ từ tài liệu định nghĩa KPI.

## 1. Chủ cửa hàng và sàn cùng thấy giá trị hàng hóa tăng

[Shopify giải thích báo cáo bán hàng](https://help.shopify.com/en/manual/reports-and-analytics/shopify-reports/report-types/default-reports/sales-report) theo các thành phần bán gộp, giảm giá và đảo giao dịch. Báo cáo ghi nhận khoản đảo vào ngày xử lý. Trong [báo cáo quý II/2026 của Etsy](https://investors.etsy.com/sec-filings/all-sec-filings/content/0001370637-26-000080/etsy-20260630.htm), GMS loại phí giao hàng và trừ hoàn tiền. Etsy phân biệt giá trị hàng hóa trên sàn với doanh thu của sàn.

**Tình huống giả lập.** Một shop bán trên một sàn. Cả hai nhìn cùng đơn đã trừ giảm giá và hoàn hợp lệ, cùng tuổi cohort 30 ngày. Không tính thuế và phí vận chuyển. Đơn vị triệu VND. Sàn chỉ thu phí theo tỷ lệ trên giá trị hàng giữ lại sau hoàn. Không có nguồn thu khác trong ví dụ.

| Thành phần | Kỳ A | Kỳ B |
| --- | ---: | ---: |
| Giá trị hàng giữ lại | 100 | 120 |
| Tỷ lệ phí theo hợp đồng | 10% | 6% |
| Phí sàn được hưởng | 10 | 7,2 |
| Giá vốn hàng giữ lại của shop | 70 | 86 |
| Chi phí biến đổi khác của shop | 8 | 10 |
| Đóng góp của shop sau các khoản trên | 12 | 16,8 |

- **Shop** có đóng góp tăng 4,8 triệu, tương đương 40%. Trước khi nhập thêm, kiểm mặt hàng nào tạo phần tăng và còn hàng bao lâu. Nếu mức phí ưu đãi hết hạn, cần tính lại.
- **Sàn** có phí giảm 2,8 triệu, tương đương 28%, dù giá trị hàng tăng 20%. Nếu giữ tỷ lệ cũ, lượng hàng kỳ B mang lại thêm 2 triệu phí. Đổi tỷ lệ trên nền 120 triệu làm mất 4,8 triệu. Tổng hai phần là −2,8 triệu.
- **Giới hạn** là chưa biết lượng hàng kỳ B nếu giữ phí 10%. Muốn đánh giá giảm phí có đáng tiếp tục, cần nhóm so sánh và chi phí phục vụ. Phép phân rã số học chưa đo tác động của ưu đãi.

### Cùng một refund, hai lịch hợp lệ

Đơn O1 mua 150.000 VND ngày 20/05, hoàn thành công 20.000 ngày 27/05. Tất cả mốc dùng giờ Việt Nam. Đội theo dõi hoạt động cần hai dòng +150.000 và −20.000 theo ngày phát sinh. Đội phân tích chất lượng đơn cần 130.000 thuộc ngày mua sau khi cập nhật. Kỳ chỉ gồm ngày 20 có thể khác nhau. Nếu bao trọn cả hai mốc với cùng phạm vi và bản dữ liệu, tổng hai cách phải khớp.

```sql
WITH receipts(shop, event_id, revision, order_id, order_day, posted_day, amount) AS (
  VALUES
    ('S','sale1',1,'O1',DATE '2026-05-20',DATE '2026-05-20',150000),
    ('S','ref1', 1,'O1',DATE '2026-05-20',DATE '2026-05-27',-20000),
    ('S','ref1', 1,'O1',DATE '2026-05-20',DATE '2026-05-27',-20000)
), copies AS (
  SELECT DISTINCT * FROM receipts
), conflicts AS (
  SELECT shop, event_id, revision
  FROM copies
  GROUP BY shop, event_id, revision
  HAVING COUNT(*) > 1
), latest AS (
  SELECT *, ROW_NUMBER() OVER (
    PARTITION BY shop, event_id ORDER BY revision DESC
  ) AS rn
  FROM copies
  WHERE NOT EXISTS (SELECT 1 FROM conflicts)
), facts AS (
  SELECT shop, order_day, posted_day, amount FROM latest WHERE rn = 1
), reports AS (
  SELECT 'activity' AS report, shop, posted_day AS day_key, SUM(amount) AS net
  FROM facts GROUP BY shop, posted_day
  UNION ALL
  SELECT 'cohort' AS report, shop, order_day AS day_key, SUM(amount) AS net
  FROM facts GROUP BY shop, order_day
)
SELECT * FROM reports ORDER BY report, shop, day_key
```

SQL tự chứa cho DuckDB, giả định mỗi revision thay toàn bộ sự kiện, chỉ gồm giao dịch đã chốt. Nếu hai payload khác nhau cùng `shop × event_id × revision`, CTE `conflicts` chặn cả lô và truy vấn trả rỗng. Trong pipeline, kiểm trực tiếp `SELECT * FROM conflicts` bằng cách thay câu SELECT cuối, báo lỗi nếu có dòng và giữ bản công bố cũ. Kết quả rỗng tự nó không chứng minh kỳ không có giao dịch. `DISTINCT` ở đây chỉ gỡ bản sao giống hệt. Không cộng hai báo cáo với nhau. Nếu ref1 được sửa thành −30.000, tính lại cả ngày hoạt động 27 và cohort 20 để tổng từng báo cáo còn 120.000.

**Hệ quả thiết kế.** Shop cần giá vốn theo dòng và số lượng trả có thể nhập lại kho. Sàn cần hợp đồng phí hiệu lực khi phát sinh giao dịch, ledger phí và quy tắc hoàn phí. Ghép theo tỷ lệ hiện hành sẽ viết lại lịch sử. Giữ sự kiện chung rồi tách mart và quyền đọc. Xem [dimension theo thời gian](../../02_Data_Storage/03_Data_Warehouse/manual/02_shared_dimensions_and_history.md).

## 2. Nền tảng đặt phòng và quản lý khách sạn

Trong [Form 10-K năm 2024 của Airbnb](https://www.sec.gov/Archives/edgar/data/1559720/000155972025000010/abnb-20241231.htm), chỉ số Nights and Experiences Booked phản ánh cả hủy và thay đổi phát sinh trong kỳ. Ở phía khách sạn, [STR định nghĩa công suất và giá phòng bình quân](https://www.costar.com/products/str-benchmark/resources/glossary) theo số phòng bán, số phòng sẵn có và doanh thu phòng.

Một khách đặt **một phòng** ngày 28/05, ở từ 10/06 tới trước 13/06. Ngày 02/06 khách bỏ đêm cuối. Hai đêm còn lại thực tế được bán và sử dụng. Chỉ xét lưu trú trong ví dụ, theo lịch địa phương của khách sạn.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  B["B1 · đặt 3 đêm ngày 28/05"] --> A["Sửa còn 2 đêm ngày 02/06"]
  B --> E["Hoạt động tháng 5 cộng 3"]
  A --> F["Hoạt động tháng 6 trừ 1"]
  A --> N["Lịch lưu trú của B1 sau sửa"]
  N --> X["10/06 · 1 phòng"]
  N --> Y["11/06 · 1 phòng"]
  N --> Z["12/06 · giải phóng 1 phòng"]
```

**Nền tảng** có biến động ròng −1 đêm tháng 6 từ B1. **Khách sạn** có 2 đêm bán trong tháng 6 từ chính B1. Đội phân tích thu hút khách có thể quy cả 2 đêm còn lại về cohort tháng 5. Cả ba đều đúng với câu hỏi tương ứng.

Giả sử khách sạn có 10 phòng sẵn bán mỗi đêm 10 và 11/06. Các khách khác đã mua tổng cộng 14 phòng-đêm. Công suất hai đêm là `(14 + 2) / (10 + 10) = 80%`. Chỉ riêng dữ liệu nền tảng thiếu các kênh khác lẫn năng lực cung ứng, nên không thể tính công suất khách sạn từ đó.

**Hệ quả thiết kế.** Giữ thay đổi booking theo ID và revision để tính chênh lệch. Tách khoảng ở thành từng đêm với biên trả phòng mở. Mỗi sửa đổi xét hợp các đêm cũ và mới để dọn đêm 12/06. Nối tồn phòng theo khách sạn × hạng phòng × đêm sau khi gom booking cùng grain. Nếu snapshot chỉ là dự kiến ở, ghi rõ “đã đặt tại T”, chờ dữ liệu thực tế trước khi gọi là đã bán.

Kiểm bảo toàn bằng `+3 − 1 = 2` đêm trên toàn lịch sử của B1. Không bắt tổng biến động tháng 6 bằng số phòng-đêm sử dụng tháng 6. Khi cần quyết định bán vượt, đọc [case xác suất hủy](../../06_AI_ML_For_DE/cases/01_platform_comparison.md).

## 3. SaaS bán theo gói và đội phụ trách sử dụng sản phẩm

[Stripe Billing](https://docs.stripe.com/billing/subscriptions/analytics) mô tả riêng số khách trả phí và giá trị thuê bao quy về tháng (MRR). Trước khi dùng, chốt gói đủ điều kiện, giảm giá, quá hạn và cách xử lý phí theo mức sử dụng. Ví dụ chỉ dùng gói cố định đã quy tháng, không có thay đổi tỷ giá.

| Account | MRR đầu kỳ | MRR cuối kỳ | Đã thực hiện thao tác chính tuần cuối? |
| --- | ---: | ---: | --- |
| A | 60 | 100 | Có |
| B | 30 | 0 | Không |
| C | 10 | 10 | Không |
| D | 0 | 20 | Có |

- **Giữ khách theo account** là 2/3. B rời đi, D là khách mới. Tổng số account trả phí vẫn là 3.
- **Giữ giá trị ròng của tập cũ (NRR)** là `(100 + 0 + 10) / 100 = 110%`. A mở rộng đủ bù B. Không đưa D vào tử số.
- **Giữ giá trị trước mở rộng (GRR)** theo quy ước chặn từng account ở giá trị đầu kỳ là `(60 + 0 + 10) / 100 = 70%`. Chênh 40 điểm phần trăm với NRR đến từ A.
- **Sử dụng sản phẩm** có 2/3 account cuối kỳ hoạt động, gồm A và D. C vẫn trả phí nhưng không phát sinh thao tác đã chọn. Kiểm nguồn tracking, chu kỳ công việc và số ghế trước khi xem C là khách có nguy cơ rời đi.

Hai tỷ lệ cùng 2/3 nhưng khác cả mẫu lẫn người cần liên hệ. Đội giữ khách điều tra lý do B rời đi. Đội triển khai sản phẩm xác minh C có gặp vướng mắc. Đội kinh doanh kiểm mức phụ thuộc vào A. Khi chuyển sang mô hình thuần tính theo lượt dùng, cần thêm sổ sự kiện tính phí, đơn vị đo, hạn chốt và cách sửa số dùng. Không bê nguyên định nghĩa MRR của gói cố định sang.

**Hệ quả thiết kế.** Dựng ảnh chụp thuê bao ở hai mốc, ánh xạ user sang account theo hiệu lực lúc dùng, gom hoạt động về account trước khi JOIN. Kiểm `MRR cuối = 100 + 40 − 30 + 20 = 130`. Xem [SQL giữ đúng tập đầu kỳ](../../01_Foundation/02_SQL/manual/06_sql_case_and_reconciliation.md).

## Từ insight sang quyết định dùng công nghệ

Giả sử các nhóm đều đã có SQL và cùng quyền đọc dữ liệu đầu vào. Thay đổi yêu cầu ở một phía sẽ làm đổi thiết kế như sau.

| Ràng buộc đã xác nhận | Phương án khởi đầu | Dấu hiệu phải đổi |
| --- | --- | --- |
| Shop chỉ nhận báo cáo phí hằng ngày để lên đơn nhập | File → DuckDB → bảng đóng góp theo SKU | Cần chia sẻ theo vai trò thì đưa mart lên cơ sở dữ liệu dùng chung |
| Sàn cần tra từng thay đổi phí khi nhà bán khiếu nại | Nạp ledger có revision vào PostgreSQL, dbt ghép phiên bản hợp đồng, xuất đối soát theo nhà bán | Snapshot cuối ngày mất các lần sửa trong ngày thì đòi log thay đổi hoặc CDC từ nguồn |
| Khách sạn điều giá cho đêm mai theo lịch sử đã chốt | PMS (hệ quản lý khách sạn) → lịch phòng-đêm → SQL tổng hợp mỗi sáng | Nếu muốn khóa phòng ngay khi đặt, dùng hệ giao dịch quản lý tồn đồng thời. Mart phân tích có độ trễ không thể tự bảo đảm còn phòng |
| SaaS gói cố định cần NRR mỗi tháng | Chụp mốc từ billing và đối chiếu thay đổi gói bằng SQL | Nếu tính tiền theo lượt dùng, thêm sự kiện có ID bất biến, khử trùng và cơ chế xử lý muộn. Chỉ cần đường nhanh nếu có quyết định trong kỳ như cảnh báo sắp hết hạn mức |

[Phương pháp nghiên cứu domain](../manual/05_domain_discovery.md) · [Từ quyết định sang stack](../../05_System_Design_And_Ops/cases/stack_tradeoffs.md) · [Mục lục nghiệp vụ](../README.md)
