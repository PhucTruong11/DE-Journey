# 10 · Viết SQL và Python trực tiếp

[12 bài SQL theo dạng đề, mẹo và cách giải](21_sql/README.md) · [14 bài SQL và Python trong 7 case phỏng vấn theo công ty](12_companies_vn/rounds/README.md)

Mỗi bài có thể làm độc lập. Dùng SQL DuckDB và Python 3 thuần. Đặt đồng hồ 12 phút mỗi bài SQL, 10 phút mỗi bài Python. Trước khi viết, nói rõ grain đầu ra và tự dự đoán một trường hợp khiến lời giải sai. Dữ liệu đều giả lập.

## SQL 1 · Đối soát thanh toán

Đơn 1 có hai dòng hàng 60 và 40, hai lần trả thành công 50 và 50 cùng một lần trả thất bại 10. Đơn 2 có một dòng 70 và chưa thanh toán. Đơn 3 chưa có dòng hàng nhưng đã nhận 20. Trả mọi đơn theo thứ tự ID, gồm tiền hàng, tiền đã nhận, số còn phải thu. Số âm là khoản thừa cần điều tra. Giả sử một loại tiền, mỗi lần trả là một giao dịch riêng.

**Kỳ vọng** — `(1,100,100,0)`, `(2,70,0,70)`, `(3,0,20,-20)`.

<details>
<summary>Xem lời giải và bẫy khi hai thanh toán bằng nhau</summary>

```sql
WITH orders(id) AS (VALUES (1), (2), (3)),
items(id, amount) AS (VALUES (1, 60), (1, 40), (2, 70)),
payments(id, amount, status) AS (
  VALUES (1, 50, 'paid'), (1, 50, 'paid'), (1, 10, 'failed'), (3, 20, 'paid')
), i AS (
  SELECT id, SUM(amount) AS gross FROM items GROUP BY id
), p AS (
  SELECT id, SUM(amount) AS paid FROM payments WHERE status = 'paid' GROUP BY id
)
SELECT o.id, COALESCE(i.gross, 0) AS gross, COALESCE(p.paid, 0) AS paid,
       COALESCE(i.gross, 0) - COALESCE(p.paid, 0) AS due
FROM orders o LEFT JOIN i USING (id) LEFT JOIN p USING (id)
ORDER BY o.id
```

Hai nhánh độc lập về grain nên gộp riêng về đơn. Nối thẳng từng dòng sẽ nhân tiền. `SUM(DISTINCT amount)` làm mất một khoản 50 hợp lệ. Nếu có retry, phải khử trùng theo payment_id và phiên trước khi cộng. Chỉ quy vắng thành 0 khi nguồn đã xác nhận đủ.

</details>

## SQL 2 · Khôi phục trạng thái tại giờ chốt

Mỗi bộ là `(id, version, phút nhận, thao tác, số tiền)`. A có (1,5,U,80), (2,9,D,NULL), (3,12,U,90). B có (2,7,U,40), (1,8,U,20). C có (1,10,U,15). Version tăng theo thay đổi tại nguồn, duy nhất trong mỗi ID. Lấy trạng thái còn tồn tại **đến hết phút 10**.

**Kỳ vọng** — B 40, C 15. Đến hết phút 12 có thêm A 90.

<details>
<summary>Xem cách xử lý xóa và bản đến trái thứ tự</summary>

```sql
WITH changes(id, ver, arrived, op, amount) AS (
  VALUES ('A',1,5,'U',80), ('A',2,9,'D',NULL), ('A',3,12,'U',90),
         ('B',2,7,'U',40), ('B',1,8,'U',20), ('C',1,10,'U',15)
), latest AS (
  SELECT * FROM changes WHERE arrived <= 10
  QUALIFY ROW_NUMBER() OVER (PARTITION BY id ORDER BY ver DESC) = 1
)
SELECT id, amount FROM latest WHERE op <> 'D' ORDER BY id
```

Lọc theo thời điểm biết trước khi xếp phiên. Lọc xóa sau khi chọn bản thắng, nếu không A 80 sẽ sống lại. Dùng phút nhận để xếp phiên sẽ chọn sai B. Nếu cùng version có hai nội dung khác nhau thì cần kiểm xung đột trước. [DuckDB QUALIFY](https://duckdb.org/docs/current/sql/query_syntax/qualify).

</details>

## SQL 3 · Tách phiên khi trùng timestamp

U có bốn event theo cặp (event_id, phút) là (1,0), (2,30), (3,30), (4,61). V có (5,30). Phút tính từ cùng mốc UTC. Phiên mới bắt đầu khi khoảng cách với event liền trước **lớn hơn** 30 phút. Khi trùng giờ dùng ID tăng dần. Trả từng phiên với số event và phút đầu, cuối.

**Kỳ vọng** — U phiên 1 có 3 event từ 0 đến 30, phiên 2 có 1 tại 61. V phiên 1 có 1 tại 30.

<details>
<summary>Xem hai lần dùng window function</summary>

```sql
WITH events(uid, eid, t) AS (
  VALUES ('U',4,61), ('U',2,30), ('U',3,30), ('V',5,30), ('U',1,0)
), gaps AS (
  SELECT *, t - LAG(t) OVER (PARTITION BY uid ORDER BY t, eid) AS gap
  FROM events
), numbered AS (
  SELECT *, SUM(CASE WHEN gap IS NULL OR gap > 30 THEN 1 ELSE 0 END)
    OVER (PARTITION BY uid ORDER BY t, eid
          ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS sid
  FROM gaps
)
SELECT uid, sid, COUNT(*), MIN(t), MAX(t)
FROM numbered GROUP BY uid, sid ORDER BY uid, sid
```

Nếu thêm event U tại phút 45, hai phiên nhập thành một. Cần xét cả hàng xóm trước và sau vùng sửa cho tới khoảng ngắt thật. Số thứ tự phiên phía sau có thể đổi. Cẩn thận khi dùng số đó làm khóa bền. [DuckDB window functions](https://duckdb.org/docs/stable/sql/functions/window_functions).

</details>

## SQL 4 · Ngày vắng và ngày chưa đủ

Lịch gồm bốn ngày liên tiếp. Ngày 1 có hai đơn 10 và 30. Ngày 2 nguồn xác nhận đủ, không có đơn. Ngày 3 mới thấy 5 và nguồn chưa đóng. Ngày 4 đã đóng với 20. Trả doanh số đã xác nhận từng ngày và tổng hai ngày liên tiếp chỉ khi đủ cả hai.

**Kỳ vọng** — `(1,40,NULL)`, `(2,0,40)`, `(3,NULL,NULL)`, `(4,20,NULL)`.

<details>
<summary>Xem cách bảo toàn mẫu ngày</summary>

```sql
WITH calendar(d, complete) AS (
  VALUES (1, TRUE), (2, TRUE), (3, FALSE), (4, TRUE)
), sales(d, amount) AS (
  VALUES (1,10), (1,30), (3,5), (4,20)
), daily AS (
  SELECT c.d, CASE WHEN c.complete THEN COALESCE(SUM(s.amount),0) END AS total
  FROM calendar c LEFT JOIN sales s ON c.d = s.d GROUP BY c.d, c.complete
)
SELECT d, total, CASE WHEN COUNT(total) OVER w = 2 THEN SUM(total) OVER w END AS two_days
FROM daily WINDOW w AS (ORDER BY d ROWS BETWEEN 1 PRECEDING AND CURRENT ROW)
ORDER BY d
```

Giả sử tiền đơn luôn hợp lệ và lịch đủ một dòng mỗi ngày. COUNT(*) vẫn đếm ngày 3. Khi ngày 3 được xác nhận với tổng 5, tính lại hai cửa sổ kết thúc ngày 3 và 4, lần lượt được 5 và 25.

</details>

## Python 1 · Biên nhận tới trái thứ tự

Đã commit tới trang 4. Lần lượt nhận xác nhận cho 6, 6, 8, 5, 7, 4 trong cùng snapshot. Trả mốc liên tục sau **từng** xác nhận. Không lưu lại mọi trang đã commit.

**Kỳ vọng** — `[4, 4, 4, 6, 8, 8]`.

<details>
<summary>Xem lời giải và giới hạn bộ nhớ</summary>

```python
def advance(frontier, receipts):
    pending = set()
    for page in receipts:
        if page > frontier:
            pending.add(page)
        while frontier + 1 in pending:
            frontier += 1
            pending.remove(frontier)
        yield frontier

assert list(advance(4, [6, 6, 8, 5, 7, 4])) == [4, 4, 4, 6, 8, 8]
assert list(advance(0, [])) == []
assert list(advance(0, [2, 3])) == [0, 0]
```

Mỗi trang phân biệt được thêm và bỏ tối đa một lần. Thời gian trung bình O(n), bộ nhớ O(k) cho k trang đang chờ. Khi một lỗ tồn tại lâu, giới hạn số trang phát trước. Sau crash dựng lại từ receipt bền vững hoặc đọc lại an toàn. Mốc trong RAM chỉ là kết quả tính toán.

</details>

## Python 2 · Phiên mới nhất và xung đột cũ

Nhận các bộ `(key, version, value)` gồm A2=30, A1=10, A2=30, B3=9, B1=2, B1=4. Giữ phiên cao nhất của từng khóa. Nếu có xung đột ở **bất kỳ** phiên nào thì cách ly cả khóa, kể cả khi đã thấy bản mới hơn. Payload ở đây là số nguyên đã chuẩn hóa.

**Kỳ vọng** — giữ `{"A": (2, 30)}` và báo `{"B"}`. Đảo thứ tự vẫn ra cùng kết quả.

<details>
<summary>Xem lời giải và cách mở rộng cho dữ liệu lớn</summary>

```python
def resolve(rows):
    seen, latest, conflicts = {}, {}, set()
    for key, version, value in rows:
        pair = (key, version)
        if pair in seen and seen[pair] != value:
            conflicts.add(key)
        seen[pair] = value
        if key not in latest or version > latest[key][0]:
            latest[key] = (version, value)
    return {k: v for k, v in latest.items() if k not in conflicts}, conflicts

rows = [("A",2,30), ("A",1,10), ("A",2,30), ("B",3,9), ("B",1,2), ("B",1,4)]
assert resolve(rows) == ({"A": (2, 30)}, {"B"})
assert resolve(reversed(rows)) == resolve(rows)
assert resolve([]) == ({}, set())
```

Chỉ giữ latest sẽ bỏ qua mâu thuẫn B1. Với n dòng, m cặp khóa và phiên phân biệt, thời gian trung bình O(n), bộ nhớ O(m). Khi m quá lớn, chia theo khóa bền hoặc sắp xếp ngoài bộ nhớ theo khóa và phiên, quét từng nhóm rồi mới phát kết quả cho khóa đó.

</details>

**Tự chấm mỗi bài trên 5** — một điểm cho grain hoặc hợp đồng, hai điểm cho kết quả đúng toàn bộ mẫu, một điểm cho phản ví dụ mới, một điểm cho giải thích chi phí hoặc phạm vi cần tính lại. Nếu chỉ thuộc cú pháp, hãy đổi điều kiện biên và dự đoán kết quả trước khi chạy lại.

[Mục lục](README.md) · [Phỏng vấn mô phỏng](11_mock_interviews.md)
