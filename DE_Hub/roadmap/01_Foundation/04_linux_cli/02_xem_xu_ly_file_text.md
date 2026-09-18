## 2. Xem & Xử lý file text

```bash
# Xem file
cat file.csv                    # Xem toàn bộ
head -20 file.csv               # 20 dòng đầu
tail -20 file.csv               # 20 dòng cuối
tail -f /var/log/pipeline.log   # Theo dõi log real-time
less file.csv                   # Xem có phân trang

# Tìm kiếm text
grep "ERROR" pipeline.log                # Tìm dòng chứa "ERROR"
grep -i "error" pipeline.log             # Case-insensitive
grep -c "ERROR" pipeline.log             # Đếm số dòng match
grep -r "TODO" src/                      # Tìm đệ quy trong thư mục
grep -v "DEBUG" pipeline.log             # Loại bỏ dòng chứa "DEBUG"
grep -E "ERROR|WARN" pipeline.log        # Regex: OR

# Sắp xếp & loại bỏ trùng
sort data.csv                   # Sắp xếp
sort -t',' -k3 -n data.csv     # Sắp xếp theo cột 3, dạng số
uniq                            # Loại bỏ dòng trùng liên tiếp
sort data.csv | uniq -c         # Đếm số lần xuất hiện

# Cắt & chọn cột
cut -d',' -f1,3 data.csv       # Lấy cột 1 và 3 (delimiter: dấu phẩy)
```

---
