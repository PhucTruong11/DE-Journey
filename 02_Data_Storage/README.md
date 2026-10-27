# Storage và modeling · phân biệt nơi lưu, format và bảng

| Phần | Câu hỏi kiến trúc | Đọc |
| --- | --- | --- |
| JSON/CSV/Parquet | Payload/file biểu diễn dữ liệu thế nào, schema/types và pattern đọc ra sao? | [Formats](01_Data_Formats/manual/README.md) |
| Data lake / object storage | Raw nằm đâu, metadata/replay/retention/access được giữ thế nào? | [Data Lake](02_Data_Lake/manual/README.md) |
| Warehouse/modeling | Target compute tổ chức facts/dimensions/marts để trả lời question ra sao? | [Warehouse](03_Data_Warehouse/manual/README.md) |
| Lakehouse | Table metadata/commit/catalog kết hợp files và engines thế nào? | [Lakehouse](04_Data_Lakehouse/manual/README.md) |

Storage, file format, table format, catalog và compute là các trách nhiệm khác nhau. [Kiến trúc tham chiếu](../05_System_Design_And_Ops/manual/01_reference_architectures.md) đặt chúng vào cùng flow.
