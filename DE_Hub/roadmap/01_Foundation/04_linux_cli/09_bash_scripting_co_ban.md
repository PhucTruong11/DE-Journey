## 9. Bash Scripting cơ bản

```bash
#!/bin/bash
# daily_etl.sh — Script ETL hàng ngày

set -euo pipefail  # Dừng khi có lỗi, biến undefined, pipe fail

# Variables
DATE=$(date +%Y-%m-%d)
DATA_DIR="/data/raw/${DATE}"
LOG_FILE="/var/log/etl/${DATE}.log"

# Functions
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

check_file() {
    if [ ! -f "$1" ]; then
        log "ERROR: File not found: $1"
        exit 1
    fi
}

# Main
log "Starting daily ETL..."

# Create directories
mkdir -p "$DATA_DIR"

# Download data
log "Downloading data..."
curl -s "https://api.example.com/data?date=${DATE}" \
    -o "${DATA_DIR}/raw.json" \
    -H "Authorization: Bearer ${API_TOKEN}"

check_file "${DATA_DIR}/raw.json"

# Process
log "Processing data..."
python3 /scripts/transform.py \
    --input "${DATA_DIR}/raw.json" \
    --output "${DATA_DIR}/processed.parquet"

# Cleanup old data (keep 30 days)
find /data/raw/ -type d -mtime +30 -exec rm -rf {} +

log "ETL completed successfully!"
```

**⚠️ Lưu ý:**
- Luôn bắt đầu với `set -euo pipefail`
- Dùng `"$VARIABLE"` (có quotes) để tránh word splitting
- Log mọi bước quan trọng
- Xử lý error cases

---
