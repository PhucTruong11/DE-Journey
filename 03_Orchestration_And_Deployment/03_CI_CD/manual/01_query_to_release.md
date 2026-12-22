# 01 · Từ một câu SQL phân tích tới chỉ số dùng chung

Analyst đã trả lời “A trước B” bằng [một câu SQL](../../../01_Foundation/02_SQL/manual/07_ordered_funnel_and_cohorts.md). Khi nhiều báo cáo dùng lại, cần biết truy vấn chạy trên lô nào, ai duyệt nghĩa, phần nào phải tính lại và bản nào được phép hiển thị. Dùng [case sản phẩm](../../../05_System_Design_And_Ops/cases/product_funnel.md) để lần theo thay đổi.

## Core · chia theo grain và trách nhiệm

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
  S["Nguồn đã đăng ký"] --> E["stg_events"]
  E --> I["int_session_steps"]
  I --> M["mart_compare_daily"]
  M --> G{"Đối soát trên cùng bản vào"}
  G -->|Đạt| P["Phiên bản cho BI"]
  G -->|Lệch| H["Giữ bản trước"]
  T["Bộ dữ liệu kiểm thử"] -.-> I
  R["Lịch và phạm vi chạy"] -.-> E
  R -.-> G
```

| Phần | Hợp đồng | Lỗi cần bắt |
| --- | --- | --- |
| `stg_events` | Một phiên bản hợp lệ mỗi shop × event, đồng hồ và loại event có nghĩa | ID trùng khác payload, giờ sai đơn vị, loại event mới bị mất |
| `int_session_steps` | Một dòng mỗi shop × phiên × ngày, giữ cả phiên chỉ có A | Lọc mất mẫu, B trước A, A và B hòa giờ, B lặp |
| `mart_compare_daily` | Một dòng mỗi shop × ngày × nhóm độc quyền | AVG tỷ lệ nhóm, thiếu ngày, cộng phiên qua nhiều sản phẩm |
| Metric và BI | Tử, mẫu, tên rõ, mốc dữ liệu đủ và quyền đọc | So hai phiên bản công thức như hai ngày liên tiếp |

Ba phần có thể nằm trong cùng kho. Dùng [graph dbt](../../../04_Data_Processing/01_dbt/manual/01_project_and_model_graph.md) để đọc phụ thuộc dữ liệu, [Airflow](../../01_Airflow/manual/05_elt_case.md) để lần theo lần chạy. Việc lấy dữ liệu từ nguồn diễn ra trước các model trên.

## Advanced · bằng chứng ở từng lần chuyển

1. **Trước khi sửa.** Chốt ID thay đổi, ví dụ chuyển từ reach sang đo thứ tự, danh sách dashboard phụ thuộc và các kỳ có đủ độ phân giải giờ. Tách tên metric nếu cả hai còn ý nghĩa.
2. **Khi review.** Giữ dữ liệu giả lập nhỏ cùng expected output. Trường hợp B → A → B phải đạt, A duy nhất vẫn nằm trong mẫu, không có A cho mẫu 0. Thử join làm nhân dòng. Biên dịch chỉ phát hiện một phần lỗi.
3. **Trong môi trường cô lập.** Dùng schema và dữ liệu thử tách khỏi bảng phục vụ. Xác định model thay đổi cùng các nhánh phụ thuộc. Lưu danh sách thực sự chạy, kết quả và phần bị bỏ qua. Đối chiếu với [artifacts của dbt](../../../04_Data_Processing/01_dbt/manual/05_execution_selection_and_artifacts.md).
4. **So hai bản.** Giữ cùng input và quyền, đổi logic để đo chênh định nghĩa. Giữ cùng logic, đổi input để đo chênh do dữ liệu tới muộn. Thay đồng thời cả hai sẽ khó quy lỗi.
5. **Trước công bố.** Chọn lô đủ scope, kiểm nguồn, mẫu số theo từng ngày và tập phiên đổi nhóm. So với full recompute cho khoảng nhỏ gồm ngày sát biên. Bản lô mới chỉ hiển thị sau khi đạt điều kiện và kiểm quyền.
6. **Sau công bố.** Đọc từ vai trò BI, xác nhận bản thực sự được đọc. Nếu sai, quay về tổ hợp logic, dữ liệu và định nghĩa tương thích. Hoàn tác Git riêng lẻ không khôi phục bảng đã bị ghi đè.

| Thay đổi | Dữ liệu phải tính lại | Xác nhận |
| --- | --- | --- |
| B đến muộn trong ngày D | Toàn phiên có B, mart ngày D | Reach có thể giữ nguyên trong khi ordered tăng |
| Sửa thời gian từ D qua D+1 | Cả phiên-ngày cũ và mới, kể cả nhóm không còn dòng | Không giữ lại dòng cũ khi chỉ upsert |
| Đổi cửa sổ từ cùng ngày sang 24 giờ | Tất cả kỳ có thể so sánh và dữ liệu biên, giữ riêng bản cũ | Chốt ngày gắn kết quả, loại kỳ chưa đủ tuổi và kiểm chi phí |
| Đổi quyền đọc | Mô hình cấp quyền, cache và các bản xuất liên quan | Kiểm cả người được cấp và người bị từ chối |

Đọc tiếp [CI/CD](README.md), [quản trị thay đổi](../../../05_System_Design_And_Ops/02_Lineage_And_Catalog/manual/01_governance_and_metric_changes.md) và [khôi phục khi nhiều nơi ghi](../../../05_System_Design_And_Ops/manual/05_distributed_recovery.md). Chủ đề chuyển từ phân tích đơn lẻ sang sở hữu mô hình dựa trên [DA → AE](https://github.com/tunguyenn99/data-road-map-by-roles/blob/6ccc86c09001afc972b6c0979ed379e8baa5ca23/roadmap_viet/ROADMAP-SWITCH-DA-TO-AE.md).
