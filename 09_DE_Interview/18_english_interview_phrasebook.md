# 18 · English Interview Phrasebook cho Data Engineer (Global / GCC)

**Dùng cho:** vòng tiếng Anh tại **NAB, Global Fashion Group, Grab, Shopee (regional team), KMS, Concentrix, Home Credit** và các công ty MNC tại Việt Nam. Mục tiêu **không phải nói văn hoa**, mà là **nói ngắn, rõ cấu trúc, đúng từ khóa kỹ thuật DE** để interviewer tin tưởng giao tiếp hằng ngày với team quốc tế.

---

## 1. Giới thiệu bản thân 60 giây (Elevator Pitch)

**Khung:** *Current role/background → 2 core DE strengths → 1 concrete project proof → Why this role.*

> *"Hi, I'm [Name]. I focus on building reliable, testable data pipelines with SQL, Python, dbt, and Airflow. In my recent project, LapLapTech, I designed an end-to-end ELT workflow from ingestion through 12 Gold analytical tables, adding deduplication, reconciliation checks, and explicit grain contracts so metrics stay consistent across re-runs. I'm really interested in [Company]'s focus on [governed cloud data / real-time telemetry / AI-ready platforms], and I'd love to contribute on both engineering rigor and data quality."*

*(Thay số liệu và phạm vi đúng theo commit thật của bạn — nếu là dự án cá nhân, nói thẳng *"in my recent portfolio project"*!)*

---

## 2. Hỏi lại yêu cầu, grain và ràng buộc (15–30 giây đầu)

- *"Before jumping into the query/design, can I quickly confirm who consumes this output and what decision it supports?"*
- *"What does one row represent here—an order, an order line, or a payment attempt?"*
- *"Can keys be duplicated or NULL, and can records arrive late or out of order?"*
- *"Which time axis should we report by—event time, accounting date, or ingestion time—and in what timezone?"*
- *"What freshness SLA and approximate volume are we designing for?"*
- *"Should I optimize first for correctness and readability, or are there strict memory/latency constraints?"*

---

## 3. Nghĩ thành tiếng khi Live Coding (No-AI & AI-Assisted)

**Khi bắt đầu:**
- *"Let me trace a tiny 3-row example by hand first to make sure we agree on edge cases."*
- *"I'll break this into CTEs by grain: first deduplicate refunds per line, then join back to avoid a fan-out."*

**Khi dùng AI (vòng AI-Allowed):**
- *"I'll use the assistant to scaffold the parser, then manually check version ordering, currency handling, and write adversarial unit tests before accepting it."*
- *"Notice the generated snippet uses `float` and swallows exceptions silently—I'll switch to `Decimal` and route invalid rows to a quarantine list."*

**Khi bị kẹt / tự phát hiện lỗi:**
- *"Wait—I just spotted a fan-out risk here because one order can have multiple payments. Let me aggregate payments to the order grain before joining."*
- *"Let me double-check the boundary condition: should `<=` or `<` be used at the cutoff timestamp?"*

**Khi chốt test & độ phức tạp:**
- *"To prove this works, I'd test three edge cases: empty input, duplicate versions arriving out of order, and a zero-value record versus a missing key."*
- *"This runs in O(n) time and O(n) memory. If the dataset exceeds RAM, I'd sort externally by key or push deduplication down to DuckDB/Spark."*

---

## 4. Trình bày System Design & Trade-offs

- *"I'll start with the simplest architecture that satisfies the SLA, and call out the exact threshold that would justify adding Kafka or Spark."*
- *"I want to separate the data plane from the control plane: Airflow orchestrates dependencies and retries, while the warehouse executes the SQL."*
- *"A green DAG doesn't guarantee correct metrics, so I'll place reconciliation and completeness gates before atomically swapping the published table."*
- *"To prevent silent data drift for the AI assistant, I'd enforce role-based access and PII masking at the data layer **before** retrieval—never inside the prompt."*
- *"The trade-off here is freshness versus cost. If we cut budget by 50%, I'd keep raw replay and quality gates intact and relax refresh frequency on non-critical marts first."*

---

## 5. Xử lý sự cố & báo cáo bình tĩnh (Incident Update)

> *"Quick update: the morning sales dashboard is currently showing a discrepancy between summary and detail views. We're keeping stakeholders on the last verified snapshot from [06:30] while checking whether this is a version/cache mismatch or missing upstream partitions. No data loss is confirmed yet. I'll send the next update at [07:25] with root cause and ETA."*

**Cụm từ ăn điểm:**
- *"Let's separate data bugs from real business shifts."*
- *"I'll verify the hypothesis with a two-way key diff at the same cutoff."*
- *"We shouldn't replay blindly until we check whether the previous commit actually succeeded."*

---

## 6. Behavioral (STAR), bất đồng & chặn Scope Creep

- **Nhận trách nhiệm rõ:** *"In that situation, my specific responsibility was..."*
- **Nêu phương án đã bỏ:** *"We considered [Option A], but rejected it because [cost/complexity/risk], and went with [Option B] instead."*
- **Bất đồng văn minh:** *"I see your point about shipping faster. My concern is that skipping key reconciliation could silently double revenue. What if we ship a thin end-to-end slice with automated checks first?"*
- **Chặn yêu cầu gấp (Client/Stakeholder):** *"Happy to help add those columns. To keep Friday's release safe with proper backfill and UAT, we have two options: ship the 3 critical columns on Friday and the rest next sprint, or shift sign-off to Wednesday."*
- **Nói trung thực khi chưa biết:** *"I haven't operated [Tool X] in production yet, though I understand its role as [concept] and have solved the same problem using [Tool Y]. Here's how I'd approach it..."*

---

## 7. Câu hỏi ngược lại ấn tượng cuối buổi

- *"What's the biggest data quality or reliability challenge the team had to fix in the past 6 months?"*
- *"How does the team balance shipping fast with automated tests, contracts, and governance?"*
- *"How is your team currently integrating AI—both in how engineers work and in serving governed data to AI products?"*
- *"What would make you look back after 90 days and say hiring for this role was a clear win?"*

[Quay lại mục lục phỏng vấn](README.md) · [13 · Bản đồ 4 nhóm công ty VN](13_company_tiers_and_round_playbook.md) · [17 · CV, Portfolio & Offer VN](17_cv_portfolio_and_offer_vn.md)
