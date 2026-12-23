# 17 · CV DE chuẩn ATS/AI Screening, Portfolio & Đàm phán Offer tại Việt Nam

**Mục tiêu.** Có nền tảng kỹ thuật tốt mà CV không qua vòng lọc (ATS + AI screening + recruiter đọc 10 giây) hoặc bị hụt ở bước thương lượng offer thì vẫn bỏ lỡ cơ hội. Bài này tóm tắt đúng thứ hiệu quả tại thị trường Việt Nam cho cả 4 nhóm công ty ([bài 13](13_company_tiers_and_round_playbook.md)).

---

## 1. Cấu trúc CV DE 1 trang (chuẩn ATS & AI Screening 2025–2026)

Giữ **1 trang A4** nếu dưới 4 năm kinh nghiệm (tối đa 2 trang nếu Senior+), **1 cột, font đơn giản, xuất PDF dạng text** (không chèn ảnh/biểu đồ thanh % kỹ năng — ATS và AI parser đọc sai!).

**Thứ tự section chuẩn:**
1. **Header gọn:** Họ tên · Vị trí mục tiêu (`Data Engineer`) · Thành phố · Email · LinkedIn · GitHub.
2. **Summary (2 dòng, không sáo rỗng):** Nêu rõ level/chuyên môn + 3–4 kỹ năng mũi nhọn khớp JD + 1 minh chứng thực tế.
3. **Technical Skills (nhóm theo vai trò, tối đa 4–5 dòng):**
   - *Languages & Query:* SQL (PostgreSQL, DuckDB, BigQuery), Python (testing, API ingestion)
   - *Data Platform & Modeling:* dbt, Apache Airflow, Star Schema/SCD, ClickHouse / Spark (nêu trung thực mức độ!)
   - *Storage & Ops:* Parquet, Docker, Git, GitHub Actions / CI, Linux
   - *Không nhét* 30 tool bạn chỉ mới đọc tên 1 lần — interviewer sẽ hỏi sâu đúng tool bạn liệt kê!
4. **Experience / Key Projects (mỗi mục 3–4 bullet theo công thức XYZ):**
   > **Đã đạt `[Kết quả / Bằng chứng đo được]` nhờ `[Quyết định kỹ thuật / thiết kế cụ thể]` dùng `[Công cụ chính]`**
5. **Education & Certifications** (chỉ ghi chứng chỉ/học bổng liên quan).

---

## 2. Chuyển dự án cá nhân thành bullet sắc nét (và trung thực)

**Tuyệt đối phân biệt dự án học tập với production!** Nếu chưa có kinh nghiệm công ty, ghi rõ `[Personal Project]` và chứng minh chiều sâu kỹ thuật thay vì bịa "phục vụ 1 triệu người dùng".

### Ví dụ viết lại từ 2 case study trong repo

**Thay vì viết mơ hồ:**
- ❌ *"Used Python, Airflow, dbt, PostgreSQL, Docker to build a data pipeline for laptop data."*

**Viết lại sắc nét, có bằng chứng kiểm chứng được:**
- ✅ *"[LapLapTech] Designed an end-to-end ELT pipeline (Python → ClickHouse/PostgreSQL → dbt → Streamlit, orchestrated by Airflow + Docker) producing **12 Gold analytical tables** with explicit grain contracts and reconciliation checks."*
- ✅ *"[LapLapTech] Built idempotent ingestion and quality validation boundaries (deduplication, freshness/null checks, explicit failure isolation) to prevent silent metric inflation during re-runs."*
- ✅ *"[Stock_Prediction] Implemented a multi-source crypto & DeFi ingestion workflow (Binance, OKX, DefiLlama → Parquet/DuckDB Silver layer) preserving observation timestamps and coverage checks to separate missing data from true zero values."*

*(Luôn đối chiếu đúng số liệu hiện có ở commit mới nhất trên GitHub của chính bạn trước khi dán vào CV!)*

### Dấu hiệu CV "AI-generated" bị recruiter & HM loại ngay
- Lặp dày từ sáo rỗng: *spearheaded, leveraged, revolutionized, passionate, cutting-edge, synergistic*.
- Bullet nào cũng dài 3 dòng mà **không có 1 con số, grain, lỗi đã xử lý hay trade-off cụ thể**.
- Liệt kê kỹ năng trái ngược năm kinh nghiệm (ví dụ Fresher nhưng ghi "Architected petabyte-scale Kafka/Flink/Iceberg platform").

---

## 3. Đồng bộ GitHub Portfolio để interviewer tin ngay

Một Hiring Manager thường chỉ mở GitHub của bạn trong **60 giây**. Đảm bảo 2 repo chủ lực (`pin` lên profile) có đủ:
1. **1 sơ đồ kiến trúc Mermaid gọn** ngay đầu `README.md` (ghi rõ Input → Output & grain).
2. **Mục `How to run` + sample nhỏ** chạy lại được.
3. **Mục `Trade-offs & Known Limitations`** (2–3 gạch đầu dòng ngắn: chọn tool này vì sao, bỏ tool nào, điểm gãy ở tải nào).
4. **Tests thật** (`dbt test` / `pytest` / reconciliation check) + CI xanh trên GitHub Actions.
5. **Không có secrets, `.env` hay file dump lớn rác.**

---

## 4. Đàm phán Offer & Lương tại Việt Nam (Nhóm A / B / C / D)

> **Lưu ý:** Mức lương và cấu trúc gói đãi ngộ thay đổi mạnh theo năm, level và từng công ty — hãy khảo sát thêm báo cáo thị trường (ITviec, TopDev, Glassdoor, NodeFlair) ngay trước khi ứng tuyển.

### Checklist 8 điểm PHẢI hỏi rõ trước khi gật đầu nhận Offer
1. **Gross hay Net?** Đóng BHXH trên **full lương** hay mức cơ sở?
2. **Tháng lương 13 & thưởng hiệu suất** (cố định trong hợp đồng hay "tùy tình hình kinh doanh")?
3. **Thử việc (2 tháng):** hưởng **85%** hay **100%** lương?
4. **Hình thức làm việc:** Onsite / Hybrid (mấy ngày/tuần) / Remote? Có phụ cấp thiết bị/gửi xe/ăn trưa?
5. **Ngày nghỉ phép & làm ngoài giờ (OT / On-call):** Vị trí DE có trực đêm khi pipeline fail không? Cách tính bù/phụ cấp trực?
6. **Lộ trình review lương** (6 hay 12 tháng/lần) & ngân sách học chứng chỉ/cloud sandbox?
7. **Tech stack & thực trạng dữ liệu thật** (hỏi từ vòng HM: đang xây mới hay chỉ bảo trì hệ legacy?).
8. **ESOP / Cổ phiếu** *(nếu startup/unicorn)*: lịch vesting, thanh khoản và định giá — coi là phần cộng thêm, **không** cắt lương cứng để đổi lấy lời hứa ESOP.

### Kịch bản trả lời câu "Mức lương mong muốn của bạn?"
- **Khi chưa biết budget (vòng HR):**
  - *VN:* *"Dựa trên phạm vi công việc của vị trí và kinh nghiệm hiện tại của em, em kỳ vọng khoảng X–Y triệu Gross/tháng, và em sẵn sàng linh hoạt tùy theo cấu trúc tổng gói (thưởng, BHXH, cơ hội phát triển). Không biết khoảng ngân sách công ty dự kiến cho vị trí này là bao nhiêu ạ?"*
  - *EN:* *"Based on the role scope and my current experience, I'm targeting X–Y million VND gross per month, depending on the total package and bonus structure. Could you share the budgeted range for this role?"*
- **Khi muốn thương lượng thêm sau khi nhận offer (Counter-offer lịch sự):**
  - Cảm ơn rõ ràng + khẳng định rất thích team/bài toán → nêu 1 mức cụ thể có cơ sở (kỹ năng hiếm, phạm vi trách nhiệm, offer cạnh tranh thật nếu có) → giữ giọng hợp tác thay vì tối hậu thư.
  - *Mẫu EN:* *"Thank you very much for the offer—I'm really excited about the team and the data platform roadmap. Given my hands-on experience in [SQL modeling / dbt / Airflow / domain], would there be flexibility to bring the base salary to X? If we can meet there, I'd be happy to sign right away."*

[Quay lại mục lục phỏng vấn](README.md) · [13 · Bản đồ 4 nhóm công ty VN](13_company_tiers_and_round_playbook.md) · [18 · English Phrasebook](18_english_interview_phrasebook.md)
