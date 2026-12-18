# 07 · SQL cho hành vi sản phẩm và cohort

Hai truy vấn tự chứa dùng SQL với `VALUES`, CTE và phép tổng hợp. Mỗi truy vấn có bộ số riêng và có thể chạy độc lập trong DuckDB. Câu hỏi lấy cảm hứng từ [LapLapTech](../../../05_System_Design_And_Ops/cases/laplaptech_pipeline.md). Tên sự kiện, cột và thời hạn dưới đây đều là giả định minh họa.

## 1. Có chạm tới bước B hay đi từ A tới B?

Một shop, **một dòng kết quả mỗi phiên trong ngày D theo giờ nhận tại máy chủ**. Ví dụ chỉ xét D, ký hiệu A = xem chi tiết, B = so sánh. `minute_of_day` là phút kể từ 00:00 theo giờ Việt Nam. Quy tắc minh họa đòi B muộn hơn A trong cùng ngày, cho phép các bước xen giữa. Không yêu cầu cùng sản phẩm. Thời gian bằng nhau chưa chứng minh thứ tự. Nếu cần thứ tự thao tác trên máy người dùng, phải có đồng hồ hoặc sequence đáng tin cho mục tiêu đó.

Đầu vào đã chọn phiên bản hợp lệ, không NULL khóa và đã đối soát độ phủ. `event_id` duy nhất trong shop. Lấy lần A đầu rồi tìm **lần B đầu sau lần A đó**. Lấy `MIN(B)` trước khi so với A sẽ loại nhầm phiên có trình tự B → A → B.

```sql
WITH events(session_id, event_id, step, minute_of_day) AS (
  VALUES
    ('S1', 1, 'A', 10), ('S1', 2, 'B', 12),
    ('S2', 3, 'B', 11), ('S2', 4, 'A', 14),
    ('S3', 5, 'B',  8), ('S3', 6, 'A', 10), ('S3', 7, 'B', 11),
    ('S4', 8, 'A',  9), ('S4', 9, 'B',  9),
    ('S5',10, 'B',  8), ('S6',11, 'A', 13)
), first_a AS (
  SELECT session_id, MIN(minute_of_day) AS a_at
  FROM events WHERE step = 'A'
  GROUP BY session_id
), per_session AS (
  SELECT a.session_id, a.a_at,
         MIN(b.minute_of_day) AS first_any_b,
         MIN(CASE WHEN b.minute_of_day > a.a_at
                  THEN b.minute_of_day END) AS next_b
  FROM first_a AS a
  LEFT JOIN events AS b ON b.session_id = a.session_id AND b.step = 'B'
  GROUP BY a.session_id, a.a_at
)
SELECT COUNT(*) AS starts, COUNT(first_any_b) AS reached_both,
       COUNT(next_b) AS ordered_pairs,
       ROUND(100.0 * COUNT(next_b) / NULLIF(COUNT(*), 0), 1) AS ordered_pct
FROM per_session
```

| Phiên | A đầu | B bất kỳ đầu | B sau A | Ý nghĩa |
| --- | ---: | ---: | ---: | --- |
| S1 | 10 | 12 | 12 | Đạt |
| S2 | 14 | 11 | — | Đảo thứ tự |
| S3 | 10 | 8 | 11 | Đạt nhờ B thứ hai |
| S4 | 9 | 9 | — | Chưa rõ thứ tự |
| S6 | 13 | — | — | Giữ trong mẫu dù thiếu B |

S5 chỉ có B. Có 6 phiên quan sát, 5 có bước A trong ngày, 4 chạm cả hai (80% trên 5), 2 đúng thứ tự (40% trên 5). Cột `starts` đếm phiên **có A**, kể cả khi có B trước A. Khi không có A, trả tỷ lệ NULL. Đặt điều kiện `b.step` vào `WHERE` sau LEFT JOIN sẽ làm mất S6.

**Biến thể.** Nếu yêu cầu tồn tại cặp cách nhau tối đa 5 phút, A ở 1 và 10, B ở 11 thì lấy A đầu sẽ bỏ sót. Khi đó dùng `EXISTS` cho từng lần A với điều kiện `a.time < b.time AND b.time <= a.time + 5` rồi gộp về phiên. Khi cho qua nửa đêm, đọc thêm biên D+1, nhóm theo ngày bắt đầu của A, xác nhận cửa sổ đã khép. Khi có nhiều shop/ngày, khóa nối, nhóm và kiểm uniqueness phải chứa đủ các chiều đó.

## 2. Ai trở lại vào đúng D7?

Đo ngày lịch địa phương thứ 7 sau ngày kích hoạt, khác “có trở lại bất kỳ lúc nào trong tuần đầu”. Một tenant, một dòng kích hoạt đầu tiên mỗi account từ lịch sử đủ. `day_no` là chỉ số ngày liên tục đã đổi múi giờ. Nguồn hoạt động được xác nhận đầy đủ **đến hết ngày 10**, kể cả các ngày có 0 sự kiện. Không dùng `MAX(day_no)` để suy ra điều này.

```sql
WITH activated(account_id, start_day) AS (
  VALUES ('A', 1), ('B', 1), ('C', 1), ('D', 3), ('E', 4)
), activity(account_id, day_no) AS (
  VALUES ('A', 8), ('A', 8), ('B', 7), ('C', 8), ('C', 9), ('E', 5)
), observed AS (
  SELECT DISTINCT account_id, day_no FROM activity
), eligible AS (
  SELECT account_id, start_day FROM activated WHERE start_day + 7 <= 10
)
SELECT e.start_day, COUNT(*) AS eligible_n, COUNT(o.account_id) AS back_n,
       ROUND(100.0 * COUNT(o.account_id) / NULLIF(COUNT(*), 0), 1) AS d7_pct
FROM eligible AS e
LEFT JOIN observed AS o
  ON o.account_id = e.account_id AND o.day_no = e.start_day + 7
GROUP BY e.start_day
ORDER BY e.start_day
```

| Ngày kích hoạt | Đủ tuổi | Quay lại đúng D7 | Tỷ lệ |
| --- | ---: | ---: | ---: |
| 1 | 3 | 2 | 66,7% |
| 3 | 1 | 0 | 0% |

A chỉ tính một lần. B trở lại ngày 7 tức D6. D có đủ thời gian quan sát. E chưa đủ tuổi nên ngày 4 chưa xuất hiện. Tỷ lệ gộp là 2/4, tức 50%. Cohort này khác [tỷ lệ vẫn trả phí giữa hai mốc](06_sql_case_and_reconciliation.md).

## 3. Đưa vào pipeline

- Lưu `event_time`, `received_at` và `ingested_at` riêng. Nếu A đến muộn, tính lại **toàn phiên** cùng ngày liên quan. Nếu sửa ngày kích hoạt, làm mới cả cohort cũ và mới, kể cả khi nhóm cũ trở thành rỗng.
- Đối soát `ordered_pairs ≤ reached_both ≤ starts` và `back_n ≤ eligible_n`. Thử mất cả phân vùng B, các bất đẳng thức vẫn đúng. Cần so coverage với manifest hoặc số nguồn độc lập.
- Duy trì cờ phiên và account ở grain gốc để thay đổi bộ lọc không nhân mẫu. Công bố kèm ngày đầy đủ cuối cùng, quy tắc bước, phiên bản định danh và tỷ lệ không ghép được.

Xem [bản thiết kế từ nguồn tới quyết định](../../../05_System_Design_And_Ops/cases/product_funnel.md), [JOIN](02_joins_for_analysis.md), [window](03_windows_for_analysis.md) và [tài liệu CTE](https://www.postgresql.org/docs/current/queries-with.html). Gợi ý chủ đề từ *SQL for Data Analysis*, phần phân tích cohort trong [tủ sách SQL](https://github.com/tunguyenn99/thu_vien_cua_xom_data/tree/25c0a2066d4dcbcfc62f1acc0e3cbcca7dd6176c/02_Data_Tools/SQL).
