# FPT Software · Chuyển công nợ từ hai hệ thống

[Đề và nguồn tham khảo Q89–Q96](../03_fpt_software.md) · [Hướng dẫn và thang điểm](README.md)

**Buổi mô phỏng 90 phút.** Tự vẽ trước khi mở đáp án. Mọi SLA, số liệu và lựa chọn công nghệ trong bài là giả định luyện tập.

## Vòng 1 · Kiến trúc dữ liệu · 25 phút

**Người phỏng vấn.** CRM giữ thông tin khách hàng, ERP giữ hóa đơn. Khách hàng muốn chuyển sang hệ thống mới cuối tuần và cần giải thích mọi dòng lệch. Bạn xây dựng pipeline nào? Ai được quyền quyết định hai khách là một?

**Khi ứng viên hỏi lại**, mã khách chỉ duy nhất trong từng công ty con. Có bảng mapping do khách duyệt. ERP hỗ trợ snapshot kèm vị trí log thay đổi. CRM chỉ xuất file đầy đủ mỗi đêm. Hệ đích cho nhập theo lô và trả kết quả từng dòng.

<details>
<summary>Vẽ hai cách thu dữ liệu và điểm dừng nghiệp vụ</summary>

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  A["CRM · file đủ theo ngày"] --> R["Raw · checksum và mã lô"]
  B["ERP · snapshot và CDC"] --> R
  R --> S["Staging · giữ mã gốc và kiểu chuẩn"]
  M["Mapping có phiên đã duyệt"] --> V{"Mỗi hóa đơn khớp đúng một khách?"}
  S --> V
  V -->|Sai| Q["Cách ly và giao chủ dữ liệu"]
  V -->|Đúng| C["Nạp khách hàng trước"]
  C --> I["Nạp hóa đơn sau"]
  I --> D["So nguồn với bản xuất từ đích"]
  D --> U{"Chủ nghiệp vụ duyệt?"}
  U -->|Có| P["Chuyển ứng dụng"]
  U -->|Chưa| H["Giữ hệ cũ"]
```

“Em dùng khóa nguồn gồm công ty và mã hóa đơn. Mỗi dòng giữ liên kết tới file hoặc vị trí log, phiên mapping và biên nhận đích. Mapping một mã sang nhiều khách sẽ bị giữ lại. Người quản lý dữ liệu khách hàng duyệt cách gộp, nhóm kỹ thuật cung cấp danh sách ảnh hưởng.”

Chọn Python để đọc file theo khối, SQL để kiểm quan hệ và đối chiếu công nợ theo công ty, khách và tiền tệ. Dùng Airflow khi cần quản lý phụ thuộc, retry và hạn giao nhiều lô. Chỉ thêm Spark nếu đo cho thấy khối lượng vượt thời hạn ở phương án đơn giản.

</details>

## Vòng 2 · System design và sự cố · 25 phút

**Đổi giả định.** File CRM chốt lúc 00:00, ERP tiếp tục phát sinh hóa đơn tới 02:00. 01:40 có khách mới. Sau khi ngừng ghi còn 180.000 thay đổi ERP, đích nhận 100 dòng/s, kiểm mất 25 phút, đổi ứng dụng 10 phút. Cửa sổ 90 phút, cần dành 20 phút quay lại. Có đồng ý chuyển?

<details>
<summary>Phân biệt đủ thời gian với đủ dữ liệu</summary>

Nạp bù mất 30 phút. Tổng thời gian có dự phòng là 30 + 25 + 10 + 20 = 85 phút. Còn 5 phút cho mọi chi phí chưa tính. Tại 02:00 chưa có khách tạo lúc 01:40 trong CRM snapshot nên chưa thể cam kết.

**Phương án.** Đóng thay đổi danh mục từ trước snapshot nếu nghiệp vụ đồng ý, hoặc yêu cầu bản xuất bổ sung có kiểm soát. Nếu không có, hoãn nhóm phụ thuộc. Kiểm khóa mồ côi, số dư theo khách và tiền tệ, số dòng bị từ chối và dữ liệu phát sinh sau mốc. Diễn tập trước khi ký lịch.

**Hỏi sâu.** Nếu hệ mới đã nhận ghi riêng, chuyển kết nối về hệ cũ ngay có thể mất hóa đơn. Cần kế hoạch giữ thay đổi, đồng bộ ngược và kiểm lại số dư. Xác định trước thời điểm cuối còn có thể quay lại trong 20 phút.

</details>

## Vòng 3 · Live coding · 40 phút

### SQL · 22 phút · Tìm hóa đơn không thể chuyển

Dữ liệu `(hóa đơn, công ty, mã khách)` là (I1,A,01), (I2,B,01), (I3,A,02). Mapping có A/01 → X, B/01 → Y và B/01 → Z. Trả dòng không có đúng một bản mapping. Kỳ vọng I2 khớp 2, I3 khớp 0. Hai dòng mapping giống hệt cũng là lỗi theo hợp đồng.

<details>
<summary>Truy vấn DuckDB và lỗi dễ mắc</summary>

```sql
WITH invoices(inv, company, code) AS (
  VALUES ('I1','A','01'), ('I2','B','01'), ('I3','A','02')
), mapping(company, code, target_id) AS (
  VALUES ('A','01','X'), ('B','01','Y'), ('B','01','Z')
)
SELECT i.company, i.inv, COUNT(m.company) AS matches
FROM invoices i LEFT JOIN mapping m
  ON i.company = m.company AND i.code = m.code
GROUP BY i.company, i.inv
HAVING COUNT(m.company) <> 1 OR COUNT(m.target_id) <> 1
ORDER BY i.inv
```

Dự kiến B/I2/2 rồi A/I3/0. Giả định khóa hóa đơn đã kiểm duy nhất. Đếm cột bên phải để thấy 0. Kiểm thêm target_id vì khớp một dòng có mã đích NULL vẫn không dùng được. Nếu mapping có nhiều phiên, cố định phiên đã duyệt trước khi nối.

</details>

### Python · 18 phút · Hóa đơn trùng qua nhiều file đã sắp

Hai nguồn xuất danh sách khóa `(công ty, mã hóa đơn)` đã sắp tăng theo cùng quy tắc. Trả lặp từng khóa xuất hiện ít nhất hai lần, mỗi khóa chỉ trả một lần. Mã phải giữ số 0 đầu. Dữ liệu lớn hơn RAM.

<details>
<summary>Hướng trả lời và lời giải theo iterator</summary>

“Em trộn hai dòng dữ liệu đã sắp rồi chỉ giữ khóa ngay trước và cờ đã báo. Nếu file chưa sắp, em phải thêm bước sắp xếp ngoài hoặc chia theo khóa trước.”

```python
from collections.abc import Iterable, Iterator
from heapq import merge

Key = tuple[str, str]


def duplicates(left: Iterable[Key], right: Iterable[Key]) -> Iterator[Key]:
    """Phát đúng một lần cho mỗi nhóm có ít nhất hai dòng."""
    previous = None
    emitted = False
    for key in merge(left, right):
        if key != previous:
            previous = key
            emitted = False
        elif not emitted:
            yield key
            emitted = True


a, b, c = ("A", "01"), ("A", "02"), ("B", "01")
assert list(duplicates([a, b, b], [a, b, c])) == [a, b]
assert list(duplicates([a], [c])) == []
assert list(duplicates([], [c, c, c])) == [c]
```

Hai luồng cố định cho thời gian O(n + m), bộ nhớ phụ O(1) khi đọc và ghi tuần tự. Trong vận hành cần lưu ID file và vị trí dòng để chủ dữ liệu truy vết. Nếu một nguồn dùng thứ tự số và nguồn kia dùng thứ tự chuỗi, phải thống nhất trước.

</details>

**Câu chốt với khách hàng.** “The transfer fits the window on paper, but the customer snapshot is two hours behind the invoice cutoff. I would hold the affected invoices until we can verify the missing customer records and reconcile balances.”

[Chọn case khác](README.md) · [Ôn câu hỏi theo kỹ năng](../../README.md)
