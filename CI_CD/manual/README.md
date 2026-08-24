# 📘 CI/CD — Manual Tổng Quan

> Folder này chứa toàn bộ tài liệu học CI/CD (Continuous Integration / Continuous Deployment), tự động hóa quá trình test & deploy cho data pipeline.

---

## 🎯 Mục Tiêu

- Hiểu khái niệm CI/CD và tại sao cần cho Data Engineering
- Viết được GitHub Actions workflow
- Tự động hóa testing & deployment cho data pipeline
- Hiểu GitOps workflow với ArgoCD
- Biết cách setup CI/CD cho dbt, Airflow, Docker

---

## 📂 Cấu Trúc Folder

```
CI_CD/
├── manual/                       ← 📘 Bạn đang ở đây
│   ├── README.md                 ← Tổng quan & điều hướng
│   ├── 01_concepts.md            ← CI vs CD vs CD, Pipeline stages
│   ├── 02_github_actions.md      ← Workflow YAML, triggers, jobs, steps
│   ├── 03_cicd_for_data.md       ← CI/CD cho dbt, Airflow, Spark
│   └── 04_gitops_argocd.md       ← GitOps pattern, ArgoCD basics
└── *.jpg                         ← Ảnh chụp tài liệu tham khảo
```

---

## 🗺️ Lộ Trình Học

```
1. Concepts (CI/CD là gì? Giải quyết vấn đề gì?)
   ↓
2. GitHub Actions (công cụ CI/CD phổ biến nhất)
   ↓
3. CI/CD cho Data Pipeline (áp dụng vào dbt, Airflow)
   ↓
4. GitOps & ArgoCD (nâng cao — CD tự động từ Git)
```

---

## 🔗 Liên Kết Với DE_Hub

- 📄 Roadmap chi tiết: `DE_Hub/roadmap/level-3-advanced/04_terraform_k8s_cicd.md`
- 📊 Tracking tiến độ: `DE_Hub/notes/tong_hop.md`

---

## 🔄 CI/CD Pipeline Cho Data Engineer

```
Code Push → Lint & Format Check → Unit Tests → Build Docker Image
   ↓
Integration Tests → Deploy to Staging → Smoke Tests → Deploy to Production
```

**Ví dụ cụ thể cho DE:**
| Giai đoạn | Hành động |
|-----------|----------|
| **CI - Test** | Chạy `pytest` cho Python transforms, `dbt test` cho SQL models |
| **CI - Build** | Build Docker image cho Airflow DAGs |
| **CD - Staging** | Deploy lên staging environment, chạy pipeline thử |
| **CD - Production** | Merge vào `main` → tự động deploy lên production |

---

## 📚 Tài Nguyên Bổ Sung

| Nguồn | Loại | Link |
|-------|------|------|
| GitHub Actions Docs | Reference | https://docs.github.com/en/actions |
| GitHub Actions Starter Workflows | Templates | https://github.com/actions/starter-workflows |
| ArgoCD Docs | Reference | https://argo-cd.readthedocs.io |
| GitLab CI Docs | Alternative | https://docs.gitlab.com/ee/ci |
