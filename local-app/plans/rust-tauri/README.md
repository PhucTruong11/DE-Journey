# DE Atlas Desktop · kế hoạch triển khai Rust + Tauri

**Ngày cập nhật:** 09/12/2026. **Trạng thái:** tài liệu để triển khai trong đợt tiếp theo; chưa cài Rust/Tauri, chưa chuyển backend hoặc dữ liệu thật.

Mục tiêu là app cá nhân quản lý flow Data Engineering, thiết kế kiến trúc và quan sát nhiều project. Giữ giao diện web hiện tại, một cửa sổ/WebView chính, Rust core và MCP chỉ khởi động khi client cần. Bản desktop hoàn chỉnh không cần Node server thường trực.

## Đọc theo thứ tự

| File | Quyết định / đầu ra |
| --- | --- |
| [01_core_and_ipc.md](01_core_and_ipc.md) | Ranh giới module, transport, command contract, xử lý lỗi và concurrency |
| [02_storage_and_migration.md](02_storage_and_migration.md) | Schema, revision, ghi nguyên tử trên Windows, browser state, import/export và rollback |
| [03_connectors_and_evidence.md](03_connectors_and_evidence.md) | Repo discovery, Airflow/dbt chỉ đọc, giới hạn, cache và provenance |
| [04_frontend_and_diagrams.md](04_frontend_and_diagrams.md) | Điều hướng, inline hierarchy, custom map, hồ sơ node và khả năng đọc flow |
| [05_mcp_and_security.md](05_mcp_and_security.md) | MCP stdio, reader scope, secret boundary, Tauri permissions và lifecycle |
| [06_performance_and_release.md](06_performance_and_release.md) | RAM/CPU/disk, benchmark, installer, release gates và vận hành app |
| [07_delivery_backlog.md](07_delivery_backlog.md) | Các lát triển khai tuần tự, file cần sửa, bằng chứng hoàn tất và rollback |

Kế hoạch tổng: [TAURI_MIGRATION_PLAN.md](../../TAURI_MIGRATION_PLAN.md). Baseline hành vi: [README app](../../README.md), [runtime](../../RUNTIME.md), [MCP hiện có](../../MCP.md), code và tests tương ứng. Khi mâu thuẫn, yêu cầu mới của người dùng và bằng chứng từ code hiện tại được ưu tiên; cập nhật tài liệu trước khi port.

## Phạm vi sản phẩm đã chốt

- Workspace project, Architecture Studio, Flow DE, Vận hành, MCP & kết nối, thư viện/nguồn/tiến độ đọc.
- Không có tab Công việc xuyên project. Giữ checklist có sẵn trong hồ sơ project và schema để không làm mất dữ liệu.
- Mẫu kiến trúc là thiết kế `planned`; file repo, trạng thái run và health là các nguồn bằng chứng riêng.
- Click bung/thu node con ngay trên canvas chung; double click/Enter mở nội dung trong tab nội bộ. Không mở cửa sổ/process cho từng project hay node.
- Biên tập model trong Atlas được phép ghi vào store Atlas. Repo pipeline, dữ liệu warehouse, scheduler, Docker và API vận hành vẫn chỉ đọc.
- Không trigger/clear/retry/unpause, build dbt, backfill, tự cài MCP client hoặc đổi quyền dịch vụ.

## Các quyết định kỹ thuật

| Quyết định | Lý do | Đánh đổi / khi xem lại |
| --- | --- | --- |
| Tauri 2 + frontend vanilla JS/SVG hiện có | Giữ reader/canvas và giảm phần phải viết lại | WebView2 có tài nguyên riêng; phải đo toàn process tree |
| Một thư viện Rust core, shell và CLI adapter mỏng | Dùng chung validator/policy; không nhân đôi connector | MCP stdio có thể có process riêng khi client gọi |
| JSON model trước, chưa thêm SQLite | Quy mô model hiện nhỏ, đã có import/export/revision | Chỉ đổi khi history/query hoặc concurrency có nhu cầu đo được |
| Asset nội bộ, không CDN/telemetry/watcher runtime | Offline, giảm phụ thuộc và tài nguyên nền | Nội dung thay đổi cần build lại bundle |
| Không có Node sidecar ở release hoàn chỉnh | Tránh duy trì hai backend/process nền | Phải port đủ từng boundary trước cutover |

## Cách dùng bộ tài liệu trong lần triển khai sau

1. Đọc AGENTS.md, package locks, runbook và mã hiện tại; kiểm phiên bản Tauri/Rust SDK định dùng với tài liệu chính thức.
2. Ghi baseline mới bằng fixtures và workload trong file 06; không lấy số test hoặc graph count cũ làm kết quả của release mới.
3. Làm lần lượt backlog file 07. Mỗi lát có code, tests và cách quay lại bản trước; chưa đạt gate thì chưa chuyển dữ liệu thật.
4. Chạy trên bản sao model và secret giả trước. Kiểm live chỉ đọc khi dịch vụ đã sẵn; không bật Airflow/Docker để đạt test.
5. Ghi lại phiên bản, số đo và giới hạn còn lại; không đánh dấu desktop hoàn tất nếu vẫn cần Node để dùng các chức năng cốt lõi.

Các budget là đề xuất cần hiệu chỉnh theo máy thật. Chưa có cam kết RAM/CPU hay dung lượng installer trước khi build và đo.
