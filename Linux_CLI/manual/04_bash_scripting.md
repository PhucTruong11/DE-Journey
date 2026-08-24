# 📖 Bash Scripting

## Script cơ bản

```bash
#!/bin/bash
# Dòng đầu tiên (shebang) cho hệ thống biết dùng bash

echo "Hello, Data Engineer!"
```

```bash
chmod +x script.sh    # Cấp quyền chạy
./script.sh           # Chạy script
```

## Variables

```bash
NAME="Truong"
DB_HOST="localhost"
DB_PORT=5432
TODAY=$(date +%Y-%m-%d)           # Command substitution

echo "Hello $NAME"
echo "Connecting to $DB_HOST:$DB_PORT"
echo "Date: $TODAY"
```

## If / Else

```bash
FILE="/data/daily.csv"

if [ -f "$FILE" ]; then
    echo "File exists, processing..."
    wc -l "$FILE"
elif [ -d "/data" ]; then
    echo "Directory exists but file missing"
else
    echo "Nothing found"
    exit 1
fi
```

| Condition | Ý nghĩa |
|-----------|---------|
| `-f file` | File tồn tại |
| `-d dir` | Directory tồn tại |
| `-z "$var"` | Biến rỗng |
| `-n "$var"` | Biến không rỗng |
| `$a -eq $b` | Bằng nhau (số) |
| `$a -gt $b` | Lớn hơn |
| `"$a" = "$b"` | Bằng nhau (chuỗi) |

## Loops

```bash
# For loop
for file in /data/*.csv; do
    echo "Processing $file"
    wc -l "$file"
done

# For loop với range
for i in {1..5}; do
    echo "Run $i"
done

# While loop
count=0
while [ $count -lt 5 ]; do
    echo "Count: $count"
    count=$((count + 1))
done
```

## Functions

```bash
process_file() {
    local file=$1
    local output=$2
    echo "Processing $file → $output"
    cp "$file" "$output"
}

process_file "raw.csv" "processed.csv"
```

## Ví dụ thực tế: ETL Script

```bash
#!/bin/bash
set -euo pipefail    # Dừng ngay khi lỗi

LOG_FILE="/var/log/etl_$(date +%Y%m%d).log"
DATA_DIR="/data/raw"
OUTPUT_DIR="/data/processed"

log() { echo "[$(date '+%H:%M:%S')] $1" | tee -a "$LOG_FILE"; }

log "=== ETL Started ==="

# Extract
log "Downloading data..."
curl -s "https://api.example.com/data" -o "$DATA_DIR/daily.json"

# Transform
log "Transforming..."
python3 /scripts/transform.py "$DATA_DIR/daily.json" "$OUTPUT_DIR/clean.csv"

# Validate
ROWS=$(wc -l < "$OUTPUT_DIR/clean.csv")
log "Output: $ROWS rows"

if [ "$ROWS" -lt 100 ]; then
    log "WARNING: Too few rows ($ROWS)!"
    exit 1
fi

log "=== ETL Completed ==="
```

---

## 💡 Tips

- `set -euo pipefail` ở đầu mỗi script (dừng khi lỗi, biến chưa define → lỗi)
- Luôn quote biến `"$VAR"` để tránh lỗi với khoảng trắng
- `$()` thay cho backtick `` ` ` `` (dễ đọc hơn, lồng được)
