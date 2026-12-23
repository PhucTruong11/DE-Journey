# Git & GitHub cho thay đổi pipeline dữ liệu

Git ghi lịch sử logic, schemas và tài liệu để hiểu một số liệu được tạo bởi phiên bản nào. GitHub hỗ trợ review và checks; lịch sử code không thay thế lịch sử input hay trạng thái của hệ thống dữ liệu.

## Công đoạn, input và output

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart LR
    C["Metric / schema / SQL change"] --> B["Branch + reviewable diff"]
    B --> P["PR: impact + checks + owner"]
    P --> V["Commit / release version"]
    V --> R["Run metadata ghi logic version"]
    R --> D["Dataset output có thể truy vết"]
```

| Input | Output cần có |
| --- | --- |
| Code, SQL, contract, dependency change | Diff có thể review, lý do và ảnh hưởng |
| Thay đổi metric/schema | Version và compatibility/backfill decision |
| Checks và review | Bằng chứng trước khi phát hành |
| Commit/release | Logic version được ghi trong run metadata |

## Concepts cần học

| Concept | Dùng trong DE |
| --- | --- |
| Working tree / staging / commit | Biết thay đổi nào sẽ vào phiên bản tiếp theo |
| Branch | Cô lập một thay đổi có mục đích |
| Diff / history | Hiểu metric, JOIN hoặc schema đã đổi ở đâu |
| Fetch / pull / merge | Đồng bộ và kết hợp thay đổi, nhận diện conflicts |
| Pull request | Review nghĩa business, migration và behavior, không chỉ syntax |
| Ignore policy | Loại secrets, raw PII, large generated data và runtime state khỏi repo |
| Release / rollback | Xác định logic version và kế hoạch khôi phục dữ liệu tương ứng |

Một thay đổi nhỏ như đổi INNER JOIN thành LEFT JOIN có thể đổi denominator hoặc totals. Review cần mô tả trigger, trước/sau, metric version và cách đối soát.

## Có thể truy vết gì?

Git commit định danh logic/tài liệu đã lưu. Muốn tái tạo report còn cần input snapshot/batch, config, dependencies, as-of và output/release ID phù hợp.

Merge code không tự thực hiện schema migration hoặc backfill. Revert code cũng không tự hoàn tác rows đã ghi, xóa file output hoặc phục hồi số liệu lịch sử.

## Commands cần đọc được

```bash
git status --short
git diff
git log --oneline -5
```

Đây là các thao tác đọc trạng thái/lịch sử. Những thao tác thay đổi lịch sử hoặc dữ liệu cần hiểu rõ scope và quy trình của repo; không dùng reset/force push như cách mặc định để sửa pipeline.

## Cheatsheet thao tác DE hằng ngày

| Nhu cầu | Lệnh gọn | Lưu ý an toàn |
| --- | --- | --- |
| Tạo nhánh tính năng/sửa SQL | `git switch -c feat/mart-refunds` | Không sửa thẳng trên `main` |
| Cập nhật nhánh cá nhân theo `main` | `git fetch origin && git rebase origin/main` | Chỉ rebase nhánh chưa chia sẻ chung; tránh force-push lên `main` |
| Gộp nhánh có review rõ | PR **Squash & merge** hoặc **Merge commit** | Ghi rõ ảnh hưởng metric/backfill trong mô tả PR |
| Lấy đúng 1 bản vá từ nhánh khác | `git cherry-pick <commit-sha>` | Kiểm lại xung đột SQL/schema |
| Hoàn tác commit đã push an toàn | `git revert <commit-sha>` | Tạo commit đảo chiều mới (giữ lịch sử, nhớ tự xử lý dữ liệu đã ghi!) |
| Gỡ bỏ nhầm file lớn/secret chưa commit | `git restore --staged <file>` | Nếu secret **đã push**, phải **xoay (rotate) khóa ngay** — xóa commit thôi chưa đủ |

## Đủ hiểu khi

- Biết một thay đổi metric/schema cần ai review và ảnh hưởng consumers nào.
- Gắn được logic version vào run/dataset metadata thay vì chỉ ghi “latest”.
- Phân biệt rollback code, rollback deployment và phục hồi dữ liệu/backfill.
- Biết dữ liệu nào thuộc storage/runtime, dữ liệu nào nên version cùng code.

Liên kết: [SQL modeling/state](../../02_SQL/manual/04_modeling_and_state.md) · [Python runtime](../../01_Python/manual/02_data_io_and_reliability.md) · [Lộ trình DE](../../../DE_Hub/README.md). Tham chiếu: [Git revert](https://git-scm.com/docs/git-revert).
