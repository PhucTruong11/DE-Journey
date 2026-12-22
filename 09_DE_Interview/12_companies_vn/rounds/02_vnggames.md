# VNGGames · Bảng xếp hạng và log đến muộn

[Đề và nguồn tham khảo Q81–Q88](../02_vnggames.md) · [Hướng dẫn và thang điểm](README.md)

**Buổi mô phỏng 90 phút.** Tự vẽ trước khi mở đáp án. Mọi SLA, số liệu và lựa chọn công nghệ trong bài là giả định luyện tập.

## Vòng 1 · Kiến trúc dữ liệu · 25 phút

**Người phỏng vấn.** Thiết kế bảng xếp hạng top 100 cho mùa giải. Người chơi phải thấy điểm mới trong 5 giây. Đội vận hành muốn dựng lại kết quả trước khi trao thưởng. Bạn tin điểm từ điện thoại hay máy chủ?

**Khi ứng viên hỏi lại**, chốt máy chủ xác nhận kết quả trận. Một trận có nhiều người. Mỗi bản sửa thay thế toàn bộ điểm của một người trong trận. Điểm có thể giảm, đồng điểm ưu tiên ID người chơi tăng dần. Mùa giải dùng UTC.

<details>
<summary>Mở sơ đồ và câu trả lời mẫu</summary>

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  S["Máy chủ · kết quả đã xác nhận"] --> K["Kafka · khóa theo mùa và người chơi"]
  K --> F["Flink · phiên thắng của mỗi trận"]
  F --> R["Bảng điểm hiện tại theo người chơi"]
  R --> T["Top 100 tạm"]
  K --> L["Raw · lưu cả bản sửa"]
  L --> B["Spark · tính lại tại mốc khóa sổ"]
  B --> C{"So từng người và kiểm đủ trận"}
  R -->|Ảnh cùng mốc| C
  C -->|Đạt| P["Bản duyệt trao thưởng"]
  C -->|Lệch| D["Kiểm trận thiếu và phiên sai"]
```

“Em giữ khóa kết quả gồm mùa, trận và người chơi. Trận M1 của A từ 10 điểm sửa xuống 7, em điều chỉnh tổng −3 đúng một lần. Khi retry cùng phiên, tổng giữ nguyên. Em phát tổng điểm tuyệt đối kèm phiên tăng theo người chơi để reader từ chối bản cũ.”

Nhánh luồng giữ trạng thái theo khóa để cập nhật nhanh. Nhánh Spark tính lại từ Raw để phát hiện thiếu hoặc sai phiên. Dùng cùng tập vị trí log đã chốt cho hai ảnh, kiểm thêm danh sách trận kỳ vọng từ máy chủ. Khi tải nhỏ, thử bảng SQL có index theo mùa, điểm và ID với cập nhật giao dịch trước khi vận hành cụm stream.

</details>

## Vòng 2 · System design và sự cố · 25 phút

**Đổi giả định.** Đỉnh 48.000 bản ghi/s. Mỗi partition chịu bền 3.000/s, yêu cầu chỉ dùng 80% năng lực. Một giải đấu chiếm 60% lưu lượng. Có nên chia theo giải? Làm sao gộp top 100?

<details>
<summary>Tính partition và bảo vệ thuật toán</summary>

Cần ít nhất 48.000 / 2.400 = 20 partition khi tải chia đều. Một giải nóng có 28.800/s, nên chọn mỗi giải làm một khóa sẽ gây nghẽn. Chia theo người chơi trong mùa và đo p99 từng partition, dung lượng trạng thái và độ trễ tới màn hình. Con số 20 là cận dưới.

Mỗi người chỉ thuộc một phần và mọi phần dùng cùng thứ tự toàn phần. Một người ngoài top 100 của phần mình đã có ít nhất 100 người đứng trước trên toàn hệ thống. Vì vậy chỉ cần hợp tối đa 2.000 ứng viên từ 20 phần tại cùng mốc rồi xếp lại. Mỗi phần vẫn cần lưu hoặc truy lại điểm ngoài top 100 khi người đứng đầu bị trừ điểm.

**Hỏi sâu.** Nếu cùng người chơi có điểm ở nhiều phần theo server, chứng minh trên mất hiệu lực. Cộng về người chơi trước. Nếu thưởng cho mọi người đồng hạng 100 thì phải lấy thêm tất cả người bằng ngưỡng.

</details>

## Vòng 3 · Live coding · 40 phút

### SQL · 22 phút · Chọn phiên rồi xếp hạng

Trong một mùa, các dòng `(player, match_id, version, points)` gồm A/M1/v1/10, A/M1/v2/7, A/M2/v1/3, B/M1/v1/10, C/M3/v1/8. Bị yêu cầu trả đúng hai người. Mong đợi A rồi B cùng 10 điểm. Mỗi phiên có giá trị duy nhất.

<details>
<summary>Truy vấn DuckDB và cách phân biệt hai kiểu xếp hạng</summary>

```sql
WITH scores(player, match_id, ver, points) AS (
  VALUES ('A','M1',1,10), ('A','M1',2,7), ('A','M2',1,3),
         ('B','M1',1,10), ('C','M3',1,8)
), latest AS (
  SELECT * FROM scores
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY player, match_id ORDER BY ver DESC
  ) = 1
), totals AS (
  SELECT player, SUM(points) AS score FROM latest GROUP BY player
)
SELECT player, score FROM totals ORDER BY score DESC, player LIMIT 2
```

“Em giữ player trong khóa trận vì A và B cùng chơi M1. Em chọn phiên cao nhất, không chọn điểm cao nhất.” Nếu muốn hai mức điểm cao nhất, dùng `DENSE_RANK` theo điểm rồi lọc hạng ≤ 2. Khi đó C cũng được chọn.

</details>

### Python · 18 phút · Gộp top K từ các phần đã sắp

Mỗi danh sách chứa `(điểm, ID)` đã sắp theo điểm giảm, ID tăng. Mỗi người nằm đúng một phần. Không sắp lại toàn bộ đầu vào. Với hai phần [(12,B),(7,A)] và [(12,C),(9,D)] cùng K=3, trả B, C, D.

<details>
<summary>Gợi ý cấu trúc dữ liệu và lời giải</summary>

Chỉ so phần tử đầu chưa lấy của mỗi phần. Lấy người tốt nhất rồi thêm người kế tiếp từ đúng phần đó.

```python
from heapq import heappop, heappush


def top_k(parts: list[list[tuple[int, str]]], k: int) -> list[str]:
    """Gộp các bảng điểm rời nhau bằng một heap."""
    heap = []
    for i, part in enumerate(parts):
        if part:
            score, uid = part[0]
            heappush(heap, (-score, uid, i, 0))
    result = []
    while heap and len(result) < k:
        _, uid, i, j = heappop(heap)
        result.append(uid)
        if j + 1 < len(parts[i]):
            score, nxt = parts[i][j + 1]
            heappush(heap, (-score, nxt, i, j + 1))
    return result


p = [[(12, "B"), (7, "A")], [(12, "C"), (9, "D")]]
assert top_k(p, 3) == ["B", "C", "D"]
assert top_k([[], [(0, "X")]], 4) == ["X"]
assert top_k(p, 0) == []
```

Với P phần, thời gian O((P + K) log(P + 1)), bộ nhớ phụ O(P) ngoài kết quả. Nếu chỉ có các phần chưa sắp, phải tính và sắp top cục bộ hoặc thay thuật toán.

</details>

**Câu chốt.** Nếu điểm trên màn hình thay đổi sau khi khóa giải, em xác định đó là sửa dữ liệu hay thay quy tắc. Em giữ kết quả đã duyệt, lập danh sách thay đổi theo trận và xin quyết định trước khi trao thưởng.

[Chọn case khác](README.md) · [Ôn câu hỏi theo kỹ năng](../../README.md)
