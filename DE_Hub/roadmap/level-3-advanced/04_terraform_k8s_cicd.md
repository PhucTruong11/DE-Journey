# 🏗️ Terraform, Kubernetes & CI/CD

> Level: **Advanced** | Thời gian gợi ý: **3–4 tuần**

---

## Phần 1: Terraform — Infrastructure as Code

### Tại sao IaC?
- Quản lý cloud resources bằng **code** thay vì click UI
- **Version control** infrastructure (review, rollback)
- **Reproducible** — tạo lại environment giống hệt nhau
- **Automation** — tích hợp CI/CD

### Cơ bản

```hcl
# main.tf — Tạo S3 bucket cho data lake
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

# S3 Bucket
resource "aws_s3_bucket" "data_lake" {
  bucket = "${var.project_name}-data-lake-${var.environment}"
  tags = {
    Environment = var.environment
    Team        = "data-engineering"
  }
}

resource "aws_s3_bucket_versioning" "data_lake" {
  bucket = aws_s3_bucket.data_lake.id
  versioning_configuration {
    status = "Enabled"
  }
}

# RDS PostgreSQL
resource "aws_db_instance" "warehouse" {
  identifier     = "${var.project_name}-warehouse"
  engine         = "postgres"
  engine_version = "16"
  instance_class = "db.t3.medium"
  allocated_storage = 100
  db_name        = "analytics"
  username       = var.db_username
  password       = var.db_password
  skip_final_snapshot = true
}

# variables.tf
variable "aws_region"    { default = "ap-southeast-1" }
variable "project_name"  { default = "de-platform" }
variable "environment"   { default = "dev" }
variable "db_username"   { type = string; sensitive = true }
variable "db_password"   { type = string; sensitive = true }

# outputs.tf
output "data_lake_bucket" { value = aws_s3_bucket.data_lake.bucket }
output "warehouse_endpoint" { value = aws_db_instance.warehouse.endpoint }
```

### Commands

```bash
terraform init      # Download providers
terraform plan      # Preview changes
terraform apply     # Apply changes
terraform destroy   # Delete all resources
terraform state list # Xem managed resources
terraform fmt       # Format code
```

### Best Practices
- Dùng **remote state** (S3 + DynamoDB lock)
- Tách thành **modules** tái sử dụng
- Dùng **workspaces** cho dev/staging/prod
- **KHÔNG hardcode secrets** — dùng variables + secret manager
- Review `terraform plan` trước khi `apply`

---

## Phần 2: Kubernetes cơ bản

### Tại sao K8s cho DE?
- Chạy Spark, Airflow, Kafka trên K8s (scalable, portable)
- Auto-scaling, self-healing
- Tiêu chuẩn deploy container trong production

### Core Concepts

| Concept | Mô tả |
|---|---|
| **Pod** | Đơn vị nhỏ nhất, chứa 1+ containers |
| **Deployment** | Quản lý replicas của pods |
| **Service** | Network endpoint truy cập pods |
| **ConfigMap** | Config data (non-sensitive) |
| **Secret** | Sensitive data (passwords, keys) |
| **PVC** | Persistent storage |
| **Namespace** | Logical isolation |
| **Helm** | Package manager cho K8s |

### Ví dụ: Deploy Pipeline trên K8s

```yaml
# deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: etl-pipeline
  namespace: data-platform
spec:
  replicas: 2
  selector:
    matchLabels:
      app: etl-pipeline
  template:
    metadata:
      labels:
        app: etl-pipeline
    spec:
      containers:
        - name: pipeline
          image: my-registry/etl-pipeline:v1.2.0
          resources:
            requests:
              memory: "512Mi"
              cpu: "250m"
            limits:
              memory: "1Gi"
              cpu: "500m"
          env:
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: db-credentials
                  key: url
          volumeMounts:
            - name: config
              mountPath: /app/config
      volumes:
        - name: config
          configMap:
            name: pipeline-config
```

```bash
# kubectl commands
kubectl get pods -n data-platform
kubectl logs etl-pipeline-xxx -n data-platform
kubectl describe pod etl-pipeline-xxx
kubectl apply -f deployment.yaml
kubectl delete -f deployment.yaml
kubectl exec -it pod-name -- bash
```

---

## Phần 3: CI/CD cho Data Pipeline

### GitHub Actions

```yaml
# .github/workflows/pipeline-ci.yml
name: Pipeline CI/CD
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: test
        ports: ["5432:5432"]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install -r requirements.txt
      - run: pytest tests/ -v --cov=src
      - run: ruff check src/

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build & Push Docker Image
        run: |
          docker build -t $ECR_REPO:${{ github.sha }} .
          docker push $ECR_REPO:${{ github.sha }}
      - name: Deploy to K8s
        run: |
          kubectl set image deployment/etl-pipeline \
            pipeline=$ECR_REPO:${{ github.sha }}
```

### CI/CD Pipeline Flow

```
Code Push → Lint + Test → Build Image → Push Registry → Deploy
    │           │              │              │            │
    PR        pytest        Docker         ECR/GCR     K8s/ECS
             ruff          build           push       kubectl
             mypy
```

---

## ✅ Checklist

- [ ] Terraform: viết HCL, plan, apply, destroy
- [ ] Terraform: modules, variables, state management
- [ ] K8s: Pod, Deployment, Service, ConfigMap, Secret
- [ ] kubectl: get, logs, describe, apply, exec
- [ ] CI/CD: GitHub Actions cho test + deploy
- [ ] Docker build + push trong CI pipeline
