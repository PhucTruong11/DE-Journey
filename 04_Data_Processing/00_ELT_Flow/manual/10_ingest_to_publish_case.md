# 10 · Case: ingest → freshness → build → reconcile → publish

Case này nối input formats, raw, cleaning, incremental state và dbt vào cùng một system flow. Mục tiêu là giải thích **từng stage nhận gì, làm gì, ghi gì và xử lý lỗi thế nào**. Đây là architecture tham chiếu, không phải project đã được triển khai.

**Phân biệt các bộ số.** Bài này dùng O1 và O2, chung với [bán lẻ](../../../00_Business_And_Insight/manual/02_business_domains.md) và [phân bổ chiến dịch](../../../02_Data_Storage/03_Data_Warehouse/manual/02_shared_dimensions_and_history.md). [Bài SQL dùng O101–O104](../../../01_Foundation/02_SQL/manual/06_sql_case_and_reconciliation.md) và [ví dụ Spark](../../02_Spark/manual/04_sales_case_and_design_choices.md) dùng các bộ dữ liệu độc lập. Khi so engine, phải cố định cả dữ liệu, thời điểm và định nghĩa.

## 1. Chốt question, grain và time trước

**Question:** net sales theo ngày đặt đơn/kênh là bao nhiêu tại input as-of hiện tại? Refund muộn gắn về ngày đơn gốc. Amounts là integer VND; successful payments là measure riêng, không cộng vào sales.

| Dataset | Grain/key của case | Vai trò |
| --- | --- | --- |
| Orders current/history | Shop × order × source version | Eligibility, order date, channel và source changes |
| Order items | Shop × line × source version | Sales sau discount, một line thuộc một order |
| Refund transactions | Shop × refund × source version | Successful refund amount và line reference |
| Line fact | Shop × line | Sales, refund và net của line theo state/as-of đã chọn |
| Order fact | Shop × order | Roll-up đủ các lines |
| Mart | Shop × order business date × channel × currency | Output phục vụ question |

Baseline: O1 ngày 20/web gồm L1=100000, L2=50000; O2 ngày 21/app gồm L3=80000. Chưa có refund, tổng net=230000. Các snapshots nguồn trong fixture đều complete, IDs unique trong shop.

## 2. Một architecture đủ dùng

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    API["API JSON: orders + refunds"] --> I["Python ingestion"]
    CSV["CSV export: order items"] --> I
    I --> R["Committed raw batches + manifest / ledger"]
    R --> F{"Freshness + source coverage"}
    F --> C["Clean / resolve source state"]
    C --> Q{"Types / keys / references"}
    Q --> B["dbt build: core + mart candidate"]
    B --> RC{"Reconcile candidate cùng scope"}
    RC --> P["Publish approved release"] --> BI["SQL / BI consumers"]
    R -. "retained inputs" .-> RP["Replay / repair"]
    RP --> C
    O["Airflow: dependencies + retries + run context"] -.-> I
    O -.-> B
    O -.-> P
```

Clean có thể là staging resources trong cùng dbt graph; diagram tách theo trách nhiệm để nhìn rõ quality boundary. Warehouse SQL là compute mặc định của case. Spark là lựa chọn khi workload cần, không bắt buộc thêm vào pipeline để đọc JSON/CSV.

## 3. Stage contracts và state

| Stage | Input → output | Completion/evidence | Khi chưa đạt |
| --- | --- | --- | --- |
| Ingest | Endpoint/files + scope → committed raw | Pages/files coverage, checksum/counts, schema/source context | Retry/reconcile raw, chưa advance state khi commit chưa chắc |
| Readiness/freshness | Raw manifest + source clocks → decision | Đúng feeds/shop/cutoff, freshness theo policy | Wait/hold hoặc explicit partial scope được duyệt |
| Clean/state | Fixed raw input versions → canonical typed rows + rejects | Parse/domain/key/version rules, accepted coverage | Hold affected key/batch; giữ evidence để repair |
| Build | Canonical relations + logic → candidate facts/mart | dbt outcomes, model versions, target job IDs | Giữ approved release; retry từ input/state đã xác định |
| Reconcile | Candidate + source/canonical totals cùng scope → checks | Keys, grain, amounts, missing groups và coverage | Hold candidate, tìm đúng boundary sai |
| Publish | Approved candidate → consumer reference/release | Release/input/code/as-of registry | Reconcile outcome nếu response/audit fail |

Ingest checkpoint, transform progress và serving release được lưu riêng theo architecture. Ingest có thể commit raw/checkpoint B27 dù transform B27 đang bị hold: input đã giữ đủ thì sửa parser/model và replay từ raw, không cần giả vờ source chưa từng được nhận.

## 4. API/file bytes thành raw input

Orders JSON có envelope, pages và nested items theo source contract; CSV items có header/encoding/schema version. Nếu API cũng chứa items, case phải chọn một authoritative source hoặc rule đối soát; không tự union hai copies thành hai sales.

Raw giữ payload/source rows và manifest theo fidelity đã thỏa thuận, gồm batch ID, source/entity/shop, source schema/version, source bounds/snapshot context, original object references, counts và commit state. Chọn raw grain trước khi đếm: một JSON order chứa hai items không phải hai raw documents.

Parquet có thể là typed derivative phục vụ scan; không gọi nó là original CSV bytes. Parser/schema version và raw references nối derivative với input gốc. Nếu conversion đã ép `0012` thành integer 12 thì Parquet schema hợp lệ vẫn không khôi phục ID gốc.

Chi tiết: [API → raw contract](../../../01_Foundation/03_API/manual/01_http_to_raw_contract.md), [JSON/CSV/Parquet và schema drift](../../../02_Data_Storage/01_Data_Formats/manual/01_representation_schema_and_drift.md).

## 5. Freshness không thay completion và completeness

| Signal | Chứng minh trong phạm vi nào? | Vẫn có thể sai gì? |
| --- | --- | --- |
| Batch committed | Tập input đã nhận được có completion boundary | Source chưa xuất đủ records hoặc thiếu một shop |
| Recent `loaded_at` | Có dữ liệu được load gần đây | Các rows khác/ngày khác/nguồn khác vẫn thiếu |
| Recent source marker | Có source update mới | Không chứng minh mọi page trước marker đã tới |
| Coverage ledger | Các feeds/partitions theo contract đã xác nhận | Rule producer/expected population có thể sai |
| Product as-of/freshness | Consumer biết output đại diện input tới đâu | Chưa chứng minh metric/grain đúng |

Workflow gọi freshness check **tường minh** trước bước cần gate. dbt v1 dùng `dbt source freshness`; dbt v2 có `dbt freshness` cho sources/models đã cấu hình, còn legacy source command vẫn có scope riêng. Chọn theo runtime/adapter; `dbt build` không thay thao tác freshness độc lập được yêu cầu ở đây. [dbt freshness config](https://docs.getdbt.com/reference/resource-configs/freshness), [source command](https://docs.getdbt.com/reference/commands/source).

Empty refund batch có thể là “đã kiểm đủ nguồn, zero changes”. `MAX(loaded_at)` trên zero rows không tạo bằng chứng đó; load ledger/manifest cần ghi source check/cutoff theo contract. Không chèn refund giả amount=0 chỉ để freshness query xanh. Đồng thời fresh ingestion của một export nguồn đã cũ không làm source snapshot mới hơn.

## 6. Clean trước khi data trở thành model input

| Input issue | Xử lý trong case | Tác động downstream |
| --- | --- | --- |
| `order_id="0012"` | Giữ string identity; không cast int | JOIN giữ đúng key |
| `currency=" vnd "` | Trim/case theo allowlist có version | Amounts chỉ cộng cùng currency |
| `amount="80k"` | Parse error theo integer contract; quarantine/hold | Không tạo sales=80 hoặc0 |
| Date `01/02/2026` khi contract ISO | Không đoán day/month; cần schema/version rule nguồn | Không phân bổ sai business date |
| Source v2 đổi field type/unit | Detect drift, versioned mapping + compare/backfill theo impact | Không để model vừa có VND vừa có nghìn VND |
| Hai deliveries của R1 cùng version | Giữ delivery lineage, canonical refund chỉ tính một lần | Refund không bị nhân |
| Latest order version invalid | Hold affected key/scope, không âm thầm quay về v1 hợp lệ | Không giả báo cáo current khi state mới chưa được hiểu |

Chỉ có accepted rows chưa đủ để publish: scope còn reject có thể làm thiếu sales/refund. Case tài chính ở đây yêu cầu không có unresolved blockers trong serving scope; policy partial chỉ hợp lệ khi consumer được báo scope/as-of/coverage tương ứng. Xem [11 · Cleaning và schema evolution](11_cleaning_and_schema_evolution_case.md).

## 7. source(), ref() và view/table nằm ở đâu?

`source('commerce_raw', 'order_items')` resolve một **relation nguồn đã tồn tại và được khai báo** ở target. JSON/CSV files phải được loader hoặc engine external-table mechanism phù hợp làm cho queryable; source declaration không tự gọi API hoặc parse mọi file.

`ref('stg_order_items')` resolve model relation/dependency trong project. Nó không dedup, kiểm FK hoặc tự đưa mọi ancestor vào selection của bất kỳ command nào. Đọc [dbt source/ref](../../01_dbt/manual/01_project_and_model_graph.md).

| Layer trong thiết kế case | Lựa chọn tham chiếu | Lý do / giới hạn |
| --- | --- | --- |
| Raw | Append/versioned tables hoặc files + manifest | Replay/audit theo source versions và retention |
| Staging cho candidate | Typed relations từ fixed raw scope; table khi cần giữ output cố định | View đọc upstream mutable sẽ đổi theo raw mới |
| Core facts | Table hoặc incremental có source-version guards | Lặp lại không nhân business effect; deletes phải có policy |
| Daily mart candidate | Complete table/scope replacement theo affected groups | Không chỉ append số tổng mới lên số cũ |
| Serving | Controlled reference tới approved release | Atomic/consistent switch theo engine; không giả mọi engine giống nhau |

View lưu query definition; table lưu kết quả build nhưng cũng có thể bị overwrite/update sau đó. Một release ổn định cần **input + output visibility contract**, không chỉ chọn materialized='table'. Xem [dbt materializations và timeline](../../01_dbt/manual/02_materialization_quality_and_history.md).

## 8. Refund muộn: từ change detection tới recompute đủ order

Ngày 27 nhận R1=20000 cho L1 của O1 ngày 20. Nếu source_updated_at tăng ngày 27, loader bắt theo change marker đó; nếu marker cũ nhưng API xuất trễ, overlap chỉ giúp trong giới hạn cửa sổ. Sau resolve/dedup, refund state chứa R1 đúng một lần.

SELECT sau tự chứa, dùng integer amounts và canonical input đã validate; minh họa **recompute**, không phải code MERGE triển khai:

```sql
WITH items(order_id, line_id, amount) AS (
    VALUES ('O1', 'L1', 100000), ('O1', 'L2', 50000),
           ('O2', 'L3', 80000)
), refunds(refund_id, line_id, amount) AS (
    VALUES ('R1', 'L1', 20000)
), changed_refund_lines(line_id) AS (
    VALUES ('L1')
), affected_orders AS (
    SELECT DISTINCT i.order_id
    FROM items AS i
    INNER JOIN changed_refund_lines AS c ON i.line_id = c.line_id
), refunds_by_line AS (
    SELECT line_id, SUM(amount) AS refund_amount
    FROM refunds GROUP BY line_id
), full_order_scope AS (
    SELECT i.order_id, i.line_id, i.amount,
           COALESCE(r.refund_amount, 0) AS refund_amount
    FROM items AS i
    INNER JOIN affected_orders AS a ON i.order_id = a.order_id
    LEFT JOIN refunds_by_line AS r ON i.line_id = r.line_id
)
SELECT order_id, COUNT(*) AS line_count,
       SUM(amount) AS sales,
       SUM(refund_amount) AS refund_amount,
       SUM(amount - refund_amount) AS net_sales
FROM full_order_scope
GROUP BY order_id;
-- O1: line_count=2, sales=150000, refund=20000, net=130000.
```

O2 vẫn net=80000, overall=210000. Chỉ tính line L1 vừa đổi sẽ tạo order net=80000, mất L2=50000; chỉ append R1 rồi cộng mọi delivery của overlap sẽ trừ refund hai lần. Changed keys xác định scope, còn source/current relations đầy đủ cung cấp phép tính.

## 9. Reconcile keys, measures và scope

| Check của fixture sau refund | Expected | Lỗi nó giúp lộ |
| --- | --- | --- |
| Eligible orders | 2 unique orders | Order biến mất ngoài ý định |
| Canonical items | 3 lines, mỗi line thuộc một order | Dedup sai hoặc source thiếu lines |
| Sales trước refund | 230000 VND | JOIN fanout hoặc thiếu items |
| Successful refunds | 20000 VND | Duplicate refund / sai eligibility |
| Net sales | 210000 VND | Equation/scope/recompute sai |
| Mart ngày20/web | 130000 VND | Chỉ rebuild ngày load thay vì ngày đơn |
| Mart ngày21/app | 80000 VND | Affected-scope update đè phần không liên quan |
| Coverage và parse blockers | Đủ feeds/shop/cutoff; zero unresolved blockers theo policy | Totals tình cờ khớp nhưng population sai |

Tổng phải cùng scope/currency/as-of, và reference dùng để đối soát cũng có lineage. Một grand total khớp có thể che việc hai kênh bù sai nhau; kiểm theo key/groups, missing rows và distribution nữa. Publish dùng candidate đã check; nếu candidate/inputs đổi sau reconcile, evidence có thể không còn áp dụng.

## 10. Update, delete và schema change tác động mart thế nào?

| Change sau đó | Output phải xử lý | Cách tránh stale data |
| --- | --- | --- |
| O1 channel web → app | Chuyển130000 ngày20 từ web sang app | Recompute old+new groups; xóa group web cũ nếu rỗng |
| O1 cancelled theo eligibility policy | Loại đóng góp O1; overall còn80000 | Explicit delete/replace affected scope, không chỉ filter delta |
| Currency/money unit đổi | Không cộng với unit cũ chưa convert | Contract migration, compare/backfill và metric version |
| Ngày đơn sửa20→19 | Chuyển net giữa hai business dates | Capture old group context và rebuild cả hai ngày |
| Parse rule được sửa cho batch bị hold | Dẫn xuất accepted data mới từ raw đã giữ | Parser version mới, reprocess rejects, reconcile rồi publish |

Không full-refresh snapshot history bừa để giải quyết drift; history có thể chứa versions nguồn không còn giữ. Một full rebuild model cũng chỉ đúng bằng input/history mà nó đọc được. Xem [incremental và late data](09_incremental_state_and_late_data.md).

## 11. Failure/recovery theo boundary

| Failure | Đã có gì? | Hành vi |
| --- | --- | --- |
| Page/file thiếu | Raw partial | Chưa ready; resume/retry theo source contract |
| Raw commit thành công, response mất | Durable batch có thể đã tồn tại | Reconcile batch identity trước ghi lại |
| Checkpoint cũ sau raw commit | Raw đủ, ingest state chưa tiến | Replay/no-op idempotent; concurrency guard |
| Schema/type đổi | Raw có thể đủ, canonical chưa hợp lệ | Hold affected scope, mapping/version migration, replay |
| Build/test/reconcile fail | Candidate có thể đã ghi một phần | Giữ approved release, sửa đúng cause và rebuild đúng scope |
| Publish xong, audit/event fail | Consumer có thể đã đọc release mới | Kiểm release pointer, sửa metadata/signal; không publish trùng mù |

Airflow retry không biến append thành idempotent. dbt build pass không tự chứng minh freshness/completeness hoặc atomic release. Trạng thái run, input và release cần nối bằng IDs/artifacts và có quy trình reconcile outcome chưa chắc chắn.

## 12. Chọn case tương tự để áp dụng

Sales/refund cần source changes + affected historical groups. Inventory cần late movements cập nhật các balance bị ảnh hưởng, không SUM balances qua ngày. Streaming shipment cần event-time policy/state cùng batch repair cho phần ngoài watermark. CSV reference mapping nhỏ có thể dùng full versioned replacement thay vì triển khai cursor phức tạp.

Đủ hiểu khi lần theo được một thay đổi từ source tới metric, nêu được stage nào reject/hold, state nào được commit và consumer đang đọc release nào. Nguồn cơ chế: [dbt models](https://docs.getdbt.com/docs/build/models), [incremental](https://docs.getdbt.com/docs/build/incremental-models), [freshness](https://docs.getdbt.com/reference/resource-configs/freshness), [Airflow task best practices](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html). Đối chiếu **27/10/2026**; số liệu và các protocol là fixture/thiết kế học kiến trúc.
