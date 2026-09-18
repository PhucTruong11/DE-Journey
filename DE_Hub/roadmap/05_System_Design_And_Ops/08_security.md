# 🔐 Security for Data Engineering

> Level: **Expert** | Prerequisites: Cloud, Linux, Networking

---

## 📌 Tại sao Security quan trọng với Data Engineer?

Data Engineers **có quyền truy cập vào toàn bộ dữ liệu** của tổ chức — bao gồm PII (Personally Identifiable Information), financial data, và health records. Một breach có thể gây thiệt hại hàng triệu đô và vi phạm pháp luật (GDPR, CCPA, HIPAA, EU AI Act).

---

## 0. Authentication vs Authorization — Nền tảng Security

> Đây là khái niệm căn bản nhất — nhiều DE nhầm lẫn giữa hai.

| Khái niệm | Câu hỏi | Ví dụ |
|---|---|---|
| **Authentication (AuthN)** | "Bạn là ai?" | Đăng nhập bằng password, SSO, MFA |
| **Authorization (AuthZ)** | "Bạn được làm gì?" | RBAC, IAM policies, Row-Level Security |

```
Flow thường gặp:

User ──[credentials]──→ Identity Provider ──[token]──→ App
                         (AuthN: xác thực người dùng)

App ──[token]──→ Authorization Service ──[allow/deny]──→ Resource
               (AuthZ: kiểm tra quyền)

Ví dụ Data Platform:
- AuthN: Google SSO để login vào Airflow/DataHub
- AuthZ: RBAC IAM để quyết định ai xem được BigQuery table nào
```

### OAuth 2.0 / OIDC cho Service-to-Service

```python
# Service account auth (GCP)
from google.oauth2 import service_account
from google.cloud import bigquery

# Dùng Service Account thay vì hardcode credentials
credentials = service_account.Credentials.from_service_account_file(
    '/secrets/bq-service-account.json',
    scopes=['https://www.googleapis.com/auth/bigquery']
)
client = bigquery.Client(credentials=credentials, project='my-project')

# AWS: dùng IAM Role (không bao giờ dùng IAM User keys trong code)
# boto3 tự động lấy credentials từ Instance Role / ECS Task Role
import boto3
s3 = boto3.client('s3')  # credentials tự động từ environment
```

---

## 1. Encryption

### Encryption at Rest

```python
# AWS S3 — Server-Side Encryption
import boto3

s3 = boto3.client('s3')

# Upload với SSE-S3 (AWS managed key)
s3.put_object(
    Bucket='my-data-lake',
    Key='sensitive/data.parquet',
    Body=data,
    ServerSideEncryption='AES256'
)

# Upload với SSE-KMS (customer managed key)
s3.put_object(
    Bucket='my-data-lake',
    Key='sensitive/data.parquet',
    Body=data,
    ServerSideEncryption='aws:kms',
    SSEKMSKeyId='arn:aws:kms:us-east-1:123456789:key/abc-123'
)

# Terraform — enforce encryption tại bucket level
resource "aws_s3_bucket_server_side_encryption_configuration" "example" {
  bucket = aws_s3_bucket.data_lake.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "aws:kms"
      kms_master_key_id = aws_kms_key.data_key.arn
    }
  }
}
```

### Encryption in Transit

```python
# PostgreSQL — require SSL
psycopg2.connect(
    host="db.example.com",
    database="analytics",
    user="de_user",
    password="...",
    sslmode="require"  # require | verify-ca | verify-full
)

# Spark — enable SSL cho shuffle
spark.conf.set("spark.authenticate", True)
spark.conf.set("spark.network.crypto.enabled", True)
spark.conf.set("spark.ssl.enabled", True)
```

---

## 2. Role-Based Access Control (RBAC)

### Nguyên tắc Least Privilege

> Mỗi user/service chỉ có **đúng những quyền cần thiết để làm việc** — không hơn.

### PostgreSQL RBAC

```sql
-- Tạo roles
CREATE ROLE data_reader;
CREATE ROLE data_writer;
CREATE ROLE data_admin;

-- Grant permissions cho roles
GRANT SELECT ON ALL TABLES IN SCHEMA public TO data_reader;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO data_writer;
GRANT ALL ON SCHEMA public TO data_admin;

-- Tạo users và assign roles
CREATE USER analyst_john WITH PASSWORD '...';
GRANT data_reader TO analyst_john;

CREATE USER etl_service WITH PASSWORD '...';
GRANT data_writer TO etl_service;

-- Revoke
REVOKE data_writer FROM etl_service;

-- Row-Level Security
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY orders_by_region ON orders
    USING (region = current_setting('app.current_region'));
-- Mỗi user chỉ thấy data của region mình
```

### BigQuery IAM

```yaml
# Terraform — BigQuery IAM
resource "google_bigquery_dataset_iam_binding" "analyst_access" {
  dataset_id = google_bigquery_dataset.analytics.dataset_id
  role       = "roles/bigquery.dataViewer"
  members    = [
    "user:analyst@company.com",
    "group:data-analysts@company.com",
  ]
}

resource "google_bigquery_dataset_iam_binding" "etl_writer" {
  dataset_id = google_bigquery_dataset.staging.dataset_id
  role       = "roles/bigquery.dataEditor"
  members    = [
    "serviceAccount:etl-pipeline@project.iam.gserviceaccount.com",
  ]
}
```

---

## 3. Row-Level & Column-Level Security

### Column-Level Security — Masking PII

```sql
-- PostgreSQL — Column masking với views
CREATE VIEW vw_orders_masked AS
SELECT
    order_id,
    user_id,
    -- Mask credit card: chỉ hiện 4 số cuối
    CONCAT('****-****-****-', RIGHT(credit_card, 4)) AS credit_card,
    -- Mask email: chỉ hiện domain
    CONCAT('***@', SPLIT_PART(email, '@', 2)) AS email,
    -- Mask phone: chỉ hiện 3 số cuối
    CONCAT('*******', RIGHT(phone, 3)) AS phone,
    amount,
    created_at
FROM orders;

GRANT SELECT ON vw_orders_masked TO data_reader;
REVOKE SELECT ON orders FROM data_reader;  -- Không cho đọc bảng gốc
```

### BigQuery Column-Level Security

```sql
-- BigQuery Policy Tags
-- 1. Tạo Policy Tag Taxonomy trong Data Catalog
-- 2. Tag column với sensitive policy
ALTER TABLE `project.dataset.users`
  ALTER COLUMN ssn SET OPTIONS (policy_tags='projects/proj/locations/us/taxonomies/123/policyTags/456');

-- 3. Chỉ users có IAM role "Fine-Grained Reader" mới xem được column ssn
```

### dbt — PII Column Documentation

```yaml
# models/schema.yml
models:
  - name: dim_users
    columns:
      - name: email
        description: "User email address"
        meta:
          pii: true
          classification: "CONFIDENTIAL"
          masking_policy: "email_mask"
      - name: phone_number
        meta:
          pii: true
          classification: "CONFIDENTIAL"
```

---

## 4. Data Masking, Tokenization & Obfuscation

### Phân biệt các kỹ thuật Ẩn dữ liệu

| Kỹ thuật | Mô tả | Reversible? | Ví dụ |
|---|---|---|---|
| **Masking** | Ẩn một phần dữ liệu | Không | `john@gmail.com` → `j***@gmail.com` |
| **Tokenization** | Thay bằng token ngẫu nhiên | Có (có vault) | `4111-1111-1111-1111` → `tok_abc123` |
| **Pseudonymization** | Thay bằng identifier giả | Có (có mapping) | `user_id=123` → `pseudo_id=xyz789` |
| **Generalization** | Giảm độ chính xác | Không | `Age=27` → `Age group: 25-30` |
| **Data Obfuscation** | Tổng hợp các kỹ thuật trên để ẩn ý nghĩa | Phụ thuộc | Kết hợp masking + generalization + noise |
| **Encryption** | Mã hóa để chỉ authorized party đọc được | Có (có key) | AES-256 encryption |

### Dynamic Data Masking

```python
import hashlib
import hmac

SECRET_KEY = os.environ["MASKING_SECRET"]

def tokenize_pii(value: str) -> str:
    """
    Tokenization — thay thế PII bằng token không thể reverse
    Nhưng cùng input → cùng token (referential integrity)
    """
    return hmac.new(
        SECRET_KEY.encode(),
        value.encode(),
        hashlib.sha256
    ).hexdigest()[:16]

def mask_email(email: str) -> str:
    """Partial masking cho readability"""
    local, domain = email.split('@')
    return f"{local[0]}***@{domain}"

def mask_credit_card(cc: str) -> str:
    return f"****-****-****-{cc[-4:]}"

# PySpark UDF cho bulk masking
from pyspark.sql.functions import udf
from pyspark.sql.types import StringType

tokenize_udf = udf(tokenize_pii, StringType())
mask_email_udf = udf(mask_email, StringType())

df_masked = df \
    .withColumn("user_id_token", tokenize_udf("user_id")) \
    .withColumn("email", mask_email_udf("email")) \
    .drop("ssn", "credit_card", "passport_number")  # Drop không cần thiết
```

---

## 5. Network Security

### VPC Architecture cho Data Platform

```
┌──────────────────────────────────────────────────┐
│                    VPC                           │
│                                                  │
│  ┌────────────────┐    ┌────────────────────┐    │
│  │  Public Subnet │    │  Private Subnet     │    │
│  │                │    │                    │    │
│  │  • NAT Gateway │    │  • RDS/PostgreSQL  │    │
│  │  • Load Balancer│    │  • Redshift Cluster│    │
│  │  • Bastion Host│    │  • EMR Spark       │    │
│  └────────────────┘    │  • Airflow Workers  │    │
│                        └────────────────────┘    │
│                                                  │
│  Security Groups (Stateful Firewall):            │
│  • DB SG: chỉ accept từ Airflow SG, port 5432   │
│  • Spark SG: chỉ accept từ VPC CIDR             │
│  • Bastion SG: accept SSH từ office IP only     │
└──────────────────────────────────────────────────┘
```

### Private Endpoints — Không expose data qua internet

```python
# Terraform — S3 VPC Endpoint (không qua internet)
resource "aws_vpc_endpoint" "s3" {
  vpc_id       = aws_vpc.main.id
  service_name = "com.amazonaws.us-east-1.s3"
  type         = "Gateway"
  route_table_ids = [aws_route_table.private.id]
  # Traffic S3 giờ đi qua AWS backbone, không qua public internet
}

# Terraform — RDS không có public IP
resource "aws_db_instance" "postgres" {
  publicly_accessible = false  # ← Quan trọng
  vpc_security_group_ids = [aws_security_group.db.id]
  db_subnet_group_name   = aws_db_subnet_group.private.name
}
```

---

## 6. Secret Management

### AWS Secrets Manager

```python
import boto3
import json

def get_secret(secret_name: str, region: str = "us-east-1") -> dict:
    client = boto3.client("secretsmanager", region_name=region)
    response = client.get_secret_value(SecretId=secret_name)
    return json.loads(response["SecretString"])

# Sử dụng
db_creds = get_secret("prod/analytics/postgres")
conn = psycopg2.connect(
    host=db_creds["host"],
    database=db_creds["dbname"],
    user=db_creds["username"],
    password=db_creds["password"]
)

# ❌ KHÔNG BAO GIỜ làm:
# password = "hardcoded_password_123"
# password = os.environ["DB_PASS"]  # Nếu pass được set trong clear text
```

### HashiCorp Vault

```python
import hvac

client = hvac.Client(url="https://vault.company.com", token=VAULT_TOKEN)

# Read secret
secret = client.secrets.kv.v2.read_secret_version(
    path="data-platform/postgres/prod"
)
db_password = secret["data"]["data"]["password"]

# Dynamic secrets (Vault generates temp credentials)
# Vault tạo DB credentials với TTL 1 giờ → auto-expire
lease = client.secrets.database.generate_credentials(name="analytics-role")
temp_user = lease["data"]["username"]
temp_pass = lease["data"]["password"]
# Credentials này tự expire sau TTL — không cần revoke thủ công
```

### Airflow — Secure Connections

```python
# Airflow Connections — không hardcode credentials
from airflow.hooks.base import BaseHook

# Lấy connection từ Airflow Connections UI (encrypted)
conn = BaseHook.get_connection("postgres_analytics")
db_url = conn.get_uri()

# Airflow Variables — cho non-secret config
from airflow.models import Variable
s3_bucket = Variable.get("data_lake_bucket")

# Sử dụng Secrets Backend (Vault, AWS SM)
# airflow.cfg:
# [secrets]
# backend = airflow.providers.amazon.aws.secrets.secrets_manager.SecretsManagerBackend
```

---

## 7. Privacy & Compliance Regulations

> Data Engineer là người triển khai các biện pháp kỹ thuật để đảm bảo compliance — cần hiểu tối thiểu những quy định này đòi hỏi gì.

### GDPR (General Data Protection Regulation)

**Phạm vi**: EU và bất kỳ công ty nào xử lý dữ liệu của EU citizens.

**Yêu cầu kỹ thuẫt**:
- **Right to Erasure** (Article 17): Khi user yêu cầu xóa → DE phải đảm bảo xóa được từ tất cả systems
- **Data Portability**: Cho phép export dữ liệu của user
- **Consent Tracking**: Lưu lại khi nào user consent
- **Breach Notification**: Thông báo trong 72 giờ nếu bị breach

### ECPA (Electronic Communications Privacy Act)

**Phạm vi**: Mỹ — bảo vệ giao tiếp điện tử và dữ liệu được lưu trữ.

**Đối với DE**:
- Không được đọc/xử lý email, messages mà không có authorization
- Cần encrypt data at rest cho communications data
- Đặc biệt quan trọng với SaaS có user data (Slack, Gmail logs...)

### EU AI Act (2024 — hiệu lực từ 2026)

**Phạm vi**: EU — quy định đầu tiên trên thế giới về AI.

**Liên quan đến DE**:
- **High-risk AI systems** (thực dụng việc làm, credit, healthcare) → cần:
  - Data governance rõ ràng
  - Audit trail cho training data
  - Bias testing và documentation
- **Training data transparency**: Cần document data sources, quality
- **Right to explanation**: User có quyền hiểu tại sao AI đưa ra quyết định

```python
# Biện pháp kỹ thuẫt cho AI Act compliance
class AuditedMLPipeline:
    def train(self, dataset_id: str):
        # 1. Log training data provenance
        log_lineage(
            dataset=dataset_id,
            model_version="v2.1",
            training_date=datetime.utcnow(),
            data_quality_score=self.compute_quality_score(dataset_id)
        )

        # 2. Bias testing trước khi deploy
        bias_report = self.check_bias(
            protected_attributes=["gender", "ethnicity", "age"]
        )
        if bias_report.max_disparity > 0.1:  # 10% threshold
            raise ComplianceError(f"Bias detected: {bias_report}")

        # 3. Document model card (cho EU AI Act transparency)
        self.generate_model_card({
            "purpose": "Credit risk scoring",
            "training_data": dataset_id,
            "limitations": "Not suitable for...",
            "fairness_metrics": bias_report.to_dict()
        })
```

### GDPR Right to be Forgotten — Implementation

```python
def delete_user_data(user_id: str):
    """Xóa toàn bộ PII của user theo yêu cầu GDPR"""

    # 1. Xác định tất cả tables có user data
    tables_with_user_data = [
        "raw.user_events",
        "staging.orders",
        "mart.dim_users",
    ]

    # 2. Xóa hoặc anonymize
    for table in tables_with_user_data:
        # Option A: Hard delete
        spark.sql(f"DELETE FROM {table} WHERE user_id = '{user_id}'")

        # Option B: Anonymize (giữ analytics value)
        spark.sql(f"""
            UPDATE {table}
            SET email = 'anonymized@deleted.com',
                name = 'DELETED',
                phone = NULL,
                address = NULL
            WHERE user_id = '{user_id}'
        """)

    # 3. Invalidate vector DB embeddings (nếu có RAG)
    vector_db.delete(filter={"user_id": user_id})

    # 4. Log deletion request (audit trail)
    log_gdpr_request(user_id, request_type="DELETE", timestamp=datetime.utcnow())
```

---

## ✅ Checklist

- [ ] Hiểu rõ **Authentication vs Authorization** — tránh nhầm lẫn
- [ ] Sử dụng Service Account / IAM Role, không hardcode credentials
- [ ] Enable encryption at rest và in transit cho tất cả data stores
- [ ] Implement RBAC với principle of least privilege
- [ ] Thiết lập Row-Level Security trên PostgreSQL
- [ ] Mask PII columns trước khi export ra analytical layer
- [ ] Hiểu sự khác nhau giữa **Masking, Tokenization, Pseudonymization, Obfuscation**
- [ ] Không bao giờ hardcode credentials — dùng Secrets Manager/Vault
- [ ] Thiết kế VPC với private subnets cho data infrastructure
- [ ] Implement GDPR “Right to be Forgotten” pipeline
- [ ] Nắm được các quy định: **GDPR**, **ECPA**, **EU AI Act**, CCPA
- [ ] Audit log tất cả data access (ai xem gì, khi nào)
