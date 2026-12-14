# Danh sách triển khai project architecture

Dự kiến bắt đầu 15/12/2026. Tất cả mục đang chờ triển khai. Quyết định và hợp đồng nằm ở [plan.md](plan.md).

## P1 — Xem một nhánh thật ở dạng isometric

Phụ thuộc không có. Phạm vi vừa.

File dự kiến gồm `src/project-scene-model.js`, `src/project-scene.js`, `src/project-architecture.js`, `src/projects.js` và test fixture tương ứng trong `local-app`.

- [ ] Dùng ID và data edge từ fixture LapLapTech để tạo layout, không hard-code sáu bước.
- [ ] Chuyển được giữa Mô hình trực quan và Canvas trong tab Kiến trúc.
- [ ] Dùng hình Three.js chiếu SVG, nút HTML và mũi tên có hướng.
- [ ] Chọn node mở inspector có input/output và contract đúng.
- [ ] Test adapter với nhánh tuyến tính, cạnh ngược, ID thiếu và graph rỗng.

Xác minh bằng `npm --prefix local-app run build`, `npm --prefix local-app test` và đối chiếu từng đầu mút với JSON fixture. Đo lần dựng với 30 node để quyết định có tiếp tục renderer này.

## P2 — Bung công nghệ và mở hồ sơ thành phần

Phụ thuộc P1. Phạm vi vừa.

File dự kiến gồm controller, adapter, `workspace-model.js`, `expanded-diagram.js` và `node-record.js` nếu cần adapter tích hợp.

- [ ] Click dbt bung Bronze, Silver, Gold và các thành phần khác theo model, giữ các công nghệ xung quanh.
- [ ] Nhấp đúp hoặc nút Xem chi tiết mở đúng node record, không sửa selection do click đơn xen vào.
- [ ] Tìm node, breadcrumb, thu nhánh và Escape giữ được focus hợp lý.
- [ ] Virtual group không lọt vào API save hoặc export của model.
- [ ] Test cạnh gộp giữ ID gốc, ID được chọn khi thu cha và trường hợp nhiều công nghệ cùng một node.

Xác minh bằng keyboard, touch và chuỗi dbt → Silver → Nội dung → Canvas. Chụp responsive 375, 768 và 1440 px. Kiểm tra project không bị dirty sau thao tác xem.

## P3 — Nhiều nhánh và loại kết nối

Phụ thuộc P2. Phạm vi vừa.

File dự kiến gồm adapter/layout, renderer, controller và CSS dùng chung.

- [ ] Lọc độc lập data/control/metadata, chú giải có chữ và kiểu đường rõ.
- [ ] Hai nguồn, fan-out, hai sink, node rời và chu kỳ đều có bố cục ổn định.
- [ ] Nhãn kết nối không đè lên node hoặc nhau. Nhãn dài đi vào inspector/danh sách kết nối.
- [ ] Thu nhóm vẫn cho xem các cạnh gộp và cạnh gốc trong inspector.
- [ ] Fixture nhiều nhánh được test về tính đầy đủ của ID và loại cạnh.

Xác minh bằng fixture 150/500 node, đo thời gian và DOM. Áp dụng ngưỡng thu gọn trước khi cho bung toàn bộ graph lớn.

## P4 — Hoàn thiện bên trong project

Phụ thuộc P3. Phạm vi vừa.

File dự kiến gồm `projects.js`, `project-architecture.js`, `workspace.css` và các component dùng chung.

- [ ] Header, tab, toolbar và inspector có thứ tự thị giác thống nhất.
- [ ] Inspector xuống dưới ở màn hẹp, có đóng và quay focus về node.
- [ ] Chọn view chỉ đổi preference, sửa graph vẫn qua bản nháp và nút Lưu.
- [ ] Trở lại tab Kiến trúc giữ nhánh/selection hợp lệ theo project ID. Xóa ID cũ khi graph đổi.
- [ ] Rà empty/error/loading, theme, reduced motion và truy cập bàn phím.

Xác minh luồng rời trang với bản nháp trên fixture cô lập, export JSON/Mermaid và các tab Tổng quan/Công nghệ/Liên kết/Theo dõi. Không thực hiện mutation thử nghiệm trên project thật.

## P5 — Tài nguyên, kiểm thử và giao bản

Phụ thuộc P4. Phạm vi nhỏ đến vừa.

- [ ] Import theo yêu cầu, chỉ render nhánh đang mở và cache nhỏ theo revision.
- [ ] Chuyển tab/project 20 lần không làm tăng số listener/timer.
- [ ] Ghi đo 30/150/500 node, thời gian dựng/cập nhật, DOM, heap và môi trường máy đo.
- [ ] Kiểm tra bundle không nạp renderer khi chỉ mở Thư viện.
- [ ] Chạy build, test và `git diff --check` trên kết quả cuối.
- [ ] Cập nhật README/DESIGN bằng hành vi đã triển khai và giới hạn đo được.
- [ ] Kiểm tra diff, commit theo tính năng và tạo PR để merge theo yêu cầu phiên triển khai.

Sau P5 mới đánh dấu kế hoạch hoàn tất. Ngày dự kiến không tự khởi chạy công việc hoặc pipeline.
