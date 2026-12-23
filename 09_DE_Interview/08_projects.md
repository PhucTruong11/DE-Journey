# 08 · Bảo vệ LapLapTech và Stock_Prediction

Đây là phỏng vấn dựa trên mã ở các mốc ghi trong thư viện. Khi nói về dự án, tách điều bản thân thực hiện, kết quả đã lưu, tình huống giả lập và hướng đang đề xuất.

## Q57 · Cơ bản

**Hãy giới thiệu LapLapTech trong 90 giây. Điểm khó nhất nằm ở đâu?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Bắt đầu từ quyết định về trải nghiệm tìm và so sánh laptop. Năm bảng catalog cùng sự kiện từ ClickHouse đi qua Python, PostgreSQL, dbt và Streamlit. Điểm khó là giữ ý nghĩa phiên-ngày khi một sự kiện nhắc nhiều laptop và nhiều tab dùng cùng bộ Gold.

<details>
<summary>Hỏi tiếp — Nếu còn 15 giây bạn sẽ nêu giới hạn nào?</summary>

Tỷ lệ cùng chạm hai trang không cho biết thứ tự, hành động bấm nút hay mua hàng. Tùy quyết định mà cần thêm tracking hoặc đối chứng.

</details>

</details>

## Q58 · Cơ bản

**Stock_Prediction có mô hình dự báo nào đang phục vụ?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Ở mốc b23dc73, mã triển khai pipeline Crypto và DeFi tới Bronze và Silver. Có nến của Binance, nguồn OKX đối chiếu và snapshot DefiLlama. Gold, phục vụ và dự báo thuộc phạm vi đề xuất.

<details>
<summary>Hỏi tiếp — Vậy sản phẩm đã tạo giá trị gì?</summary>

Có thể kiểm dữ liệu từng mã, truy lại phản hồi và giải thích trường bị thiếu. Dẫn báo cáo nghiệm thu đúng ngày. Không viện dẫn độ chính xác dự báo khi chưa có mô hình được đánh giá.

</details>

</details>

## Q59 · Ứng dụng

**Trong LapLapTech, 10 phiên hôm qua có 8 phiên so sánh, 90 phiên hôm nay có 18. Tỷ lệ kỳ là gì?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Nếu mẫu là phiên-ngày có chi tiết và tử có cả hai, tỷ lệ kỳ là 26/100 = 26%. Trung bình tỷ lệ ngày là 50%. Hai phép này trả lời hai câu khác nhau.

<details>
<summary>Hỏi tiếp — Nếu một người quay lại hai ngày?</summary>

Họ có thể đóng góp nhiều phiên-ngày. Muốn đo theo người phải có định danh phù hợp, tiêu chí liên kết và phép đếm lại trên toàn kỳ.

</details>

</details>

## Q60 · Ứng dụng

**Stock có 50 mã. Tại sao không đòi 18.250 nến OKX trong kỳ 365 ngày?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Theo [nghiệm thu 05/12/2026](../08_Stock_Prediction/07_Quality_And_Recovery/README.md), kỳ từ 05/12/2025 đến trước 05/12/2026 UTC chỉ có 47 mã được ghép cặp, TAO có 158 ngày khả dụng. Kỳ vọng 46 × 365 + 158 = 16.948. Kiểm ngày niêm yết và đúng cặp giao ngay.

<details>
<summary>Hỏi tiếp — 11 cặp lệch ở lượt đầu, rerun còn 1. Đã sửa được 10 cặp?</summary>

Rerun chỉ xét 282 cặp trong cửa sổ ngắn. Muốn kết luận phải xét lại đúng các khóa ban đầu ở cùng mốc và cùng quy tắc.

</details>

</details>

## Q61 · Ứng dụng

[W3 · Lần theo ID bị bỏ sót tới tỷ lệ so sánh](19_watermark_cases.md#w3--raw-có-id-nhưng-silver-thiếu-sau-backfill). Thử cả trường hợp một event nối hai phiên.

**Vì sao LapLapTech có hai lookback 2 giờ mà vẫn mất event sau backfill?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Raw và Silver có MAX riêng. Với MAX Silver 10:30, cửa sổ bắt đầu 08:30. Event 08:15 vừa về Raw nằm ngoài vùng đọc thường của Silver. Kiểm ID và xây lại phạm vi phụ thuộc.

<details>
<summary>Hỏi tiếp — Nếu nguồn sửa cả giờ nhận sang một ngày khác?</summary>

Kiểm khóa bên cũ, ngày mới và phiên bị ảnh hưởng ở cả hai phía. Chỉ chạy lại partition mới có thể để lại số dư ở ngày cũ.

</details>

</details>

## Q62 · Chuyên sâu

**197 task đạt mà chỉ 243/350 metric đầy đủ. Có mâu thuẫn không?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Số 197 đo tiến độ task trong tập có cấu hình của lần nghiệm thu. 350 là 50 mã nhân 7 metric. Trong đó có 77 chưa cấu hình, 25 partial, 4 thiếu nguồn và 1 unavailable. Một task ghi snapshot hợp lệ vẫn có thể chứa tổng NULL.

<details>
<summary>Hỏi tiếp — Cần cả giá và phí 7 ngày ở hai kỳ thì mẫu số thế nào?</summary>

Xác định danh mục đủ điều kiện theo mapping và listing, lấy giao các mã có giá cùng kỳ và phí đầy đủ cả hai kỳ trước cutoff. Công bố cả độ phủ trên tập mục tiêu.

</details>

</details>

## Q63 · Chuyên sâu

**Nếu đổi PostgreSQL của LapLapTech sang lake giống Stock, phải bù cơ chế gì?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Giữ tính nhất quán của 12 bảng phục vụ bằng tập phiên bất biến đã đối soát và một lần chọn phiên cho reader. Kiểm quyền, hiệu năng đọc đồng thời và cách quay lại khi dashboard đang mở.

<details>
<summary>Hỏi tiếp — Nếu chỉ thay từng file nguyên tử?</summary>

Reader vẫn có thể nhìn thấy bảng đầu đã mới và bảng cuối còn cũ. Giữ manifest ghép đủ bảng cho một phiên và gắn reader vào đúng manifest trong cả lần đọc.

</details>

</details>

## Q64 · Chuyên sâu

**Chọn một thử nghiệm để chứng minh khả năng chạy lại ở cả hai dự án.**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

**LapLapTech · phép thử đề xuất.** Gây lỗi trên bản thử ngay trước commit Gold cuối. Dùng phiên đọc độc lập kiểm cả 12 bảng vẫn thuộc bộ cũ. Chạy lại với cùng đầu vào, so khóa, tổng theo ngày và kiểm toàn bộ bảng chuyển sang cùng phiên.

**Stock · bằng chứng đã ghi nhận.** [Hồ sơ nghiệm thu](../08_Stock_Prediction/07_Quality_And_Recovery/README.md) ghi thử lỗi sau khi ghi Bronze cho bốn giờ BTC. Có 4 dòng bền vững nhưng watermark còn NULL. Sau retry vẫn có 4 dòng, 0 trùng và mốc được xác nhận. Kết quả chỉ chứng minh kịch bản được thử. Muốn mở rộng sang nhiều mã, cần lặp lại khi một số mã thành công và số khác dừng giữa chừng.

<details>
<summary>Hỏi tiếp — Nếu một lần chạy lại có hash file khác, bạn kết luận gì?</summary>

So dữ liệu nghiệp vụ theo khóa và phiên nhận. Metadata có thể thay đổi. Cần giải thích số dòng thêm, sửa và refresh thay vì dựa vào hash file vật lý duy nhất.

</details>

</details>

## Tự đánh giá

Một câu trả lời tốt trỏ được tới bảng, khóa và bằng chứng. Đối chiếu [LapLapTech](../07_LapLapTech_Pipeline/09_Operations/README.md), [Stock](../08_Stock_Prediction/07_Quality_And_Recovery/README.md) và [so sánh hai dự án](../05_System_Design_And_Ops/cases/laplaptech_vs_stock_prediction.md).

[Mục lục](README.md) · [Tiếp theo · AI/ML, giao tiếp và trách nhiệm](09_ml_behavior.md)
