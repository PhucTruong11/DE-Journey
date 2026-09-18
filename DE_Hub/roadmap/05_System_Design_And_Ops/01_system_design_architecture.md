# 🧠 System Design & Advanced Architecture

> Level: **Expert** | Thời gian gợi ý: **Liên tục học**

---

## 📌 Tại sao cần System Design?

- Senior/Staff DE phải **thiết kế kiến trúc** data platform end-to-end
- Phỏng vấn level Senior+ luôn có **system design round**
- Đưa ra quyết định **trade-off** giữa các phương án

---

## 1. System Design cho Data Platform

### 1.1 Framework thiết kế

```
1. Clarify Requirements (Functional & Non-functional)
2. Estimate Scale (Data volume, throughput, latency)
3. High-Level Architecture
4. Deep Dive vào components
5. Trade-offs & Bottlenecks
```

### 1.2 Non-functional Requirements

| Requirement | Câu hỏi | Ví dụ |
|---|---|---|
| **Scale** | Bao nhiêu data/ngày? | 10GB/day vs 10TB/day |
| **Latency** | SLA bao nhiêu? | Real-time vs T+1 |
| **Availability** | Uptime bao nhiêu? | 99.9% vs 99.99% |
| **Consistency** | Strong vs eventual? | Financial vs analytics |
| **Durability** | Data có thể mất? | Zero loss vs best-effort |
| **Cost** | Budget? | Optimize cost vs performance |

### 1.3 Ví dụ: Thiết kế Real-time Analytics Platform

```
                    ┌──────────────┐
    Mobile App ────→│              │
    Web App   ────→│   API        │
    IoT       ────→│   Gateway    │
                    └──────┬───────┘
                           │
                    ┌──────┴───────┐
                    │    Kafka     │ ← Event streaming
                    └──┬───────┬──┘
                       │       │
              ┌────────┴─┐  ┌─┴────────┐
              │ Flink    │  │ Spark    │
              │(Real-time)│ │(Batch)   │
              └────┬─────┘  └─┬────────┘
                   │          │
              ┌────┴──────────┴────┐
              │   Data Lakehouse   │ (Delta Lake / S3)
              │  Bronze│Silver│Gold│
              └────────┬───────────┘
                       │
              ┌────────┴───────┐
              │  Query Engine  │ (Trino / BigQuery)
              └────────┬───────┘
                       │
              ┌────────┴───────┐
              │   BI / Apps    │ (Superset / Looker)
              └────────────────┘
```

---

## 2. Advanced Data Architectures

### 2.1 Data Mesh

| Principle | Mô tả |
|---|---|
| **Domain Ownership** | Mỗi team sở hữu data của domain mình |
| **Data as a Product** | Treat data như product (SLA, docs, quality) |
| **Self-serve Platform** | Platform team cung cấp infrastructure |
| **Federated Governance** | Standards chung, execution phân tán |

### 2.2 Event-Driven Architecture (EDA)

```
Event Producers → Event Bus (Kafka) → Event Consumers

Ưu điểm:
- Loose coupling giữa services
- Real-time reactivity
- Event sourcing (audit trail)
- Scalable independently

Patterns:
- Event Notification: "Order created" → trigger downstream
- Event-Carried State Transfer: Event chứa full data
- Event Sourcing: State = replay tất cả events
- CQRS: Tách read model và write model
```

### 2.3 Change Data Capture (CDC)

```
Source DB → Debezium → Kafka → Processing → Target

CDC Methods:
1. Log-based (Debezium) — đọc DB binlog/WAL, không impact performance
2. Trigger-based — DB trigger ghi changes, ảnh hưởng performance
3. Timestamp-based — query WHERE updated_at > last_sync
4. Diff-based — compare snapshots
```

### 2.4 Lambda vs Kappa Architecture

| | Lambda | Kappa |
|---|---|---|
| **Layers** | Batch + Speed + Serving | Stream only |
| **Complexity** | Cao (2 code paths) | Thấp (1 code path) |
| **Consistency** | Eventual | Eventual |
| **Reprocessing** | Batch layer | Replay from Kafka |
| **Trend** | Legacy | Hiện đại ↗️ |

---

## 3. Performance & Distributed Systems

### 3.1 Distributed Systems Fundamentals

| Concept | Mô tả |
|---|---|
| **Consensus** | Thuật toán đồng thuận: Raft, Paxos |
| **Replication** | Leader-follower, multi-leader, leaderless |
| **Partitioning** | Hash, Range, Consistent Hashing |
| **Distributed Transactions** | 2PC, Saga pattern |
| **Consistency Models** | Strong, Eventual, Causal |

### 3.2 Common Bottlenecks

| Bottleneck | Giải pháp |
|---|---|
| Slow queries | Index, partition, materialized views |
| Data skew | Salting keys, custom partitioner |
| Small files | Compaction, coalesce |
| Network | Locality, compression, broadcast |
| Memory | Spill to disk, increase partitions |
| Hot partitions | Re-partition, random prefix |

---

## 4. MLOps & Feature Engineering

### Feature Store

```python
# Feast (Feature Store)
from feast import FeatureStore

store = FeatureStore(repo_path="feature_repo/")

# Lấy features cho model training
training_df = store.get_historical_features(
    entity_df=entity_df,  # entities + timestamps
    features=[
        "customer_features:total_orders_30d",
        "customer_features:avg_order_value",
        "product_features:category",
    ],
).to_df()

# Online serving (low-latency)
features = store.get_online_features(
    features=["customer_features:total_orders_30d"],
    entity_rows=[{"customer_id": 1001}],
).to_dict()
```

---

## 5. Observability & Reliability

### SLA / SLO / SLI

| Term | Mô tả | Ví dụ |
|---|---|---|
| **SLI** | Metric đo lường | Pipeline completion rate |
| **SLO** | Mục tiêu nội bộ | 99.5% pipelines complete on time |
| **SLA** | Cam kết với customer | Data available by 8am daily |

### Monitoring Stack

```
Pipeline → Metrics (Prometheus) → Dashboard (Grafana) → Alert (PagerDuty)
           Logs (ELK/Loki)
           Traces (Jaeger)
```

### Quan trọng cần monitor:
- **Pipeline**: success/fail rate, duration, data volume
- **Data quality**: null rate, duplicate rate, freshness
- **Infrastructure**: CPU, memory, disk, network
- **Cost**: cloud spending per pipeline/team

---

## 6. Security

| Layer | Cần implement |
|---|---|
| **Network** | VPC, Private endpoints, VPN |
| **Authentication** | SSO, MFA, service accounts |
| **Authorization** | RBAC, column-level, row-level security |
| **Encryption** | At rest (AES-256), in transit (TLS) |
| **Secrets** | HashiCorp Vault, AWS Secrets Manager |
| **Audit** | Log mọi access, query history |
| **Data masking** | PII masking, tokenization |

---

## 7. Leadership & Soft Skills

| Skill | Tại sao quan trọng |
|---|---|
| **Technical Writing** | Architecture docs, ADRs, runbooks |
| **Mentoring** | Phát triển team, code reviews |
| **Stakeholder Management** | Communicate với business, product |
| **Cost-Benefit Analysis** | Justify technology choices |
| **Incident Management** | Lead postmortems, blameless culture |
| **Architecture Decision Records** | Document why, not just what |

### ADR Template

```markdown
# ADR-001: Choose Delta Lake over Iceberg

## Status: Accepted
## Date: 2024-01-15

## Context
We need an open table format for our data lakehouse.

## Decision
We chose Delta Lake because:
- Better Spark integration (our primary engine)
- Larger community and documentation
- Databricks support (our platform)

## Consequences
- Lock-in to Spark ecosystem
- May need to re-evaluate when Iceberg matures
```

---

## ✅ Checklist

- [ ] System Design framework cho data systems
- [ ] Thiết kế data platform end-to-end
- [ ] Hiểu Data Mesh, EDA, CDC, CQRS
- [ ] Lambda vs Kappa Architecture
- [ ] Distributed systems fundamentals
- [ ] Performance bottlenecks & solutions
- [ ] Feature Store (Feast)
- [ ] SLA/SLO/SLI cho data systems
- [ ] Monitoring stack (Prometheus + Grafana)
- [ ] Security: RBAC, encryption, secrets
- [ ] Technical writing (ADRs, runbooks)
