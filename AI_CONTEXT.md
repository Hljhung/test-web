# Hướng dẫn tra cứu mã nguồn Quiz Studio 3.9

Đọc quy ước làm việc tại [AGENTS.md](AGENTS.md). Chọn hàng tương ứng với yêu cầu dưới đây để tìm điểm vào, lần theo nơi gọi hàm và chọn ca hồi quy. [Kiến trúc](ARCHITECTURE.md) mô tả luồng dữ liệu giữa các module. [Hướng dẫn kiểm thử](TESTING_GUIDE.md) có lệnh chạy, [trạng thái dự án](PROJECT_STATE.md) có kết quả đã xác minh.

## Tìm đúng nơi sửa

Các mục E2E trong bảng là tên hoặc số nhóm bên trong `tests/e2e-cdp.js`. Có thể tìm bằng `rg -n` khi chẩn đoán hoặc mở rộng ca kiểm thử.

| Khi thay đổi | Mở mã từ đâu | Hành vi cần giữ | Mục E2E liên quan |
| --- | --- | --- | --- |
| Tạo khối, thứ tự câu, pan hoặc zoom | `js/workspace/block-manager.js` có `createBlock`, `sortBlocksByPosition` và `syncWorkspaceDomWithBlocks`. Hình học ở `js/workspace/geometry.js`, thao tác ở `js/workspace/interactions.js` | `blocks[]` và các phần tử trên canvas phải khớp sau thao tác thêm, xóa, di chuyển hoặc chuyển thiết bị. Tách cử chỉ kéo khối khỏi pan nền | 2, 3, 10–12, mục “GIAO DIỆN ĐIỆN THOẠI & CẢM ỨNG”, 24 |
| Thêm trường cấu hình hoặc sửa bản xem trước | `BLOCK_TYPES` trong `js/core/block-types.js` → `renderEditorFormInto` và `collectEditorData` trong `js/ui/editor.js` → `renderBlock` và `renderStage` trong `js/ui/render.js` | Theo trường từ giá trị mặc định đến lưu, mở lại và sử dụng trong Player. Form PC dùng chung với mobile. Bản xem trước sân khấu chỉ để đọc | 3b, 13, 13c, 21 và nhóm theo loại câu bên dưới |
| Sửa giao diện hoặc thao tác trên điện thoại | `isMobileView` trong `js/mobile/mobile-ui.js` → danh sách, form, lập trình hoặc xem trước trong `js/mobile/`. `setupTouchSupport` xử lý cử chỉ canvas. Kiểu responsive dùng chung ở `css/responsive.css`, lớp mobile ở `css/mobile.css` | Ngưỡng mobile là ≤ 1000 px. Tái sử dụng dữ liệu, form và Player chung. Kiểm tra cả hai chiều màn hình và việc chuyển về PC | Mục “GIAO DIỆN ĐIỆN THOẠI & CẢM ỨNG”, 21, 24 |
| Thêm khối lệnh, biến hoặc đáp án ngẫu nhiên | `js/coding/coding-engine.js` xử lý chương trình. `js/coding/coding-ui.js` và `js/mobile/mobile-coding.js` dựng giao diện. Cấu hình số liệu nằm trong `js/ui/random-editor.js`, sinh biến và tính biểu thức ở `js/core/random-vars.js` | `QuizCoding.prepareRuntimeBlock` tạo bản dùng cho lượt chơi. Giữ nguyên nội dung mẫu trong Builder. Dùng bộ tính biểu thức của `QuizRandom` và giữ ký hiệu ô trống `{{N}}` của Cloze/Dropdown | 4–7, 9b, 13, 22 |
| Sửa chấm điểm, đồng hồ, phản hồi hoặc Ghost | `startQuiz`, `showQuestion`, `applyQuestionResult` và `showResultScreen` trong `js/player/player.js`. Kế hoạch trận ở `GhostArena.prepareMatch` trong `js/ghost/ghost-arena.js`, hồ sơ ở `js/ghost/ghost-profiles.js`, điều phối lượt Ghost ở `js/player/bots.js` | Dùng thời điểm nộp để tính điểm. Trong trận đồng bộ, giữ kín đáp án khi còn chờ Ghost. Cùng seed và cùng đầu vào phải tái tạo được kế hoạch | 7b, 8–8d, 22–24 |
| Sửa menu Tệp, lưu dự án hoặc tự lưu mobile | `handleFileAction`, `identifyQuizImport`, `serializeProject`, `deserializeProject` và `saveProjectToStorage` trong `js/app/app.js`. Trạng thái tự lưu ở `js/mobile/mobile-store.js` | JSON dự án mở lên workspace. Xác nhận đã nhập sau khi dựng đủ khối, giữ dự án đang mở khi tệp lỗi. Chờ thao tác lưu hoàn tất trước khi hiển thị “Đã lưu” trên mobile | 13, 13c, 21g, 25 |
| Sửa sao lưu JSON/ZIP, gộp, khôi phục hoặc Top 20 | `downloadGhostBackup` và `openGhostDataModal` trong `js/ghost/ghost-arena.js` → `QuizGhostDB` trong `js/ghost/ghost-storage.js` | Bản xuất phải có nội dung workspace mới nhất. Kiểm tra schema và tham chiếu trước khi ghi. Merge/Replace dùng giao dịch nguyên tử. Chỉ ghi thành tích người thật. Sau nhập, người dùng có thể mở quiz từ phần tổng kết | 23–25 |

Luồng Random Engine 2.0 đi từ `buildRandomForm` qua `prepareRuntimeBlock`, `ensureRuntimeQuestion` rồi đến `playerAnswerEvents[].runtimeSnapshot`. Khi kiểm tra seed, đáp án nhiễu, sai số hay lịch sử đề, chạy thêm `node --test tests/random-engine.test.js` và mục 26 của E2E.

## Sáu loại câu hỏi

Bắt đầu từ `buildAnswerArea` trong `js/player/player.js` để biết hàm nào thực sự được gọi. Với các hàm có nhiều phiên bản, theo lời gọi tới phần triển khai đang chạy. Khi đổi dữ liệu câu hỏi, đối chiếu với `normalizeBlockData` trong `js/core/block-types.js` và cách `QuizCoding.applyToData` xử lý bản dùng cho Player.

| Loại và nơi dựng đáp án | Điều cần kiểm tra khi sửa | Mục E2E |
| --- | --- | --- |
| Trắc nghiệm · `multiple-choice` · `buildChoiceArea` | Một đáp án đúng cho phép bấm để nộp ngay. Nhiều đáp án đúng có nút nộp. `shuffleOptions` giữ ánh xạ tới đáp án gốc. Tệp cũ có thể chứa loại `multi-answer` | 3c, 8, 9c, 13c |
| Sắp xếp · `ordering` · `buildOrderingArea` | Thứ tự gốc nằm trong `items`. Kiểm tra kéo thả, vị trí khe thả và thứ tự hiển thị sau khi chấm | 16 |
| Nối ô · `matching` · `buildMatchingAreaV3` | Giữ ID khái niệm và quan hệ nhiều-nhiều. `matchingAddLink` thêm cặp, `matchConnectorPoints` đổi tọa độ sang hệ SVG. Hai hàm ở `js/core/utils.js`. Kiểm tra cả Editor và Player | 17–17h |
| Điền từ · `cloze` · `buildClozeAreaV3` | Giữ vị trí `{{N}}` và mọi đáp án trong `blanks[].answers` khi tạo bản runtime và khi đọc dữ liệu cũ | 9b, 18, 22 |
| Chọn từ · `dropdown` · `buildDropdownAreaV3` | Mỗi ô có `options` và `correct` riêng. Kiểm tra khi Dropdown là câu đầu tiên và khi mở dự án cũ | 19, 22, 24 |
| Chọn vùng ảnh · `hotspot` · `buildHotspotAreaV3` | Giữ nhãn, hình dạng và tọa độ phần trăm trong `regions`. Chấm theo diện tích giao thực của hình chữ nhật và hình tròn | 20 |

<a id="chan-doan"></a>

## Lần theo lỗi từ giao diện

**Nhập JSON.** Ở menu Tệp, theo `handleImportFile` → `identifyQuizImport` → `deserializeProject`. Ở Ghost Arena, theo `openGhostDataModal` → `QuizGhostDB.previewImportBundle` → `importFullBundle`. Sau khi ghi thành công, nút **Mở quiz vừa nhập** gọi `openRestoredQuiz`. So sánh số câu ở phần tổng kết, số khối trên workspace và dữ liệu trong kho. Mục 25 thử cả trường hợp chọn nhầm tệp, lỗi ghi và nhập lặp. [Menu Tệp](js/app/app.js) · [Hộp thoại Ghost](js/ghost/ghost-arena.js) · [Kho dữ liệu](js/ghost/ghost-storage.js)

**Nối ô trên điện thoại.** Nếu lỗi xảy ra khi *soạn*, bắt đầu ở `renderMobileEditorForm`: hàm này dựng form chung qua `renderEditorFormInto`. Theo tiếp `buildMatchingEditor` để xem dây và điểm neo, hoặc `saveMobileEditor` → `collectEditorData` nếu liên kết mất sau khi lưu. Nếu lỗi xảy ra khi *chơi*, bắt đầu ở `buildMatchingAreaV3`. Thử hai khái niệm cùng nối tới một đáp án, gỡ một cặp và kiểm tra cặp còn lại. Đối chiếu các mục 17–17h và 21. [Form mobile](js/mobile/mobile-editor.js) · [Editor chung](js/ui/editor.js) · [Player](js/player/player.js)

**Chấm điểm.** `applyQuestionResult` ghi thời gian còn lại tại lúc nộp. `finalizeQuestionRound` dùng giá trị đã chốt để tính điểm sau khi lượt chơi đủ điều kiện hiển thị kết quả. Khi có đồng hồ hoặc đang đấu Ghost đồng bộ, theo `GhostArena.scoreParticipant`. Với câu đúng ở nhánh còn lại, theo `QuizCoding.award`. Đối chiếu điểm khi nộp và điểm hiển thị sau khi chờ Ghost ở các mục 7b, 8 và 23. [Luồng nộp bài](js/player/player.js) · [Chấm điểm Ghost](js/ghost/ghost-arena.js) · [Công thức khối lệnh](js/coding/coding-engine.js)

## Dữ liệu Dropdown cũ

**Đáp án Dropdown đúng trong Editor nhưng bị chấm sai.** So sánh `blanks` ngay sau `collectEditorData`, trên `data` của khối do `QuizCoding.prepareRuntimeBlock` trả về và lúc `buildDropdownAreaV3` dựng từng ô. Với tệp dự án cũ, kiểm tra thêm `migrateLegacyBlock` rồi `normalizeDropdown`. Khi lưu form, `collectEditorData` gọi `migrateBlockData` để chuẩn hóa dữ liệu theo loại câu. Dùng ca 19 cho câu tĩnh và ca 22 khi đáp án có biến.
