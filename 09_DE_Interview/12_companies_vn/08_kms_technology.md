# KMS Technology · tư vấn kỹ thuật toàn cầu, migration và làm việc với khách hàng

Dựa trên thông tin công khai từ [KMS Technology](https://kms-technology.com/), doanh nghiệp cung cấp dịch vụ kỹ thuật phần mềm và dữ liệu cho khách hàng quốc tế (chủ yếu Bắc Mỹ), nhấn mạnh **cloud data migration (AWS/Azure/GCP), Databricks/Snowflake/BigQuery, Apache Spark/Airflow** và xu hướng **AI-native data engineering**.

**Đề mô phỏng (Nhóm C · outsourcing/consulting toàn cầu tại VN).** Bạn tham gia dự án chuyển đổi kho dữ liệu và xây pipeline báo cáo cho một khách hàng tại Mỹ. Một số câu dùng tiếng Anh mô phỏng vòng **client interview**.

## Q129 · Cơ bản

**Khách hàng gửi spec ngắn gọn: *"Build a daily sales pipeline from our CRM to Snowflake in 2 weeks."* Bạn hỏi lại 4 câu nào trước khi ước lượng effort?**

<details>
<summary>Đối chiếu câu trả lời</summary>

1. Khối lượng dữ liệu hiện tại, tần suất thay đổi và có cần backfill lịch sử bao nhiêu năm?
2. Định nghĩa doanh số, múi giờ, xử lý xóa/cập nhật mềm và khóa duy nhất là gì?
3. Nguồn CRM có API rate limit, quyền truy cập sandbox/prod và dữ liệu PII nào không?
4. Định nghĩa *Done* (AI/BI đọc bảng nào, cần CI/CD, test, tài liệu, bàn giao vận hành đến mức nào)?

<details>
<summary>Hỏi tiếp — Nếu khách bảo "cứ làm trước rồi tính sau"?</summary>

Chốt giả định bằng văn bản (email/ticket) kèm rủi ro và thời hạn xác nhận, bắt đầu từ slice nhỏ kiểm chứng được kết nối nguồn thay vì đoán toàn bộ logic nghiệp vụ.

</details>

</details>

## Q130 · Cơ bản

**How do you manage expectations when a US client asks you to add a last-minute feature one day before UAT sign-off?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Acknowledge the business goal, make the impact transparent (testing, backfill, regression risk, and UAT schedule), and offer clear options: either ship the agreed scope on time and queue the new feature in the next sprint, or shift the sign-off date to cover full testing and reconciliation. Confirm the chosen option in writing.

<details>
<summary>Hỏi tiếp — What if the client insists both must happen tomorrow?</summary>

Break down what cannot be skipped (data correctness, security/PII checks, rollback plan) and ask which specific lower-risk item can be deferred or which manual workaround is acceptable, escalating early to the engagement lead if needed.

</details>

</details>

## Q131 · Ứng dụng · SQL

**Viết SQL đối chiếu chuyển dữ liệu khách hàng (`src` vs `tgt`) để tìm đúng các dòng `mismatch`, `missing_in_target` và `extra_in_target` mà không để giá trị `0` hay `NULL` lọt qua.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đầu ra mong đợi trên DuckDB (và PostgreSQL): `T2 mismatch`, `T3 missing_in_target`, `T5 extra_in_target` (`T4` giá trị `0` khớp ở cả hai phía nên không báo lỗi).

```sql
WITH src(id, acct, amt) AS (
  VALUES ('T1', 'A', 100), ('T2', 'A', 50), ('T3', 'B', 80), ('T4', 'B', 0)
),
tgt(id, acct, amt) AS (
  VALUES ('T1', 'A', 100), ('T2', 'A', 45), ('T4', 'B', 0), ('T5', 'B', 20)
),
compared AS (
  SELECT
    COALESCE(s.id, t.id) AS id,
    CASE
      WHEN s.id IS NULL THEN 'extra_in_target'
      WHEN t.id IS NULL THEN 'missing_in_target'
      WHEN s.acct IS DISTINCT FROM t.acct OR s.amt IS DISTINCT FROM t.amt THEN 'mismatch'
      ELSE 'ok'
    END AS diff_type
  FROM src s
  FULL OUTER JOIN tgt t ON s.id = t.id
)
SELECT id, diff_type
FROM compared
WHERE diff_type <> 'ok'
ORDER BY id;
```

<details>
<summary>Hỏi tiếp — Nếu một trong hai bảng bị trùng `id` thì câu query này che lỗi gì?</summary>

`FULL OUTER JOIN` trên khóa chưa duy nhất sẽ nhân dòng khiến một phía lặp lại nhưng vẫn trông như khớp một phần. Luôn kiểm tra tính duy nhất của `id` ở **cả hai bảng trước khi nối**.

</details>

</details>

## Q132 · Ứng dụng

**Khách hàng muốn chuyển từ AWS Redshift sang Databricks/Snowflake nhưng hỏi: *"Có cần chuyển hết 200 bảng một lúc không?"* Bạn đề xuất chiến lược nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Đề xuất **migrating in waves** (theo từng domain/data product). Wave 1 chọn 1 luồng ít rủi ro nhưng đủ đại diện để kiểm chứng connector, IAM, CI/CD, đối soát và chi phí thực. Chạy song song và ký nghiệm thu từng wave thay vì "big-bang cutover" cuối dự án.

<details>
<summary>Hỏi tiếp — Khó khăn lớn nhất khi chia wave là gì?</summary>

Các bảng dùng chung (conformed dimensions) và phụ thuộc chéo giữa báo cáo cũ/mới; cần vẽ lineage trước để đóng gói biên giới rõ và tránh đồng bộ vòng lặp hai chiều kéo dài.

</details>

</details>

## Q133 · Ứng dụng

**Trong dự án client, teammate dùng AI sinh một dbt model chạy pass nhưng không có test và hardcode ngày. Khi review PR, bạn nhận xét thế nào?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Review trực tiếp vào rủi ro bảo trì: (1) hardcode ngày phá vỡ backfill/tính lại và sẽ lệch khi lên production, (2) thiếu `unique`/`not_null` và test nghiệp vụ khiến lỗi grain lọt thẳng sang dashboard khách, (3) đề nghị tách macro/biến `var()` kèm unit test ngắn thay vì yêu cầu viết lại toàn bộ theo sở thích cá nhân.

<details>
<summary>Hỏi tiếp — Quy chuẩn nào giúp team giảm lỗi kiểu này trước cả lúc mở PR?</summary>

Dựng CI tối thiểu: SQL lint, `dbt parse`/`build` trên slim sample, data tests + kiểm không hardcode credential/schema môi trường prod.

</details>

</details>

## Q134 · Chuyên sâu

**Explain to a non-technical client sponsor why an automated CI/CD pipeline and data tests are worth spending week 1 on instead of rushing dashboards.**

<details>
<summary>Đối chiếu câu trả lời</summary>

Shipping an untested dashboard quickly creates hidden rework: one wrong join or duplicate load can erode executive trust and take weeks to unwind. Investing early in automated tests and clean deployment catches bad loads before stakeholders see them, makes future changes predictable, and lowers ongoing support cost after handover.

<details>
<summary>Hỏi tiếp — How do you still show visible progress in week 1?</summary>

Deliver a thin end-to-end slice of one agreed KPI from source to staging/test/mart with sample reconciliation numbers so the sponsor sees both working value and automated guardrails.

</details>

</details>

## Q135 · Chuyên sâu

**Một khách hàng ở Mỹ bị ràng buộc compliance (dữ liệu thật không được đưa về máy dev ở VN). Nhóm phát triển và test pipeline kiểu gì?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Làm việc trên **dữ liệu tổng hợp (synthetic)** có cùng schema, distribution và edge cases (NULL, ties, unicode, múi giờ), hoặc chạy trong môi trường cloud sandbox/VDI cô lập của khách với quyền tối thiểu và mask PII. Không bao giờ tải dữ liệu production thật về laptop cá nhân để debug.

<details>
<summary>Hỏi tiếp — Nếu một bug chỉ xảy ra trên dữ liệu production thật?</summary>

Viết truy vấn chẩn đoán chỉ trả về số đếm/mã loại lỗi (không in payload PII), tái hiện lại cùng hình thái lỗi trên bộ dữ liệu synthetic ở dev để viết regression test trước khi deploy bản sửa.

</details>

</details>

## Q136 · Chuyên sâu

**Khi bàn giao dự án (handover) cho đội nội bộ của khách hàng sau 6 tháng, bạn chuẩn bị những gì để không bị gọi hỗ trợ khẩn mỗi tuần?**

<details>
<summary>Đối chiếu câu trả lời</summary>

Bộ bàn giao 4 phần: (1) sơ đồ kiến trúc & lineage cập nhật theo code thật, (2) **runbook xử lý sự cố thường gặp** (lỗi nguồn, trễ file, backfill an toàn, rollback phiên), (3) `DECISIONS.md` giải thích các lựa chọn/giới hạn đã thống nhất, và (4) buổi diễn tập chạy thử tình huống lỗi thực tế cùng đội khách.

<details>
<summary>Hỏi tiếp — Làm sao biết runbook thực sự dùng được?</summary>

Để một kỹ sư khác chưa từng viết pipeline đó tự làm theo runbook xử lý một sự cố giả lập ở môi trường staging mà không cần hỏi tác giả.

</details>

</details>

## Tự đánh giá

Ở công ty tư vấn/dịch vụ toàn cầu, **tiếng Anh rõ ràng, ước lượng có cơ sở, kiểm soát phạm vi và bàn giao sạch sẽ** nặng tương đương kỹ năng code. Ôn [CI/CD và phát hành](../../03_Orchestration_And_Deployment/03_CI_CD/manual/01_query_to_release.md) và [FPT Software](03_fpt_software.md).

[Mục lục theo công ty](README.md) · [Bản đồ 4 nhóm công ty VN](../13_company_tiers_and_round_playbook.md)
