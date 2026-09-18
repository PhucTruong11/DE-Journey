# 📖 CI/CD Concepts — Khái Niệm Cơ Bản

## CI/CD là gì?

```
CI (Continuous Integration)     CD (Continuous Delivery/Deployment)
┌───────────────────────┐      ┌────────────────────────────┐
│ Code → Build → Test   │  →   │ Release → Deploy → Monitor │
│                       │      │                            │
│ Tự động kiểm tra mỗi  │      │ Tự động deploy khi test    │
│ khi push code mới     │      │ pass (hoặc manual approve) │
└───────────────────────┘      └────────────────────────────┘
```

### CI — Continuous Integration
- Mỗi khi push code → tự động chạy lint, test, build
- Phát hiện lỗi sớm, không để code lỗi vào main

### CD — Continuous Delivery vs Deployment
- **Delivery**: Tự động build + test, nhưng deploy **thủ công** (click button)
- **Deployment**: Tự động hoàn toàn, merge vào main = deploy production

## Tại sao DE cần CI/CD?

| Vấn đề | CI/CD giải quyết |
|--------|-----------------|
| Push code lỗi vào main | Auto test trước khi merge |
| "Code chạy trên máy tui" | Build & test trong container chuẩn |
| Deploy thủ công dễ sai | Auto deploy khi pass tất cả test |
| Không ai test data quality | Auto chạy `dbt test`, `great_expectations` |

## Pipeline Stages cho Data Engineer

```
1. Lint & Format    → black, flake8, sqlfluff
2. Unit Tests       → pytest (test transforms)
3. Build            → Docker build
4. Integration Test → Test với DB thật (Docker Compose)
5. Deploy Staging   → Deploy lên staging
6. Smoke Test       → Chạy pipeline kiểm tra
7. Deploy Prod      → Deploy production
```

## Các công cụ CI/CD

| Tool | Mô tả | Level |
|------|--------|-------|
| **GitHub Actions** | CI/CD tích hợp GitHub | 🔴 Ưu tiên học |
| **GitLab CI** | CI/CD tích hợp GitLab | 🟡 Alternative |
| **Jenkins** | Self-hosted, rất phổ biến | 🟡 Enterprise |
| **CircleCI** | Cloud CI/CD | 🟢 Bổ sung |
| **ArgoCD** | GitOps CD cho Kubernetes | 🟢 Nâng cao |
