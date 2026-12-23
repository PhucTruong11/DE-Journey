# Looker · semantic modeling từ mart đến quyết định

Looker là nền tảng BI: modeler định nghĩa semantic model, người dùng Explore dữ liệu và đọc dashboard. Looker dùng LookML để tạo SQL chạy trên database được kết nối. Nó thuộc tầng phục vụ/diễn giải dữ liệu, không phải ingestion engine hay bản thay thế cho dbt. [LookML introduction](https://docs.cloud.google.com/looker/docs/what-is-lookml).

## Looker, Looker Studio và Data Studio

Đây là hai sản phẩm riêng. **Looker** có model/semantic layer bằng LookML. Sản phẩm trước đây gọi **Looker Studio** được Google đổi lại thành **Data Studio** từ tháng 04/2026; tập trung trình biên tập báo cáo và connectors. Không áp dụng kiến thức LookML project/model/Explore cho mọi báo cáo Studio. [Product comparison](https://docs.cloud.google.com/looker/docs/studio-comparison), [official naming notice](https://docs.cloud.google.com/data-studio/welcome).

## Architecture và input/output

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    R["Raw / source data"] --> T["SQL / dbt clean + model"]
    T --> Q["Tests + reconciliation"] --> M["Released marts"]
    M --> DB["Warehouse SQL execution"]
    L["LookML: dimensions / measures / joins"] --> E["Looker Explore / dashboard"]
    E -->|"generated SQL"| DB
    DB -->|"results"| E
    P["Published batch / freshness signal"] -.-> C["Datagroup / cache policy"] -.-> E
```

Database giữ tables và thực thi query; Looker giữ định nghĩa semantic, nội dung BI và cache kết quả theo cấu hình. Mart đã publish là input cho consumer. Một dashboard render thành công chưa chứng minh source đầy đủ hoặc query đã đọc batch mới nhất.

| Thành phần cần học | Vai trò |
| --- | --- |
| LookML project | Tập files semantic có version control |
| Model | Chọn connection và các Explores được cung cấp |
| View trong LookML | Định nghĩa dimensions/measures của dữ liệu; không đồng nghĩa SQL `CREATE VIEW` |
| Explore | Điểm vào cho người phân tích, cùng joins/relationships cho phép |
| Dimensions / measures | Trục phân tích và phép tổng hợp có business meaning |
| Looks / dashboards | Nội dung và cách trình bày câu trả lời, phụ thuộc semantic model |

Các khái niệm trên tạo đường từ model đến SQL và kết quả; không tự sửa một JOIN sai cardinality. [LookML models and query flow](https://docs.cloud.google.com/looker/docs/what-is-lookml).

## Grain trước khi vẽ dashboard

Case: “Doanh thu ròng theo kênh có giảm vì refund hay giảm đơn?” Chuẩn bị fact ở grain order line, dimension channel duy nhất theo key và policy attribution refund. Khi nối orders với nhiều payments, tổng tiền order có thể bị nhân lên. Cần chứng minh cardinality/keys và kiểm tra SQL được sinh; đặt tên measure đẹp không làm tổng đúng.

Giữ các transformation dùng lại, dedup, SCD và reconcile ở tầng model phù hợp. Semantic layer trình bày metric nhất quán: gross, refund, net, denominator và timezone. Tránh định nghĩa `net_revenue` khác nhau trong từng dashboard.

## Freshness, cache và publication

Looker có cache kết quả. **Datagroup** có thể phối hợp cache invalidation và rebuild persistent derived tables (PDTs) với dữ liệu mới trong warehouse; có `sql_trigger`, `interval_trigger`, `max_cache_age` theo contract. PDT là bảng dẫn xuất được persist trong database, không phải raw backup. [Caching and datagroups](https://docs.cloud.google.com/looker/docs/caching-and-datagroups).

Thiết kế minh họa: mart đạt tests/reconcile → cập nhật release/batch marker → BI nhận tín hiệu cache. Dùng thời điểm dữ liệu được publish thay vì chỉ `MAX(event_time)`; event mới có thể đã tới nhưng batch chưa đầy đủ. Một cache hết hạn không làm upstream data tự mới hơn.

| Triệu chứng | Kiểm tra / xử lý |
| --- | --- |
| Tổng tiền cao sau khi JOIN | Key uniqueness, fan-out và grain; so tổng trước/sau JOIN |
| Warehouse đã mới, dashboard còn cũ | Published marker, cache policy, PDT và query thực tế |
| Hai dashboard khác số | Measure/filter/timezone/population và version semantic |
| Query chậm/đắt | Generated SQL, partition filters, repeated queries và mart grain |
| Đúng số nhưng sai người thấy | Connection identity, database grants và quyền nội dung/row access |

## Cách gắn vào project map

Node Looker là **consumer / semantic serving**, edge dữ liệu/query từ mart; edge điều khiển freshness từ release marker; link evidence tới LookML files hoặc tài liệu metric. Trạng thái “model đã khai báo” khác “query chạy thành công” và “số liệu đạt reconciliation”. Không tự gắn Looker vào project chỉ vì có một file CSV hoặc dashboard khác.

Đọc trước: [focus question](../../../00_Business_And_Insight/manual/00_focus_question_and_insight.md), [modeling](../../../02_Data_Storage/03_Data_Warehouse/manual/01_modeling_for_questions.md), [publication](../../../04_Data_Processing/00_ELT_Flow/manual/10_ingest_to_publish_case.md). Warehouse có thể là [BigQuery](../../../02_Data_Storage/07_BigQuery/manual/README.md), [Redshift](../../../02_Data_Storage/08_Redshift/manual/README.md) hoặc hệ được connection hỗ trợ; không bắt buộc chỉ dùng Google Cloud.

Nguồn chính thức đối chiếu **08/12/2026**. Không cấu hình connection, truy cập warehouse hay triển khai Looker trong repo này.

[Thiết kế dashboard và viết kết luận cho người ra quyết định](01_dashboard_and_decisions.md) · [Vận hành](../../README.md).
