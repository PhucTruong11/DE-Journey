# 03 · Star Schema, Snowflake, Galaxy và One Big Table (OBT)

**Bài toán.** Sau khi đã chốt grain và phân biệt fact/dimension ở [bài 01](01_modeling_for_questions.md), câu hỏi tiếp theo khi thiết kế Data Warehouse hoặc mart là: **nên tách bảng đến mức nào?** Có nên chuẩn hóa như hệ OLTP (3NF), giữ phẳng kiểu Star Schema, tách tiếp thành Snowflake, hay gộp luôn thành một bảng rộng (OBT) cho dashboard?

## Core · so sánh nhanh 5 mô hình thiết kế bảng

| Mô hình | Đặc điểm cấu trúc | Số JOIN khi truy vấn BI | Ưu điểm chính | Rủi ro / đánh đổi |
| --- | --- | --- | --- | --- |
| **3NF (Normalized)** | Tách bảng để loại bỏ trùng lặp tối đa (thường dùng ở OLTP/Core enterprise) | Rất nhiều (6–15+) | Tránh dị thường cập nhật, lưu trữ gọn | Truy vấn phân tích phức tạp, chậm với BI kéo-thả |
| **Star Schema** | 1 bảng Fact ở giữa nối trực tiếp (1 bước) tới các Dimension phẳng | Ít (2–5) | Dễ đọc, JOIN đơn giản, chuẩn vàng của BI & Kimball | Dimension có thể lặp lại text (ví dụ tên vùng, tên danh mục) |
| **Snowflake Schema** | Dimension được tách tiếp thành nhiều bảng con chuẩn hóa (`dim_product` → `dim_category` → `dim_brand`) | Trung bình–nhiều (4–10) | Giảm lặp thuộc tính dimension, dễ quản trị hierarchy lớn | Nhiều JOIN hơn, SQL dài hơn, khó đọc hơn cho người dùng cuối |
| **Galaxy / Fact Constellation** | Nhiều bảng Fact dùng chung các Dimension chuẩn hóa (*conformed dimensions*) | Theo từng quy trình | Phục vụ nhiều quy trình kinh doanh (`sales`, `refunds`, `inventory`) cùng chia sẻ `dim_date`, `dim_product` | Cần kiểm soát chặt fan-out nếu nối trực tiếp hai Fact (xem [bài 02](02_shared_dimensions_and_history.md)) |
| **OBT (One Big Table)** | Denormalize sẵn Fact + Dimensions thành một bảng rộng duy nhất | 0 JOIN | Truy vấn cực nhanh trên engine cột (BigQuery, ClickHouse, DuckDB), rất hợp BI/ML serving | Tốn dung lượng lưu lặp text; sửa thuộc tính dimension phải backfill cả bảng; dễ cộng nhầm nếu sai grain |

## Core · trực quan hóa Star vs Snowflake vs Galaxy

### Star Schema (khuyên dùng làm mặc định cho Mart)

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    DD["dim_date<br/>(date_key, day, month, quarter)"] --- F["fact_sales_line<br/>(line_id, date_key, product_key,<br/>customer_key, shop_key, qty, net_vnd)"]
    DP["dim_product<br/>(product_key, sku, brand, category)"] --- F
    DC["dim_customer<br/>(customer_key, segment, city)"] --- F
    DS["dim_shop<br/>(shop_key, shop_name, channel, region)"] --- F
```

- Mỗi khóa ngoại trong `fact_sales_line` trỏ đúng **1 dòng** trong mỗi `dim_*` (quan hệ N:1).
- `category`, `brand` nằm ngay trong `dim_product` nên BI lọc theo danh mục chỉ cần **1 JOIN**.

### Snowflake Schema (chuẩn hóa sâu hơn ở Dimension)

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    F["fact_sales_line"] --- DP["dim_product<br/>(product_key, sku, category_id)"]
    DP --- DCA["dim_category<br/>(category_id, category_name, group_id)"]
    DCA --- DG["dim_category_group<br/>(group_id, group_name)"]
```

Chỉ nên tách kiểu Snowflake khi thuộc tính con thực sự lớn, thay đổi độc lập, hoặc được dùng làm bảng tham chiếu/phân quyền riêng. Trong đa số warehouse hiện đại, chi phí lưu lặp vài MB text ở `dim_product` rẻ hơn nhiều so với chi phí JOIN và độ phức tạp câu query.

### Galaxy / Fact Constellation (nhiều Fact chung Dimension)

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    FS["fact_sales_line"] --- DD["dim_date"]
    FS --- DP["dim_product"]
    FR["fact_refund_line"] --- DD
    FR --- DP
    FI["fact_inventory_daily"] --- DD
    FI --- DP
```

Khi so sánh doanh số với tồn kho, **không JOIN trực tiếp `fact_sales_line` với `fact_inventory_daily`**; hãy tổng hợp từng Fact về cùng grain (`date_key × product_key`) rồi mới ghép.

## Core · SQL thực hành trên Star Schema (DuckDB / PostgreSQL)

Dùng cùng bài toán bán lẻ (`O1` có 2 lines, `O2` có 1 line, tổng thuần sau hoàn là `210.000 VND`):

```sql
WITH dim_product (product_key, sku, category) AS (
    VALUES
        (1, 'SKU-A', 'Accessory'),
        (2, 'SKU-B', 'Laptop')
),
dim_shop (shop_key, shop_name, channel) AS (
    VALUES
        (10, 'S1', 'web'),
        (20, 'S1', 'app')
),
fact_sales_line (line_id, order_id, order_date, product_key, shop_key, gross_vnd, refund_vnd) AS (
    VALUES
        ('L1', 'O1', DATE '2026-12-01', 1, 10, 100000, 20000),
        ('L2', 'O1', DATE '2026-12-01', 2, 10,  50000,     0),
        ('L3', 'O2', DATE '2026-12-02', 2, 20,  80000,     0)
)
SELECT
    f.order_date,
    s.channel,
    p.category,
    COUNT(DISTINCT f.order_id) AS order_count,
    SUM(f.gross_vnd) AS gross_vnd,
    SUM(f.refund_vnd) AS refund_vnd,
    SUM(f.gross_vnd - f.refund_vnd) AS net_vnd
FROM fact_sales_line AS f
INNER JOIN dim_product AS p
    ON f.product_key = p.product_key
INNER JOIN dim_shop AS s
    ON f.shop_key = s.shop_key
GROUP BY f.order_date, s.channel, p.category
ORDER BY f.order_date, s.channel, p.category;
```

Kiểm tra nhanh trước khi tin kết quả: tổng `gross_vnd` = `230.000`, `refund_vnd` = `20.000`, `net_vnd` = `210.000`. Nếu cột `category` của một đơn có cả hai loại sản phẩm thì `SUM(order_count)` theo `category` không cộng thẳng ra tổng số đơn toàn hệ thống (vì `O1` xuất hiện ở cả `Accessory` và `Laptop`).

## Advanced · Star Schema vs OBT trong hệ thống hiện đại

Với các engine columnar hiện đại (BigQuery, Snowflake, ClickHouse, DuckDB), **nén cột (RLE/dictionary encoding)** làm chi phí lưu text lặp trong OBT giảm mạnh và bỏ JOIN giúp query nhanh hơn. Tuy nhiên, **OBT không thay thế Star Schema ở lớp Core**:

- Giữ **Core layer dạng Star / Galaxy** (có `fct_*`, `dim_*`, SCD rõ ràng) để làm *single source of truth*, dễ cập nhật lịch sử và tái sử dụng cho nhiều câu hỏi.
- Chỉ materialize **OBT ở lớp Serving/Mart** (ví dụ `mart_sales_line_obt`) khi:
  - Team BI/dashboard chạy rất nhiều query lặp đi lặp lại trên cùng grain (`line` hoặc `order`).
  - Pipeline được tự động build lại qua dbt nên việc refresh khi dimension đổi không phải thao tác tay.
- **Bẫy thường gặp với OBT:** một dòng có grain là `order_line` nhưng lại lặp kèm cột `order_total` hoặc `daily_ad_spend`. Analyst vô tình `SUM(order_total)` sẽ nhân đôi/nhân ba số tiền.

## Checklist chọn mô hình khi phỏng vấn & làm dự án

1. **Một dòng đại diện cái gì (grain)?** Khóa chính là gì?
2. **Mặc định chọn Star Schema** cho Data Mart phục vụ BI (hoặc Galaxy khi có nhiều Fact dùng chung Dimension).
3. **Chỉ chuyển sang Snowflake** khi dimension có phân cấp phức tạp cần quản trị/phân quyền độc lập.
4. **Chỉ xuất thêm OBT** từ Star Schema khi cần tối ưu tốc độ đọc cho dashboard cụ thể hoặc bảng feature cho ML.
5. **Luôn dùng 3NF** cho lớp giao dịch (OLTP) và cân nhắc giữ normalized staging/core khi cần giảm trùng lặp nguồn.

Đọc tiếp: [Dùng chung dimension, bridge và hai trục thời gian](02_shared_dimensions_and_history.md) · [Modeling theo câu hỏi](01_modeling_for_questions.md) · [dbt sales ELT case](../../../04_Data_Processing/01_dbt/manual/06_sales_elt_case.md).
