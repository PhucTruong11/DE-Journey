## 2. Branching & Merging

```bash
# Branch
git branch                      # Xem branches
git branch feature/new-pipeline # Tạo branch
git checkout feature/new-pipeline # Chuyển branch
git checkout -b feature/new-pipeline # Tạo + chuyển (shortcut)
git switch feature/new-pipeline     # Cách mới (Git 2.23+)

# Merge
git checkout main
git merge feature/new-pipeline  # Merge branch vào main

# Delete branch
git branch -d feature/new-pipeline  # Xóa local branch
git push origin --delete feature/new-pipeline  # Xóa remote branch
```

### Branching Strategy cho DE

```
main (production)
├── develop (staging)
│   ├── feature/add-customer-pipeline
│   ├── feature/update-schema
│   └── fix/null-handling
```

---
