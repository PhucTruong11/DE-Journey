# 📖 Text Processing — grep, awk, sed

> Xử lý text là kỹ năng **cực kỳ quan trọng** cho DE — dùng để phân tích log, xử lý CSV, filter data.

## grep — Tìm kiếm text

```bash
grep "error" app.log                  # Tìm dòng chứa "error"
grep -i "error" app.log               # Không phân biệt hoa/thường
grep -n "error" app.log               # Hiện số dòng
grep -c "error" app.log               # Đếm số dòng match
grep -r "TODO" ./src/                 # Tìm recursive trong folder
grep -v "DEBUG" app.log               # Loại bỏ dòng chứa "DEBUG"
grep -E "error|warning" app.log       # Regex: error HOẶC warning
grep "^2024" data.csv                 # Dòng bắt đầu bằng "2024"
grep "\.csv$" filelist.txt            # Dòng kết thúc bằng ".csv"
```

## awk — Xử lý dữ liệu theo cột

```bash
# CSV: name,age,salary
awk -F',' '{print $1, $3}' data.csv         # In cột 1 và 3
awk -F',' '$3 > 50000' data.csv             # Lọc salary > 50000
awk -F',' '{sum+=$3} END {print sum}' data.csv  # Tổng salary
awk -F',' 'NR>1 {print $1}' data.csv        # Bỏ header (dòng 1)
awk '{print NR, $0}' file.txt               # Thêm số dòng
```

## sed — Tìm và thay thế

```bash
sed 's/old/new/' file.txt              # Thay thế lần đầu mỗi dòng
sed 's/old/new/g' file.txt             # Thay thế tất cả
sed -i 's/old/new/g' file.txt          # Thay thế trực tiếp trong file
sed '1d' file.txt                      # Xóa dòng 1
sed '/^$/d' file.txt                   # Xóa dòng trống
sed -n '5,10p' file.txt               # In dòng 5-10
```

## cat, head, tail, wc, sort

```bash
cat file.txt                # Xem toàn bộ file
head -20 file.txt           # 20 dòng đầu
tail -20 file.txt           # 20 dòng cuối
tail -f app.log             # Follow log realtime (rất hay dùng!)
wc -l file.txt              # Đếm số dòng
wc -w file.txt              # Đếm số từ
sort data.csv               # Sắp xếp
sort -t',' -k3 -n data.csv  # Sắp xếp theo cột 3 (numeric)
sort -u data.csv             # Sắp xếp + loại bỏ trùng
uniq                         # Loại bỏ dòng trùng liên tiếp
sort file | uniq -c          # Đếm số lần xuất hiện
```

## Pipe ( | ) — Kết hợp lệnh

```bash
# Đếm số lỗi trong log
grep "ERROR" app.log | wc -l

# Top 10 IP truy cập nhiều nhất
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -10

# Lọc CSV, lấy cột, sắp xếp
cat sales.csv | grep "2024" | awk -F',' '{print $2, $5}' | sort -t' ' -k2 -rn
```

---

## 💡 Tips

- `|` (pipe) là sức mạnh thực sự của Linux — kết hợp lệnh đơn giản thành công cụ mạnh
- `tail -f` là lệnh dùng nhiều nhất khi debug pipeline
- `grep -r "keyword" .` rất hữu ích khi tìm code
