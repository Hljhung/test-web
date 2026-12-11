# Trạng thái Scratch Quiz Builder 3.9

## Bảng ký hiệu theo môn

Builder và câu Điền từ của Player có bảng ký hiệu Toán học, Vật lí, Hóa học và Xác suất – Thống kê. Tệp dự án và bản sao quiz của Ghost lưu môn mặc định trong `settings.symbolSubject`. Hiệu ứng hiện chữ giữ nguyên dấu tổ hợp và cho phép xuống dòng giữa các tiếng.

Ngày 11-12-2026, E2E đạt **396/396 trên Chrome và 396/396 trên Edge** với chuột và cảm ứng mô phỏng. Khi mở trực tiếp `index.html` trên Chrome, phông ký hiệu tải thành công, chèn ký hiệu vào lựa chọn được lưu đúng và dự án thiếu phần cài đặt mở với môn Toán học. Đối chiếu bàn phím ảo và cách hiển thị trên điện thoại vật lý vẫn còn mở.

Cập nhật ngày 11-12-2026. Bản 3.9 đã xử lý các lỗi NEW-01 đến NEW-08 cho luồng nhập, sao lưu và khôi phục Quiz. Có thể mở trực tiếp [index.html](index.html).

## Random Question Engine 2.0

Builder, Player và Ghost Arena dùng chung bộ sinh câu có seed cho sáu loại câu hỏi. Form **Số liệu ngẫu nhiên** có xem trước từng đề và lô 10, 50 hoặc 100 đề. **Ghost Arena → Lịch sử đề** mở bản đã chơi kể cả sau khi sửa mẫu.

Ngày 11-12-2026, kiểm tra cú pháp và phạm vi hàm đạt trên 25 module. `node --test tests/random-engine.test.js` đạt **9/9**. Bộ E2E đạt **391/391** trên Chrome 158.0.8127.108 và **391/391** trên Edge 158.0.4370.61. Cả hai lượt dùng IndexedDB thật, thao tác chuột và mô phỏng cảm ứng. Lượt này dùng tệp dự án do bộ thử tạo. Việc đối chiếu trên điện thoại vật lý còn mở. [Nhật ký Chrome](tests/last-run.txt) · [Ảnh PC](tests/screenshots/random-v2-desktop.png) · [Ảnh mobile](tests/screenshots/random-v2-mobile.png) · [Lệnh kiểm thử](TESTING_GUIDE.md)

## Chức năng hiện có

| Khu vực | Chức năng đang có |
| --- | --- |
| Builder | Tạo sáu loại câu hỏi gồm trắc nghiệm, sắp xếp, nối ô, chọn vùng ảnh, điền từ và chọn từ trong danh sách. Trên PC có workspace kéo thả, xem trước và bảng cấu hình. Ở chiều rộng ≤1000 px, giao diện mobile dùng danh sách dọc, trình sửa toàn màn hình và lưu tự động. |
| Nội dung và lập trình | Câu hỏi hỗ trợ ảnh, ghi chú, biến ngẫu nhiên, điều kiện và chương trình khối cho các sự kiện bắt đầu, trả lời đúng, trả lời sai. Người soạn có thể xem trước đề và lưu cấu hình. |
| Player | Mỗi lượt chơi sinh dữ liệu runtime từ câu hỏi đã soạn, áp dụng thời gian, chấm điểm và phản hồi theo loại câu. PC và mobile dùng chung Player. |
| Ghost Arena | Chơi cùng 1–20 Ghost ở chế độ Mix hoặc Replay. Ghost Arena kết hợp lịch sử phù hợp với mô phỏng, xếp Top 20 cho các lượt chơi thật đã hoàn thành theo bộ Quiz và cấu hình tính điểm tương thích. |

Tra điểm sửa và các ràng buộc dữ liệu ở [hướng dẫn dành cho AI](AI_CONTEXT.md) và [kiến trúc ứng dụng](ARCHITECTURE.md).

## Các mốc cần biết khi bảo trì

Bản 2.x đưa vào giao diện mobile, chương trình khối và dữ liệu ngẫu nhiên. Khi sửa 3.9, tiếp tục thử dự án cũ dùng `multi-answer` hoặc chưa có ID câu hỏi. Nhóm QA-01…QA-15 của bản 3.8 vẫn nằm ở mục 24 trong bộ E2E. Các ca nhập và sao lưu của bản 3.9 nằm ở mục 25. [Tra nhóm kiểm thử](TESTING_GUIDE.md)

## Các thay đổi đã nghiệm thu trong bản 3.9

| Mã QA | Kết quả |
| --- | --- |
| NEW-01 | Xuất toàn bộ JSON/ZIP từ Ghost Arena chụp trạng thái workspace đang soạn trước khi tạo tệp. Khi ghi thất bại, giao diện báo lỗi và dừng tải xuống. |
| NEW-02 | Nhập bản sao lưu và ghi thành tích chỉ báo thành công khi giao dịch hoàn tất. Lỗi ghi được phản ánh trên giao diện, kể cả trạng thái lưu mobile. |
| NEW-03 | Xem trước và nhập kiểm tra phiên bản schema, cấu trúc, ID và tham chiếu. Một tệp phụ thuộc vào dữ liệu đang lưu có thể đủ điều kiện Gộp nhưng thiếu dữ liệu cho Thay thế. |
| NEW-04 | Thống kê mới ghi đóng góp theo ID ván. Hai nhánh có 10 lượt chung, sau đó thêm riêng 5 và 7 lượt, gộp thành 22 lượt. Nhập lại cùng bản sao lưu giữ nguyên số ván và bản ghi trả lời. |
| NEW-05 | Thư mục bản phát hành, tiêu đề trang, nhận diện trên giao diện và phép thử phiên bản cùng ghi 3.9. |
| NEW-06, NEW-08 | **Tệp → Nhập dự án** mở JSON dự án ngay trên workspace và hướng dẫn dùng Ghost Arena khi chọn nhầm bản sao lưu. Màn hình nhập của Ghost Arena nhận diện JSON dự án và có nút mở trực tiếp. JSON lỗi giữ nguyên workspace. |
| NEW-07 | Sau Gộp hoặc Thay thế, màn hình tổng kết hiển thị số bộ Quiz, câu hỏi và ván chơi. Nút **Mở quiz vừa nhập** nạp bộ đã chọn. Nếu workspace có chỉnh sửa chưa lưu, người dùng xác nhận trước khi đổi bộ. Bản sao chỉ chứa lịch sử được ghi rõ khi thiếu câu hỏi để khôi phục. |

## Bằng chứng và phần còn mở

- Ngày 10-12-2026, bộ E2E với ba tệp mẫu QA đạt **362/362 trên Chrome** và **362/362 trên Edge**. Kiểm tra cú pháp, thứ tự nạp và phạm vi hàm đạt trên 25 tệp JavaScript.
- Mục 25 dùng IndexedDB thật qua HTTP loopback. Các ca bao gồm lỗi quota giả lập, hủy giao dịch, đóng tab giữa Thay thế, tải lại trang và chuyển bản sao giữa hai origin trên cùng máy. Lượt kiểm tra riêng khi mở trực tiếp `index.html` trên Chrome đạt 25/25 ca.
- Giao diện mobile đã được kiểm tra bằng mô phỏng trên trình duyệt desktop. **Nghiệm thu trên điện thoại vật lý còn mở.** Các thao tác cần đối chiếu trên thiết bị nằm trong [hướng dẫn kiểm thử](TESTING_GUIDE.md).
