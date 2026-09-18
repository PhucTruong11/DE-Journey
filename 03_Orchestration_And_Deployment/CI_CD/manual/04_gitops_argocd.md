# 📖 GitOps & ArgoCD

> **GitOps** = Git là "single source of truth" cho infrastructure và deployment. Mọi thay đổi đều qua Git.

## GitOps Workflow

```
Developer → Push code → Git repo → ArgoCD detect thay đổi → Auto deploy to K8s
```

## GitOps vs Traditional CI/CD

| Traditional CI/CD | GitOps |
|-------------------|--------|
| CI tool **push** deploy | ArgoCD **pull** từ Git |
| CI tool cần credentials prod | Chỉ ArgoCD cần credentials |
| State ở CI tool | State ở Git (audit trail) |
| Rollback phức tạp | Rollback = `git revert` |

## ArgoCD Cơ Bản

ArgoCD là GitOps tool cho Kubernetes:

1. **Khai báo** desired state trong Git (YAML files)
2. ArgoCD **giám sát** Git repo
3. Khi có thay đổi → ArgoCD **sync** vào Kubernetes cluster
4. Nếu cluster bị drift → ArgoCD **tự sửa** về đúng state trong Git

## Khi nào cần học GitOps?

- Khi đã biết Docker + Kubernetes
- Khi deploy lên Kubernetes cluster
- Khi cần audit trail cho mọi deployment change
- Thuộc **Level 3 — Nâng cao** trong roadmap

---

> 📌 **Ghi chú**: GitOps và ArgoCD là topic nâng cao. Ưu tiên học GitHub Actions trước, GitOps học khi đã comfortable với Docker + K8s.
