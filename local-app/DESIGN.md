# DE Atlas · design và scope local

Web học DE dùng Markdown trong repo làm nội dung gốc. References người dùng cung cấp: sidebar tối, canvas node/edge nhiều cột, details khi chọn node, light/dark variants. Chuyển thành learning map, không mô phỏng live traffic/metrics của một pipeline đang chạy.

- Vanilla HTML/CSS/JS; build bằng Node, server chỉ loopback. Không thêm framework, graph library, Docker, database hoặc Rust toolchain. Native SVG và buttons giữ footprint nhỏ, dùng cùng token trong phần học và workspace.
- Trang mặc định `#learn` là mô phỏng giáo dục từ dữ liệu mẫu. Three.js chiếu hình 3D lên SVG trong một module riêng, chỉ cập nhật khi đổi bước, đổi góc hoặc qua breakpoint. Không có WebGL context hay vòng render liên tục. Nút HTML cùng tên với từng bước dùng được khi module bị lỗi. Nút phát lần lượt điều khiển chuyển bước, dừng khi mất visibility hoặc rời route.
- `src/course.js` định thứ tự đọc và phép tính mẫu. `topics.mjs` giữ phân loại chủ đề, đường dẫn và prerequisites. `src/de-flow-model.js` mô tả thứ tự xử lý ETL/ELT. Bước Biến đổi ở mô phỏng ELT gộp clean và model, còn Flow DE tách chi tiết. Kiểm thử khóa tính đầy đủ của bộ tài liệu giữa các view.
- Main path: question → grain/contracts → collection → raw/state → clean → modeling → orchestration → compute → publish/serve. Branches: lake tables/catalog, stream/ML, quality/lineage và delivery/observability.
- Một node mở mô tả role, prerequisites và danh sách bài; reader hiển thị Markdown, Mermaid và nguồn gốc. Có tìm kiếm toàn văn và lưu giao diện sáng hoặc tối trên máy.
- Nền xám xanh nhạt hoặc than đậm, tím cho bước được chọn và hành động chính, xanh lục cho trạng thái hoàn thành. Kèm nhãn chữ hoặc biểu tượng để phân biệt trạng thái. Dùng phông hệ thống hỗ trợ tiếng Việt, nội dung bài 16px và code monospace.
- Điều hướng chia Tra cứu và Không gian làm việc. Trên máy tính có thể thu gọn thanh bên. Từ 900px trở xuống, mở bằng nút menu và đóng bằng nút X hoặc Esc. Mô phỏng xếp sáu, ba hoặc hai bước mỗi hàng tùy chiều rộng khả dụng.
- Thư viện tìm cả nội dung và lọc theo chủ đề. Atlas không ghi trạng thái đọc. Nguồn tham khảo gom theo website và dẫn về từng bài. Trang đọc có mục lục thu gọn trên màn hình nhỏ và hộp thoại phóng to sơ đồ Mermaid.
- Canvas có scroll/pan/zoom, controls bàn phím và list view tương đương. Responsive sidebar drawer, reader toàn chiều rộng ở màn nhỏ; focus rõ, labels cho controls và reduced motion.
- Có trạng thái đang tải, lỗi và danh sách trống. Không có tài khoản hoặc telemetry.
- Runtime phục vụ nội dung build đã allowlist và API model local. Project CRUD validate graph/revisions, ghi JSON nguyên tử trong `.data/`; không expose repo, secrets hay backup. Snapshot repo chỉ stat tên file trong phạm vi, không thực thi source hoặc quét dữ liệu. Offline sau khi build dependencies đã có; nguồn official chỉ cần mạng khi người học bấm mở.

Workspace gồm danh sách project, canvas kiến trúc/dataflow, inspector contract, tech stack liên kết bài học và checklist/repo snapshot. Node dùng status tự xác nhận; edges phân loại data/control/metadata, không animate traffic. Mọi thay đổi có trạng thái bản nháp, lưu tường minh và guard khi rời trang. Native dialog có labels, form validation/error, focus; canvas có danh sách và chỉnh tọa độ bằng input. Workspace dùng cùng bảng màu và phông chữ với trang học.

Chọn JSON local vì dữ liệu là mô hình nhỏ của cá nhân, tối đa 100 project / 200 node mỗi project. Một process server quản lý queue ghi; không thiết kế cho nhiều server cùng ghi `.data`. Model thiết kế và snapshot file là hai nguồn riêng; Atlas không làm monitor hay điều khiển pipeline.

Design search đã đối chiếu: flat layout và teal/amber phù hợp; bỏ kết quả hero/CTA và font trẻ em vì không phù hợp technical reader. Nội dung tham chiếu project khác được ghi rõ là giả định, không xác nhận test count, RAM hoặc service của người dùng.

Workspace UI mở rộng: tổng quan thẻ/bảng/workflow lấy số liệu model đã lưu; hierarchy dùng parentId và hai phép chiếu tech/cấu trúc, SVG gộp edge theo cấp. Tech explorer lấy mục lục từ nội dung học đã index. Discovery là GET chỉ đọc với nguồn/thời điểm, xem trước rồi thêm lựa chọn + nhóm cha vào bản nháp. Không ghi đè node cùng ID hoặc tự xóa node; save có revision. Liên kết project khai báo data/workflow/reference, cảnh báo đích thiếu/vòng lặp. Không lấy metadata kiến trúc làm bằng chứng runtime.

Canvas mở rộng tại chỗ: giữ roots/ancestors/siblings, nhấp để bung/thu children, Tổng quan và Chi tiết bung mọi cấp. Forest layout dùng khoảng trống theo subtree để tránh chồng node mặc định; tọa độ kéo là view override. Edge thực được gộp về ancestor đang thấy; hierarchy dùng đường riêng, không giả lập dependency giữa lựa chọn tech. Flow DE v2 lưu mode/expanded/layout trong browser, giữ process/level của v1 và đặt lại tọa độ cũ. Không ghi model project chỉ vì đổi mức chi tiết.

CRM views: project mở ở Tổng quan quản lý; kiến trúc có Canvas và nhiều hồ sơ node chỉ giữ trong phiên xem. Nhấp đúp/Enter mở hồ sơ, Nội dung dùng reader/sanitizer hiện có, Tổng quan/Kết nối/Bằng chứng tách nguồn model và tài liệu. Single click pointer chờ phân biệt double click; double click không thay trạng thái bung/thu ban đầu. Chỉ dựng một hồ sơ đang active, không tạo window/process riêng và không tự đọc source repo để mở nội dung.


Nhãn flow: mã ngắn theo projection thay cho text dài ở midpoint; placement tránh node box/badge khác, bỏ badge nếu không còn chỗ. Danh sách kết nối giữ full labels/count/kind và tương tác highlight bằng keyboard; hierarchy và model không bị đổi. Phạm vi tập trung vào **Workspace project**, **Flow DE**, **Thư viện kiến thức** và **Nguồn chính thức**.
