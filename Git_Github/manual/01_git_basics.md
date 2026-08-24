# 📖 Git Basics — Các Lệnh Cơ Bản

## Khởi tạo & Clone

```bash
git init                      # Tạo Git repo mới trong folder hiện tại
git clone <url>               # Clone repo từ GitHub/GitLab
git clone <url> my-folder     # Clone vào folder tên cụ thể
```

## Vòng đời cơ bản

```
Working Directory → Staging Area → Local Repo → Remote Repo
     (edit)          (git add)     (git commit)   (git push)
```

## Các lệnh hàng ngày

```bash
# --- Xem trạng thái ---
git status                    # Xem file nào thay đổi
git diff                      # Xem chi tiết thay đổi (chưa stage)
git diff --staged             # Xem thay đổi đã stage

# --- Stage & Commit ---
git add file.py               # Stage 1 file
git add .                     # Stage tất cả thay đổi
git commit -m "Add feature"   # Commit với message
git commit -am "Fix bug"      # Add + Commit (chỉ file đã tracked)

# --- Xem lịch sử ---
git log                       # Xem lịch sử commit (đầy đủ)
git log --oneline             # Xem ngắn gọn
git log --oneline -10         # 10 commit gần nhất
git log --graph --oneline     # Xem dạng cây

# --- Undo ---
git restore file.py           # Bỏ thay đổi chưa stage
git restore --staged file.py  # Unstage file (giữ thay đổi)
git reset --soft HEAD~1       # Undo commit gần nhất (giữ code)
git reset --hard HEAD~1       # Undo commit + xóa code (CẨN THẬN!)
```

## .gitignore

```gitignore
# File tạo bởi Python
__pycache__/
*.pyc
.env

# IDE
.vscode/
.idea/

# Data
*.csv
*.parquet
data/

# OS
.DS_Store
Thumbs.db
```

---

## 💡 Tips

- Commit thường xuyên, message rõ ràng
- Mỗi commit nên là 1 thay đổi logic (không gộp nhiều feature)
- Luôn tạo `.gitignore` trước khi commit lần đầu
