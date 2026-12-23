# Luyện phỏng vấn Data Engineer

[Thư viện DE](../README.md) · [Lộ trình Core và Advanced](../DE_Hub/README.md) · [12 bài SQL](21_sql/README.md) · [11 công ty](12_companies_vn/README.md) · [Phỏng vấn mô phỏng](11_mock_interviews.md)

**Nếu mới bắt đầu**, thử [Q05 · Lượt tìm kiếm tăng 60%](01_business_grain.md#q05--ứng-dụng). Trước khi mở gợi ý, hãy nêu cách phân biệt người dùng tìm nhiều hơn với hệ thống ghi trùng. Sau đó chọn một dòng trong bảng dưới đây và đi từ trái sang phải.

## Chọn bài theo kỹ năng cần luyện

| Mục tiêu | Ôn khái niệm | Giải tình huống | Viết code hoặc bảo vệ đáp án |
| --- | --- | --- | --- |
| Giải thích KPI | [Q04 · Mẫu số](01_business_grain.md#q04--ứng-dụng) | [C1 · Conversion giảm](20_decision_cases.md#c1--product-muốn-rollback-vì-conversion-giảm) | [S02 · Tỷ lệ theo kênh](21_sql/01_joins_and_rank.md#s02--tỷ-lệ-chuyển-đổi-theo-kênh--12-phút) |
| Nạp API | [Q19 · Trùng timestamp](03_python_ingestion.md#q19--ứng-dụng) | [W1 · Bản sửa về muộn](19_watermark_cases.md#w1--api-đơn-hàng-bản-sửa-đến-muộn-và-lỗi-giữa-hai-trang) | [S10 · Cursor phân trang](21_sql/03_pipeline.md#s10--trang-thứ-hai-có-ba-dòng-trùng-giây-ở-biên--10-phút) |
| Khôi phục sau lỗi | [Q24 · Dừng sau ghi](03_python_ingestion.md#q24--chuyên-sâu) | [W2 · Thiếu một khoảng](19_watermark_cases.md#w2--bốn-khoảng-song-song-khoảng-thứ-hai-bị-lỗi) | [S11 · Mốc liên tục](21_sql/03_pipeline.md#s11--tìm-watermark-liên-tục-khi-mất-cả-bản-ghi--18-phút) và [Python 1](10_live_coding.md#python-1--biên-nhận-tới-trái-thứ-tự) |
| Bảo vệ LapLapTech | [Q61 · Hai lookback](08_projects.md#q61--ứng-dụng) | [W3 · Raw có, Silver thiếu](19_watermark_cases.md#w3--raw-có-id-nhưng-silver-thiếu-sau-backfill) | [SQL 3 · Dựng lại phiên](10_live_coding.md#sql-3--tách-phiên-khi-trùng-timestamp) |
| Xử lý streaming | [Q44 · Hai loại watermark](06_streaming.md#q44--ứng-dụng) | [W4 · Partition im lặng](19_watermark_cases.md#w4--streaming-có-một-partition-im-lặng) | [C4 · Consumer đọc lại](20_decision_cases.md#c4--consumer-ghi-xong-rồi-chết-khách-nhận-thông-báo-hai-lần) |
| Giao số đúng hạn | [Q28 · Dashboard cũ](04_airflow_dbt.md#q28--ứng-dụng) | [C2 · Thiếu hai cửa hàng](20_decision_cases.md#c2--airflow-xanh-dbt-xanh-0700-phải-giao-báo-cáo) | [S12 · So hai bảng cùng tổng](21_sql/03_pipeline.md#s12--hai-hệ-thống-cùng-tổng-tiền-vẫn-lệch-dữ-liệu--15-phút) |
| Tối ưu Spark | [Q36 · Task chậm](05_storage_compute.md#q36--ứng-dụng) | [C3 · Khóa nóng](20_decision_cases.md#c3--spark-chậm-tăng-máy-liệu-có-kịp) | [Q37 · Khi nào broadcast?](05_storage_compute.md#q37--ứng-dụng) |
| Dữ liệu cho ML | [Q67 · Giờ biết dữ liệu](09_ml_behavior.md#q67--ứng-dụng) | [C5 · Rò rỉ tương lai](20_decision_cases.md#c5--ml-đánh-giá-rất-cao-triển-khai-lại-tệ) | [SQL 2 · Trạng thái tại cutoff](10_live_coding.md#sql-2--khôi-phục-trạng-thái-tại-giờ-chốt) |

**Tra theo mã.** Q là câu hỏi ngắn, W là [4 case watermark](19_watermark_cases.md), C là [5 case bảo vệ quyết định](20_decision_cases.md), S01–S12 là [bài SQL theo dạng đề](21_sql/README.md). SQL 1–4 và Python 1–2 thuộc [buổi live coding](10_live_coding.md).

## Chọn theo buổi sắp phỏng vấn

| Thời gian tự luyện | Thứ tự gợi ý |
| --- | --- |
| 20 phút giới thiệu dự án | [Q57](08_projects.md#q57--cơ-bản) → [Q58](08_projects.md#q58--cơ-bản) → [Q61](08_projects.md#q61--ứng-dụng) → [Q62](08_projects.md#q62--chuyên-sâu) → [Q64](08_projects.md#q64--chuyên-sâu). Mỗi câu 90 giây, sau đó nêu bằng chứng và một giới hạn |
| 30 phút vòng quản lý | [Q06](01_business_grain.md#q06--chuyên-sâu) → [Q08](01_business_grain.md#q08--chuyên-sâu) → [Q70](09_ml_behavior.md#q70--chuyên-sâu) → [Q71](09_ml_behavior.md#q71--chuyên-sâu) → [Q72](09_ml_behavior.md#q72--chuyên-sâu). Nêu trách nhiệm cá nhân, lựa chọn đã bỏ và điều đã học |
| 35 phút vòng đầu | [Mô phỏng Junior · Tỷ lệ so sánh laptop](11_mock_interviews.md#buổi-1--junior--35-phút--tỷ-lệ-so-sánh-laptop) |
| 45 phút watermark | 10 phút [W1](19_watermark_cases.md#w1--api-đơn-hàng-bản-sửa-đến-muộn-và-lỗi-giữa-hai-trang) → 10 phút [S10](21_sql/03_pipeline.md#s10--trang-thứ-hai-có-ba-dòng-trùng-giây-ở-biên--10-phút) → 18 phút [S11](21_sql/03_pipeline.md#s11--tìm-watermark-liên-tục-khi-mất-cả-bản-ghi--18-phút) → 7 phút phản biện khi nguồn xóa cứng hoặc hết quota |
| 45 phút SQL và Python | 5 phút [Q09](02_sql_modeling.md#q09--cơ-bản) và [Q12](02_sql_modeling.md#q12--ứng-dụng) → 34 phút [SQL 1](10_live_coding.md#sql-1--đối-soát-thanh-toán), [SQL 2](10_live_coding.md#sql-2--khôi-phục-trạng-thái-tại-giờ-chốt), [Python 1](10_live_coding.md#python-1--biên-nhận-tới-trái-thứ-tự) → 6 phút [Q24](03_python_ingestion.md#q24--chuyên-sâu) |
| 60 phút điều tra lỗi | 10 phút [Q28](04_airflow_dbt.md#q28--ứng-dụng), [Q32](04_airflow_dbt.md#q32--chuyên-sâu), [Q46](06_streaming.md#q46--chuyên-sâu), [Q48](06_streaming.md#q48--chuyên-sâu) → 50 phút [mô phỏng Middle](11_mock_interviews.md#buổi-2--middle--50-phút--dag-xanh-báo-cáo-lệch) |
| 90 phút thiết kế hệ thống | 25 phút [Q36](05_storage_compute.md#q36--ứng-dụng), [Q38](05_storage_compute.md#q38--chuyên-sâu), [Q40](05_storage_compute.md#q40--chuyên-sâu), [Q51](07_system_design_ops.md#q51--ứng-dụng), [Q55](07_system_design_ops.md#q55--chuyên-sâu), [Q56](07_system_design_ops.md#q56--chuyên-sâu) → 65 phút [mô phỏng Senior](11_mock_interviews.md#buổi-3--senior--65-phút--đổi-kho-và-bảo-toàn-lịch-sử) |

## 160 câu chính và 160 câu đào sâu

### Theo kỹ năng · Q01–Q72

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

### Theo công ty · Q73–Q160

- [Chọn một trong 11 công ty](12_companies_vn/README.md) để luyện 88 câu theo bối cảnh ngành. Mỗi công ty có một bài SQL trong bộ câu hỏi và gợi ý tự luyện 45 phút.
- [Luyện trọn 3 vòng trong 90 phút](12_companies_vn/rounds/README.md) với 7 case có sơ đồ kiến trúc, sự cố, SQL và Python riêng. Đề mô phỏng dựa trên thông tin công khai, chưa xác nhận là đề tuyển dụng thực tế.

## Chuẩn bị theo vòng tuyển dụng

| Khi cần | Tài liệu |
| --- | --- |
| Chọn công ty và chuẩn bị hồ sơ | [4 nhóm công ty và quy trình](13_company_tiers_and_round_playbook.md) · [CV, portfolio và offer](17_cv_portfolio_and_offer_vn.md) |
| Luyện nói và viết code | [Phỏng vấn bằng tiếng Anh](18_english_interview_phrasebook.md) · [8 dạng cấu trúc dữ liệu và thuật toán](16_dsa_patterns_for_de.md) |
| Phỏng vấn có AI | [Cách ôn và giới hạn dùng AI](14_ai_era_interview_and_study_optimization.md) · Chọn [kiểm tra code · 45 phút](15_ai_era_mock_drills.md#drill-1--ai-assisted-code-audit--bug-hunt--45-phút), [bảo vệ bài về nhà · 35 phút](15_ai_era_mock_drills.md#drill-2--take-home-defense--live-extension--35-phút) hoặc [thiết kế hệ thống · 40 phút](15_ai_era_mock_drills.md#drill-3--global--enterprise-system-design--ai-ready-data--40-phút) |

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
