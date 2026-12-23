# Linux CLI đủ dùng để hiểu runtime DE

Linux CLI giúp đọc trạng thái filesystem, process, logs và tài nguyên khi pipeline chạy trong server/container. Mục tiêu là chẩn đoán và hiểu ranh giới runtime; không xây một giáo trình quản trị hệ điều hành đầy đủ.

## Công đoạn, input và output

| Công đoạn | Input | Output / quyết định |
| --- | --- | --- |
| Run task | Command, environment, working directory | Process và exit code có ý nghĩa |
| Read/write data | Paths, permissions, mounts | File/batch output ở nơi downstream truy cập được |
| Diagnose | Logs, process status, CPU/RAM/disk | Phân biệt lỗi code, tài nguyên, quyền và kết nối |
| Remote/container context | Host/container identity | Biết lệnh đang chạy ở đâu và nhìn thấy filesystem nào |

## Concepts cần học

| Nhóm | Mức cần hiểu |
| --- | --- |
| Paths và filesystem | Absolute/relative paths, working directory, file/directory, mount/volume |
| File inspection | Xem đầu/cuối file, kích thước, timestamps, tìm text và file |
| Process | PID, parent/child, foreground/background, exit code, signals |
| Standard streams | stdin/stdout/stderr, pipe và redirect; logs không phải data contract |
| Permissions | Owner/group/read/write/execute, service account và least privilege |
| Environment | Biến môi trường/config, không đưa secret vào log |
| Resources | CPU, resident memory, disk space, I/O và process bị kill |
| Remote access | SSH context và credentials; không giả định local path có trên server |

Ví dụ chỉ để hiểu các loại bằng chứng:

```bash
pwd
ls -lh /data/raw
ps -eo pid,etime,rss,comm
```

Các lệnh minh họa không xác nhận file đã ghi xong, batch đủ dữ liệu hoặc business totals đúng. Cần manifest/commit marker/load protocol của pipeline.

## Liên hệ system architecture

- Scheduler và worker có thể ở process/container/host khác; file local của task trước không mặc định có ở task sau.
- Exit code 0 chỉ cho biết command thành công theo chương trình; vẫn cần quality/freshness checks.
- Thiếu disk, quyền ghi hoặc memory limit có thể làm load dở; reader phải biết khi nào output được công bố.
- Cron/scheduler kích hoạt công việc; không tự đảm bảo idempotency, source completeness hoặc retry an toàn.
- Khi xóa và tạo lại container, writable layer cũ mất theo container. Phân biệt với dừng và khởi động lại chính container đó. Dùng storage có vòng đời phù hợp cho input cần replay.

## Khi worker thứ hai không thấy file raw

Task A báo thành công và ghi vào đường dẫn nội bộ. Task B trên worker khác nhận đúng chuỗi đường dẫn nhưng không thấy file. So sánh nơi mount, quyền của danh tính chạy task, mã lô và kích thước ghi nhận trên hai worker. Nếu storage chỉ thuộc A, gửi URI của object đã commit và checksum cho B. Không đưa cả payload hoặc token lên log. Theo dõi đỉnh bộ nhớ cùng giới hạn của container khi xét lỗi thiếu RAM.

Tham khảo 14/12/2026 theo [Linux proc filesystem](https://www.kernel.org/doc/html/latest/filesystems/proc.html) và [Docker storage](https://docs.docker.com/engine/storage/).

## Cheatsheet lệnh DE hay dùng khi điều tra lỗi

| Tình huống | Lệnh mẫu |
| --- | --- |
| Kiểm dòng lỗi đầu/cuối & đếm dòng CSV | `head -n 5 data.csv`, `tail -n 20 app.log`, `wc -l data.csv` |
| Tìm nhanh lỗi hoặc lọc JSON log | `grep -iE "error\|traceback\|oom" pipeline.log`, `jq '.event_id, .status' sample.jsonl \| head` |
| Cắt cột, sắp xếp & tìm khóa trùng nhanh | `cut -d, -f1 data.csv \| sort \| uniq -d \| head` |
| Kiểm đĩa, RAM, dung lượng folder | `df -h`, `free -h`, `du -sh /data/*` |
| Tìm tiến trình đang chiếm cổng DB | `lsof -i :5432` hoặc `ss -tlnp` |
| Bọc bash script an toàn trong CI/Cron | `set -euo pipefail` *(dừng ngay khi lệnh lỗi, biến chưa khai báo hoặc lỗi trong pipe)* |

*Mã thoát (exit code) hay gặp:* `0` = thành công theo tiến trình (vẫn phải check data quality!), `1` = lỗi logic/script, `127` = không tìm thấy lệnh/sai `PATH`, `137` = bị kill do hết RAM (`OOMKilled`), `143` = nhận tín hiệu dừng `SIGTERM`.

## Đủ hiểu khi

- Nói được task chạy ở host/container nào, dùng environment nào và ghi vào đâu.
- Phân biệt lỗi permission, path/mount, process exit và tài nguyên cạn.
- Biết cách tìm logs và exit status để khoanh stage lỗi.
- Giải thích được vì sao shared storage và publish contract quan trọng cho nhiều workers.

Liên kết: [Python I/O và runtime](../../01_Python/manual/02_data_io_and_reliability.md) · [Git và thay đổi pipeline](../../04_Git/manual/README.md) · [Lộ trình DE](../../../DE_Hub/README.md).
