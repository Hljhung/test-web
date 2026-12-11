# Kiểm thử Scratch Quiz Builder 3.9

Chạy các lệnh dưới đây từ thư mục chứa `index.html`. Dùng Node.js 22 trở lên. Bộ E2E cần Chrome hoặc Edge trên máy và tự khởi động trình duyệt với hồ sơ tạm.

## Chọn phép kiểm tra

| Thay đổi | Phép kiểm tra phù hợp |
| --- | --- |
| Module JavaScript, đường dẫn tài nguyên, thứ tự nạp CSS hoặc script | Chạy `syntax-check.js`. Nếu sửa khai báo hàm hoặc di chuyển hàm dùng chung giữa các tệp, chạy thêm `scope-check.js`. |
| Hành vi người dùng, một loại câu hỏi, lưu trữ hoặc đồng bộ PC/mobile | Chạy E2E. Dùng bảng phía dưới để tìm nhóm liên quan trong mã test và nhật ký. Khi sửa lỗi chưa được bao phủ, thêm phép thử tái hiện lỗi tại luồng người dùng gặp lỗi. |
| Cử chỉ, kích thước màn hình, bàn phím ảo, chọn hoặc tải tệp trên điện thoại | Chạy E2E mô phỏng, sau đó kiểm tra thao tác liên quan trên thiết bị thực. |
| Chỉ sửa tài liệu | Kiểm tra liên kết tương đối, tên module, API và lệnh được nhắc đến. Đối chiếu số liệu với nhật ký đúng phiên bản. |

```powershell
node tests/syntax-check.js
node tests/scope-check.js
node --test tests/random-engine.test.js
node tests/e2e-cdp.js
```

Phép kiểm tra cấu trúc xác nhận tài nguyên tồn tại, JavaScript phân tích cú pháp được, các module bắt buộc có mặt và một số quan hệ thứ tự nạp. Phép kiểm tra phạm vi tìm các khai báo dạng `function tên(...)` ở cột đầu bị lồng nhầm trong khối khác. Có thể truyền đường dẫn tương đối để quét một tệp, ví dụ `node tests/scope-check.js js/ui/editor.js`. [Kiểm tra cấu trúc](tests/syntax-check.js) · [Kiểm tra phạm vi](tests/scope-check.js)

## Chạy E2E trên Chrome hoặc Edge

Bộ chạy mở ứng dụng qua HTTP loopback, dùng IndexedDB thật và chạy toàn bộ các mục. Mặc định trình duyệt là Chrome trên Windows, cổng CDP là 9333, nhật ký ở `tests/last-run.txt`, ảnh ở `tests/screenshots/`. Ví dụ sau chạy trên Edge với thư mục kết quả riêng.

```powershell
$env:CHROME_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:QUIZ_TEST_ARTIFACTS = Join-Path $env:TEMP 'quiz-3.9-edge'
node tests/e2e-cdp.js
```

Có thể đặt `QUIZ_CDP_PORT` nếu cổng đã được sử dụng. Mỗi lần chạy ghi nhật ký và ảnh vào thư mục kết quả đã chọn. Khi chạy nhiều trình duyệt, dùng thư mục kết quả riêng cho từng trình duyệt và đọc dòng tổng kết cùng mục lỗi runtime/console. Bộ chạy trả mã thoát khác 0 nếu có kiểm tra thất bại. [Mã chạy E2E](tests/e2e-cdp.js)

**Tệp mẫu QA 3.9.** Mặc định mục 25 tự tạo một dự án sáu loại câu. Để tái hiện lượt nghiệm thu với tệp cũ, đặt `QUIZ_QA_FIXTURES` thành đường dẫn thư mục chứa đủ ba tệp sau rồi chạy lại E2E.

- `Dự án Quiz của tôi (4).json`
- `quiz-ghost-backup-2026-12-02.json`
- `quiz-ghost-backup-2026-12-03.json`

Khi bật tùy chọn này, bộ test dùng dự án mẫu để kiểm tra luồng nhập và thêm phép kiểm tra hai bản sao lưu cũ. Số ca và phạm vi đã nghiệm thu của bản phát hành nằm ở [trạng thái dự án](PROJECT_STATE.md).

## Tìm hồi quy trong bộ E2E

Tìm theo tên nhóm trong `tests/e2e-cdp.js` hoặc nhật ký. Có hai nhóm mang số 15, lần lượt kiểm tra ảnh câu hỏi và giao diện cảm ứng. Các số mục là nhãn trong bộ chạy. Ví dụ, dùng `rg -n '17d\.|21d\.|23\.|25\.' tests/e2e-cdp.js` để tìm ca chơi Matching, form mobile, Ghost Arena và nhập dữ liệu. Lệnh `node tests/e2e-cdp.js` chạy toàn bộ bộ kiểm thử.

| Khu vực đang sửa | Mục hoặc từ khóa để tìm | Hành vi cần giữ |
| --- | --- | --- |
| Builder, workspace | 1–3c, 10–13c, `NÂNG CẤP DỰ ÁN CŨ` | Khối và DOM khớp nhau, kéo/pan/zoom đúng tọa độ, nhấp đúp xem trước, nhấp ba lần mở cấu hình, mở lại dự án cũ giữ chương trình. |
| Coding, biến và Player | 4–9c, 22 | Ba chồng lệnh hoạt động sau khi lưu. Runtime thay placeholder, giữ dữ liệu tác giả, chốt thời gian và điểm khi nộp, hiển thị ghi chú và chuyển câu đúng lúc. |
| Ảnh và sáu loại câu | 3c, 9c, 15 `ẢNH CỦA CÂU HỎI`, 16–20 | Xáo trộn giữ ánh xạ đáp án đúng. Sắp xếp giữ ô kéo đúng vị trí. Matching nối nhiều-nhiều, Cloze và Dropdown giữ đáp án từng ô, Hotspot tính giao đúng hình. |
| PC, mobile và thao tác chạm | 15 `GIAO DIỆN ĐIỆN THOẠI & CẢM ỨNG`, 21, 22 và 24 | Kiểm tra dọc/ngang, phân biệt kéo và pan, lưu/hủy cấu hình, trạng thái lưu và chuyển về desktop với đủ câu hỏi. |
| Ghost Arena | 23 và 24, `QA-01`…`QA-15` | Cùng seed cho cùng kế hoạch, chọn lịch sử phù hợp, Replay giữ thời gian gốc, Mix không trùng nguồn trong cùng câu. Đảo câu giữ lịch sử và thêm câu vẫn tận dụng ván cũ. Chỉ mở đáp án sau mốc đồng bộ. |
| Nhập, xuất và chuyển dữ liệu | 25, `NHẬP, XUẤT VÀ GIAO DỊCH` | Tệp sai giữ workspace, xuất gồm thay đổi chưa lưu, Gộp/Thay thế có tổng kết và mở được chương trình. Kiểm tra ID, thống kê hai nhánh, nhập lặp, lỗi ghi, tải lại trang, đóng tab và Top 20 sau khi chuyển dữ liệu. |
| Lỗi chạy trong trình duyệt | 14, `LỖI CONSOLE / RUNTIME`, cuối nhật ký | Kiểm tra các lỗi runtime và console được thu trong suốt lượt chạy. |

## Random Question Engine 2.0

`node --test tests/random-engine.test.js` chạy các ca seed, tham chiếu vòng, danh sách biểu thức, giới hạn 300 lần thử, đáp án nhiễu, sai số, sáu loại câu và cô lập ngữ cảnh tính điểm. Mục 26 của E2E kiểm tra form thật bằng chuột và cảm ứng, đọc lại cấu hình từ JSON, chấm câu Cloze, chạy lại cùng mã phiên Ghost, kiểm tra số đáp án nhiễu ở lô 10/50/100 đề, xuất/nhập bản chụp qua IndexedDB, mở lịch sử sau sửa mẫu và dừng Player khi sinh đề lỗi. Ảnh `random-v2-desktop.png` và `random-v2-mobile.png` nằm trong thư mục screenshots của lượt chạy.

Để tái hiện một phiên bản, sao chép seed của câu từ bản xem thử hoặc lịch sử vào ô **Seed cố định**, dùng cùng phiên bản mẫu và cùng dữ liệu setup. Với thi đấu đồng bộ trên hai máy, mở cùng tệp dự án và nhập cùng **Mã phiên chung** tại Ghost Arena.

## Các ca nên thử bằng tay

Chọn dòng tương ứng với phần vừa sửa. Với kiểm tra ghi đè dữ liệu, dùng hồ sơ trình duyệt thử riêng và tệp mẫu.

| Luồng | Thao tác và kết quả cần quan sát |
| --- | --- |
| Bảng công cụ desktop | Ở chiều rộng 1024 và 1440 px, chọn **Câu hỏi**, cuộn danh sách rồi thu gọn bằng nút ở góc trên trái vùng làm việc. Dùng Enter hoặc Space mở lại và đối chiếu vị trí cuộn. Thử lại ở tab **Code**, kéo một khối vào canvas sát nút, sau đó pan và zoom. Nút phải đứng yên và có thể tiếp cận bằng Tab. |
| Trắc nghiệm và sắp xếp | Thử cả một và nhiều đáp án đúng sau khi xáo trộn. Với sắp xếp, kéo hàng qua nhiều vị trí, nộp thứ tự sai và kiểm tra hiệu ứng đưa về đáp án đúng với tùy chọn giảm chuyển động. |
| Matching | Mở lại Editor lần hai, sửa chữ và đổi kích thước cửa sổ để kiểm tra dây SVG bám đúng nút. Trong Player, bấm và kéo theo cả hai chiều, nối một ô với nhiều ô, gỡ một cặp rồi nộp. Dây đúng, sai và còn thiếu phải phân biệt được sau khi nộp. |
| Cloze và Dropdown | Thêm, xóa và để trống ô giữa hai placeholder rồi lưu và mở lại. Thử nhiều đáp án Cloze hợp lệ, chữ hoa/thường, khoảng trắng và nộp toàn ô trống. Với Dropdown, đối chiếu danh sách và đáp án riêng của từng ô. |
| Hotspot | Đặt tên vùng và thử các tổ hợp hình tròn/chữ nhật trên ảnh ngang và dọc. So sánh phần giao khi trùng hẳn, giao một phần hoặc không giao, nhất là góc hộp bao hình tròn. |
| Số liệu ngẫu nhiên và khối lệnh | Tạo biến có ràng buộc, xem thử, hủy rồi mở lại. Chạy đề có cả biến và placeholder số của Cloze. Kiểm tra điểm và lời nhắn sau khi lưu, xuất và nhập lại. |
| Tệp dự án và bản sao lưu | Mở **Sao lưu / Nhập dữ liệu** từ **Tệp** trên máy tính và từ **⋯** trên điện thoại. Thử cuộn menu khi xoay ngang. Chọn nhầm loại tệp ở cả hai nút nhập. Sửa một câu rồi xuất JSON/ZIP trước khi nhấn Lưu, Gộp lại hai lần, Thay thế và bấm **Mở quiz vừa nhập**. Thử cả hủy và xác nhận khi có chỉnh sửa chưa lưu. Với bản chỉ có lịch sử, kiểm tra thông báo về nội dung câu hỏi. |
| Điện thoại vật lý | Ghi tên thiết bị, hệ điều hành, trình duyệt và hướng màn hình. Kiểm tra danh sách **Thiết kế**, sửa câu khi bàn phím ảo mở, hủy/lưu, chạm đặt khối lệnh, xem trước và hoàn thành ván. Xoay màn hình, nhập/xuất tệp qua bộ chọn tệp của máy và mở lại để đối chiếu câu hỏi. Trên màn hình cảm ứng rộng đang hiển thị workspace PC, thử một ngón kéo khối và hai ngón pan/zoom. |

Mô phỏng CDP kiểm tra các kích thước 390×844 và 844×390. Ca chuyển dữ liệu trong mục 25 dùng hai origin trên cùng máy. Các ca quota mô phỏng lỗi ghi trong giao dịch IndexedDB thật. Khi báo kết quả kiểm tra thực tế, ghi rõ thiết bị, trình duyệt, chế độ lưu trữ và nguồn tệp đã dùng.
## Bảng ký hiệu và ngắt dòng tiếng Việt

Trong menu Setting trên PC hoặc ⋯ trên điện thoại, chọn môn mặc định. Trong form soạn câu hoặc câu Điền từ khi chơi, đặt con trỏ vào ô cần nhập rồi mở **Ký hiệu**. Bấm nhiều ký hiệu để chèn liên tiếp. Có thể chọn môn khác trong bảng. Mỗi lượt chơi mới bắt đầu lại từ môn mặc định. Tệp cũ dùng Toán học. Bảng dùng Unicode và phông đi kèm trong thư mục `fonts/`.

Chạy `node tests/e2e-cdp.js` để kiểm tra chèn vào ô trống thứ hai bằng chuột và cảm ứng mô phỏng, phông cục bộ và ngắt dòng nguyên tiếng. Khi thử trên điện thoại thật, mở bàn phím ảo, chọn một đoạn trong ô, chèn `₄` và `²⁻`, xoay máy rồi nộp bài. Kiểm tra thêm các dấu trên và dưới trong `x̄`, `p̂`, `SO₄²⁻` ở bản xem trước và lịch sử.
