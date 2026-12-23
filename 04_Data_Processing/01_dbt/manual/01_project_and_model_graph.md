# 01 · dbt project, source/ref và model graph

Đầu vào: source relations đã load, metric/grain contract, SQL models và target configuration.
Đầu ra: transformation graph, compiled statements, target relations và metadata tương ứng.

## 1. Một SQL model là gì?

SQL model thường mô tả một phép biến đổi bằng SELECT.
Materialization quyết định dbt dùng SELECT đó để tạo view, table hoặc áp thay đổi vào target thế nào.
Tên model, grain nghiệp vụ và target relation là ba thông tin cần phân biệt.

| Thành phần | Mô tả trách nhiệm |
| --- | --- |
| Source definition | Tên logic, mapping tới relation nguồn và các properties |
| SQL model | Types/rules/JOIN/aggregate phục vụ một trách nhiệm rõ |
| Seed / snapshot | Reference mapping được version cùng code / history được duy trì qua nhiều runs |
| Model properties | Mô tả, columns, tests, ownership/meta theo conventions |
| Project configuration | Paths, naming và cấu hình dùng chung cho resources |
| Adapter/target | Dialect/capabilities, location, credentials và execution environment |
| Macros/Jinja | Logic render SQL/config tái sử dụng; không thay engine xử lý rows |

Đây là cấu trúc trách nhiệm; không yêu cầu mọi model hoặc macro phải có mức abstraction phức tạp.
File SQL model và properties YAML có vai trò khác nhau: SELECT mô tả transformation; YAML mô tả/configure resource và assertions.
Tên file model thường xác định tên resource; alias/schema/database config có thể đổi physical relation name.
Tên thư mục `staging`, `core`, `marts` là convention tổ chức, không tự đặt grain hoặc chạy quality gate.

## 2. source(): tên logic trỏ tới relation do ingestion tạo

Case nhỏ: loader đã commit bảng `learning.raw.order_items_api`; source definition đặt tên logic cho bảng này.
Ví dụ dùng PostgreSQL cùng database `learning`, raw schema cố định; các mảnh minh họa ở một dbt project, không tạo project trong repo.
Cú pháp source `config` bên dưới phù hợp dbt v1.10+; adapter/runtime cần hỗ trợ tương ứng.

```yaml
sources:
  - name: commerce_raw
    database: learning
    schema: raw
    tables:
      - name: order_items
        identifier: order_items_api
        config:
          loaded_at_field: _loaded_at
          freshness:
            warn_after: {count: 2, period: hour}
            error_after: {count: 4, period: hour}
```

| Tên/config | Ý nghĩa |
| --- | --- |
| `commerce_raw` | Tên source trong graph, không cần là schema vật lý |
| `order_items` | Tên table logic dùng trong `source()` |
| `identifier: order_items_api` | Tên object thực ở storage/engine |
| `database` / `schema` | Nơi object nguồn tồn tại; không tự đổi theo model output target |
| `_loaded_at` / freshness | Time signal và ngưỡng cho **lệnh kiểm freshness**, không tự chứng minh complete |

Trong model `stg_order_items`, dùng reference logic:

```sql
SELECT line_id, order_id, line_amount, _loaded_at
FROM {{ source('commerce_raw', 'order_items') }}
```

Nếu relation resolve như cấu hình trên, phần SQL đọc nguồn sau compile có dạng:

```sql
SELECT line_id, order_id, line_amount, _loaded_at
FROM "learning"."raw"."order_items_api"
```

Quote/qualification phụ thuộc adapter. Ví dụ SELECT này giả định nguồn đã một row/line tại cutoff; raw append-only nhiều versions vẫn cần resolve versions trước.
`source()` tạo dependency và tên relation; nó không tạo bảng nguồn, gọi API, advance cursor hoặc chạy freshness command.
Đổi `identifier` giữ được tên logic nhưng thay object đọc thật, nên phải review data contract và quyền như một thay đổi input.
Nguồn: [source function](https://docs.getdbt.com/reference/dbt-jinja-functions/source), [Sources](https://docs.getdbt.com/docs/build/sources), [Freshness config](https://docs.getdbt.com/reference/resource-configs/freshness).

## 3. ref(): dependency khác với selection và freshness

Model `fct_orders` có thể gọi model staging thay vì hardcode schema của người phát triển:

```sql
SELECT order_id, SUM(line_amount) AS sales_before_refund
FROM {{ ref('stg_order_items') }}
GROUP BY order_id
```

Giả định target/output naming resolve staging thành `learning.dev_truon.stg_order_items`, SQL đọc nó sẽ là:

```sql
SELECT order_id, SUM(line_amount) AS sales_before_refund
FROM "learning"."dev_truon"."stg_order_items"
GROUP BY order_id
```

Graph có đường đi `source commerce_raw.order_items → stg_order_items → fct_orders`.
`ref()` cho biết phụ thuộc resource nào và resolve relation; **không mặc định chọn/build lại ancestors** khi chỉ chạy `dbt run --select fct_orders`.
Nếu upstream là table/view đã tồn tại nhưng cũ, child có thể đọc nó; nếu chưa tồn tại, query có thể fail.
Chọn `+fct_orders` để mở rộng ancestors theo command semantics, rồi kiểm resource types, tests và raw readiness thực sự được chạy.
Nguồn: [ref function](https://docs.getdbt.com/reference/dbt-jinja-functions/ref), [Graph selectors](https://docs.getdbt.com/reference/node-selection/graph-operators).

| Resource được ref | Child thực sự đọc gì? | Cần hiểu thêm |
| --- | --- | --- |
| View model | View relation trên target | Query-time upstream state, không tự là frozen data |
| Table/incremental model | Kết quả đang lưu ở relation | Lần build/apply gần nhất và scope đã xử lý |
| Ephemeral model | SQL upstream được inline vào child | Không có standalone relation để refresh riêng |
| Seed/snapshot | Reference table hoặc history relation | Seed load/snapshot execution có được chọn không? |

Đổi target/schema có thể đổi physical model names; source config cố định không tự chuyển từ production raw sang development raw.
`--defer` có thể đổi cách resolve unselected upstream theo saved state; xem [execution/selection](05_execution_selection_and_artifacts.md).
`ref()` không chứng minh foreign-key relationship, uniqueness, freshness hoặc input-as-of đồng nhất.
Ephemeral là ngoại lệ quan trọng của câu “ref luôn trỏ một bảng đã build”: SQL của nó được compile vào downstream theo materialization.

## 4. Parse → compile → execute

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    P["SQL/Jinja + source/properties/config"] --> G["Parse resources + dependencies"]
    G --> C["Resolve source/ref + render SQL"]
    A["Adapter + target context"] --> C
    C --> E["Materialization statements trên target engine"]
    E --> R["Target relations + execution outcomes"]
    G --> MD["Graph/docs artifacts"]
    R --> MD
```

Compile biểu diễn model thành SQL phù hợp context, không đồng nghĩa model đã được materialize hoặc tests đã chạy.
Template/macros có thể cần connection/introspection tùy cách viết; không giả định compile luôn chỉ xử lý text offline.
Execution gửi statements tới engine. Query plan, numeric types, transactions và storage do engine/adapter semantics quyết định.

## 5. Jinja cần hiểu trước

| Biểu thức | Vai trò |
| --- | --- |
| `{{ source(...) }}` | Resolve source relation và dependency |
| `{{ ref(...) }}` | Resolve model/resource relation và dependency |
| `{{ config(...) }}` | Cấu hình materialization hoặc properties hỗ trợ |
| `{% if ... %}` | Render nhánh SQL theo điều kiện, ví dụ incremental mode |
| Macro | Hàm render logic SQL/config dùng lại |

Jinja chạy ở giai đoạn render/context của dbt; SQL cuối cùng mới được target engine thực thi.
Macro che logic quan trọng có thể làm khó đọc grain và dependencies; reusable không đồng nghĩa phải viết macro cho mọi SELECT.
Đọc [03 · Jinja, macros và packages](03_jinja_macros_and_packages.md) để xem macro definition → call → compiled SQL và phân biệt macro với row UDF.

## 6. Staging → core → marts

| Layer | Input | Output/grain | Quy tắc tổ chức |
| --- | --- | --- | --- |
| Staging | Source relations | Typed source-shaped records/current state | Rename/cast/enums/source identity; ít business joins |
| Intermediate/core | Staging + business rules | Facts/dimensions hoặc relations trung gian | JOIN/aggregate có grain rõ; logic dùng lại |
| Marts | Core + consumer contract | Grain phục vụ query/metrics | Definitions, time basis và measures cần dùng |

Một model có một trách nhiệm dễ diễn đạt; không có nghĩa mỗi CTE phải trở thành một model.
View/table/incremental là cách hiện thực layer, không thay cho layer responsibilities.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    RO["source: orders"] --> SO["stg_orders"]
    RI["source: items"] --> SI["stg_order_items"]
    RR["source: refunds"] --> SR["stg_refunds"]
    SO --> F["fct_order_items"]
    SI --> F
    SR --> F
    F --> O["fct_orders"] --> M["mart_daily_sales"]
```

## 7. Target và environment

Cùng graph có thể build vào schema/database/catalog khác theo target configuration.
Development output phải tách quyền/naming với consumer production theo deployment design.
Adapter hỗ trợ dialect, connection và materializations; không mặc định mọi engine có cùng capabilities.
Airflow Connection ID và dbt target credentials không tự đồng bộ nếu integration chưa thiết kế.

## 8. Docs, graph và run evidence

| Artifact/context | Ý nghĩa | Giới hạn |
| --- | --- | --- |
| Model/source descriptions | Business meaning, grain, columns và owner | Có mô tả chưa chứng minh source đủ |
| Manifest | Resource definitions và dependency metadata theo schema/version | Không tự là record-level lineage của mọi run |
| Run results | Outcomes/timing của resources thực thi theo invocation | Không tự ghi consumer đang đọc release nào |
| Input/release registry | Raw versions/as-of và serving release | Cần nối thêm theo architecture |

Artifacts phụ thuộc command/version; không giả định mọi lệnh tạo mọi file.
Nguồn: [dbt artifacts](https://docs.getdbt.com/reference/artifacts/dbt-artifacts).

## Ranh giới hiểu đúng

Model graph cho biết dependency giữa transformation resources; Airflow DAG phối hợp jobs và hệ thống bên ngoài.
`source/ref` tạo references và graph, không thay uniqueness/reference/business tests.
Compile, execute, test và publish là bốn kết quả khác nhau cần quan sát.
Tiếp: [02 · Materialization, quality và history](02_materialization_quality_and_history.md).
Đối chiếu nguồn chính thức **27/10/2026**; source/object naming và compiled SQL cần kiểm theo adapter/target thực tế.
