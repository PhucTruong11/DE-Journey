# 01 · Spark thực thi một phép tính thế nào?

Đọc sau SQL/JOIN và flow raw → clean → model. Mục tiêu là giải thích được **ai lập kế hoạch, ai đọc dữ liệu, dữ liệu bị di chuyển ở đâu và vì sao một job chậm**.

## 1. Driver, executors và storage

Spark application có driver điều phối công việc và các executors chạy tasks. Cluster manager/runtime cấp tài nguyên. Driver cần schema/plan/task status; executors thường đọc partitions từ storage và ghi kết quả tới sink. `collect()` là ví dụ hành động chủ động gom kết quả về driver, có rủi ro memory khi dữ liệu lớn. [Cluster overview](https://spark.apache.org/docs/latest/cluster-overview.html).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    O["Airflow / platform job"] -. "khởi chạy" .-> D["Driver: plan + schedule"]
    D -. "task / control" .-> E1["Executor 1"]
    D -. "task / control" .-> E2["Executor 2"]
    S["Raw files / tables"] --> E1
    S --> E2
    E1 <--> SH["Shuffle khi cần phân phối lại"]
    E2 <--> SH
    E1 --> T["Candidate output / tables"]
    E2 --> T
    R["Runtime cấp resources"] -.-> E1
    R -.-> E2
```

Ví dụ orders có nhiều files theo ngày: mỗi task đọc một phần input phù hợp, không phải một process Python đọc hết rồi chia tùy ý cho workers. PySpark biểu đạt kế hoạch từ Python; DataFrame không phải pandas DataFrame cục bộ.

## 2. Từ câu lệnh tới execution

| Tầng | Cách hiểu | Câu hỏi khi đọc hệ thống |
| --- | --- | --- |
| SQL/DataFrame expression | Mô tả kết quả muốn tính | Grain và business logic có đúng không? |
| Logical/physical plan | Engine quyết định cách đọc, JOIN và aggregate | Scan cột nào, lọc ở đâu, JOIN strategy nào? |
| Job | Công việc thực thi được khởi phát bởi action; ánh xạ chi tiết theo query/runtime | Action nào gây tính toán lại? |
| Stage | Nhóm công việc theo dependency/exchange boundaries trong execution | Dữ liệu cần trao đổi tại đâu? |
| Task | Một đơn vị thực thi trên partition trong một stage | Partition nào chậm, quá lớn hoặc bị retry? |

Không đồng nhất **stage của pipeline DE** với **Spark execution stage**. “Clean” là trách nhiệm nghiệp vụ/kỹ thuật trong pipeline, nhưng một clean/model query có thể tạo nhiều execution stages.

## 3. Lazy evaluation và action

Transformation như chọn cột, lọc và group tạo kế hoạch; action yêu cầu kết quả hoặc ghi sink. Điều đó cho phép engine tối ưu toàn bộ query. Một số thao tác đọc/infer schema hoặc lấy metadata vẫn có thể phát sinh I/O trước action cuối.

Ví dụ minh họa **trong session đã có `spark` và relation `raw_order_items`**:

```python
from pyspark.sql import functions as F

items = spark.table("raw_order_items")
orders = (
    items.select("order_id", "line_amount")
    .groupBy("order_id")
    .agg(F.sum("line_amount").alias("sales"))
)
orders.explain(mode="formatted")
```

`orders` là relation có order grain. `explain()` giúp xem kế hoạch; không chứng minh totals đúng hoặc thay việc quan sát runtime. Một action tính totals và một action write có thể thực hiện công việc nhiều lần nếu input không được tái sử dụng/materialize phù hợp. [DataFrame.explain](https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.explain.html).

## 4. Narrow và wide dependencies qua case

Chọn hai cột hoặc lọc trạng thái thường giữ dữ liệu trong partition hiện có. Aggregate toàn bộ lines của cùng order có thể cần đưa chúng về cùng nơi; đó là điểm cần hiểu shuffle. Không nên suy ra “mỗi GROUP BY luôn đúng một shuffle” chỉ từ syntax: partitioning sẵn có và physical plan ảnh hưởng execution.

| Bước case | Input → output | Điều cần quan sát |
| --- | --- | --- |
| Scan | Files/tables → records | Selected files, columns, input bytes, schema |
| Filter/project | Records → tập/cột cần dùng | Có giảm dữ liệu trước JOIN/exchange không? |
| Order aggregate | Line grain → order grain | Phân bố keys, shuffle bytes, skew |
| JOIN dimension | Fact + dimension → enriched fact | Cardinality, join strategy, missing keys |
| Write | Candidate relation → files/table commit | Output completeness và visibility |

## 5. Khi một task/executor thất bại

Engine có thể retry/recompute công việc theo cơ chế của application. Vì thế code có external side effects phải có contract riêng: “gọi API trừ tiền trong từng task” không tự an toàn khi retry. Kết quả đúng còn phụ thuộc input scope và sink commit.

Driver failure, executor loss, source timeout và quality-gate failure là những loại lỗi khác nhau. Một executor mất không nhất thiết cần re-extract toàn bộ source; một nguồn thiếu thì thêm executors cũng không khôi phục dữ liệu chưa nhận.

## 6. Đọc bằng chứng execution

Trong UI/event log, lần theo SQL/query → jobs/stages → tasks/executors. So task durations, input/shuffle/spill và executor status để tìm bất thường. Một vài tasks kéo dài trong khi phần lớn đã xong gợi ý key/partition lệch hoặc tài nguyên/sink không đều; cần kiểm tra thay vì kết luận ngay thiếu cluster. [Spark Web UI](https://spark.apache.org/docs/latest/web-ui.html).

## Đủ hiểu khi

Bạn vẽ riêng data arrows và control arrows, chỉ ra vì sao order aggregate phải kết hợp dữ liệu cùng key, biết một action có thể kích hoạt công việc và tìm được nơi kiểm tra runtime. Không cần học toàn bộ RDD API hoặc tự viết scheduler.

Tiếp: [02 · DataFrame/SQL và data layout](02_dataframe_sql_and_layout.md). Nguồn chính thức đối chiếu **26/10/2026**; sơ đồ thể hiện Spark application cổ điển, interfaces/deployment như remote sessions có thể thêm ranh giới client/server.
