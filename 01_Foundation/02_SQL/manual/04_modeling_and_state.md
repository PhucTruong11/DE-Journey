# 04 · Modeling, current state và publish

**Input:** raw versions/snapshots, metric/grain contract, time policy và source-change semantics. **Output:** typed current-state/history, facts/dimensions/marts và serving release có thể giải thích khi retry hoặc nguồn sửa dữ liệu cũ.

## 1. Hình dạng model phải đi theo câu hỏi

| Pattern | Nhu cầu phù hợp | Grain / quy tắc cần giữ |
| --- | --- | --- |
| Transaction fact | Order line, payment, refund | Một sự kiện/đo lường; measures thuộc đúng grain |
| Periodic snapshot | Tồn kho/balance cuối kỳ | Entity/location/kỳ; không cộng balance qua thời gian tùy ý |
| Accumulating snapshot | Shipment qua các milestones | Một đối tượng/process được cập nhật qua tiến trình |
| Dimension | Ngữ cảnh product/customer/channel | Key, unknown policy, current hay as-of lookup |
| Mart | Nhóm câu hỏi theo ngày/kênh/cohort | Output grain, metric components, coverage và freshness |

Fact không chỉ là “bảng nhiều số”; dimension không mặc định chỉ text hoặc luôn nhỏ. Star schema tổ chức facts/dimensions; raw/staging/core/mart hay Bronze/Silver/Gold là phân lớp trách nhiệm, không thay grain và không bắt buộc nhiều engines.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    R["Raw + source key/version"] --> S["Typed records + resolve state"]
    S --> F["Facts + dimensions/history"] --> M["Marts + metric components"]
    M --> G{"Quality gate"}
    G -->|pass| P["Approved serving release"]
    G -->|fail| H["Giữ release trước; báo freshness thật"]
```

## 2. Current state khác business history và known-at history

| Câu hỏi | Dữ liệu cần giữ | Lỗi dễ gặp |
| --- | --- | --- |
| Khách hiện thuộc segment nào? | Current dimension/SCD1 | Mong tái tạo segment cũ từ bảng đã overwrite |
| Segment nào có hiệu lực lúc bán? | Effective-time history, thường SCD2 | JOIN current attribute vào mọi fact lịch sử |
| Hệ thống biết refund nào vào sáng hôm đó? | Recorded/load-time versions + report as-of | Nhìn thấy thông tin đến sau thời điểm báo cáo |
| Tồn kho cuối mỗi ngày? | Snapshot hoặc movements đủ tái tạo theo cutoff | Dùng record thiếu như balance bằng 0 |

SCD2 lưu nhiều versions với business key, surrogate key và khoảng hiệu lực. Dùng interval `[valid_from, valid_to)` theo contract; event lookup phải match tối đa một version thích hợp. Đóng version cũ và mở version mới cần cùng change boundary; kiểm tra overlap/gap theo yêu cầu.

Table-engine time travel là trạng thái lưu trữ theo snapshot; không tự thay SCD/business effective time. Cần cả hai trục thời gian khi muốn phân biệt “có hiệu lực lúc nào” và “biết thông tin từ lúc nào”.

## 3. Resolve source state trước khi model

| Bước | Quyết định |
| --- | --- |
| Identity | Key unique trong shop/tenant hay toàn hệ thống? |
| Exact retry duplicate | Cùng event/version/payload có thể suppress theo protocol |
| Conflicting duplicate | Cùng identity/version nhưng payload khác cần flag hoặc resolution rule |
| Winner | Theo source sequence/version đáng tin; load time chỉ là arrival time |
| Delete | Tombstone/hard-delete/soft-delete được capture và apply ra sao? |
| Eligibility | Sau khi có current state, apply business filters theo metric |

Không lọc tombstone trước winner selection: nếu xóa version mới rồi chọn lại record cũ, entity đã bị xóa có thể sống lại. Giữ history/tombstones cần thiết theo retention; current-state serving có thể loại entity deleted sau khi resolve đúng.

## 4. Tách bốn quyết định thường bị gộp

| Trục | Lựa chọn |
| --- | --- |
| Đọc nguồn | Full snapshot, cursor polling, log CDC |
| Ghi raw | Append versions/batches hoặc snapshot được định danh |
| Áp current-state | Replace, insert, upsert/merge, apply deletes |
| Làm mới marts | Full rebuild hoặc affected keys/partitions |

Incremental extract không tự dedup đích; MERGE không tự tìm changes trong source; raw append không có nghĩa mart cũng append. “Thiếu key trong một incremental batch” không chứng minh record đã bị xóa. Replace chỉ hợp lý khi input thực sự là snapshot đầy đủ trong scope đã định nghĩa.

## 5. Upsert cần version guard

Ví dụ dưới đây là **PostgreSQL**, tự chứa trong transaction/temp table; chỉ minh họa source version cũ đến muộn. `ROLLBACK` kết thúc ví dụ mà không giữ object/data.

```sql
BEGIN;
CREATE TEMP TABLE demo_order_state (
    order_id TEXT PRIMARY KEY,
    source_version BIGINT NOT NULL,
    status TEXT NOT NULL
) ON COMMIT DROP;

INSERT INTO demo_order_state VALUES ('O1', 2, 'paid');
INSERT INTO demo_order_state AS target
    (order_id, source_version, status)
VALUES ('O1', 1, 'created')
ON CONFLICT (order_id) DO UPDATE
SET source_version = EXCLUDED.source_version,
    status = EXCLUDED.status
WHERE EXCLUDED.source_version > target.source_version;

SELECT order_id, source_version, status FROM demo_order_state;
-- Expected: O1, 2, paid; version 1 không ghi đè version 2.
ROLLBACK;
```

Unique key và `ON CONFLICT` bảo vệ một loại conflict; chúng chưa chứng minh source đầy đủ hoặc business totals đúng. Với cùng version nhưng payload khác, cần xử lý conflict rõ ở upstream/validation; ví dụ không giải quyết trường hợp đó. Với batch nhiều rows, resolve duplicate source keys trước upsert.

## 6. Transaction và publish boundary

Một transaction trong cùng PostgreSQL database có thể gộp current-state writes và batch ledger, để retry không ghi data thành công nhưng quên trạng thái commit. Readers vẫn nhìn theo isolation của mình; không tự có transaction chung giữa DB, object storage và external APIs.

Publication là cam kết với consumer: chỉ cho đọc tập models/release đã đạt gate. Có thể dùng versioned tables và serving pointer hoặc transaction phù hợp platform; xác nhận DDL/isolation/concurrency thực tế. Không giả định dbt chạy xong từng model đồng nghĩa toàn graph được publish atomic.

| Failure | Điều consumer được thấy | Recovery cần nghĩ |
| --- | --- | --- |
| Raw load chưa đủ | Release cũ với as-of/freshness thật | Hoàn tất input hoặc giữ batch chưa complete |
| Model/gate fail | Release trước, không candidate dở | Sửa nguyên nhân và replay đúng input scope |
| Source sửa đơn cũ | Release sau khi rebuild phạm vi tác động và đối soát | Affected keys/ngày, không chỉ partition ingest hôm nay |
| Metric/time policy đổi | Version metric mới có kế hoạch migration | Backfill/reconcile và thông báo consumers |

## 7. Quality liên quan model state

Chứng minh uniqueness và references, source coverage, status/currency policy, conservation trước/sau JOIN và reconciliation giữa core/mart. Nếu refund gắn về ngày đơn, refund mới làm kỳ cũ thay đổi có chủ đích; nếu chỉ aggregate theo ngày load sẽ bỏ sót business partitions cần cập nhật.

Full rebuild hợp lý khi data nhỏ và cần hiểu đúng trước. Incremental optimization cần biết dependency/affected scope; cùng raw, cùng logic và cùng metric version phải tạo cùng kết quả business trong contract.

## Điều kiện hiểu đủ

Bạn chọn fact type theo câu hỏi, phân biệt ba dạng history, nêu identity/version/delete policy và giải thích input/logic/release nào cần dùng khi retry/backfill. Có được một bảng current-state chưa có nghĩa có đầy đủ lịch sử.

Nguồn: [PostgreSQL INSERT / ON CONFLICT](https://www.postgresql.org/docs/current/sql-insert.html), [Concurrency control](https://www.postgresql.org/docs/current/mvcc.html), [Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html), [Kimball fact types](https://www.kimballgroup.com/2008/11/fact-tables/). Đối chiếu **26/10/2026**; cú pháp/transactional scope không áp đồng nhất cho mọi warehouse.

Tiếp: [05 · PostgreSQL architecture](05_postgresql_architecture.md).
