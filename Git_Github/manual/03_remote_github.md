# 📖 Remote & GitHub

## Remote — Kết nối với server

```bash
git remote -v                              # Xem remote hiện tại
git remote add origin <url>                # Thêm remote
git remote set-url origin <new-url>        # Đổi URL remote
```

## Push & Pull

```bash
git push origin main                       # Push lên remote
git push -u origin main                    # Push + set upstream (lần đầu)
git push                                   # Push (đã set upstream)

git pull origin main                       # Pull = fetch + merge
git fetch origin                           # Chỉ lấy thông tin (không merge)
```

## Pull Request Workflow (GitHub)

```
1. Tạo branch mới     → git checkout -b feature/add-api
2. Code & commit       → git add . && git commit -m "Add API endpoint"
3. Push branch         → git push -u origin feature/add-api
4. Tạo Pull Request    → Trên GitHub, click "New Pull Request"
5. Code review         → Team review, comment, suggest changes
6. Merge               → Approve → Merge → Delete branch
7. Pull main mới       → git checkout main && git pull
```

## Fork Workflow (Open Source)

```
1. Fork repo gốc       → GitHub: click "Fork"
2. Clone fork của mình  → git clone <fork-url>
3. Thêm upstream        → git remote add upstream <original-url>
4. Tạo branch & code    → git checkout -b fix/typo
5. Push lên fork        → git push origin fix/typo
6. Tạo PR từ fork       → GitHub: "New Pull Request" → base: original, head: fork
```

## SSH Key Setup

```bash
ssh-keygen -t ed25519 -C "your-email@example.com"  # Tạo SSH key
cat ~/.ssh/id_ed25519.pub                            # Copy public key
# → Paste vào GitHub Settings → SSH Keys
```

---

## 💡 Tips

- Luôn `git pull` trước khi bắt đầu code mới
- Mỗi PR nên nhỏ, tập trung 1 feature/fix
- Viết PR description rõ ràng: thay đổi gì, tại sao
