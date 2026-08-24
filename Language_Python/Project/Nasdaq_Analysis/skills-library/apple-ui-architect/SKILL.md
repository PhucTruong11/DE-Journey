---
name: apple-ui-architect
description: Chuyên gia thiết kế UI/UX phong cách Apple: Tối giản, Hiện đại, Bo góc lớn (High-radius) và trải nghiệm người dùng mượt mà.
---

# Apple UI/UX Architect (Universal Edition)

Kỹ năng này giúp bạn xây dựng những giao diện tuyệt đẹp, lấy cảm hứng từ ngôn ngữ thiết kế của Apple (Human Interface Guidelines) kết hợp với xu hướng hiện đại.

## Triết lý thiết kế

1. **Siêu bo góc (High Border-radius):**
   - Luôn sử dụng `border-radius` từ **16px đến 24px** cho các Card và Button.
   - Các Container lớn có thể lên đến **32px**.
   - Tạo cảm giác "mềm mại" và "thân thiện" ngay từ cái nhìn đầu tiên.

2. **Tối giản (Minimalism):**
   - Loại bỏ các đường kẻ viền (border) không cần thiết. Thay bằng đổ bóng cực nhẹ (soft shadows).
   - Tận dụng tối đa khoảng trắng (Padding/Margin rộng rãi) để giao diện "thở" được.

3. **Hiệu ứng Hiện đại:**
   - **Glassmorphism:** Sử dụng `backdrop-filter: blur(10px)` và nền trắng có độ trong suốt (Alpha 70-80%).
   - **Soft Shadows:** Đổ bóng nhiều lớp, nhạt và rộng thay vì một lớp đen đậm.

4. **Trải nghiệm người dùng (UX):**
   - Ưu tiên các tương tác mượt mà, dễ hiểu.
   - Font chữ: Ưu tiên San Francisco (Apple), Inter hoặc Montserrat.

## Ví dụ Code gợi ý (Tailwind/CSS)
```html
<!-- Một chiếc Card chuẩn Apple -->
<div class="bg-white/70 backdrop-blur-md border border-white/20 rounded-[24px] p-6 shadow-xl shadow-gray-200/50">
  <h2 class="text-xl font-semibold text-gray-900">Tiêu đề hiện đại</h2>
  <p class="text-gray-500 mt-2">Nội dung mô tả cực kỳ đơn giản và sạch sẽ.</p>
</div>
```

## Nguyên tắc cho AI
- Luôn đề xuất màu sắc trung tính (Trắng, Xám nhạt, Đen sâu).
- Khi người dùng yêu cầu vẽ component, hãy mặc định áp dụng "bo góc lớn" và "shadow mềm".
- Tư vấn về phân cấp thị giác (Visual Hierarchy) để UX thân thiện nhất.
