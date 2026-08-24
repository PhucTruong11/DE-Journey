# 📚 Stack & Queue

> Hai cấu trúc dữ liệu kiểm soát thứ tự xử lý — rất quan trọng trong pipeline.

---

## 1. Stack (LIFO — Last In, First Out)

> **Ẩn dụ**: Chồng đĩa — đĩa cuối cùng đặt lên sẽ được lấy ra đầu tiên.

```
Push:    [A] → [A, B] → [A, B, C]
Pop:     [A, B, C] → lấy C ra → [A, B]
```

### Triển khai bằng Python

```python
# Cách 1: Dùng list (đơn giản, phổ biến)
stack = []
stack.append("task_1")   # Push — O(1)
stack.append("task_2")
stack.append("task_3")

latest = stack.pop()      # Pop — O(1) → "task_3"
top = stack[-1]           # Peek — O(1) → "task_2"
```

### Ứng dụng trong DE

- **Undo/Redo** trong ETL transformations
- **Call stack** — khi debug recursive functions
- **DFS (Depth-First Search)** — duyệt cây thư mục, dependency graph
- **Expression parsing** — SQL parser xử lý nested parentheses

---

## 2. Queue (FIFO — First In, First Out)

> **Ẩn dụ**: Hàng đợi mua vé — người đến trước được phục vụ trước.

```
Enqueue:  [A] → [A, B] → [A, B, C]
Dequeue:  [A, B, C] → lấy A ra → [B, C]
```

### Triển khai bằng Python

```python
from collections import deque

# deque — O(1) cho cả hai đầu (list.pop(0) là O(n)!)
queue = deque()
queue.append("job_1")      # Enqueue — O(1)
queue.append("job_2")
queue.append("job_3")

first = queue.popleft()    # Dequeue — O(1) → "job_1"
```

> ⚠️ **KHÔNG dùng** `list.pop(0)` cho queue — nó là O(n)! Luôn dùng `deque`.

### Ứng dụng trong DE

- **Message Queue** (RabbitMQ, AWS SQS) — xử lý messages theo thứ tự
- **Task Queue** — Airflow, Celery xử lý tasks FIFO
- **Buffer** — đệm data trước khi batch insert vào database
- **BFS (Breadth-First Search)** — duyệt graph theo tầng

---

## 3. Priority Queue (Hàng đợi ưu tiên)

Phần tử có **priority cao nhất** được lấy ra trước, bất kể thứ tự vào.

```python
import heapq

# Min-heap — phần tử nhỏ nhất ra trước
tasks = []
heapq.heappush(tasks, (3, "low_priority_job"))     # (priority, data)
heapq.heappush(tasks, (1, "critical_alert"))
heapq.heappush(tasks, (2, "normal_job"))

# Pop theo priority
next_task = heapq.heappop(tasks)  # → (1, "critical_alert")
```

### Ứng dụng trong DE
- **Alert system**: Critical alerts xử lý trước
- **Job scheduling**: Urgent pipelines chạy trước daily reports
- **Top-K problems**: Tìm top 10 sản phẩm bán chạy nhất (dùng min-heap)

---

## 4. So sánh tổng quan

| Cấu trúc | Thứ tự | Thêm | Lấy ra | Use case DE |
|---|---|---|---|---|
| **Stack** | LIFO | O(1) | O(1) | DFS, undo, call stack |
| **Queue** | FIFO | O(1) | O(1) | Message queue, task queue |
| **Priority Queue** | By priority | O(log n) | O(log n) | Alerts, job scheduling |
| **Deque** | Both ends | O(1) | O(1) | Sliding window, buffer |

---

## 5. Kafka = Queue ở quy mô lớn

```
Producer → [Topic/Partition] → Consumer

Kafka Topic ≈ Distributed Queue mà:
  - Nhiều producers ghi vào cùng lúc
  - Nhiều consumers đọc song song (consumer group)
  - Messages được lưu trữ (retention) thay vì xóa sau khi đọc
  - Hỗ trợ replay (đọc lại từ đầu)
```

> Khi hiểu Queue cơ bản → hiểu Kafka dễ hơn rất nhiều.
