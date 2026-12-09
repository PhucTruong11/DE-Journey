# Hướng phát triển · Tauri/Rust và MCP

**Rust/Tauri: đề xuất**, chưa cài toolchain hay chuyển backend. **MCP Node stdio: đã triển khai** với reader scope project hoặc registry; xem [MCP.md](MCP.md). Mục tiêu là một app cá nhân quản lý kiến thức, mô hình và bằng chứng vận hành của nhiều project.

Kế hoạch thực hiện sau khi hoàn thiện UI: [TAURI_MIGRATION_PLAN.md](TAURI_MIGRATION_PLAN.md), gồm các pha, bảo toàn dữ liệu, resource budgets, benchmark, cutover và rollback.

Bộ kế hoạch thực thi chi tiết: [Rust/Tauri plan pack](plans/rust-tauri/README.md), có command contracts, migration, connector policy, UI parity, MCP scope, benchmark và từng lát triển khai.

## Phương án phù hợp

Dùng **Tauri 2** để giữ HTML/CSS/JavaScript hiện tại, chuyển dần phần lưu project và connectors sang Rust. Tauri tách Rust core với WebView của hệ điều hành; Windows dùng WebView2. Giữ frontend giúp tiếp tục dùng canvas, Markdown/Mermaid và UX đã có. [Tauri process model](https://v2.tauri.app/concept/process-model/).

Đây là lựa chọn kiến trúc, chưa phải bằng chứng app sẽ dùng ít RAM hơn bản web hiện tại. Đo tổng Rust core + các WebView processes, startup, idle, reader Mermaid và polling trên máy này. Không so RAM Node process đơn lẻ với tổng desktop app.

**Rust/Tauri hay Go/Wails?** Đối chiếu ngày **09/12/2026**: cả hai có thể giữ frontend HTML/CSS/JS và dùng WebView hệ điều hành. Rust/Tauri là hướng đề xuất cho core quản lý project/connector có phạm vi; Go/Wails là lựa chọn hợp lý nếu ưu tiên phát triển và bảo trì backend Go. Chưa có benchmark cùng workload để kết luận lựa chọn nào nhẹ hơn cho app này. [Tauri architecture](https://v2.tauri.app/concept/architecture/), [Wails architecture](https://wails.io/concepts/architecture/).

Tối ưu theo kiến trúc: một cửa sổ/WebView, lazy-render scope đang xem, không quét toàn repo liên tục, polling có cache/backoff và dừng khi ẩn, logs/history có giới hạn lưu. Đo CPU idle/kéo graph/refresh, RAM toàn process tree, dung lượng cài đặt + WebView dependency + cache/data; tách dung lượng Rust/Go toolchain lúc phát triển khỏi dung lượng app phát hành. WebView2 có các process browser/renderer/GPU và chi phí riêng. [Microsoft WebView2 performance](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/performance).

```mermaid
---
config:
  look: classic
---
flowchart LR
  UI["UI hiện tại: học / project / runtime"] --> IPC["Tauri commands có phạm vi"]
  IPC --> C["Core: registry / models / connector policy"]
  C --> FS["Project files / artifacts read-only"]
  C --> AF["Airflow GET API / DAG scope"]
  AI["AI client"] --> MCP["MCP adapter chỉ đọc"]
  MCP --> C
  C --> STORE["Model store + provenance"]
```

Sơ đồ Rust ở trên là thiết kế tương lai. Hiện UI gọi Node server; MCP bridge tái sử dụng model store và runtime connector Node.

## MCP để làm gì?

MCP chuẩn hóa cách AI client khám phá/call tools, đọc resources và nhận context. MCP server không tự hiểu kiến trúc mọi repo hoặc thay API của Airflow/dbt. Project registry vẫn cần repo path, DAG ID, sources/artifact roots, identity và quyền truy cập. [MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture).

Bridge hiện cung cấp `atlas_list_projects`, `atlas_get_project`, `atlas_get_runtime`; runtime trả run/task/freshness/quality theo bằng chứng connector, giữ nhãn thời gian và stale. Tools nhỏ hơn hoặc resources riêng là khả năng tương lai.

UI đọc trực tiếp core/connector, không phải đi vòng qua LLM hoặc MCP cho mọi lần poll. Một adapter chung chỉ khởi động khi cần phù hợp hơn việc tạo một process MCP riêng cho mỗi folder trong app cá nhân này. Khi có nguồn cần server chuyên biệt, đánh giá integration theo quyền và chi phí thật.

## Thứ tự triển khai

1. Ổn định schema project và connector contract: cấu hình riêng, secrets riêng, provenance, run/attempt, bounded reads, offline/auth/stale states. Phần Node hiện tại làm baseline.
2. Đóng gói Tauri, giữ frontend; chuyển từng boundary sang Rust và kiểm fixture tương đương. Không giữ sidecar Node thường trực nếu mục tiêu sau migration là giảm số process; chỉ dùng tạm nếu cần để chuyển từng bước.
3. Bổ sung project registry/import source có người kiểm chứng; model thiết kế và graph runtime cần loại edge riêng.
4. Port MCP read-only đã có sang Rust core, server-side path/DAG scope, secret redaction và audit metadata. Tool annotations là mô tả, không thay enforcement quyền. [MCP security practices](https://modelcontextprotocol.io/specification/latest/basic/security_best_practices).
5. Chỉ chuyển JSON sang SQLite khi cần history nhiều run/query/concurrency; chưa cần cho model nhỏ hiện tại. Giữ import/export để không khóa dữ liệu vào app.

Các thao tác trigger, clear, deploy, sửa warehouse hoặc quản lý Docker nếu sau này có nhu cầu phải là capability khác, có phạm vi/approval riêng. Không thêm chúng vào connector chỉ đọc này. [Tauri capabilities](https://v2.tauri.app/security/capabilities/).

Nguồn chính thức đối chiếu **08/12/2026**. Chưa benchmark tài nguyên Tauri/Rust hoặc MCP; không có cam kết RAM/latency trước khi đo.
