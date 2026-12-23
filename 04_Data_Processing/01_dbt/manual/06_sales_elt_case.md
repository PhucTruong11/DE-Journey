# 06 · dbt sales ELT: source → model graph → serving

Ví dụ thiết kế này dùng sales/refund để nối SQL logic, grain và publication.
Không đại diện một project hay deployment đã tạo trong repo.

## 1. Question và metric contract

Focus question: net sales theo ngày/channel là bao nhiêu tại as-of; refunds đến muộn làm kỳ cũ đổi thế nào?

| Thuộc tính | Quy tắc tham chiếu |
| --- | --- |
| Sales trước refund | Tổng line amount sau giảm giá của completed orders |
| Refund | Tổng successful refund transactions gắn vào line hợp lệ |
| Net sales | Sales trước refund − successful refunds, không VAT/phí ship |
| Currency | Một VND scope; không cộng chéo currencies |
| Time basis | Ngày đặt đơn; refund gắn về ngày đơn gốc |
| As-of | Chỉ dùng source versions đã có hiệu lực và được nhận trước cutoff theo contract |
| Payment | Measure thu tiền riêng; không cộng vào sales |
| Output grain | Ngày đơn × channel × currency |

Định nghĩa này phục vụ ví dụ kiến trúc; trạng thái ghi nhận doanh thu cần business owner phê duyệt.

## 2. Input source relations đã được load

| Source relation | Grain/context | Fields cần thiết |
| --- | --- | --- |
| raw_orders | Source order/version trong batch | Order key, date, channel, status, currency, source/load times |
| raw_order_items | Source line/version trong batch | Line key, order key, amount, source/load times |
| raw_payments | Payment transaction/version | Payment key, order key, amount, payment status, source/load times |
| raw_refunds | Refund transaction/version | Refund key, line key, amount, refund status, source/load times |

Raw versions có thể nhiều records cho cùng business key; staging resolve current/as-of trước khi assert current-state uniqueness.
Ví dụ giả định keys unique trong một shop; multi-tenant cần thêm scope vào keys/JOIN/tests.
Loader sở hữu raw fidelity/completion và extraction state; dbt không tự đọc API hoặc database log.

## 3. Model graph theo trách nhiệm

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    RO["source: raw_orders"] --> SO["stg_orders"]
    RI["source: raw_order_items"] --> SI["stg_order_items"]
    RR["source: raw_refunds"] --> SR["stg_refunds"]
    RP["source: raw_payments"] --> SP["stg_payments"]
    SO --> EI["int_eligible_order_items"]
    SI --> EI
    SR --> RF["int_refunds_by_line"]
    EI --> LF["fct_order_items"]
    RF --> LF
    LF --> OF["fct_orders"]
    SP --> PP["int_payments_by_order"] --> OF
    OF --> DM["mart_daily_sales"]
    DM --> G["Reconcile + publish policy"] --> C["Consumer relation"]
```

| Model | Input | Output/grain | Rules |
| --- | --- | --- | --- |
| stg_orders | Raw order versions | Một order tại as-of | Types, channel/status/currency, source version ordering |
| stg_order_items | Raw line versions | Một line tại as-of | Strict amount/key rules; giữ order reference |
| stg_refunds | Raw refund versions | Một refund tại as-of | Status/unit/version rules |
| stg_payments | Raw payment versions | Một payment tại as-of | Chỉ measure giao dịch đủ điều kiện theo payment contract |
| int_eligible_order_items | Typed orders + items | Một line thuộc eligible order | Population filter và attributes của order |
| int_refunds_by_line | Typed refunds | Một line có tổng refund success | Aggregate trước JOIN |
| fct_order_items | Eligible items + refund aggregate | Một line: sales/refunds/net | LEFT JOIN về unique line key |
| int_payments_by_order | Typed payments | Một order có tổng collected payment | Aggregate theo payment eligibility |
| fct_orders | Line fact + payment aggregate | Một eligible order | Tổng hợp line measures trước; payment riêng |
| mart_daily_sales | Order fact | Date × channel × currency | Counts/sums và metric/as-of context |

## 4. SQL/Jinja minh họa một model

Mảnh logic trong dbt project có source/ref/config đã phù hợp; không phải SQL độc lập:

```sql
SELECT
    i.line_id,
    i.order_id,
    i.order_date,
    i.channel,
    i.currency,
    i.line_amount AS sales_before_refund,
    COALESCE(r.refund_amount, 0) AS refund_amount,
    i.line_amount - COALESCE(r.refund_amount, 0) AS net_sales
FROM {{ ref('int_eligible_order_items') }} AS i
LEFT JOIN {{ ref('int_refunds_by_line') }} AS r
    ON i.line_id = r.line_id
```

`int_refunds_by_line` phải một row/line; `ref()` chỉ khai báo dependency, không tự bảo đảm uniqueness.
JOIN raw items với raw refunds/payments trực tiếp có thể nhân các measures.
SUM(DISTINCT amount) không sửa được lỗi vì hai giao dịch khác nhau có thể cùng amount.

## 5. Materialization theo nhu cầu

| Model group | Lựa chọn thường cân nhắc | Điều phải cân bằng |
| --- | --- | --- |
| Staging nhẹ | Views hoặc tables theo source/target | Query cost và upstream mutability |
| Shared core facts | Tables hoặc incremental theo workload | Reuse, changed keys và late corrections |
| Serving mart | Table/candidate relation hoặc strategy hỗ trợ | Consumer consistency, freshness và rebuild scope |

Đây là lựa chọn có điều kiện; không mặc định mọi staging là view hoặc mọi fact là incremental.
Full rebuild dễ giải thích trước khi changed-scope semantics đủ tin cậy.

## 6. Late refund và affected scope

Refund mới cho line của đơn ngày 20 được nhận ngày 26.
Source-change signal làm line đó thuộc changed set; downstream phải lấy đủ inputs của affected order/day để tính lại.
Chỉ đưa delta refund vào daily aggregate không tái tạo đầy đủ sales/orders của group.

Nếu order bị canceled hoặc chuyển channel, group cũ cũng cần sửa; group biến mất có thể cần delete/replace chứ không chỉ merge rows mới.
Historical as-of dùng input versions được biết tại cutoff cũ; không đọc current raw/state của hôm nay rồi gắn nhãn quá khứ.

| Bước xử lý late refund | Dữ liệu phải giữ/đọc |
| --- | --- |
| Capture change | Refund key/version, source update time, received time, line reference |
| Resolve current/as-of | State theo ordering rule, tombstone/status theo contract |
| Xác định scope | Changed line → order → old/new date/channel/currency groups |
| Recompute | Toàn eligible lines/refunds/payments của affected order; toàn orders của affected daily groups |
| Apply và kiểm | Replace/delete/merge đúng scope, kiểm row counts/keys/sums ở cùng input-as-of |

Chỉ lọc `order_date >= hôm nay - 3` không bắt được refund mới cho order rất cũ.
Lookback trên source update time bắt changes trong cửa sổ nhưng có thể miss record tới muộn mang timestamp cũ; giới hạn phải gắn source SLA và replay policy.
Nếu group cũ biến mất hoàn toàn, không được suy “không có row output” là target cũ đã bị xóa.
Xem [SQL lookback và recompute đầy đủ groups](02_materialization_quality_and_history.md) và [incremental state xuyên công cụ](../../00_ELT_Flow/manual/09_incremental_state_and_late_data.md).

## 7. Quality evidence ở từng layer

| Ranh giới | Điều kiện |
| --- | --- |
| Raw readiness | Đủ sources/cutoff và metadata complete do ingestion cung cấp |
| Staging | Unique/not-null business keys theo current/as-of scope; types/domain hợp lệ |
| References | Line → order, refund → line, payment → order theo policy |
| Fact construction | JOIN cardinality và sums giữ đúng eligible population |
| Order/day roll-up | Sales/refund/net reconcile, orders không đếm lặp line |
| Serving | Candidate đúng version/as-of; không bị views/upstream mutable đổi nghĩa im lặng |

Macro có thể chuẩn hóa net-sales expression giữa các models; macro không sửa cardinality sai trước khi tính expression.
Data tests cần kiểm keys/references và reconciliation trên relations thật; unit tests kiểm riêng cases line không refund, nhiều refund đã aggregate và refund làm restate ngày cũ.
Seed có thể giữ mapping channel nhỏ nếu mapping có version/owner; thay mapping phải quyết định restate lịch sử.
Snapshot customer segment chỉ cần thêm khi question yêu cầu historical segment; không snapshot mọi source chỉ vì có feature đó.

Không yêu cầu collected payment luôn bằng sales: order chưa thanh toán hoặc payment timing có thể hợp lệ theo contract.
Reconciliation phải dùng cùng eligibility/time basis; không so hai measures khác nghĩa chỉ vì cùng currency.

## 8. Từ ingest đến approved release

Airflow/platform chốt input/code/metric context rồi điều phối chuỗi có gates:

| Thứ tự | Input → output | Điều kiện đi tiếp |
| --- | --- | --- |
| 1. Ingest/commit | Source versions → raw batches + complete manifest | Đủ required sources/shops/cutoff; state advance theo commit protocol |
| 2. Source freshness | Configured sources + time signal → freshness evidence | Explicit invocation theo dbt runtime và đúng selected sources; không thay completeness checks |
| 3. Build | Fixed input + selected resource graph → candidate relations + node outcomes | Ancestors/seed/snapshot/tests cần thiết được xử lý theo selection; không tự coi parent tồn tại là parent mới |
| 4. Reconcile | Candidate + required inputs → grain/coverage/amount evidence | Sales/refunds/net đúng population/as-of và required blocker tests đều đạt |
| 5. Publish | Approved candidate → serving reference + release ledger | Commit/switch đã xác nhận; consumer biết input-as-of/metric version |

Freshness YAML không tự chạy sau ingestion; `dbt build` không thay một explicit source freshness invocation.
dbt v1 thường dùng `dbt source freshness`; dbt v2+ dùng `dbt freshness` cho configured sources/models, legacy source command vẫn chỉ kiểm sources.
Source freshness phải kiểm time signal phù hợp: raw `_loaded_at` mới khác source business event mới; empty source cần explicit no-data/completeness policy.
Nguồn: [Source command](https://docs.getdbt.com/reference/commands/source), [Freshness v2](https://docs.getdbt.com/reference/commands/freshness).

Invocation/results cho biết resources nào đã chạy hoặc skip; artifacts không tự là published-release ledger.
Quality blockers phải được đánh giá trước serving reference switch.
Build/test failure không rollback toàn graph; approved release cần được bảo vệ bằng architecture riêng.
Không để candidate view tiếp tục đọc raw mutable khác input vừa reconcile rồi coi release đó đã được kiểm.

| Retry gặp ở đâu? | Cách suy luận idempotency |
| --- | --- |
| Sau raw commit, trước task success | Batch ID/manifest có rồi thì reconcile và resume/no-op, không append batch nghiệp vụ lần hai |
| Sau incremental apply, trước nhận outcome | Xem target/write evidence theo key/scope; cùng input phải về cùng state theo protocol |
| Sau reconcile | Chỉ publish đúng candidate đã được kiểm; nếu input candidate đổi thì evidence cũ không còn đủ |
| Sau serving switch, trước audit response | Đọc serving reference/release ID trước khi lặp publication |

Hai runs đồng thời sửa cùng order/day cần lock/version/concurrency policy; `unique_key` hoặc Airflow retry không tự ngăn lost update.
Đọc [case đầy đủ ingest → publish](../../00_ELT_Flow/manual/10_ingest_to_publish_case.md) để xem một chuỗi evidence xuyên công cụ.

## 9. Phối hợp với các công nghệ khác

Python/dlt thực hiện E + L và giữ state/raw context.
dbt khai báo SQL model graph; target engine như DuckDB/warehouse/Spark SQL thực thi statements qua adapter tương thích.
Airflow điều phối dependencies giữa ingestion, transformation, gates và publish.
Đọc [Airflow ELT case](../../../03_Orchestration_And_Deployment/01_Airflow/manual/05_elt_case.md) để xem task contracts.

## Phân biệt test logic và kiểm độ phủ trên case giao vận

Giả sử mart tỷ lệ đúng hẹn đổi từ INNER JOIN thành LEFT JOIN để giữ kiện chưa giao. [Ba kiện P1–P3](../../../00_Business_And_Insight/manual/02_business_domains.md) cho một trường hợp kiểm logic cố định. Kỳ vọng mẫu bằng 3, tử bằng 1. Thêm lần quét trùng P1 vẫn phải cho kết quả như cũ. Kiểm riêng mỗi kiện chỉ có một dòng sau transform.

Để kiểm dữ liệu thật, so tập khóa kiện đến hạn của nguồn đã chốt với tập khóa của fact trước khi aggregate. Một data test trả lại khóa thiếu hoặc thừa phải chặn candidate. Kiểm missing partition ở manifest riêng vì khi nguồn thiếu, cả hai tập khóa lấy từ cùng nguồn sai có thể vẫn khớp. Lưu ID của bộ input cùng kết quả test rồi mới phát hành. Xem [dbt data tests](https://docs.getdbt.com/docs/build/data-tests).

## Ranh giới hiểu đúng

Model names phải nối được với grain và input/output; không chỉ là các thư mục staging/core/marts.
Một thay đổi metric cần review affected models, historical scope và consumer contract.
Nguồn: [Models](https://docs.getdbt.com/docs/build/models), [Incremental models](https://docs.getdbt.com/docs/build/incremental-models), [Data tests](https://docs.getdbt.com/docs/build/data-tests), [Build](https://docs.getdbt.com/reference/commands/build).
Đọc [Macro system](03_jinja_macros_and_packages.md), [Snapshot và tests](04_snapshots_and_testing_system.md), [Execution và artifacts](05_execution_selection_and_artifacts.md) để giải thích các resource trong case.
Đối chiếu **27/10/2026**; adapter/engine/command semantics cần phù hợp version triển khai.

[Đối chiếu một thay đổi metric từ SQL đến phát hành](../../../03_Orchestration_And_Deployment/03_CI_CD/manual/01_query_to_release.md).
