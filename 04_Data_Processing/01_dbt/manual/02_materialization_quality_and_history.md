# 02 · Materialization, incremental state, quality và history

Đầu vào: SQL model đúng grain, workload, source change semantics và consumer requirements.
Đầu ra: cách hiện thực model, update/history policy và điều kiện data product được sử dụng.

## 1. Materialization không phải business model

| Loại | Cách hiện thực | Khi hữu ích | Tradeoff |
| --- | --- | --- | --- |
| View | Relation lưu query definition | Transformation nhẹ, giảm bản sao | Query-time cost, dữ liệu thay đổi theo upstream |
| Table | Lưu kết quả model sau build | Query dùng lại, compute ổn định hơn | Storage và rebuild cost |
| Incremental | Áp phần dữ liệu được chọn vào target đã có | Toàn bộ rebuild không phù hợp workload | Keys, changed scope và recovery phức tạp |
| Ephemeral | Logic được inline vào downstream SQL | Logic trung gian không cần relation riêng | Debug/reuse/query-size tradeoffs |
| Materialized view/custom | Theo target và implementation | Workload cần capabilities cụ thể | Hỗ trợ/refresh semantics theo adapter |

Materialization không tự thay đổi grain hoặc metric definition.
View trên raw mutable không tự là immutable release; table cũng chỉ ổn định tới lần thay đổi tiếp theo.
Nguồn: [Materializations](https://docs.getdbt.com/docs/build/materializations).

### Cùng một SELECT, dữ liệu thay đổi lúc nào?

Giả định source đã có hai eligible orders, net lần lượt 100 và 200; model chỉ tính `SUM(net_sales)`.
09:00 build model, 10:00 raw/current input nhận late refund làm order đầu còn 80; chưa có dbt invocation mới.

| Thời điểm | View trên current input | Table đã build | Incremental table đã build |
| --- | --- | --- | --- |
| 09:00, sau build | 300 | 300 | 300 |
| 10:05, consumer query | 280 theo input visible của statement | Vẫn 300 | Vẫn 300 |
| 11:00, build/apply đúng scope rồi query | 280 | 280 sau rebuild | 280 nếu change được chọn và aggregate đầy đủ |

Đây là timeline lý giải, không phải bảo đảm mọi statement nhìn cùng snapshot trên mọi engine.
View không cần dbt chạy lại để nhìn thay đổi **data** ở upstream hiện tại, nhưng vẫn cần update definition nếu SQL/config đổi.
Nếu view đọc table upstream cũ, output view vẫn cũ theo table đó; view không tự refresh cả graph.
Table trả query nhanh hơn khi tránh lặp compute, đổi lại freshness phụ thuộc build/input; storage và cost cần đo theo workload.

Freshness có ba lớp: nguồn đã load tới đâu, model đã apply input nào, consumer đang đọc release nào.
View mới không tự đã qua quality gate cho raw vừa đổi; table build success cũng chưa tự được publish.
Consumer cần stable release có thể dùng candidate tables hoặc versioned inputs/consistent snapshot phù hợp engine, thay vì gắn chữ candidate cho view trên mutable input.
Nguồn: [Materialization best practices](https://docs.getdbt.com/best-practices/materializations/2-available-materializations).

## 2. Hai quyết định của incremental model

1. Chọn **rows/keys/partitions nào cần tính lại** từ dữ liệu đã có trong target.
2. Chọn **cách apply kết quả** vào relation hiện tại: append/merge/replace theo strategy hỗ trợ.

Incremental model là transform ở đích; source incremental extraction thuộc loader/connector.
Nếu upstream không capture update/delete, dbt không tự đoán ra các thay đổi đó.

| Concept | Điều cần chốt |
| --- | --- |
| Change signal | Timestamp/sequence/changed keys nào đáng tin? |
| Lookback | Phạm vi đọc lại xử lý late arrival; đâu là giới hạn của cửa sổ? |
| Unique key | Key ở output grain, không NULL và không conflict theo business scope |
| Full rebuild | Khi thay logic/history hoặc source correction vượt khả năng incremental |
| Delete policy | Khi record/group biến mất khỏi kết quả, target được xóa/cập nhật thế nào? |

`is_incremental()` chỉ đúng khi model configured incremental, target table đã tồn tại và không full-refresh.
Cả nhánh incremental lẫn full-build phải tạo SQL hợp lệ.
Nguồn: [Incremental models](https://docs.getdbt.com/docs/build/incremental-models).

### Case: lookback theo source changes, không theo order date

Mảnh SQL/Jinja dưới minh họa model `refunds_current_incremental` với `dbt-postgres` và `delete+insert` strategy tương thích.
Input `stg_refunds_current` là **current state đầy đủ tại input cutoff đã chốt**, một row/refund, key và `source_updated_at` không NULL; UTC timestamps đã chuẩn hóa cùng kiểu.
Input chứa cả tombstones qua `is_deleted`; chưa lọc deletes hoặc status trước khi apply current state.
Các amounts đang ở đơn vị/precision của contract; chiến lược được đối chiếu tại [Postgres configurations](https://docs.getdbt.com/reference/resource-configs/postgres-configs).

```sql
{{ config(
    materialized='incremental',
    unique_key='refund_id',
    incremental_strategy='delete+insert'
) }}

SELECT
    refund_id,
    line_id,
    refund_amount,
    refund_status,
    is_deleted,
    source_updated_at
FROM {{ ref('stg_refunds_current') }}
{% if is_incremental() %}
WHERE source_updated_at >= (
    SELECT COALESCE(
        MAX(source_updated_at),
        TIMESTAMP '1900-01-01 00:00:00'
    ) - INTERVAL '3 days'
    FROM {{ this }}
)
{% endif %}
```

`this` resolve chính relation target của model; không phải source table hoặc checkpoint của loader.
Lần đầu target chưa tồn tại hoặc full-refresh: nhánh WHERE không render, đọc toàn fixed input.
Target tồn tại nhưng rỗng: `MAX` là NULL, `COALESCE` đưa về lower bound giả định trước mọi dữ liệu hợp lệ.
Timestamp trước năm 1900 không nằm trong contract của ví dụ; production chọn bound/initial-load policy theo dữ liệu thật.
Nguồn: [this](https://docs.getdbt.com/reference/dbt-jinja-functions/this), [Incremental configuration](https://docs.getdbt.com/docs/build/incremental-models).

| Source change nhận được | Kết quả với target MAX = ngày 25, lower bound = ngày 22 |
| --- | --- |
| Refund sửa ngày 26 cho order ngày 01 | Được chọn vì `source_updated_at` ngày 26 |
| Refund đã cập nhật ngày 23 nhưng tới trễ | Được đọc lại trong lookback; key match thay state, không append thêm bản sao |
| Record tới hôm nay nhưng `source_updated_at` ngày 15 | Bị bỏ sót bởi cửa sổ này; cần wider replay/change ledger hoặc arrival signal phù hợp |
| Source record bị xóa hẳn, không còn tombstone | Không có row để chọn; strategy này không tự phát hiện delete |

Ba ngày là **SQL lookback giả định**, không phải giá trị mặc định hay config `lookback` của microbatch.
Lookback giảm miss trong cửa sổ cam kết; không chứng minh capture mọi late arrival.
MAX trên target cũng không tự là durable ingestion cursor: timestamp tương lai sai có thể kéo cửa sổ quá xa, empty runs không thể hiện completeness và model code mới có thể cần rebuild ngoài cửa sổ.
Nguồn: [Incremental strategy](https://docs.getdbt.com/docs/build/incremental-strategy), [Microbatch lookback](https://docs.getdbt.com/reference/resource-configs/lookback).

Đọc lại cùng fixed input vào cùng keys phải tạo cùng business state theo apply protocol.
`unique_key` chỉ cấu hình matching; source duplicate keys, NULL keys, unstable amounts hoặc concurrent writers vẫn có thể phá điều kiện đó.
`delete+insert` có transaction/recovery semantics theo adapter/target; task timeout sau commit cần reconcile target/batch trước khi retry.
Replay input cũ vào shared target đã nhận versions mới hơn có thể ghi lùi state; cần isolated candidate hoặc version/concurrency guard, không mặc định mọi replay đều idempotent.

## 3. Strategies theo adapter/engine

| Strategy | Ý tưởng | Rủi ro cần hiểu |
| --- | --- | --- |
| Append | Ghi thêm kết quả mới | Retry/update dễ tạo duplicate nếu identity/scope không phù hợp |
| Merge | Match key để update/insert theo implementation | Nhiều source rows cùng key, NULL key hoặc match predicate sai |
| Delete+insert | Thay các keys được xử lý theo semantics của adapter | Không mặc định xóa keys không còn xuất hiện trong source slice |
| Insert overwrite | Thay partitions/scope được hỗ trợ | Phải biết đầy đủ phạm vi bị thay thế |
| Microbatch | Xử lý time-series scope thành nhiều batches theo cấu hình | Event-time/window/dependencies và platform support |

Không strategy nào mặc định có ở mọi adapter/version.
`unique_key` là cấu hình matching, không tự kiểm tra uniqueness; cần assertions riêng.
Nguồn: [Incremental strategies](https://docs.getdbt.com/docs/build/incremental-strategy), [unique_key](https://docs.getdbt.com/reference/resource-configs/unique_key).

### Khi columns của incremental model thay đổi

`on_schema_change` điều khiển phản ứng khi schema của model output và target hiện tại khác nhau:

| Lựa chọn | Ý nghĩa cần hiểu |
| --- | --- |
| `ignore` | Không thêm cột mới vào target; bỏ cột đang có khỏi query vẫn có thể làm run fail |
| `fail` | Dừng khi phát hiện schema khác nhau để review migration |
| `append_new_columns` | Thêm cột mới, giữ cột cũ không còn trong output |
| `sync_all_columns` | Đồng bộ thêm/bỏ cột và type changes theo khả năng adapter/engine |

DDL support/cost khác nhau giữa targets; nested-field evolution không mặc định được phát hiện như top-level columns.
Các lựa chọn trên không tự backfill giá trị cột mới cho mọi historical row; rows được recompute khác rows nằm ngoài incremental scope.
Đổi amount từ VND sang nghìn VND nhưng vẫn giữ kiểu số cũng không được phát hiện như schema/type change.
Đây không phải data parser hoặc semantic-change detector. Đổi logic, grain hay `unique_key` có thể cần controlled rebuild/migration, kiểm downstream scope và reconcile trước publish.
Nguồn: [Incremental schema changes](https://docs.getdbt.com/docs/build/incremental-models#what-if-the-columns-of-my-incremental-model-change).

## 4. Late updates và aggregate completeness

Refund mới cho order cũ có thể làm đổi line, order và mart ngày đơn gốc.
Chỉ lọc order_date gần hiện tại có thể bỏ sót change này.
Chỉ tính aggregate từ những dòng vừa thay đổi cũng sai nếu target cần tổng đầy đủ của group.

```mermaid
---
config:
  look: classic
---
flowchart LR
    C["Changed refund/order/item keys"] --> K["Affected lines + orders"]
    K --> D["Affected business dates/groups"]
    D --> F["Đọc đầy đủ inputs của scope đó"]
    F --> R["Recompute aggregates"]
    R --> A["Apply strategy + delete/replace policy"]
    A --> Q["Reconcile candidate"]
```

Nếu channel đổi, cả old group và new group có thể cần cập nhật.
Nếu group cũ không còn record nào, merge insert/update kết quả mới có thể để group cũ sót lại.
Kiến trúc cần source history/affected-scope context và explicit delete/replace policy phù hợp.
Lookback chỉ giảm rủi ro trong cửa sổ giả định, không chứng minh mọi late correction sẽ được bắt.

### Recompute đầy đủ group từ changed keys

Ví dụ SQL độc lập này dùng integer money để nhìn rõ phạm vi tính lại.
Refund của O1 vừa đổi, nhưng daily total ngày 20 còn chứa O2 không thay đổi.

```sql
WITH current_orders(order_id, order_date, channel, currency, net_sales) AS (
    VALUES
        ('O1', '2026-10-20', 'web', 'VND', 80),
        ('O2', '2026-10-20', 'web', 'VND', 200),
        ('O3', '2026-10-26', 'shop', 'VND', 300)
), changed_orders(order_id) AS (
    VALUES ('O1')
), affected_groups AS (
    SELECT DISTINCT o.order_date, o.channel, o.currency
    FROM current_orders AS o
    JOIN changed_orders AS c ON o.order_id = c.order_id
)
SELECT
    o.order_date,
    o.channel,
    o.currency,
    COUNT(*) AS order_count,
    SUM(o.net_sales) AS net_sales
FROM current_orders AS o
WHERE EXISTS (
    SELECT 1
    FROM affected_groups AS g
    WHERE g.order_date = o.order_date
        AND g.channel = o.channel
        AND g.currency = o.currency
)
GROUP BY o.order_date, o.channel, o.currency
```

Expected output: `2026-10-20 | web | VND | 2 | 280`.
Chỉ aggregate `changed_orders` sẽ cho 80 và order count 1, không phải full replacement cho daily group.
`DISTINCT` ở đây lấy **tập group keys bị ảnh hưởng**, không dùng để che duplicate order facts.

Ví dụ này giả định order còn tồn tại, date/channel không đổi.
Nếu O1 chuyển từ `web` sang `app`, affected groups phải là hợp **old group từ previous state** và **new group từ current state**.
Nếu O1 bị deleted và là order cuối của group cũ, recompute SELECT có thể không trả group đó; merge insert/update sẽ để aggregate cũ sót lại nếu thiếu delete/replace policy.
Giữ changed-key ledger với old/new context hoặc lấy previous target snapshot trước apply, rồi replace/delete đúng affected scope bằng transaction/versioned release protocol của engine.
Nguyên lý xuyên công cụ ở [Incremental state và late data](../../00_ELT_Flow/manual/09_incremental_state_and_late_data.md).

## 5. Tests theo nghĩa dữ liệu

| Nhóm | Ví dụ assertion | Giới hạn |
| --- | --- | --- |
| Key/domain | Unique, not-null, accepted values | Key pass chưa chứng minh sums đúng |
| Relationship | Child references parent theo scope | NULL policy và composite keys cần xác định |
| Grain/JOIN | Một row đúng grain; cardinality/coverage | DISTINCT có thể che mất lỗi |
| Business | Sales − successful refunds = net, cùng scope/as-of | Không dùng một total thay mọi coverage checks |
| Freshness/completeness | Sources đủ và mới theo contract | MAX timestamp mới chưa bảo đảm đủ population |

Data tests thường tìm records vi phạm assertion; severity/threshold quyết định blocker hay warning.
Không mặc định test failure tự rollback toàn bộ models đã build.
Data tests gồm generic assertions dùng lại và singular query cho rule cụ thể.
Unit tests đối chiếu SQL model logic trên fixtures; model contracts kiểm schema, không thay tests về business population/grain.
Xem YAML/SQL minh họa và cách đặt các cơ chế cạnh nhau tại [04 · Snapshots và testing system](04_snapshots_and_testing_system.md).
Nguồn: [Data tests](https://docs.getdbt.com/docs/build/data-tests).

## 6. Snapshots/history khác incremental models

Snapshots giữ các trạng thái quan sát của mutable relation theo kiểu lịch sử SCD2.
Timestamp strategy dựa vào updated_at đáng tin; check strategy dựa vào thay đổi các cột được chọn.
Unique key và hard-delete policy phải được cấu hình theo support/version.

| Cơ chế | Mục tiêu | Không tự cung cấp |
| --- | --- | --- |
| Incremental model | Cập nhật target transform theo changed scope | Toàn bộ lịch sử source transitions |
| Snapshot | Giữ states quan sát để tra cứu history | Mọi thay đổi xảy ra giữa hai lần quan sát |
| Source CDC/changelog | Capture source changes theo cơ chế nguồn | Fact/mart metric đúng sẵn |

Không thể dùng snapshot để khôi phục chính xác history trước lúc đã bắt đầu quan sát nếu nguồn không giữ nó.
History phục vụ as-of JOIN cần validity intervals và overlap policy rõ.
Ví dụ snapshot config, boundary `[valid_from, valid_to)`, hard deletes và history assertions ở [chương 04](04_snapshots_and_testing_system.md).
Nguồn: [Snapshots](https://docs.getdbt.com/docs/build/snapshots).

## 7. Selection và command outcomes

| Ví dụ minh họa | Ý nghĩa |
| --- | --- |
| `dbt compile` | Render/compile resources theo context, chưa build relations hoặc chạy tests đầy đủ |
| `dbt run --select +mart_daily_sales` | Chạy selected models gồm ancestors của mart; không thay `dbt test` |
| `dbt test --select fct_order_items` | Kiểm tra existing relation theo selected tests; không tự rebuild model |
| `dbt build --select +mart_daily_sales` | Build/test selected resources theo graph và command/version semantics |

Dấu `+` phía trước node chọn ancestors; phía sau chọn descendants.
Tests có indirect selection; multi-parent tests, severity và config/version ảnh hưởng phần thực thi/skip.
Resource map, seed, unit tests trong invocation, state/defer và artifacts được giải thích tại [05 · Execution và selection](05_execution_selection_and_artifacts.md).
Nguồn: [Graph operators](https://docs.getdbt.com/reference/node-selection/graph-operators), [build](https://docs.getdbt.com/reference/commands/build).

## 8. Build/test không đồng nghĩa atomic publish

Một invocation có thể đã thay một số relations trước khi model/test phía sau fail.
Downstream được skip không xóa những writes đã hoàn tất.
Serving phải có candidate/release policy hoặc consistency boundary phù hợp engine.
Nếu candidate views đọc upstream mutable, cần source snapshot/as-of hoặc materialization để release có ý nghĩa ổn định.
Consumer biết metric version, input as-of và freshness thay vì chỉ biết command exit code.

## Ranh giới hiểu đúng

Incremental đúng phải giữ cùng kết quả business như một rebuild đúng trên cùng input/logic.
State/lookback/delete semantics quan trọng hơn việc chỉ đặt `materialized='incremental'`.
Tiếp: [03 · Jinja, macros và packages](03_jinja_macros_and_packages.md).
Đối chiếu nguồn chính thức **27/10/2026**; SQL/Jinja minh họa có assumptions riêng, chưa có dbt target được triển khai trong repo.
