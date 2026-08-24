# ☁️ Cloud Computing cho Data Engineering

> Level: **Intermediate** | Thời gian gợi ý: **3–4 tuần** | Chọn **1 cloud** để focus

---

## 📌 Tại sao cần Cloud?

- **90%+ data infrastructure** hiện đại chạy trên cloud
- Scalability, pay-as-you-go, managed services
- Phỏng vấn DE luôn yêu cầu kinh nghiệm cloud
- Free tier đủ để học và thực hành

---

## 1. Chọn Cloud nào?

| Cloud | Thị phần | Điểm mạnh DE | Khuyên |
|---|---|---|---|
| **AWS** | #1 (31%) | Ecosystem lớn nhất, nhiều job nhất | ✅ An toàn nhất |
| **GCP** | #3 (12%) | BigQuery, Dataflow xuất sắc | ✅ Tốt cho data/ML |
| **Azure** | #2 (24%) | Enterprise, Microsoft ecosystem | Tốt nếu công ty dùng |

> **Lời khuyên:** Học 1 cloud thật sâu. Concepts tương tự nhau, chuyển đổi không khó.

---

## 2. AWS — Các services quan trọng cho DE

### Storage
| Service | Mục đích | Khi nào dùng |
|---|---|---|
| **S3** | Object storage | Data lake, raw/processed data, backups |
| **EBS** | Block storage | Attached to EC2 |
| **EFS** | File storage | Shared filesystem |

```python
# S3 với boto3
import boto3

s3 = boto3.client("s3")

# Upload
s3.upload_file("local_data.parquet", "my-data-lake", "raw/2024/01/data.parquet")

# Download
s3.download_file("my-data-lake", "raw/2024/01/data.parquet", "local.parquet")

# List objects
response = s3.list_objects_v2(Bucket="my-data-lake", Prefix="raw/2024/")
for obj in response.get("Contents", []):
    print(obj["Key"], obj["Size"])

# Read directly with pandas
import pandas as pd
df = pd.read_parquet("s3://my-data-lake/processed/sales.parquet")
```

**S3 Best Practices:**
- Dùng **Parquet** format (columnar, compressed)
- Tổ chức theo **partition**: `s3://bucket/table/year=2024/month=01/`
- Dùng **lifecycle policies** cho data retention
- Enable **versioning** cho critical data

### Compute
| Service | Mục đích |
|---|---|
| **EC2** | Virtual machines |
| **Lambda** | Serverless functions (event-driven) |
| **ECS / EKS** | Container orchestration |
| **EMR** | Managed Spark/Hadoop |

### Database & Analytics
| Service | Mục đích |
|---|---|
| **RDS** | Managed PostgreSQL/MySQL |
| **Redshift** | Data Warehouse |
| **DynamoDB** | NoSQL (key-value) |
| **Athena** | Query S3 bằng SQL (serverless) |
| **Glue** | ETL service + Data Catalog |

### Integration & Messaging
| Service | Mục đích |
|---|---|
| **SQS** | Message queue |
| **SNS** | Notifications |
| **Kinesis** | Real-time streaming |
| **EventBridge** | Event bus |

### Security & Management
| Service | Mục đích |
|---|---|
| **IAM** | Users, roles, permissions |
| **CloudWatch** | Monitoring, logging |
| **Secrets Manager** | Store credentials |
| **VPC** | Network isolation |

---

## 3. GCP — Các services quan trọng cho DE

| Category | Service | Tương đương AWS |
|---|---|---|
| **Storage** | Cloud Storage (GCS) | S3 |
| **Data Warehouse** | BigQuery | Redshift |
| **Batch ETL** | Dataflow (Apache Beam) | Glue / EMR |
| **Orchestration** | Cloud Composer | Managed Airflow |
| **Streaming** | Pub/Sub | Kinesis / SQS |
| **Serverless** | Cloud Functions | Lambda |
| **Compute** | Compute Engine | EC2 |
| **Container** | GKE | EKS |
| **Catalog** | Data Catalog | Glue Catalog |

### BigQuery Essentials

```sql
-- Tạo dataset
CREATE SCHEMA `project_id.analytics`;

-- External table (query trực tiếp từ GCS)
CREATE EXTERNAL TABLE `project.dataset.external_events`
OPTIONS (
    format = 'PARQUET',
    uris = ['gs://bucket/events/*.parquet']
);

-- Partitioned + Clustered table (tối ưu cost & performance)
CREATE TABLE `project.dataset.events`
PARTITION BY DATE(event_timestamp)
CLUSTER BY user_id, event_type
AS SELECT * FROM `project.dataset.external_events`;

-- Query with cost control
SELECT event_type, COUNT(*) as cnt
FROM `project.dataset.events`
WHERE DATE(event_timestamp) = '2024-01-15'  -- Chỉ scan 1 partition
GROUP BY event_type;
```

---

## 4. IAM — Security cơ bản

### Principle of Least Privilege
- Chỉ cấp quyền **tối thiểu cần thiết**
- Dùng **roles** thay vì gán permission trực tiếp cho users
- **KHÔNG BAO GIỜ** dùng root account cho daily work

```
IAM User → IAM Role → IAM Policy (permissions)

Policy example (AWS):
{
    "Effect": "Allow",
    "Action": ["s3:GetObject", "s3:PutObject"],
    "Resource": "arn:aws:s3:::my-data-lake/*"
}
```

---

## 5. Serverless Options cho Data Engineering

> **Serverless** = không cần quản lý server. Bạn chỉ viết code/query, cloud tự động scale và bạn trả tiền theo lượng dùng thực tế.

### So sánh Serverless vs Traditional

| Tiêu chí | Traditional (EC2/VM) | Serverless |
|---|---|---|
| **Quản lý** | Cần patch OS, scale thủ công | Managed hoàn toàn |
| **Chi phí** | Trả cả khi idle | Chỉ trả khi dùng |
| **Scale** | Cần cấu hình Auto Scaling | Tự động scale to 0 |
| **Cold Start** | Không có | Có thể có (~100-500ms) |
| **Phù hợp** | Long-running workloads | Event-driven, sporadic |

### 5.1 AWS Lambda — Serverless Functions

```python
# lambda_function.py — xử lý sự kiện S3 mới
import json
import boto3
import pandas as pd
from io import BytesIO

def lambda_handler(event, context):
    """Trigger khi file Parquet mới được upload vào S3."""
    s3 = boto3.client('s3')
    glue = boto3.client('glue')

    # Parse S3 event
    for record in event['Records']:
        bucket = record['s3']['bucket']['name']
        key = record['s3']['object']['key']

        # Đọc file mới
        obj = s3.get_object(Bucket=bucket, Key=key)
        df = pd.read_parquet(BytesIO(obj['Body'].read()))

        # Basic validation
        if len(df) == 0:
            raise ValueError(f"Empty file: {key}")

        # Trigger Glue job để xử lý
        glue.start_job_run(
            JobName='daily-etl-job',
            Arguments={'--input_path': f's3://{bucket}/{key}'}
        )

    return {'statusCode': 200, 'body': 'Processed'}
```

```yaml
# Terraform — Lambda + S3 trigger
resource "aws_lambda_function" "s3_trigger" {
  filename         = "lambda.zip"
  function_name    = "process-new-data"
  handler          = "lambda_function.lambda_handler"
  runtime          = "python3.12"
  timeout          = 300  # 5 phút max
  memory_size      = 512  # MB

  environment {
    variables = {
      GLUE_JOB_NAME = "daily-etl-job"
    }
  }
}

resource "aws_s3_bucket_notification" "trigger" {
  bucket = aws_s3_bucket.raw_data.id
  lambda_function {
    lambda_function_arn = aws_lambda_function.s3_trigger.arn
    events              = ["s3:ObjectCreated:*"]
    filter_prefix       = "raw/"
    filter_suffix       = ".parquet"
  }
}
```

### 5.2 AWS Glue — Serverless ETL

```python
# Glue Job Script (chạy trên managed Spark)
import sys
from awsglue.context import GlueContext
from awsglue.job import Job
from pyspark.context import SparkContext

sc = SparkContext()
glueContext = GlueContext(sc)
spark = glueContext.spark_session
job = Job(glueContext)

# Đọc từ S3
df = glueContext.create_dynamic_frame.from_options(
    format_options={"withHeader": True},
    connection_type="s3",
    format="parquet",
    connection_options={"paths": ["s3://my-bucket/raw/orders/"]},
    transformation_ctx="datasource"
)

# Transform
df_clean = df.filter(lambda x: x["amount"] > 0)

# Ghi ra S3 (partitioned)
glueContext.write_dynamic_frame.from_options(
    frame=df_clean,
    connection_type="s3",
    format="parquet",
    connection_options={
        "path": "s3://my-bucket/processed/orders/",
        "partitionKeys": ["year", "month"]
    }
)
job.commit()
```

### 5.3 AWS Athena & BigQuery — Serverless SQL

```sql
-- Athena: Query trực tiếp trên S3, không cần cluster
SELECT
    date_trunc('month', order_date) AS month,
    category,
    SUM(amount) AS revenue
FROM "my_database"."orders"  -- Table này chỉ là metadata trỏ tới S3
WHERE year = '2024'
  AND month BETWEEN '01' AND '03'
GROUP BY 1, 2
ORDER BY 1, 3 DESC;
-- Chỉ scan các partition cần thiết — tiết kiệm cost!
-- Chi phí: $5 / TB data scanned
```

### 5.4 GCP Cloud Run — Containerized Serverless

```dockerfile
# Dockerfile — containerize pipeline script
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY pipeline.py .
CMD ["python", "pipeline.py"]
```

```bash
# Deploy lên Cloud Run (chạy theo schedule)
gcloud run deploy my-pipeline \
    --image gcr.io/project/pipeline:latest \
    --region asia-southeast1 \
    --no-allow-unauthenticated

# Schedule chạy mỗi 6am
gcloud scheduler jobs create http daily-pipeline \
    --schedule="0 6 * * *" \
    --uri="https://my-pipeline.run.app/run" \
    --oidc-service-account-email=pipeline-sa@project.iam.gserviceaccount.com
```

### Khi nào dùng Serverless?

| Use Case | Giải pháp Serverless |
|---|---|
| Xử lý file mới upload | AWS Lambda |
| ETL nhỏ, không thường xuyên | AWS Glue, Cloud Run |
| Ad-hoc SQL trên Data Lake | AWS Athena, BigQuery |
| API endpoint có dữ liệu | Lambda + API Gateway |
| Batch job hàng ngày | Cloud Run + Cloud Scheduler |

---

## 6. Cost Optimization

| Tip | Mô tả |
|---|---|
| **Dùng free tier** | AWS: 12 tháng free. GCP: $300 credit |
| **Tắt resources khi không dùng** | Stop EC2, pause Redshift |
| **Partition data** | Giảm data scanned (BigQuery, Athena) |
| **Spot/Preemptible instances** | Giảm 60-90% compute cost |
| **Data lifecycle** | Move old data sang cold storage (S3 Glacier) |
| **Set billing alerts** | Alert khi chi phí vượt ngưỡng |
| **Right-sizing** | Chọn instance size phù hợp |

---

## ✅ Checklist

- [ ] Chọn 1 cloud và tạo account (AWS/GCP/Azure)
- [ ] Hiểu và sử dụng Object Storage (S3/GCS)
- [ ] Tổ chức data lake trên cloud (partitioning)
- [ ] Sử dụng managed database (RDS/Cloud SQL)
- [ ] Thử cloud DWH (BigQuery/Redshift) — query, partition, cluster
- [ ] Hiểu IAM: users, roles, policies
- [ ] Setup billing alerts
- [ ] Hiểu **serverless** (Lambda/Cloud Functions) — tạo 1 Lambda trigger từ S3
- [ ] Thử **serverless ETL**: Glue Job hoặc Cloud Run
- [ ] Chạy query trại data lake với **Athena** hoặc **BigQuery**
- [ ] Biết các services cho streaming, messaging
