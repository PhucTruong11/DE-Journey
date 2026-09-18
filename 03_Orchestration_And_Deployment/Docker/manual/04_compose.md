# 📖 Docker Compose — Multi-Service Setup

## Docker Compose là gì?

Docker Compose cho phép chạy **nhiều containers cùng lúc** bằng 1 file YAML.

## Ví dụ: Python App + PostgreSQL

```yaml
# docker-compose.yml
version: '3.8'

services:
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: mydb
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  app:
    build: .
    ports:
      - "8000:8000"
    depends_on:
      - db
    environment:
      DATABASE_URL: postgresql://admin:secret@db:5432/mydb

volumes:
  pgdata:
```

## Ví dụ: Airflow + PostgreSQL + Redis

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: airflow
      POSTGRES_PASSWORD: airflow
      POSTGRES_DB: airflow
    volumes:
      - postgres-data:/var/lib/postgresql/data

  airflow-webserver:
    image: apache/airflow:2.8.1
    depends_on:
      - postgres
    environment:
      AIRFLOW__DATABASE__SQL_ALCHEMY_CONN: postgresql+psycopg2://airflow:airflow@postgres/airflow
    ports:
      - "8080:8080"
    volumes:
      - ./dags:/opt/airflow/dags
    command: webserver

  airflow-scheduler:
    image: apache/airflow:2.8.1
    depends_on:
      - postgres
    environment:
      AIRFLOW__DATABASE__SQL_ALCHEMY_CONN: postgresql+psycopg2://airflow:airflow@postgres/airflow
    volumes:
      - ./dags:/opt/airflow/dags
    command: scheduler

volumes:
  postgres-data:
```

## Docker Compose Commands

```bash
docker compose up -d              # Chạy tất cả services (background)
docker compose down               # Dừng + xóa containers
docker compose down -v            # Dừng + xóa containers + volumes
docker compose ps                 # Liệt kê services đang chạy
docker compose logs               # Xem logs tất cả services
docker compose logs -f app        # Follow logs 1 service
docker compose build              # Build lại images
docker compose restart app        # Restart 1 service
docker compose exec db psql -U admin mydb  # Chạy lệnh trong service
```

---

## 💡 Tips

- `depends_on` chỉ đợi container start, **không đợi service ready**
- Dùng `volumes` để dữ liệu DB không bị mất khi xóa container
- Service name (VD: `db`) tự động trở thành hostname trong Docker network
- Luôn dùng `docker compose down` thay vì `Ctrl+C` để cleanup sạch
