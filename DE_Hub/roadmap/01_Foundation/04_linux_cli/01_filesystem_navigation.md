## 1. Filesystem & Navigation

```bash
# Di chuyển
pwd                     # In thư mục hiện tại
cd /home/user/data      # Di chuyển đến thư mục
cd ..                   # Lên thư mục cha
cd ~                    # Về home directory
cd -                    # Quay lại thư mục trước

# Liệt kê
ls                      # Liệt kê file/thư mục
ls -la                  # Chi tiết + hidden files
ls -lh                  # Human-readable size
ls -lt                  # Sắp xếp theo thời gian

# Tạo, copy, move, xóa
mkdir -p data/raw/2024  # Tạo thư mục (kể cả parent)
cp file.csv backup/     # Copy file
cp -r folder/ backup/   # Copy thư mục
mv old.csv new.csv      # Đổi tên / di chuyển
rm file.csv             # Xóa file
rm -rf directory/       # Xóa thư mục (CẨN THẬN!)

# Xem thông tin
file data.csv           # Loại file
du -sh folder/          # Kích thước thư mục
df -h                   # Disk usage
wc -l data.csv          # Đếm số dòng
```

---
