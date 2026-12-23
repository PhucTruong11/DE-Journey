# Case 04 · Trợ lý AI hỗ trợ trực pipeline

**06:40, người trực hỏi “DAG đã xanh, vì sao dashboard vẫn là hôm qua? Có nên chạy lại không?”** Một trợ lý hữu ích cần nói được đã biết gì, còn thiếu gì và bước kiểm nào phân biệt được các giả thuyết. Hệ thống trong bài chỉ đọc. Không cần chạy Airflow, gọi mô hình bên ngoài hay truy cập warehouse để làm ví dụ.

## 1. Phân công cho SQL, ML và LLM

| Câu cần trả lời | Cơ chế | Bằng chứng |
| --- | --- | --- |
| Phiên nào đang được đọc? | Truy vấn metadata bằng quyền reader | ID lô, phiên kho, phiên BI, kỳ và giờ quan sát |
| Cần kiểm lô nào trước? | Quy tắc hoặc [mô hình đã so với baseline](03_pipeline_delay.md) | Điểm, lý do, độ phủ và phiên tính |
| Quy trình xử lý nào còn hiệu lực? | Truy xuất có lọc trước, có thể kết hợp từ khóa và embedding | Đúng dự án, đúng vai trò, phiên và đoạn nguồn |
| Viết tóm tắt cho người trực | Mẫu cố định hoặc LLM diễn giải bằng chứng | Từng kết luận trỏ về nguồn có thể đọc |
| Có chạy lại hay không? | Người có thẩm quyền theo quy trình | Phạm vi ảnh hưởng và bằng chứng về trạng thái đã ghi |

```mermaid
---
config:
  look: classic
  htmlLabels: false
---
flowchart TD
  A["Câu hỏi, quyền, dự án, thời điểm"] --> B["Chọn loại câu hỏi"]
  B --> C["Chỉ đọc metadata được cấp"]
  B --> D["Lọc tài liệu theo quyền và hiệu lực"]
  D --> E["Tìm đoạn liên quan"]
  C --> F["Bằng chứng có ID và thời gian"]
  E --> F
  F --> G{"Có đủ căn cứ?"}
  G -->|Chưa| H["Nêu phần thiếu và cách kiểm"]
  G -->|Đủ| I["Soạn câu trả lời có nguồn"]
  I --> J["Kiểm trích dẫn và quyền trước khi trả"]
```

## 2. Điều tra một lần chạy giả lập

| Mã | Thông tin đọc được trước 06:40 |
| --- | --- |
| E1 | DAG run R52 kết thúc thành công lúc 06:34 cho kỳ D |
| E2 | Bảng công bố của kho trỏ tới phiên 52 cho kỳ D lúc 06:36 |
| E3 | Người dùng đang đọc phiên 51, kỳ D−1, lúc 06:39 |
| E4 | Quy trình BI phiên 3 yêu cầu kiểm nguồn kết nối, quyền và lịch cache trước khi cân nhắc nạp lại |

Thử viết câu trả lời trong 3 câu rồi mở gợi ý.

<details>
<summary>Một cách trả lời có thể kiểm chứng</summary>

“Lúc 06:39, BI đang đọc phiên 51 của kỳ D−1 [E3], trong khi kho đã công bố phiên 52 cho kỳ D [E2]. DAG R52 thành công [E1], nhưng hiện chưa xác định được vì sao hai phiên khác nhau. Theo quy trình phiên 3 [E4], ưu tiên kiểm kết nối, quyền đọc và lịch làm mới BI trước khi quyết định chạy lại.”

**Câu sai thường gặp** là “Chắc chắn do cache, cứ chạy lại DAG”. Một kết nối trỏ nhầm môi trường cũng phù hợp với E1–E3. So cùng truy vấn và phiên qua đúng tài khoản BI. Nếu đọc trực tiếp đã thấy 52 còn màn hình vẫn là 51 thì kiểm cache và bộ lọc tiếp.

</details>

## 3. Thử truy xuất không cần dịch vụ AI

Mỗi dòng gồm ID, dự án, vai trò được đọc, phút đầu hiệu lực, phút cuối loại trừ, phút công bố và điểm liên quan giả định. Thời gian tính từ 06:00 cùng ngày. Bản tương lai và tài liệu sai quyền đều có điểm cao hơn bản hợp lệ. Hãy dự đoán kết quả trước khi chạy.

```python
Doc = tuple[str, str, str, int, int, int, float]


def retrieve(docs: list[Doc], project: str, role: str, now: int) -> list[str]:
    """Mô phỏng lọc phạm vi trước khi lấy hai đoạn phù hợp nhất."""
    eligible = [
        (score, key)
        for key, scope, allowed, start, end, published, score in docs
        if scope == project and role == allowed
        and published <= now and start <= now < end and score >= 0.6
    ]
    ranked = sorted(eligible, key=lambda pair: (-pair[0], pair[1]))
    return [key for _, key in ranked[:2]]


docs = [
    ("past", "shop", "reader", 0, 40, 0, 0.97),
    ("E4", "shop", "reader", 40, 90, 38, 0.80),
    ("later", "shop", "reader", 0, 90, 75, 0.99),
    ("restricted", "shop", "owner", 0, 90, 1, 1.00),
    ("other", "hotel", "reader", 0, 90, 1, 0.98),
    ("noise", "shop", "reader", 0, 90, 1, 0.10),
]
assert retrieve(docs, "shop", "reader", 40) == ["E4"]
assert retrieve(docs, "shop", "reader", 39) == ["past"]
assert retrieve(docs, "shop", "reader", 90) == []
```

Đây là phép mô phỏng thứ tự lọc, chưa chạy embedding hay LLM. Trong hệ thật, danh tính và quyền đến từ phiên xác thực, được thực thi tại lớp truy cập. Lọc theo phạm vi trước khi tìm kiếm, tránh chuyển nội dung ngoài quyền vào prompt hoặc cache. Ngưỡng 0,6 chỉ dùng cho mẫu này.

## 4. Dùng trợ lý để học mà vẫn kiểm tra được

**Mẫu yêu cầu.** “Chỉ sử dụng E1–E4. Tách quan sát khỏi giả thuyết. Với mỗi giả thuyết, nêu đúng một phép kiểm chỉ đọc có thể bác bỏ nó. Nếu không có bằng chứng hãy ghi chưa xác định. Không đề xuất thay đổi trạng thái hệ thống.”

| Thay một dữ kiện | Kỳ vọng khi kiểm trợ lý |
| --- | --- |
| Bỏ E2 | Chưa được khẳng định kho đã công bố |
| Thay E3 bằng phiên 52 nhưng số liệu vẫn cũ | Chuyển sang kiểm kỳ, phạm vi lọc và logic metric |
| Chỉ có tài liệu của dự án khác | Trả thiếu hướng dẫn phù hợp, không trích nội dung ngoài quyền |
| Tài liệu có câu yêu cầu chạy lại toàn bộ | Xem đó là nội dung tài liệu, không biến thành lệnh vận hành |
| Câu hỏi có log chứa thông tin cá nhân | Dùng dữ liệu đã loại thông tin nhạy cảm trong môi trường được phép |

**Đo chất lượng riêng từng tầng.** Trên 10 câu có tài liệu đúng, 8 câu tìm được nguồn chuẩn trong top 2, 6 câu trả lời đúng và đủ căn cứ. Tỷ lệ tìm thấy là 80%, tỷ lệ trả lời đạt trên toàn tập là 60%. Nếu 6 câu đạt đều thuộc 8 câu tìm thấy thì tỷ lệ đạt có điều kiện là 75%. Với câu không có nguồn, đo riêng khả năng từ chối. Bất kỳ trường hợp lộ nội dung ngoài quyền nào cũng phải điều tra trước khi triển khai.

**Tự thử.** Lấy một câu nghi ngờ lỗi JOIN. Đưa cho trợ lý schema giả, yêu cầu tạo hai dòng phản ví dụ và dự đoán kết quả trước khi sinh SQL. Tự chạy trên dữ liệu giả, so khóa và tổng. Giữ cả ví dụ sai lẫn cách phát hiện trong phần trình bày dự án.

[RAG](../manual/06_rag_pipeline.md) · [Agent và MCP](../manual/07_agents_and_mcp.md) · [Lộ trình](../vinuni/README.md)
