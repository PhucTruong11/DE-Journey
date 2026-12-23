# 15 · Ba bài Drill thực chiến thời đại AI

Ba bài mô phỏng theo [chiến lược bài 14](14_ai_era_interview_and_study_optimization.md) và [khung công ty bài 13](13_company_tiers_and_round_playbook.md). Chọn một bài cho buổi 35–45 phút hoặc dành 120 phút để làm cả ba. Tự làm và nói thành tiếng trước khi mở gợi ý.

> **Kiểm chứng mã nguồn.** Các đoạn SQL (**DuckDB**) và Python (**stdlib 3.10+**) trong Drill 1 đã được chạy kiểm thử trực tiếp để xác nhận cả đầu ra lỗi lẫn đầu ra sau khi sửa. Đoạn PySpark trong Drill 1C là mẫu **code review kiến trúc** (chưa chạy trên cụm Spark). Các số liệu tải/hệ thống là giả định luyện tập.

---

## Drill 1 · AI-Assisted Code Audit & Bug Hunt · 45 phút

**Bối cảnh.** Một ứng viên dùng AI sinh nhanh SQL, Python và PySpark để kịp deadline. Code **chạy không báo lỗi**. Hãy audit từng đoạn theo 5 lớp (*Contract/Grain → Correctness → Failure/Idempotency → Scale/Cost → Security*), dự đoán sai gì và sửa lại.

### 1A · SQL Audit (15 phút · DuckDB)

**Đề gốc.** Tính `gross`, `refund` và `net` theo `order_date` (chỉ tính hoàn tiền `status = 'succeeded'`). **Code AI sinh:**

```sql
WITH orders(order_id, order_date, channel, order_total) AS (
  VALUES ('O1', DATE '2026-12-01', 'web', 150000),
         ('O2', DATE '2026-12-01', 'app',  80000),
         ('O3', DATE '2026-12-02', 'web', 100000)
),
items(line_id, order_id, sku, line_amount) AS (
  VALUES ('L1', 'O1', 'SKU-A', 100000),
         ('L2', 'O1', 'SKU-B',  50000),
         ('L3', 'O2', 'SKU-B',  80000),
         ('L4', 'O3', 'SKU-C', 100000)
),
refunds(refund_id, line_id, status, refund_amount) AS (
  VALUES ('R1', 'L1', 'succeeded', 20000),
         ('R2', 'L1', 'failed',    20000),
         ('R3', 'L3', 'succeeded', 10000),
         ('R4', 'L3', 'succeeded',  5000)
)
SELECT
  o.order_date,
  SUM(o.order_total) AS gross,
  SUM(o.order_total - r.refund_amount) AS net
FROM orders o
LEFT JOIN items i ON o.order_id = i.order_id
LEFT JOIN refunds r ON i.line_id = r.line_id
GROUP BY o.order_date
ORDER BY o.order_date;
```

<details>
<summary>Mở kết quả sai, 4 lỗi ngầm và bản sửa DuckDB đã kiểm chứng</summary>

**Đầu ra thực tế của code lỗi trên DuckDB:**
- `2026-12-01`: `gross = 610000`, `net = 405000` (sai hoàn toàn!)
- `2026-12-02`: `gross = 100000`, `net = NULL`

**4 lỗi ngầm AI vừa cài:**
1. **Fan-out JOIN nhân tiền:** `O1` có 2 dòng `items` và `L1` có 2 dòng `refunds` → `O1` bị nhân thành 3 dòng (`150000 × 3 = 450000`); `O2` bị nhân thành 2 dòng (`80000 × 2 = 160000`). Tổng `gross` phình từ `230000` lên `610000`.
2. **Sai grain khi trừ hoàn:** Lấy `o.order_total` (cấp order) trừ `r.refund_amount` (cấp refund).
3. **Thiếu lọc trạng thái hoàn:** Tính cả `R2` có `status = 'failed'`.
4. **Số học với `NULL`:** Không có hoàn thì `r.refund_amount` là `NULL`, khiến `o.order_total - NULL = NULL` và làm rơi cả `L2` lẫn toàn bộ `O3` (`net = NULL`).

**Bản sửa chuẩn (tổng hợp từng phía về đúng `line_id` trước khi ghép):**

```sql
WITH orders(order_id, order_date, channel, order_total) AS (
  VALUES ('O1', DATE '2026-12-01', 'web', 150000),
         ('O2', DATE '2026-12-01', 'app',  80000),
         ('O3', DATE '2026-12-02', 'web', 100000)
),
items(line_id, order_id, sku, line_amount) AS (
  VALUES ('L1', 'O1', 'SKU-A', 100000),
         ('L2', 'O1', 'SKU-B',  50000),
         ('L3', 'O2', 'SKU-B',  80000),
         ('L4', 'O3', 'SKU-C', 100000)
),
refunds(refund_id, line_id, status, refund_amount) AS (
  VALUES ('R1', 'L1', 'succeeded', 20000),
         ('R2', 'L1', 'failed',    20000),
         ('R3', 'L3', 'succeeded', 10000),
         ('R4', 'L3', 'succeeded',  5000)
),
valid_refunds AS (
  SELECT line_id, SUM(refund_amount) AS refund_amount
  FROM refunds
  WHERE status = 'succeeded'
  GROUP BY line_id
),
line_fact AS (
  SELECT
    o.order_date,
    i.order_id,
    i.line_id,
    i.line_amount AS gross_amount,
    COALESCE(r.refund_amount, 0) AS refund_amount
  FROM items i
  INNER JOIN orders o ON i.order_id = o.order_id
  LEFT JOIN valid_refunds r ON i.line_id = r.line_id
)
SELECT
  order_date,
  SUM(gross_amount) AS gross,
  SUM(refund_amount) AS refund,
  SUM(gross_amount - refund_amount) AS net
FROM line_fact
GROUP BY order_date
ORDER BY order_date;
```

**Đầu ra đã kiểm chứng:**
- `2026-12-01`: `gross = 230000`, `refund = 35000`, `net = 195000`
- `2026-12-02`: `gross = 100000`, `refund = 0`, `net = 100000`

**Câu hỏi vặn (10 giây):** *Nếu có 1 dòng `items` thiếu `order_id` tương ứng ở `orders` thì `INNER JOIN` bỏ rơi dòng đó âm thầm — bạn kiểm bằng cách nào?* → Dùng `LEFT JOIN` hoặc test anti-join `items` không khớp `orders` trong quality gate trước publish.

</details>

### 1B · Python Audit (15 phút · stdlib 3.10+)

**Đề gốc.** Gom batch sự kiện thanh toán VND, giữ **version mới nhất theo `event_id`**, loại/cách ly dữ liệu lỗi, không phụ thuộc thứ tự dòng đến và bảo đảm kết quả idempotent. **Code AI sinh:**

```python
events = [
    {"event_id": "E1", "order_id": "O1", "ver": 2, "amount": "100000", "currency": "VND"},
    {"event_id": "E1", "order_id": "O1", "ver": 1, "amount": "120000", "currency": "VND"},
    {"event_id": "E2", "order_id": "O2", "ver": 1, "amount": "bad",    "currency": "VND"},
    {"event_id": "E3", "order_id": "O3", "ver": 1, "amount": "50000",  "currency": "USD"},
    {"event_id": "E4", "order_id": "O4", "ver": 1, "amount": "0",      "currency": "VND"},
    {"event_id": "E1", "order_id": "O1", "ver": 2, "amount": "100000", "currency": "VND"},
]


def buggy_summarize(rows):
    latest = {}
    for r in rows:
        latest[r["event_id"]] = r
    total = 0.0
    for r in latest.values():
        try:
            total += float(r["amount"])
        except Exception:
            pass
    return total
```

<details>
<summary>Mở kết quả sai, 5 lỗi ngầm và bản sửa Python đã kiểm chứng</summary>

**Đầu ra thực tế của code lỗi:** `150000.0` (và nếu thiếu bản trùng `ver=2` ở cuối, tức chỉ lấy `events[:5]`, `ver=1` sẽ ghi đè `ver=2` khiến tổng nhảy thành `170000.0`!).

**5 lỗi ngầm AI vừa cài:**
1. **Không so `ver`:** `latest[r["event_id"]] = r` lấy dòng *xuất hiện cuối* thay vì `ver` cao nhất — mất tính idempotent khi bản cũ đến muộn.
2. **Trộn tiền tệ:** Cộng thẳng `50000 USD` vào `100000 VND`.
3. **Nuốt lỗi im lặng:** `except Exception: pass` làm `E2` (`"bad"`) biến mất không có dấu vết quarantine.
4. **Dùng `float` cho tiền:** Dễ lệch làm tròn số thực với các hệ có phần thập phân.
5. **Không phát hiện conflict cùng version:** Hai bản cùng `(event_id, ver)` nhưng khác `amount` bị ghi đè âm thầm.

**Bản sửa chuẩn + test biên (đã chạy PASS):**

```python
from decimal import Decimal


def summarize_vnd(rows: list[dict], allowed_currency: str = "VND") -> dict:
    accepted: dict[str, tuple[int, int]] = {}
    quarantine: list[tuple[dict, str]] = []
    for r in rows:
        eid = r.get("event_id")
        if not eid or r.get("currency") != allowed_currency:
            quarantine.append((r, "invalid_currency_or_id"))
            continue
        try:
            ver = int(r["ver"])
            amt = int(Decimal(str(r["amount"])))
            if amt < 0:
                raise ValueError("negative")
        except Exception:
            quarantine.append((r, "invalid_numeric"))
            continue

        prev = accepted.get(eid)
        if prev is None or ver > prev[0]:
            accepted[eid] = (ver, amt)
        elif ver == prev[0] and amt != prev[1]:
            quarantine.append((r, "conflicting_same_version"))

    return {
        "accepted_count": len(accepted),
        "total_vnd": sum(amt for _, amt in accepted.values()),
        "quarantine_count": len(quarantine),
        "quarantine": quarantine,
    }


res = summarize_vnd(events)
assert res["accepted_count"] == 2  # E1 (100000) và E4 (0)
assert res["total_vnd"] == 100000
assert res["quarantine_count"] == 2  # E2 (bad), E3 (USD)

# Bất biến theo thứ tự input (replay / out-of-order)
res_rev = summarize_vnd(list(reversed(events)))
assert res_rev["accepted_count"] == 2 and res_rev["total_vnd"] == 100000

# Bắt conflict cùng (event_id, ver) nhưng khác số tiền
conflict = summarize_vnd([
    {"event_id": "E1", "order_id": "O1", "ver": 2, "amount": "100000", "currency": "VND"},
    {"event_id": "E1", "order_id": "O1", "ver": 2, "amount": "90000",  "currency": "VND"},
])
assert conflict["quarantine_count"] == 1
assert conflict["quarantine"][0][1] == "conflicting_same_version"
```

**Khi tăng tải lên 100× RAM máy:** Chuyển sang đọc theo stream/generator, kiểm tra từng dòng ghi ra `quarantine.jsonl` trực tiếp (không giữ toàn bộ dict lỗi trong RAM), và đẩy bước dedup theo `event_id` sang engine SQL/Spark/external sort.

</details>

### 1C · PySpark Code Review (15 phút · kiến trúc)

**Code AI sinh (minh họa review — chưa chạy trên cụm):**

```python
from pyspark.sql import functions as F

@F.udf("string")
def normalize_channel(c):
    return c.strip().lower() if c else "unknown"

orders = spark.read.parquet("s3://lake/orders/")
orders = orders.withColumn("channel", normalize_channel("channel")).distinct()
all_rows = orders.collect()
print(f"Processed {len(all_rows)} rows")
orders.write.mode("overwrite").partitionBy("order_id").parquet("s3://lake/curated/orders/")
```

<details>
<summary>Mở 4 lỗi chí mạng khi lên production</summary>

1. **Python UDF không cần thiết:** Chậm do serialize dữ liệu giữa JVM và Python process. Thay bằng biểu thức Spark SQL gốc: `F.coalesce(F.lower(F.trim(F.col("channel"))), F.lit("unknown"))`.
2. **`.collect()` kéo toàn bộ dataset về Driver:** Chỉ để đếm dòng mà kéo hàng trăm triệu dòng về RAM Driver → **Driver OOM** ngay lập tức. Thay bằng `orders.count()` (hoặc đọc metric từ write commit/accumulator).
3. **`.distinct()` toàn dòng che lỗi nghiệp vụ:** Nếu 1 `order_id` có 2 phiên bản khác giá trị, `.distinct()` giữ cả 2 dòng và không giải quyết trùng khóa. Phải dedup bằng `Window.partitionBy("order_id").orderBy(F.col("ver").desc())` (hoặc cách ly conflict).
4. **`.partitionBy("order_id")` gây thảm họa small files:** `order_id` có cardinality cực lớn → sinh hàng triệu folder/file siêu nhỏ làm treo S3 `LIST` và job đọc. Thay bằng partition theo cột lọc độ phân giải vừa (ví dụ `order_date`), và giữ `mode("overwrite")` kèm `partitionOverwriteMode=dynamic` (hoặc Iceberg/Delta) để tránh xóa nhầm các ngày khác!

</details>

---

## Drill 2 · Take-home Defense & Live Extension · 35 phút

**Bối cảnh.** Bạn vừa nộp một mini-pipeline ELT (ví dụ dùng trực tiếp kiến trúc của [LapLapTech](../07_LapLapTech_Pipeline/README.md): API/CSV → raw → dbt/SQL → Gold dashboard). Interviewer mở repo và phỏng vấn kiểu **"giả định bạn có dùng AI"**.

### 6 câu hỏi vặn liên tiếp (trả lời thành tiếng mỗi câu ≤ 60 giây)
1. **Phút 0–5:** *"Chỉ ra 1 file trong repo và giải thích dữ liệu đi qua đó với 1 khóa cụ thể. Nếu nguồn trả trùng trang 2 thì sao?"*
2. **Phút 5–10:** *"Chỉ ra 1 chỗ mà code hiện tại có thể cho số liệu **sai âm thầm** (exit code = 0)."*
3. **Phút 10–15:** *"Nếu sếp đổi quy tắc tính `net_sales` (từ ngày hoàn sang ngày đơn gốc), những bảng nào phải backfill và mất bao lâu?"*
4. **Phút 15–20:** *"Trong `README.md`, tại sao bạn chọn DuckDB/PostgreSQL thay vì Spark/Kafka? Ngưỡng nào buộc bạn đổi?"*
5. **Phút 20–30 · Live Extension:** *"Đề mới: 3% bản ghi nguồn bị thiếu `currency` hoặc sai định dạng ngày. Không được dừng cả batch nhưng cũng không được trộn vào bảng Gold. Sửa luồng ngay trên bảng/mã hiện tại và nêu 2 test chứng minh."*
6. **Phút 30–35:** *"Nếu team có thêm 2 người và 10 dashboard dùng chung, 3 thứ đầu tiên bạn bổ sung vào repo này là gì?"*

<details>
<summary>Đối chiếu đáp án đạt chuẩn</summary>

- **Câu 1–2:** Truy được 1 ID cụ thể từ raw → staging → fact → mart; nêu rõ *khác biệt giữa exit code 0 và đúng nghiệp vụ* (ví dụ thiếu toàn bộ 1 ngày dữ liệu nhưng không có assertion coverage, hoặc `JOIN` fan-out).
- **Câu 3:** Chỉ đúng ranh giới *affected scope* (tập ngày bị ảnh hưởng cả ngày đơn gốc lẫn ngày hoàn cũ), chạy lại các lớp phụ thuộc downstream (không cần kéo lại API nếu raw đã giữ đủ lịch sử!).
- **Câu 4:** Nêu số đo cụ thể (*volume, SLA, concurrency, số team đọc*) — chọn giải pháp đơn giản nhất thỏa ràng buộc thay vì khoe buzzword.
- **Câu 5 (Live Extension):** Tách 2 luồng đầu ra (`accepted` và `quarantine` kèm `batch_id`, `raw_ref`, `error_reason`, `detected_at`); đặt **ngưỡng tỷ lệ lỗi cảnh báo/chặn** (ví dụ >5% thì hold không publish vì có thể là lỗi parser hoặc nguồn đổi schema, ≤5% thì publish kèm ghi chú độ phủ bị thiếu); 2 test gồm: (a) dòng lỗi vào đúng quarantine và không lọt vào Gold, (b) chạy lại batch đó không tạo 2 bản ghi trùng ở cả `accepted` lẫn `quarantine`.
- **Câu 6:** (1) CI chạy SQL/unit tests + contract schema trên PR, (2) Data quality gate + freshness/volume alert + atomic publish, (3) `DECISIONS.md` / metric ownership / runbook khôi phục khi job fail.

</details>

---

## Drill 3 · Global / Enterprise System Design + AI-Ready Data · 40 phút

**Đề bài (kiểu VinFast / Global Fashion Group / Global GCC tại VN).**
Một doanh nghiệp đa thị trường cần dựng nền tảng dữ liệu phục vụ đồng thời **2 người dùng**:
1. **BI & Ops Dashboard:** cần chỉ số giao dịch/telemetry cập nhật gần thời gian thực (≤ 2 phút), và báo cáo tài chính/KPI ngày đã chốt lúc 07:00 sáng.
2. **Trợ lý AI nội bộ (RAG + Agent tra số liệu):** cho phép nhân viên hỏi tài liệu quy trình **và** hỏi số liệu KPI trực tiếp — nhưng **nhân viên thị trường A không được thấy dữ liệu PII hay doanh thu thị trường B**.

**Dữ kiện tải (để tính back-of-the-envelope):**
- Luồng sự kiện trung bình `λ = 2.000 event/s`, mỗi event JSON raw ≈ `500 bytes`.
- Sự cố làm đích dừng nhận **20 phút** (1.200 giây). Đích hiện xử lý tối đa `μ = 5.000 event/s`.
- Mục tiêu sau khi khắc phục: **bắt kịp toàn bộ backlog trong 10 phút**, trong đó dành **2 phút cuối** để kiểm đối soát & mở lại cảnh báo.

<details>
<summary>Mở sơ đồ kiến trúc, phép tính đã kiểm chứng và điểm ăn tiền</summary>

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["App / EV / Commerce<br/>(2.000 event/s)"] --> K["Kafka / Event Log<br/>(giữ replay + schema check)"]
    D["Docs / SOP / Tickets"] --> I["Chunk + Dedupe + PII Mask"]
    K --> R["Bronze Raw (Object Storage)<br/>+ Quarantine"]
    R --> SL["Silver Conformed<br/>(Iceberg / Delta · ACL theo market)"]
    SL --> GD["Gold Semantic Layer / Marts<br/>(Metric Contract · đã gate)"]
    I --> V["Vector Index<br/>(metadata: market, role, doc_ver, as_of)"]
    GD --> BI["BI / Ops Dashboard"]
    GD -->|"MCP / Tool SQL kiểm soát"| AI["AI Assistant<br/>(Enforce ACL trước khi trả context)"]
    V -->|"Pre-filter ACL"| AI
```

**1. Phép tính tải & dung lượng (đã kiểm chứng):**
- **Dung lượng/ngày (hệ SI):** `2.000 × 86.400 × 500 bytes = 86,4 GB/ngày` dạng JSON thô. Nén Parquet (ước tính 5:1) ≈ `17,3 GB/ngày` (~`518 GB/tháng`).
- **Tồn đọng sau 20 phút dừng:** `B = 2.000 × 1.200 = 2.400.000 events`.
- **Với đích hiện tại (`μ = 5.000/s`):** tốc độ giảm tồn là `μ − λ = 3.000/s` → mất `2.400.000 / 3.000 = 800 giây = 13 phút 20 giây` (chưa tính 2 phút kiểm cuối) → **KHÔNG kịp 10 phút**.
- **Năng lực cần có để kịp 8 phút xử lý + 2 phút kiểm:** `μ_cần = (2.400.000 / 480) + 2.000 = 7.000 event/s` (đang **thiếu 2.000 event/s**).
- **Phương án thực tế nếu chưa kịp nâng `μ`:** (a) tạm tăng parallelism/consumer partition + batch write nếu DB đích chịu được, (b) tách ưu tiên luồng vận hành khẩn trước, replay phần lịch sử sau, và **thông báo sớm** SLA mới thay vì hứa liều.

**2. Thiết kế AI-Ready Data (điểm khác biệt lớn năm 2025–2026):**
- **Không cho LLM query thẳng raw:** AI gọi **MCP/Semantic API** đã khóa theo `market_id` + `role` của người hỏi, trỏ vào Gold đã qua quality gate.
- **Lọc quyền (ACL) trước khi retrieve vector:** Mọi chunk trong Vector Index gắn `market`, `role_allowlist`, `doc_version`, `updated_at`; filter cứng bằng metadata trước bước semantic similarity.
- **Incremental re-embedding:** Lưu `content_hash` để chỉ embed lại tài liệu/chunk thay đổi (tránh tốn chi phí embedding lại toàn bộ mỗi đêm). Khi tài liệu bị gỡ → xóa chunk tương ứng và ghi audit log.
- **Quarantine trước AI:** Bản ghi thiếu/lệch schema bị chặn ở Bronze/Silver, không được đi vào Gold hay Vector Index.

**3. Khi cắt 50% chi phí:** Giữ nguyên Bronze raw & quality gate/ACL; hạ tần suất cập nhật của các mart không khẩn cấp (từ 2 phút về 15–60 phút), compact small files để giảm request S3/compute, và cache các câu hỏi AI/dashboard phổ biến theo phiên `as_of`.

</details>

---

## Phiếu tự chấm thời đại AI · 25 điểm

Mỗi tiêu chí 0–5 điểm. Mục tiêu tự luyện: **≥ 20/25** và **không tiêu chí nào dưới 3**.

| Tiêu chí | 1–2 điểm (chưa đạt) | 3 điểm (đạt nền) | 5 điểm (sẵn sàng Global/Senior) |
| --- | --- | --- | --- |
| **Framing & Ràng buộc** | Lao vào vẽ tool/code ngay | Hỏi lại grain và SLA cơ bản | Chốt đủ người dùng, grain, time basis, ACL/PII, ngưỡng lỗi trước khi chạm code/AI |
| **Core No-AI vững chắc** | Sai JOIN/window/NULL/Dict overwrite | Đúng logic chính, cần nhắc test biên | Đúng tuyệt đối, tự đưa phản ví dụ, giải thích O(n) / RAM / execution plan |
| **AI Audit & Bug Spotting** | Chấp nhận code AI mù quáng | Bắt được lỗi cú pháp/rõ ràng | Bắt hết lỗi ngầm (fan-out, silent swallow, conflict, skew, small files) + test chứng minh |
| **Trade-offs, Cost & AI Safety** | Chọn Kafka/Spark/RAG theo trend | Nêu 1 ưu/nhược điểm | Tính đúng tải (`B/(μ−λ)`), nêu phương án đơn giản hơn, bảo vệ PII/ACL & chi phí |
| **Giao tiếp & Ownership** | Mơ hồ, lẫn "đã làm" với "đề xuất" | Trình bày rõ luồng | Gọn, thẳng, song ngữ tự tin (nếu C/D), nói trung thực giới hạn & cách xác minh |

[Quay lại mục lục phỏng vấn](README.md) · [13 · Bản đồ công ty VN](13_company_tiers_and_round_playbook.md) · [14 · Tối ưu kiến thức thời đại AI](14_ai_era_interview_and_study_optimization.md)
