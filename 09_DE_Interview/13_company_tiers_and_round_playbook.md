# 13 · Bản đồ vòng phỏng vấn DE tại Việt Nam: Vừa → Lớn, Local → Global

**Mục tiêu.** Khi ứng tuyển Data Engineer tại Việt Nam, cùng chức danh "DE" nhưng **cấu trúc vòng phỏng vấn, trọng số chấm điểm và bẫy trượt** khác nhau rất mạnh giữa một startup 50 người, một tập đoàn nội địa như MoMo/Viettel, một công ty outsourcing/consulting như FPT Software/Concentrix, và một trung tâm công nghệ toàn cầu (GCC/MNC) như NAB hay Global Fashion Group.

Bài này nối kết [11 bộ đề công ty có sẵn (Q73–Q160)](12_companies_vn/README.md) và [7 case luyện 3 vòng](12_companies_vn/rounds/README.md) thành **một bản đồ chiến lược duy nhất** để bạn chuẩn bị đúng trọng tâm cho từng loại doanh nghiệp.

> **Nguồn và giới hạn.** Tổng hợp từ các tin tuyển dụng công khai, mô tả kỹ thuật và xu hướng tuyển dụng công khai tại Việt Nam (đối chiếu 2025–2026). Số vòng, bài test và ngôn ngữ phỏng vấn thay đổi theo **từng team, level và thời điểm tuyển** — luôn đối chiếu lại với recruiter và JD bạn nhận khi ứng tuyển.

---

## 1. Bức tranh tổng thể 4 nhóm công ty DE tại Việt Nam

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    H["Vòng 0 · HR / Recruiter<br/>(CV, stack, lương, English)"] --> T1["Nhóm A · Vừa / Startup<br/>(2–3 vòng)"]
    H --> T2["Nhóm B · Lớn nội địa<br/>(3–5 vòng)"]
    H --> T3["Nhóm C · Outsourcing / Consulting<br/>(2–4 vòng + Client)"]
    H --> T4["Nhóm D · Global / GCC / MNC<br/>(4–5 vòng)"]

    T1 --> A1["Take-home hoặc Live SQL/Py<br/>→ Tech + HM chốt nhanh"]
    T2 --> B1["OA / HackerRank<br/>→ Tech Deep-dive + Debug<br/>→ System Design → HM"]
    T3 --> C1["Screening Tech<br/>→ Migration / Quality / SLA<br/>→ Client English Interview"]
    T4 --> D1["OA / Coding (No-AI hoặc AI)<br/>→ SWE Rigor + System Design<br/>→ Bar Raiser / STAR (EN)"]
```

### So sánh nhanh 4 nhóm công ty

| Tiêu chí | Nhóm A · Công ty vừa / Startup tăng trưởng / SME nội địa | Nhóm B · Tập đoàn công nghệ & doanh nghiệp lớn nội địa | Nhóm C · IT Outsourcing / Consulting / SI quy mô lớn | Nhóm D · Global Product / GCC / Multinational tại VN |
| --- | --- | --- | --- | --- |
| **Ví dụ điển hình** | SaaS B2B, startup thương mại/FinTech vừa, SME đang dựng kho đầu tiên | MoMo, VNGGames/VNG, Viettel, Shopee, Tiki, VinFast, One Mount, ngân hàng lớn nội địa | FPT Software, KMS, NashTech, TMA, Concentrix, Hitachi Digital Services | NAB Innovation Centre VN, Global Fashion Group, Grab, Bosch, Home Credit, Manulife, Axon, MiTek |
| **Số vòng & thời gian** | 2–3 vòng (~1–2 tuần) | 3–5 vòng (~2–4 tuần) | 2–4 vòng (~2–3 tuần, có thể thêm vòng khách) | 4–5 vòng (~3–5 tuần) |
| **Ngôn ngữ phỏng vấn** | Tiếng Việt (đọc hiểu doc tiếng Anh) | Tiếng Việt là chính; một số team dùng song ngữ | Tiếng Việt vòng nội bộ; **Tiếng Anh bắt buộc** vòng client | **Tiếng Anh gần như bắt buộc** xuyên suốt hoặc phần lớn vòng |
| **Bài test đầu vào** | Take-home nhỏ hoặc live SQL/Python thực tế | Codility/HackerRank (SQL + Python/DSA Easy–Medium) hoặc take-home có bảo vệ | Test SQL/ETL/Cloud cơ bản + review CV dự án | HackerRank/CoderPad hoặc **AI-allowed coding / live debugging** |
| **Trọng tâm kỹ thuật** | Dựng nhanh end-to-end: SQL, Python, dbt, Airflow, Postgres/BigQuery, giữ chi phí thấp | Scale lớn, tối ưu Spark/ClickHouse/Kafka, đối soát, xử lý sự cố thực tế | **Migration**, schema mapping, data quality, tài liệu, CI/CD, bám SLA/ticket | **SWE rigor** (clean code, unit test, IaC, CI/CD), Cloud/IAM, governance, Data for AI |
| **Kỹ năng mềm ăn điểm** | Tự chủ cao, hiểu business, không over-engineer | Bình tĩnh điều tra lỗi, chịu tải, phối hợp liên phòng ban | Giao tiếp rõ với khách, ước lượng effort trung thực, viết tài liệu chuẩn | STAR rõ tác động (metrics), phản biện văn minh, minh bạch trade-off |
| **Bẫy trượt phổ biến** | Đề xuất Kafka/Spark/Iceberg khi dữ liệu chỉ vài GB/ngày | Tin "DAG xanh = số đúng", yếu SQL window/EXPLAIN hoặc tối ưu skew | Nói mơ hồ về mapping/nghiệm thu, hứa SLA mà không nêu điều kiện | Viết code thiếu test/edge case, chỉ kể công cụ mà không chứng minh impact & tiếng Anh rời rạc |

---

## 2. Giải phẫu chi tiết từng vòng phỏng vấn (và cách thắng theo từng nhóm)

### Vòng 0 · HR / Recruiter Screening (15–30 phút)

**Mục đích thật:** Lọc độ khớp về tech stack, năm kinh nghiệm, mức lương kỳ vọng, khả năng tiếng Anh, và **tính nhất quán của CV**.

| Nhóm công ty | Điều recruiter kiểm tra kỹ nhất | Cách trả lời ăn điểm |
| --- | --- | --- |
| **A · Vừa / Startup** | Có tự làm trọn luồng từ API/DB → dashboard được không? Sẵn sàng làm nhiều vai? | Giới thiệu 1 dự án trọn luồng (ví dụ [LapLapTech](../07_LapLapTech_Pipeline/README.md)): vấn đề → pipeline → kết quả & thời gian bạn tự tay làm |
| **B · Lớn nội địa** | Có quen tải lớn, xử lý lỗi/on-call, đúng stack (Airflow/Spark/Kafka/BigQuery)? | Nêu quy mô thực tế (số dòng, tần suất, SLA) + **nói rõ đâu là dự án học tập, đâu là production** |
| **C · Outsourcing / Consulting** | Có từng làm việc với khách nước ngoài/Agile/cloud cụ thể trong JD? Thời gian onboard? | Nhấn mạnh khả năng nắm domain nhanh, viết tài liệu rõ, English tự tin (đôi khi HR sẽ chuyển sang tiếng Anh 2–3 phút) |
| **D · Global / GCC** | Giao tiếp tiếng Anh tự nhiên, hiểu vai trò DE vs AE/SWE, kỳ vọng văn hóa & dài hạn | Chuẩn bị sẵn bản *Elevator Pitch* 60 giây bằng tiếng Anh: role → 2 năng lực mũi nhọn → 1 kết quả định lượng → lý do chọn công ty |

---

### Vòng 1 · Online Assessment (OA) / Take-home / Live Screening (45–90 phút)

#### Ba dạng phổ biến ở VN
1. **Codility / HackerRank / SQL Platform (nhóm B, D):** Thường gồm 2–3 câu SQL (Window Functions, CTE, JOIN không nhân dòng, gaps & islands) + 1–2 câu Python/DSA mức Easy–Medium (hash map, sorting, heap, sliding window, string parsing, two pointers).
2. **Take-home Assignment (nhóm A, một số team nhóm B/D):** Cho file CSV/JSON hoặc API giả → dựng pipeline ETL/ELT gọn (Python/SQL/dbt + Docker + tests + README). **Thời đại AI: bài nộp chỉ là vé vào vòng bảo vệ (Defense)** — xem [bài 14](14_ai_era_interview_and_study_optimization.md).
3. **Live Screen SQL + Python (tất cả nhóm):** Chia sẻ màn hình viết query và hàm Python trong 30–45 phút. Người phỏng vấn soi **cách hỏi lại dữ liệu & test biên**, không chỉ cú pháp.

#### Ma trận độ khó kỹ năng vòng test

| Kỹ năng | Nhóm A (Vừa) | Nhóm B (Lớn nội địa) | Nhóm C (Outsourcing) | Nhóm D (Global / GCC) |
| --- | --- | --- | --- | --- |
| SQL Window / CTE / Grain | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| Python xử lý dữ liệu & RAM | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| DSA / Thuật toán (LeetCode) | ⭐–⭐⭐ | ⭐⭐⭐–⭐⭐⭐⭐ (Grab/Shopee cao hơn) | ⭐⭐ | ⭐⭐⭐–⭐⭐⭐⭐ |
| Unit Test / Code sạch / Git | ⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| Đọc hiểu & sửa bug code có sẵn | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

Ôn trực tiếp tại [10_live_coding.md](10_live_coding.md) và [15_ai_era_mock_drills.md](15_ai_era_mock_drills.md).

---

### Vòng 2 · Technical Deep-Dive & Troubleshooting (45–60 phút)

Đây là vòng phân loại rõ nhất **Junior / Middle / Senior**. Người phỏng vấn thường bắt đầu từ **dự án trong CV** rồi bẻ sang các tình huống lỗi thực tế.

| Chủ đề thường bị khoét sâu | Câu hỏi điển hình | Điều interviewer muốn nghe |
| --- | --- | --- |
| **SQL & DB Internals** | "Query chậm dù đã có index?", "Sao `LEFT JOIN` làm tổng tiền tăng gấp đôi?" | Phân biệt cardinality & grain; đọc `EXPLAIN ANALYZE`, seq scan vs index scan, partition pruning, MVCC/lock ảnh hưởng source OLTP |
| **Data Modeling & SCD** | "Khách đổi hạng ngày 25 nhưng hiệu lực từ ngày 18 — tính lại báo cáo cũ sao?" | Grain rõ, Star/Galaxy/OBT đánh đổi cụ thể, SCD1/SCD2/Bitemporal ([bài 04](../02_Data_Storage/03_Data_Warehouse/manual/04_bitemporal_corrections.md)) |
| **Idempotency & Recovery** | "Worker crash ngay sau khi ghi đích nhưng chưa update checkpoint — chạy lại sao?" | Biên nhận commit, dedup key/version, transactional swap/atomic publish, không advance cursor trước khi xác nhận bền |
| **Airflow & dbt** | "DAG xanh nhưng dashboard vẫn số hôm qua?", "Incremental bỏ sót bản hoàn tiền trễ 3 ngày?" | Phân biệt control plane vs data plane, lookback window/recompute nhóm ảnh hưởng, cache/version pointer của BI, freshness ≠ completeness |
| **Spark / Big Data (nhóm B, D)** | "Job treo ở 99%?", "Khi nào broadcast join gây OOM?" | Data skew (salting/AQE), shuffle spill, driver OOM (`.collect()`), small files problem, compaction trên Iceberg/Delta |
| **Streaming / CDC (nhóm B, D)** | "Kafka có exactly-once rồi sao sink vẫn trùng?" | Ranh giới bảo đảm end-to-end, at-least-once + idempotent sink, out-of-order/watermark/late data |
| **Cloud, Security & CI/CD (nhóm C, D)** | "Quản lý PII, IAM, secrets và deploy dbt an toàn?" | Least privilege, masking/tokenization trước zone phân tích, env tách dev/staging/prod, slim CI/unit test trước merge |

---

### Vòng 3 · System Design & Architecture (45–60 phút)

**Khung 5 bước dùng chung cho mọi công ty** (tham khảo chi tiết tại [rounds/README.md](12_companies_vn/rounds/README.md)):

1. **Chốt yêu cầu & ràng buộc (0–5 phút):** Ai dùng (BI, kế toán, vận hành, AI/ML)? Freshness SLA? Dung lượng/tải đỉnh? Độ sai chấp nhận được? Quyền & PII?
2. **Chốt hợp đồng dữ liệu & Grain (5–10 phút):** 1 dòng là gì? Khóa nghiệp vụ? Time basis (`event_time` vs `recorded_time` vs `accounting_date`)?
3. **Ước lượng tải & nút thắt cổ chai (10–15 phút):** Tính đơn giản bằng cùng đơn vị — dung lượng/ngày (`event/s × 86400 × bytes`), tốc độ bắt kịp tồn đọng `B / (μ − λ)` khi `μ > λ`.
4. **Vẽ kiến trúc tối thiểu + giải thích đánh đổi (15–35 phút):** Nguồn → Ingest/Raw → Transform/Modeling → Quality Gate → Atomic Publish → Serving (và nhánh AI/RAG nếu đề yêu cầu). Luôn nêu **1 phương án đơn giản hơn đã cân nhắc** và **ngưỡng phải nâng cấp**.
5. **Điểm hỏng, khôi phục, chi phí & giám sát (35–45 phút):** Mất phản hồi sau ghi? Late data? Schema drift? Cắt 50% chi phí thì hạ cái gì trước? Alerts gì báo lỗi *trước* khi CEO mở dashboard?

**Trọng số System Design theo nhóm công ty:**
- **Nhóm A:** Ưu tiên kiến trúc *đơn giản, rẻ, chạy được nhanh* (ví dụ Postgres/DuckDB/BigQuery + dbt + Airflow/cron) — **đừng bê Kafka + Spark + K8s vào bài toán 100k dòng/ngày**.
- **Nhóm B:** Nhấn mạnh tải đỉnh (flash sale, IoT telemetry, cuối ngày kế toán), đối soát, độ trễ & xử lý sự cố thực chiến.
- **Nhóm C:** Nhấn mạnh kế hoạch **migration song song (shadow run / parity check / rollback)**, phân quyền theo môi trường, tài liệu & tiêu chí nghiệm thu với khách hàng.
- **Nhóm D:** Nhấn mạnh **Cloud-native, IaC/CI-CD, Governance/Lineage/PII, multi-region/compliance, AI-ready data contracts** và khả năng bảo vệ *why* trước các câu hỏi vặn ("What breaks at 10× scale?").

---

### Vòng 4 · Hiring Manager / Client / Culture Fit / Bar Raiser (30–60 phút)

**Nguyên tắc trả lời: STAR có số liệu thật + Trade-off + Bài học.**
- **S (Situation):** Bối cảnh, quy mô, hạn chót.
- **T (Task):** Phần việc **riêng bạn** chịu trách nhiệm (không nói chung chung "team em làm").
- **A (Action):** Quyết định kỹ thuật + **phương án khác bạn đã bỏ và vì sao**.
- **R (Result):** Kết quả đo được (hoặc nêu trung thực "chưa đo được KPI kinh doanh, bằng chứng kỹ thuật là...").
- **L (Learning):** Nếu làm lại hôm nay, bạn đổi điều gì?

**Khác biệt trọng tâm ở vòng cuối:**
- **Nhóm A (CEO/CTO/Lead):** Tư duy sản phẩm, tinh thần *ownership*, mức độ chủ động khi chưa có spec rõ ràng.
- **Nhóm B (Tech Lead/Head of Data):** Phản ứng khi xung đột ưu tiên (business đòi gấp vs chất lượng dữ liệu), xử lý incident lúc ngoài giờ.
- **Nhóm C (Client Interview):** Phong thái chuyên nghiệp, nói tiếng Anh rõ ràng, biết **chặn scope creep** và xác nhận yêu cầu thay vì "Yes to everything".
- **Nhóm D (Bar Raiser / Culture Fit):** Nhất quán với giá trị công ty (ví dụ: *customer obsession, ownership, simplicity, humility* — tra kỹ trang careers của từng công ty trước vòng này), *disagree & commit*, minh bạch khi mắc lỗi.

---

## 3. Đối chiếu nhanh 11 công ty tiêu biểu tại Việt Nam

| Công ty / Nhóm | Phân loại | Đặc thù bài toán dữ liệu nổi bật | Bộ câu / Case luyện trong repo |
| --- | --- | --- | --- |
| **Startup / SaaS / SME vừa (Haravan)** | A · Vừa, Local | Dựng kho đầu tiên, đồng bộ đa kênh, BigQuery cost & multi-tenant | [Q113–Q120](12_companies_vn/06_haravan.md#q113--cơ-bản) · Mini-case 1 bên dưới |
| **MoMo** | B · Lớn, Local | Đối soát ví/tài chính, callback lặp, hoàn tiền trễ, BigQuery/Iceberg | [Q73–Q80](12_companies_vn/01_momo.md#q73--cơ-bản) · [3 vòng](12_companies_vn/rounds/01_momo.md) |
| **VNGGames / VNG** | B · Lớn, Local | Log người chơi, retention D1/D7, Spark skew, bảng xếp hạng | [Q81–Q88](12_companies_vn/02_vnggames.md#q81--cơ-bản) · [3 vòng](12_companies_vn/rounds/02_vnggames.md) |
| **Viettel** | B · Tập đoàn lớn, Local | IoT/telemetry tải đỉnh, thiếu dữ liệu vs thiết bị ngừng, cảnh báo trùng | [Q105–Q112](12_companies_vn/05_viettel.md#q105--cơ-bản) · [3 vòng](12_companies_vn/rounds/05_viettel.md) |
| **Home Credit Vietnam** | B/D · Tài chính tiêu dùng MNC | Point-in-time credit features, PII vault, Databricks/Spark/Airflow | [Q121–Q128](12_companies_vn/07_home_credit.md#q121--cơ-bản) |
| **VinFast** *(theo JD công khai)* | B/D · Tập đoàn EV lớn | Telemetry xe, Data Products (`Vehicle360`/`Charging360`), Airflow 3/Spark/ClickHouse/dbt/AWS, MCP/AI | [Q137–Q144](12_companies_vn/09_vinfast.md#q137--cơ-bản) · [3 vòng](12_companies_vn/rounds/06_vinfast.md) |
| **Shopee** *(e-commerce khu vực)* | D · Regional/Global | Flash sale, voucher/GMV fan-out, Spark skew, ClickHouse/CDC | [Q145–Q152](12_companies_vn/10_shopee.md#q145--cơ-bản) · [06_streaming.md](06_streaming.md) |
| **FPT Software** | C · Outsourcing lớn | Migration CRM/ERP, reconciliation, nghiệm thu, giao tiếp khách hàng | [Q89–Q96](12_companies_vn/03_fpt_software.md#q89--cơ-bản) · [3 vòng](12_companies_vn/rounds/03_fpt_software.md) |
| **KMS Technology** *(consulting Mỹ/toàn cầu)* | C · Global Services | Migration theo wave, AI-native PR review, client English, bàn giao | [Q129–Q136](12_companies_vn/08_kms_technology.md#q129--cơ-bản) · Mini-case 3 bên dưới |
| **NAB Innovation Centre VN** | D · Global Banking GCC | Compliance, lineage, SWE rigor (CI/CD, test, IaC), báo cáo song ngữ | [Q97–Q104](12_companies_vn/04_nab.md#q97--cơ-bản) · [3 vòng](12_companies_vn/rounds/04_nab.md) |
| **Global Fashion Group** *(theo JD công khai)* | D · Global Product | E-commerce đa quốc gia (FX/returns), governed & AI-ready data, Snowflake/BigQuery, dbt, EN | [Q153–Q160](12_companies_vn/11_global_fashion_group.md#q153--cơ-bản) · [3 vòng](12_companies_vn/rounds/07_global_fashion_group.md) |

---

## 4. Ba mini-case nhanh cho nhóm công ty chưa có file riêng

### Mini-case 1 · Nhóm A (Startup SaaS/E-comm 80 người)
**Đề.** CEO bảo: *"Dữ liệu đang nằm trong PostgreSQL production, mỗi sáng kế toán export CSV mệt quá. Trong 3 tuần hãy dựng nền tảng báo cáo doanh thu, chi phí quảng cáo và retention. Ngân sách hạ tầng tối đa 200 USD/tháng."*

<details>
<summary>Gợi ý cách trả lời (45 giây)</summary>

- **Không over-engineer:** Dùng **read replica** hoặc extract ngoài giờ thấp điểm (tránh khóa/chậm OLTP production), lưu raw vào object storage/schema riêng, biến đổi bằng **dbt** + **DuckDB/Postgres hoặc BigQuery free-to-low tier**, lập lịch gọn bằng cron/GitHub Actions/Airflow nhẹ.
- **Chốt trước tuần 1:** Metric contract (doanh thu thuần sau hoàn, múi giờ, nguồn chuẩn cho chi quảng cáo) + kiểm đối soát với bảng kế toán.
- **Ngưỡng đổi kiến trúc:** Khi query replica chậm, nhiều team cùng truy cập, hoặc cần near-real-time thì mới nâng lên warehouse/Airflow đầy đủ/CDC.

</details>

### Mini-case 2 · Nhóm D (Global E-commerce · song ngữ)
**Đề (EN).** *"We operate across multiple markets with different currencies and tax rules. Both BI teams and an internal AI shopping/analytics assistant want governed revenue metrics. How do you ensure AI answers match dashboards?"*

<details>
<summary>Gợi ý trả lời (60 giây bằng tiếng Anh)</summary>

- **Single Semantic Layer / Metric Contract:** Define `net_revenue` once (grain, currency conversion `as_of`, tax inclusion, refund attribution, excluded test orders) in the governed mart/semantic layer. Both BI and the AI agent query that layer—never raw tables or independent ad-hoc prompts.
- **Access & Freshness Guardrails:** Enforce row/market-level permissions *before* returning data to the LLM. Attach `data_as_of`, `currency`, `definition_version`, and coverage caveats to every response.
- **Quality Gate:** Run automated dbt tests and reconciliation before publishing a snapshot; quarantine anomalies instead of letting stale or broken values pollute BI or AI context.

</details>

### Mini-case 3 · Nhóm C (Global Consulting / Client Interview)
**Đề.** Khách hàng gửi yêu cầu lúc 17:00 thứ Tư: *"Thêm giúp anh 12 cột mới từ hệ thống cũ vào dashboard và đảm bảo release thứ Sáu luôn nhé."* Bạn trả lời thế nào trên call với khách?

<details>
<summary>Gợi ý cách trả lời</summary>

- **Không gật đầu mù quáng, không từ chối cứng nhắc:** Xác nhận giá trị nghiệp vụ (*cột nào thực sự cần cho quyết định thứ Sáu?*).
- **Liệt kê phạm vi tác động:** Source availability → schema/type mapping → backfill lịch sử → grain/test/reconciliation → quyền truy cập/PII → ảnh hưởng tới hạn release thứ Sáu.
- **Đề xuất lựa chọn rõ ràng:** Phương án 1 (đủ 12 cột, dời sang tuần sau để đủ UAT/backfill) vs Phương án 2 (ưu tiên 2–3 cột trọng yếu đã sẵn nguồn cho thứ Sáu, phần còn lại vào sprint tiếp). Gửi lại biên bản xác nhận bằng văn bản sau cuộc họp.

</details>

---

## 5. Checklist trước — trong — sau phỏng vấn

### T-7 ngày
- [ ] Đọc kỹ JD, gạch **5 từ khóa kỹ thuật lặp lại + 2 KPI/domain nghiệp vụ**; xác định công ty thuộc Nhóm A, B, C hay D.
- [ ] Chọn **2 dự án chủ lực** (ví dụ [LapLapTech](../07_LapLapTech_Pipeline/README.md) và [Stock_Prediction](../08_Stock_Prediction/README.md)): nhớ rõ số liệu, grain, 1 sự cố từng gặp và 1 giới hạn chưa giải quyết được.
- [ ] Luyện **2 bài SQL + 1 bài Python/ngày** ở [10_live_coding.md](10_live_coding.md) và [15_ai_era_mock_drills.md](15_ai_era_mock_drills.md) — tự bấm giờ và nói thành tiếng.
- [ ] Nếu là **Nhóm C / D**: luyện bản giới thiệu 60 giây + 2 câu chuyện STAR bằng tiếng Anh (ghi âm nghe lại).

### T-1 ngày
- [ ] Kiểm tra thông tin vòng thi với recruiter: **có cho dùng AI/search không? nền tảng nào (CoderPad/HackerRank/màn hình riêng)? ngôn ngữ gì?**
- [ ] Chuẩn bị 3 câu hỏi ngược lại *đúng tầm* cho từng nhóm:
  - *Nhóm A:* "6 tháng tới bài toán dữ liệu nào ảnh hưởng doanh thu/quyết định lớn nhất mà team chưa giải xong?"
  - *Nhóm B:* "Lần gần nhất pipeline báo sai số trước khi khách/sếp phát hiện là vì đâu, team đã đổi quy trình gì?"
  - *Nhóm C:* "Khách hàng kỳ vọng DE tham gia từ bước lấy yêu cầu/kiến trúc hay chỉ nhận spec sẵn?"
  - *Nhóm D:* "Team đang áp dụng AI vào workflow dữ liệu như thế nào, và định nghĩa thành công sau 90 ngày đầu cho vị trí này là gì?"

### Sau phỏng vấn (trong 24 giờ)
- [ ] Ghi lại ngay 3 câu mình trả lời ngập ngừng hoặc bị vặn sâu.
- [ ] Dựng lại đúng phản ví dụ hoặc câu SQL bị vướng, cập nhật ghi chú ôn luyện và tự trả lời lại trong 45 giây.

Đọc tiếp: [14 · Phỏng vấn DE thời đại AI & tối ưu kiến thức](14_ai_era_interview_and_study_optimization.md) · [15 · Ba bài Drill thực chiến thời đại AI](15_ai_era_mock_drills.md) · [Quay lại mục lục phỏng vấn](README.md).
