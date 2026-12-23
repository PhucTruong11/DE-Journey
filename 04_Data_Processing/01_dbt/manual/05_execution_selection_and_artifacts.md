# 05 · Resource graph, execution, selection và artifacts

Đầu vào: project/resources, target/adapter, raw readiness và invocation selection.
Đầu ra: resources được thực thi, relations/history được cập nhật và evidence để xác định kết quả.

## 1. Resource map để đọc một dbt project

| Resource | Input → output | Khi cần |
| --- | --- | --- |
| Source | Khai báo relation có sẵn → named dependency/context | Nối raw với transformation graph |
| Model | Query + upstream → relation hoặc inline SQL | Clean, JOIN, facts/dimensions/marts |
| Seed | CSV được version trong project → table trên target | Mapping nhỏ, ít đổi, có owner |
| Snapshot | Current population + prior history → versioned history | Mutable entities cần giữ states đã quan sát |
| Data test | Relation(s) + assertion → failures/outcome | Kiểm keys, references, business invariants |
| Unit test | Model + fixture inputs → comparison outcome | Kiểm logic cho edge cases |
| Macro | Context/arguments → render hoặc operation | Dùng lại SQL/config theo ranh giới rõ |
| Exposure/docs | Consumer/description/dependencies → metadata | Biết mart phục vụ dashboard nào và ai sở hữu |

Macro definition không đồng nghĩa một task hay một materialized node.
Source declaration cũng không phải một loader task; resource graph chứa cả code, data dependencies và metadata theo loại resource.

## 2. Seed có phải một loader CSV tổng quát?

Seed phù hợp reference data nhỏ như mapping channel codes, được code review và version cùng project.
Sau `dbt seed`, downstream gọi `ref('channel_mapping')` để tạo dependency tới relation đó.
Source feeds thường xuyên, exports lớn hoặc dữ liệu nhạy cảm cần ingestion/storage lifecycle phù hợp thay vì đưa vào repository seed.

Ví dụ mapping đổi từ `social` thành `paid_social`: các models dùng mapping cần rebuild phạm vi cần thiết nếu muốn restate history.
Code version mới không tự giải quyết việc báo cáo cũ cần giữ mapping cũ hay chuyển theo mapping mới; đó là metric/history contract.
Nguồn: [Seeds](https://docs.getdbt.com/docs/build/seeds), [Exposures](https://docs.getdbt.com/docs/build/exposures).

## 3. Một invocation đi qua các lớp nào?

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
    P["Project + packages + target config"] --> G["Parse resource graph"]
    G --> S["Selection + dependencies + execution policy"]
    S --> C["Compile selected nodes"]
    C --> A["Adapter / materialization"]
    A --> E["Engine executes statements"]
    E --> O["Relations/history + node outcomes"]
    G --> M["Manifest metadata"]
    O --> R["Run results / logs"]
    M --> V["Release evidence registry"]
    R --> V
    I["Raw versions + cutoff + code version"] --> V
    V --> Q["Quality and publish policy"]
```

Một node có thể cần nhiều statements; dbt thread không tương đương một CPU worker xử lý mọi source rows.
Query compute nằm trên target engine. Concurrency của dbt cần phù hợp warehouse/cluster capacity và resource contention.
Không lấy diagram này làm bảo đảm một transaction atomic cho toàn invocation.

## 4. Commands trả lời các câu hỏi khác nhau

| Command minh họa | Ý nghĩa cần hiểu |
| --- | --- |
| `dbt ls --select +mart_daily_sales` | Xem selection sẽ gồm resources nào theo options/context |
| `dbt compile --select mart_daily_sales` | Kiểm SQL render/context; chưa chứng minh result data đúng |
| `dbt run --select +mart_daily_sales` | Chạy selected models; không thay seed/snapshot/test commands |
| `dbt seed --select channel_mapping` | Load seed resource đã chọn |
| `dbt snapshot --select customer_history` | Capture/duy trì snapshot history đã chọn |
| `dbt test --select fct_order_items` | Chạy selected tests trên relations hiện có và/hoặc fixtures theo test type |
| `dbt build --select +mart_daily_sales` | Build/test selected executable resources theo DAG semantics |
| `dbt source freshness` trong dbt v1 | Kiểm freshness cho selected sources có cấu hình |
| `dbt freshness` trong dbt v2+ | Kiểm freshness cho sources/models có cấu hình; legacy `dbt source freshness` vẫn chỉ kiểm sources |

`dbt build` xử lý models, seeds, snapshots và tests được chọn; không tự gọi API ingestion hoặc mặc định chạy mọi source freshness check.
Unit tests được chọn có thể chặn việc build model khi logic fail; data tests được thực thi theo resource dependency.
Capabilities mới khác nhau giữa dbt runtime/release track; đọc command docs đúng version, không sao chép flags của track khác.
Nguồn: [Build](https://docs.getdbt.com/reference/commands/build), [Test](https://docs.getdbt.com/reference/commands/test), [Source command](https://docs.getdbt.com/reference/commands/source), [Freshness command v2](https://docs.getdbt.com/reference/commands/freshness).

### Chuỗi ingest → freshness → build → reconcile → publish

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    I["Ingest + commit fixed raw manifest"] --> C["Coverage/readiness checks"]
    C --> F["Explicit source freshness invocation"]
    F --> B["dbt build selected graph into candidate"]
    B --> R["Evaluate required tests + reconciliation"]
    R --> P["Publish approved candidate reference"]
    F --> E["Hold candidate / retain approved release"]
    B --> E
    R --> E
```

Các nhánh sang hold là trường hợp gate không đạt, không phải bước chạy tiếp sau mọi success.
Đây là orchestration policy có dependencies thật; dbt không tự thực hiện toàn chuỗi chỉ vì project có `source()` và freshness YAML.

| Stage | Cần chứng minh | Chỉ có điều này thì chưa đủ |
| --- | --- | --- |
| Ingest/commit | Input IDs, required shops/partitions, complete manifest, state sau commit | Task exit 0 hoặc một object vừa xuất hiện |
| Source freshness | Time signal ở selected source/cutoff đáp ứng policy | MAX mới nhưng thiếu một shop hoặc page |
| Build | Đúng code/selection/target, reads fixed input, node outcomes | Chỉ child model chạy trên parent cũ |
| Reconcile | Grain/coverage và measures khớp cùng eligible scope/as-of | Mọi unique tests pass nhưng mất một order |
| Publish | Serving reference trỏ approved release, có commit/release record | Table mới đã tạo nhưng consumer vẫn đọc release trước |

Ví dụ lệnh chỉ cho **stage source freshness**, theo runtime đã chọn:

```text
dbt source freshness --select "source:commerce_raw"
```

Lệnh trên là đường source checks của dbt v1; trong dbt v2+, có thể dùng:

```text
dbt freshness --resource-type source --select "source:commerce_raw"
```

`dbt build --select +mart_daily_sales` là invocation riêng sau khi policy chấp nhận input/freshness.
Một source không có freshness config hoặc bị loại khỏi selection sẽ không tự được kiểm chỉ vì có tên trong graph.
Nối command outcome và freshness artifact vào gate; việc chạy check nhưng bỏ qua failure không tạo readiness guarantee.
Nguồn: [Freshness config](https://docs.getdbt.com/reference/resource-configs/freshness), [Freshness command](https://docs.getdbt.com/reference/commands/freshness).

Một số reconciliation assertions có thể là singular tests đã nằm trong `dbt build`; stage reconcile sau đó đánh giá đủ required evidence và các checks bổ sung, không mặc định chạy lặp mọi test.
`reconcile` và `publish` trong sơ đồ là trách nhiệm thiết kế, không phải hai dbt commands có sẵn.
Backfill/replay historical inputs có freshness policy theo mục tiêu lịch sử; không dùng tuổi timestamp so với hôm nay để tự loại bỏ một raw snapshot cũ đang cần replay.
Đọc [case ingest đến publish](../../00_ELT_Flow/manual/10_ingest_to_publish_case.md) để nối stages với batch/release metadata.

## 5. Selection quyết định scope, không chứng minh dữ liệu đủ

| Pattern | Cách đọc |
| --- | --- |
| `+mart_daily_sales` | Node và ancestors |
| `stg_orders+` | Node và descendants |
| `tag:finance` | Resources có tag tương ứng |
| `state:modified+` | Resources thay đổi so với saved state và descendants được mở rộng |

Graph selectors tác động resources, không phải tự chọn mọi business dates cần restate.
Tests có indirect selection; multi-parent tests và config ảnh hưởng tests nào được include/skip.
Luôn xem selection trước khi dựa vào command thành công để kết luận một downstream product đã được kiểm.
Nguồn: [Graph operators](https://docs.getdbt.com/reference/node-selection/graph-operators), [Test selection](https://docs.getdbt.com/reference/node-selection/test-selection-examples).

`state:modified` so sánh resource definitions/artifacts; dữ liệu raw mới không nhất thiết làm resource definition đổi.
State selection khác extraction checkpoint hoặc trạng thái dữ liệu incremental trong target.
Không để invocation ghi đè thư mục state đang dùng làm baseline; giữ baseline artifact riêng theo deployment/version.
Nguồn: [Local state](https://docs.getdbt.com/reference/node-selection/state-selection), [State caveats](https://docs.getdbt.com/reference/node-selection/state-comparison-caveats).

`--defer` có thể resolve unselected upstream references sang saved-state relations theo rules/config.
Nó giảm việc build lại upstream trong môi trường development/CI nhưng có thể trộn candidate mới với data cũ/môi trường khác.
Kết quả CI đó không tự chứng minh production release đồng nhất input-as-of.
Nguồn: [Defer](https://docs.getdbt.com/reference/node-selection/defer).

## 6. Đọc artifacts khi model hoặc test fail

| Evidence | Dùng để tìm gì? | Không được suy ra |
| --- | --- | --- |
| Compiled SQL | Jinja/ref/macro tạo ra statement nào | Query result đúng business |
| `manifest.json` | Resources, dependencies, config và metadata theo schema | Mọi row đi qua graph ra sao |
| `run_results.json` | Node statuses/timing/adapter responses của invocation theo schema | Relation hiện tại vẫn đúng dữ liệu của run đó |
| Logs + engine query ID nếu có | Error/statement và target diagnostics | Mọi skipped node đã được kiểm |
| Failure rows | Records/context làm assertion fail | Toàn population khác đã đúng |
| Source/raw manifest | Batch/version/cutoff/completion | dbt đã build và publish release tương ứng |

Nối `unique_id` trong results với resource trong manifest; giữ command/selection, invocation ID và code/input context.
Artifacts phải được lưu theo run cần truy vết, không chỉ trỏ tới thư mục `target` có thể bị invocation sau ghi đè.
Nguồn: [Manifest](https://docs.getdbt.com/reference/artifacts/manifest-json), [Run results](https://docs.getdbt.com/reference/artifacts/run-results-json).

## 7. Failure, retry và publish boundary

Nếu một data test blocker fail, downstream resources có thể bị skip theo graph/selection semantics.
Models đã được ghi trước đó vẫn có thể tồn tại ở state mới; warning thresholds cũng có thể không chặn downstream.
Retry phải biết input version và target state, nhất là incremental model/snapshot có history.
Lần đầu incremental target chưa tồn tại khác với target tồn tại nhưng rỗng; điều kiện render và `MAX(NULL)` phải được xử lý riêng như [ví dụ lookback](02_materialization_quality_and_history.md).
Idempotent retry nghĩa là cùng logical input/operation identity đi đến cùng business state, không phải mỗi lần chạy đều insert thêm một candidate rồi mặc định được coi là mới.

Với sales mart, workflow nên biết ba kết quả: invocation có lỗi gì, candidate có đạt contract không, consumer reference đã chuyển sang release nào.
Candidate schema chỉ hữu ích nếu relations/inputs có consistency boundary phù hợp; view trên upstream mutable vẫn đổi kết quả.
Đây là quyết định architecture phối hợp target engine và orchestrator, không phải hiệu ứng mặc định của `dbt build`.
Tiếp: [06 · Sales ELT case](06_sales_elt_case.md).
Đối chiếu nguồn chính thức **27/10/2026**; không giả định cùng command/feature có semantics giống nhau trên mọi dbt runtime/adapter.
