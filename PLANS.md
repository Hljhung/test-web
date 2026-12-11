# Random Question Engine 2.0

## Mục tiêu và nghiệm thu
Triển khai các mục bắt buộc 1–14 và 16 của đặc tả. Cùng seed và đầu vào phải cho cùng câu, đáp án, thứ tự và biến. Lỗi cấu hình phải dừng câu. Dữ liệu tác giả, dự án 3.9 và Top 20 phải được bảo toàn.

## Kiến trúc và quyết định
Mở rộng QuizRandom và QuizCoding.prepareRuntimeBlock. Player giữ bản runtime theo câu. Form dùng chung cho PC/mobile. Ghi snapshot vào sự kiện trả lời hiện có. Mục 15 là hướng mở rộng sau nghiệm thu.

## Tiến độ và phần còn lại
- [x] Seed, nguồn ngẫu nhiên và vòng đời runtime.
- [x] Điều kiện, phụ thuộc và báo lỗi.
- [x] Đáp án và sai số.
- [x] Sáu loại câu hỏi.
- [x] Form, xem trước và kiểm thử hàng loạt.
- [x] Ghost và lịch sử.
- [x] Kiểm tra hồi quy, tài liệu và bàn giao.

## Kiểm thử và quyết định

- Sau mỗi giai đoạn 1–6, chạy `node tests/syntax-check.js`, `node tests/scope-check.js` và `node tests/e2e-cdp.js` trên một bản sao riêng. Cả sáu lượt đều đạt 371/371 phép thử E2E cũ.
- Dùng PRNG hiện có của Ghost Arena cho từng câu. Giữ cách đọc range đảo cận và bước âm của tệp 3.9. Mục danh sách bắt đầu bằng dấu bằng chỉ được tính khi bật tùy chọn công thức.
- Đưa thứ tự lựa chọn và thứ tự sắp xếp ban đầu vào runtime. Giữ khóa đáp án và định danh để chấm. Kiểm tra ràng buộc sau setup khi khối lệnh đổi biến.
- Lưu snapshot vào sự kiện trả lời cùng lúc với giao dịch ghi ván. Giữ cách xếp Top 20. Lịch sử của các ván có snapshot được đọc theo quiz qua các phiên bản mẫu.
- Dùng trình điều khiển CDP sẵn có của dự án để kiểm tra chuột và chạm trên Chrome/Edge. Bộ thử dùng hồ sơ tạm, HTTP loopback và IndexedDB thật.

## Phát hiện và kết quả
Trước khi nâng cấp, engine dùng lại bộ số cuối khi hết lượt thử, Player có đường xáo đáp án riêng, và việc tính điểm dự kiến có thể đổi biến. Các ca mới bao phủ ba đường này. Một lượt khởi động Chrome chưa mở kịp cổng CDP. Chạy lại với hồ sơ riêng đã kết nối thành công.

## Nghiệm thu ngày 11-12-2026

- `node tests/syntax-check.js` và `node tests/scope-check.js` đạt trên 25 module.
- `node --test tests/random-engine.test.js` đạt 9/9 nhóm.
- `node tests/e2e-cdp.js` đạt 391/391 trên Chrome và 391/391 trên Edge, không ghi nhận lỗi console/runtime. Nhật ký và hai ảnh đại diện của Chrome đã lưu trong [trạng thái dự án](PROJECT_STATE.md).
- Mục 26 đã thực hiện các luồng thêm biến, bật/tắt, xem đề lỗi, lô 10/50/100, chấm sai số, phát lại mã phiên, tách biến Ghost, nhập/xuất và xem snapshot. Cảm ứng được kiểm tra bằng mô phỏng trên trình duyệt desktop.
## Bản nháp cho vòng tiếp theo

Mục tiêu đề xuất là xác nhận người soạn có thể sửa, lưu, chơi và mở lại một quiz trên điện thoại thật. Đây là phương án để thảo luận. Người dùng sẽ chọn giữa nghiệm thu 3.9, xử lý một lỗi đang gặp hoặc phát triển tính năng mới.

- [x] Đối chiếu cấu trúc Builder, Player, Ghost Arena và bộ kiểm thử. Kiểm tra cú pháp, phạm vi hàm và 9 ca Random Engine đều đạt.
- [ ] Chốt đối tượng sử dụng, thiết bị và luồng ưu tiên cùng người dùng.
- [ ] Nếu chọn nghiệm thu mobile, dùng bản sao quiz thử có câu nối ô. Sửa khi mở bàn phím ảo, lưu, xoay màn hình, chơi rồi xuất và nhập lại. Đối chiếu nội dung, liên kết và điểm với kết quả dự kiến.
- [ ] Ghi thiết bị, trình duyệt và bước tái hiện cho từng lỗi. Theo luồng từ form chung đến `blocks[]`, bản runtime hoặc kho lưu tùy nơi phát sinh. Khi sửa, giữ khả năng đọc tệp cũ và thử lại trên PC cùng thiết bị gặp lỗi.
- [ ] Chốt kết quả khi từng thao tác có kết quả thực tế và mỗi lỗi còn mở có quyết định xử lý. Bộ E2E đã lưu đạt 391/391 với cảm ứng mô phỏng. Kết quả trên thiết bị thật còn chờ.

