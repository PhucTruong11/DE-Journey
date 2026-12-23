# 12 · Phỏng vấn Data Engineer theo công ty tại Việt Nam

**88 câu chính, 88 câu hỏi tiếp và 11 bài SQL nằm trong các câu chính.** Q73–Q160 nối tiếp [72 câu theo kỹ năng](../README.md). Mỗi chương có 2 câu cơ bản, 3 câu ứng dụng và 3 câu chuyên sâu. Mở gợi ý sau khi trả lời, rồi thử xử lý giả định mới trước khi mở đáp án thứ hai.

## Chọn bộ đề

**[Luyện trọn 3 vòng trong 90 phút](rounds/README.md)** · 25 phút vẽ kiến trúc, 25 phút giải tình huống hệ thống và 40 phút viết SQL cùng Python. Mỗi case có sơ đồ Mermaid, hướng trả lời thành tiếng, dữ kiện thay đổi và lời giải ẩn. Bộ này bổ sung 14 bài coding riêng (7 SQL + 7 Python) ngoài 11 câu SQL trong Q73–Q160.

[MoMo · chốt doanh số](rounds/01_momo.md) · [VNGGames · top K](rounds/02_vnggames.md) · [FPT Software · chuyển công nợ](rounds/03_fpt_software.md) · [NAB · báo cáo song ngữ](rounds/04_nab.md) · [Viettel · cảnh báo](rounds/05_viettel.md) · [VinFast · Charging360](rounds/06_vinfast.md) · [Global Fashion Group · FX & AI](rounds/07_global_fashion_group.md)

| Câu | Đơn vị tham khảo | Quyết định cần bảo vệ | Bài SQL |
| --- | --- | --- | --- |
| Q73–Q80 | [MoMo](01_momo.md) | Chốt số tiền sau hoàn và quyết định khi nào chuyển dashboard sang kho mới | [Q75 · khử trùng theo mã hoàn](01_momo.md#q75--ứng-dụng--sql) |
| Q81–Q88 | [VNGGames](02_vnggames.md) | Đo người chơi quay lại, xử lý lệch tải Spark và giao vật phẩm | [Q83 · retention D1](02_vnggames.md#q83--ứng-dụng--sql) |
| Q89–Q96 | [FPT Software](03_fpt_software.md) | Chốt mapping và điều kiện chuyển dữ liệu của khách hàng | [Q91 · tìm dòng thiếu, dư, lệch](03_fpt_software.md#q91--ứng-dụng--sql) |
| Q97–Q104 | [NAB Innovation Centre Vietnam](04_nab.md) | Giải trình thay đổi chỉ số vận hành bằng tiếng Anh | [Q99 · tính tỷ lệ triển khai có sự cố](04_nab.md#q99--ứng-dụng--sql) |
| Q105–Q112 | [Viettel](05_viettel.md) | Phân biệt thiết bị dừng với log tới trễ, tránh phát phiếu trùng | [Q107 · phát hiện phút bị thiếu](05_viettel.md#q107--ứng-dụng--sql) |
| Q113–Q120 | [Haravan](06_haravan.md) | Đồng bộ đơn đa kênh, tối ưu chi phí BigQuery & multi-tenant | [Q115 · `net_units` tránh lọc trước `QUALIFY`](06_haravan.md#q115--ứng-dụng--sql) |
| Q121–Q128 | [Home Credit Vietnam](07_home_credit.md) | Dữ liệu tín dụng đúng thời điểm, PII vault & Spark/Databricks | [Q123 · feature quá hạn point-in-time](07_home_credit.md#q123--ứng-dụng--sql) |
| Q129–Q136 | [KMS Technology](08_kms_technology.md) | Chuyển kho theo wave, kiểm soát phạm vi & bàn giao khách Mỹ | [Q131 · đối soát `src` vs `tgt` giữ cả `0`](08_kms_technology.md#q131--ứng-dụng--sql) |
| Q137–Q144 | [VinFast](09_vinfast.md) | Telemetry xe điện, Data Products `360` & MCP server an toàn | [Q139 · `kWh` trụ sạc xử lý trùng/reset](09_vinfast.md#q139--ứng-dụng--sql) |
| Q145–Q152 | [Shopee](10_shopee.md) | Flash sale, Spark skew, CDC delete & phân tầng phục hồi | [Q147 · GMV/voucher tránh fan-out](10_shopee.md#q147--ứng-dụng--sql) |
| Q153–Q160 | [Global Fashion Group](11_global_fashion_group.md) | Đa thị trường/tiền tệ, governance & dữ liệu AI-ready (EN) | [Q155 · tỷ lệ hoàn & doanh thu quy EUR](11_global_fashion_group.md#q155--ứng-dụng--sql) |

## Nguồn và giới hạn

Đây là **đề tự luyện được biên soạn theo bối cảnh công khai**. Chưa có xác nhận các công ty từng dùng nguyên văn những câu này. Các con số, bảng, tình huống, thang điểm và kiến trúc gợi ý đều phục vụ bài tập. Liên kết nguồn đặt ở đầu từng chương để người đọc đối chiếu.

- Với MoMo, VNGGames và NAB, phạm vi bám theo mô tả của các vị trí cụ thể. Tin tuyển dụng có thể đã đóng. Đối chiếu lại với JD bạn nhận khi ứng tuyển.
- Với FPT Software, phần chuyển dữ liệu dựa trên case study công khai. Nguồn ứng viên ẩn danh được ghi riêng và chỉ gợi ý chủ đề để luyện.
- Với Viettel, phần IoT phát triển từ tài liệu sản phẩm của Viettel AI. Không suy ra quy trình tuyển dụng hoặc hạ tầng nội bộ từ tài liệu này.
- Với Haravan, Home Credit Vietnam, KMS Technology, VinFast, Shopee và Global Fashion Group, câu hỏi được biên soạn theo bối cảnh công khai (trang chủ, careers/cloud case study và xu hướng JD thị trường); không xác nhận là đề tuyển dụng nội bộ.

## Một buổi tự luyện 45 phút

1. **5 phút đầu** — Chọn một chương. Đọc hai câu đầu và chốt ai dùng đầu ra, khóa, đơn vị đo và thời gian.
2. **12 phút viết SQL** — Câu thứ ba của mỗi chương có bộ dữ liệu nhỏ. Lời giải dùng DuckDB. Dự đoán kết quả rồi tự viết truy vấn. Thêm một dòng phá giả định ban đầu.
3. **10 phút điều tra** — Chọn câu thứ tư hoặc thứ năm. Nêu hai nguyên nhân có thể gây cùng triệu chứng và cách phân biệt.
4. **13 phút thiết kế** — Chọn hai trong ba câu cuối. Vẽ đường đi của một bản ghi, điểm có thể lỗi và bằng chứng sau khi khôi phục.
5. **5 phút tổng kết** — Trả lời lại bằng ngôn ngữ của người ra quyết định. Tự chấm theo [phiếu 20 điểm](../11_mock_interviews.md).

## Đổi bối cảnh khi người phỏng vấn hỏi sâu

Thử trả lời cùng câu “Thiếu một phần dữ liệu thì có được công bố không?” theo cả năm bối cảnh. Mỗi lần chỉ có 45 giây.

| Bối cảnh | Điều cần xác định trước | Cách kiểm trước khi quyết định |
| --- | --- | --- |
| MoMo | Thiếu giao dịch hay chỉ thiếu xác nhận từ đối tác? | So các mã giao dịch chưa khớp theo kỳ và loại tiền |
| VNGGames | Cohort đã qua hết ngày D1 chưa? | Đối chiếu mốc đóng log của từng server với ngày cần tính |
| FPT Software | Khách có chấp nhận chuyển theo nhóm độc lập không? | Kiểm khóa ngoại, công nợ và biên bản duyệt ngoại lệ |
| NAB | Hai kỳ có cùng tập dịch vụ và nguồn sự cố không? | Báo số liệu trên cùng phạm vi nếu được phép và công khai độ phủ |
| Viettel | Thiết bị thực sự ngừng hay gateway chưa chuyển tiếp? | So nhật ký thiết bị, mốc nhận tại gateway và độ trễ consumer |

**Dùng dự án của bạn.** Có thể lấy grain phiên-ngày của LapLapTech để giải thích vì sao DAU khác số nhân vật, hoặc việc xác định tập mã đủ dữ liệu trong Stock_Prediction để giải thích mẫu số theo inventory. Nói rõ phần đã thực hiện trong dự án và phần bạn đang suy luận cho đề giả lập. [Ôn bảo vệ hai dự án](../08_projects.md).
