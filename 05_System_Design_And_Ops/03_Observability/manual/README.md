# Observability · Loki, Grafana và metrics cho DE

**Vận hành** · [Từ cảnh báo đến khôi phục](01_pipeline_operations.md)

**Đọc trước:** [system architecture](../../manual/README.md), [run/release state](../../../04_Data_Processing/00_ELT_Flow/manual/06_metadata_quality_operations.md), [Airflow recovery](../../../03_Orchestration_And_Deployment/01_Airflow/manual/03_scheduling_and_recovery.md).
**Mục tiêu:** biết flow đang trễ/sai ở đâu, tìm đúng run/input/release và phân biệt hạ tầng khỏe với dữ liệu đúng.
Đây là architecture tham chiếu; không chạy một stack giám sát trong repo học tập.

## 1. Logs, metrics, lineage và data quality

| Tín hiệu | Trả lời tốt | Ví dụ |
| --- | --- | --- |
| Logs | Lỗi/sự kiện cụ thể trong execution nào? | Request timeout, batch commit và reject reason |
| Metrics | Tình trạng/xu hướng số đo theo thời gian? | Run duration, error rate, broker lag, output freshness |
| Traces nếu instrument | Request đi qua services/spans nào? | Ingestion request → source call → sink operation |
| Lineage | Dataset/job/input/output nào liên quan? | Raw orders → facts → mart |
| Data quality | Dataset có đúng contract/scope không? | Keys/totals/coverage/as-of đã reconcile |

CPU thấp hoặc scheduler xanh không chứng minh source đủ pages và JOIN không nhân sales.
Logs cũng có thể mất/trễ; không dùng một dòng “loaded” trước sink commit làm durable checkpoint.

## 2. Trách nhiệm của từng thành phần

| Công nghệ | Input → trách nhiệm → output | Ranh giới |
| --- | --- | --- |
| Collector/agent như Grafana Alloy theo deployment | Container/files/journals → đọc/parse/forward → log entries | Discovery, credentials, buffering và retry cần cấu hình |
| Loki | Log entries + labels → lưu/query log streams → log results | Index labels; không index toàn text của mọi dòng |
| Prometheus | Instrumented/exporter endpoints → scrape/store metrics → time series/PromQL | Application phải expose hoặc có exporter; không tự có mọi business metric |
| Grafana | Query configured data sources → panels/Explore/alert rules → UI và alert evaluation theo cấu hình | Không tự thu thập/lưu toàn bộ logs/metrics thay backends |

Grafana dùng được cho operational hoặc business dashboards tùy data source/query.
Trong track này ưu tiên operational decisions; không dùng nhãn sản phẩm để kết luận ai được phép xem loại dashboard nào.
Nguồn: [Grafana data sources](https://grafana.com/docs/grafana/latest/datasources/), [Prometheus overview](https://prometheus.io/docs/introduction/overview/).

## 3. Flow từ container tới người vận hành

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    A["Ingestion / Airflow / engines / APIs"] --> L["Structured logs"]
    L --> C["Configured collector / agent"] --> K["Loki log backend"]
    A --> E["Metrics endpoints / exporters"]
    E --> P["Prometheus metrics backend"]
    K --> G["Grafana data sources + Explore / panels"]
    P --> G
    G --> H["Operator investigates / alert delivery theo policy"]
    R["Run / raw / quality / release ledger"] -. "correlation IDs / links" .-> G
```

CPU/RAM thường đến từ host/container exporters; broker lag từ broker/consumer telemetry; data freshness từ pipeline/product instrumentation.
Chưa có instrumentation thì một Grafana panel rỗng không tự nghĩa hệ thống không có lỗi.
Collector và retention policy phải phù hợp nguồn; bắt đầu deployment nhỏ rồi đo tải thực tế.

## 4. Loki labels và structured fields

Loki nhóm logs thành streams theo label set; labels nên là dimensions có cardinality được kiểm soát như service/environment.
Run ID, order ID, request ID và timestamp thường có giá trị tăng không giới hạn: giữ trong structured log/metadata phù hợp thay vì tạo indexed label cho từng giá trị.
Nguồn: [Loki labels](https://grafana.com/docs/loki/latest/get-started/labels/), [cardinality](https://grafana.com/docs/loki/latest/get-started/labels/cardinality/).

| Field | Policy tham chiếu | Vì sao |
| --- | --- | --- |
| service/environment | Low-cardinality labels theo naming contract | Chọn nhanh log stream cần xem |
| level | Parsed field hoặc label có kiểm soát tùy collector/query | Không mặc định Loki tự nhận mọi JSON field thành index label |
| run_id/batch_id/release_id | Structured field/metadata và correlation links | Tìm đúng execution mà không nổ số streams |
| token/password/PII | Redact/loại theo policy | Observability không được tạo bản sao secrets không cần thiết |
| source_cursor | Reference/redacted state context khi cần | Có thể nhạy cảm và không thay durable state store |

Lọc labels chỉ thu hẹp streams; text/parsed-field query vẫn có scan cost theo thời gian/phạm vi.
Đặt time range đúng incident trước khi query, thay vì đọc toàn retention mọi services.

## 5. Metrics hữu ích theo stage

| Stage | Signals nên cân nhắc | Quyết định vận hành |
| --- | --- | --- |
| Source/ingest | Request rate/errors, retry delays, batch duration, source coverage | Rate limit, source outage hay thiếu dữ liệu? |
| Raw commit/state | Committed batches, unknown outcomes, state lag | Có cần reconcile/replay trước advance? |
| Clean | Reject/conflict counts và rates theo bounded dimensions | Schema/type drift hay data anomaly? |
| Compute/model | Query duration, scan/shuffle/spill, job failures | Logic/grain sai hay capacity/performance? |
| Stream | Consumer lag, event-time lateness, checkpoint duration/failures | Backpressure, source delay hay sink chậm? |
| Serving | Approved release age/as-of, latency/errors | Consumer đang dùng output nào và còn đạt freshness không? |

Mẫu số của error/reject rate phải rõ và cùng scope; count errors không thay count rejected rows khi một row có nhiều lỗi.
Prometheus labels cũng cần cardinality policy; không gắn mọi batch/order vào mỗi metric series.
Gauge/counter/histogram được chọn theo nghĩa số đo và query, không dùng một kiểu cho mọi metric.

## 6. Case: daily mart cũ nhưng job nhìn vẫn xanh

Question vận hành: vì sao BI vẫn thấy release hôm qua dù ingestion vừa hoàn thành?

1. Xác định serving release ID/as-of hiện tại; so freshness target thực tế của product.
2. Tra run/batch IDs: raw mới đã commit đủ sources chưa, hay chỉ một feed có loaded_at mới?
3. Xem model task/external query ID: queued, failed, skipped hay đã build candidate?
4. Tìm quality/reconciliation outcome: reject/latest-version conflict có hold publication không?
5. Nếu publish đã commit nhưng audit/event fail, reconcile serving pointer thay vì lặp promotion mù.

Grafana có thể đặt panels lag/duration/release age cạnh links tới Loki logs theo cùng service/time/run context.
Correlation cần IDs và timestamps được emit thống nhất; UI không tự ghép mọi log với mọi metric.
Nếu source event time khác ingestion time, lưu cả hai để phân biệt source trễ với pipeline trễ.

## 7. Alert, failure và recovery

| Failure | Cần quan sát | Response |
| --- | --- | --- |
| Collector ngừng hoặc buffer đầy | Missing logs, agent health, delivery failures | Khôi phục collector, kiểm gap; không coi im lặng là success |
| Metrics target unreachable | Scrape health và missing series | Điều tra source/connection; missing khác zero |
| Loki/storage hết dung lượng | Ingest/query errors và retention | Capacity/retention repair theo owner; giữ incident evidence cần thiết |
| Alert quá ồn | Repeated notifications, no actionable owner | Điều chỉnh grouping/window/severity theo SLO, không chỉ tắt mọi cảnh báo |
| Dashboard result cũ | Query time range/cache/backend freshness | Kiểm data source và timestamps, không gắn nhãn live sai |

Alert phải có owner, scope, threshold/window, runbook và hành động có thể thực hiện.
Notification routing/rate limits/retries là cấu hình riêng; vẽ panel không tự gửi cảnh báo.
Một run ledger nhỏ + structured logs có thể đủ giai đoạn đầu; Loki/Grafana hữu ích khi nhiều services và cần tìm chéo incidents.

## 8. Ranh giới khi học và khi triển khai

Metadata/control timestamps cần clock/timezone policy rõ để incident timeline không bị đảo thứ tự giữa services.
Duration dùng cùng clock phù hợp ở component; không lấy event-time quá khứ trừ wall-clock hiện tại rồi gọi đó là processing duration.
Dashboard theo observation time và product theo business time có thể cùng đúng nhưng trả lời hai câu hỏi khác nhau.
Khi so metrics với logs, giữ time range, environment và service identity tương thích.

Không dựng toàn stack chỉ để đọc lesson local. Khi triển khai, đo CPU/RAM/disk/cardinality/retention theo workload thật và tránh đụng shared service của dự án khác.
Không khẳng định một mức RAM hay số containers cố định là đủ nếu chưa benchmark.
Đọc [quality](../../01_Data_Quality/manual/README.md), [lineage/catalog](../../02_Lineage_And_Catalog/manual/README.md), [CI/CD](../../../03_Orchestration_And_Deployment/03_CI_CD/manual/README.md) để nối signals với change/recovery.

Nguồn chính thức đối chiếu **08/12/2026**. Manual mô tả architecture, không xác nhận Loki/Grafana/Prometheus đang thu thập dữ liệu của repo.
