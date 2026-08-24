# 📘 Data Formats — Manual Tổng Quan

> Folder này chứa kiến thức về các định dạng dữ liệu mà Data Engineer thường xuyên làm việc.

---

## 🎯 Mục Tiêu

- Phân biệt Row-based vs Column-based storage
- Thành thạo CSV, JSON, XML
- Hiểu Big Data formats: Parquet, Avro, ORC
- Biết khi nào dùng format nào

---

## 📂 Cấu Trúc Folder

```
Data_Formats/
└── manual/
    ├── README.md              ← 📘 Bạn đang ở đây
    ├── 01_csv_json_xml.md     ← CSV, JSON, XML — đọc/ghi với Python
    └── 02_parquet_avro.md     ← Parquet, Avro, ORC — Big Data formats
```

---

## 🔗 Liên Kết Với DE_Hub

- 📄 Roadmap: `DE_Hub/roadmap/level-1-beginner/07_data_formats/`

---

## ⚡ So Sánh Nhanh

| Format | Loại | Đọc bởi con người? | Tốc độ | Kích thước | Dùng khi |
|--------|------|-------------------|--------|-----------|---------|
| **CSV** | Row-based, text | ✅ Dễ đọc | Chậm | Lớn | Trao đổi data nhỏ, Excel |
| **JSON** | Text | ✅ Dễ đọc | Chậm | Lớn | API response, config, NoSQL |
| **XML** | Text | ⚠️ Khá rối | Chậm | Rất lớn | Legacy systems, SOAP |
| **Parquet** | Column-based, binary | ❌ | Rất nhanh | Rất nhỏ | Analytics, Data Lake, Spark |
| **Avro** | Row-based, binary | ❌ | Nhanh | Nhỏ | Kafka, streaming, schema evolution |
| **ORC** | Column-based, binary | ❌ | Rất nhanh | Rất nhỏ | Hive, Hadoop ecosystem |

## Row-based vs Column-based

```
Row-based (CSV, Avro):          Column-based (Parquet, ORC):
┌──────┬─────┬────────┐         ┌──────┬──────┬──────┐
│ name │ age │ salary │         │ name │ name │ name │  → Cột name
├──────┼─────┼────────┤         ├──────┼──────┼──────┤
│ An   │  25 │ 50000  │         │ age  │ age  │ age  │  → Cột age
│ Binh │  30 │ 60000  │         ├──────┼──────┼──────┤
│ Cuong│  28 │ 55000  │         │salary│salary│salary│  → Cột salary
└──────┴─────┴────────┘         └──────┴──────┴──────┘

Tốt cho: INSERT, full row read     Tốt cho: SELECT cột cụ thể, analytics
```

> 🎯 **Quy tắc**: Analytics/BI → **Parquet**. Streaming/Kafka → **Avro**. Trao đổi nhỏ → **CSV/JSON**.
