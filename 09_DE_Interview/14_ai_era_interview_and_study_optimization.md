# 14 · Phỏng vấn DE thời đại AI: Tối ưu kiến thức cần học & cách luyện

**Câu hỏi cốt lõi.** Khi AI (Copilot, Cursor, Claude, ChatGPT) viết được 80% boilerplate SQL, Python, dbt và PySpark trong vài giây, **tại sao doanh nghiệp vẫn phỏng vấn khó — và họ đang chấm cái gì?**

Câu trả lời ngắn gọn: AI làm chi phí *gõ cú pháp* tiến về 0, nhưng **không gánh trách nhiệm** khi báo cáo tài chính sai 500 triệu, dữ liệu khách hàng bị lộ vào prompt RAG, hay cụm Spark nổ hóa đơn gấp 10 lần. Do đó phỏng vấn DE chuyển mạnh từ *“nhớ cú pháp”* sang *“định nghĩa đúng bài toán, bắt lỗi tinh vi của code/AI, chứng minh độ đúng và bảo vệ trade-off dưới ràng buộc”*.

> **Nguồn và giới hạn.** Tổng hợp từ xu hướng điều chỉnh quy trình tuyển dụng công nghệ 2025–2026 (Meta, Shopify, Canva và các công ty công nghệ/cloud toàn cầu) kết hợp yêu cầu tuyển dụng DE tại Việt Nam. Quy định dùng AI khác nhau theo **từng công ty và từng vòng** — luôn hỏi rõ recruiter trước giờ phỏng vấn.

---

## 1. Bốn thay đổi lớn nhất trong phỏng vấn DE thời đại AI

| Dạng vòng cũ (trước AI) | Đang chuyển thành (2025–2026) | Ý nghĩa thực tế với bạn |
| --- | --- | --- |
| **Take-home làm 3–7 ngày không gặp mặt** | Giảm dần hoặc **bắt buộc có Live Take-home Defense (30–45p)** + sửa code trực tiếp | Nộp repo đẹp bằng AI nhưng không giải thích nổi từng hàm/JOIN = **rớt ngay vòng Defense** |
| **Live coding chỉ gõ từ trang giấy trắng** | Tách 2 nhánh: **(1) No-AI Core** (kiểm phản xạ nền tảng) và **(2) AI-Allowed / Copilot** (chấm cách điều phối AI) | Phải vừa vững tay không AI, vừa thành thạo kiểm thử/bắt bug code do AI sinh |
| **System Design chỉ vẽ Kafka → Spark → DWH** | Thêm nhánh **Data for AI / GenAI Data Infra** (RAG, vector/embedding freshness, ACL, quarantine dữ liệu rác, MCP/semantic layer) | Hiểu ranh giới giữa BI mart và dữ liệu cấp cho LLM/Agent (xem [06_AI_ML_For_DE](../06_AI_ML_For_DE/README.md)) |
| **Đọc CV/Sàng lọc hoàn toàn thủ công** | Xuất hiện **AI-assisted screening / pre-screen** (chat/voice bot hoặc JD matching) | CV và phần trả lời phải **cụ thể hóa metrics, domain, hành động riêng** thay vì rải danh sách tool |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
    S["Vòng Coding DE hiện đại"] --> N["Nhánh 1 · No-AI Core<br/>(CoderPad / HackerRank / bảng trắng)"]
    S --> A["Nhánh 2 · AI-Allowed / Bring-Your-Own-AI<br/>(IDE / Copilot tích hợp)"]
    N --> N1["Kiểm SQL grain, Window, CTE,<br/>Python RAM/state, logic nền tảng"]
    A --> P1["Pha 1 · Debug lỗi ngầm<br/>(trong repo/pipeline có sẵn)"]
    P1 --> P2["Pha 2 · Build tính năng có AI<br/>(prompt rõ + tự review + viết test)"]
    P2 --> P3["Pha 3 · Scale & Trade-off<br/>(10x dữ liệu, chi phí, PII, lỗi sau ghi)"]
```

---

## 2. Tối ưu hóa kiến thức cần học (Pareto 80/20 cho thời đại AI)

Không có thời gian học mọi công cụ cùng lúc. Hãy chia toàn bộ kiến thức DE thành **3 giỏ rõ ràng** để dồn đúng năng lượng:

### Giỏ 1 · BẮT BUỘC VỮNG TAY KHÔNG CẦN AI (~60% thời gian ôn)
*Đây là thứ AI không nghĩ thay bạn được và vẫn bị hỏi trực diện trong mọi vòng No-AI, System Design lẫn Defense.*

| Năng lực | Mức độ cần đạt (không mở AI) | Học/Ôn ở đâu trong repo |
| --- | --- | --- |
| **SQL · Grain, JOIN, Window, NULL** | Tự viết sạch CTE, phát hiện fan-out, xử lý ties (`ROW_NUMBER`/`RANK`/`DENSE_RANK`), anti-join (`NOT EXISTS`), cutoff thời gian | [01_Foundation/02_SQL](../01_Foundation/02_SQL/manual/README.md) · [Q09–Q16](02_sql_modeling.md#q09--cơ-bản) |
| **SQL Performance & Internals** | Giải thích `EXPLAIN ANALYZE`, seq vs index scan, partition pruning, chi phí quét cột (BigQuery/ClickHouse/DuckDB) | [08_query_plan_and_cardinality.md](../01_Foundation/02_SQL/manual/08_query_plan_and_cardinality.md) |
| **Python Core cho Data** | Dict/set/heap/iterator, streaming theo lô không nổ RAM, `Decimal` cho tiền, retry/backoff/timeout, checkpoint an toàn | [01_Foundation/01_Python](../01_Foundation/01_Python/manual/README.md) · [Q17–Q24](03_python_ingestion.md#q17--cơ-bản) |
| **Data Modeling & Semantics** | Fact/Dim, grain 1 câu, Star/Galaxy/OBT, SCD Type 1/2, bitemporal (`valid` vs `recorded`), metric contract | [02_Data_Storage/03_Data_Warehouse](../02_Data_Storage/03_Data_Warehouse/manual/README.md) |
| **Reliability & Idempotency** | Chống trùng, atomic publish, quarantine, reconciliation 2 chiều (khóa + số tiền), late-arriving data & lookback | [09_incremental_state_and_late_data.md](../04_Data_Processing/00_ELT_Flow/manual/09_incremental_state_and_late_data.md) |
| **System Design & Back-of-the-envelope** | Tính dung lượng/ngày, `B / (μ − λ)`, chọn kiến trúc tối thiểu, đánh đổi chi phí–độ trễ–độ mới | [07_capacity_recovery_and_migration.md](../05_System_Design_And_Ops/manual/07_capacity_recovery_and_migration.md) |
| **Giao tiếp kỹ thuật (+ English cho C/D)** | Trình bày khung 4 bước (yêu cầu → giả định → dẫn 1 dòng ví dụ → phép kiểm), phân biệt *đã làm* với *đề xuất* | [README · Cách trả lời](README.md) |

### Giỏ 2 · HỌC THEO TƯ DUY "ĐIỀU PHỐI AI & REVIEW CODE" (~30% thời gian ôn)
*AI gõ nhanh phần này, nhưng AI cực hay mắc lỗi ngầm. Việc của bạn là biết **cách kiểm chứng, đặt guardrail và phát hiện bug trong 30 giây**.*

| Mảng | Lỗi ngầm AI rất hay sinh (bạn phải bắt được!) | Cách kiểm chứng nhanh |
| --- | --- | --- |
| **SQL do AI viết** | `LEFT JOIN` hai bảng N:M làm nhân tiền; `SUM(DISTINCT amount)` che lỗi; `col - NULL` thành `NULL`; dùng `DATETIME` không chốt múi giờ; quên `WHERE status = 'succeeded'` | Vẽ cardinality từng JOIN, tạo 1 dòng dữ liệu có 2 items + 2 refunds + 1 NULL rồi chạy tay |
| **Python / Ingestion** | `except Exception: pass` nuốt lỗi im lặng; `dict[id] = row` ghi đè version mới bằng bản cũ đến muộn; dùng `float` tính tiền; gọi API không timeout/pagination limit; load cả file 10 GB vào list | Hỏi: *"Đảo ngược thứ tự input có đổi kết quả không? Có dòng rác/thiếu trường/âm/0/khác tiền tệ thì đi đâu?"* |
| **dbt / Airflow** | Incremental chỉ dùng `>= MAX(updated_at)` bỏ sót late data & deletes; DAG không idempotent khi backfill; đẩy payload lớn qua XCom; `source freshness` xanh tưởng dữ liệu đã đủ khóa | Kiểm lookback window, full-group recompute, tách data/control plane, test backfill 2 lần |
| **PySpark / Lakehouse** | Gọi `.collect()` kéo dữ liệu lớn về driver (OOM); viết Python UDF chậm thay vì SQL expression; quên broadcast limit hoặc skew key treo ở 99%; partition quá mịn sinh small files | Soi execution plan/stage skew, memory boundary giữa Driver vs Executor, kích thước file mục tiêu 128–512 MB |
| **AI/RAG & Bảo mật** | Ném cả bảng chứa PII (SĐT, email, CCCD) vào embedding/prompt; quên filter quyền (ACL) theo user trước khi truy xuất vector; không ghi `source_version`/`as_of` gây hallucination số cũ; trộn dữ liệu tương lai vào feature ML | Kiểm ranh giới ACL trước retrieval, PII masking trước ingest, freshness & citation lineage, point-in-time join |

### Giỏ 3 · GIẢM TỐI ĐA THỜI GIAN HỌC THUỘC (Low ROI — để tra docs/AI khi cần) (~10% hoặc bỏ qua)
- **Không học vẹt cú pháp config YAML dài** (Airflow provider params, Terraform blocks, Kubernetes manifest chi tiết) — chỉ cần hiểu *khái niệm, ranh giới quyền và failure mode*.
- **Không học công cụ ETL kéo thả cũ** (Pentaho, ODI, Talend, NiFi) trừ khi JD bạn đang ứng tuyển bắt buộc duy trì legacy.
- **Không sa đà train/tune ML hay Deep Learning** (PyTorch, hyperparameter tuning) — DE sở hữu **chất lượng dữ liệu, feature point-in-time, lineage, RAG ingestion và phục vụ an toàn**.
- **Không học Scala sâu lúc đầu** (trừ team streaming đặc thù) — 90% DE tuyển dụng ưu tiên Python/PySpark + SQL.
- **Không tự dựng cụm Hadoop/HDFS thủ công** — chỉ cần hiểu nguyên lý phân tán & object storage + open table formats (Parquet/Iceberg/Delta).
- **Không học tràn lan cả AWS + Azure + GCP cùng lúc** — hiểu sâu 1 nền tảng (ví dụ AWS S3/IAM/EMR hoặc BigQuery/GCS hoặc local DuckDB/Postgres), chuyển cloud chỉ đổi tên dịch vụ.

---

## 3. Playbook 4 dạng vòng mới thời đại AI

### Dạng 1 · Vòng AI-Allowed / Copilot Live Coding (45–60 phút)

Nhiều ứng viên rớt vòng này theo **2 thái cực**: hoặc cố chấp không dùng AI rồi làm chậm, hoặc paste nguyên đề vào AI rồi bấm Accept mù quáng mà không hiểu code.

**Quy trình 4 bước (Specify → Prompt → Verify → Defend):**

1. **Specify (5 phút — chưa chạm AI):** Hỏi interviewer chốt grain, khóa, NULL, duplicate, late data, volume, currency/timezone. Nói thành tiếng chiến lược xử lý.
2. **Prompt có cấu trúc (5 phút):** Giao việc cho AI như giao cho *intern giỏi cú pháp nhưng hay hiểu sai nghiệp vụ*:
   - Nêu rõ input schema, grain, edge cases, ràng buộc RAM/thư viện (ví dụ "chỉ dùng Python stdlib, dùng `Decimal` cho tiền, không dùng `float`, tách dòng lỗi sang `quarantine`").
   - Chia bước nhỏ, **không** yêu cầu AI sinh 1 file 300 dòng cùng lúc.
3. **Verify & Test (15–20 phút — điểm quyết định!):**
   - Đọc *từng dòng* logic JOIN, điều kiện biên (`<` vs `<=`, `NULL`, `0`), exception handling, memory usage.
   - Tự viết **3–5 test phản ví dụ**: rỗng, trùng khóa ngược thứ tự version, `0` vs `None`/thiếu, currency lẫn lộn, bản ghi trùng nhưng *khác nội dung* (conflict).
   - Nếu thấy AI viết thừa abstraction hoặc sai ngầm -> **chỉ rõ lỗi thành tiếng rồi sửa ngay**.
4. **Defend & Scale (10–15 phút):** Giải thích độ phức tạp thời gian/bộ nhớ, điểm gãy khi tăng 100× dữ liệu (streaming/disk sort/Spark skew), và cách giám sát khi chạy production.

> **Câu nói mẫu ghi điểm (EN/VN):** *"I'll use the assistant to scaffold the parser, but before accepting it I want to verify idempotency on out-of-order versions and write adversarial tests for conflicting duplicates and zero-value rows."*

---

### Dạng 2 · Vòng Take-home Defense (30–45 phút)

Mặc định người phỏng vấn **giả định bạn đã dùng AI khi làm take-home**. Mục tiêu của buổi Defense là chứng minh **bạn là kiến trúc sư & chủ sở hữu thật sự của code**.

**10 câu hỏi "lật mặt copy-paste" bạn phải chuẩn bị sẵn:**
1. "Mở dòng X ở file Y — vì sao bạn viết đoạn này như vậy thay vì cách đơn giản hơn?"
2. "Dòng dữ liệu nào sẽ làm pipeline của bạn cho kết quả **sai nhưng không báo lỗi**?"
3. "Chạy lại script với đúng file input này **2 lần liên tiếp** thì bảng đích đổi thế nào?"
4. "Nếu file input lớn gấp **50 lần RAM máy bạn**, dòng nào sập trước?"
5. "Xóa 1 cột tùy chọn hoặc đổi format ngày trong input mẫu — pipeline báo lỗi ở đâu?"
6. "Bạn chọn công cụ/thư viện X này vì yêu cầu nào? Nếu cắt X đi thì mất gì?"
7. "Test nào trong repo chứng minh bạn đã chặn được lỗi JOIN nhân dòng?"
8. "Đâu là phần code bạn tự quyết định khác với gợi ý ban đầu (nếu có dùng AI)?"
9. **Live Extension:** "Thêm ngay bây giờ: đẩy các dòng lỗi sang file `quarantine.jsonl` kèm lý do lỗi và viết 1 unit test."
10. "Nếu mai lên production cho 10 team dùng chung, 3 thứ đầu tiên bạn thêm là gì?"

**Mẹo chuẩn bị repo take-home chuẩn thời đại AI:**
- Thêm mục ngắn `DECISIONS.md` hoặc section *Trade-offs & Limitations* trong `README.md` (ghi rõ 3 lựa chọn, 1 phương án đã bỏ, giới hạn hiện tại ở tải nào).
- Không để code "ảo thuật" thừa thãi mà bạn không đọc hiểu hết. **100 dòng gọn sạch + 5 test sắc nét** thắng tuyệt đối 800 dòng boilerplate AI sinh.
- Tự tay tập gõ sửa 1 tính năng nhỏ trên chính repo đó trước buổi Defense.

---

### Dạng 3 · AI-Generated Code Audit & Bug Hunt (20–30 phút)

Interviewer đưa sẵn một đoạn SQL/Python/PySpark "trông rất chuyên nghiệp" và hỏi: *"Code này chạy được trên sample nhỏ rồi, nhưng lên production có vấn đề gì?"*

Cách audit có hệ thống **5 lớp** (tránh đọc lướt theo cảm tính):
1. **Contract & Grain:** Có lọc đúng trạng thái/currency/cutoff không? Khóa sau JOIN có giữ 1:1/N:1 không?
2. **Data Correctness:** `NULL`, `0`, ties, `float` vs `Decimal`, múi giờ, thứ tự phiên bản đến muộn.
3. **Failure & Idempotency:** Exception bị nuốt? Retry có ghi trùng? Crash giữa chừng có bỏ mất state?
4. **Scale & Cost:** `.collect()`, O(n²) loop, full-table scan mất partition pruning, skew JOIN, small files.
5. **Security & Governance:** PII in vào log/exception? SQL injection? Hardcoded secret? Thiếu quyền truy cập?

Thực hành ngay 3 đoạn code lỗi ngầm đã kiểm chứng trên DuckDB & Python tại [15_ai_era_mock_drills.md](15_ai_era_mock_drills.md).

---

### Dạng 4 · Data Enablement for AI (RAG / Vector / Quality / MCP)

Với các JD hiện đại tại VN (như VinFast, Global Fashion Group, các ngân hàng/big tech), interviewer thường hỏi *"Xây nền tảng dữ liệu sẵn sàng cho AI/LLM"*. Không cần biết toán transformer — bạn chỉ cần bảo vệ **5 trụ cột DE cho AI**:

1. **Governance & ACL trước Retrieval:** Dữ liệu nhạy cảm/PII phải mask hoặc lọc theo quyền người dùng *trước* khi đưa vào vector DB hoặc context window của LLM. Tuyệt đối không để LLM "biết hết rồi tự hứa không nói".
2. **Quality Gate & Quarantine trước Embedding:** Dữ liệu rác, bản trùng hoặc tài liệu hết hạn đi vào embedding sẽ gây *poisoned context* âm thầm. Tách bước validation + deduplication trước bước embed/index.
3. **Freshness, Versioning & Lineage (Citation):** Mỗi chunk/record cấp cho AI cần kèm `doc_id`, `version`, `updated_at`, `as_of`, `source_uri` để biết AI đang trích dẫn bản nào và xóa/re-index đúng phạm vi khi tài liệu gốc đổi hoặc bị gỡ.
4. **Metric Consistency qua Semantic Layer / MCP:** Số liệu định lượng (doanh thu, số đơn, SLA) phải đi qua **semantic layer/API/MCP tool có kiểm soát** trỏ về bảng Gold đã duyệt — không để LLM tự viết SQL mò trên bảng raw.
5. **Cost & Evaluation:** Embedding lại toàn bộ mỗi ngày rất đắt → chỉ re-embed phần hash nội dung thực sự đổi (incremental!). Đo độ chính xác bằng bộ câu hỏi kiểm chuẩn (*golden evaluation set*) định kỳ.

---

## 4. Quy tắc dùng AI thông minh khi tự ôn (và ranh giới đạo đức)

- **Nguyên tắc vàng:** Trong lúc luyện **Giỏ 1**, hãy **tắt AI hoàn toàn** trong 20–30 phút đầu (tự viết, tự chạy, tự vấp). Chỉ mở AI *sau* khi có bản nháp để phản biện, tìm phản ví dụ và luyện giải thích.
- **Ranh giới tuyệt đối:** Không dùng AI lén trong vòng phỏng vấn quy định *No-AI*. Ngoài vấn đề đạo đức, chỉ cần interviewer hỏi vặn 1 câu sâu về dòng code vừa dán là sẽ mất toàn bộ uy tín.

### 3 prompt mẫu biến AI thành "interviewer khó tính" để tự luyện

```text
# Prompt 1 — Mock Technical & Follow-up (bám sát công ty ở VN)
Hãy đóng vai Senior Data Engineer tại [Nhóm công ty: ví dụ Global E-commerce GCC ở VN].
Hỏi tôi TỪNG CÂU MỘT (đợi tôi trả lời xong mới hỏi tiếp).
Sau mỗi câu trả lời của tôi:
1. Chấm theo 4 ý: yêu cầu/grain, giả định, dẫn 1 ví dụ cụ thể, phép kiểm/đánh đổi.
2. Chỉ ra lỗ hổng lớn nhất và đặt 1 câu hỏi vặn kiểu "đổi giả định" hoặc "tải tăng 10x".
Chủ đề hôm nay: SQL grain, incremental/late data và atomic publish.
```

```text
# Prompt 2 — Luyện bắt lỗi ngầm (AI-Generated Code Audit)
Viết 1 đoạn [DuckDB SQL / Python pipeline / PySpark] giải bài toán [chốt đề]
có cài sẵn ĐÚNG 3 lỗi ngầm thực tế (vẫn chạy không crash, nhưng sai số liệu hoặc sập ở tải lớn).
KHÔNG tiết lộ lỗi là gì. Đợi tôi audit xong rồi mới chấm điểm và đưa phản ví dụ phá code.
```

```text
# Prompt 3 — Luyện Take-home Defense (bằng tiếng Anh nếu ứng tuyển Nhóm C/D)
Here is my README/code summary for a Data Engineering project: [dán code/tóm tắt].
Act as a skeptical Hiring Manager assuming I may have used AI to generate parts of it.
Ask me 1 sharp architectural or edge-case question at a time in English.
Push back whenever my answer is vague or lacks verification evidence.
```

---

## 5. Lộ trình luyện tối ưu theo quỹ thời gian

| Quỹ thời gian | Phân bổ tỷ lệ % | Lịch thực chiến |
| --- | --- | --- |
| **2 tuần cấp tốc** *(đã có lịch phỏng vấn)* | **50%** No-AI SQL/Py · **25%** Case công ty & Defense · **15%** System Design · **10%** English/STAR | Mỗi ngày 90p: 1 bài SQL + 1 bài Python ([10_live_coding.md](10_live_coding.md)) + 1 mini-drill ([15_ai_era_mock_drills.md](15_ai_era_mock_drills.md)) + 15p nói to STAR/dự án |
| **4 tuần chuẩn** *(tối ưu nhất cho đa số ứng viên)* | **45%** Core No-AI · **20%** Audit/AI-era · **20%** System Design + Company Rounds · **15%** Portfolio & STAR/EN | Tuần 1: SQL/Grain/Python · Tuần 2: dbt/Airflow/Idempotency/Recovery · Tuần 3: Storage/Spark/Lakehouse/AI-for-DE · Tuần 4: 3–4 buổi [rounds](12_companies_vn/rounds/README.md) + [3 drill AI](15_ai_era_mock_drills.md) |
| **8 tuần chuyển cấp** *(Junior→Middle hoặc Middle→Senior)* | **35%** Core sâu + DB Internals · **25%** System Design/Cost/Migration · **20%** Portfolio có test/ADR · **20%** AI-era + English/Behavior | Tự nâng 1 dự án thật ([LapLapTech](../07_LapLapTech_Pipeline/README.md) hoặc repo cá nhân) có: test biên, reconciliation, backfill an toàn, `DECISIONS.md`, rồi diễn tập Defense trọn vẹn |

Đọc tiếp: [15 · Ba bài Drill thực chiến thời đại AI (có SQL/Python đã kiểm chứng)](15_ai_era_mock_drills.md) · [13 · Bản đồ vòng phỏng vấn theo nhóm công ty tại VN](13_company_tiers_and_round_playbook.md) · [Quay lại mục lục phỏng vấn](README.md).
