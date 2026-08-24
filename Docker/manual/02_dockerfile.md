# 📖 Dockerfile — Viết File Build Image

## Cấu trúc Dockerfile

```dockerfile
# 1. Base image
FROM python:3.11-slim

# 2. Set working directory
WORKDIR /app

# 3. Copy dependencies file trước (tận dụng cache)
COPY requirements.txt .

# 4. Install dependencies
RUN pip install --no-cache-dir -r requirements.txt

# 5. Copy source code
COPY . .

# 6. Expose port (documentation)
EXPOSE 8000

# 7. Command mặc định khi chạy container
CMD ["python", "main.py"]
```

## Các instruction quan trọng

| Instruction | Mô tả | Ví dụ |
|------------|--------|-------|
| `FROM` | Base image | `FROM python:3.11-slim` |
| `WORKDIR` | Set thư mục làm việc | `WORKDIR /app` |
| `COPY` | Copy file từ host → image | `COPY . .` |
| `RUN` | Chạy lệnh khi build | `RUN pip install pandas` |
| `CMD` | Lệnh mặc định khi run | `CMD ["python", "app.py"]` |
| `ENTRYPOINT` | Lệnh cố định khi run | `ENTRYPOINT ["python"]` |
| `ENV` | Đặt biến môi trường | `ENV DB_HOST=localhost` |
| `ARG` | Biến lúc build | `ARG VERSION=3.11` |
| `EXPOSE` | Khai báo port | `EXPOSE 5432` |

## Multi-stage Build (tối ưu kích thước)

```dockerfile
# Stage 1: Build
FROM python:3.11 AS builder
WORKDIR /app
COPY requirements.txt .
RUN pip install --user -r requirements.txt

# Stage 2: Run (image nhỏ hơn)
FROM python:3.11-slim
WORKDIR /app
COPY --from=builder /root/.local /root/.local
COPY . .
ENV PATH=/root/.local/bin:$PATH
CMD ["python", "main.py"]
```

## .dockerignore

```
__pycache__
*.pyc
.git
.env
data/
*.csv
node_modules
```

---

## 💡 Tips

- `COPY requirements.txt .` trước `COPY . .` → tận dụng Docker cache
- Dùng `-slim` hoặc `-alpine` base image cho production (nhỏ hơn)
- Mỗi `RUN` tạo 1 layer → gộp nhiều RUN bằng `&&` để giảm layer
