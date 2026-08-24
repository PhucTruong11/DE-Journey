# 🐳 Docker & Containerization

> Level: **Intermediate** | Thời gian gợi ý: **2 tuần**

---

## 📌 Tại sao Docker quan trọng?

- **"Works on my machine"** → Docker giải quyết vấn đề environment consistency
- Deploy pipeline **giống nhau** trên dev, staging, production
- Dễ dàng setup **local dev environment** (Airflow, Postgres, Kafka, ...)
- Container = đơn vị deploy tiêu chuẩn cho cloud & Kubernetes

---

## 1. Khái niệm cốt lõi

| Khái niệm | Mô tả |
|---|---|
| **Image** | Template (blueprint) — read-only, chứa OS + app + dependencies |
| **Container** | Instance chạy từ Image — isolated process |
| **Dockerfile** | File script để build Image |
| **Registry** | Kho lưu trữ Images (Docker Hub, ECR, GCR) |
| **Volume** | Persistent storage cho container |
| **Network** | Kết nối giữa các containers |
| **Docker Compose** | Tool quản lý multi-container apps |

```
Dockerfile → (build) → Image → (run) → Container
                          ↕
                       Registry
                    (push / pull)
```

---

## 2. Dockerfile

```dockerfile
# === Pipeline Python App ===
# Base image
FROM python:3.12-slim

# Metadata
LABEL maintainer="data-team@company.com"
LABEL description="Sales ETL Pipeline"

# Set working directory
WORKDIR /app

# Copy requirements first (Docker cache optimization)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code
COPY src/ ./src/
COPY config/ ./config/

# Environment variables
ENV PYTHONUNBUFFERED=1
ENV PIPELINE_ENV=production

# Create non-root user (security best practice)
RUN useradd --create-home appuser
USER appuser

# Default command
CMD ["python", "src/main.py"]
```

### Multi-stage Build (Image nhỏ hơn)

```dockerfile
# Stage 1: Build
FROM python:3.12 AS builder
WORKDIR /app
COPY requirements.txt .
RUN pip install --user --no-cache-dir -r requirements.txt

# Stage 2: Runtime (chỉ copy artifacts cần thiết)
FROM python:3.12-slim
WORKDIR /app
COPY --from=builder /root/.local /root/.local
COPY src/ ./src/
ENV PATH=/root/.local/bin:$PATH
CMD ["python", "src/main.py"]
```

**⚠️ Best Practices:**
- Dùng **slim** hoặc **alpine** base images (nhỏ hơn)
- Copy `requirements.txt` trước code → tận dụng **Docker cache**
- Chạy với **non-root user**
- Dùng `.dockerignore` để exclude files không cần thiết
- **KHÔNG hardcode secrets** trong Dockerfile

---

## 3. Docker Commands

```bash
# Build
docker build -t my-pipeline:1.0 .
docker build -t my-pipeline:1.0 -f Dockerfile.prod .

# Run
docker run my-pipeline:1.0
docker run -d my-pipeline:1.0                # Detached (background)
docker run -p 8080:80 my-pipeline:1.0         # Port mapping
docker run -v $(pwd)/data:/app/data my-pipeline:1.0  # Volume mount
docker run -e API_KEY=xxx my-pipeline:1.0     # Environment variable
docker run --env-file .env my-pipeline:1.0    # Env file
docker run --name etl-container my-pipeline:1.0

# Quản lý
docker ps                    # Containers đang chạy
docker ps -a                 # Tất cả containers
docker logs container_name   # Xem logs
docker logs -f container_name # Follow logs
docker exec -it container_name bash  # Shell vào container
docker stop container_name
docker rm container_name
docker system prune -a       # Dọn dẹp tất cả unused

# Images
docker images                # Liệt kê images
docker rmi image_name        # Xóa image
docker pull postgres:16      # Pull image từ registry
docker push my-registry/my-image:1.0  # Push to registry
```

---

## 4. Docker Compose — Multi-container

```yaml
# docker-compose.yml
# Local dev environment cho Data Engineering
version: '3.8'

services:
  # PostgreSQL
  postgres:
    image: postgres:16
    container_name: de-postgres
    environment:
      POSTGRES_USER: data_engineer
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: analytics
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init-scripts:/docker-entrypoint-initdb.d
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U data_engineer"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Redis (cache)
  redis:
    image: redis:7-alpine
    container_name: de-redis
    ports:
      - "6379:6379"

  # Airflow (simplified)
  airflow-webserver:
    image: apache/airflow:2.8.0
    container_name: de-airflow
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      AIRFLOW__CORE__SQL_ALCHEMY_CONN: postgresql+psycopg2://data_engineer:${POSTGRES_PASSWORD}@postgres/airflow
      AIRFLOW__CORE__EXECUTOR: LocalExecutor
    volumes:
      - ./dags:/opt/airflow/dags
      - ./logs:/opt/airflow/logs
    ports:
      - "8080:8080"
    command: webserver

  # ETL Pipeline
  etl-pipeline:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: de-etl
    depends_on:
      - postgres
      - redis
    environment:
      DATABASE_URL: postgresql://data_engineer:${POSTGRES_PASSWORD}@postgres:5432/analytics
      REDIS_URL: redis://redis:6379/0
    volumes:
      - ./data:/app/data

volumes:
  postgres_data:
```

### Docker Compose Commands

```bash
docker compose up -d              # Start tất cả services
docker compose down               # Stop và remove
docker compose down -v            # Stop + remove volumes
docker compose logs -f airflow    # Follow logs của 1 service
docker compose ps                 # Status
docker compose exec postgres psql -U data_engineer  # Exec vào service
docker compose build              # Rebuild images
docker compose up -d --build      # Rebuild + restart
```

---

## 5. Docker cho DE — Use Cases

### Local Development Environment
```bash
# 1 lệnh → có đủ Postgres + Redis + Airflow
docker compose up -d
```

### Chạy Pipeline trong Container
```bash
# Build và chạy ETL pipeline
docker build -t sales-etl:v1 .
docker run --env-file .env sales-etl:v1
```

### CI/CD Pipeline
```yaml
# .github/workflows/pipeline.yml
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: test
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t pipeline:test .
      - run: docker run pipeline:test pytest tests/
```

---

## 6. .dockerignore

```
.git
.venv
__pycache__
*.pyc
.env
data/raw/
data/processed/
*.log
.DS_Store
node_modules
```

---

## ✅ Checklist

- [ ] Hiểu Image, Container, Dockerfile, Registry
- [ ] Viết Dockerfile (single & multi-stage)
- [ ] Docker commands: build, run, logs, exec
- [ ] Volume mounts và port mapping
- [ ] Docker Compose cho multi-container setup
- [ ] Setup local dev environment bằng Docker
- [ ] Best practices: non-root user, cache layers, .dockerignore
