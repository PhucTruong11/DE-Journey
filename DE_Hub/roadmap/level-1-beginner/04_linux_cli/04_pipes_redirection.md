## 4. Pipes & Redirection

```bash
# Pipe (|) — output của lệnh trước = input của lệnh sau
cat data.csv | grep "active" | wc -l
# → Đọc file → lọc dòng "active" → đếm số dòng

# Ví dụ pipeline xử lý data
cat raw_data.csv \
  | tail -n +2 \               # Bỏ header
  | cut -d',' -f1,3,5 \        # Lấy cột 1, 3, 5
  | sort -t',' -k2 -rn \       # Sắp xếp giảm dần theo cột 2
  | head -100 \                 # Top 100
  > top_100.csv                 # Ghi ra file

# Redirection
command > file.txt              # Ghi output vào file (overwrite)
command >> file.txt             # Append vào file
command 2> error.log            # Redirect stderr
command > output.log 2>&1       # Redirect cả stdout + stderr
command < input.txt             # Dùng file làm input
```

---
