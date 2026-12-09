# 06 · Resource budget, benchmark và phát hành Windows

**Chưa có benchmark Rust/Tauri.** Những mức dưới đây là cấu hình đề xuất, không phải số đo hay cam kết tiết kiệm RAM. Tối ưu toàn app gồm WebView2, Rust, assets và MCP khi dùng; Airflow/Spark/Docker có tài nguyên riêng.

## Budget ban đầu

| Thành phần | Mặc định đề xuất | Cách kiểm |
| --- | --- | --- |
| Window / WebView | 1 cửa sổ chính, project là view nội bộ | Đếm process/window sau đổi nhiều project |
| Remote reads | Tối đa 2 đang chạy, có queue/coalescing | Fixture concurrent/offline + trace |
| Repo scan | 1 scan đang chạy, thao tác thủ công | Scan hai project đồng thời và cancel |
| Poll runtime | 30 giây cho project đang xem, cache 10 giây | Request count, hidden/minimize/resume |
| Backoff | Offline tăng dần, trần 5 phút; auth cooldown | Clock fixture và manual refresh |
| RAM cache | 32 MiB, tính theo bytes + entry count | Dữ liệu gần ngưỡng, eviction đúng project |
| Disk cache | 100 MiB, TTL 7 ngày, evict oldest | Không xóa model/private config khi cleanup |
| App logs | Tổng 10 MiB có rotation | Lỗi lặp lại không làm disk tăng vô hạn |
| Run summaries | Nếu có history: 100 run/project, tối đa 30 ngày | Prune summary; không giữ nguyên logs/artifacts |
| Watcher / animation | Không watcher mặc định, không hiệu ứng traffic chạy nền | Idle CPU và file access trace |

Đổi budget chỉ sau số đo và lý do ghi trong release notes. Cache có thể bỏ hoàn toàn ở đợt đầu nếu chưa có nhu cầu; không xây history UI/database chỉ để dùng hết budget. Model/backup không bị coi là cache; backup migration có chính sách riêng và user có đường khôi phục.

## Baseline trước khi cài Rust

Ghi commit/workspace snapshot, versions Node/dependencies, Windows build, CPU, RAM, display scaling, WebView2 runtime và tình trạng external services. Dùng cùng content/model/projection, cùng polling và cùng cửa sổ thời gian cho Node và Tauri. Ghi server Node + browser/WebView liên quan; không so một Node PID với toàn desktop process tree.

Mỗi workload ngắn chạy ít nhất 3 lần, tách cold/warm và ghi median/range. Idle/hidden chạy đủ 5 phút. Đo release build, không lấy debug/dev watcher làm đại diện. Nếu phần mềm nền làm nhiễu phải ghi lại, không cherry-pick lần nhanh nhất.

| Workload | Thao tác | Số đo |
| --- | --- | --- |
| Startup | Khởi động vào workspace, chưa mở reader | Time-to-usable, private working set, peak |
| Diagram nhỏ | Project thực tế clone; tech/system, bung/thu/drag | Input→paint p50/p95, layout/geometry time, memory |
| Diagram lớn | Flow DE local và scale, detail bung hết | Node/edge logical vs rendered, frame/long-task, peak |
| Reader | Bài thường, Mermaid đầu tiên, chuyển tab nội bộ | Latency, JS heap, asset loading |
| Registry | 1/20/100 project fixtures cùng giới hạn hợp lệ | Startup/list/save latency, retained memory |
| Runtime | Success, offline, 403, timeout, partial | Requests/phút, bytes, active jobs, error rate |
| Discovery | Manifest gần byte/resource limits | CPU, I/O bytes, peak memory, cancellation |
| Hidden/resume | Ẩn/minimize 5 phút, mở lại | Không poll mới khi ẩn, không burst khi resume |
| Long session | Đổi project/view, mở/đóng hồ sơ nhiều vòng | Memory plateau sau ổn định, listeners/jobs còn sống |

## Report cần tạo khi thực hiện

```text
release / commit / build mode:
machine / Windows / WebView2 / display scaling:
dataset + model fixture hash / graph projection:
external services trạng thái:
workload / số lần / cold-warm:
Node baseline: latency / CPU / process-tree RAM / disk:
Tauri result: latency / CPU / process-tree RAM / disk:
range / nhiễu / giới hạn đo:
quyết định: pass | cần tối ưu | chưa đủ bằng chứng
```

CPU đo trong cùng cửa sổ thời gian, nêu tổng process hay một core. Dung lượng tách executable/installer/assets, shared WebView2 prerequisite, app data/cache và toolchain build. Không gọi toolchain Cargo hoặc node_modules là dung lượng runtime app.

## Release gates

- **Đúng dữ liệu:** model round-trip/revision/migration fixtures pass; không tự reset store corrupt.
- **Đúng quyền:** không pipeline mutation, không admin fallback, path/host scope và secret redaction đạt.
- **Đúng UI:** không khôi phục tab Công việc; inline nodes, double click, drag, mã kết nối và list hoạt động trong WebView2.
- **Đúng lifecycle:** chỉ view đang xem poll, hidden/minimized dừng tạo poll, không worker thừa sau đổi view; MCP chỉ khi client dùng.
- **Đúng runtime:** release hoạt động khi Node/npm không có trên PATH; không có listener localhost/watcher/Node sidecar cần thiết để dùng tính năng cốt lõi.
- **Đúng performance:** không vượt cache/log/concurrency budgets, không tăng bộ nhớ vô hạn; chênh lệch tài nguyên so baseline được báo cáo. Chốt ngưỡng RAM/latency sau baseline, không tự hạ tiêu chí để phát hành.

## Packaging Windows

Kiểm prerequisite Windows/Rust build tools chỉ ở máy phát triển. Với máy người dùng, đánh giá WebView2 đã có trước khi chọn installer. [Tauri Windows installer](https://v2.tauri.app/distribute/windows-installer/) có lựa chọn bootstrapper cần mạng và offline installer lớn hơn; chọn theo máy đích, không hứa một file rất nhỏ nhưng bỏ qua WebView prerequisite.

Release lần đầu ưu tiên một installer đã kiểm (chọn NSIS hoặc MSI sau khảo sát), local update thủ công có backup. Không thêm auto-updater, background service, startup task hoặc telemetry nếu chưa yêu cầu. Nếu dùng signing/updater sau này, chốt key storage và trust/update policy riêng.

Smoke test: cài mới, mở offline, reader/diagram/import/export, quyền app data, dịch vụ ngoài tắt, restart, nâng cấp giữ model và uninstall không xóa data âm thầm. Dùng môi trường đại diện hoặc profile test; chưa kiểm máy sạch phải ghi rõ, không suy ra từ `cargo build` xanh.

## Rollback phát hành

Giữ installer/bundle cũ + backup schema tương thích. Dừng writer mới trước restore; lưu những chỉnh sửa sau migration trước khi quay lại. Không gỡ/cập nhật external platform như một phần rollback Atlas. Ghi release limitation nếu MCP client còn cần đổi đường binary/config sau cutover.
