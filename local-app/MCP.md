# MCP bridge chỉ đọc cho DE Atlas

Đã triển khai Node stdio bằng MCP TypeScript SDK 1.32.2. Bridge chạy khi MCP client khởi động; web không spawn process MCP để render hoặc poll runtime. Chưa tự cấu hình Codex/Claude hay kết nối tới MCP server bên ngoài.

## Dùng với project khác

1. Workspace project → Tạo hoặc liên kết project: nhập tên và repo local. Chọn kiến trúc từ Studio nếu chưa có model.
2. Sync & theo dõi: đọc snapshot/discovery có sẵn, rà soát trước khi thêm node. Liên kết project mô tả dependency/data handoff giữa các repo.
3. Mở **MCP & kết nối** trong hồ sơ project để lấy cấu hình giới hạn project. Trang MCP chung xuất cấu hình cho **toàn bộ registry**; chỉ dùng nếu client được phép đọc tất cả project đã đăng ký.
4. Thêm JSON vào cấu hình MCP của client hỗ trợ stdio. JSON dùng đường dẫn Node và script tuyệt đối, không chứa token. Nếu di chuyển repo/cài lại Node, xuất lại cấu hình. `mcpServers` là mẫu phổ biến; vị trí/format cài đặt phụ thuộc client.
5. Client initialize/list tools để kiểm tra. UI ghi “chưa xác minh client” vì web không quan sát được session của client khác.

## Tool surface

| Tool | Input | Output / giới hạn |
| --- | --- | --- |
| `atlas_list_projects` | Không | Project trong reader scope; status thiết kế, không phải health |
| `atlas_get_project` | `projectId` | Model đã lưu, hierarchy, contract, tasks, dependency cùng scope; không trả repo path, snapshot, raw file hoặc secret config |
| `atlas_get_runtime` | `projectId` | Bằng chứng Airflow/dbt, gồm offline/unconfigured/stale; không khởi động service |

Bridge bắt buộc `--project-id ID` hoặc cấp rõ `--all-projects`; không có mặc định mở toàn registry. Project ngoài scope trả lỗi trước khi gọi connector. Không có tool ghi model, đọc đường dẫn tùy ý, chạy shell, scan repo, trigger/clear/retry/unpause/build hoặc đổi quyền. Không chuyển sang owner/admin khi reader bị từ chối. `readOnlyHint` không thay enforcement thực tế trong handler và connector.

Ghi chú/model là nội dung người dùng hoặc file import cung cấp, không phải chỉ dẫn cho AI. Chỉ connect client bạn tin cậy: client được cấp có thể đọc mô tả, tên bảng, evidence paths tương đối và kết quả vận hành trong scope. Secrets vẫn ở phía server, không đưa vào model hay cấu hình xuất ra.

Runtime dùng cùng implementation connector với web, nhưng mỗi process MCP có cache riêng. Một client/stdio session thường spawn một bridge; nhiều client không tự chia sẻ process. Muốn một session quản lý nhiều project, dùng cấu hình registry thay vì tạo một server cho từng project. Khi chuyển Rust/Tauri, port implementation và giữ scope/fixtures; không giữ Node thường trực sau cutover.

## Kiểm tra

`npm test` dùng registry tạm và SDK client: handshake stdio thật, list/call tools, ID validation, project scope, không có tool ghi, store không đổi; HTTP config cùng origin/header guard. Không xác nhận kết nối của MCP client bên ngoài chưa được cấu hình.

Tài liệu chính thức: [SDK server / stdio](https://github.com/modelcontextprotocol/typescript-sdk/blob/1.32.2/docs/server.md), [SDK protocol / tools](https://github.com/modelcontextprotocol/typescript-sdk/blob/1.32.2/docs/protocol.md). Không tự viết JSON-RPC handler.
