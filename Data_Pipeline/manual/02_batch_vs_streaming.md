# 📖 Batch vs Streaming Processing

## Batch Processing

```
Thu thập data → Tích lũy → Xử lý hàng loạt → Output
                 (1 giờ, 1 ngày)
```

- Xử lý **nhóm dữ liệu** tại thời điểm cố định (hàng giờ, hàng ngày)
- Độ trễ: phút → giờ
- Công cụ: **Apache Spark**, Python, SQL, dbt, Airflow

## Stream Processing

```
Event → Xử lý ngay lập tức → Output (real-time)
```

- Xử lý **từng event** khi nó xảy ra
- Độ trễ: milliseconds → giây
- Công cụ: **Apache Kafka**, Flink, Spark Streaming

## So sánh

| Tiêu chí | Batch | Streaming |
|----------|-------|-----------|
| Latency | Phút → Giờ | Ms → Giây |
| Data size | Lớn (GB-TB) | Nhỏ (per event) |
| Complexity | Đơn giản hơn | Phức tạp hơn |
| Error handling | Dễ (rerun batch) | Khó (event đã qua) |
| Use case | Report, Analytics | Fraud detection, Real-time dashboard |
| Công cụ | Spark, Airflow, dbt | Kafka, Flink |
| Cost | Thấp hơn | Cao hơn (luôn chạy) |

## Micro-batch (Hybrid)

```
Event → Buffer (vài giây) → Xử lý nhóm nhỏ → Output
```

- Trung gian giữa Batch và Streaming
- Spark Structured Streaming dùng cách này
- Latency: giây → phút

## Khi nào dùng cái nào?

| Dùng Batch | Dùng Streaming |
|-----------|---------------|
| Report hàng ngày/tuần | Real-time dashboard |
| Data warehouse ETL | Fraud detection |
| ML model training | IoT sensor data |
| Log analytics (daily) | Live notifications |
| Cost-effective | Time-critical |

---

> 📌 **Level 1-2**: Tập trung **Batch Processing** (Airflow + dbt)
> 📌 **Level 3**: Học thêm **Stream Processing** (Kafka + Flink)
