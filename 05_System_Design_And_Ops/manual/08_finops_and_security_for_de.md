# 08 · FinOps (tối ưu chi phí cloud) và Security / IAM thực hành cho DE

**Bài toán.** Ở công ty vừa (Startup/SME) sếp soi từng trăm USD hóa đơn cloud mỗi tháng; ở tập đoàn và MNC (Shopee, MoMo, NAB, GFG, VinFast) interviewer luôn hỏi *"Nếu phải cắt 50% chi phí mà không giảm độ đúng?"* và *"Làm sao không lộ PII hay vượt quyền?"*. Bài này bổ sung góc nhìn thực chiến cho [07 · Capacity, recovery & migration](07_capacity_recovery_and_migration.md).

---

## Phần 1 · FinOps cho Data Engineer (tiền bay đi đâu?)

### 5 nguồn gây nổ hóa đơn phổ biến nhất

| Nền tảng | Bẫy đốt tiền điển hình | Cách kiểm tra & khắc phục ROI cao nhất |
| --- | --- | --- |
| **BigQuery** *(on-demand theo byte quét)* | `SELECT *`, thiếu filter cột partition, dbt full-refresh mỗi 10 phút, dashboard BI auto-refresh | Chỉ chọn cột cần thiết, bắt buộc `partition` filter (`require_partition_filter`), chuyển sang `incremental` + lookback, đặt `maximum_bytes_billed` và cache/BI pre-aggregation |
| **Snowflake** *(credit theo warehouse uptime)* | Warehouse cỡ `XL` chạy cho query 2 giây, không bật `auto_suspend`, để 10 job chạy rải rác suốt ngày | Chọn size nhỏ nhất đáp ứng SLO, `AUTO_SUSPEND = 60` giây, gom job batch chạy liền mạch, dùng query result cache & clustering hợp lý |
| **Object Storage (S3/GCS/ADLS)** | Hàng triệu file nhỏ (small files) đốt phí `LIST/PUT/GET`, cross-region egress, không dọn bản raw/snapshot cũ | Compact Parquet 128–512 MB, đặt compute **cùng region** với storage, cấu hình lifecycle tier (Standard → IA → Archive → Delete) |
| **Spark / Databricks / EMR** | Cluster chạy rảnh, autoscaling không có trần, shuffle khổng lồ vì thiếu filter sớm/skew | Dùng **job cluster** tự tắt sau khi xong thay vì interactive cluster treo cả ngày; lọc sớm, broadcast bảng nhỏ thật sự, đặt budget alert |
| **AI / Embedding / LLM Pipelines** | Re-embed toàn bộ kho tài liệu mỗi đêm, nhồi cả bảng thô vào prompt LLM | Lưu `content_hash` để chỉ re-embed phần đổi, chunk gọn, cache câu hỏi lặp theo `as_of`, dùng model nhỏ cho tác vụ phân loại/trích xuất đơn giản |

### Công thức nhẩm nhanh chi phí (dùng trong System Design)
- **Dung lượng/tháng (SI):** `events/s × 86.400 × avg_bytes × 30` (chia ~`5` nếu nén Parquet chuẩn).
- **BigQuery scan cost ước tính:** `(bytes_scanned_per_query / 1 TB) × queries_per_day × 30 × đơn_giá_mỗi_TB` *(kiểm giá mới nhất theo region khi tính thật)*.
- **Chi phí ẩn lớn nhất:** **tái chạy lỗi & backfill sai phạm vi** — một bug incremental chạy full-refresh cả năm lịch sử mỗi giờ có thể đắt gấp 100 lần chi phí lưu trữ cả năm!

---

## Phần 2 · Security, IAM và bảo vệ PII thực hành

### 1. Least Privilege & Phân tách môi trường
- Tách hoàn toàn **dev / staging / prod** (account/project/schema, credentials và service accounts riêng).
- **Không dùng wildcard `*`** trong IAM (`s3:*`, `bigquery.*`, `role/owner`). Chỉ cấp đúng quyền cần thiết: loader chỉ `Write` vào `raw/`, dbt chỉ `Read raw` + `Write analytics`, BI service account chỉ `Read gold/`.
- **Môi trường local / dev:** không bao giờ tải dữ liệu PII thật từ prod về laptop cá nhân; dùng dữ liệu synthetic hoặc sandbox đã mask.

### 2. RBAC vs ABAC vs Row/Column-Level Security

| Cơ chế | Ý nghĩa ngắn gọn | Ví dụ thực tế |
| --- | --- | --- |
| **RBAC** *(Role-Based)* | Gán quyền theo vai trò | `role_finance` đọc `gold_finance`; `role_analyst` chỉ đọc `gold_product` |
| **ABAC** *(Attribute-Based)* | Gán quyền theo thuộc tính/tag | Tự động chặn mọi role thiếu tag `pii_cleared` đọc cột gắn tag `PII` |
| **RLS** *(Row-Level Security)* | Lọc *dòng* theo người dùng | Nhân viên thị trường SG chỉ thấy dòng `market = 'SG'` (cực quan trọng cho multi-tenant & AI RAG!) |
| **CLS** *(Column-Level / Dynamic Masking)* | Ẩn/mask *cột* theo quyền | Support thấy `090****123`; kế toán/tuân thủ thấy số đầy đủ khi có audit log |

### 3. Secrets Management & Bảo vệ mã nguồn
- **Tuyệt đối không hardcode** API key, DB password, token trong code Python, SQL, Dockerfile hay DAG Airflow.
- Lưu ở Secret Manager (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault, Airflow Connections/Variables backend) và xoay khóa định kỳ.
- Bật pre-commit / CI secret scanning và `.gitignore` chặn `.env`, `.data/`, file dump CSV/Parquet cục bộ.

### 4. Bảo vệ PII qua các zone & quyền xóa (Right to Erasure)
- **Tách PII Vault:** lưu CCCD/SĐT/email ở bảng riêng mã hóa chặt; các bảng sự kiện/phân tích dùng `surrogate_id` hoặc hash có salt bí mật.
- **Nhớ vòng đời bản sao:** Khi khách yêu cầu xóa dữ liệu, phải tính cả **Raw backup, time-travel snapshot (Delta `VACUUM` / Iceberg expire snapshots), cache BI và Vector Index của AI**.
- **Ranh giới AI / MCP:** Luôn áp dụng **RLS + PII masking phía server dữ liệu trước khi đưa context cho LLM** — không bao giờ bảo LLM *"đừng tiết lộ dữ liệu của người khác"*.

### Checklist 60 giây trước khi chốt kiến trúc hoặc PR
- [ ] Có `budget alert` / giới hạn scan hoặc trần worker không?
- [ ] Query/model chạy incremental hay vô tình full-refresh cả lịch sử?
- [ ] Có mật khẩu, token hay PII thật trong code, log, test hoặc sample fixture không?
- [ ] Quyền đọc BI và AI tool đã khóa theo đúng `role` / `tenant` / `market` chưa?

Đọc tiếp: [07 · Capacity, recovery & migration](07_capacity_recovery_and_migration.md) · [09 · Ánh xạ AWS/GCP/Azure, IaC & Kubernetes cho DE](09_cloud_mapping_iac_and_k8s.md) · [Lineage & governance](../02_Lineage_And_Catalog/manual/01_governance_and_metric_changes.md).
