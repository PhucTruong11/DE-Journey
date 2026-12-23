# 04 · Snapshots, data tests, unit tests và contracts

Đầu vào: mutable source/current state, yêu cầu history, model logic và quality contract.
Đầu ra: lịch sử quan sát được, assertions có ý nghĩa và evidence để chấp nhận hoặc chặn candidate.

## 1. Snapshot là resource giữ state qua nhiều lần chạy

Model thường xây relation để phục vụ phép biến đổi; snapshot duy trì các versions quan sát được của một entity.
Ví dụ customer đổi segment từ `standard` sang `vip`: giữ hai versions để gắn sales với segment phù hợp thời điểm.
Snapshot là SCD2 history có state; không coi nó như table thông thường có thể drop/rebuild từ current source.

Mảnh YAML cho snapshot mới, dùng cú pháp dbt v1.9+ và adapter có hỗ trợ tương ứng:

```yaml
snapshots:
  - name: customer_history
    relation: source('commerce_raw', 'customers_current')
    config:
      schema: snapshots
      unique_key: customer_id
      strategy: timestamp
      updated_at: updated_at
      hard_deletes: invalidate
```

Source phải có một current row cho mỗi `customer_id`, key không NULL và timestamp đáng tin.
`relation` chỉ source đã khai báo, không thực hiện ingestion.
Nguồn: [Snapshot configurations](https://docs.getdbt.com/reference/snapshot-configs), [Snapshots](https://docs.getdbt.com/docs/build/snapshots).

## 2. Change detection và validity intervals

| Cơ chế | So sánh gì? | Điểm phải kiểm soát |
| --- | --- | --- |
| Timestamp strategy | `updated_at` để phát hiện version mới | Timestamp phải tiến khi tracked state đổi |
| Check strategy | Các `check_cols` được chọn | Cột không theo dõi đổi sẽ không tạo version |
| `dbt_valid_from` / `dbt_valid_to` | Khoảng hiệu lực version theo snapshot semantics | Đây không tự là hai trục business-time và known-at |
| `dbt_scd_id` | Identity nội bộ của một version | Không thay business key để JOIN facts |

Mặc định version hiện tại có `dbt_valid_to` NULL; sentinel date chỉ dùng nếu config và queries thống nhất.
Không dùng `BETWEEN` hai đầu inclusive cho các intervals liền nhau.
Nguồn: [strategy](https://docs.getdbt.com/reference/resource-configs/strategy), [dbt_valid_to_current](https://docs.getdbt.com/reference/resource-configs/dbt_valid_to_current).

Timestamp strategy dùng source `updated_at` cho các validity timestamps thông thường; check strategy mặc định dùng thời điểm snapshot quan sát thay đổi, trừ khi cấu hình `updated_at` phù hợp. Vì vậy cùng một thay đổi được nhận muộn có thể có mốc history khác nhau giữa hai strategies. Hard deletes có timestamp rules riêng. Đọc [Snapshots, mục Strategy and meta-field timestamps](https://docs.getdbt.com/docs/build/snapshots) trước khi coi validity là business effective time.

Ví dụ trạng thái **giả định observed/source timestamp phù hợp với business-time cần phân tích**:

| Customer | Segment | valid_from | valid_to |
| --- | --- | --- | --- |
| C1 | standard | 01/10 00:00 | 10/10 00:00 |
| C1 | vip | 10/10 00:00 | NULL |

Mảnh SQL model gắn order vào version lịch sử:

```sql
SELECT
    o.order_id,
    o.ordered_at,
    h.segment
FROM {{ ref('fct_orders') }} AS o
LEFT JOIN {{ ref('customer_history') }} AS h
    ON o.customer_id = h.customer_id
    AND o.ordered_at >= h.dbt_valid_from
    AND (
        o.ordered_at < h.dbt_valid_to
        OR h.dbt_valid_to IS NULL
    )
```

Order đúng 10/10 00:00 nhận `vip`, không nhận cả hai versions.
Overlapping intervals vẫn làm fanout; order trước lần quan sát đầu tiên có thể không match.
Nếu business effective time và thời điểm hệ thống biết thay đổi khác nhau, cần giữ thêm hai trục thời gian thay vì gán nghĩa đó cho snapshot mặc định.

## 3. Deletes, cadence và mất history

| `hard_deletes` | Hành vi với key không còn trong snapshot input |
| --- | --- |
| `ignore` | Không xử lý việc biến mất |
| `invalidate` | Đóng current version |
| `new_record` | Giữ trạng thái delete bằng record/metadata theo support |

Không snapshot một input chỉ có delta rồi coi missing keys là hard deletes: input phải đủ current population theo contract.
Đổi policy của snapshot đã chạy cần migration dữ liệu/schema phù hợp, không chỉ đổi YAML.
Nguồn: [hard_deletes](https://docs.getdbt.com/reference/resource-configs/hard-deletes).

Nếu một customer đổi A → B → C giữa hai lần snapshot, input current chỉ còn C thì B không thể tự khôi phục.
`--full-refresh` không reset/recreate snapshot history như incremental model; làm mất bảng history vẫn có thể làm mất các versions nguồn không giữ nữa.
Lịch snapshot cần nối với load completion; chạy thường hơn source load không tạo thêm kiến thức về changes chưa nhận được.
Nguồn: [Incremental hay snapshot](https://docs.getdbt.com/best-practices/how-we-handle-cdc/2-choosing-incremental-or-snapshots), [Snapshots](https://docs.getdbt.com/docs/build/snapshots).

## 4. Data tests kiểm dữ liệu đã có

Generic test là assertion dùng lại, nhận model/column/arguments.
Singular test là SELECT cho một assertion cụ thể; theo quy ước thông thường query trả records vi phạm, zero violations thì pass.
Các option như severity/threshold/fail calculation có thể đổi cách quyết định outcome.

Mảnh properties YAML; cú pháp `arguments` bên dưới dùng dbt v1.10.5+:

```yaml
models:
  - name: fct_order_items
    columns:
      - name: line_id
        data_tests:
          - not_null
          - unique
      - name: order_id
        data_tests:
          - not_null
          - relationships:
              arguments:
                to: ref('stg_orders')
                field: order_id
```

`relationships` kiểm non-NULL references theo implementation; thêm `not_null` nếu NULL là vi phạm.
Parent key vẫn cần unique riêng để tránh JOIN nhân rows.
Nguồn: [Data tests](https://docs.getdbt.com/docs/build/data-tests), [Generic test properties](https://docs.getdbt.com/reference/resource-properties/data-tests).

Ví dụ singular test trả rows khi equation sai hoặc các measures còn NULL:

```sql
SELECT line_id, sales_before_refund, refund_amount, net_sales
FROM {{ ref('fct_order_items') }}
WHERE sales_before_refund IS NULL
    OR refund_amount IS NULL
    OR net_sales IS NULL
    OR net_sales <> sales_before_refund - refund_amount
```

Equation pass vẫn chưa chứng minh đúng eligible population hoặc không mất order.
Các assertions cho snapshot cần thêm: một current version/key, unique key+valid_from và intervals không overlap.
Không test business key unique trên **toàn** snapshot vì nhiều versions/key là hành vi mong muốn.

## 5. Unit tests kiểm logic trên fixtures

Unit test đưa inputs nhỏ có chủ đích vào SQL model rồi đối chiếu expected output, giúp review edge cases trước materialize dataset đầy đủ.
Nó khác data test ở câu hỏi: logic xử lý tình huống cụ thể đúng chưa, thay vì production relation hiện có vi phạm gì.
SQL model/adapter/feature support có giới hạn; không suy từ unit test sang hiệu năng hoặc completeness dữ liệu thật.
Nguồn: [Unit tests](https://docs.getdbt.com/docs/build/unit-tests).

Mảnh YAML minh họa test cho **một model riêng `int_net_line`** có đúng hai inputs và chỉ SELECT `line_id`, `net_sales` bằng cùng LEFT JOIN/expression ở chương macro:

```yaml
unit_tests:
  - name: net_line_keeps_line_without_refund
    model: int_net_line
    given:
      - input: ref('int_eligible_order_items')
        rows:
          - {line_id: L1, line_amount: 100000}
          - {line_id: L2, line_amount: 80000}
      - input: ref('int_refunds_by_line')
        rows:
          - {line_id: L1, refund_amount: 20000}
    expect:
      rows:
        - {line_id: L1, net_sales: 80000}
        - {line_id: L2, net_sales: 80000}
```

Fixtures gồm mọi `ref/source` trực tiếp của model; model JOIN dùng aliases rõ.
Với incremental logic cần kiểm cả nhánh full/incremental theo unit-test overrides phù hợp, rồi kiểm cách strategy apply vào target ở mức integration riêng.

## 6. Contract, constraint và freshness khác tests thế nào?

| Cơ chế | Câu hỏi kiểm | Ví dụ |
| --- | --- | --- |
| Model contract | Schema output có đúng columns/types đã khai báo? | `net_sales` không bất ngờ chuyển sang text |
| Constraint | Engine có enforce rule khi ghi theo support? | NOT NULL, hoặc key constraint tùy engine |
| Data test | Dataset có vi phạm assertion? | Duplicate line, orphan order, reconciliation delta |
| Unit test | SQL logic có đúng với fixtures? | Line không refund vẫn tồn tại với net bằng sales |
| Source freshness | Nguồn có mới theo time signal/policy? | Load timestamp vượt ngưỡng trễ |

Contract không chứng minh grain hoặc metric đúng; constraints có thể chỉ được khai báo mà engine không enforce.
Freshness pass không chứng minh nguồn đủ pages/partitions hoặc mọi shop đều đã load.
Nguồn: [Contract](https://docs.getdbt.com/reference/resource-configs/contract), [Constraints](https://docs.getdbt.com/reference/resource-properties/constraints), [Freshness](https://docs.getdbt.com/reference/resource-configs/freshness).

## 7. Quality đi qua graph thế nào?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    I["Complete raw inputs + snapshot state"] --> U["Unit tests: selected logic"]
    U --> M["Build selected models/resources"]
    M --> D["Data tests + reconciliation"]
    D --> P["Publish decision"]
    D --> F["Failure rows + outcomes + affected scope"]
```

Sơ đồ là policy tham chiếu; actual command graph/selection quyết định thứ tự resources cụ thể.
`warn` và `error` phải gắn impact; lỗi uniqueness ở fact key thường là blocker vì ảnh hưởng mọi JOIN/aggregate downstream.
Test failure không sửa records hoặc rollback tất cả writes đã xong; giữ failure evidence và serving boundary riêng.
Tiếp: [05 · Execution, selection và artifacts](05_execution_selection_and_artifacts.md).
Đối chiếu nguồn chính thức **27/10/2026**; ví dụ là nội dung giải thích resource system, chưa có dbt target được triển khai trong repo.
