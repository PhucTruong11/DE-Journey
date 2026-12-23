# Data quality · Great Expectations trong pipeline DE

**Đọc trước:** [clean/schema evolution](../../../04_Data_Processing/00_ELT_Flow/manual/04_clean_standardize.md), [SQL grain/JOIN](../../../01_Foundation/02_SQL/manual/README.md), [quality và publish](../../../04_Data_Processing/00_ELT_Flow/manual/06_metadata_quality_operations.md).
**Mục tiêu:** biết kiểm dữ liệu nào, dùng rule nào, kết quả kiểm bảo vệ boundary nào và recovery ra sao.
Đây là kiến trúc học tập; repo không khẳng định đang có GX service, Pydantic schema hay một số lượng dbt tests đã triển khai.

## 1. GX nhận gì và trả gì?

Great Expectations (GX) Core là Python library tổ chức validation workflows.
Đầu vào là dataset/batch có scope rõ cùng expectations; đầu ra là validation results và actions/docs theo cấu hình.
GX không thay ingestion, không tự sửa dữ liệu và không tự tạo giao dịch publish.

| Concept | Vai trò | Ví dụ sales |
| --- | --- | --- |
| Data Context | Cấu hình/metadata và access tới workflow components | Kết nối và validation definitions của môi trường kiểm |
| Data Source | Cách GX kết nối data store | SQL engine hoặc supported dataframe/file source |
| Data Asset | Tập records cần kiểm | Candidate order-lines |
| Batch Definition / Batch | Định nghĩa cách chọn phạm vi / dữ liệu cụ thể được chọn | Shop S1, business day20, input batch B27 |
| Expectation | Một assertion có thể kiểm | line_id required, amount trong domain |
| Expectation Suite | Nhóm assertions có tên | Contract của line fact |

[GX Core overview](https://docs.greatexpectations.io/docs/core/introduction/gx_overview/) giải thích các components này.
Data Asset/Batch trong GX là khái niệm validation; không tự đồng nhất với Airflow Asset/event hay ingestion batch ID.
Kết nối source/engine và từng expectation có support matrix; pin library/dependencies theo deployment thực tế.

## 2. Validation Definition, Checkpoint và Data Docs

Validation Definition nối Batch Definition với Expectation Suite.
Checkpoint chạy các validation definitions và actions được khai báo.
Data Docs là tài liệu/report đọc được về expectations và results khi workflow có cấu hình tạo chúng.

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    D["Fixed candidate + input scope"] --> B["GX Batch"]
    E["Versioned Expectation Suite"] --> V["Validation Definition"]
    B --> V
    V --> C["Checkpoint run"]
    C --> R["Validation results / evidence"]
    R --> A["Configured actions / Data Docs"]
    R --> G{"Pipeline gate policy"}
    G -->|pass| P["Publish đúng candidate đã kiểm"]
    G -->|fail| H["Hold + diagnose / repair"]
```

Checkpoint của GX là cơ chế chạy validation, khác streaming checkpoint hoặc source cursor.
Gate phải đánh giá result/severity và chặn serving reference theo policy; chỉ sinh report xanh/đỏ không thực hiện publication protocol.
Nguồn: [Validation Definition](https://docs.greatexpectations.io/docs/core/run_validations/create_a_validation_definition/), [Checkpoint](https://docs.greatexpectations.io/docs/reference/api/checkpoint_class/).

## 3. Pydantic, dbt tests và GX có thể cùng tồn tại

| Cơ chế | Boundary phù hợp | Điều không được suy ra |
| --- | --- | --- |
| Python/Pydantic validation nếu project dùng | Một object/envelope tại trust boundary, types/domain theo schema | Dataset đủ pages/unique keys hoặc JOIN bảo toàn tiền |
| dbt data tests | Relations trên target và assertions SQL theo model graph | Parser nguồn đã hiểu đúng mọi fields hoặc consumer đang đọc candidate đó |
| GX | Batch/dataframe/SQL validation workflows theo execution support | Tự có mọi business rule hoặc tự rollback writes |
| Reconciliation riêng | Key sets, scope, measures giữa các lớp cùng input/as-of | Chỉ cần một total khớp là mọi dimension đúng |

Chọn công cụ theo boundary và evidence, tránh viết cùng rule ở ba nơi mà không có owner/version.
GX có thể dùng trong project nhiều Python/PySpark hoặc SQL; không có quy tắc “có dbt thì không dùng GX”.
Một tập SQL tests đủ nhu cầu hiện tại có thể tiếp tục dùng, không cần thêm GX chỉ vì platform lớn hơn.
Chi tiết dbt: [snapshots/testing/contracts](../../../04_Data_Processing/01_dbt/manual/04_snapshots_and_testing_system.md).

## 4. Thiết kế checks từ contract

| Nhóm | Cần chốt trước | Assertion tham chiếu |
| --- | --- | --- |
| Shape/type | Schema version, nullable và target semantics | Required fields có mặt, amount đúng numeric contract |
| Identity | Grain và tenant/source scope | Một current row cho shop×line_id |
| Domain | Business range/unit, valid exceptions | Quantity nguyên; currency thuộc allowlist |
| References | Population/as-of và unknown policy | Refund tham chiếu eligible line |
| Coverage/freshness | Expected shops/dates/feeds, time signal | Đủ scopes; lag theo cutoff đã thỏa thuận |
| Business conservation | Eligibility, currency, attribution | sales − refund = net cùng scope |

Không mặc định mọi amount phải dương: refund có thể được biểu diễn signed hay unsigned tùy contract.
Distribution “lệch3sigma” chỉ là rule khi có baseline/phân phối/seasonality phù hợp.
Data bất thường có thể là thay đổi kinh doanh thật; statistical alert cần evidence và triage, không tự xóa records.

## 5. Case: gate trước publish daily sales

Fixture tham chiếu: shop S1, VND, hai orders; ba lines có sales230000 và canonical successful refund20000.
Expected net210000; time attribution gắn refund về ngày đơn gốc.

| Boundary | Evidence cần kiểm | Nếu fail |
| --- | --- | --- |
| Raw ready | Manifest complete, đủ feeds/shop/cutoff | Chưa build/validate như dữ liệu complete |
| Canonical lines | Unique current keys, required amount/date, no unresolved latest-version errors | Hold affected scope, repair parser/state |
| Candidate facts | References và JOIN cardinality, sales230000/refund20000 | Điều tra fan-out/duplicates/eligibility |
| Mart | Groups/keys và net210000 theo cùng input/as-of | Recompute đầy đủ affected groups |
| Release | Consumer pointer chọn đúng candidate đã được kiểm | Verify/reconcile publication outcome |

GX suite có thể thực hiện một phần assertions; các checks khác có thể đã nằm trong dbt hoặc source ledger.
Một line bị quarantine làm total accepted giảm nhưng không tự khiến total nguồn hợp lệ.
Validation trên sample chỉ là bằng chứng cho sample; không gắn nhãn toàn batch đạt nếu chưa kiểm coverage cần thiết.

## 6. Recovery và chi phí

Giữ input batch/table version, code/suite version, validation invocation, outcomes và failure references.
Failure rows có thể chứa PII: giữ quyền/retention, ưu tiên references và bounded samples phù hợp.
Khi sửa parser/expectation, replay đúng scope rồi validate lại; không sửa rule chỉ để report xanh nếu contract chưa đổi.

Candidate mutable có thể đổi giữa validate và publish; freeze inputs/materialize hoặc dùng version/release protocol phù hợp engine.
Không rollback ingestion checkpoint chỉ vì metric test fail khi raw đã commit đủ để replay.
Checks full uniqueness/distributions có thể scan/shuffle lớn; partition pruning và batch scope giảm cost khi vẫn giữ đúng assertion.

## 7. Evidence bàn giao cho người học/vận hành

| Field/context | Cần dùng vào đâu? |
| --- | --- |
| Dataset key + input version/as-of | Xác nhận check đang nói về cùng snapshot với model/release |
| Suite/logic version + selected assertions | Biết rule nào đã chạy và rule nào chưa được chọn |
| Evaluated rows/scope + rejected population | Phân biệt pass trên subset với full product coverage |
| Outcome/severity + unexpected-row references | Quyết định blocker/warning theo impact đã chốt |
| Candidate/release identity | Chỉ publish output đã được kiểm, giải thích incident sau đó |

Các fields trên là contract tham chiếu cho evidence registry, không phải khẳng định mọi backend GX tự lưu đủ mọi field.
Nếu input bị thay sau validation, cần kiểm lại hoặc chứng minh candidate immutable trong boundary đã chọn.

## 8. Khi cần thêm GX?

Dùng khi cần validation workflows/reporting thống nhất cho nhiều datasets/backends và team có owner duy trì suites.
Giữ cách nhỏ hơn nếu asserts/SQL tests + ledger hiện có đã tạo đủ evidence và recovery cho product contract.
Đọc tiếp [lineage/catalog](../../02_Lineage_And_Catalog/manual/README.md) để tìm dataset/owner, [observability](../../03_Observability/manual/README.md) để theo dõi vận hành.

Nguồn chính thức đối chiếu **08/12/2026**; mô tả GX Core hiện hành, không sao chép recipes phiên bản cũ.
Không chạy GX/backend thực tế trong tài liệu này; các amounts và protocol là case kiến trúc tham chiếu.

[Từ khảo sát nguồn tới kiểm tra khóa, MAD và điều kiện công bố](01_profiling_and_quality_gates.md) · [Vận hành](../../README.md).
