# NAB · Rebuild a reliability report as of last Friday

[Đề và nguồn tham khảo Q97–Q104](../04_nab.md) · [Hướng dẫn và thang điểm](README.md)

**Buổi mô phỏng 90 phút.** Tự vẽ trước khi mở đáp án. Mọi SLA, số liệu và lựa chọn công nghệ trong bài là giả định luyện tập.

## Vòng 1 · Kiến trúc dữ liệu · 25 phút

**Interviewer.** “Leadership wants a daily change failure rate and an exact copy of what the board saw last Friday. Tickets may be linked to deployments a week later. How would you design the reporting system?”

**Khi ứng viên hỏi lại**, một đợt triển khai được tính nếu đã đủ 24 giờ quan sát. Chỉ xét sự cố trong khoảng từ lúc triển khai đến trước giờ thứ 24, có liên kết được xác nhận và đã biết tại thời điểm chốt. Báo cáo ngày dùng lịch Sydney. Thời lượng được tính bằng giờ thực trôi qua.

<details>
<summary>Trả lời bằng tiếng Anh rồi đi qua kiến trúc</summary>

“I would keep two outputs. The published report preserves what the board saw, including its data cutoff and metric version. A revised report reflects later evidence. I would count an eligible deployment once, even if five incidents were linked to it.”

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  D["Deployment events"] --> A["Append-only history"]
  T["Incident and link revisions"] --> A
  A --> B["Select versions known at cutoff"]
  B --> C["Eligible deployments and confirmed links"]
  S["Service coverage by region"] --> G{"Coverage complete?"}
  C --> G
  G -->|Yes| M["SQL mart by service and day"]
  G -->|No| X["Publish coverage warning"]
  M --> P["Immutable board release"]
  M --> R["Latest revised report"]
```

**Bảo vệ thiết kế.** Lưu fact deployment theo dịch vụ và ID triển khai, lịch sử liên kết theo cặp deployment–incident, phiên và giờ biết. Nếu liên kết bị thu hồi, chọn phiên mới nhất đã biết rồi kiểm trạng thái. Chốt phiên trách nhiệm dịch vụ theo thời gian. Lưu riêng kết quả đã gửi, bộ lọc, mốc đủ dữ liệu, ID đầu vào và phiên SQL.

Với lịch báo cáo ngày, nạp theo lô vào kho SQL và dùng dbt kiểm quan hệ, tính duy nhất và điều kiện thời gian. Chỉ tách thêm đường streaming nếu cần cảnh báo vận hành tức thời. Hạn chế quyền đọc nội dung ticket, đưa các trường cần thiết đã duyệt vào mart.

</details>

## Vòng 2 · System design và sự cố · 25 phút

**Interviewer.** “Our change failure rate fell from 10% to 6%. Would you announce a 40% improvement?” Kỳ trước có Đông 6/60 và Tây 4/40. Kỳ này có Đông 3/50. Nguồn sự cố của Tây bị gián đoạn, log triển khai cho thấy 50 đợt đủ tuổi ở Tây. Một giờ sau nhận lại 9 đợt có sự cố ở Tây.

<details>
<summary>Hướng xử lý dưới áp lực và số liệu cần tính</summary>

“East improved from 10% to 6%, a four percentage point drop. We have no comparable figure for West yet. I would show East separately and keep the bank-wide figure pending.”

Trước khi bù, 6% là của Đông. Lấy 3/100 thành 3% tương đương giả định Tây không có sự cố. Khi đủ, hai vùng có (3 + 9) / (50 + 50) = 12%, tăng 2 điểm phần trăm so với kỳ trước. Ghi phiên chỉnh sửa và thông báo cho người đã nhận số tạm.

**Hỏi sâu.** Làm sao ngăn tái diễn? Dùng danh sách nguồn kỳ vọng có phiên, mốc hoàn tất độc lập và kiểm theo vùng. Giữ mẫu số của kỳ thiếu để hiển thị độ phủ. Thử tắt riêng nguồn Tây trên dữ liệu giả và xác minh dashboard không hiển thị màu xanh cho toàn hệ thống.

</details>

## Vòng 3 · Live coding · 40 phút

### SQL · 22 phút · Which deployments were known to have failed?

Dùng số giờ từ cùng mốc UTC. D1 và D2 triển khai ở giờ 0, D3 ở giờ 10. D1 có sự cố giờ 7 nhưng chỉ biết từ giờ 28. D2 có sự cố đúng giờ 24, biết ngay lúc đó. D3 có sự cố giờ 11, biết giờ 12. Các liên kết đều đã xác nhận, chưa có thu hồi. Trả số đợt đủ tuổi và số đợt có sự cố ở giờ 24 và 36. Kỳ vọng `(24,2,0)` và `(36,3,2)`.

<details>
<summary>Reasoning and DuckDB solution</summary>

“I apply two clocks. The incident must fall inside the observation window, and the link must be known by the cutoff. The deployment also needs a full day of observation.”

```sql
WITH deploy(id, started) AS (VALUES ('D1',0),('D2',0),('D3',10)),
links(id, happened, known) AS (
  VALUES ('D1',7,28),('D2',24,24),('D3',11,12)
), cuts(t) AS (VALUES (24),(36)),
eligible AS (
  SELECT c.t, d.id, d.started
  FROM cuts c JOIN deploy d ON d.started + 24 <= c.t
)
SELECT e.t, COUNT(DISTINCT e.id) AS eligible_count,
       COUNT(DISTINCT l.id) AS affected_count
FROM eligible e LEFT JOIN links l ON e.id = l.id
  AND l.happened >= e.started AND l.happened < e.started + 24
  AND l.known <= e.t
GROUP BY e.t ORDER BY e.t
```

D2 ở đúng biên phải nên không tính. Đặt điều kiện liên kết trong ON để giữ cả đợt không có sự cố. Nếu ID chỉ duy nhất trong một dịch vụ, cần thêm service_id vào khóa JOIN và phép đếm.

</details>

### Python · 18 phút · Calculate unique downtime

Các khoảng gián đoạn một dịch vụ tính bằng phút, lấy đầu bỏ cuối. Cắt vào cửa sổ [0,60), gộp phần chồng rồi tính tổng thời gian gián đoạn. Mẫu [−5,5), [3,12), [8,9), [50,70) phải ra 22 phút. Từ chối khoảng đảo đầu cuối.

<details>
<summary>Walkthrough, solution and tests</summary>

“After clipping, I sort by start time. I only add the part extending beyond the rightmost minute already covered. A nested interval cannot shorten that boundary.”

```python
def downtime(intervals: list[tuple[int, int]], lo: int, hi: int) -> int:
    """Đếm tổng số phút gián đoạn duy nhất trong khoảng nửa mở."""
    if hi < lo or any(end < start for start, end in intervals):
        raise ValueError("invalid interval")
    covered = lo
    total = 0
    for start, end in sorted(intervals):
        right = min(end, hi)
        total += max(0, right - max(start, covered))
        covered = max(covered, right)
    return total


assert downtime([(-5, 5), (3, 12), (8, 9), (50, 70)], 0, 60) == 22
assert downtime([(3, 4), (1, 3), (1, 3)], 1, 4) == 3
assert downtime([], 0, 10) == 0
```

O(n log n) thời gian và O(n) bộ nhớ do sắp xếp. Nếu dữ liệu đã sắp theo giờ bắt đầu có thể duyệt một lần. Số phút có sự cố và tỷ lệ triển khai gặp sự cố là hai KPI riêng. Một đợt không làm gián đoạn dịch vụ vẫn có thể bị rollback.

</details>

**Câu chốt.** “I can reproduce the original report and explain the revised number deployment by deployment. I would keep the report ID visible so both audiences know which version they are reading.”

[Chọn case khác](README.md) · [Ôn câu hỏi theo kỹ năng](../../README.md)
