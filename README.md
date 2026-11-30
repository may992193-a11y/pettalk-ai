# 🐾 PetTalk AI

App web chạy thử (MVP) giúp chủ nuôi "trò chuyện" với chó mèo.

**Dùng thử:** https://may992193-a11y.github.io/pettalk-ai/

## Tính năng
- **Bé kêu → Tiếng Việt:** thu 4 giây tiếng kêu (hoặc chọn file), phân tích cao độ, độ lớn, nhịp và khoảng ngắt để đoán tâm trạng (đói, đòi chơi, cảnh giác, sợ, vui, khó chịu, thư giãn, tò mò) và nói thành câu theo tính cách của bé. Nút Đúng/Sai giúp app quen dần với bé nhà bạn.
- **Bạn nói → Tiếng bé:** gõ hoặc nói tiếng Việt, app nhận ra sắc thái (gọi, khen, ra lệnh, âu yếm, cảnh báo, gọi ăn, rủ chơi) rồi phát **tiếng chó sủa và mèo kêu thật** (đã chuẩn hóa cho to, rõ), khớp với loài, tuổi và kích cỡ của bé.
- **Đọc tâm trạng qua ảnh:** chọn ảnh, chạm vào các dấu hiệu ở mắt, tai, miệng, đuôi, dáng người và lông, app hiện bong bóng thoại trên ảnh và cho chia sẻ hoặc lưu ảnh.
- **Sức khỏe:** chọn triệu chứng (kèm ảnh nếu có), app đánh giá mức khẩn cấp, gợi ý bệnh có thể liên quan, cách chăm sóc tại nhà, những việc tuyệt đối không làm và cách bác sĩ thú y thường xử lý. Có phiếu tổng hợp để gửi bác sĩ thú y và nút tìm phòng khám gần đây.
- **AI (tùy chọn):** nhập khóa API Claude ở mục Hồ sơ để AI tự nhìn ảnh đọc tâm trạng và phân tích triệu chứng kèm ảnh. Khóa chỉ lưu trên máy người dùng.
- **Phân tích tâm trạng sâu:** 12 tâm trạng (thêm Cô đơn, Đau, Đòi chú ý, Âu yếm), mức độ cảm xúc, giải thích vì sao app đoán vậy, kiểm tra đau theo nét mặt mèo (Feline Grimace Scale), chỉ số vui vẻ và tâm trạng theo từng buổi trong ngày.
- **Nghe tự động:** app luôn lắng nghe và tự dịch mỗi khi bé kêu, kể cả tiếng rất nhỏ.
- **Huấn luyện:** clicker, đồ chơi chít chít, khui hộp pate, chim hót, còi tần số cao.
- **Nhật ký và cảnh báo:** thống kê tâm trạng 7 ngày, nhắc khi bé căng thẳng nhiều.
- **Hồ sơ nhiều bé:** loài, tuổi, kích cỡ, giống, tính cách (Chảnh chọe, Tăng động, Nhút nhát, Ham ăn).

Toàn bộ chạy trên trình duyệt, không cần máy chủ, và dữ liệu chỉ lưu trên máy người dùng.

> Phần sức khỏe chỉ là gợi ý để chuẩn bị đi khám, không phải chẩn đoán và không kê thuốc.
> Kết quả chỉ để tham khảo và giải trí, không dịch chính xác từng chữ của con vật và không thay thế bác sĩ thú y.

## Nguồn âm thanh
Tiếng chó mèo là bản ghi thật trên Wikimedia Commons, xem [sounds/CREDITS.md](sounds/CREDITS.md).

## Chạy trên máy
Mở `index.html` qua một máy chủ tĩnh, ví dụ `npx serve .`. Micro chỉ hoạt động khi trang chạy qua HTTPS hoặc localhost.
