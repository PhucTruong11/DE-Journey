## 7. Cron Jobs — Lập lịch tác vụ

```bash
# Mở crontab editor
crontab -e

# Cú pháp: * * * * * command
# ┌───── phút (0-59)
# │ ┌───── giờ (0-23)
# │ │ ┌───── ngày trong tháng (1-31)
# │ │ │ ┌───── tháng (1-12)
# │ │ │ │ ┌───── ngày trong tuần (0-7, 0&7=Sunday)
# │ │ │ │ │
# * * * * * command

# Ví dụ
0 6 * * *   /home/user/scripts/daily_etl.sh    # Mỗi ngày 6h sáng
*/15 * * * * /home/user/scripts/check_data.sh   # Mỗi 15 phút
0 0 1 * *   /home/user/scripts/monthly_report.sh # Ngày 1 mỗi tháng
0 */2 * * * /home/user/scripts/sync_data.sh     # Mỗi 2 giờ

# Xem crontab hiện tại
crontab -l

# Redirect output to log
0 6 * * * /home/user/etl.sh >> /var/log/etl.log 2>&1
```

**⚠️ Lưu ý:**
- Cron dùng PATH tối thiểu — luôn dùng absolute path
- Log output để debug
- Trong thực tế DE, dùng **Airflow** thay vì cron cho pipeline orchestration

---
