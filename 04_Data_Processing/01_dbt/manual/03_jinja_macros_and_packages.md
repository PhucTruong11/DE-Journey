# 03 · Jinja, macros và packages trong hệ thống dbt

Đầu vào: SQL expressions hoặc config có logic cần dùng lại, cùng context của project/target.
Đầu ra: SQL/config đã render; target engine thực thi phép tính trên dữ liệu.

## 1. Macro chạy ở đâu?

Một macro là logic được dbt gọi trong Jinja context. Macro sinh SQL expression không phải database UDF được gọi cho từng row.
Sau render, engine chỉ thấy SQL cuối cùng; planner tối ưu SQL đó theo capabilities của engine.
Macro cũng có thể dùng API context để introspect/query target, nên cần đọc phần thân thay vì giả định mọi macro chỉ nối chuỗi.
Nguồn: [Jinja và macros](https://docs.getdbt.com/docs/build/jinja-macros).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    M["Model SQL/Jinja"] --> J["dbt render context"]
    C["Macro definitions + config + target"] --> J
    J --> S["Compiled SQL"] --> E["Target engine: plan + execute"]
    J -. "introspection nếu macro cần" .-> E
    E --> R["Model relation / query result"]
```

## 2. Ba loại cú pháp cần phân biệt

| Cú pháp | Khi dùng | Ví dụ ý nghĩa |
| --- | --- | --- |
| `{{ expression }}` | Đưa kết quả render vào SQL | `ref()`, `source()`, gọi macro |
| `{% statement %}` | Điều khiển template | `if`, `for`, `set`, định nghĩa macro |
| `{# comment #}` | Ghi chú ở template | Không xuất hiện trong SQL sau render |

SQL comment không thay Jinja comment: template bên trong SQL comment vẫn có thể được dbt xử lý.
Tên cột truyền vào macro thường là một chuỗi chứa **SQL expression**, không phải giá trị của cột tại từng row.

## 3. Case: dùng lại biểu thức net sales

Các mảnh dưới minh họa nội dung ở ba vị trí trong một dbt project, không tạo project mới trong repo.
Giả định amount là số nguyên VND đã được validate; refund vắng mặt được coi là 0 chỉ khi nguồn refund đã complete.

Định nghĩa macro:

```jinja
{% macro net_sales(sales_expression, refund_expression) -%}
    ({{ sales_expression }} - COALESCE({{ refund_expression }}, 0))
{%- endmacro %}
```

Model gọi macro sau khi refunds đã aggregate về một row/line:

```sql
SELECT
    i.line_id,
    {{ net_sales('i.line_amount', 'r.refund_amount') }} AS net_sales
FROM {{ ref('int_eligible_order_items') }} AS i
LEFT JOIN {{ ref('int_refunds_by_line') }} AS r
    ON i.line_id = r.line_id
```

SQL render có dạng sau; relation names phụ thuộc target:

```sql
SELECT
    i.line_id,
    (i.line_amount - COALESCE(r.refund_amount, 0)) AS net_sales
FROM analytics.int_eligible_order_items AS i
LEFT JOIN analytics.int_refunds_by_line AS r
    ON i.line_id = r.line_id
```

Macro chỉ tái sử dụng expression. Nó không sửa JOIN fanout, xác định population hoặc chứng minh refund source đã đủ.
Nếu business rule đổi, review mọi model dùng macro và phạm vi dữ liệu phải rebuild.

## 4. Parse, execute và introspection

Trong parse phase, dbt thu resources/dependencies; `execute` là false và chưa có kết quả SQL query để đọc.
Code truy cập kết quả `run_query()` cần xử lý phase này, kể cả trường hợp kết quả không có table.
Ở node compilation/execution context, `execute` có thể true cả trong `dbt compile`.
Vì vậy guard `{% if execute %}` không có nghĩa “chỉ chạy khi build production”.

Introspection hữu ích khi cần đọc danh sách columns hoặc metadata của relation.
Nếu sinh danh sách output columns từ dữ liệu đang có, cùng code có thể tạo schema khác ở hai thời điểm.
Consumer contract cần ổn định; không để payment methods mới tự biến thành cột BI mà chưa có policy.
Nguồn: [execute](https://docs.getdbt.com/reference/dbt-jinja-functions/execute), [run_query](https://docs.getdbt.com/reference/dbt-jinja-functions/run_query).

## 5. Adapter và dispatch

`adapter` cung cấp context/capabilities làm việc với target; `dispatch` chọn macro implementation phù hợp adapter và namespace.
Một ý tưởng như date difference hoặc hashing có thể cần SQL khác nhau giữa Postgres và Spark SQL.
Dispatch tách public macro interface khỏi các implementations theo target; không tự làm mọi kiểu dữ liệu hoặc semantics tương đương.
Học cách đọc public call → selected implementation → compiled SQL trước khi tự viết custom dispatch.
Nguồn: [dispatch](https://docs.getdbt.com/reference/dbt-jinja-functions/dispatch), [cross-database macros](https://docs.getdbt.com/reference/dbt-jinja-functions/cross-database-macros).

## 6. Packages đưa gì vào project?

Package có thể cung cấp macros, generic tests và cả models/resources khác, tùy package.
Ví dụ `dbt_utils` hữu ích cho một số patterns dùng lại; gọi qua namespace giúp thấy nguồn implementation.
`dbt deps` resolve/install dependencies của project theo khai báo; nó không chạy transformations hoặc cập nhật dữ liệu nguồn.

| Quyết định | Lý do kiến trúc |
| --- | --- |
| Chốt version/revision và giữ lockfile theo workflow hỗ trợ | Cùng code review cần resolve cùng dependency set |
| Kiểm tra dbt/adapter compatibility | Macro/package có thể dựa vào capability không có ở target |
| Đọc compiled SQL khi thêm package | SQL được sinh ra vẫn quyết định scan/JOIN/cast và output |
| Kiểm tra resources/package defaults | Dependency có thể thêm graph/config, không chỉ thêm “hàm tiện ích” |

Nguồn: [Packages](https://docs.getdbt.com/docs/build/packages), [deps command](https://docs.getdbt.com/reference/commands/deps).

## 7. Variables, hooks và operations

`var()` nhận cấu hình project/invocation; `env_var()` đọc environment theo context hỗ trợ.
Cutoff truyền bằng variable cần kiểu, timezone và validation rõ; không ghép input tùy ý thành SQL.
Không ghi secrets vào YAML được commit hoặc compiled artifacts/logs.

Hooks gắn statements vào lifecycle; operations là macro được gọi chủ động bằng `dbt run-operation`.
Chúng hữu ích cho administrative SQL có kiểm soát, nhưng side effects/retry/transaction semantics phụ thuộc implementation và adapter.
Giữ logic tạo facts/marts trong model graph để dependency và kết quả dễ quan sát.
Nguồn: [Project variables](https://docs.getdbt.com/docs/build/project-variables), [Hooks và operations](https://docs.getdbt.com/docs/build/hooks-operations).

## Ranh giới hiểu đúng

Ưu tiên macro khi cùng một logic ổn định thực sự được dùng lại; biểu thức đơn giản có thể rõ hơn nếu giữ trực tiếp trong SQL.
Để review macro, cần thấy inputs, SQL được render, tác động tới grain/schema và phần target interaction.
Tiếp: [04 · Snapshots và testing system](04_snapshots_and_testing_system.md).
Đối chiếu nguồn chính thức **27/10/2026**; package, dbt runtime và adapter phải tương thích.
