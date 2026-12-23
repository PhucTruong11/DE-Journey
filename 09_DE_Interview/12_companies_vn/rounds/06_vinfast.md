# VinFast · Nền tảng telemetry trạm sạc & Charging360 cho trợ lý AI

[Đề và nguồn tham khảo Q137–Q144](../09_vinfast.md) · [Hướng dẫn và thang điểm](README.md)

**Buổi mô phỏng 90 phút.** Tự vẽ trước khi mở đáp án. Mọi SLA, số liệu và lựa chọn công nghệ đều là giả định luyện tập, không đại diện cho hạ tầng nội bộ của VinFast.

## Vòng 1 · Kiến trúc dữ liệu · 25 phút

**Người phỏng vấn.** Hàng chục nghìn trụ sạc gửi chỉ số điện năng cộng dồn và trạng thái hoạt động. Đội vận hành muốn phát hiện trụ lỗi trong 3 phút. Tài chính cần bảng `Charging360` chốt chi phí mỗi phiên lúc 07:00 sáng. Trợ lý ảo trên xe cần trả lời *"Tháng này xe tôi sạc hết bao nhiêu?"*. Vẽ luồng tối thiểu từ trụ sạc đến 3 người dùng trên.

**Khi ứng viên hỏi lại**, cho biết trạm có thể mất mạng 15 phút rồi gửi bù; mỗi bản ghi có `charger_id`, `vin`, `event_time`, `received_at`, `seq_no`, `kwh_cum`, `ver`; có thể xảy ra trường hợp đồng hồ reset về giá trị thấp hơn sau bảo trì.

<details>
<summary>Mở sơ đồ và cách thuyết trình</summary>

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  C["Trụ sạc / IoT"] --> K["Kafka / MQTT Bridge<br/>(giữ replay theo charger_id)"]
  K --> H["ClickHouse MergeTree<br/>(hot state · cảnh báo ≤ 3 phút)"]
  K --> R["S3 Bronze Raw<br/>+ Quarantine"]
  R --> S["EMR Serverless / Spark<br/>(Silver dedup · sessionize)"]
  S --> G["Gold Charging360<br/>(dbt + quality gate)"]
  G --> F["Báo cáo Tài chính 07:00"]
  G -->|"MCP Tool · khóa vin từ token"| A["Trợ lý ảo trên xe"]
```

**Nói trong 60 giây.** "Em tách nhánh cảnh báo nóng trên ClickHouse khỏi nhánh chốt tài chính trên S3 Medallion + Spark + dbt. Em dùng `event_time` để dựng phiên sạc vì dữ liệu bù có thể dồn cùng một `received_at`. Khóa định danh xe là `vin` nối qua bảng sở hữu SCD2 để không trộn lịch sử khi xe đổi chủ. Trợ lý ảo chỉ gọi MCP tool hẹp đã xác thực quyền sở hữu `vin` từ token, đọc bảng Gold đã đối soát kèm nhãn `as_of`."

**Vì sao không cho trợ lý ảo query thẳng ClickHouse nóng?** Vì dữ liệu nóng có thể còn bản trùng/phiên đang dở (`ReplacingMergeTree` merge nền) và dễ lệch với hóa đơn đã chốt.

</details>

## Vòng 2 · System design và sự cố · 25 phút

**Đổi giả định.** Sau bản cập nhật phần mềm buổi tối, 100.000 xe đồng loạt gửi dữ liệu khiến hàng đợi tồn **1,8 triệu event**. Nguồn đang đổ đều `λ = 1.500 event/s`. Job tiêu thụ tối đa `μ = 4.500 event/s`. Cần bắt kịp trong **12 phút**, trong đó giữ **2 phút cuối** để kiểm đối soát & gỡ cảnh báo. Bạn có kịp không?

<details>
<summary>Tính toán và quyết định vận hành</summary>

- **Thời gian bắt kịp hiện tại:** tốc độ giảm tồn là `μ − λ = 4.500 − 1.500 = 3.000 event/s`. Thời gian xử lý = `1.800.000 / 3.000 = 600 giây = 10 phút`. Cộng 2 phút kiểm cuối = **đúng 12 phút (không có biên dự phòng!)**.
- **Rủi ro thực tế:** chỉ cần GC pause hoặc retry 10% là vỡ SLA 12 phút. Nên tạm tăng parallelism/worker (còn trần chi phí) để đưa `μ` lên khoảng `5.500–6.000/s` (còn ~7,5 phút xử lý + 2,5 phút đệm), hoặc tách luồng cảnh báo an toàn ưu tiên trước luồng thống kê dài hạn.
- **Giám sát cần đặt:** consumer lag theo partition, số file nhỏ tạo ra trên S3, số bản ghi `reset_count` bất thường, và tuổi `as_of` của `Charging360`.

</details>

## Vòng 3 · Live coding · 40 phút

### SQL · 22 phút · Phiên sạc mới nhất và phát hiện trụ bất thường

Cho log sạc `(session_id, vin, charger_id, ver, kwh, status)` (một phiên có thể gửi lại nhiều version; bản `cancelled` không tính tiền). Viết DuckDB SQL tính **tổng `kwh` hợp lệ và số phiên thành công theo từng `vin`**, vẫn giữ `vin` chỉ có phiên hủy (`0`).

<details>
<summary>Lời giải DuckDB đã kiểm chứng</summary>

```sql
WITH raw_sessions(session_id, vin, charger_id, ver, kwh, status) AS (
  VALUES
    ('S1', 'VIN-A', 'C1', 1, 20.5, 'completed'),
    ('S1', 'VIN-A', 'C1', 2, 18.0, 'completed'),
    ('S2', 'VIN-A', 'C2', 1, 12.0, 'completed'),
    ('S3', 'VIN-B', 'C1', 1, 10.0, 'completed'),
    ('S3', 'VIN-B', 'C1', 2, 10.0, 'cancelled')
), latest AS (
  SELECT session_id, vin, kwh, status
  FROM raw_sessions
  QUALIFY ROW_NUMBER() OVER (PARTITION BY session_id ORDER BY ver DESC) = 1
)
SELECT
  vin,
  COUNT(*) FILTER (WHERE status = 'completed') AS completed_sessions,
  SUM(CASE WHEN status = 'completed' THEN kwh ELSE 0 END) AS total_kwh
FROM latest
GROUP BY vin
ORDER BY vin;
```

Kỳ vọng: `VIN-A → (2, 30.0)`, `VIN-B → (0, 0.0)`.

</details>

### Python · 18 phút · Phát hiện khoảng mất tín hiệu heartbeat

Cho danh sách phút (int, không đảm bảo đã sắp xếp và có thể trùng) mà 1 trụ sạc có gửi heartbeat trong dải `[start, end]`. Trả về các khoảng `(gap_start, gap_end)` bị mất liên tiếp từ **≥ `min_gap`** phút trở lên.

<details>
<summary>Lời giải Python đã kiểm chứng</summary>

```python
def find_heartbeat_gaps(
    minutes: list[int], start: int, end: int, min_gap: int = 3
) -> list[tuple[int, int]]:
    """Trả về các đoạn phút thiếu liên tiếp [a, b] dài >= min_gap."""
    seen = {m for m in minutes if start <= m <= end}
    gaps: list[tuple[int, int]] = []
    gap_start: int | None = None
    for m in range(start, end + 1):
        if m not in seen:
            if gap_start is None:
                gap_start = m
        elif gap_start is not None:
            if m - gap_start >= min_gap:
                gaps.append((gap_start, m - 1))
            gap_start = None
    if gap_start is not None and (end + 1 - gap_start) >= min_gap:
        gaps.append((gap_start, end))
    return gaps


assert find_heartbeat_gaps([0, 1, 5, 5, 6, 10], 0, 10, min_gap=3) == [(2, 4), (7, 9)]
assert find_heartbeat_gaps([], 0, 2, min_gap=3) == [(0, 2)]
assert find_heartbeat_gaps([0, 2, 3, 4], 0, 4, min_gap=3) == []
```

*Phản biện tải:* Nếu dải thời gian kéo dài cả năm (525.600 phút) cho 100.000 trụ, không duyệt từng phút; sắp xếp `sorted(seen)` rồi chỉ kiểm hiệu giữa 2 mốc liên tiếp (`O(k log k)` theo số mốc thực có!).

</details>

[Chọn case khác](README.md) · [Bộ câu hỏi VinFast Q137–Q144](../09_vinfast.md)
