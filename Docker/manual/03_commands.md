# 📖 Docker Commands — Các Lệnh Thường Dùng

## Image Commands

```bash
docker build -t myapp:1.0 .           # Build image từ Dockerfile
docker images                          # Liệt kê images
docker pull postgres:16                # Tải image từ Docker Hub
docker rmi myapp:1.0                   # Xóa image
docker image prune                     # Xóa images không dùng
docker tag myapp:1.0 myapp:latest      # Thêm tag
```

## Container Commands

```bash
# --- Chạy container ---
docker run postgres:16                          # Chạy (foreground)
docker run -d postgres:16                       # Chạy (background/detached)
docker run -d --name mydb postgres:16           # Chạy + đặt tên
docker run -d -p 5432:5432 postgres:16          # Map port host:container
docker run -d -e POSTGRES_PASSWORD=123 postgres # Set env variable
docker run -d -v mydata:/var/lib/postgresql/data postgres  # Mount volume

# --- Quản lý container ---
docker ps                               # Liệt kê container đang chạy
docker ps -a                            # Liệt kê tất cả container
docker stop mydb                        # Dừng container
docker start mydb                       # Khởi động lại container
docker restart mydb                     # Restart container
docker rm mydb                          # Xóa container (phải stop trước)
docker rm -f mydb                       # Force xóa (stop + xóa)

# --- Debug ---
docker logs mydb                        # Xem logs
docker logs -f mydb                     # Follow logs (realtime)
docker logs --tail 50 mydb              # 50 dòng cuối
docker exec -it mydb bash               # Truy cập shell container
docker exec -it mydb psql -U postgres   # Chạy psql trực tiếp
docker inspect mydb                     # Xem chi tiết container
docker stats                            # Monitor CPU, RAM, Network
```

## Dọn dẹp

```bash
docker system prune                     # Xóa tất cả không dùng
docker system prune -a                  # Xóa kể cả images không dùng
docker volume prune                     # Xóa volumes không dùng
docker container prune                  # Xóa containers đã stop
```

---

## 🐳 Ví Dụ Thực Tế Cho DE

```bash
# Chạy PostgreSQL local
docker run -d \
  --name postgres-dev \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=secret \
  -e POSTGRES_DB=mydb \
  -p 5432:5432 \
  -v pgdata:/var/lib/postgresql/data \
  postgres:16

# Kết nối từ DataGrip/DBeaver: localhost:5432, user=admin, pass=secret
```
