## 1. Cơ bản

```bash
# Setup ban đầu
git config --global user.name "Your Name"
git config --global user.email "your@email.com"

# Khởi tạo repo
git init                        # Tạo repo mới
git clone URL                   # Clone repo có sẵn

# Workflow cơ bản
git status                      # Xem trạng thái
git add file.py                 # Stage 1 file
git add .                       # Stage tất cả
git commit -m "Add ETL script"  # Commit
git push origin main            # Push lên remote
git pull origin main            # Pull từ remote

# Xem lịch sử
git log --oneline -10           # 10 commits gần nhất
git log --graph --oneline       # Dạng graph
git diff                        # Xem thay đổi chưa stage
git diff --staged               # Xem thay đổi đã stage
```

---
