# 📊 Business Intelligence & Data Serving

> Level: **Intermediate** | Thời gian gợi ý: **1–2 tuần**

---

## 📌 Vị trí trong Data Engineering Lifecycle

```
Data Generation → Data Storage → Data Ingestion → [DATA SERVING] ← Bạn đang ở đây
```

**Data Serving** là giai đoạn cuối cùng — đưa dữ liệu đã xử lý đến tay người dùng cuối (analysts, business teams, ML engineers). Đây là nơi **giá trị thực sự được tạo ra**.

---

## 1. Các hình thức Data Serving

| Hình thức | Mô tả | Dành cho |
|---|---|---|
| **BI Dashboards** | Báo cáo trực quan, charts, KPI | Business, Management |
| **SQL Analytics** | Ad-hoc query trên DWH | Data Analysts |
| **APIs** | Cung cấp data cho applications | Developers |
| **ML Feature Store** | Dữ liệu cho mô hình ML | Data Scientists |
| **Reverse ETL** | Đưa data ngược về operational tools | Marketing, Sales |
| **Exports** | CSV, Excel cho downstream | Finance, Operations |

---

## 2. BI Tools — Lựa chọn phù hợp

### Bảng so sánh

| Tool | Loại | Điểm mạnh | Điểm yếu | Phù hợp |
|---|---|---|---|---|
| **Microsoft Power BI** | Commercial | Phổ biến nhất doanh nghiệp, tích hợp Excel/Azure | License tốn kém, phụ thuộc Microsoft | Enterprise, Corporate BI |
| **Tableau** | Commercial | Visualization đẹp, UX tốt nhất | Đắt nhất trong nhóm | Analytics-heavy team |
| **Looker** (Google) | Commercial | Semantic layer (LookML), tốt BigQuery | Cần học LookML | GCP stack |
| **Apache Superset** | Open-source | Free, tự host, nhiều chart types | Setup phức tạp hơn | Startup, self-hosted |
| **Metabase** | Open-source | Dễ setup nhất, non-tech users dùng được | Ít tính năng nâng cao | Team nhỏ |
| **Streamlit** | Python library | Tạo data app bằng Python thuần | Không phải "BI tool" truyền thống | DE/DS muốn share insights |
| **Grafana** | Open-source | Monitoring dashboards, time-series | Không phải cho business BI | Ops, monitoring |

> **Lời khuyên:** Học **Power BI** hoặc **Tableau** vì đây là yêu cầu phổ biến trong JD tuyển dụng. **Superset** tốt nếu muốn open-source.

---

## 3. Semantic Layer — Khái niệm quan trọng

Semantic Layer là lớp **định nghĩa business metrics** — đứng giữa data warehouse và BI tool.

```
Data Warehouse (raw tables)
        ↓
  Semantic Layer        ← Nơi định nghĩa: "Revenue = sum(amount) WHERE status='completed'"
  (LookML, dbt metrics)
        ↓
   BI Tools             ← Analysts kéo thả, không cần biết SQL phức tạp
```

### dbt Metrics (ví dụ)

```yaml
# models/metrics.yml
metrics:
  - name: monthly_revenue
    label: Monthly Revenue
    model: ref('fct_orders')
    description: "Tổng doanh thu theo tháng"
    type: sum
    sql: amount
    timestamp: order_date
    time_grains: [day, week, month, quarter, year]
    filters:
      - field: status
        operator: '='
        value: "'completed'"
    dimensions:
      - category
      - region
      - customer_segment
```

---

## 4. Apache Superset — Thực hành

### Setup với Docker

```yaml
# docker-compose.yml
services:
  superset:
    image: apache/superset:latest
    environment:
      SUPERSET_SECRET_KEY: "your-secret-key-here"
    ports:
      - "8088:8088"
    volumes:
      - superset_home:/app/superset_home
    command: >
      sh -c "superset db upgrade &&
             superset fab create-admin --username admin --firstname Admin --lastname User --email admin@example.com --password admin &&
             superset init &&
             superset run -h 0.0.0.0 -p 8088"

volumes:
  superset_home:
```

```bash
docker-compose up -d
# Truy cập: http://localhost:8088 (admin/admin)
```

### Kết nối với PostgreSQL/BigQuery

```python
# Connection string trong Superset UI:
# PostgreSQL:
postgresql://user:password@host:5432/database

# BigQuery:
bigquery://project-id

# Snowflake:
snowflake://user:password@account/database/schema
```

---

## 5. Streamlit — Tạo Data App bằng Python

Streamlit cho phép DE/DS tạo interactive web app data chỉ với Python.

```python
# app.py
import streamlit as st
import pandas as pd
import plotly.express as px
import psycopg2
from datetime import date, timedelta

# ─── Page Config ───────────────────────────────────────────────
st.set_page_config(
    page_title="Sales Dashboard",
    page_icon="📊",
    layout="wide"
)

# ─── Data Loading ───────────────────────────────────────────────
@st.cache_data(ttl=3600)  # Cache 1 giờ
def load_sales_data(start_date: date, end_date: date) -> pd.DataFrame:
    conn = psycopg2.connect(st.secrets["database"]["url"])
    query = f"""
        SELECT
            DATE_TRUNC('day', created_at) AS date,
            category,
            SUM(amount) AS revenue,
            COUNT(*) AS orders
        FROM fct_orders
        WHERE created_at BETWEEN '{start_date}' AND '{end_date}'
          AND status = 'completed'
        GROUP BY 1, 2
        ORDER BY 1
    """
    return pd.read_sql(query, conn)

# ─── Sidebar Filters ───────────────────────────────────────────
st.sidebar.title("Filters")
date_range = st.sidebar.date_input(
    "Date Range",
    value=(date.today() - timedelta(days=30), date.today())
)
selected_categories = st.sidebar.multiselect(
    "Categories",
    options=["Electronics", "Clothing", "Food", "Books"],
    default=["Electronics", "Clothing"]
)

# ─── Main Dashboard ───────────────────────────────────────────
st.title("📊 Sales Dashboard")

df = load_sales_data(*date_range)
df_filtered = df[df["category"].isin(selected_categories)]

# KPI Cards
col1, col2, col3 = st.columns(3)
col1.metric("Total Revenue", f"${df_filtered['revenue'].sum():,.0f}")
col2.metric("Total Orders", f"{df_filtered['orders'].sum():,}")
col3.metric("Avg Order Value",
    f"${df_filtered['revenue'].sum()/df_filtered['orders'].sum():,.2f}")

# Revenue Chart
fig = px.line(
    df_filtered.groupby("date")["revenue"].sum().reset_index(),
    x="date", y="revenue",
    title="Daily Revenue Trend"
)
st.plotly_chart(fig, use_container_width=True)

# Category Breakdown
col4, col5 = st.columns(2)
with col4:
    fig2 = px.pie(
        df_filtered.groupby("category")["revenue"].sum().reset_index(),
        values="revenue", names="category",
        title="Revenue by Category"
    )
    st.plotly_chart(fig2)

with col5:
    st.dataframe(
        df_filtered.groupby("category").agg(
            revenue=("revenue", "sum"),
            orders=("orders", "sum")
        ).sort_values("revenue", ascending=False),
        use_container_width=True
    )
```

```bash
# Chạy app
pip install streamlit plotly psycopg2-binary
streamlit run app.py
```

---

## 6. Performance Best Practices cho BI

### Cached vs Live Queries

| Chiến lược | Mô tả | Khi dùng |
|---|---|---|
| **Cached / Materialized** | Query chạy trước, cache kết quả | Dashboard hàng ngày, KPI cố định |
| **Live Query** | Query chạy thời gian thực | Cần data fresh, ad-hoc analysis |

```sql
-- Materialized View cho dashboard performance
CREATE MATERIALIZED VIEW mv_daily_kpi AS
SELECT
    DATE_TRUNC('day', created_at) AS report_date,
    category,
    SUM(amount) AS total_revenue,
    COUNT(DISTINCT order_id) AS order_count,
    COUNT(DISTINCT customer_id) AS unique_customers,
    AVG(amount) AS avg_order_value
FROM fct_orders
WHERE status = 'completed'
GROUP BY 1, 2;

-- Refresh theo schedule (Airflow DAG)
REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_kpi;

-- Index để query nhanh
CREATE INDEX idx_mv_daily_kpi_date ON mv_daily_kpi(report_date);
CREATE INDEX idx_mv_daily_kpi_category ON mv_daily_kpi(category);
```

### BigQuery — Tối ưu cho BI

```sql
-- Tạo BI-optimized table
CREATE TABLE analytics.bi_daily_sales
PARTITION BY report_date
CLUSTER BY category, region
AS
SELECT
    DATE(created_at) AS report_date,
    category,
    region,
    SUM(amount) AS revenue,
    COUNT(*) AS orders
FROM `project.mart.fct_orders`
WHERE status = 'completed'
GROUP BY 1, 2, 3;

-- BI query chỉ scan partition cần thiết
SELECT category, SUM(revenue)
FROM analytics.bi_daily_sales
WHERE report_date = '2024-01-15'  -- Chỉ scan 1 partition
GROUP BY category;
```

---

## 7. Role-Based Access cho BI Reports

```sql
-- PostgreSQL: tạo role cho từng loại user
CREATE ROLE bi_viewer;
CREATE ROLE bi_analyst;

-- bi_viewer: chỉ xem pre-built reports (masked data)
GRANT SELECT ON mv_daily_kpi TO bi_viewer;
GRANT SELECT ON vw_orders_masked TO bi_viewer;

-- bi_analyst: xem thêm staging layer, không thấy raw PII
GRANT SELECT ON SCHEMA mart TO bi_analyst;
GRANT SELECT ON SCHEMA staging TO bi_analyst;
REVOKE SELECT ON staging.raw_users FROM bi_analyst;

-- Gán role
GRANT bi_viewer TO user_manager;
GRANT bi_analyst TO user_analyst;
```

---

## ✅ Checklist

- [ ] Hiểu vị trí của Data Serving trong Data Engineering Lifecycle
- [ ] Biết sự khác biệt giữa các BI tools (Power BI, Tableau, Superset)
- [ ] Kết nối được 1 BI tool với PostgreSQL/BigQuery
- [ ] Tạo được Materialized View để tối ưu BI query
- [ ] Hiểu khái niệm Semantic Layer
- [ ] Tạo được app đơn giản với Streamlit
- [ ] Setup role-based access cho BI layer
- [ ] Biết khi nào dùng cached vs live query
