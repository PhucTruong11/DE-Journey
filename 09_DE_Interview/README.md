# Luyện phỏng vấn Data Engineer

**Bắt đầu bằng một câu.** Dashboard hôm nay tăng 60% lượt tìm kiếm. Bạn sẽ khuyên Product làm gì trong 90 giây tới? Nói câu trả lời trước, rồi mở [Q05 trong phần nghiệp vụ](01_business_grain.md). Nếu câu trả lời chưa chỉ ra cách phân biệt người dùng tìm nhiều hơn với hệ thống ghi sự kiện hai lần, hãy thử lại với ví dụ cụ thể.

[Thư viện DE](../README.md) · [Lộ trình Core và Advanced](../DE_Hub/README.md) · [Viết SQL và Python](10_live_coding.md) · [Phỏng vấn mô phỏng](11_mock_interviews.md)

## 72 câu chính và 72 câu đào sâu

Mỗi nhóm có 2 câu cơ bản, 3 câu ứng dụng và 3 câu chuyên sâu. Mở đáp án đầu để xem gợi ý và câu hỏi tiếp. Thử trả lời khi giả định thay đổi rồi bấm **Hỏi tiếp** để đối chiếu lần hai.

| Câu | Chủ đề | Trọng tâm |
| --- | --- | --- |
| Q01–Q08 | [Business, insight và grain](01_business_grain.md) | Quyết định, mẫu số, phân bổ, A/B test, đính chính |
| Q09–Q16 | [SQL và mô hình dữ liệu](02_sql_modeling.md) | JOIN, đồng hạng, window, SCD, đọc nhất quán |
| Q17–Q24 | [Python, API và ingestion](03_python_ingestion.md) | Quota, phân trang, đổi schema, checkpoint, replay |
| Q25–Q32 | [Airflow, dbt và phát hành](04_airflow_dbt.md) | Phụ thuộc, snapshot, freshness, macro, artifact |
| Q33–Q40 | [Warehouse, lakehouse và Spark](05_storage_compute.md) | Spark skew, broadcast, Iceberg, so sánh engine |
| Q41–Q48 | [Kafka, Flink và CDC](06_streaming.md) | Offset, event time, cửa sổ, TTL, lỗi sau khi ghi |
| Q49–Q56 | [System design, độ tin cậy và chi phí](07_system_design_ops.md) | SLA, tải, phân quyền, đổi schema và chuyển kho |
| Q57–Q64 | [Bảo vệ LapLapTech và Stock_Prediction](08_projects.md) | Bằng chứng từ hai case study, lookback và độ phủ |
| Q65–Q72 | [AI/ML, giao tiếp và trách nhiệm](09_ml_behavior.md) | Rò rỉ dữ liệu tương lai, RAG, bất đồng và báo sự cố |

## Chọn theo buổi sắp phỏng vấn

| Thời gian tự luyện | Thứ tự gợi ý |
| --- | --- |
| 20 phút giới thiệu dự án | [Q57, Q58, Q61, Q62, Q64](08_projects.md). Mỗi câu 90 giây, sau đó đưa bằng chứng và nêu một giới hạn |
| 45 phút vòng kỹ thuật | [Q09, Q12](02_sql_modeling.md) → [SQL 1, SQL 2, Python 1](10_live_coding.md) → [Q24](03_python_ingestion.md) |
| 60 phút điều tra lỗi | [Q28, Q32](04_airflow_dbt.md) → [Q46, Q48](06_streaming.md) → [buổi 2](11_mock_interviews.md) |
| 90 phút thiết kế hệ thống | [Q36, Q38, Q40](05_storage_compute.md) → [Q51, Q55, Q56](07_system_design_ops.md) → [buổi 3](11_mock_interviews.md) |
| 30 phút vòng quản lý | [Q06, Q08](01_business_grain.md) → [Q70–72](09_ml_behavior.md). Nêu trách nhiệm cá nhân, lựa chọn đã bỏ và điều đã học |

## Cách trả lời có thể kiểm chứng

1. **Chốt yêu cầu trong 15 giây.** Ai dùng kết quả, quyết định nào, trễ hoặc sai bao nhiêu thì có hại?
2. **Nêu giả định trong 20 giây.** Một dòng là gì, khóa nào duy nhất, giờ nào quyết định được tính vào kỳ và giờ nào mới biết dữ liệu?
3. **Dẫn một ví dụ trong 35 giây.** Theo một khóa qua từng bước. Nêu điểm có thể nhân dòng, mất dữ liệu hoặc lộ thông tin tương lai.
4. **Kết trong 20 giây.** Đưa phép kiểm, kết quả mong đợi và dấu hiệu buộc phải đổi phương án.

Ví dụ với câu “Chạy lại có an toàn không?” — “Em cần biết đích đã nhận lô nào. Nếu trang 2 có biên nhận cùng phiên và cùng nội dung, em dùng lại trang đó. Nếu cùng phiên mà nội dung khác, em cách ly và tra nguồn. Em chỉ nâng mốc qua phần liên tục đã xác nhận. Để chứng minh, em mô phỏng lỗi ngay sau lúc ghi rồi so khóa, tổng và phiên người dùng đọc sau hai lần chạy.”

**Tự chấm mỗi câu từ 0 đến 4.** Cộng một điểm cho mỗi ý đã làm được trong bốn bước trên. Với câu hành vi, thay grain bằng phạm vi trách nhiệm và thay phép kiểm bằng kết quả quan sát được. Mục tiêu là trả lời lại được khi đổi giả định. Phân biệt rõ việc đã làm với thiết kế đề xuất.

## Đọc sâu khi mắc ở một bước

- [SQL · vì sao tổng sai dù số nhóm đúng?](../01_Foundation/02_SQL/manual/08_query_plan_and_cardinality.md)
- [Warehouse · dữ liệu có hiệu lực khi nào và ta biết từ lúc nào?](../02_Data_Storage/03_Data_Warehouse/manual/04_bitemporal_corrections.md)
- [System design · còn bao lâu mới xử lý hết dữ liệu tồn?](../05_System_Design_And_Ops/manual/07_capacity_recovery_and_migration.md)
- [Python · làm sao giữ giới hạn RAM, quota và retry?](../01_Foundation/01_Python/manual/05_bounded_ingestion_and_retries.md)

Bộ câu hỏi được biên soạn để tự luyện. Các tình huống có số liệu giả định phục vụ suy luận. Khi dẫn chứng dự án, đối chiếu phiên mã và phạm vi nghiệm thu trong [LapLapTech](../07_LapLapTech_Pipeline/README.md) và [Stock_Prediction](../08_Stock_Prediction/README.md).
