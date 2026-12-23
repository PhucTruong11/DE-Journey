# 07 · Agent, MCP và công cụ dữ liệu chỉ đọc

“Vì sao tỷ lệ so sánh laptop giảm?” cần ít nhất ba việc. Chốt định nghĩa chỉ số, lấy số liệu đủ kỳ và kiểm tra giả thuyết. LLM giúp hiểu câu hỏi và diễn giải. Mart cung cấp số liệu. Người phụ trách nghiệp vụ đánh giá có đủ bằng chứng để thay đổi sản phẩm hay chưa.

## Chọn mức tự động hóa

| Đầu việc | Cách làm tối thiểu |
| --- | --- |
| Báo cáo cố định mỗi tuần | Workflow chạy theo lịch với query và điều kiện công bố đã duyệt |
| Giải thích grain hay điều khoản | Tra cứu tài liệu hoặc [RAG](06_rag_pipeline.md) có dẫn chứng |
| Ưu tiên 20 đơn cần xem | Đọc điểm từ model đã đánh giá hoặc quy tắc được chốt trước |
| Hỏi tiếp theo nhiều nhánh chưa biết trước | Agent đề xuất bước kế tiếp trong danh sách công cụ cho phép |

Một **workflow** xác định trước các bước và nhánh. **Agent** dùng phản hồi từ bước trước để chọn bước tiếp theo. **Harness** là phần phần mềm chạy vòng lặp, quản lý trạng thái, quyền, ngân sách và cách kiểm kết quả. Nếu câu hỏi chỉ cần một mẫu truy vấn, giữ luồng cố định sẽ dễ kiểm chứng hơn.

## Ai có quyền làm gì?

[Model Context Protocol (MCP)](https://modelcontextprotocol.io/docs/learn/architecture) mô tả cách ứng dụng kết nối nguồn ngữ cảnh và công cụ. Host là ứng dụng điều phối. Mỗi client quản lý kết nối với một server. Server có thể cung cấp tài nguyên đọc (resources), mẫu tương tác (prompts) và thao tác gọi được (tools). Giao tiếp giữa các agent chuyên trách là một bài toán riêng, ví dụ A2A trong [case ví điện tử](../cases/01_platform_comparison.md).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
sequenceDiagram
  participant U as Người hỏi
  participant H as Host và bộ kiểm quyền
  participant L as LLM
  participant C as MCP client
  participant S as MCP server
  participant W as Mart chỉ đọc
  U->>H: Câu hỏi và phiên đã xác thực
  H->>L: Nhiệm vụ và công cụ được phép
  L-->>H: Đề xuất đọc chỉ số theo kỳ
  H->>H: Kiểm schema, quyền và ngân sách
  alt Được phép
    H->>C: Yêu cầu đã giới hạn
    C->>S: Gọi công cụ
    S->>W: Truy vấn tham số theo quyền
    W-->>S: Kết quả và mã bản công bố
    S-->>C: Dữ liệu có kiểu
    C-->>H: Bằng chứng
    H->>L: Diễn giải trên dữ kiện đã lọc
    L-->>H: Bản nháp có dẫn chứng
    H->>U: Trả sau khi kiểm số và nguồn
  else Thiếu quyền hoặc hết ngân sách
    H->>U: Dừng và nêu giới hạn
  end
```

## Hợp đồng công cụ cho một trợ lý phân tích

Đây là giao diện đề xuất. Danh tính, phạm vi dự án và vai trò do dịch vụ xác định. Không cho mô hình tự chọn tài khoản truy vấn.

| Công cụ | Tham số cho phép | Kết quả tối thiểu |
| --- | --- | --- |
| `describe_metric` | ID chỉ số trong danh mục, mốc áp dụng | Phiên bản, grain, timezone, bộ lọc, tử số, mẫu số |
| `read_metric` | ID, khoảng ngày có giới hạn, chiều được phép | Số đếm, độ phủ, thời điểm cập nhật và mã bản công bố |
| `find_evidence` | Câu hỏi, loại tài liệu và mốc | Đoạn được phép đọc, ID, revision và liên kết |
| `read_score` | Khóa thực thể hợp lệ trong phạm vi | Loại điểm, mốc dự đoán, phiên bản và trạng thái |

Server ánh xạ ID sang SQL đã kiểm duyệt và truyền tham số có kiểu. Áp chính sách hàng và cột ở nguồn, tài khoản chỉ đọc, giới hạn byte quét, thời gian và số dòng. `LIMIT` chỉ giới hạn số dòng đầu ra trong nhiều truy vấn. Tách kết nối theo dự án và phân quyền cả khi đọc kết quả đã cache.

**Nếu cần text-to-SQL**, trước tiên đo mức bao phủ của các mẫu có sẵn. Với nhánh sinh SQL, cần danh mục đối tượng được phép, kiểm câu lệnh theo dialect, chặn hàm có tác dụng phụ, kiểm chi phí và thực thi trong môi trường cô lập có quyền tối thiểu. Kiểm từ khóa đơn thuần không đủ. Chỉ mục schema có thể hỗ trợ tìm bảng nhưng không xác nhận quyền hay chứng minh phép join bảo toàn grain.

## Kiểm trước khi trả lời

- Đặt trần, chẳng hạn 4 lần gọi cho một câu hỏi, dừng khi lặp cùng tham số mà không có bằng chứng mới. Retry lỗi tạm thời trong ngân sách, dừng ngay khi bị từ chối quyền.
- Xem nội dung từ nguồn ngoài là dữ liệu chưa tin cậy. Nếu tài liệu bảo gửi dữ liệu sang công cụ khác, bỏ chỉ dẫn ấy. Thu hẹp ngữ cảnh và quyền theo tác vụ. Xem [OWASP về prompt injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/).
- Tính lại tỷ lệ từ hai số đếm. Mẫu số 0 trả “không xác định”. Thiếu kỳ so sánh thì không kết luận tăng giảm. Câu hỏi nhân quả cần thêm bằng chứng về tác động.
- Giữ trace ID, phiên bản prompt, model, ID nguồn, tên công cụ, kết quả kiểm quyền, độ trễ và chi phí. Lọc thông tin cá nhân và bí mật, giới hạn thời gian lưu.

Bộ kiểm hồi quy nên có câu hỏi bình thường, ngày mơ hồ, hai dự án cùng tên bảng, nguồn trễ, tài liệu chứa chỉ dẫn lạ và yêu cầu vượt quyền. Chấm đúng công cụ, đúng đối số, đúng số liệu, dẫn chứng hợp lệ và dừng đúng lúc. Theo dõi chi phí trên câu trả lời được chấp nhận. Nếu có truy cập sai phạm vi, chặn phát hành dù điểm trung bình cao.

[So sánh các dự án](../cases/01_platform_comparison.md) · [Đi hết một câu hỏi về laptop](../cases/02_laptop_assistant.md) · [Mục lục](../README.md)
