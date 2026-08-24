# 📡 Stream Processing — Kafka & Flink

> Level: **Advanced** | Thời gian gợi ý: **3–4 tuần**

---

## 📌 Tại sao cần Stream Processing?

- Batch processing có **latency cao** (giờ → ngày)
- Nhiều use case cần **real-time**: fraud detection, live dashboards, recommendations
- Kafka là **messaging backbone** của hầu hết data platform hiện đại

---

## 1. Apache Kafka

### 1.1 Kiến trúc

```
Producers ──→ [Kafka Cluster] ──→ Consumers
                    │
              ┌─────┴─────┐
              │   Broker   │  (Server)
              │  ┌───────┐ │
              │  │Topic A │ │  ← Logical channel
              │  │ P0 P1  │ │  ← Partitions
              │  │Topic B │ │
              │  │ P0 P1  │ │
              │  └───────┘ │
              └────────────┘
```

| Concept | Mô tả |
|---|---|
| **Broker** | Kafka server, lưu trữ và serve messages |
| **Topic** | Logical channel (như table trong DB) |
| **Partition** | Chia topic thành parts → parallelism |
| **Offset** | Vị trí message trong partition (auto-increment) |
| **Producer** | Gửi messages vào topic |
| **Consumer** | Đọc messages từ topic |
| **Consumer Group** | Nhóm consumers chia nhau đọc partitions |
| **Replication** | Copy data giữa brokers (fault tolerance) |

### 1.2 Producer

```python
from kafka import KafkaProducer
import json

producer = KafkaProducer(
    bootstrap_servers=["localhost:9092"],
    value_serializer=lambda v: json.dumps(v).encode("utf-8"),
    key_serializer=lambda k: k.encode("utf-8"),
    acks="all",          # Đợi tất cả replicas confirm
    retries=3,
    linger_ms=10,        # Batch messages 10ms
    batch_size=32768,    # 32KB batch
)

# Gửi message
for order in orders:
    producer.send(
        topic="orders",
        key=str(order["customer_id"]),  # Key → quyết định partition
        value=order
    )

producer.flush()
producer.close()
```

### 1.3 Consumer

```python
from kafka import KafkaConsumer
import json

consumer = KafkaConsumer(
    "orders",
    bootstrap_servers=["localhost:9092"],
    group_id="order-processor",
    value_deserializer=lambda v: json.loads(v.decode("utf-8")),
    auto_offset_reset="earliest",  # Đọc từ đầu nếu chưa có offset
    enable_auto_commit=False,      # Manual commit
    max_poll_records=500,
)

for message in consumer:
    order = message.value
    partition = message.partition
    offset = message.offset

    try:
        process_order(order)
        consumer.commit()  # Commit sau khi xử lý thành công
    except Exception as e:
        handle_error(e, message)
```

### 1.4 Kafka Connect

Pre-built connectors để kết nối Kafka với external systems:

```json
// Source Connector: PostgreSQL → Kafka
{
    "name": "postgres-source",
    "config": {
        "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
        "database.hostname": "postgres",
        "database.port": "5432",
        "database.user": "debezium",
        "database.password": "password",
        "database.dbname": "ecommerce",
        "table.include.list": "public.orders,public.customers",
        "topic.prefix": "cdc"
    }
}

// Sink Connector: Kafka → S3
{
    "name": "s3-sink",
    "config": {
        "connector.class": "io.confluent.connect.s3.S3SinkConnector",
        "s3.bucket.name": "data-lake",
        "topics": "orders",
        "format.class": "io.confluent.connect.s3.format.parquet.ParquetFormat",
        "flush.size": 10000,
        "rotate.interval.ms": 3600000
    }
}
```

### 1.5 Schema Registry

```python
# Avro schema cho data consistency
from confluent_kafka.schema_registry import SchemaRegistryClient
from confluent_kafka.schema_registry.avro import AvroSerializer

schema_str = """
{
    "type": "record",
    "name": "Order",
    "fields": [
        {"name": "order_id", "type": "int"},
        {"name": "customer_id", "type": "int"},
        {"name": "amount", "type": "double"},
        {"name": "created_at", "type": "string"}
    ]
}
"""
# Schema Registry đảm bảo producers và consumers dùng cùng schema
# Hỗ trợ schema evolution (thêm field, backward/forward compatibility)
```

---

## 2. Stream Processing Frameworks

### 2.1 Spark Structured Streaming

```python
from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = SparkSession.builder \
    .appName("StreamingOrders") \
    .getOrCreate()

# Đọc từ Kafka
orders_stream = spark.readStream \
    .format("kafka") \
    .option("kafka.bootstrap.servers", "localhost:9092") \
    .option("subscribe", "orders") \
    .option("startingOffsets", "latest") \
    .load()

# Parse JSON
parsed = orders_stream \
    .select(F.from_json(
        F.col("value").cast("string"),
        order_schema
    ).alias("data")) \
    .select("data.*")

# Aggregation với window
windowed = parsed \
    .withWatermark("event_time", "10 minutes") \
    .groupBy(
        F.window("event_time", "5 minutes"),
        "category"
    ).agg(
        F.count("*").alias("order_count"),
        F.sum("amount").alias("total_revenue")
    )

# Write output
query = windowed.writeStream \
    .outputMode("update") \
    .format("console") \
    .option("checkpointLocation", "/checkpoints/orders") \
    .trigger(processingTime="1 minute") \
    .start()

query.awaitTermination()
```

### 2.2 Apache Flink (Giới thiệu)

```python
# PyFlink
from pyflink.datastream import StreamExecutionEnvironment
from pyflink.table import StreamTableEnvironment

env = StreamExecutionEnvironment.get_execution_environment()
t_env = StreamTableEnvironment.create(env)

# SQL-based streaming
t_env.execute_sql("""
    CREATE TABLE orders (
        order_id INT,
        amount DECIMAL(12,2),
        event_time TIMESTAMP(3),
        WATERMARK FOR event_time AS event_time - INTERVAL '5' SECOND
    ) WITH (
        'connector' = 'kafka',
        'topic' = 'orders',
        'properties.bootstrap.servers' = 'localhost:9092',
        'format' = 'json'
    )
""")

# Windowed aggregation
t_env.execute_sql("""
    SELECT
        TUMBLE_START(event_time, INTERVAL '5' MINUTE) AS window_start,
        COUNT(*) AS order_count,
        SUM(amount) AS total_revenue
    FROM orders
    GROUP BY TUMBLE(event_time, INTERVAL '5' MINUTE)
""")
```

---

## 3. Windowing

| Window Type | Mô tả | Use case |
|---|---|---|
| **Tumbling** | Fixed-size, non-overlapping | Aggregate mỗi 5 phút |
| **Sliding** | Fixed-size, overlapping | Moving average mỗi 1 phút, window 5 phút |
| **Session** | Dynamic, gap-based | User session activity |

### Watermark & Late Data
```
Watermark = event_time - allowed_lateness

Event Time:  1:00  1:01  1:02  [gap]  1:05  1:01(late!)
Watermark:   0:55  0:56  0:57         1:00  → dropped (quá muộn)

# Cấu hình watermark
.withWatermark("event_time", "10 minutes")
# → Chấp nhận data muộn tối đa 10 phút
```

---

## 4. Delivery Semantics

| Semantic | Mô tả | Trade-off |
|---|---|---|
| **At-most-once** | Message có thể mất | Fastest, acceptable data loss |
| **At-least-once** | Message không mất nhưng có thể duplicate | Cần deduplication |
| **Exactly-once** | Mỗi message xử lý đúng 1 lần | Slowest, most complex |

**Exactly-once trong Kafka:**
- Producer: `enable.idempotence=true`
- Consumer: Manual commit + idempotent processing
- Kafka Streams: Built-in exactly-once

---

## 5. Kafka Setup (Docker Compose)

```yaml
# docker-compose.yml
services:
  zookeeper:
    image: confluentinc/cp-zookeeper:7.5.0
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181
  
  kafka:
    image: confluentinc/cp-kafka:7.5.0
    depends_on: [zookeeper]
    ports: ["9092:9092"]
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092
      KAFKA_AUTO_CREATE_TOPICS_ENABLE: "true"
  
  schema-registry:
    image: confluentinc/cp-schema-registry:7.5.0
    depends_on: [kafka]
    ports: ["8081:8081"]
    environment:
      SCHEMA_REGISTRY_KAFKASTORE_BOOTSTRAP_SERVERS: kafka:9092

  kafka-ui:
    image: provectuslabs/kafka-ui:latest
    ports: ["8080:8080"]
    environment:
      KAFKA_CLUSTERS_0_BOOTSTRAPSERVERS: kafka:9092
```

---

## 6. Messaging Systems Ecosystem

> **Đây là bức tranh toàn cảnh** — Kafka không phải là giải pháp duy nhất. Hiểu khi nào dùng công cụ nào là kỹ năng của Senior DE.

### 6.1 Messages vs Streams

```
Message (Point-to-Point):
  Producer ──→ Queue ──→ Consumer (một người nhận)
  Mỗi message chỉ được xử lý một lần rồi biến mất

Stream (Pub/Sub / Log):
  Producer ──→ Topic/Stream ──→ Consumer A
                             └──→ Consumer B
                             └──→ Consumer C
  Mỗi subscriber đọc độc lập, data được retain theo thời gian
```

### 6.2 Async vs Sync Communication

```
Sync (HTTP/gRPC):
  ServiceA ──[request]──→ ServiceB ──[response]──→ ServiceA
  ServiceA phải đợi ServiceB trả lời
  → Tight coupling, ServiceB down = ServiceA bị block

Async (Message Queue):
  ServiceA ──[message]──→ Queue ──[lấy khi sẵn]──→ ServiceB
  ServiceA tiếp tục làm việc, không cần đợi
  → Loose coupling, ServiceB down không ảnh hưởng ServiceA
```

### 6.3 RabbitMQ — Message Queue cho Microservices

```python
import pika
import json

# ─── Publisher (Producer) ────────────────────────────────────
def publish_task(task_data: dict):
    connection = pika.BlockingConnection(
        pika.ConnectionParameters('localhost')
    )
    channel = connection.channel()

    # Declare queue (tự động tạo nếu chưa có)
    channel.queue_declare(
        queue='data_processing_tasks',
        durable=True  # Queue survive broker restart
    )

    channel.basic_publish(
        exchange='',
        routing_key='data_processing_tasks',
        body=json.dumps(task_data),
        properties=pika.BasicProperties(
            delivery_mode=2,  # Persistent message
        )
    )
    connection.close()

# ─── Worker (Consumer) ────────────────────────────────────────
def start_worker():
    connection = pika.BlockingConnection(
        pika.ConnectionParameters('localhost')
    )
    channel = connection.channel()
    channel.queue_declare(queue='data_processing_tasks', durable=True)

    # Chỉ lấy 1 task cùng lúc (không overload)
    channel.basic_qos(prefetch_count=1)

    def callback(ch, method, properties, body):
        task = json.loads(body)
        try:
            process_task(task)
            ch.basic_ack(delivery_tag=method.delivery_tag)  # Task done
        except Exception as e:
            ch.basic_nack(delivery_tag=method.delivery_tag)  # Retry

    channel.basic_consume(queue='data_processing_tasks', on_message_callback=callback)
    channel.start_consuming()
```

### 6.4 AWS SQS — Managed Queue trên AWS

```python
import boto3
import json

sqs = boto3.client('sqs', region_name='us-east-1')
QUEUE_URL = 'https://sqs.us-east-1.amazonaws.com/123456789/my-data-queue'

# Gửi message
def send_message(data: dict):
    sqs.send_message(
        QueueUrl=QUEUE_URL,
        MessageBody=json.dumps(data),
        MessageAttributes={
            'Source': {'DataType': 'String', 'StringValue': 'pipeline-v2'},
            'Priority': {'DataType': 'Number', 'StringValue': '1'}
        }
    )

# Đọc và xử lý messages
def process_messages():
    while True:
        response = sqs.receive_message(
            QueueUrl=QUEUE_URL,
            MaxNumberOfMessages=10,       # Tối đa 10 messages mỗi lần
            WaitTimeSeconds=20,           # Long polling (giảm cost)
            VisibilityTimeout=300         # 5 phút xử lý
        )

        for msg in response.get('Messages', []):
            data = json.loads(msg['Body'])
            try:
                process_data(data)
                # Xóa message sau khi xử lý thành công
                sqs.delete_message(
                    QueueUrl=QUEUE_URL,
                    ReceiptHandle=msg['ReceiptHandle']
                )
            except Exception as e:
                # Không xóa → SQS sẽ retry sau VisibilityTimeout
                print(f"Failed: {e}")

# Dead Letter Queue (DLQ) — messages xử lý fail nhiều lần
# Terraform:
# resource "aws_sqs_queue" "dlq" { name = "my-data-queue-dlq" }
# resource "aws_sqs_queue" "main" {
#   redrive_policy = jsonencode({
#     deadLetterTargetArn = aws_sqs_queue.dlq.arn
#     maxReceiveCount     = 3  # Sau 3 lần fail → vào DLQ
#   })
# }
```

### 6.5 AWS SNS — Fan-out Notifications

```python
sns = boto3.client('sns', region_name='us-east-1')
TOPIC_ARN = 'arn:aws:sns:us-east-1:123456789:data-events'

# Publish event
def publish_event(event_type: str, payload: dict):
    sns.publish(
        TopicArn=TOPIC_ARN,
        Subject=event_type,
        Message=json.dumps(payload),
        MessageAttributes={
            'EventType': {'DataType': 'String', 'StringValue': event_type}
        }
    )

# Nhận sé fan-out: 1 event đến nhiều subscribers
# SNS Topic ──→ SQS Queue A (pipeline worker)
#            ──→ SQS Queue B (notification service)
#            ──→ Lambda (real-time analytics)
#            ──→ Email / SMS
```

### 6.6 So sánh: Kafka vs RabbitMQ vs SQS

| Tiêu chí | Apache Kafka | RabbitMQ | AWS SQS |
|---|---|---|---|
| **Loại** | Distributed Log / Stream | Message Queue | Managed Queue (AWS) |
| **Retention** | Lưu lâu dài (configurable) | Xóa sau khi consume | Tối đa 14 ngày |
| **Throughput** | Rất cao (millions msg/s) | Trung bình | Cao (managed) |
| **Replay** | Có (có thể đọc lại) | Không | Không |
| **Setup** | Phức tạp (cluster) | Đơn giản | Zero ops (managed) |
| **Dùng cho** | Real-time streaming, Data platform | Microservice tasks, RPC | AWS ecosystem tasks |
| **Phù hợp** | DE, high-throughput | Dev/Ops, microservices | AWS-native apps |

---

## ✅ Checklist

- [ ] Hiểu Kafka: Topic, Partition, Offset, Consumer Group
- [ ] Viết Producer và Consumer bằng Python
- [ ] Hiểu Kafka Connect (Source & Sink)
- [ ] Hiểu Schema Registry và Avro
- [ ] Spark Structured Streaming cơ bản
- [ ] Biết Apache Flink overview
- [ ] Hiểu Windowing: Tumbling, Sliding, Session
- [ ] Hiểu Watermark và late data handling
- [ ] Hiểu delivery semantics (at-most-once, at-least-once, exactly-once)
- [ ] Hiểu **Messages vs Streams** và **Async vs Sync**
- [ ] Viết RabbitMQ Publisher + Consumer
- [ ] Sử dụng **AWS SQS** gửi và nhận message
- [ ] Hiểu **SNS fan-out** pattern
- [ ] Biết khi nào dùng Kafka vs RabbitMQ vs SQS
