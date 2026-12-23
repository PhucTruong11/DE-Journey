# 01 · Zones, layout, partitioning và tránh Data Swamp

**Bài toán.** Team bắt đầu đổ CSV, JSON từ API và export PostgreSQL vào một bucket S3/object storage. Ba tháng sau không ai biết file nào là bản mới nhất, job đọc bị chậm vì hàng trăm nghìn file vài KB, và analyst sợ không dám truy vấn vì thiếu schema lẫn owner. Bài này bổ sung cách tổ chức thực tế cho [tổng quan Data Lake](README.md).

## Core · phân tầng zone trong Data Lake

Zone tổ chức dữ liệu theo **mức độ tin cậy và hợp đồng sử dụng**, không phải theo tên team hay ngày tạo thư mục.

| Zone | Thường gọi là | Mức xử lý | Hợp đồng & quyền đọc |
| --- | --- | --- | --- |
| Raw / Landing | Bronze (thô) | Giữ nguyên payload/envelope từ nguồn + metadata lô | Append-only, giữ dấu vết nguồn để replay; hạn chế quyền đọc (có thể chứa PII) |
| Curated / Standardized | Silver | Đã parse kiểu, chuẩn hóa múi giờ/tiền tệ, dedup, tách dòng lỗi ra quarantine | Schema có version, lưu dạng columnar (Parquet) để engine quét hiệu quả |
| Serving / Consumption | Gold | Facts, dimensions, marts đã qua quality gate phục vụ BI/ML | Contract ổn định, owner rõ, chỉ công bố lô/snapshot đã đối soát |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    S["DB / API / Files"] --> R["Raw zone<br/>(JSON/CSV + _manifest.json)"]
    R -->|"parse · dedup · mask PII"| C["Curated zone<br/>(Parquet · typed)"]
    R -.->|"dòng lỗi"| Q["Quarantine zone<br/>(error reason + batch_id)"]
    C -->|"model · aggregate · gate"| G["Serving zone<br/>(marts · features)"]
    G --> B["SQL / BI / ML"]
```

Lưu ý: Bronze/Silver/Gold là **ranh giới trách nhiệm logic**. Không nhất thiết phải nhân đôi dữ liệu vật lý ở cả ba nơi nếu một bước có thể là view hoặc table trên cùng engine.

## Core · layout đường dẫn và bài toán Small Files

### Tổ chức path phục vụ truy vấn và replay

Đặt tên theo hướng `zone / source / entity / partition / batch` để dễ cấp quyền theo prefix, dễ dọn retention và dễ nạp lại đúng một ngày/nguồn:

```text
s3://company-lake/
├── raw/
│   └── orders_api/orders/ingest_date=2026-12-09/batch_id=b20261209_01/
│       ├── part-000.jsonl.gz
│       ├── part-001.jsonl.gz
│       └── _manifest.json          # checksum, row_count, extract_window, schema_version
├── curated/
│   └── commerce/order_lines/order_date=2026-12-09/
│       └── data_000.parquet
└── quarantine/
    └── orders_api/orders/ingest_date=2026-12-09/batch_id=b20261209_01/
        └── invalid_rows.jsonl
```

### Quy tắc partitioning và tránh small files

Object storage tính tiền và độ trễ theo **mỗi lượt `LIST` / `GET` request**. Có 100.000 file Parquet nặng 50 KB sẽ đọc chậm hơn gấp nhiều lần so với vài file 128 MB–512 MB.

| Triệu chứng | Nguyên nhân phổ biến | Cách xử lý |
| --- | --- | --- |
| Job đọc chậm dù tổng dung lượng chỉ vài GB | Partition quá mịn (ví dụ theo `hour`, `shop_id`, `user_id`) sinh ra quá nhiều file nhỏ | Giảm cấp partition (ví dụ `date` hoặc `month`); chạy compaction gộp file |
| Quét dư nhiều byte khi lọc ngày | Không partition hoặc dùng cột filter không khớp partition key | Partition theo cột lọc phổ biến nhất có cardinality vừa phải (thường là ngày nghiệp vụ hoặc ngày ingest ở raw) |
| Đọc phải dữ liệu dở dang khi loader đang ghi | Reader quét cả thư mục thay vì đọc theo danh sách file đã chốt | Chỉ đọc các file liệt kê trong `_manifest.json` hoặc nâng cấp lên table format ([Iceberg](../../05_Iceberg/manual/README.md)) |

**Ngưỡng tham khảo thực tế:** với dữ liệu batch phân tích trên Parquet, mục tiêu mỗi file thường nằm khoảng **128 MB – 512 MB** (tối đa ~1 GB). Không cần partition cho bảng nhỏ dưới vài trăm MB.

## Core · atomic batch bằng manifest

Một file ghi xong chưa chứng minh cả lô đã xong. Cách gọn nhất trên Data Lake thuần (khi chưa dùng Iceberg/Delta) là ghi data files trước, kiểm checksum/count xong mới ghi `_manifest.json` làm tín hiệu hoàn tất:

```json
{
  "dataset": "orders_api.orders",
  "batch_id": "b20261209_01",
  "extract_window": { "from": "2026-12-09T00:00:00Z", "to": "2026-12-10T00:00:00Z" },
  "schema_version": "v2",
  "row_count": 48210,
  "files": [
    { "path": "part-000.jsonl.gz", "bytes": 1842210, "sha256": "..." },
    { "path": "part-001.jsonl.gz", "bytes": 1791044, "sha256": "..." }
  ],
  "committed_at": "2026-12-10T00:04:12Z"
}
```

Khi loader crash giữa chừng, `_manifest.json` chưa tồn tại nên reader sẽ không đọc phải lô thiếu. Chi tiết cách tiêu thụ manifest bằng DuckDB xem ở [DuckDB](../../10_DuckDB/manual/README.md).

## Advanced · phân biệt Data Lake chuẩn với Data Swamp

**Data Swamp (đầm lầy dữ liệu)** xảy ra khi dữ liệu được đổ vào lake nhanh hơn khả năng quản trị: không rõ định nghĩa, không có owner, schema thay đổi âm thầm và không biết dữ liệu có đáng tin không.

| Dấu hiệu Data Swamp | Cách phòng tránh tối thiểu |
| --- | --- |
| Nhiều bản copy kiểu `orders_final_v2_new.csv` | Quy ước path duy nhất + versioning qua batch/snapshot |
| Không biết bảng có cột gì, đơn vị là VND hay nghìn VND | Ghi schema + grain + unit contract cạnh dataset (catalog/YAML) |
| Chứa PII lẫn lộn với dữ liệu phân tích | Tách prefix, mã hóa/mask trước Curated zone, kiểm soát IAM theo zone |
| Giữ dữ liệu vô thời hạn làm phình hóa đơn | Lifecycle policy: ví dụ Standard → Infrequent Access → Archive/Delete theo quy định lưu trữ |
| Pipeline hỏng âm thầm, reader vẫn đọc dữ liệu cũ/thiếu | Quality gate + freshness alert + tách vùng Quarantine |

## Checkpoints chi phí & quyết định thiết kế

- Storage rẻ trên object storage **không đồng nghĩa tổng chi phí thấp**: phải tính cả chi phí API request (`LIST`/`PUT`/`GET`), cross-region transfer/egress, compute quét dữ liệu và công vận hành.
- **Dùng Data Lake thuần (files + manifest)** khi chỉ có một vài pipeline đơn giản, ghi theo batch append-only.
- **Chuyển lên Lakehouse** khi bắt đầu cần `UPDATE`/`DELETE`, nhiều writer ghi đồng thời, schema evolution an toàn hoặc nhiều engine cùng đọc: xem [So sánh Warehouse · Lake · Lakehouse](../../04_Data_Lakehouse/manual/01_warehouse_lake_lakehouse_comparison.md).

Đọc tiếp: [Data Warehouse vs Data Lake vs Lakehouse](../../04_Data_Lakehouse/manual/01_warehouse_lake_lakehouse_comparison.md) · [Formats & schema drift](../../01_Data_Formats/manual/01_representation_schema_and_drift.md) · [Tổng quan Data Lake](README.md).
