# S09–S12 · SQL cho vòng Data Engineer

[Chọn dạng bài](README.md) · [Luyện trả lời watermark](../19_watermark_cases.md)

Mỗi khối SQL chạy độc lập trong DuckDB. Thử viết truy vấn trước khi mở đáp án. Các mốc dùng phút tính từ đầu ca, không đổi ngày trong dữ liệu mẫu.

## S09 · Một giao dịch, nhiều phiên · 12 phút

**Đề.** Tính số đơn hiện hành và tổng tiền theo shop. Bản ghi gồm shop, đơn, phiên, thao tác và tiền. A có x phiên 1 giá 50, x phiên 2 giá 70 gửi hai lần, y phiên 1 giá 20 rồi xóa ở phiên 2. B cũng có x phiên 1 giá 30. Phiên tăng trong từng đơn của từng shop. Các bản lặp cùng phiên giống hệt nhau. Chỉ trả shop còn đơn.

<details>
<summary>Lời giải · Khóa nghiệp vụ khác khóa bản ghi</summary>

Nói trước “Em cần một hàng cho mỗi shop và đơn trước khi tính tiền. Em xếp cả bản xóa, rồi mới xét đơn nào còn hiệu lực.”

```sql
WITH changes(shop, id, ver, op, amount) AS (
  VALUES ('A','x',1,'U',50), ('A','x',2,'U',70), ('A','x',2,'U',70),
         ('A','y',1,'U',20), ('A','y',2,'D',NULL), ('B','x',1,'U',30)
), versions AS (
  SELECT DISTINCT shop, id, ver, op, amount FROM changes
), ranked AS (
  SELECT *, ROW_NUMBER() OVER (
    PARTITION BY shop, id ORDER BY ver DESC
  ) AS rn
  FROM versions
)
SELECT shop, COUNT(*) AS orders, SUM(amount) AS revenue
FROM ranked WHERE rn = 1 AND op = 'U'
GROUP BY shop ORDER BY shop
```

**Kiểm tay.** 6 dòng → 5 phiên khác nhau → 3 bản mới nhất → 2 đơn sống. Kết quả `(A,1,70), (B,1,30)`. Lọc D trước xếp hạng làm A sai thành 90. Bỏ shop khỏi khóa làm mất x của B.

**Hỏi tiếp.** Nếu x phiên 2 có cả 70 và 80? Sau `versions`, nhóm theo shop, id, ver và tìm `HAVING COUNT(*) > 1`. Dừng hoặc cách ly cả khóa theo hợp đồng. Thêm thời gian nhận để phá hòa không chứng minh giá nào đúng. Với lịch sử rất lớn có thể gộp lấy MAX phiên rồi nối lại, nhưng phải bảo đảm một dòng mỗi phiên.

</details>

## S10 · Trang thứ hai có ba dòng trùng giây ở biên · 10 phút

**Đề.** Ảnh nguồn cùng [W1](../19_watermark_cases.md#w1--api-đơn-hàng-bản-sửa-đến-muộn-và-lỗi-giữa-hai-trang), lấy 09:30 làm phút 0. Khoảng đọc [0,45). A ở phút 26, B, C, D cùng ở 35, E ở 45. Trang 1 trả A và B. Viết truy vấn trả tối đa 2 dòng kế tiếp, cùng ảnh, sắp tăng theo giờ sửa rồi ID.

<details>
<summary>Lời giải · Giữ hai cận cố định và thay vị trí trong ảnh</summary>

Tách hai tập không giao nhau. Một tập cùng phút nhưng ID lớn hơn B. Tập kia có phút lớn hơn 35. Cả hai phải nằm trong khoảng gốc.

```sql
WITH src(id, minute_no) AS (
  VALUES ('A',26),('B',35),('C',35),('D',35),('E',45)
)
SELECT id, minute_no
FROM src
WHERE minute_no >= 0 AND minute_no < 45
  AND (minute_no > 35 OR (minute_no = 35 AND id > 'B'))
ORDER BY minute_no, id
LIMIT 2
```

**Kiểm tay.** `(C,35), (D,35)`. Sau D được rỗng. Nếu chỉ dùng `> 35` sẽ ra rỗng ngay trang hai. Nếu dùng `>= 35` sẽ lặp B. Thử tăng biên trên thành 46, trang sau D phải có E.

**Hỏi tiếp.** Nếu mỗi ID có nhiều phiên cùng giây, thêm phiên vào thứ tự và cursor để tạo thứ tự duy nhất. Đòi khóa khác NULL và cùng quy tắc so ID qua mọi trang. Với DB có chỉ mục phù hợp, tìm tiếp từ khóa cuối có thể tránh bỏ qua hàng loạt dòng như OFFSET. Kiểm kế hoạch thực thi. Cursor trang chưa phải mốc nạp bền.

</details>

## S11 · Tìm watermark liên tục khi mất cả bản ghi · 18 phút

**Đề.** Bốn slot 1–4 dài 15 phút từ 09:00. Nguồn A có biên nhận hợp lệ của 1, 3, 4, slot 3 rỗng có xác nhận. Nguồn B có đủ, slot 2 gửi lặp. C chưa có biên nhận nào. Giả sử biên nhận đạt còn hiệu lực và các lần lặp khớp nhau. Trả số phút kể từ 09:00 có thể xác nhận **liên tục** cho từng nguồn.

<details>
<summary>Gợi ý · Phải có một dòng cho cả nguồn C</summary>

Bắt đầu từ lịch phải có. Tìm slot đầu tiên thiếu. Nếu slot 2 thiếu, đã hoàn thành đúng một slot dù slot 4 cũng có dữ liệu.

</details>

<details>
<summary>Lời giải · Dựng lịch, tìm lỗ đầu tiên, đổi sang phút</summary>

```sql
WITH sources(src) AS (VALUES ('A'),('B'),('C')),
slots(slot_no) AS (VALUES (1),(2),(3),(4)),
receipts(src, slot_no, n_rows) AS (
  VALUES ('A',1,8),('A',3,0),('A',4,2),
         ('B',1,1),('B',2,3),('B',2,3),('B',3,1),('B',4,2)
), ok AS (
  SELECT DISTINCT src, slot_no FROM receipts
), coverage AS (
  SELECT s.src, t.slot_no, o.src IS NULL AS missing
  FROM sources s CROSS JOIN slots t
  LEFT JOIN ok o ON o.src = s.src AND o.slot_no = t.slot_no
)
SELECT src, 15 * COALESCE(
  MIN(CASE WHEN missing THEN slot_no END) - 1, MAX(slot_no)
) AS confirmed_minutes
FROM coverage GROUP BY src ORDER BY src
```

**Kiểm tay.** `coverage` có 12 dòng. A thiếu slot 2 → 15. B không thiếu → 60. C thiếu ngay slot 1 → 0. Thêm `('A',2,5)` vào receipts thì A lên 60. Đếm số slot đạt của A lúc đầu cho 45, dùng MAX cho 60, cả hai đều sai.

**Hỏi tiếp.** Nếu slot dài ngắn khác nhau? Lấy giờ bắt đầu của khoảng đầu tiên thiếu hoặc cận cuối lịch khi đủ. Xác nhận lịch không có lỗ và không tự chồng. Với rất nhiều nguồn chỉ sinh các khoảng phải giao kể từ mốc bền, tránh nhân toàn lịch sử với mọi nguồn.

</details>

## S12 · Hai hệ thống cùng tổng tiền vẫn lệch dữ liệu · 15 phút

**Đề.** Cùng ảnh chốt, cùng tiền tệ, khóa duy nhất khác NULL, tiền luôn biết. Nguồn có A 100, B 50, C 30. Đích có A 90, B 50, D 40. Trả từng ID lệch, loại lỗi và chênh lệch đích trừ nguồn.

<details>
<summary>Lời giải · Giữ cả khóa chỉ xuất hiện một bên</summary>

```sql
WITH src(id, amt) AS (VALUES ('A',100),('B',50),('C',30)),
dst(id, amt) AS (VALUES ('A',90),('B',50),('D',40)),
compared AS (
  SELECT COALESCE(s.id,d.id) AS id,
         CASE WHEN s.id IS NULL THEN 'extra'
              WHEN d.id IS NULL THEN 'missing'
              WHEN s.amt <> d.amt THEN 'changed'
              ELSE 'match' END AS reason,
         COALESCE(d.amt,0) - COALESCE(s.amt,0) AS delta
  FROM src s FULL OUTER JOIN dst d ON s.id = d.id
)
SELECT id, reason, delta FROM compared
WHERE reason <> 'match' ORDER BY id
```

**Kiểm tay.** Hai bên cùng 3 khóa, tổng 180. A changed −10, C missing −30, D extra +40. Tổng chênh bằng 0 nhưng tổng trị tuyệt đối là 80. B khớp nên không trả ra.

**Hỏi tiếp.** Nếu tiền được phép NULL, kiểm khác biệt bằng `IS DISTINCT FROM` và giữ riêng trạng thái chưa biết. Nếu một bên có nhiều dòng mỗi ID, xác nhận cần cộng các khoản độc lập hay lấy phiên cuối rồi mới nối. Nếu hệ SQL thiếu FULL JOIN, ghép bằng UNION ALL một LEFT JOIN từ nguồn và phần chỉ có ở đích dùng NOT EXISTS.

</details>

[Quay lại bộ đề SQL](README.md) · [Bảo vệ phương án dữ liệu đến trễ](../19_watermark_cases.md)
