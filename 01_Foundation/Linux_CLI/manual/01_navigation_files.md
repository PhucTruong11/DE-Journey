# 📖 Navigation & File Management

## Di chuyển (Navigation)

```bash
pwd                        # In ra đường dẫn hiện tại
cd /home/user              # Di chuyển đến path tuyệt đối
cd Documents               # Di chuyển đến path tương đối
cd ..                      # Lên 1 cấp
cd ~                       # Về home directory
cd -                       # Quay lại folder trước đó
```

## Liệt kê (Listing)

```bash
ls                         # Liệt kê files
ls -l                      # Liệt kê chi tiết (permissions, size, date)
ls -la                     # Bao gồm hidden files (bắt đầu bằng .)
ls -lh                     # Human-readable size (KB, MB, GB)
ls -lt                     # Sắp xếp theo thời gian (mới nhất trước)
ls -lS                     # Sắp xếp theo kích thước (lớn nhất trước)
ls *.py                    # Chỉ file .py
```

## Quản lý File & Folder

```bash
# --- Tạo ---
touch file.txt             # Tạo file rỗng
mkdir data                 # Tạo folder
mkdir -p data/raw/2024     # Tạo nested folders

# --- Copy ---
cp file.txt backup.txt     # Copy file
cp -r folder/ folder_bk/   # Copy folder (recursive)

# --- Move / Rename ---
mv old.txt new.txt         # Đổi tên
mv file.txt /data/         # Di chuyển

# --- Xóa ---
rm file.txt                # Xóa file
rm -r folder/              # Xóa folder
rm -rf folder/             # Xóa force (KHÔNG hỏi — CẨN THẬN!)

# --- Xem kích thước ---
du -sh folder/             # Kích thước folder
du -sh *                   # Kích thước từng item
df -h                      # Dung lượng disk
```

## Tìm kiếm (Find)

```bash
find . -name "*.csv"                    # Tìm file .csv
find . -name "*.py" -type f             # Chỉ file (không folder)
find /data -size +100M                  # File > 100MB
find . -mtime -7                        # File sửa trong 7 ngày gần
find . -name "*.log" -delete            # Tìm và xóa
find . -name "*.py" -exec wc -l {} \;   # Tìm và đếm dòng
```

## Wildcard (Ký tự đại diện)

| Pattern | Ý nghĩa | Ví dụ |
|---------|---------|-------|
| `*` | Bất kỳ ký tự nào | `*.py` = tất cả file .py |
| `?` | Đúng 1 ký tự | `file?.txt` = file1.txt, fileA.txt |
| `[abc]` | 1 trong các ký tự | `file[123].txt` = file1.txt, file2.txt |
| `{a,b}` | Liệt kê | `*.{py,sql}` = tất cả .py và .sql |

---

## 💡 Tips

- `rm -rf /` = **XÓA TOÀN BỘ SYSTEM** — TUYỆT ĐỐI KHÔNG CHẠY
- Dùng `ls` trước `rm` để xác nhận file cần xóa
- `mkdir -p` tạo toàn bộ path nếu chưa có (không báo lỗi)
