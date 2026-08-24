# 🤝 Leadership & Soft Skills for Senior Data Engineers

> Level: **Expert** | Áp dụng khi: Senior DE, Staff DE, Principal DE

---

## 📌 Tại sao Soft Skills quan trọng ở level này?

Ở Senior/Staff level, impact của bạn không còn giới hạn trong code bạn viết. **Bạn impact thông qua người khác** — qua documentation bạn viết, quyết định kiến trúc bạn đưa ra, mentoring bạn cung cấp.

> *"The best engineers I know are not the ones who write the best code, but the ones who make everyone around them more effective."*

---

## 1. Technical Documentation Writing

### Nguyên tắc viết doc tốt cho kỹ sư

**The C4 Framework cho Architecture Docs:**

```
Level 1 — Context:  Hệ thống này làm gì? Ai dùng? Interact với gì?
Level 2 — Container: Các thành phần chính (services, databases, pipelines)
Level 3 — Component: Bên trong mỗi container có gì?
Level 4 — Code:     Chi tiết implementation (chỉ khi cần thiết)
```

### README Template cho Data Pipeline

```markdown
# [Pipeline Name]

## Tóm tắt
[1-2 câu mô tả pipeline làm gì và tại sao nó tồn tại]

## Sơ đồ kiến trúc
[Diagram — luôn có diagram]

## Đầu vào (Sources)
| Source | Format | Frequency | Owner |
|--------|--------|-----------|-------|
| orders_db | PostgreSQL CDC | Real-time | Sales team |
| product_catalog | S3 Parquet | Daily | Product team |

## Đầu ra (Outputs)
| Destination | Format | Consumers |
|-------------|--------|-----------|
| BigQuery.mart.fact_orders | Parquet | BI team, Data Scientists |

## SLA & SLO
- Freshness: < 30 phút
- Completeness: > 99.9%
- On-call: #data-eng-oncall

## Cách chạy locally
```bash
docker-compose up -d
python pipeline.py --date 2024-01-15
```

## Troubleshooting
| Symptom | Likely Cause | Fix |
|---------|--------------|-----|
| DAG failed at task X | Source DB connection timeout | Check VPN, retry |
| Data freshness > 1h | Kafka consumer lag | Check consumer group offset |

## Changelog
- 2024-01 — v2.0: Migrate from batch to streaming
- 2023-06 — v1.0: Initial release
```

---

## 2. Architecture Decision Records (ADR)

ADR là văn bản ghi lại **quyết định kiến trúc quan trọng và lý do tại sao**.

### Tại sao cần ADR?

Không có ADR → 6 tháng sau team hỏi "Tại sao chúng ta dùng X thay vì Y?" → Không ai nhớ → Quyết định lại → Waste time, hoặc tệ hơn: đưa ra quyết định sai.

### ADR Template

```markdown
# ADR-001: Chọn Apache Iceberg thay vì Delta Lake làm Table Format

## Status
Accepted — 2024-03-15

## Context (Bối cảnh)
Chúng ta cần một table format cho data lake hỗ trợ ACID transactions,
time travel, và schema evolution. Hai lựa chọn chính là Delta Lake (Databricks)
và Apache Iceberg (open standard).

## Decision (Quyết định)
Chúng ta chọn **Apache Iceberg**.

## Alternatives Considered (Các lựa chọn đã xem xét)
- Delta Lake: Mature, tốt nhưng tightly coupled với Databricks ecosystem
- Hudi: Phức tạp hơn, ít adoption hơn
- Iceberg: Open standard, hỗ trợ bởi Spark, Flink, Trino, Snowflake, BigQuery

## Consequences (Hậu quả)
✅ Vendor-neutral — có thể dùng với bất kỳ engine nào
✅ Hỗ trợ partition evolution (Delta không có)
✅ Snowflake và BigQuery đều đọc được Iceberg native
⚠️ Ít tài liệu hơn Delta Lake
⚠️ Team cần học Iceberg-specific configurations
```

---

## 3. Mentoring Junior Engineers

### Framework: SBI Feedback

**Situation → Behavior → Impact**

```
❌ Bad feedback:
"Code của em không tốt"

✅ SBI feedback:
"Trong code review hôm qua (Situation),
anh thấy em đặt credentials trực tiếp trong source code (Behavior),
điều này có thể gây security breach nếu code được commit lên repo public (Impact).
Lần sau, hãy dùng environment variables hoặc Secrets Manager."
```

### Checklist cho Mentors

```
□ Giải thích "tại sao" trước khi giải thích "làm thế nào"
□ Cho mentee tự giải quyết vấn đề — hỗ trợ khi bị block quá 30 phút
□ Pair programming định kỳ (không phải chỉ khi có vấn đề)
□ Share failures của bạn — normalizes making mistakes
□ Review PRs với tone constructive, không phán xét
□ Suggest resources, không chỉ trả lời câu hỏi
□ Check-in 1-1 định kỳ (weekly hoặc bi-weekly)
```

### Onboarding Plan Template (30-60-90 days)

```
30 ngày đầu — Understand:
• Đọc toàn bộ documentation của team
• Shadow senior engineer trên production incidents
• Hoàn thành small tasks trong codebase quen thuộc
• Mục tiêu: Deploy 1 thay đổi nhỏ lên production

60 ngày — Contribute:
• Sở hữu 1 component hoặc pipeline hoàn chỉnh
• Participate in on-call rotation
• Pair với senior trên medium-complexity tasks
• Mục tiêu: Complete 1 project độc lập

90 ngày — Lead:
• Lead 1 project từ đầu đến cuối
• Bắt đầu review PRs của người khác
• Contribute vào technical decisions
• Mục tiêu: Mentor người mới hơn
```

---

## 4. Cross-Team Collaboration

### Làm việc với Data Scientists

```
Data Scientists cần từ Data Engineers:
├── Clean, reliable data (on time, correct schema)
├── Feature pipelines (pre-computed features từ raw data)
├── Training data exports (filtered, labeled datasets)
└── Model serving infrastructure (feature serving at inference time)

Data Engineers cần từ Data Scientists:
├── Clear data requirements (schema, freshness, volume)
├── Early notice về new features/experiments
├── Feedback về data quality issues
└── Help validate business logic trong transformations
```

### Làm việc với Software Engineers (Upstream)

```
Vấn đề thường gặp:
❌ SWE thay đổi schema database mà không notify DE
❌ SWE thêm new event type mà DE không biết để process

Giải pháp — Data Contracts:
• Mỗi upstream team ký "data contract" — cam kết về schema, SLA
• Breaking changes phải thông báo trước 2 tuần
• Staging environment để test trước khi production
• Automated schema validation (Protobuf, Avro Schema Registry)
```

---

## 5. Stakeholder Management

### Khi giải thích technical issues cho non-technical stakeholders

**Framework: Impact First**

```
❌ Technical explanation:
"Pipeline failed vì Kafka consumer lag quá lớn, offset reset không thành công,
và DLQ overflow khiến backpressure propagate lên toàn bộ DAG..."

✅ Impact-first:
"Dashboard doanh thu sẽ bị chậm khoảng 2 tiếng.
Chúng ta đang fix và sẽ update lúc 15:00.
Data cuối cùng sẽ chính xác — chỉ chậm, không mất.
Bạn cần action gì từ phía business không?"
```

### Presenting Technical Trade-offs

```markdown
## Đề xuất: Migrate sang Streaming Pipeline

### TL;DR
Thay thế batch ETL (3 giờ lag) bằng streaming (5 phút lag).
Chi phí tăng $2,000/tháng, development time ~6 tuần.

### Business Impact
- Dashboard real-time thay vì 3 giờ lag
- Phát hiện fraud nhanh hơn (estimated $50k/tháng savings)
- Cải thiện customer experience cho order tracking

### Trade-offs
| | Batch (hiện tại) | Streaming (đề xuất) |
|---|---|---|
| Data freshness | 3 giờ | 5 phút |
| Monthly cost | $3,000 | $5,000 |
| Complexity | Thấp | Cao hơn |
| Team expertise | Có sẵn | Cần training |

### Recommendation
Nếu real-time là priority → invest vào streaming.
Nếu cost là priority → optimize batch pipeline hiện tại.
```

---

## 6. Cost-Benefit Analysis cho Technical Decisions

### Template phân tích ROI

```python
# Tính ROI của một technical investment

investment = {
    "one_time_cost": 20_000,      # Development cost ($)
    "monthly_ongoing_cost": 2_000, # Infrastructure tăng thêm ($)
}

benefits = {
    "fraud_detection_savings": 50_000,  # Savings/tháng từ real-time fraud detection
    "engineer_time_saved": 5_000,       # Giảm manual work ($)
    "incident_reduction": 2_000,        # Giảm incidents ($)
}

monthly_benefit = sum(benefits.values())
monthly_net = monthly_benefit - investment["monthly_ongoing_cost"]
payback_months = investment["one_time_cost"] / monthly_net

print(f"Monthly net benefit: ${monthly_net:,.0f}")
print(f"Payback period: {payback_months:.1f} months")
print(f"12-month ROI: {(monthly_net * 12 - investment['one_time_cost']) / investment['one_time_cost'] * 100:.0f}%")
# Monthly net benefit: $55,000
# Payback period: 0.4 months
# 12-month ROI: 2,950%
```

---

## 7. Personal Effectiveness

### Deep Work cho Engineers

```
Protect your Deep Work blocks:
• Block 2-4 giờ liên tục trong calendar (không meeting)
• Turn off Slack notifications trong Deep Work hours
• Use "Office Hours" thay vì respond ngay lập tức
• Batch meetings vào buổi chiều, Deep Work vào buổi sáng

Ví dụ schedule:
09:00 - 12:00 → Deep Work (code, design, complex problems)
12:00 - 13:00 → Lunch
13:00 - 14:00 → Meetings, 1-1s
14:00 - 16:00 → Meetings, reviews, collaboration
16:00 - 17:00 → Code reviews, emails, wrap-up
```

### Technical Growth Strategy

```
30% time phân bổ cho growth:
├── 20% — Adjacent skills (nếu strong DE → học MLOps, Platform Engineering)
├── 5%  — Emerging tech (thử nghiệm, không nhất thiết production-ready)
└── 5%  — Teaching (blog, talks, mentoring — reinforces your own learning)

Stay current:
• Subscribe: Data Engineering Weekly, The Pragmatic Engineer
• Follow: Joe Reis, Zach Wilson, Adi Polak, Tristan Handy
• Conference talks: Data + AI Summit, Current (Confluent), dbt Coalesce
```

---

## ✅ Checklist

- [ ] Viết README hoàn chỉnh cho ít nhất 1 pipeline (dùng template)
- [ ] Tạo ADR cho 1 quyết định kiến trúc trong project của bạn
- [ ] Thực hiện code review với SBI feedback framework
- [ ] Tạo onboarding plan 30-60-90 cho 1 team member mới
- [ ] Present 1 technical trade-off cho non-technical stakeholder
- [ ] Tính ROI cho 1 technical investment đề xuất
- [ ] Setup Deep Work blocks trong calendar
- [ ] Define personal technical growth plan cho 6 tháng tới
