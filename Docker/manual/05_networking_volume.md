# 📖 Docker Network & Volume

## Volume — Lưu Trữ Dữ Liệu

### Tại sao cần Volume?

Container là **ephemeral** (tạm thời) — xóa container = mất dữ liệu. Volume giữ dữ liệu persist.

### Các loại Volume

```bash
# 1. Named Volume (Docker quản lý) — khuyên dùng
docker run -v pgdata:/var/lib/postgresql/data postgres:16

# 2. Bind Mount (map folder host) — dùng cho development
docker run -v $(pwd)/data:/app/data myapp

# 3. tmpfs Mount (RAM) — dữ liệu tạm, nhanh
docker run --tmpfs /app/cache myapp
```

### Quản lý Volume

```bash
docker volume create mydata         # Tạo volume
docker volume ls                    # Liệt kê volumes
docker volume inspect mydata        # Xem chi tiết
docker volume rm mydata             # Xóa volume
docker volume prune                 # Xóa volumes không dùng
```

---

## Network — Kết Nối Containers

### Các loại Network

| Loại | Mô tả | Dùng khi |
|------|--------|---------|
| **bridge** (default) | Containers cùng host giao tiếp qua bridge | Mặc định, multi-container trên 1 host |
| **host** | Container dùng chung network với host | Performance cao, không cần port mapping |
| **none** | Không có network | Isolation hoàn toàn |

### Quản lý Network

```bash
docker network create mynet         # Tạo network
docker network ls                   # Liệt kê networks
docker network inspect mynet        # Xem chi tiết
docker network rm mynet             # Xóa network

# Chạy container trong network cụ thể
docker run -d --name app --network mynet myapp
docker run -d --name db --network mynet postgres:16

# Trong cùng network, containers dùng tên làm hostname
# app có thể connect tới db bằng: postgresql://db:5432
```

---

## 💡 Tips

- **Named Volume** cho database data (persist, Docker quản lý)
- **Bind Mount** cho source code khi develop (thay đổi code → thấy ngay)
- Containers cùng Docker Compose tự động ở cùng network
- Container name = hostname trong cùng network
