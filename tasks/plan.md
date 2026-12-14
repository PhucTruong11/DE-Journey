# Kế hoạch giao diện kiến trúc bên trong project

Ngày lập 14/12/2026. Dự kiến bắt đầu 15/12/2026, giờ Việt Nam.

Trạng thái là kế hoạch cho phiên triển khai tiếp theo. Các tính năng mô tả bên dưới chưa được triển khai trong đợt commit này. Danh sách thực hiện nằm ở [todo.md](todo.md).

## Kết quả mong muốn

Mở một project, chọn tab Kiến trúc và thấy được dữ liệu đi qua nguồn, ingestion, raw, clean, model rồi serving. Người dùng chọn công nghệ để bung thành phần con ngay trong sơ đồ, chọn thành phần để xem contract và tài liệu. Thiết kế lấy phong cách isometric của Lộ trình DE, dùng dữ liệu từ chính mô hình project.

Giữ định hướng thư viện tra cứu. Không đưa lại tiến độ học, phần trăm hoàn thành bài hoặc nút đánh dấu đã đọc. Checklist công việc hiện có của project vẫn là dữ liệu người dùng quản lý.

## Những thành phần có thể tái sử dụng

| File hiện tại | Vai trò trong đợt tiếp theo |
| --- | --- |
| `local-app/src/projects.js` | Route project, các tab, bản nháp, lưu mô hình và guard khi rời trang |
| `local-app/src/pipeline-scene.js` | Tham khảo phép chiếu Three.js, hình khối và ánh sáng. Hiện chỉ vẽ sáu bước mô phỏng |
| `local-app/src/project-diagram.js` | Canvas kéo thả, lựa chọn hệ thống/công nghệ, node record, danh sách và export |
| `local-app/src/workspace-model.js` | Nhóm công nghệ, virtual node và thống kê project |
| `local-app/src/expanded-diagram.js` | Tổ tiên, hậu duệ, bung và thu nhánh |
| `local-app/src/diagram-model.js` | Layout, loại cạnh, cổng nối và tránh chồng nhãn |
| `local-app/src/node-record.js` | Nội dung, contract, kết nối, bằng chứng và tài liệu của node |
| `local-app/src/project-preview.js` | Trích một đường data đã khai báo cho thẻ dự án, không thay thế toàn bộ graph |
| `local-app/projects.mjs` | Lưu graph và kiểm soát revision |

Không gọi trực tiếp renderer sáu bước với một project bất kỳ. Project có nhiều nguồn, nhánh, cạnh điều phối, chu kỳ và node chưa nối nên cần bộ chuyển đổi riêng.

## Thiết kế màn hình

1. Header gọn gồm tên project, trạng thái mô hình, phiên bản, Thông tin và Lưu.
2. Thanh tab hiện có gồm Tổng quan, Kiến trúc, Công nghệ, Liên kết và Theo dõi.
3. Trong Kiến trúc, có hai chế độ Mô hình trực quan và Canvas chỉnh sửa. Chế độ trực quan mở mặc định nếu graph hợp lệ.
4. Thanh công cụ có góc nhìn, mức chi tiết, lọc data/control/metadata, thu nhánh, vừa khung và tìm thành phần.
5. Vùng sơ đồ dùng hình khối isometric, mũi tên rõ, nhãn ngắn và số kết nối khi gộp cạnh.
6. Inspector bên phải hiển thị tên node, vai trò, input/output, grain, key, time, loading, quality và các liên kết tài liệu. Màn hình hẹp chuyển inspector xuống dưới với nút đóng rõ.
7. Bằng chứng, revision và thời điểm snapshot nằm trong thông tin project. Chỉ hiển thị trạng thái chạy khi có nguồn dữ liệu xác thực trong một phạm vi triển khai sau.

```mermaid
flowchart LR
  P[Project đã lưu hoặc bản nháp] --> A[Adapter giữ ID và hợp đồng]
  A --> H[Chiếu theo hệ thống hoặc công nghệ]
  H --> V[Chỉ lấy nhánh đang mở]
  V --> L[Layout có hướng và cổng nối]
  L --> R[Three.js chiếu hình lên SVG]
  R --> U[Nút HTML và Inspector]
  U -->|Chọn thành phần| N[Node record hiện có]
  U -->|Sửa kiến trúc| C[Canvas hiện có]
  C -->|Lưu tường minh| P
```

## Tương tác phân cấp

| Thao tác | Kết quả |
| --- | --- |
| Click hoặc Enter trên nhóm công nghệ | Bung hoặc thu các node con trong cùng sơ đồ |
| Click node lá | Chọn node và mở inspector |
| Nhấp đúp node hoặc nút Xem chi tiết | Mở node record hiện có với đúng ID |
| Click breadcrumb | Quay về tổ tiên và giữ các nhánh khác theo trạng thái đã chọn |
| Escape | Đóng inspector, quay focus về node đang chọn |
| Tìm tên công nghệ/thành phần | Bung các tổ tiên cần thiết rồi đưa node vào khung nhìn |
| Sửa node hoặc di chuyển vị trí mô hình | Thực hiện qua Canvas và cơ chế bản nháp hiện có |

Nếu bung nhóm làm node khác dịch chuyển, cập nhật đồng thời hình, nút HTML và các cổng nối. Thu nhóm chứa node đang chọn sẽ chuyển lựa chọn về nhóm cha. Click và nhấp đúp cần dùng cơ chế chống xung đột tương tự Canvas hiện tại.

## Hợp đồng của graph trực quan

Adapter mới dự kiến ở `local-app/src/project-scene-model.js`. Hàm thuần nhận project, projection, expanded IDs, selected ID và loại cạnh đang lọc. Trả về visible nodes, visible edges, hierarchy links, breadcrumbs, bounds và cảnh báo cấu trúc.

- Giữ ID thật xuyên suốt các view. Virtual group có namespace riêng và không được ghi ngược vào project.
- Cạnh `data` thể hiện luồng dữ liệu, `control` thể hiện điều phối, `metadata` thể hiện metadata. Quan hệ cha–con có nét và chú giải riêng.
- Gộp cạnh theo đầu mút đại diện và loại cạnh. Giữ danh sách ID gốc để inspector có thể giải thích cạnh gộp.
- Thứ tự lấy từ cạnh đã khai báo. Stage chỉ là gợi ý xếp cột khi không đủ kết nối.
- Nhiều nguồn, nhiều sink và thành phần rời vẫn được hiển thị. Chu kỳ được nhận diện, đánh dấu và xếp riêng, không làm layout lặp vô hạn.
- Phân biệt PostgreSQL raw, Bronze view, Silver incremental và Gold mart dù dùng cùng PostgreSQL/dbt. Khi nhóm theo công nghệ, vẫn giữ tên và stage của từng thành phần con.
- ETL/ELT là mô tả kiến trúc của project. Không đổi thứ tự graph dự án chỉ vì chuyển chế độ của Lộ trình DE. Thiếu bằng chứng thì không tự gán nhãn ETL/ELT.
- Model đã lưu, snapshot repo và runtime là các nguồn có thời điểm riêng. Renderer chỉ sử dụng dữ liệu project hiện có trong đợt này.

## Renderer và tài nguyên

Chọn Three.js với OrthographicCamera chiếu hình khối lên SVG, tương tự Lộ trình DE hiện tại. Mỗi view có mã SVG riêng để tránh trùng gradient/marker khi nhiều sơ đồ cùng trang. Nút HTML đi cùng node để hỗ trợ bàn phím, tìm kiếm và screen reader.

Renderer mới dự kiến ở `local-app/src/project-scene.js`. Mount controller dự kiến ở `local-app/src/project-architecture.js`. Tái sử dụng các hình khối có ích, tách phần dùng chung khi đã chứng minh cần dùng ở cả hai view.

- Chỉ import module khi mở tab Kiến trúc hoặc Mô hình trực quan.
- Chỉ dựng nhánh đang mở. Cache hình theo loại, theme và góc nhìn, cache layout theo revision và lựa chọn view.
- Vẽ lại khi đổi graph, mở nhánh, đổi góc, theme hoặc kích thước. Không có vòng render liên tục mặc định.
- Rời project hoặc chuyển tab sẽ hủy observer, listener, timer và tham chiếu DOM. App bị ẩn thì dừng mọi animation tùy chọn.
- Không dựng WebGL context hoặc worker riêng cho từng project. Nếu SVG quá nặng, trước hết giới hạn số node và dùng Canvas hiện có.
- Không tạo log/history mới trong đợt này. View preference chỉ giữ trạng thái nhỏ, theo project ID, có giới hạn và cơ chế bỏ ID không còn hợp lệ.

Mốc kiểm tra ban đầu gồm 30, 150 và 500 node. Ghi thời gian dựng, cập nhật, số node DOM và mức tăng heap sau nhiều lần đổi project trên cùng máy. Các mục tiêu dưới đây là tiêu chí thử nghiệm, chưa phải số đo hiện tại.

| Hạng mục | Mục tiêu nghiệm thu |
| --- | --- |
| Graph khoảng 30 node đang hiển thị | Thao tác bung/chọn phản hồi trong 100 ms ở lần cập nhật thông thường |
| Nhánh vượt 150 node đang hiển thị | Đề nghị thu gọn hoặc chuyển Canvas, không bung 500 node tự động |
| Chuyển project/tab 20 lần | Không có listener/timer tăng tích lũy, heap không tăng đều sau khi thu hồi |
| UI responsive | Không tràn trang ở 375, 768 và 1440 px. Pan chỉ xảy ra trong vùng sơ đồ |
| Theme và reduced motion | Nhãn và trạng thái đọc được bằng chữ/biểu tượng, animation được tắt khi yêu cầu |

## Thứ tự triển khai và điểm kiểm tra

Làm theo [todo.md](todo.md), bắt đầu bằng một nhánh data của LapLapTech rồi mở rộng sang nhiều nhánh. Sau adapter và lát cắt render đầu tiên, đo tài nguyên để xác nhận hướng SVG đủ nhẹ trước khi bổ sung tương tác sâu.

Đợt đầu không cần đổi schema lưu project. Chỉ thêm trường persisted nếu đã có nhu cầu rõ và có migration tương thích. Chọn view khác, chọn node và bung nhánh không được đánh dấu project có thay đổi.

Chạy build trước test vì bộ kiểm tra curriculum đọc `dist/content.json`. Khi cần kiểm tra UI, dùng dữ liệu mẫu cô lập cho thêm/sửa/xóa, giữ LapLapTech ở chế độ xem. Xác minh đường đi từ overview qua công nghệ con đến node record và trở về đúng canvas.

## Điều kiện hoàn tất

- LapLapTech hiển thị đúng cạnh đã lưu, với ClickHouse → Python → PostgreSQL raw → Bronze → Silver → Gold → Streamlit trên nhánh tương ứng.
- Các cạnh freshness/tests, Airflow, Docker và metadata vẫn giữ đúng loại và được bật/tắt độc lập.
- Click dbt bung node con cùng màn hình. Double click Silver mở đúng nội dung, contract và tài liệu của Silver.
- Các thao tác xem không sửa graph, revision hay tạo dirty state. Lưu chỉnh sửa qua Canvas vẫn theo API và guard hiện có.
- Canvas, export JSON/Mermaid, node record và ba chế độ portfolio vẫn hoạt động.
- Thư viện không có tiến độ học, không có traffic giả hoặc health badge suy từ trạng thái mô hình.
- Build, các test liên quan, kiểm tra responsive và đo tài nguyên đều có kết quả ghi lại trước khi merge.

## Bàn giao cho ngày triển khai

Đọc tài liệu này và danh sách việc, kiểm tra lại branch/working tree, chạy baseline build và test, mở LapLapTech ở tab Kiến trúc. Triển khai P1 trước. Không cần bật Docker hay pipeline để thực hiện các bước UI và fixture của kế hoạch.
