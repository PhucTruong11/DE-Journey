## 3. awk & sed — Text Processing

### awk — Xử lý dữ liệu dạng cột

```bash
# Cú pháp: awk 'pattern {action}' file

# In cột 1 và 3
awk -F',' '{print $1, $3}' data.csv

# Filter theo điều kiện
awk -F',' '$3 > 1000 {print $1, $3}' sales.csv

# Tính tổng cột 3
awk -F',' '{sum += $3} END {print "Total:", sum}' sales.csv

# Đếm records theo category
awk -F',' '{count[$2]++} END {for (c in count) print c, count[c]}' data.csv

# Bỏ header
awk 'NR > 1' data.csv
```

### sed — Stream Editor

```bash
# Thay thế text
sed 's/old/new/' file.txt          # Thay thế lần đầu mỗi dòng
sed 's/old/new/g' file.txt         # Thay thế tất cả
sed -i 's/old/new/g' file.txt      # Thay thế in-place (ghi đè file)

# Xóa dòng
sed '1d' data.csv                  # Xóa dòng 1 (header)
sed '/^$/d' file.txt               # Xóa dòng trống

# In range
sed -n '10,20p' file.txt           # In dòng 10-20
```

---
