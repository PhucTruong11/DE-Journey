# Global Fashion Group · đa thị trường, quản trị dữ liệu và AI-ready platform

**[Luyện 3 vòng · Song ngữ EN, FX/AI-ready, SQL và Python](rounds/07_global_fashion_group.md)**

Dựa trên thông tin tuyển dụng công khai của [Global Fashion Group (GFG)](https://global-fashion-group.com/) — tập đoàn đứng sau các nền tảng thời trang **ZALORA** và **THE ICONIC** với engineering hub tại TP.HCM — trọng tâm vai trò Data Engineer xoay quanh **SQL & Data Modeling, Python, dbt, Cloud Data Warehouse (BigQuery/Snowflake), Data Governance, chất lượng dữ liệu, Data Enablement for AI** và **tiếng Anh giao tiếp môi trường đa quốc gia**.

**Đề mô phỏng song ngữ (Nhóm D · global product MNC tại VN).** Số liệu và tình huống bên dưới là giả định luyện tập; hãy thử trả lời các câu tiếng Anh thành tiếng trong 60–90 giây trước khi mở đáp án.

## Q153 · Cơ bản

**Why does a fashion e-commerce platform need both `gross_revenue` and `net_revenue_after_returns` modeled explicitly in the warehouse?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Fashion has high return rates that arrive days or weeks after delivery. Operations teams track immediate demand (`gross_revenue`), while finance and merchandising care about realized value (`net_revenue_after_returns`). Modeling both as separate governed columns—with an explicit return-attribution date policy—prevents teams from arguing over mismatched numbers.

<details>
<summary>Hỏi tiếp — Should returns reduce the original order date or the return-processed date?</summary>

It depends on the question: finance uses accounting/return-processed date for closed-book reporting, while merchandising evaluates product quality and campaign ROI against the original order date. Expose both time axes clearly rather than forcing one silently.

</details>

</details>

## Q154 · Cơ bản

**When combining orders from Singapore (SGD), Australia (AUD), and Malaysia (MYR), what are two common FX conversion bugs?**

<details>
<summary>Đối chiếu câu trả lời</summary>

1. Applying *today's* FX rate retroactively to historical orders, making last quarter's reported revenue shift silently every morning.
2. Converting without recording `fx_rate_date`, `source_currency`, and `base_currency`, so finance cannot reconcile local-currency payouts against consolidated reports.

<details>
<summary>Hỏi tiếp — How do you fix historical restatement risk?</summary>

Store both `local_amount` + `currency` and lock an `fx_rate_as_of` version (e.g., daily closing rate snapshot) at the line/order grain. For trend analysis free of FX swings, expose a separate constant-currency metric.

</details>

</details>

## Q155 · Ứng dụng · SQL

**Viết SQL tính `total_lines`, `returned_lines` và `net_eur` theo từng thị trường (`AU`, `SG`) từ hai loại tiền `AUD` và `SGD`, quy đổi bằng bảng tỷ giá `fx`.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đầu ra mong đợi trên DuckDB: `AU → (2, 0, 150.00)`, `SG → (2, 1, 70.00)`.

```sql
WITH lines(line_id, market, currency, local_amt, is_returned) AS (
  VALUES
    ('L1', 'SG', 'SGD', 100, false),
    ('L2', 'SG', 'SGD', 100, true),
    ('L3', 'AU', 'AUD', 200, false),
    ('L4', 'AU', 'AUD',  50, false)
),
fx(currency, rate_to_eur) AS (
  VALUES ('SGD', 0.70), ('AUD', 0.60)
)
SELECT
  l.market,
  COUNT(*) AS total_lines,
  COUNT(*) FILTER (WHERE l.is_returned) AS returned_lines,
  ROUND(SUM(CASE WHEN NOT l.is_returned THEN l.local_amt * fx.rate_to_eur ELSE 0 END), 2) AS net_eur
FROM lines l
INNER JOIN fx ON l.currency = fx.currency
GROUP BY l.market
ORDER BY l.market;
```

<details>
<summary>Hỏi tiếp — Vì sao `INNER JOIN fx` có thể làm mất doanh thu âm thầm?</summary>

Nếu một thị trường mới gửi `currency = 'VND'` chưa có trong bảng `fx`, `INNER JOIN` loại bỏ toàn bộ dòng đó không báo lỗi. Dùng `LEFT JOIN` kèm test `not_null` cho `fx.rate_to_eur` (và hold/cảnh báo nếu thiếu tỷ giá) thay vì âm thầm rớt tiền.

</details>

</details>

## Q156 · Ứng dụng

**How would you organize a dbt project serving both ZALORA (SEA) and THE ICONIC (ANZ) without duplicating business logic or leaking regional data?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Keep raw ingestion and source-specific cleaning separated by brand/region (`staging_zalora`, `staging_iconic`), conform them to shared entity contracts (`int_order_lines`, `dim_product`), and enforce regional access via row-level security or region-scoped schemas/roles in the serving layer. Share metric definitions via versioned dbt models/macros and CI contracts.

<details>
<summary>Hỏi tiếp — What if ANZ defines tax-inclusive revenue while SEA reports tax-exclusive?</summary>

Store `tax_amount`, `gross_ex_tax`, and `gross_inc_tax` explicitly at the canonical layer. Let the regional mart expose the clearly named local convention while consolidated reporting uses a single standardized definition.

</details>

</details>

## Q157 · Ứng dụng

**A merchandising VP complains that the return-rate dashboard is "broken" because it jumped from 18% to 29% overnight. How do you triage this calmly in English?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Acknowledge the impact and verify two hypotheses in parallel: (1) *data issue*—check freshness, numerator/denominator coverage, schema changes, or duplicate return events from the latest pipeline run; (2) *business shift*—segment by market, brand, category, and return reason to isolate a specific campaign, size-guide change, or courier delay. Share a concise status note with the confirmed scope and ETA before publishing any speculative cause.

<details>
<summary>Hỏi tiếp — Suppose yesterday's denominator (shipped orders) missed one regional feed?</summary>

Hold the dashboard on the last verified snapshot, state clearly which region is missing and why, reload the missing feed, reconcile both totals, and add a regional completeness test to prevent silent partial runs.

</details>

</details>

## Q158 · Chuyên sâu

**What does "governed and AI-ready data" actually mean in practice for a global e-commerce data platform?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Four concrete pillars: (1) **Clear contracts & lineage** (grain, owner, definitions, `as_of` version) so both humans and AI agents know what a column means; (2) **Automated quality & freshness gates** so bad/partial batches are quarantined before reaching BI or embeddings; (3) **Least-privilege access & PII protection** enforced at the data layer *before* retrieval; and (4) **Semantic consistency** so an AI agent answers KPI questions through the same governed metrics layer used by dashboards.

<details>
<summary>Hỏi tiếp — How would you measure whether a dataset is "AI-ready" rather than just calling it that?</summary>

Check objective signals: schema contract pass rate, freshness SLO adherence, zero unmasked PII in analytics/embedding layers, documented owner/glossary coverage, and pass rate on a curated golden evaluation set of business questions.

</details>

</details>

## Q159 · Chuyên sâu

**Product catalog attributes (color, material, sizing notes) are updated daily by thousands of sellers. How do you keep an AI search/assistant index fresh without re-embedding the whole catalog every night?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Compute a deterministic `content_hash` over the normalized text fields used for embedding. Run incremental diffs against the index metadata: only re-embed new or hash-changed SKUs, soft-delete/remove discontinued SKUs immediately so out-of-stock items stop appearing, and track `catalog_version` + `embedding_model_version` so model upgrades can be backfilled safely in parallel.

<details>
<summary>Hỏi tiếp — What if the embedding model changes from v1 to v2?</summary>

Vectors from different models live in incompatible spaces; build a new v2 index in shadow mode, run relevance evaluation against golden queries, then swap the read alias atomically—never mix v1 and v2 vectors in one index.

</details>

</details>

## Q160 · Chuyên sâu

**As a Data Engineer on a global team spanning Vietnam, Singapore, and Sydney, how do you prevent conflicting KPI definitions across time zones and teams?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Treat metric definitions as code with RFC/PR review: one documented owner, explicit grain/filters/timezone/currency, automated regression tests showing before/after diffs on historical periods, and concise asynchronous documentation (ADR) so stakeholders in other time zones can review decisions without needing live meetings for every change.

<details>
<summary>Hỏi tiếp — Two markets disagree on whether cancelled-before-shipment counts as a return?</summary>

Give them two distinct metric names (`cancel_before_ship_rate` vs `post_delivery_return_rate`) instead of letting both teams overwrite the same `return_rate` label with incompatible formulas.

</details>

</details>

## Tự đánh giá

Điểm ăn tiền tại công ty product toàn cầu là **tiếng Anh mạch lạc, xử lý đa tiền tệ/múi giờ/thuế sạch sẽ, governance thực chất (không nói suông) và dữ liệu sẵn sàng cho cả BI lẫn AI**. Ôn [lineage/governance](../../05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/01_governance_and_metric_changes.md) và [RAG pipeline](../../06_AI_ML_For_DE/manual/06_rag_pipeline.md).

[Mục lục theo công ty](README.md) · [Bản đồ 4 nhóm công ty VN](../13_company_tiers_and_round_playbook.md)
