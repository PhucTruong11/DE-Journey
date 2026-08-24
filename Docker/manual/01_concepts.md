# 📖 Docker Concepts — Khái Niệm Cơ Bản

## Container là gì?

Container = một "hộp" chứa ứng dụng + tất cả dependencies, chạy độc lập trên bất kỳ máy nào.

```
┌──────────────────────────────────┐
│           Your Machine           │
├────────┬────────┬────────────────┤
│Container│Container│  Container   │
│ Python │ Postgres│   Airflow    │
│  3.11  │   16   │    2.8       │
│  app   │  data  │   DAGs       │
└────────┴────────┴────────────────┘
         Docker Engine
```

## Container vs Virtual Machine

| Tiêu chí | Container 🐳 | Virtual Machine 🖥️ |
|----------|-------------|---------------------|
| Khởi động | Vài giây | Vài phút |
| Kích thước | MBs | GBs |
| OS | Dùng chung kernel host | OS riêng biệt |
| Isolation | Process level | Hardware level |
| Performance | Gần native | Overhead lớn |

## Các khái niệm chính

| Khái niệm | Giải thích | Ví dụ |
|-----------|-----------|-------|
| **Image** | Template (chỉ đọc) để tạo container | `python:3.11-slim` |
| **Container** | Instance đang chạy của image | App Python đang serve |
| **Dockerfile** | File hướng dẫn build image | `FROM python:3.11` |
| **Registry** | Kho lưu trữ images | Docker Hub, ECR, GCR |
| **Volume** | Lưu trữ dữ liệu persist | Database data |
| **Network** | Kết nối containers với nhau | App ↔ Database |
| **Compose** | Chạy nhiều containers cùng lúc | App + DB + Redis |

## Tại sao Data Engineer cần Docker?

1. **Reproducible environments** — "It works on my machine" → works everywhere
2. **Local development** — Chạy PostgreSQL, Airflow, Kafka local mà không cần cài đặt
3. **Testing** — Test pipeline trong container giống production
4. **Deployment** — Container hóa pipeline → deploy lên cloud dễ dàng
