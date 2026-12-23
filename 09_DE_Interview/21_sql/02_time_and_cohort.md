# S05–S08 · Phân tích theo thời gian

[Bộ đề SQL](README.md) · [Bài trước](01_joins_and_rank.md) · [Bài tiếp theo](03_pipeline.md)

Các ngày là số thứ tự liên tục từ một ngày gốc theo giờ Việt Nam. Ngày 4 luôn cách ngày 1 đúng ba ngày lịch. Khi dùng dữ liệu thật, đổi timestamp về ngày nghiệp vụ rồi dùng kiểu DATE hoặc số ngày kể từ ngày gốc. Trừ hai mã YYYYMMDD sẽ sai khi qua tháng.

## S05 · Tổng trượt ba ngày và tăng trưởng ngày · 15 phút

**Đề.** Ngày 1 bán 10. Ngày 2 không có giao dịch và đã xác nhận đủ nguồn. Ngày 3 bán 20 và 10. Ngày 4 bán 20. Trả đủ bốn ngày, doanh thu, tổng ba ngày lịch gồm hôm nay và phần trăm thay đổi so với hôm qua. Chỉ hiển thị tổng khi đủ ba ngày. Mẫu số 0 thì để NULL.

<details>
<summary>Gợi ý · Ba dòng có luôn là ba ngày?</summary>

Gộp theo ngày trước, nhưng khi ấy ngày 2 vẫn chưa tồn tại. Bù lịch trước khi tính cả LAG lẫn SUM.

</details>

<details>
<summary>Lời giải · Vẽ bốn dòng sau khi nối lịch</summary>

```sql
WITH calendar(d) AS (VALUES (1),(2),(3),(4)),
sales(d, amount) AS (VALUES (1,10),(3,20),(3,10),(4,20)),
daily AS (
  SELECT d, SUM(amount) AS revenue FROM sales GROUP BY d
), filled AS (
  SELECT c.d, COALESCE(s.revenue,0) AS revenue
  FROM calendar c LEFT JOIN daily s ON c.d = s.d
), metrics AS (
  SELECT d, revenue, LAG(revenue) OVER (ORDER BY d) AS prev,
         COUNT(*) OVER w AS n_days, SUM(revenue) OVER w AS rolling
  FROM filled
  WINDOW w AS (ORDER BY d ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)
)
SELECT d, revenue, CASE WHEN n_days = 3 THEN rolling END AS total_3d,
       ROUND(100.0 * (revenue - prev) / NULLIF(prev,0),2) AS growth_pct
FROM metrics ORDER BY d
```

| Ngày | Doanh thu | Tổng 3 ngày | Tăng trưởng % |
| ---: | ---: | ---: | ---: |
| 1 | 10 | NULL | NULL |
| 2 | 0 | NULL | −100 |
| 3 | 30 | 40 | NULL |
| 4 | 20 | 50 | −33,33 |

**Bẫy.** Bỏ ngày 2, số của ngày 4 có thể thành 10 + 30 + 20 = 60. Người phỏng vấn hỏi nếu chỉ báo cáo ngày 4? Đọc đủ ngày 2–4 rồi mới lọc ngày 4 sau window.

**Đổi giả định.** Nếu ngày 2 chưa chốt, giữ doanh thu NULL kèm trạng thái. Dùng COUNT(revenue) kiểm đủ ba ngày có số, chặn tổng thiếu. Nếu dùng RANGE theo ngày trên lịch thưa, có thể cộng đúng phạm vi ngày đã có nhưng vẫn không tự tạo hàng cho ngày 2.

</details>

## S06 · Người đăng nhập ít nhất ba ngày liên tiếp · 15 phút

**Đề.** A hoạt động ở các ngày 1, 1, 2, 3, 5, 6, 7. B hoạt động ở 2, 4, 5. Trả **tất cả** chuỗi liên tiếp dài từ ba ngày của từng người, mỗi chuỗi có ngày bắt đầu, kết thúc và độ dài.

<details>
<summary>Lời giải · Vì sao lấy ngày trừ số thứ tự?</summary>

Khử trùng về người và ngày. Trong một chuỗi liền, ngày tăng 1 và số thứ tự cũng tăng 1, nên hiệu không đổi. Khi hụt ngày, hiệu tăng. Với A, các hiệu là 0, 0, 0, 1, 1, 1. Với B các hiệu là 1, 2, 2. Nhóm cả người lẫn hiệu để không trộn hai người.

```sql
WITH events(uid, d) AS (
  VALUES ('A',1),('A',1),('A',2),('A',3),('A',5),('A',6),('A',7),
         ('B',2),('B',4),('B',5)
), days_seen AS (
  SELECT DISTINCT uid, d FROM events
), islands AS (
  SELECT uid, d, d - ROW_NUMBER() OVER (
    PARTITION BY uid ORDER BY d
  ) AS grp
  FROM days_seen
)
SELECT uid, MIN(d) AS start_day, MAX(d) AS end_day, COUNT(*) AS n
FROM islands GROUP BY uid, grp HAVING COUNT(*) >= 3
ORDER BY uid, start_day
```

**Kết quả.** `(A,1,3,3), (A,5,7,3)`. Hai chuỗi cùng độ dài đều phải trả. Thêm ngày 4 cho A thì chỉ còn `(A,1,7,7)`.

**Cách khác.** Đánh dấu đầu nhóm bằng LAG rồi SUM tích lũy cờ đầu nhóm. Dài hơn, nhưng phù hợp khi cho phép cách nhau đến hai ngày hoặc cần [tách phiên sau một khoảng nghỉ](../10_live_coding.md#sql-3--tách-phiên-khi-trùng-timestamp). Nếu chỉ xét ngày làm việc, đổi d thành thứ tự trong lịch làm việc.

</details>

## S07 · Retention D1, cohort chưa đủ tuổi · 15 phút

**Đề.** A đăng ký ngày 1, B ngày 1, C ngày 2, D ngày 3. Log hoạt động có A ngày 1 và hai lượt ngày 2, B ngày 3, C ngày 2. Nguồn đã đủ tới hết ngày 3. Tính theo ngày đăng ký, trả số người đăng ký, số quay lại **đúng ngày kế tiếp** và tỷ lệ. Cohort chưa đủ tuổi vẫn hiện.

<details>
<summary>Lời giải · Giữ người không quay lại và tách chưa biết khỏi 0</summary>

**Nói trước.** “Em chốt D1 theo ngày lịch, không phải 24 giờ trượt. Mẫu số lấy từ đăng ký. Em chỉ tính nếu ngày cần quan sát đã đóng.”

```sql
WITH registrations(uid, d) AS (VALUES ('A',1),('B',1),('C',2),('D',3)),
events(uid, d) AS (VALUES ('A',1),('A',2),('A',2),('B',3),('C',2)),
active AS (
  SELECT DISTINCT uid, d FROM events
), cohorts AS (
  SELECT r.d, COUNT(*) AS n, COUNT(a.uid) AS returned
  FROM registrations r LEFT JOIN active a
    ON r.uid = a.uid AND a.d = r.d + 1
  GROUP BY r.d
)
SELECT d, n,
       CASE WHEN d + 1 <= 3 THEN returned END AS d1_users,
       CASE WHEN d + 1 <= 3 THEN 1.0 * returned / NULLIF(n,0) END AS d1_rate
FROM cohorts ORDER BY d
```

**Kết quả.** Ngày 1 có 2 người, chỉ A trở lại, tỷ lệ 0,5. B quay lại D2. Ngày 2 có 1 người và 0 quay lại, tỷ lệ 0. Ngày 3 có 1 người, hai cột D1 đều NULL.

**Bẫy.** Đưa điều kiện ngày vào WHERE làm mất B, C, D. Bỏ DISTINCT làm ngày 1 thành 2/3. Không lấy MAX ngày log thay bằng chứng nguồn đủ. Nếu có lỗ giữa kỳ, nối lịch đã chốt từng ngày.

**Hỏi tiếp.** D1 gộp cả đợt? Chỉ dùng cohort đủ tuổi, cộng tử và mẫu riêng được 1/3. Trung bình hai tỷ lệ cho 1/4, tương ứng mỗi ngày có trọng số bằng nhau.

</details>

## S08 · Funnel đúng thứ tự trong 30 phút · 20 phút

**Đề.** Trả mỗi người từng xem sản phẩm cùng lần xem đầu tiên **dẫn tới mua thành công** nếu có. Chuỗi phải là xem → thêm giỏ → mua, tăng nghiêm ngặt theo phút, mua trong tối đa 30 phút từ lần xem. Các sự kiện thuộc cùng một sản phẩm, không yêu cầu liên tiếp. A xem 0, thêm 3, mua 31. B mua 1, xem 2, thêm 4. C xem 0 và 20, thêm 25, mua 50. D xem 3, thêm 3, mua 4.

<details>
<summary>Gợi ý · Vì sao không lấy MIN cho từng loại sự kiện của mỗi người?</summary>

C có lần xem đầu tiên quá sớm, lần thứ hai lại hợp lệ. B có đủ loại nhưng sai thứ tự. Giữ từng lần xem làm điểm bắt đầu trước khi chọn một kết quả mỗi người.

</details>

<details>
<summary>Lời giải · Tìm bước sớm nhất hợp lệ sau mỗi bước</summary>

```sql
WITH events(uid, kind, t) AS (
  VALUES ('A','view',0),('A','cart',3),('A','buy',31),
         ('B','buy',1),('B','view',2),('B','cart',4),
         ('C','view',0),('C','view',20),('C','cart',25),('C','buy',50),
         ('D','view',3),('D','cart',3),('D','buy',4)
), starts AS (
  SELECT DISTINCT uid, t AS t0 FROM events WHERE kind = 'view'
), carts AS (
  SELECT s.uid, s.t0, MIN(e.t) AS t1
  FROM starts s LEFT JOIN events e
    ON s.uid = e.uid AND e.kind = 'cart'
   AND e.t > s.t0 AND e.t <= s.t0 + 30
  GROUP BY s.uid, s.t0
), paths AS (
  SELECT c.uid, c.t0, MIN(e.t) AS t2
  FROM carts c LEFT JOIN events e
    ON c.uid = e.uid AND e.kind = 'buy'
   AND e.t > c.t1 AND e.t <= c.t0 + 30
  GROUP BY c.uid, c.t0
)
SELECT uid, MIN(CASE WHEN t2 IS NOT NULL THEN t0 END) AS first_good_view
FROM paths GROUP BY uid ORDER BY uid
```

**Kiểm tay.** A quá hạn một phút. B mua trước khi xem. C có 20 → 25 → 50 vừa đúng biên. D không thỏa 3 < 3. Trả A NULL, B NULL, C 20, D NULL.

**Vì sao lấy giỏ sớm nhất?** Cố định một lần xem, mọi lần mua sau giỏ muộn cũng sau giỏ sớm, còn hạn cuối chỉ phụ thuộc lần xem. Nếu đề yêu cầu mua trong 5 phút sau giỏ, cách này có thể sai. Với xem 0, thêm 1 và 9, mua 10 thì phải giữ giỏ 9.

**Tối ưu.** Lọc loại và phạm vi thời gian trước khi nối, giữ thêm 30 phút sau kỳ cho lần xem sát biên nếu đã đủ dữ liệu. Đếm số cặp sinh ra ở từng bước. Với nhiều sản phẩm hoặc tenant, bổ sung khóa liên quan vào tất cả bước. Nếu một lần mua chỉ được gán một lần xem, chốt quy tắc phân bổ riêng.

</details>

[Đọc thêm về funnel và cohort](../../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md) · [S09–S12 · SQL cho DE](03_pipeline.md#s09--một-giao-dịch-nhiều-phiên--12-phút)
