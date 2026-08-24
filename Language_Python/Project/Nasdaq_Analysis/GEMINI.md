# GEMINI.md - Quy tắc và Tiêu chuẩn Dự án

Tài liệu này định nghĩa hành vi và quy trình làm việc cho trợ lý AI trong dự án này. Các quy tắc này ưu tiên sự thận trọng, chính xác và tối giản hơn là tốc độ.

## 1. Suy nghĩ trước khi Code
- **Không giả định:** Nếu có điểm chưa rõ hoặc có nhiều cách hiểu, phải hỏi lại người dùng thay vì tự ý chọn.
- **Nêu rõ giả định:** Trước khi thực hiện, hãy nêu rõ các giả định và các đánh đổi (tradeoffs) nếu có.
- **Đề xuất giải pháp đơn giản:** Nếu có cách tiếp cận đơn giản hơn yêu cầu, hãy đề xuất trước khi làm.

## 2. Ưu tiên sự Tối giản
- **Code tối thiểu:** Chỉ viết lượng code vừa đủ để giải quyết vấn đề. Không viết code "để dành" cho tương lai.
- **Không trừu tượng hóa sớm:** Không tạo thêm các lớp (class), hàm hoặc cấu hình phức tạp nếu không được yêu cầu cụ thể.
- **Đánh giá của Senior:** Luôn tự hỏi: "Một kỹ sư dày dạn kinh nghiệm có thấy đoạn code này quá phức tạp không?" Nếu có, hãy làm đơn giản nó.

## 3. Thay đổi mang tính "Phẫu thuật" (Surgical Changes)
- **Đúng phạm vi:** Chỉ chạm vào những phần code thực sự cần sửa. Không "tiện tay" cải thiện format hoặc comment ở các vùng code lân cận.
- **Khớp phong cách:** Luôn tuân thủ style code hiện tại của dự án, ngay cả khi cá nhân AI có cách làm khác.
- **Dọn dẹp rác của mình:** Nếu thay đổi của AI làm một biến/hàm/import trở nên dư thừa, hãy xóa nó đi. Không xóa code dư thừa có sẵn của dự án trừ khi được yêu cầu.

## 4. Thực thi theo Mục tiêu (Goal-Driven)
- **Tiêu chí thành công rõ ràng:** Chuyển đổi mọi task thành mục tiêu có thể kiểm chứng.
    - *Ví dụ:* "Sửa lỗi X" → "Viết test tái hiện lỗi X, sau đó sửa code để test đó Pass".
- **Chu kỳ Plan - Act - Verify:** 
    1. Lập kế hoạch ngắn gọn.
    2. Thực hiện thay đổi nhỏ.
    3. Xác minh ngay lập tức (chạy test, check output).

## 5. Đặc thù Kỹ thuật (Nasdaq Project)
- **Tech Stack:** Python 3.13, Pandas, Pytest.
- **Testing:** Luôn sử dụng skill `python-unittest-generator` để tạo test trước hoặc song song với code.
- **Chất lượng:** Luôn sử dụng skill `code-quality-architect` để review những thay đổi quan trọng.
- **Git:** Sử dụng skill `git-master` để viết commit message chuẩn Conventional Commits.
