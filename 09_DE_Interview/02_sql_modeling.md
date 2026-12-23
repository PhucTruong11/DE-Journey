# 02 · SQL và mô hình dữ liệu

[12 bài SQL từ JOIN tới watermark](21_sql/README.md) có dữ liệu nhỏ, bảng kết quả, lời giải và câu hỏi đổi giả định.

Khi trả lời, hãy vẽ vài dòng input và dự đoán số dòng output trước khi viết SQL. [Bài viết SQL trực tiếp](10_live_coding.md) có các tình huống tương ứng.

## Q09 · Cơ bản

**Một đơn có 3 dòng hàng và 2 lần thanh toán. JOIN qua order_id ra bao nhiêu dòng?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Có 6 tổ hợp nếu cả hai phía đều khớp. Mỗi dòng hàng xuất hiện hai lần, mỗi lần thanh toán xuất hiện ba lần. Gộp mỗi phía về một dòng mỗi đơn trước khi nối để so tổng.

<details>
<summary>Hỏi tiếp — Dùng SUM DISTINCT có giải quyết được không?</summary>

Hai dòng hợp lệ cùng giá 100 sẽ bị gom thành 100. Dedup theo khóa bản ghi, không theo giá trị đo.

</details>

</details>

## Q10 · Cơ bản

**LEFT JOIN rồi lọc `WHERE right.status = 'paid'` ảnh hưởng gì?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Điều kiện loại hàng không khớp vì so sánh với NULL không trả true. Để giữ toàn bộ đơn, lọc paid trong ON hoặc trong CTE phía thanh toán trước khi JOIN.

<details>
<summary>Hỏi tiếp — Thêm OR right.id IS NULL có tương đương không?</summary>

Đơn chỉ có lần trả thất bại vẫn có dòng khớp với ID khác NULL rồi bị loại. Lọc trong ON sẽ giữ đơn đó với bên phải trống.

</details>

</details>

## Q11 · Ứng dụng

**Chọn top 3 sản phẩm bán chạy mỗi ngành khi có đồng hạng?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Gộp giao dịch về ngành và sản phẩm trước. ROW_NUMBER với khóa phụ cho tối đa ba sản phẩm. DENSE_RANK theo doanh thu cho ba mức doanh thu. RANK có thể bỏ số thứ hạng sau đồng hạng.

<details>
<summary>Hỏi tiếp — Tại sao thêm product_id vào ORDER BY của DENSE_RANK lại làm mất đồng hạng?</summary>

Cả tuple trở thành tiêu chí xếp hạng. Để ID ở ORDER BY ngoài cùng khi chỉ muốn ổn định cách hiển thị.

</details>

</details>

## Q12 · Ứng dụng

**Trung bình 7 dòng gần nhất có phải trung bình 7 ngày?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Chỉ đúng khi mỗi ngày có đúng một dòng trong từng nhóm và lịch liên tục. Gộp theo ngày rồi ghép lịch. Phân biệt ngày hoạt động bằng 0 với ngày chưa nhận dữ liệu trước khi tính.

<details>
<summary>Hỏi tiếp — Cửa sổ RANGE theo thời gian có tự bổ sung ngày trống?</summary>

Không. Nó giới hạn khoảng của các dòng có sẵn. Quy tắc tính mẫu số và kiểm số ngày đủ vẫn cần thiết.

</details>

</details>

## Q13 · Ứng dụng

**Đơn vào đúng 00:00 ngày đổi vùng bán hàng. Gắn dimension nào?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Chuẩn hóa múi giờ và dùng khoảng nửa mở `valid_from <= t AND (t < valid_to OR valid_to IS NULL)`. Bản cũ kết thúc ở t, bản mới bắt đầu ở t. Kiểm từng fact khớp tối đa một phiên bản.

<details>
<summary>Hỏi tiếp — Tại sao kiểm chỉ bằng LAG(valid_to) có thể bỏ sót overlap?</summary>

Khoảng dài [1,10) chứa [2,3) và [4,5). Khoảng ba không đè khoảng hai nhưng đè khoảng đầu. So với MAX điểm cuối của toàn bộ các dòng trước, xử lý đầu cuối mở riêng.

</details>

</details>

## Q14 · Chuyên sâu

**Truy vấn từ 2 giây thành 40 giây sau một tháng. Bắt đầu từ đâu?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Giữ cùng tham số, phạm vi và điều kiện cache. Tách chờ khóa khỏi thực thi. So estimated rows với actual rows từ nhánh thấp nhất, số vòng chạy, dữ liệu đọc, sort và spill. Kiểm thay đổi phân bố và cardinality trước khi tạo index.

<details>
<summary>Hỏi tiếp — Trong PostgreSQL thấy actual rows=12, loops=500. Diễn giải?</summary>

Trung bình 12 dòng mỗi vòng, khoảng 6.000 dòng qua node. Không nhân thêm loops của cha một lần nữa. EXPLAIN ANALYZE thực thi truy vấn nên chọn môi trường và câu đọc phù hợp.

</details>

</details>

## Q15 · Chuyên sâu

**Có nên thay star schema bằng một bảng rộng để BI chạy nhanh?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Xem grain chung, số lần JOIN lặp, kích thước và tần suất sửa dimension. Bảng rộng có thể giảm JOIN nhưng nhân dữ liệu và tăng lượng phải tính lại. Dùng mart hẹp theo consumer và giữ fact chuẩn để đối soát.

<details>
<summary>Hỏi tiếp — Tồn kho cuối ngày có cộng dọc tháng được không?</summary>

Tồn kho là số tại một mốc. Có thể cộng qua kho cùng mốc và đơn vị nếu không trùng hàng. Cuối tháng cần mốc hợp lệ cuối kỳ, đồng thời kiểm kho báo muộn.

</details>

</details>

## Q16 · Chuyên sâu

**Một truy vấn đọc tổng và một truy vấn đọc chi tiết lệch nhau dù publisher commit nguyên tử. Vì sao?**

<details>
<summary>Đối chiếu câu trả lời và câu hỏi tiếp</summary>

Ở PostgreSQL Read Committed, hai SELECT có thể nhận hai snapshot nếu có commit ở giữa. Đọc trong một statement hoặc transaction Repeatable Read phù hợp và giữ cùng nguồn, bộ lọc, phiên dữ liệu.

<details>
<summary>Hỏi tiếp — Nếu BI dùng hai kết nối khác nhau?</summary>

Transaction trên kết nối thứ nhất không bao phủ kết nối thứ hai. Có thể truyền cùng release ID vào các truy vấn và giữ các bảng theo phiên, hoặc phục vụ kết quả từ cùng một lần đọc.

</details>

</details>

## Tự đánh giá

Đạt khi bạn dự báo được cardinality, xử lý NULL và đưa phản ví dụ cho phương án sai. Đọc [kế hoạch truy vấn](../01_Foundation/02_SQL/manual/08_query_plan_and_cardinality.md) và [PostgreSQL về cô lập giao dịch](https://www.postgresql.org/docs/16/transaction-iso.html).

[Mục lục](README.md) · [Tiếp theo · Python, API và ingestion](03_python_ingestion.md)
