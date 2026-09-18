# 📘 Docker — Manual Tổng Quan

> Folder này chứa toàn bộ tài liệu học Docker & Container, kỹ năng **bắt buộc** cho Data Engineer khi deploy pipeline, database, và services.

---

## 🎯 Mục Tiêu

- Hiểu khái niệm Container vs Virtual Machine
- Viết Dockerfile, build & run container
- Sử dụng Docker Compose cho multi-service
- Container hóa ứng dụng Python, PostgreSQL, Airflow
- Hiểu Docker network & volume

---

## 📂 Cấu Trúc Folder

```
Docker/
├── manual/                    ← 📘 Bạn đang ở đây
│   ├── README.md              ← Tổng quan & điều hướng
│   ├── 01_concepts.md         ← Image, Container, Registry, VM vs Container
│   ├── 02_dockerfile.md       ← Viết Dockerfile, multi-stage builds
│   ├── 03_commands.md         ← build, run, exec, logs, stop, rm, ps
│   ├── 04_compose.md          ← docker-compose.yml, multi-service setup
│   └── 05_networking_volume.md ← Network types, Volume, Bind mount
└── *.jpg                      ← Ảnh chụp tài liệu tham khảo
```

---

## 🗺️ Lộ Trình Học

```
1. Concepts (Container là gì? Tại sao cần Docker?)
   ↓
2. Dockerfile (viết file cấu hình để build image)
   ↓
3. Docker Commands (build, run, stop, logs — thao tác hàng ngày)
   ↓
4. Docker Compose (chạy nhiều service cùng lúc)
   ↓
5. Network & Volume (kết nối containers, lưu trữ dữ liệu)
```

---

## 🔗 Liên Kết Với DE_Hub

- 📄 Roadmap chi tiết: `DE_Hub/roadmap/level-2-intermediate/04_docker.md`
- 📊 Tracking tiến độ: `DE_Hub/notes/tong_hop.md`

---

## ⚡ Cheatsheet Nhanh

```bash
# --- Image ---
docker build -t myapp .          # Build image từ Dockerfile
docker images                    # Liệt kê images
docker pull postgres:16          # Tải image từ Docker Hub
docker rmi <image_id>            # Xóa image

# --- Container ---
docker run -d --name mydb -p 5432:5432 postgres:16   # Chạy container
docker ps                        # Liệt kê container đang chạy
docker ps -a                     # Liệt kê tất cả container
docker stop <container>          # Dừng container
docker rm <container>            # Xóa container
docker logs <container>          # Xem logs
docker exec -it <container> bash # Truy cập vào container

# --- Docker Compose ---
docker compose up -d             # Chạy tất cả services
docker compose down              # Dừng tất cả services
docker compose logs -f           # Xem logs realtime

# --- Volume & Network ---
docker volume create mydata      # Tạo volume
docker network create mynet      # Tạo network
```

---

## 🐳 Ví Dụ Dockerfile Cơ Bản

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["python", "main.py"]
```

---

## 📚 Tài Nguyên Bổ Sung

| Nguồn | Loại | Link |
|-------|------|------|
| Docker Official Docs | Reference | https://docs.docker.com |
| Docker Getting Started | Tutorial | https://docs.docker.com/get-started |
| Play with Docker | Interactive | https://labs.play-with-docker.com |
| Docker Hub | Registry | https://hub.docker.com |
