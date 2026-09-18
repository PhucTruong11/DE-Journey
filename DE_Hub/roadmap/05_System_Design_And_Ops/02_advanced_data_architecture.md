# 🏗️ Advanced Data Architecture

> Level: **Expert** | Đọc sau khi đã vững Level 3

---

## 📌 Tại sao cần hiểu Advanced Architecture?

Ở level này, bạn không chỉ *xây dựng* pipeline — bạn **thiết kế toàn bộ nền tảng dữ liệu** cho tổ chức. Mỗi quyết định kiến trúc đều có trade-off về cost, complexity và scalability.

---

## 1. Data Mesh

### Vấn đề với kiến trúc tập trung (Centralized)

```
Kiến trúc truyền thống (Monolithic Data Platform):
┌──────────────────────────────────────────────┐
│             Central Data Team                │
│  (bottleneck — mọi team đều phụ thuộc vào)   │
│                                              │
│  Source A ──┐                               │
│  Source B ──┼──→ Central Lake → DWH → BI   │
│  Source C ──┘                               │
└──────────────────────────────────────────────┘
Vấn đề: Data team không hiểu domain business → chất lượng kém, chậm trễ
```

### Data Mesh — Domain-Oriented Decentralized Architecture

**4 nguyên tắc cốt lõi:**

| Nguyên tắc | Mô tả |
|---|---|
| **Domain Ownership** | Mỗi team sở hữu data của domain mình |
| **Data as a Product** | Data được treat như product — có SLA, documentation, versioning |
| **Self-serve Platform** | Platform team cung cấp tools để domain team tự phục vụ |
| **Federated Governance** | Governance tập trung ở policy, thực thi ở domain |

```
Data Mesh:
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Sales      │    │  Marketing  │    │  Finance    │
│  Domain     │    │  Domain     │    │  Domain     │
│  (owns its  │    │  (owns its  │    │  (owns its  │
│  data)      │    │  data)      │    │  data)      │
└──────┬──────┘    └──────┬──────┘    └──────┬──────┘
       │                  │                  │
       └──────────────────┼──────────────────┘
                    Data Mesh
                    (federated)
```

**Khi nào dùng Data Mesh:**
- Tổ chức lớn (100+ engineers)
- Nhiều domain business khác nhau
- Central data team đang là bottleneck

---

## 2. Event-Driven Architecture (EDA)

### Khái niệm

Hệ thống giao tiếp qua **events** thay vì direct API calls.

```
Traditional (Request-Response):
OrderService ──→ [HTTP POST] ──→ InventoryService
                                └─→ PaymentService
                                └─→ NotificationService
Vấn đề: Tight coupling, nếu 1 service down → toàn bộ fail

Event-Driven:
OrderService ──→ [Event: order.created] ──→ Message Broker (Kafka)
                                               │
                            ┌──────────────────┼──────────────────┐
                            ↓                  ↓                  ↓
                    InventoryService    PaymentService    NotificationService
```

### Event Sourcing

Lưu **tất cả state changes dưới dạng events** thay vì chỉ lưu state hiện tại.

```python
# Thay vì:
UPDATE orders SET status = 'shipped' WHERE id = 123

# Event Sourcing:
INSERT INTO events (aggregate_id, type, payload, timestamp) VALUES
  (123, 'OrderCreated',  '{...}', '2024-01-01 10:00'),
  (123, 'OrderPaid',     '{...}', '2024-01-01 10:05'),
  (123, 'OrderShipped',  '{...}', '2024-01-01 11:00')
-- State = replay tất cả events
```

**Lợi ích cho Data Engineering:**
- Audit trail đầy đủ
- Time travel tự nhiên
- Rebuild projections bất kỳ lúc nào

---

## 3. CQRS — Command Query Responsibility Segregation

Tách biệt **write path** (Command) và **read path** (Query).

```
┌─────────────────────────────────────────────────┐
│                    Application                  │
└──────────────┬─────────────────┬────────────────┘
               │                 │
        Commands (Write)    Queries (Read)
               │                 │
    ┌──────────▼──────┐   ┌──────▼──────────┐
    │  Write Model    │   │   Read Model    │
    │  (PostgreSQL)   │──→│  (Elasticsearch │
    │  ACID, normalized│   │   Redis, DWH)  │
    └─────────────────┘   └─────────────────┘
                   Sync via CDC/Events
```

**Use case trong DE:**
- OLTP (write) → Debezium CDC → Kafka → DWH (read)
- Operational DB tách biệt Analytical DB

---

## 4. Lambda Architecture vs Kappa Architecture

### Lambda Architecture

```
Data Source
    │
    ├──→ Batch Layer (Spark, HDFS)  ──→ Batch Views  ──→ Serving Layer
    │                                                         │
    └──→ Speed Layer (Kafka, Flink) ──→ Speed Views  ──→ (merge) ──→ Query
```

**Ưu điểm:** Accurate batch + low-latency speed views  
**Nhược điểm:** Maintain 2 codebases, complexity cao

### Kappa Architecture

```
Data Source ──→ Stream Layer (Kafka + Flink/Spark Streaming) ──→ Serving Layer
                    │
                    └── Reprocessing: replay Kafka topic với logic mới
```

**Ưu điểm:** 1 codebase, đơn giản hơn  
**Nhược điểm:** Streaming reprocessing phức tạp hơn batch

**Xu hướng 2024-2025:** Lakehouse + Streaming (Iceberg + Flink) đang dần thay thế cả hai.

---

## 5. Microservices cho Data Platform

### Data Contracts

Giao kèo chính thức giữa data producer và consumer:

```yaml
# data_contract.yaml
name: order_events
version: 2.1.0
owner: sales-team
schema:
  - name: order_id
    type: string
    required: true
  - name: amount
    type: decimal(12,2)
    required: true
  - name: created_at
    type: timestamp
    required: true
quality:
  freshness: < 5 minutes
  completeness: > 99.9%
  schema_validation: strict
```

---

## 6. Change Data Capture (CDC) — Debezium

### CDC là gì?

Capture **mọi thay đổi** (INSERT/UPDATE/DELETE) từ database và publish lên event stream.

```
PostgreSQL → Debezium → Kafka → (Flink/Spark Streaming) → DWH/Lake

Debezium đọc WAL (Write-Ahead Log) của DB:
- Không impact performance DB (log-based CDC)
- Low latency (<1 second)
- Exactly-once guarantee
```

### Setup Debezium với Docker

```yaml
# docker-compose.yml (Kafka + Debezium)
services:
  debezium:
    image: debezium/connect:2.5
    environment:
      BOOTSTRAP_SERVERS: kafka:9092
      GROUP_ID: 1
      CONFIG_STORAGE_TOPIC: debezium_configs
      OFFSET_STORAGE_TOPIC: debezium_offsets

# Register connector via REST API:
# POST http://debezium:8083/connectors
{
  "name": "postgres-connector",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "database.hostname": "postgres",
    "database.port": "5432",
    "database.user": "replicator",
    "database.dbname": "sales",
    "table.include.list": "public.orders,public.customers",
    "plugin.name": "pgoutput"
  }
}
```

---

## 7. Data Fabric

**Data Fabric** là kiến trúc thiết kế **tích hợp dữ liệu thông minh** — dùng metadata, AI/ML để tự động kết nối, quản lý và tối ưu hóa dữ liệu trong toàn tổ chức.

### Data Mesh vs Data Fabric

```
Data Mesh:    Con người và tổ chức — ai sở hữru gì?
              “Decentralize ownership vào các domains”

Data Fabric:  Công nghệ và hạ tầng — data di chuyển thế nào?
              “Tự động kết nối và tích hợp bằng metadata + AI”

Kết hợp: Data Mesh (ownership) + Data Fabric (technology) = Đủ bộ
```

### Các thành phần của Data Fabric

```
┌─────────────────────────────────────────────────┐
│              DATA FABRIC LAYER                    │
├─────────────────────────────────────────────────┤
│  Active Metadata Management (AI-driven discovery) │
│  Unified Data Catalog (know where all data lives)  │
│  Automated Data Integration (pipelines generated)  │
│  Knowledge Graph (relationships between datasets)  │
│  Orchestration (automated data delivery)           │
└─────────────────────────────────────────────────┘
            ↓                       ↓
  On-premise DBs            Cloud Data Lakes
  SaaS Applications         Data Warehouses
```

### Công cụ
- **IBM Cloud Pak for Data** — trị trưởng Data Fabric (enterprise)
- **Denodo** — Data virtualization layer
- **Informatica IDMC** — Intelligent Data Management Cloud

---

## 8. Metadata-first Architecture

> **Nguyên tắc**: Dữ liệu chỉ có giá trị khi được hiểu (có context, có mô tả). Metadata không phải là nhân sau — nó là nền tảng.

### 3 loại Metadata quan trọng

| Loại | Mô tả | Ví dụ |
|---|---|---|
| **Technical Metadata** | Schema, types, size, format | `orders.csv: 10M rows, 15 cols, updated daily` |
| **Business Metadata** | Ý nghĩa business, owner, SLA | `revenue = sum(amount) WHERE status='completed'` |
| **Operational Metadata** | Lineage, quality scores, run history | `Table X đến từ source Y, chạy lúc 6am` |

### Metadata-first trong thực tế

```yaml
# mỗi dataset cần có đầy đủ metadata này TRƯỚC khi viết pipeline

dataset:
  name: fct_daily_revenue
  owner: data-platform-team
  domain: finance
  description: "Doanh thu hàng ngày theo category và region"
  sla:
    freshness: daily by 7am
    completeness: "99.9%"
  schema:
    - name: report_date
      type: DATE
      description: "Ngày báo cáo"
    - name: revenue
      type: DECIMAL(12,2)
      description: "Tổng doanh thu (VND)"
      business_definition: "sum(amount) WHERE status IN ('completed', 'shipped')"
      pii: false
  lineage:
    sources:
      - raw.orders
      - staging.dim_products
    transformations: "stg_orders.sql → int_revenue.sql → fct_daily_revenue.sql"
  quality:
    expectations:
      - no_nulls: [report_date, revenue]
      - revenue > 0
      - no_duplicates: [report_date, category, region]
```

### Triển khai với DataHub

```python
import datahub.emitter.mce_builder as builder
from datahub.emitter.rest_emitter import DatahubRestEmitter

emitter = DatahubRestEmitter(gms_server="http://datahub:8080")

# Tự động emit metadata sau mỗi pipeline run

def emit_dataset_metadata(table_name: str, row_count: int, schema: dict):
    dataset_urn = builder.make_dataset_urn(
        platform="bigquery",
        name=f"project.dataset.{table_name}",
        env="PROD"
    )

    # Emit schema
    emitter.emit_mce(
        builder.make_dataset_schema_mce(
            dataset_urn=dataset_urn,
            schema_fields=schema
        )
    )

    # Emit custom properties (business metadata)
    emitter.emit_mce(
        builder.make_dataset_properties_mce(
            dataset_urn=dataset_urn,
            custom_properties={
                "row_count": str(row_count),
                "last_updated": datetime.utcnow().isoformat(),
                "owner": "data-platform-team",
                "sla_freshness": "daily"
            }
        )
    )
```

---

## ✅ Checklist

- [ ] Hiểu Data Mesh và 4 nguyên tắc cốt lõi
- [ ] Phân biệt Event-Driven vs Request-Response
- [ ] Hiểu Event Sourcing và lợi ích với DE
- [ ] So sánh CQRS với kiến trúc truyền thống
- [ ] Phân tích trade-off Lambda vs Kappa
- [ ] Setup CDC với Debezium
- [ ] Viết Data Contract cho ít nhất 1 use case
- [ ] Hiểu **Data Fabric** và phân biệt với Data Mesh
- [ ] Thiết kế **Metadata-first** cho dataset của mình
- [ ] Tích hợp metadata emission vào pipeline (DataHub/OpenMetadata)
