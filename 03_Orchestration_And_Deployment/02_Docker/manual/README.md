# Docker: đóng gói môi trường thực thi DE

**Vai trò:** đóng gói code/dependencies thành image và chạy process trong container với cấu hình/quyền cụ thể. Container giúp quản lý môi trường; không tự làm pipeline idempotent, dữ liệu bền vững hoặc metric đúng.

| Input | Trách nhiệm | Output |
| --- | --- | --- |
| Code, dependencies, build specification và runtime configuration | Build image; khởi chạy process với mounts/network/resource/security settings | Container execution, logs/exit status và output ở sink đã định nghĩa |

## Các concept cần nắm

| Concept | Cách hiểu trong DE |
| --- | --- |
| Image | Gói filesystem/dependencies để tạo runtime; tag có thể đổi, digest nhận diện nội dung cụ thể |
| Container | Process thực thi từ image với trạng thái/runtime settings; không đồng nghĩa VM |
| Volume / bind mount | Nơi dữ liệu có thể tồn tại ngoài writable layer của container; cần quyền/lifecycle rõ |
| Environment/configuration | Cấu hình khác nhau theo môi trường; không bake credentials vào image hoặc ghi secrets ra log |
| Network / endpoint | Service tìm nhau bằng endpoint đã định nghĩa; localhost trong container là chính container đó |
| Resource / security | CPU/RAM, user, quyền filesystem/network; tránh quyền rộng hơn nhu cầu |
| Compose | Mô tả nhóm services/dependencies cho môi trường phù hợp; không tự là production orchestration |

[Docker concepts](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/) giải thích container như process được cô lập và quan hệ với host kernel. Mức cô lập không loại bỏ nhu cầu bảo vệ host, image và credentials.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    C["Code + pinned dependencies"] --> I["Versioned image"]
    I --> R["Runtime process"]
    E["Config + secret references"] -.-> R
    V["Volume / external storage"] <--> R
    R --> S["Warehouse / API / object storage"]
    R --> L["Logs + exit status"]
```

## Case và cách dùng: loader riêng với orchestrator

Airflow điều phối một loader chạy bằng image đã xác định. Runtime nhận source scope, batch ID và kết nối phù hợp, đọc nguồn rồi ghi raw vào storage đích. Nếu downstream chạy trên máy/worker khác, nó dùng location ở storage truy cập chung thay vì giả định file trong container trước vẫn tồn tại ở cùng đường dẫn.

Lần chạy lại cùng image chưa bảo đảm cùng input hoặc output: source có thể đổi, secrets/config khác và logic ghi có thể append lặp. Muốn tái tạo cần cả image/code version, configuration thích hợp, input version và write protocol.

## Đánh đổi kiến trúc

- Giữ runtime nhỏ, dependencies có version và boundary process rõ; không ghép mọi tool vào một container chỉ vì tiện.
- Dữ liệu cần giữ không phụ thuộc vòng đời container; volume chưa tự là backup hoặc shared storage giữa các hosts.
- Secrets truyền qua cơ chế runtime phù hợp; biến môi trường không tự bảo đảm bí mật nếu bị inspect/log.
- Cần biết image có tương thích OS/CPU/runtime không; “cùng image” không có nghĩa mọi môi trường đều giống tuyệt đối.
- Chỉ thêm container khi nó giải quyết quản lý môi trường/deployment; kiến trúc DE không bắt buộc Kubernetes.

## Checklist Dockerfile & Compose chuẩn cho DE

- **`.dockerignore` bắt buộc:** loại `.git`, `.venv`, `__pycache__`, `.env`, `.data/`, file CSV/Parquet mẫu lớn để image nhẹ và không lọt secrets.
- **Tối ưu layer caching:** copy `requirements.txt` (hoặc `pyproject.toml`) và `pip install` **trước** khi `COPY . .` — sửa code không phải cài lại toàn bộ thư viện.
- **Multi-stage & image gọn:** ưu tiên `python:3.12-slim` (kiểm tương thích wheel C/Arrow), pin phiên bản thư viện rõ ràng.
- **Chạy non-root user:** tránh chạy tiến trình ETL bằng `root` trong container production.
- **Debug Compose nhanh:**
  ```bash
  docker compose ps
  docker compose logs -f --tail=100 airflow-worker
  docker compose exec db psql -U postgres -d analytics -c "\dt"
  ```
- **Healthcheck trước khi chạy phụ thuộc:** dùng `depends_on: { db: { condition: service_healthy } }` để worker không crash lúc Postgres mới khởi động.

## Khi nào đã hiểu?

Bạn phân biệt image, process và dữ liệu persistent; giải thích container dừng thì cái gì mất/còn, endpoint nào dùng và output được chuyển cho downstream thế nào. Docker không thay storage, scheduler hoặc data contract.

Nguồn công nghệ được đối chiếu ngày **26/10/2026**; cấu hình cụ thể phụ thuộc runtime triển khai.

[Cách quản lý thay đổi trong CI/CD](../../03_CI_CD/manual/README.md) · [Điều phối và triển khai](../../README.md).
