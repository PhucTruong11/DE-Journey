# 📖 Git Nâng Cao

## Stash — Cất thay đổi tạm thời

```bash
git stash                     # Cất thay đổi hiện tại
git stash save "WIP: login"   # Cất với message
git stash list                # Xem danh sách stash
git stash pop                 # Lấy lại stash gần nhất + xóa
git stash apply               # Lấy lại stash gần nhất (không xóa)
git stash drop                # Xóa stash gần nhất
```

## Cherry-pick — Lấy commit cụ thể

```bash
git cherry-pick <commit-hash>   # Copy 1 commit từ branch khác vào branch hiện tại
```

## Reset vs Revert

```bash
# Reset — quay lại commit (XÓA lịch sử)
git reset --soft HEAD~1       # Undo commit, giữ staged changes
git reset --mixed HEAD~1      # Undo commit + unstage (default)
git reset --hard HEAD~1       # Undo commit + xóa code (NGUY HIỂM)

# Revert — tạo commit mới để undo (GIỮ lịch sử)
git revert <commit-hash>     # An toàn hơn cho shared branch
```

## Git Hooks

```bash
# Hooks nằm trong .git/hooks/
pre-commit      # Chạy trước commit (lint, format)
pre-push        # Chạy trước push (test)
commit-msg      # Validate commit message
```

## Git Tags

```bash
git tag v1.0.0                        # Tạo lightweight tag
git tag -a v1.0.0 -m "Release 1.0"   # Tạo annotated tag
git push origin v1.0.0                # Push tag lên remote
git tag -l                            # Liệt kê tags
```

## Git Bisect — Tìm commit gây bug

```bash
git bisect start
git bisect bad                  # Commit hiện tại bị bug
git bisect good <commit-hash>   # Commit trước đó không bug
# Git sẽ binary search → test → good/bad → tìm commit gây lỗi
git bisect reset                # Kết thúc
```

---

## 💡 Tips

- `git stash` rất hữu ích khi cần chuyển branch đột xuất
- Dùng `revert` trên branch đã push, dùng `reset` trên branch local
- Git hooks + pre-commit framework = tự động lint/format
