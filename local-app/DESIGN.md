# DE Atlas · design và scope local

Web học DE dùng Markdown trong repo làm nội dung gốc. References người dùng cung cấp: sidebar tối, canvas node/edge nhiều cột, details khi chọn node, light/dark variants. Chuyển thành learning map, không mô phỏng live traffic/metrics của một pipeline đang chạy.

- Vanilla HTML/CSS/JS; build bằng Node, server chỉ loopback. Không thêm framework, graph library, Docker, database hoặc Rust toolchain. Native SVG và buttons giữ footprint nhỏ, dùng cùng token trong phần học và workspace.
- Main path: question → grain/contracts → collection → raw/state → clean → modeling → orchestration → compute → publish/serve. Branches: lake tables/catalog, stream/ML, quality/lineage và delivery/observability.
- Một node mở mô tả role, prerequisites và danh sách bài; reader hiển thị Markdown, Mermaid và nguồn gốc. Search toàn nội dung, dấu đã đọc và light/dark dùng browser-local storage.
- Tokens: charcoal surfaces, text sáng, teal cho main path, amber cho branch, blue cho selection; system sans font có tiếng Việt, 16px reader, code monospace. Flat panels, viền mảnh, không webfont/CDN.
- Canvas có scroll/pan/zoom, controls bàn phím và list view tương đương. Responsive sidebar drawer, reader toàn chiều rộng ở màn nhỏ; focus rõ, labels cho controls và reduced motion.
- Loading/error/empty states thật; hoàn thành do người học đánh dấu, không gán tự động. Không có tài khoản hoặc telemetry.
- Runtime phục vụ nội dung build đã allowlist và API model local. Project CRUD validate graph/revisions, ghi JSON nguyên tử trong `.data/`; không expose repo, secrets hay backup. Snapshot repo chỉ stat tên file trong phạm vi, không thực thi source hoặc quét dữ liệu. Offline sau khi build dependencies đã có; nguồn official chỉ cần mạng khi người học bấm mở.

Workspace gồm danh sách project, canvas kiến trúc/dataflow, inspector contract, tech stack liên kết bài học và checklist/repo snapshot. Node dùng status tự xác nhận; edges phân loại data/control/metadata, không animate traffic. Mọi thay đổi có trạng thái bản nháp, lưu tường minh và guard khi rời trang. Native dialog có labels, form validation/error, focus; canvas có danh sách và chỉnh tọa độ bằng input. Reuse charcoal/teal tokens; UI/UX search cho graph editor đối chiếu flat panels và hierarchy, giữ system fonts để chạy offline.

Chọn JSON local vì dữ liệu là mô hình nhỏ của cá nhân, tối đa 100 project / 200 node mỗi project. Một process server quản lý queue ghi; không thiết kế cho nhiều server cùng ghi `.data`. Model, snapshot file và runtime evidence là ba nguồn riêng. Connector Airflow/dbt được thêm ở [Runtime](RUNTIME.md): GET-only, token server-side, exact run/attempt, stale/unknown/auth labels. Endpoint và principal phải sẵn sàng; fixture pass không xác nhận platform đã chạy. [Hướng Rust](RUST_AND_MCP.md) còn là đề xuất; [MCP stdio Node](MCP.md) đã cung cấp tools chỉ đọc, không có mutator hoặc scan tùy ý.

Design search đã đối chiếu: flat layout và teal/amber phù hợp; bỏ kết quả hero/CTA và font trẻ em vì không phù hợp technical reader. Nội dung tham chiếu project khác được ghi rõ là giả định, không xác nhận test count, RAM hoặc service của người dùng.

Workspace UI mở rộng: tổng quan thẻ/bảng/workflow lấy số liệu model đã lưu; hierarchy dùng parentId và hai phép chiếu tech/cấu trúc, SVG gộp edge theo cấp. Tech explorer lấy mục lục từ nội dung học đã index. Discovery là GET chỉ đọc với nguồn/thời điểm, xem trước rồi thêm lựa chọn + nhóm cha vào bản nháp. Không ghi đè node cùng ID hoặc tự xóa node; save có revision. Liên kết project khai báo data/workflow/reference, cảnh báo đích thiếu/vòng lặp. Không lấy metadata kiến trúc làm bằng chứng runtime.

Canvas mở rộng tại chỗ: giữ roots/ancestors/siblings, nhấp để bung/thu children, Tổng quan và Chi tiết bung mọi cấp. Forest layout dùng khoảng trống theo subtree để tránh chồng node mặc định; tọa độ kéo là view override. Edge thực được gộp về ancestor đang thấy; hierarchy dùng đường riêng, không giả lập dependency giữa lựa chọn tech. Flow DE v2 lưu mode/expanded/layout trong browser, giữ process/level của v1 và đặt lại tọa độ cũ. Không ghi model project chỉ vì đổi mức chi tiết.

CRM views: project mở ở Tổng quan quản lý; kiến trúc có Canvas và nhiều hồ sơ node chỉ giữ trong phiên xem. Nhấp đúp/Enter mở hồ sơ, Nội dung dùng reader/sanitizer hiện có, Tổng quan/Kết nối/Bằng chứng tách nguồn model và tài liệu. Single click pointer chờ phân biệt double click; double click không thay trạng thái bung/thu ban đầu. Chỉ dựng một hồ sơ đang active, không tạo window/process riêng và không tự đọc source repo để mở nội dung.


## Architecture Studio và workspace tools

Studio dùng `architecture-templates.js` sinh model đã qua cùng validator với project nhập tay. Preview không ghi store; thao tác Tạo dùng POST project hiện có, luôn tạo ID riêng. Các thành phần là planned, không có evidence dựng sẵn. Custom map dùng editor và revision guard hiện có, không tạo kiểu model thứ hai. Checklist chỉ còn trong hồ sơ project; Vận hành chỉ mount runtime cho project được chọn và dispose khi đổi/rời view.

```mermaid
---
config:
  look: classic
---
flowchart LR
  Flow[Flow DE / kiến thức] --> Studio[Studio / chọn recipe]
  Studio --> Preview[Preview / không ghi]
  Preview --> Create[Tạo project riêng]
  Create --> Registry[Registry / model / revision]
  Registry --> Editor[Custom map / contract / hierarchy]
  Registry --> Ops[Runtime project được chọn]
  Client[MCP client] --> Bridge[SDK stdio / reader scope]
  Bridge --> Registry
  Bridge --> Reader[Airflow / dbt reader]
  Ops --> Reader
```

HTTP config không import MCP SDK vào web process; frontend không bundle SDK. Bridge dùng cùng implementation store/connector, không chia sẻ cache giữa các process. Không có kết nối inbound tới MCP server ngoài, tự cài đặt client hay trigger pipeline.

Nhãn flow: mã ngắn theo projection thay cho text dài ở midpoint; placement tránh node box/badge khác, bỏ badge nếu không còn chỗ. Danh sách kết nối giữ full labels/count/kind và tương tác highlight bằng keyboard; hierarchy và model không bị đổi. Không còn tab Công việc toàn workspace. Kế hoạch port: [Rust/Tauri chi tiết](plans/rust-tauri/README.md).
