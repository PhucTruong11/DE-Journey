# 02 · Spark DataFrame/SQL: từ raw tới bảng đúng grain

Input là dữ liệu đã nhận cùng schema/source context. Output là typed/canonical relations rồi facts/marts. Giữ metric và grain độc lập với engine: đổi từ SQL local sang Spark không cho phép thay NULL, tiền, timezone hoặc JOIN cardinality một cách im lặng.

## 1. DataFrame và SQL cùng mô tả relational work

Chọn một cách diễn đạt chính dễ review cho team. DataFrame expressions phù hợp khi ghép logic bằng Python; SQL dễ đọc khi transformation là relational query. Cả hai có thể sử dụng engine SQL của Spark; viết bằng PySpark không đồng nghĩa mọi phép tính chạy trong Python process. [Spark SQL guide](https://spark.apache.org/docs/latest/sql-programming-guide.html).

| Phần cần học | Dùng vào việc gì? |
| --- | --- |
| Schema và data types | Xác nhận column, nested structure, numeric precision và nullable semantics |
| Select/filter/withColumn | Giữ đúng trường cần, chuẩn giá trị theo contract |
| Group/aggregate | Đổi grain có chủ đích, giữ numerator/denominator |
| JOIN và window | Enrich, chọn version, tính theo partition/order có quy tắc |
| Read/write | Nguồn/đích, format, partition layout và write semantics |
| Explain và metrics | Hiểu scan/exchange/JOIN thực tế, không đo bằng độ ngắn của code |

## 2. Column expression, Python function và UDF

`F.col("sales_minor") - F.col("refund_minor")` tạo một **Column expression** trong query plan. Nó không lấy từng row về Python để gọi phép trừ. Một Python function nhận/trả Column cũng có thể chỉ ghép expression; chỉ khi đăng ký/dùng Python UDF mới xuất hiện boundary thực thi Python tương ứng. Đọc [PySpark DataFrames](https://spark.apache.org/docs/latest/api/python/user_guide/dataframes.html).

Ví dụ dùng session `spark` đã có; dataset nhỏ được khai báo đầy đủ để thấy NULL semantics:

```python
from pyspark.sql import functions as F

rows = spark.createDataFrame(
    [("O1", 120000, 20000), ("O2", 60000, 0), ("O3", None, 0)],
    "order_id STRING, sales_minor LONG, refund_minor LONG",
)
net = rows.select(
    "order_id",
    (F.col("sales_minor") - F.col("refund_minor")).alias("net_minor"),
)
net.orderBy("order_id").show()
```

Kết quả: O1 = 100000, O2 = 60000, O3 = NULL. Contract ở đây yêu cầu sales có giá trị, nên O3 phải bị quality gate phát hiện; không thay NULL bằng zero chỉ để query trả số. `select()` tạo plan; `show()` yêu cầu đánh giá để hiển thị kết quả.

| Cách biểu đạt | Khi dùng | Boundary cần hiểu |
| --- | --- | --- |
| Built-in Column/SQL functions | Cast, điều kiện, string/date, aggregate, JOIN/window có sẵn | Engine thấy expression để lập kế hoạch; vẫn cần kiểm tra types/NULL |
| Python function ghép Columns | Tái dùng một expression ngắn có nghĩa rõ | Function chạy để xây plan, không mặc định là row-by-row Python UDF |
| Python UDF / pandas UDF | Logic/thư viện đặc thù chưa diễn đạt phù hợp bằng built-ins | Python execution, serialization, dependency, return type và NULL contract |

Ưu tiên built-ins khi chúng diễn đạt đúng logic; dùng UDF khi có requirement và đo chi phí thực tế. Arrow/vectorization thay cách trao đổi/tính theo batches, không tự sửa business logic hoặc khiến external API side effects an toàn khi task retry. [Python UDFs](https://spark.apache.org/docs/latest/api/python/user_guide/udfandudtf.html).

`collect()` và `toPandas()` đưa kết quả vào bộ nhớ process nhận kết quả: thường là driver trong Spark cổ điển, hoặc client khi dùng remote interface. Chỉ dùng cho kết quả đã giới hạn/nhỏ có chủ đích; tăng executors không làm RAM process đó vô hạn. [DataFrame.collect](https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.collect.html).

## 3. Đọc JSON, CSV và Parquet

JSON thường cần xử lý nested objects/arrays: tách array items làm grain đổi từ payload/order sang line. CSV cần delimiter/quoting/encoding/NULL và schema bên ngoài. Parquet mang schema/file metadata cho columnar reads, nhưng không tự chứng minh business values hoặc table transaction đúng.

Ví dụ **chỉ minh họa trong Spark session, với files tồn tại và source contract tương ứng**:

```python
schema = "order_id STRING, line_id STRING, line_amount DECIMAL(18, 2)"
items = (
    spark.read.schema(schema)
    .option("header", True)
    .csv("/landing/batch_001/order_items.csv")
)
```

Schema explicit giúp tránh inference ngoài ý muốn; vẫn phải chọn parse/error mode và kiểm tra lỗi. `0012` có thể là identifier string, không được cast số chỉ vì nhìn giống số. Đối với tiền, chọn integer minor units hoặc DECIMAL theo contract và target; không dùng DOUBLE chỉ để thuận tiện.

## 4. Parse failure khác dữ liệu NULL hợp lệ

Source gửi NULL, source thiếu field và text không cast được có thể có ba ý nghĩa khác nhau. Hành vi cast/error tùy type, ANSI/settings và version. Giữ raw/source context và đánh dấu lỗi; không lấy việc tạo ra NULL làm bằng chứng đã clean xong.

Timezone cũng cần chốt: timestamp giao dịch, ngày business và thời điểm load không thay nhau. Lọc ngày trước hay sau conversion có thể thay population ở biên ngày. Ghi time basis ngay trong model contract.

## 5. JOIN đúng grain trước khi tối ưu JOIN

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    R["Refund transactions"] --> RA["One row / line"]
    I["Order items"] --> LF["Line fact"]
    RA --> LF
    LF --> OA["One row / order"]
    P["Payment transactions"] --> PA["One row / order"]
    OA --> OF["Order relation"]
    PA --> OF
    OF --> D["Date / channel mart"]
```

Broadcast hay shuffle JOIN chỉ thay execution strategy, không sửa N:M fan-out. `dropDuplicates()` thiếu winner/version rule có thể giữ nhầm bản ghi. Với source updates, cần deterministic order và xử lý conflicting versions; event tới sau không mặc định mới hơn.

## 6. Ba khái niệm partition dễ nhầm

| Partition gì? | Ý nghĩa | Ví dụ quyết định |
| --- | --- | --- |
| Input/file layout | Tổ chức files theo paths/table metadata để đọc đúng phạm vi | Ngày nào cần scan, có nhiều tiny files không? |
| Execution partition | Phần dataset tasks xử lý tại một bước | Phân bố memory/công việc có lệch không? |
| Shuffle partitioning | Cách phân phối lại dữ liệu theo keys cho downstream operations | Order/customer nào làm group quá lớn? |

Thư mục `date=...` không bảo đảm mọi JOIN sau đó đã cùng partition cần thiết. `repartition()` và `coalesce()` là quyết định execution, không nên gọi như một mẹo mặc định ở mọi bước. Đọc plan và runtime rồi mới điều chỉnh.

## 7. Pruning, file size và write boundary

Chỉ đọc các columns cần, lọc phạm vi phù hợp và để engine/connector tận dụng khả năng pruning/pushdown được hỗ trợ. Parquet row groups/statistics và layout có thể giảm scan; hiệu quả phụ thuộc query và engine. [Parquet files](https://spark.apache.org/docs/latest/sql-data-sources-parquet.html).

Output quá nhiều files nhỏ tăng overhead đọc/list/metadata. Ngược lại, ép về một file để “đẹp folder” có thể gom công việc vào quá ít tasks. Layout nên theo consumer/access pattern và table maintenance, không theo một con số học thuộc.

Write mode append/overwrite chưa tự bảo đảm idempotency hoặc atomic dataset release. Plain Parquet directory và transactional table có commit/read semantics khác nhau; đọc thêm phần recovery.

## Đủ hiểu khi

Bạn nêu schema và grain của từng relation, phân biệt Column expression/UDF/local collection, parse error/NULL, chứng minh JOIN bảo toàn số đo và giải thích physical partitions khác business date partitions. Tối ưu plan sau khi đã xác nhận nghĩa dữ liệu.

Tiếp: [03 · Reliability, performance và streaming](03_reliability_performance_streaming.md). Các snippet minh họa API, không phải một pipeline đã triển khai. Bổ sung Column/UDF boundary, đối chiếu nguồn **27/10/2026**.
