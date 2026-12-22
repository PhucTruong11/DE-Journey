# 06 · RAG từ tài liệu đến câu trả lời có căn cứ

Một chính sách cho đổi hàng trong 7 ngày, phiên bản kế tiếp cho 14 ngày. Câu trả lời phụ thuộc vào đơn thuộc cửa hàng nào, ngày nào quyết định phiên bản áp dụng và người hỏi được xem tài liệu gì. Tìm đoạn có từ “đổi hàng” mới giải quyết một phần của bài toán.

**Retrieval-augmented generation (RAG)** tìm bằng chứng bên ngoài rồi đưa vào ngữ cảnh để mô hình sinh câu trả lời. Có hai pipeline với nhịp cập nhật khác nhau. Một bên tạo chỉ mục, bên còn lại truy vấn nó. [Tổng quan RAG](https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview).

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  subgraph I["Khi nguồn thay đổi"]
    D["Văn bản, bảng, PDF"] --> P["Trích xuất và giữ cấu trúc"]
    P --> C["Chia đoạn kèm metadata và quyền"]
    C --> V["Tạo embedding và chỉ mục từ khóa"]
    V --> G{"Đủ đoạn, đúng quyền, đúng phiên bản?"}
    G -->|Đạt| S["Chỉ mục được công bố"]
    G -->|Lỗi| H["Cách ly bản mới"]
  end
  subgraph Q["Khi có câu hỏi"]
    U["Người dùng, đơn và mốc áp dụng"] --> F["Xác thực và giới hạn phạm vi"]
    F --> R["Tìm kiếm và xếp hạng lại"]
    R --> E{"Có đủ căn cứ?"}
    E -->|Có| L["LLM diễn giải kèm nguồn"]
    E -->|Thiếu| A["Hỏi thêm hoặc từ chối kết luận"]
    L --> K["Kiểm trích dẫn trước khi trả"]
  end
  S --> R
```

## Ingest và công bố chỉ mục

| Bước | Quyết định của DE | Lỗi dễ lọt |
| --- | --- | --- |
| Nhận nguồn | Lưu ID tài liệu, revision, thời điểm nhận, chủ sở hữu, phạm vi quyền và checksum | URL giữ nguyên trong khi nội dung đổi |
| Parse | Giữ đường dẫn tiêu đề, trang, dòng bảng và chú thích. Kiểm riêng OCR | Tách con số 14 khỏi đơn vị ngày hoặc điều kiện loại trừ |
| Chunk | Cắt theo mục và ngân sách token. Gắn lại tiêu đề và giữ đoạn kề khi cần | Chồng lấn quá nhiều khiến top K toàn bản gần trùng |
| Embed | Ghim model, số chiều, cách chuẩn hóa và độ đo. Tái sử dụng tính toán khi đầu vào tương đương trong cùng phạm vi được phép | Hai vector bằng số chiều vẫn có thể ở hai không gian khác nhau |
| Publish | So manifest đầu vào và đầu ra, kiểm quyền bằng truy vấn mẫu, công bố phiên bản đã qua kiểm | Job đọc nguồn rỗng và xóa toàn bộ chỉ mục |

Một **chunk** là đoạn văn được lập chỉ mục độc lập. **ACL** là danh sách quyền truy cập. **Tenant** là phạm vi tổ chức hoặc khách hàng cần cách ly. Một khóa đoạn có thể là `tenant × document_id × revision × section × ordinal × chunker_version`. Lưu thêm `valid_from`, `valid_to`, `published_at`, `acl_version`, `content_hash` và vị trí để trỏ ngược về nguồn. Hai cửa hàng có cùng đoạn chữ vẫn cần hai quan hệ cấp quyền riêng.

**Khi sửa hoặc xóa.** Dùng watermark thay đổi và lookback để nhận bản đến trễ, upsert theo khóa ổn định. So tập ID với manifest đầy đủ hoặc nhận tombstone từ nguồn để loại đoạn đã biến mất. Thiếu một trang khi phân trang chưa đủ bằng chứng về xóa. Khi thu hồi quyền, chặn đường đọc ngay, kể cả cache, rồi dọn chỉ mục. Khi đổi embedding, xây chỉ mục song song và chuyển cả bộ mã hóa truy vấn cùng chỉ mục. Bản rollback cũng phải tuân quyền hiện tại.

## Tìm kiếm và tạo ngữ cảnh

1. **Chốt phạm vi.** Server xác thực người hỏi và giới hạn tenant, ACL, phiên bản áp dụng. Trong ví dụ, cửa hàng quy định dùng ngày mua. Với bản 7 ngày có hiệu lực đến trước 01/06 và bản 14 ngày từ 01/06, đơn mua 30/05 dùng bản đầu. Nếu cần tái dựng câu trả lời tại một mốc quá khứ, kiểm cả lúc tài liệu đã được công bố.
2. **Tìm ứng viên.** Từ khóa hữu ích cho mã SKU, vector hữu ích cho cách diễn đạt tương đương. Có thể lưu vector với pgvector hoặc Qdrant. [Hybrid search](https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview) kết hợp hai danh sách, chẳng hạn theo thứ hạng để tránh cộng trực tiếp hai thang điểm khác nhau.
3. **Chọn bằng chứng.** Bỏ đoạn trùng, xếp hạng lại theo câu hỏi, kiểm quyền lần cuối và lấy đủ điều kiện lẫn ngoại lệ trong ngân sách token. Không đưa đoạn cấm vào prompt, log hay kết quả cache.
4. **Sinh và kiểm.** Prompt nêu nhiệm vụ, dữ kiện đơn, đoạn trích có ID và định dạng trả lời. Mỗi khẳng định quan trọng cần ID có thật, đúng hiệu lực và nội dung hỗ trợ. Nếu hai bản cùng thẩm quyền mâu thuẫn, trả rõ điểm chưa xác định cho người phụ trách.

Ví dụ yêu cầu đầu ra gồm `answer`, `evidence_ids` và `missing_fields`. Khi chỉ biết ngày mua, có thể trả điều khoản về số ngày. Muốn xác nhận đơn còn hạn phải biết ngày bắt đầu tính hạn theo chính sách và ngày yêu cầu. Mọi câu lệnh nằm trong tài liệu đều được coi là nội dung nguồn, quyền gọi công cụ do hệ thống quy định.

## Đo lỗi theo từng tầng

Giả sử câu hỏi A cần hai đoạn a1 và a2, B cần b1. Top 2 của A là a1 và x, của B là b1 và y. Tập chuẩn đã loại các đoạn người hỏi không được xem.

| Chỉ số | Cách tính trên hai câu | Kết quả |
| --- | --- | ---: |
| Hit@2 | Tỷ lệ câu có ít nhất một đoạn đúng | 2/2 = 100% |
| Recall@2 trung bình theo câu | Trung bình phần bằng chứng tìm lại được | (1/2 + 1/1)/2 = 75% |
| Precision@2 trung bình theo câu | Trung bình phần đoạn trả về liên quan | (1/2 + 1/2)/2 = 50% |

Nếu a2 chứa ngoại lệ, hệ thống có thể trả sai dù Hit@2 hoàn hảo. Thử cấp thẳng a1 và a2 để cô lập lỗi sinh câu. Nếu vẫn sai, kiểm prompt và cách diễn giải. Nếu đã đúng, kiểm lần lượt bản parse, bộ lọc, tìm kiếm và rerank.

Đánh giá riêng câu không có đáp án, quyền đã bị thu hồi, trích dẫn sai phiên bản, độ trễ và chi phí mỗi câu đúng. Giữ bộ câu chuẩn có nhãn theo phiên bản kho tài liệu. Với câu hỏi số liệu, dùng công cụ đọc mart và giữ RAG cho định nghĩa của chỉ số.

[Bài trước · embedding](04_deep_learning_and_embeddings.md) · [Tiếp theo · Agent và MCP](07_agents_and_mcp.md) · [Mục lục](../README.md)
