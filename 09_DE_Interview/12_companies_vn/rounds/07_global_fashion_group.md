# Global Fashion Group · Đa thị trường FX/Returns & AI-Ready Data (Song ngữ)

[Đề và nguồn tham khảo Q153–Q160](../11_global_fashion_group.md) · [Hướng dẫn và thang điểm](README.md)

**Buổi mô phỏng 90 phút (khuyến khích trả lời bằng tiếng Anh ở vòng 1 & 2).** Mọi SLA, số liệu và kiến trúc là giả định luyện tập, không đại diện cho hệ thống nội bộ của GFG/ZALORA/THE ICONIC.

## Vòng 1 · Architecture & Governance · 25 phút (EN)

**Interviewer.** *"We run fashion e-commerce across Singapore (SGD), Malaysia (MYR), and Australia (AUD). Finance wants consolidated EUR revenue every morning with locked FX rates. Meanwhile, our internal AI Merchandising Assistant should answer questions about return rates and product attributes—without leaking regional pricing/PII across markets. Design the pipeline."*

<details>
<summary>Mở sơ đồ và câu trả lời mẫu 60 giây (EN)</summary>

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  S1["ZALORA / SEA Sources"] --> ST1["Raw + Regional Staging<br/>(SGD / MYR · mask PII)"]
  S2["THE ICONIC / ANZ Sources"] --> ST2["Raw + Regional Staging<br/>(AUD · mask PII)"]
  FX["Daily FX Snapshot<br/>(fx_rate_as_of)"] --> C["Conformed Silver<br/>(local + locked EUR + tax split)"]
  ST1 --> C
  ST2 --> C
  C --> G["Gold Semantic Layer / Marts<br/>(dbt contracts + quality gate)"]
  G --> BI["Finance & Merchandising BI"]
  G -->|"Governed Metric API / RLS"| AI["AI Assistant"]
  CAT["Product Catalog<br/>(content_hash diff)"] --> V["Vector Index<br/>(market + role + model_ver)"]
  V -->|"Pre-filter ACL"| AI
```

**60-second English pitch:** *"I'd keep ingestion and PII masking separated by region, then conform both brands into shared order-line models storing local amount, tax breakdown, and a locked daily `fx_rate_as_of` so historical EUR figures never drift. Both BI and the AI assistant read from the exact same governed Gold layer with row-level market access enforced before retrieval. For unstructured catalog notes, I'd run incremental embedding using a `content_hash` and tag every chunk with market, role, and model version."*

</details>

## Vòng 2 · Cost, Quality & Incident · 25 phút (EN)

**Twist.** *"Yesterday our daily EUR revenue dropped 14% for one market. Our AI assistant immediately told executives 'sales collapsed because of low demand'. Two hours later we noticed a missing FX rate row silently dropped orders via an `INNER JOIN`, and BigQuery scan costs doubled after someone switched a core dbt model from incremental to full-refresh. How do you handle the incident and prevent both issues?"*

<details>
<summary>Đối chiếu kế hoạch xử lý và phòng ngừa</summary>

1. **Immediate triage:** Hold the dashboard & disable automated AI executive summaries for the affected market. Send a concise status update separating the confirmed `INNER JOIN fx` defect from actual demand.
2. **Fix the silent drop:** Change `INNER JOIN fx` to `LEFT JOIN fx` + blocking `not_null` / coverage test on `fx_rate_to_eur` so a missing currency **fails the gate loudly** instead of silently dropping revenue.
3. **Fix cost spike:** Restore `incremental` with a lookback window covering late returns, enforce `require_partition_filter`, set `maximum_bytes_billed` on dev/ad-hoc, and require a CI dry-run byte estimate before merging full-refresh changes.
4. **AI safety:** Require the assistant to surface `data_as_of`, coverage status, and refuse confident causal claims ("low demand") when a quality gate is degraded.

</details>

## Vòng 3 · Live coding · 40 phút

### SQL · 22 phút · Doanh thu quy EUR không làm rớt tiền khi thiếu tỷ giá

Cho `orders(order_id, market, currency, local_amt)` và `fx(currency, rate_to_eur)`. Tính tổng `net_eur` theo `market` và **đếm riêng `missing_fx_rows`** thay vì âm thầm loại bỏ đơn `VND` chưa có tỷ giá!

<details>
<summary>Lời giải DuckDB đã kiểm chứng</summary>

```sql
WITH orders(order_id, market, currency, local_amt) AS (
  VALUES
    ('O1', 'SG', 'SGD', 100),
    ('O2', 'AU', 'AUD', 200),
    ('O3', 'VN', 'VND', 500000)
),
fx(currency, rate_to_eur) AS (
  VALUES ('SGD', 0.70), ('AUD', 0.60)
)
SELECT
  o.market,
  COUNT(*) AS total_orders,
  COUNT(*) FILTER (WHERE f.rate_to_eur IS NULL) AS missing_fx_rows,
  ROUND(SUM(o.local_amt * f.rate_to_eur), 2) AS known_eur
FROM orders o
LEFT JOIN fx f ON o.currency = f.currency
GROUP BY o.market
ORDER BY o.market;
```

Kỳ vọng: `AU → (1, 0, 120.00)`, `SG → (1, 0, 70.00)`, `VN → (1, 1, NULL)` — **tuyệt đối không biến `VN` thành `0` giả** hay làm mất dòng!

</details>

### Python · 18 phút · Incremental diff cho embedding catalog (giảm chi phí AI)

Cho dict `old_hashes: dict[str, str]` và `new_docs: dict[str, str]` (`sku -> text chuẩn hóa`). Dùng `sha256` để trả về `(to_embed, to_delete, unchanged_count)` nhằm chỉ re-embed phần thực sự đổi.

<details>
<summary>Lời giải Python đã kiểm chứng</summary>

```python
import hashlib


def diff_catalog_embeddings(
    old_hashes: dict[str, str],
    new_docs: dict[str, str],
) -> tuple[dict[str, str], list[str], int]:
    """Trả (sku->hash mới cần embed, sku cần xóa, số sku giữ nguyên)."""
    to_embed: dict[str, str] = {}
    unchanged = 0
    for sku, text in new_docs.items():
        digest = hashlib.sha256(text.strip().encode("utf-8")).hexdigest()[:16]
        if old_hashes.get(sku) == digest:
            unchanged += 1
        else:
            to_embed[sku] = digest
    to_delete = sorted(old_hashes.keys() - new_docs.keys())
    return to_embed, to_delete, unchanged


h_same = hashlib.sha256("cotton shirt".encode("utf-8")).hexdigest()[:16]
old_state = {"SKU-1": h_same, "SKU-2": "old_hash", "SKU-OLD": "dead"}
new_catalog = {"SKU-1": " cotton shirt ", "SKU-2": "linen shirt", "SKU-3": "wool coat"}

embed, delete, same = diff_catalog_embeddings(old_state, new_catalog)
assert same == 1
assert set(embed.keys()) == {"SKU-2", "SKU-3"}
assert delete == ["SKU-OLD"]
```

*Ghi chú production:* Luôn kèm `embedding_model_version` vào khóa kiểm tra; khi nâng model v1 → v2 phải dựng index song song rồi đổi alias nguyên tử thay vì trộn vector 2 không gian khác nhau.

</details>

[Chọn case khác](README.md) · [Bộ câu hỏi GFG Q153–Q160](../11_global_fashion_group.md)
