# 03 · Python, API và ingestion

Đặt giả định rõ về thứ tự, tính ổn định của nguồn và dung lượng RAM. Khi nói “retry được”, chỉ ra chính xác phần nào đã ghi bền vững.

## Q17 · Cơ bản

**Ingestion và Raw khác nhau ở đâu?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Ingestion là quá trình lấy, kiểm và ghi. Raw là nơi lưu đầu vào cùng bằng chứng để đọc lại. Ví dụ Python có thể lấy HTTP body và lưu bản nén kèm thời điểm nhận, checksum, mã trang và schema.

<details>
<summary>Hỏi tiếp — Đã có Parquet rồi sao cần Raw?</summary>

Nếu parser từng hoán đổi hai cột cùng kiểu, có thể phải dựng lại từ phản hồi gốc. Chọn thời hạn lưu theo khả năng tái lấy nguồn và chính sách dữ liệu.

</details>

</details>

## Q18 · Cơ bản

**Đọc CSV 20 GB trên máy 8 GB bằng Python thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Đọc iterator theo dòng hoặc batch giới hạn cả byte, khai báo kiểu, ghi từng phần và giải phóng bộ nhớ. Đặt giới hạn hàng quá lớn. Tách dữ liệu lỗi và đối chiếu số dòng khi xong.

<details>
<summary>Hỏi tiếp — Tại sao dùng generator vẫn hết RAM?</summary>

Chỗ gọi có thể gom thành list, hàng đợi không giới hạn, bộ đệm giải nén hoặc tập ID dedup tăng theo toàn bộ input. Đo đỉnh bộ nhớ theo từng bước.

</details>

</details>

## Q19 · Ứng dụng

**API giới hạn 60 request mỗi phút và có 4 worker. Mỗi worker ngủ một giây đủ chưa?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Nếu quota dùng chung, 4 worker có thể phát 240 request mỗi phút. Cần giới hạn chung theo key, tính cả retry và trọng số endpoint. Kiểm cửa sổ quota và hướng dẫn chờ của nguồn.

<details>
<summary>Hỏi tiếp — Nếu server trả 429 liên tiếp?</summary>

Tôn trọng thời gian chờ hợp lệ, thêm backoff có jitter và ngân sách số lần hoặc thời gian. Khi hết ngân sách, giữ cursor đã xác nhận, báo thiếu phạm vi và hẹn tiếp tục.

</details>

</details>

## Q20 · Ứng dụng

**Phân trang theo updated_at bị mất dòng khi 1.500 dòng có cùng timestamp. Sửa sao?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Nếu nguồn hỗ trợ, sắp xếp ổn định theo cặp (updated_at, id), lưu cả cặp cuối đã ghi và lấy phần lớn hơn theo thứ tự từ điển. Chốt mốc trên để lần chạy có điểm dừng.

<details>
<summary>Hỏi tiếp — Nếu API chỉ hỗ trợ timestamp?</summary>

Đọc chồng tại biên và khử trùng nếu có cách đọc hết nhóm cùng giờ. Nếu API luôn cắt nhóm ở 1.000 và không có cursor, không thể bảo đảm đủ. Cần thêm cách chia nhỏ, export hoặc thay hợp đồng.

</details>

</details>

## Q21 · Ứng dụng

**Nguồn đổi thứ tự cột ngày và số tiền. Cả hai đều là chuỗi. Bạn bắt lỗi bằng gì?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Kiểm tên cột trùng hoặc thiếu, map theo header, giữ raw value. Dùng format theo phiên bản nguồn, đơn vị tiền và các bất biến chéo. Dừng lô nếu trường quan trọng mơ hồ.

<details>
<summary>Hỏi tiếp — Chuỗi 03/04/2026 hợp lệ ở hai định dạng thì chọn thế nào?</summary>

Dựa vào hợp đồng locale hoặc metadata. Nếu thiếu, cách ly và xác nhận với nguồn. Không lấy tỷ lệ parse thành công làm bằng chứng duy nhất.

</details>

</details>

## Q22 · Chuyên sâu

**Chạy song song 4 trang. Trang 4 xong trước trang 2. Đẩy checkpoint tới đâu?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Lưu trạng thái riêng từng trang. Với chuỗi bắt buộc liên tục, chỉ tiến qua đoạn không có lỗ hổng. Nếu trang 1, 3, 4 đã ghi, checkpoint liên tục là 1.

<details>
<summary>Hỏi tiếp — Khi nào song song theo trang sai ngay từ đầu?</summary>

Nếu cursor tiếp theo chỉ có trong phản hồi trước hoặc thứ tự thay đổi giữa các lần đọc. Chỉ song song theo các khoảng độc lập đã chốt hoặc theo thực thể có state riêng.

</details>

</details>

## Q23 · Chuyên sâu

**Hai phản hồi cùng khóa, cùng phiên bản nhưng khác payload. Chọn bản đến sau được không?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Xác nhận ý nghĩa phiên bản và phạm vi khóa. Nếu cùng version phải đồng nhất thì đây là xung đột. Cách ly toàn bộ bản liên quan, lưu bằng chứng, giữ bản đã duyệt và báo cho nguồn.

<details>
<summary>Hỏi tiếp — Nếu chỉ khác thời gian tải file?</summary>

So cột nghiệp vụ sau chuẩn hóa có kiểm soát. Tách checksum byte để kiểm file khỏi dấu vết nội dung nghiệp vụ để quyết định thay bản.

</details>

</details>

## Q24 · Chuyên sâu

[Tập trả lời W1–W2](19_watermark_cases.md#w1--api-đơn-hàng-bản-sửa-đến-muộn-và-lỗi-giữa-hai-trang) với ảnh API hết hạn, trang trùng timestamp và khoảng nạp bị thiếu.

**Tiến trình chết sau khi ghi file nhưng trước khi lưu watermark. Tránh mất và nhân dữ liệu thế nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Dùng định danh lô ổn định, kiểm file và manifest, đối chiếu khóa với trạng thái. Ghi lặp theo khóa và phiên. Chỉ tiến watermark khi đủ toàn bộ phạm vi và commit đã được xác minh.

<details>
<summary>Hỏi tiếp — Nếu hai tiến trình cùng nhận retry?</summary>

Đặt một writer cho vùng thay đổi hoặc kiểm phiên hiện tại khi commit. Nếu dùng lease, nơi ghi cần từ chối chủ cũ sau khi quyền đã chuyển. Thử dừng tiến trình cũ rồi cho nó tiếp tục sau khi writer mới xong.

</details>

</details>

## Tự đánh giá

Bạn cần vẽ được đường đi của một trang HTTP sau timeout và nêu giới hạn bộ nhớ. Ôn [Python theo batch và retry](../01_Foundation/01_Python/manual/05_bounded_ingestion_and_retries.md) và [hợp đồng API](../01_Foundation/03_API/manual/01_http_to_raw_contract.md).

[Mục lục](README.md) · [Tiếp theo · Airflow, dbt và phát hành](04_airflow_dbt.md)
