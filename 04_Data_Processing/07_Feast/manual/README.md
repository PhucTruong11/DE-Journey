# Feast · quản lý feature cho training và online inference

**Vai trò:** feature store kết nối definitions/metadata, historical retrieval và online serving. Đây là nhánh sau clean/model/time semantics, chỉ cần khi có use case ML rõ; không phải điều kiện bắt đầu học DE hoặc bằng chứng repo đang train model.

**Prerequisites:** [SQL modeling/history](../../../01_Foundation/02_SQL/manual/04_modeling_and_state.md), [window/denominator](../../../01_Foundation/02_SQL/manual/03_windows_for_analysis.md), [event time vs arrival](../../00_ELT_Flow/manual/09_incremental_state_and_late_data.md).

## 1. Input → feature stores → consumers

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    D["Canonical data + versioned feature computation"] --> O["Offline feature history"]
    DEF["Definitions / entity keys / schema / registry"] -.-> O
    O --> H["Point-in-time historical retrieval"] --> T["Training dataset"]
    O --> M["Materialization theo scope"] --> N["Online store"]
    PUSH["Validated feature updates nếu dùng push path"] --> N
    DEF -.-> N
    N --> S["Feature retrieval"] --> I["Inference application/model"]
```

Offline store giữ/đọc historical data theo backend; online store phục vụ lookup theo keys, thường latest feature state. Redis là một lựa chọn backend, không bắt buộc. Materialization/push phải được cấu hình và điều phối; không tự đồng bộ hai nơi ngay sau khi viết definition. [Architecture](https://docs.feast.dev/getting-started/architecture/overview).

## 2. Resource system cần biết

| Concept | Input → output | Quyết định phải rõ |
| --- | --- | --- |
| Entity/join key | Identity của đối tượng → feature linkage | Customer ID có tenant scope không? |
| Data source | Historical/source feature relation → fields/time mapping | Event timestamp, arrival/created semantics và types |
| FeatureView | Nhóm features, source, schema, entities/TTL | Grain/time và feature names có owner/version |
| FeatureService | Nhóm features phục vụ consumer/model | Model nào kỳ vọng đúng feature set nào? |
| Registry | Definitions/metadata cho project | Definition promotion và runtime compatibility |
| Offline retrieval | Entity rows + timestamps → historical feature dataset | Point-in-time/availability rules |
| Online retrieval | Entity keys → feature values | Missing/stale policy, response metadata và latency budget |

FeatureView là definition của nhóm time-series features, không thay engine tính mọi rolling/window features. Pipeline upstream vẫn cần compute, quality và publication phù hợp. [Feature views](https://docs.feast.dev/getting-started/concepts/feature-view).

## 3. Point-in-time join và tránh future leakage

Training row có entity + prediction/label reference time. Historical retrieval chọn feature phù hợp trước reference time và trong TTL/time policy; không JOIN mọi label với giá trị latest hôm nay.

| Record | Feature event time | Available/created time | Row dự đoán lúc 10:00 có được dùng? |
| --- | --- | --- | --- |
| F1 | 09:55 | 09:56 | Có nếu feature/TTL/scope hợp lệ |
| F2 correction | 09:55 | 10:20 | Không nếu mô phỏng thông tin thật sự sẵn có lúc 10:00 |
| F3 | 10:05 | 10:06 | Không: event time ở tương lai |

Chỉ condition feature event_time ≤ prediction_time vẫn có thể để F2 lọt vào nếu history đã restate. Availability/created timestamp phải được giữ và áp dụng đúng retrieval behavior của version/backend; cần chứng minh timestamp phản ánh khi feature thực sự dùng được. [Point-in-time joins](https://docs.feast.dev/getting-started/concepts/point-in-time-joins).

Feast không tự loại future leakage do label definition, rolling window, source corrections hoặc train/test split sai. TTL giới hạn độ cũ theo historical row time semantics; không tự chứng minh freshness online hoặc business eligibility.

Xem [ví dụ SQL với bản sửa đến muộn, TTL và khóa shop](../../../06_AI_ML_For_DE/manual/03_features_labels_and_time.md) và [cách ghép phiên bản feature với model khi phục vụ](../../../06_AI_ML_For_DE/manual/05_serving_and_mlops.md).

## 4. Materialization và online freshness

| Stage | Input → output | Evidence |
| --- | --- | --- |
| Compute | Canonical input/as-of + feature logic → historical features | Input/logic versions, keys, window boundaries |
| Validate | Feature dataset → approved scope | Types/nulls/range/coverage, no future inputs theo contract |
| Materialize/push | Selected feature values → online state | Job ID/range, source/event versions, accepted outcomes |
| Retrieve | Entity keys → feature response | Feature timestamps, missing flags và freshness |
| Infer | Versioned features + model → prediction | Model/feature set versions và inference context |

`apply`/definition registration không tự có nghĩa offline data đã được tính hoặc online state đã cập nhật. Materialization có scope/time range và backend semantics riêng; đọc [data ingestion/materialization](https://docs.feast.dev/getting-started/concepts/data-ingestion).

Một online value tồn tại nhưng quá cũ cần policy reject/fallback/default có nghĩa; không mặc định điền 0. Một entity không tìm thấy khác entity có feature bằng 0. Nên đo feature age/coverage cạnh API latency.

## 5. Case: fraud model dùng customer activity

Question: tại transaction time T, model được phép dùng activity nào đã sẵn có? Ví dụ features `paid_orders_7d`, `refund_ratio_30d` theo tenant × customer, cửa sổ loại future rows và chốt eligible statuses/currency policies.

1. DE pipeline ingest/clean/resolve source versions, bảo đảm event time và received/available time riêng.
2. Compute features từ bounded inputs, test numerator/denominator, keys và window coverage.
3. Offline retrieval tạo training rows theo prediction reference times; giữ feature/model definitions đã dùng.
4. Materialize/push approved values cho online retrieval, giám sát freshness.
5. Inference app lấy feature set mà model kỳ vọng rồi xử lý missing/stale theo policy.

Một correction nhận sau T có thể làm historical truth đổi nhưng không được tự đưa vào dataset mô phỏng thông tin đã biết tại T. Rebuild training dataset cần nêu mục tiêu: restated analytics hay realistic backtest.

## 6. Retry, ordering và train–serve consistency

| Failure/change | Cách xử lý theo architecture |
| --- | --- |
| Materialization fail giữa chừng | Xác định accepted scope, replay/idempotency theo backend; không suy toàn batch rollback |
| Late old update | Bảo vệ source/event ordering để không ghi lùi online latest state |
| Feature logic đổi | Version/promote definition + recompute affected history + compatible model rollout |
| Offline/online lệch | Đối soát sample keys/timestamps/values và nguyên nhân freshness/types/logic |
| Online store unavailable | Inference fallback theo business policy, quan sát impact |

Gọi chung “cùng definition” chưa bảo đảm cùng input-as-of, types và computation giữa train/serve. Provider/backend capabilities khác nhau; quality, orchestration và reconciliation upstream vẫn là trách nhiệm cần thiết.

## 7. Khi cần, khi chưa cần

Feast hữu ích khi nhiều models/teams cần quản features dùng lại, historical point-in-time retrieval và online lookup. Nếu chỉ có dashboard, rules alert hoặc batch analytics, một serving table đã có contract có thể đủ; chưa cần dựng feature-store services.

Đủ hiểu khi phân biệt feature computation, registry, offline history, online materialization và model serving, rồi chứng minh một training row không dùng dữ liệu chưa sẵn có. Liên kết [Flink](../../06_Flink/manual/README.md) khi upstream thực sự cần stream features; không bắt buộc ghép Flink với Feast.

Đối chiếu nguồn chính thức **08/12/2026**. Chưa chạy Feast/offline/online backends hoặc ML model trong repo; không có guarantee milliseconds hay leakage-free mặc định.
