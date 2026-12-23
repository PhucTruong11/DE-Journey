# 16 · Tám pattern DSA thực chiến cho phỏng vấn Data Engineer

**Tại sao không cần cày 300 bài LeetCode ngẫu nhiên?** Trên Codility, HackerRank và CoderPad cho vị trí DE tại Việt Nam (nhất là Shopee, Grab, MoMo, NAB, Global GCC), bài Python thường xoay quanh **xử lý log, sự kiện, khoảng thời gian, gộp file, khử trùng và phụ thuộc DAG** — nằm gọn trong **8 pattern** dưới đây.

> Mọi đoạn code dùng **Python stdlib 3.10+**, đã chạy kiểm chứng trực tiếp kèm test biên.

---

## Tổng quan nhanh 8 pattern

| # | Pattern | Bài toán DE điển hình | Độ phức tạp mục tiêu |
| --- | --- | --- | --- |
| 1 | **Hash Map / Set** | Dedup, đếm tần suất, đối soát 2 nguồn | `O(n)` thời gian · `O(n)` bộ nhớ |
| 2 | **Two Pointers** | Merge/so khớp 2 file lớn đã sắp xếp | `O(n + m)` · `O(1)` bộ nhớ phụ |
| 3 | **Sliding Window** | Rate limit / đếm event tối đa trong `W` giây | `O(n)` |
| 4 | **Heap (`heapq`)** | Top-K sự kiện/sản phẩm, K-way merge nhiều shard | `O(n log k)` |
| 5 | **Merge Intervals** | Gộp khoảng downtime SLA / khoảng hiệu lực SCD | `O(n log n)` |
| 6 | **Stack** | Kiểm log/JSON/tag lồng nhau, parse biểu thức | `O(n)` |
| 7 | **Streaming / Generator** | Đọc & lọc file lớn vượt RAM từng dòng | `O(n)` · `O(1)` RAM |
| 8 | **Topological Sort (Kahn)** | Xếp thứ tự chạy Airflow/dbt DAG & phát hiện vòng lặp | `O(V + E)` |

---

## 1 · Hash Map / Counter (đếm tần suất & khử trùng theo version)

```python
from collections import Counter


def top_error_codes(logs: list[str]) -> dict[str, int]:
    """Đếm số lần xuất hiện từng mã lỗi bỏ qua dòng rỗng."""
    return dict(Counter(code.strip() for code in logs if code and code.strip()))


assert top_error_codes(["500", " 429 ", "", "500", "404"]) == {"500": 2, "429": 1, "404": 1}
```

*Ghi chú phỏng vấn:* Luôn hỏi interviewer khóa có thể `None`/rỗng/trùng khác nội dung hay không.

## 2 · Two Pointers (tìm khóa chung trên 2 danh sách đã sắp xếp, không tạo `set`)

```python
def sorted_diff(src: list[str], tgt: list[str]) -> tuple[list[str], list[str]]:
    """Trả về (chỉ có ở src, chỉ có ở tgt) trên 2 danh sách đã sort tăng dần."""
    i = j = 0
    only_src, only_tgt = [], []
    while i < len(src) and j < len(tgt):
        if src[i] == tgt[j]:
            i += 1
            j += 1
        elif src[i] < tgt[j]:
            only_src.append(src[i])
            i += 1
        else:
            only_tgt.append(tgt[j])
            j += 1
    only_src.extend(src[i:])
    only_tgt.extend(tgt[j:])
    return only_src, only_tgt


assert sorted_diff(["A", "B", "D"], ["B", "C", "D", "E"]) == (["A"], ["C", "E"])
```

*Ưu điểm:* Thay `src`/`tgt` bằng iterator đọc từng dòng file → so khớp 2 file 50 GB đã sort chỉ tốn `O(1)` RAM.

## 3 · Sliding Window (kiểm rate limit / cửa sổ sự kiện `W` giây)

```python
from collections import deque


def max_events_in_window(timestamps: list[int], window_sec: int) -> int:
    """Số event tối đa nằm trong khoảng [t - window_sec + 1, t]."""
    q: deque[int] = deque()
    best = 0
    for t in sorted(timestamps):
        q.append(t)
        while q and t - q[0] >= window_sec:
            q.popleft()
        best = max(best, len(q))
    return best


assert max_events_in_window([1, 2, 3, 10, 11], 5) == 3
assert max_events_in_window([], 5) == 0
```

## 4 · Heap / Priority Queue (Top-K & K-way merge)

```python
import heapq


def top_k_skus(counts: dict[str, int], k: int) -> list[tuple[str, int]]:
    """Trả Top-K SKU theo số lượng giảm dần, hòa thì theo mã SKU tăng dần."""
    if k <= 0:
        return []
    return sorted(
        heapq.nsmallest(k, counts.items(), key=lambda x: (-x[1], x[0])),
        key=lambda x: (-x[1], x[0]),
    )


def merge_sorted_shards(shards: list[list[int]]) -> list[int]:
    """Gộp K file/shard đã sắp xếp tăng dần thành 1 luồng."""
    return list(heapq.merge(*shards))


assert top_k_skus({"B": 5, "A": 5, "C": 9, "D": 1}, 2) == [("C", 9), ("A", 5)]
assert merge_sorted_shards([[1, 4, 7], [2, 3], [5, 6]]) == [1, 2, 3, 4, 5, 6, 7]
```

## 5 · Merge Intervals (gộp khoảng gián đoạn / kiểm tổng downtime SLA)

```python
def merge_intervals(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    """Gộp các khoảng nửa mở [start, end) chồng nhau hoặc nối tiếp."""
    valid = sorted((s, e) for s, e in intervals if s < e)
    merged: list[tuple[int, int]] = []
    for s, e in valid:
        if not merged or s > merged[-1][1]:
            merged.append((s, e))
        else:
            merged[-1] = (merged[-1][0], max(merged[-1][1], e))
    return merged


assert merge_intervals([(1, 5), (3, 7), (7, 9), (12, 14), (10, 10)]) == [(1, 9), (12, 14)]
```

*Ứng dụng DE:* Tính chính xác phút downtime (không cộng trùng khi 2 sự cố xảy ra cùng lúc) hoặc gộp khoảng hiệu lực `valid_from/valid_to` trong SCD Type 2.

## 6 · Stack (kiểm cú pháp ngoặc / log cấu trúc lồng nhau)

```python
def is_balanced_tags(expr: str) -> bool:
    pairs = {")": "(", "]": "[", "}": "{"}
    stack: list[str] = []
    for ch in expr:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack


assert is_balanced_tags("SELECT COALESCE(a[1], b)") is True
assert is_balanced_tags("({[}])") is False
```

## 7 · Streaming / Generator (xử lý vượt RAM)

```python
from collections.abc import Iterable, Iterator


def filter_valid_amounts(lines: Iterable[str]) -> Iterator[int]:
    """Đọc từng dòng dạng 'id,amount', trả về các amount nguyên dương hợp lệ."""
    for line in lines:
        parts = line.strip().split(",")
        if len(parts) != 2:
            continue
        try:
            amt = int(parts[1])
        except ValueError:
            continue
        if amt >= 0:
            yield amt


sample = ["O1,100", "bad_line", "O2,-5", "O3,0", "O4,250"]
assert sum(filter_valid_amounts(sample)) == 350
```

## 8 · Topological Sort — Kahn's Algorithm (thứ tự chạy Airflow/dbt DAG & bắt cycle)

```python
from collections import defaultdict, deque


def topo_order(nodes: list[str], edges: list[tuple[str, str]]) -> list[str]:
    """edges = (upstream, downstream). Ném ValueError nếu DAG có vòng lặp."""
    indegree = {n: 0 for n in nodes}
    adj: dict[str, list[str]] = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
        indegree[v] = indegree.get(v, 0) + 1
        indegree.setdefault(u, 0)

    q = deque(sorted(n for n, d in indegree.items() if d == 0))
    order: list[str] = []
    while q:
        curr = q.popleft()
        order.append(curr)
        for nxt in sorted(adj[curr]):
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                q.append(nxt)

    if len(order) != len(indegree):
        raise ValueError("cycle detected in DAG")
    return order


assert topo_order(["raw", "stg", "fct", "mart"], [("raw", "stg"), ("stg", "fct"), ("fct", "mart")]) == [
    "raw", "stg", "fct", "mart"
]
```

## Cách luyện 30 phút/ngày hiệu quả nhất
- Tuần 1: tự gõ lại cả **8 mẫu trên không nhìn AI**, thêm 1 test biên phá giả định cho mỗi hàm.
- Tuần 2: áp dụng trực tiếp vào [10_live_coding.md](10_live_coding.md), [15_ai_era_mock_drills.md](15_ai_era_mock_drills.md) và các vòng Python trong [rounds/](12_companies_vn/rounds/README.md).
- Chỉ luyện thêm DP/Graph nâng cao khi ứng tuyển thẳng vị trí yêu cầu thuật toán nặng (ví dụ một số vòng SWE/DE ở Grab/Shopee).

[Quay lại mục lục phỏng vấn](README.md) · [14 · Tối ưu kiến thức thời đại AI](14_ai_era_interview_and_study_optimization.md)
