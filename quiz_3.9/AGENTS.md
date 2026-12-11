# Hướng dẫn làm việc với Quiz Studio 3.9

Chọn công việc trong [bảng tra mã nguồn](AI_CONTEXT.md). Với lỗi nhập JSON, nối ô trên điện thoại hoặc chấm điểm, bắt đầu từ [ba luồng chẩn đoán](AI_CONTEXT.md#chan-doan). Từ thư mục chứa `index.html`, dùng `rg -n "identifyQuizImport" js tests` để tìm cả hàm nhận diện tệp và nơi gọi.

## Chọn tài liệu theo câu hỏi

| Cần biết | Đọc |
| --- | --- |
| Sửa nhập JSON, nối ô trên mobile, chấm điểm hoặc một tính năng khác ở đâu? | [Bảng tra công việc và nhóm test](AI_CONTEXT.md) |
| Dữ liệu đi từ Builder sang Player hay Ghost Arena như thế nào? | [Kiến trúc và vòng đời dữ liệu](ARCHITECTURE.md) |
| Bản 3.9 đã sửa gì, đã kiểm tra trên môi trường nào? | [Trạng thái dự án](PROJECT_STATE.md) |
| Chạy kiểm thử nào, cần trình duyệt và tệp mẫu nào? | [Hướng dẫn kiểm thử](TESTING_GUIDE.md) |

## Khi sửa mã

- Ứng dụng dùng HTML, CSS và JavaScript thuần. Mã chạy trong trình duyệt dùng classic script dùng chung phạm vi toàn cục. Khi thêm một phụ thuộc, kiểm tra thứ tự nạp thực tế trong [index.html](index.html).
- Dùng tiếng Việt cho nội dung giao diện và chú thích mới. Giữ tên API và các khóa dữ liệu mà tệp dự án cũ sử dụng.
- Builder trên PC và điện thoại cùng sửa `blocks[]` và `block.data`. Khi thay form, chấm điểm hoặc đồng hồ, tìm logic dùng chung trước. Player tạo bản sao cho từng câu để xáo trộn và chấm bài trong lượt chơi.
- Với thay đổi giao diện, kiểm tra cả chuột và cảm ứng ở các màn hình chịu ảnh hưởng. Quy tắc responsive chung nằm trong [responsive.css](css/responsive.css). Kiểu dành riêng cho giao diện điện thoại nằm trong [mobile.css](css/mobile.css), được nạp sau.
- Chạy kiểm tra phù hợp với thay đổi. Khi hành vi, API hoặc cách kiểm thử đổi, cập nhật tài liệu mô tả phần đó. Ghi rõ lệnh đã chạy và những bước còn cần kiểm tra khi bàn giao.
