# Tự kiểm tra đầu vào · 45 phút

Đề tự biên soạn để tìm phần còn yếu. Thời lượng và điểm do thư viện đề xuất. [VinUni công bố nhóm năng lực đánh giá](https://vinuni.edu.vn/aithucchien/). Đề dưới đây không dự báo đề thi, ngôn ngữ bắt buộc hay ngưỡng tuyển chọn.

Lần đầu tự làm trên giấy hoặc trình soạn thảo. Ghi cả giả định và lý do. Lần hai dùng đáp án để tìm đúng bước suy luận sai. Mỗi phần 5 điểm.

## A · Logic và số học · 8 phút

1. Trong 80 lô, 20 lô trễ, 15 lô thiếu tệp, 8 lô gặp cả hai. Bao nhiêu lô gặp đúng một lỗi và bao nhiêu lô không gặp lỗi nào trong hai loại? (2 điểm)
2. Điều kiện “nếu dữ liệu đã phát hành thì có người duyệt” bị bác bỏ bởi quan sát nào? Một bản đã duyệt nhưng chưa phát hành có đủ để bác bỏ không? (1 điểm)
3. Tốc độ xử lý tăng 25%, khối lượng không đổi. Thời gian cũ 100 phút, trong đó mất 20 phút khởi động cố định. Tính thời gian mới và tỷ lệ tiết kiệm. (2 điểm)

<details>
<summary>Đáp án A</summary>

1. Chỉ trễ là 12, chỉ thiếu là 7. Đúng một lỗi có 19. Tổng gặp ít nhất một lỗi là 27, còn 53 lô ngoài hai nhóm.
2. Cần tìm bản đã phát hành mà không được duyệt. Bản đã duyệt nhưng chưa phát hành không vi phạm mệnh đề.
3. Phần xử lý mất 80/1,25 = 64 phút. Tổng 84 phút, giảm 16%. Lỗi dễ mắc là giảm 25% cả thời gian khởi động.

Ôn [logic và hàm số](../manual/math/00_logic_functions.md).

</details>

## B · Python · 12 phút

Viết hàm nhận danh sách `(mã, phút_nhận, số_dòng)` và một cutoff. Giữ bản mới nhất đã nhận **tới hết** cutoff cho mỗi mã. Bản lặp giống hệt chỉ tính một lần. Nếu các bản tại phút mới nhất mâu thuẫn thì đưa mã vào tập cần kiểm. Trả tổng số dòng hợp lệ và tập mã cần kiểm. Đầu vào có thể đảo thứ tự, số dòng là số nguyên không âm.

Dữ liệu A/3/10, A/5/8, A/5/8, B/4/7, B/4/9, B/6/11, C/8/4. Tự tính trước ở cutoff 5 và 6. Cho 1 điểm mỗi ý gồm cutoff, bản mới nhất, khử trùng, cách ly và test đổi thứ tự.

<details>
<summary>Đáp án B · một lần duyệt</summary>

```python
def summarize(rows: list[tuple[str, int, int]], cutoff: int) -> tuple[int, set[str]]:
    """Tổng hợp các mã có một giá trị rõ ràng ở phút mới nhất."""
    latest: dict[str, tuple[int, int]] = {}
    conflicts: set[str] = set()
    for key, minute, count in rows:
        if minute > cutoff:
            continue
        if key not in latest or minute > latest[key][0]:
            latest[key] = (minute, count)
            conflicts.discard(key)
        elif minute == latest[key][0] and count != latest[key][1]:
            conflicts.add(key)
    total = sum(value for key, (_, value) in latest.items() if key not in conflicts)
    return total, conflicts


rows = [("A", 3, 10), ("A", 5, 8), ("A", 5, 8), ("B", 4, 7),
        ("B", 4, 9), ("B", 6, 11), ("C", 8, 4)]
assert summarize(rows, 5) == (8, {"B"})
assert summarize(rows[::-1], 5) == (8, {"B"})
assert summarize(rows, 6) == (19, set())
assert summarize([], 6) == (0, set())
```

Thời gian trung bình O(n), bộ nhớ O(k) theo số mã. Ở phút 6, B có bản mới rõ ràng nên hết xung đột theo hợp đồng này. Nếu nghiệp vụ yêu cầu giữ mọi xung đột lịch sử, cần thêm bảng theo mã và phiên. So với [bài Python 2](../../09_DE_Interview/10_live_coding.md).

</details>

## C · Đọc dữ liệu · 10 phút

Một nhóm muốn đo tỷ lệ khách có đơn trong tháng. Danh sách khách đủ điều kiện gồm A, B, C, D. Bảng đơn có (A,01), (A,02), (B,03), (B,03), (E,04). Giả sử cùng tháng, nguồn đã đóng và các đơn hợp lệ.

1. Chọn mẫu số, tử số và tỷ lệ. (2 điểm)
2. Vì sao JOIN trực tiếp rồi đếm dòng có thể ra đáp án sai? Viết pseudo-code hoặc SQL. (2 điểm)
3. Nên xử lý E thế nào? (1 điểm)

<details>
<summary>Đáp án C · SQL minh họa bằng DuckDB</summary>

Có 2/4 khách đủ điều kiện có đơn, tức 50%. A chỉ được tính một lần dù có hai đơn. Giữ cả C và D trong mẫu số. E không thuộc tập đã chốt, cần tra nguyên nhân riêng. Nếu phát hiện danh sách khách thiếu, phải xét sửa cả mẫu số.

```sql
WITH eligible(id) AS (VALUES ('A'),('B'),('C'),('D')),
orders(id, oid) AS (
  VALUES ('A','01'),('A','02'),('B','03'),('B','03'),('E','04')
), buyers AS (
  SELECT DISTINCT id FROM orders
)
SELECT COUNT(b.id) AS buyers, COUNT(*) AS eligible_count,
       COUNT(b.id) * 1.0 / NULLIF(COUNT(*), 0) AS rate
FROM eligible e LEFT JOIN buyers b ON e.id = b.id
```

Truy vấn giả định eligible đã duy nhất theo khách. Nếu muốn tính doanh thu, cần kiểm khóa đơn và giải quyết xung đột số tiền thay vì chỉ lấy danh sách người mua. Ôn [JOIN và grain](../../01_Foundation/02_SQL/manual/02_joins_for_analysis.md).

</details>

## D · Xử lý tình huống · 15 phút

Báo cáo cần giao lúc 07:00. Lúc 06:45 chỉ 8/10 nguồn đã đóng. Số đơn giảm 35% so với hôm qua. Một trợ lý AI kết luận chương trình khuyến mãi thất bại và đề xuất tắt chiến dịch. Hãy viết phản hồi tối đa năm câu, nêu phép kiểm và quyết định có thể đưa ra ngay.

<details>
<summary>Gợi ý phản hồi và 5 ý chấm</summary>

“Lúc 06:45 mới có 8 trong 10 nguồn chốt số nên mức giảm 35% chưa đủ để quy cho chiến dịch. Em sẽ so cùng 8 nguồn ở cùng thời điểm ngày trước và kiểm hai nguồn còn thiếu thường đóng góp bao nhiêu. Em sẽ kiểm thêm số lượt tiếp cận, đơn trên mỗi lượt và thay đổi cách ghi nhận. Em đề nghị giữ quyết định về chiến dịch cho tới khi có dữ liệu đủ và phương án đối chứng phù hợp. Trước 07:00 em sẽ cập nhật tình trạng, ghi rõ phần chưa đủ nếu phải giao bản tạm.”

Mỗi ý được 1 điểm gồm nhận ra thiếu nguồn, so phạm vi tương đương, nêu giả thuyết khác, tránh kết luận nhân quả và đưa hành động có mốc cập nhật. Ôn [điều tra và thử nghiệm](../../00_Business_And_Insight/manual/04_diagnosis_and_experiments.md).

</details>

## Dùng kết quả để chọn bài

Nếu một phần dưới 4/5, bắt đầu bằng phần đó kể cả khi tổng cao. Sau khi ôn, đổi một giả định rồi làm lại. Thử thêm dòng B/6/13, bỏ khách C khỏi danh sách hoặc đổi thời hạn bàn giao. Đánh giá lại từng bước bằng chứng.

[Quay lại lộ trình](README.md)
