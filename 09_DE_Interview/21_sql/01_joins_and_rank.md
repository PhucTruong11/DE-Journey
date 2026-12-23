# S01–S04 · JOIN, tỷ lệ và xếp hạng

[Bộ đề và cách chia thời gian](README.md) · [Tiếp theo · Chuỗi thời gian](02_time_and_cohort.md)

Mỗi bài dùng một bộ dữ liệu độc lập trong DuckDB. Nói một câu về grain đầu ra trước khi mở lời giải.

## S01 · Ai chưa mua thành công? · 8 phút

**Đề.** Có bốn khách A, B, C, D. A có hai đơn đã trả. B chỉ có đơn thất bại. C đã trả một lần. D không có đơn. Ngoài ra có một đơn đã trả của khách vãng lai với mã khách NULL. Tìm khách đã đăng ký nhưng chưa từng thanh toán thành công. Mỗi khách chỉ xuất hiện một lần trong kết quả.

<details>
<summary>Gợi ý · Tập nào phải được giữ kể cả khi không có đơn?</summary>

B và D có lịch sử khác nhau nhưng cùng không tồn tại giao dịch thành công. Hãy bắt đầu từ bốn khách, hỏi từng người có ít nhất một dòng phù hợp hay không.

</details>

<details>
<summary>Lời giải · Loại theo sự tồn tại</summary>

```sql
WITH customers(id) AS (VALUES ('A'),('B'),('C'),('D')),
orders(customer_id, status) AS (
  VALUES ('A','paid'),('A','paid'),('B','failed'),('C','paid'),(NULL,'paid')
)
SELECT c.id FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o
  WHERE o.customer_id = c.id AND o.status = 'paid'
)
ORDER BY c.id
```

**Chạy tay.** A có hai dòng khớp nên bị loại một lần. B có dòng nhưng sai trạng thái. C bị loại. D không có dòng. Kết quả B, D. Thêm một lần thanh toán thành công cho B thì chỉ còn D.

**Bẫy.** `NOT IN` gặp NULL trong tập mã trả tiền có thể làm B và D đều rơi vào UNKNOWN. Lọc `status <> 'paid'` vừa mất D vừa có thể lấy nhầm khách có cả hai trạng thái.

**Cách khác.** LEFT JOIN với điều kiện paid trong ON rồi lọc khóa phải IS NULL. Nếu được hỏi cách nào nhanh hơn, kiểm plan và số dòng thay vì mặc định một cách luôn thắng.

</details>

## S02 · Tỷ lệ chuyển đổi theo kênh · 12 phút

**Đề.** Danh sách đăng ký đủ điều kiện gồm A và B từ web, C từ app, D từ store. A trả thành công hai lần, B thất bại một lần, C thành công một lần. Các lần thử đều trong kỳ và nguồn đã chốt. Trả từng kênh, số người đăng ký, số người có ít nhất một lần thành công và tỷ lệ. Kênh không ai trả vẫn phải xuất hiện nếu có đăng ký.

<details>
<summary>Lời giải · Đổi lần thử thành cờ ở cấp người trước khi chia</summary>

“Em chốt mẫu số là người đăng ký. Giao dịch là quan hệ một nhiều nên em đưa về một cờ mỗi người. Sau phép nối em vẫn phải có bốn dòng.”

```sql
WITH signups(id, channel) AS (
  VALUES ('A','web'),('B','web'),('C','app'),('D','store')
), attempts(id, status) AS (
  VALUES ('A','paid'),('A','paid'),('B','failed'),('C','paid')
), flags AS (
  SELECT id, MAX(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid
  FROM attempts GROUP BY id
), people AS (
  SELECT s.id, s.channel, COALESCE(f.paid,0) AS paid
  FROM signups s LEFT JOIN flags f ON s.id = f.id
)
SELECT channel, COUNT(*) AS users, SUM(paid) AS buyers,
       1.0 * SUM(paid) / NULLIF(COUNT(*),0) AS conversion
FROM people GROUP BY channel ORDER BY channel
```

| Kênh | Người | Đã trả | Tỷ lệ |
| --- | ---: | ---: | ---: |
| app | 1 | 1 | 1 |
| store | 1 | 0 | 0 |
| web | 2 | 1 | 0,5 |

**Phản ví dụ.** Nối thẳng theo lần thử, web có 3 dòng, 2 dòng thành công. 2/3 trả lời một câu khác. Dùng COUNT DISTINCT ở cả tử và mẫu cũng được nếu khóa người duy nhất và có điều kiện paid ở tử. Gộp trước dễ kiểm tra hơn khi thêm nhiều chỉ số.

**Hỏi tiếp.** Kênh mới không có đăng ký? Dùng danh mục kênh làm tập gốc, đếm `COUNT(p.id)` và để tỷ lệ NULL khi mẫu số 0. Không biến “chưa có cơ hội” thành “0% chuyển đổi”.

</details>

## S03 · Mức lương cao thứ hai · 8 phút

**Đề.** Lương theo triệu gồm 30, 30, 25, 20 và một giá trị chưa biết. Trả **một dòng** có mức lương phân biệt cao thứ hai. Nếu không có thì trả NULL. Người phỏng vấn hỏi có cách nào không dùng window.

<details>
<summary>Lời giải · Giải bằng hai lần MAX rồi đổi yêu cầu</summary>

```sql
WITH staff(salary) AS (VALUES (30),(30),(25),(20),(NULL)),
highest AS (SELECT MAX(salary) AS top_salary FROM staff)
SELECT MAX(s.salary) AS second_salary
FROM staff s CROSS JOIN highest h
WHERE s.salary < h.top_salary
```

**Chạy tay.** Mức cao nhất 30. Bỏ hết mức 30, còn 25 và 20. MAX trả 25. Nếu chỉ có 30, 30, NULL thì phép gộp không GROUP BY vẫn trả một dòng NULL trên tập lọc rỗng.

**Cách khác khi đổi thành hạng K từng phòng.** Xếp các mức đã biết bằng DENSE_RANK giảm dần theo phòng rồi lọc hạng K ở lớp ngoài. Muốn đủ cả phòng thiếu hạng K thì nối ngược danh mục phòng. Hai MAX gọn cho hạng hai toàn công ty, khó mở rộng khi K thay đổi.

**Bẫy.** Với dãy này ROW_NUMBER cho vị trí 2 vẫn là 30, RANK cho 1, 1, 3, 4. DENSE_RANK cho 1, 1, 2, 3. Nếu hỏi tên người cùng lương thứ hai, trả tất cả người đạt mức đó.

</details>

## S04 · Top 2 theo ngành, đồng hạng ở biên · 12 phút

**Đề.** Ngành L có P bán 60 và 40, Q bán 80, R bán 80, S bán 70. Ngành M có T bán 20. Trả các sản phẩm thuộc **hai mức doanh thu cao nhất** mỗi ngành. Một dòng đầu vào là một khoản bán độc lập. Sắp tên tăng dần trong cùng mức.

<details>
<summary>Lời giải · Cộng trước, xếp hạng sau, sắp tên cuối cùng</summary>

```sql
WITH sales(category, sku, amount) AS (
  VALUES ('L','P',60),('L','P',40),('L','Q',80),
         ('L','R',80),('L','S',70),('M','T',20)
), totals AS (
  SELECT category, sku, SUM(amount) AS revenue
  FROM sales GROUP BY category, sku
), ranked AS (
  SELECT *, DENSE_RANK() OVER (
    PARTITION BY category ORDER BY revenue DESC
  ) AS pos
  FROM totals
)
SELECT category, sku, revenue, pos FROM ranked
WHERE pos <= 2 ORDER BY category, pos, sku
```

**Kiểm tay.** 6 khoản → 5 sản phẩm → 4 dòng kết quả. L trả P 100 hạng 1, Q và R cùng 80 hạng 2. M trả T 20 hạng 1. Xếp trước khi gộp làm P trượt khỏi mức cao nhất.

**Hỏi tiếp.** Muốn tối đa hai SKU và ưu tiên tên nhỏ hơn khi hòa? Thay bằng `ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, sku)`. L chỉ còn P, Q. Nếu giữ yêu cầu ban đầu mà đưa sku vào ORDER BY của DENSE_RANK thì vô tình tách đồng hạng.

**Thử phản biện.** Đổi Q lên 100, khi đó P và Q cùng hạng 1. DENSE_RANK vẫn lấy R hạng 2 còn RANK xếp R hạng 3. Đây là bộ dữ liệu giúp phân biệt hai lời giải dù cả hai đều qua mẫu đầu.

</details>

[Luyện JOIN làm nhân tiền](../10_live_coding.md#sql-1--đối-soát-thanh-toán) · [Đọc thêm về grain](../../01_Foundation/02_SQL/manual/01_query_and_grain.md)
