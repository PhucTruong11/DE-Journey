## 5. Các lệnh hữu ích

```bash
# Undo
git checkout -- file.py         # Discard changes (chưa stage)
git reset HEAD file.py          # Unstage file
git reset --soft HEAD~1         # Undo commit (giữ changes)
git reset --hard HEAD~1         # Undo commit (XÓA changes - CẨN THẬN)
git stash                       # Tạm lưu changes
git stash pop                   # Khôi phục changes

# Rebase (giữ history sạch)
git rebase main                 # Rebase branch hiện tại lên main
git rebase -i HEAD~3            # Interactive rebase 3 commits gần nhất
```

---
