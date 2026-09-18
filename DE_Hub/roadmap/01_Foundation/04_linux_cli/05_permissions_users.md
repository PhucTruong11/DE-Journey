## 5. Permissions & Users

```bash
# Xem permissions
ls -la
# -rw-r--r-- 1 user group 1024 Jan 15 10:00 file.txt
# │╰─┬──╯╰─┬──╯╰─┬──╯
# │  │     │     │
# │ owner group  others
# │ (rwx) (rwx)  (rwx)
# file type (- file, d directory)

# r=read(4), w=write(2), x=execute(1)

# Thay đổi permissions
chmod 755 script.sh             # rwxr-xr-x
chmod 644 config.txt            # rw-r--r--
chmod +x script.sh              # Thêm quyền execute
chmod -R 755 folder/            # Recursive

# Thay đổi owner
chown user:group file.txt
chown -R user:group folder/

# Sudo — chạy với quyền root
sudo apt update
sudo systemctl restart postgresql
```

---
