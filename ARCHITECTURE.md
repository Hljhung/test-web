# Kiến trúc Scratch Quiz Builder 3.9

## Điểm vào và thứ tự nạp

Dự án chạy trực tiếp từ `index.html` bằng HTML, CSS và JavaScript thuần. Các tệp JS là classic script dùng chung phạm vi toàn cục. Khi thêm module, kiểm tra vị trí của nó trong danh sách thẻ `<script>`, đặc biệt khi module đọc biến hoặc đăng ký sự kiện ngay lúc nạp. [Điểm vào ứng dụng](index.html)

- JS bắt đầu với `utils.js`, `ghost-profiles.js`, `ghost-storage.js`, rồi đến `touch.js`, schema câu hỏi, engine số liệu ngẫu nhiên và state. Các module workspace, render, editor và coding theo sau.
- Cuối danh sách là `player.js` → `ghost-arena.js` → `bots.js` → `app.js` → sáu module mobile. `init()` thiết lập giao diện và sự kiện sau khi DOM sẵn sàng. [Khởi tạo ứng dụng](js/app/app.js)
- CSS theo thứ tự `base.css` → `blocks.css` → `editor.css` → `player.css` → `components.css` → `coding.css` → `responsive.css` → `mobile.css`. Hai tệp cuối lần lượt điều chỉnh bố cục theo kích thước màn hình và định dạng giao diện mobile chuyên biệt. [Kiểu responsive](css/responsive.css) · [Kiểu mobile](css/mobile.css)

## Tra cứu theo công việc

| Khi sửa | Nơi bắt đầu và điểm nối |
| --- | --- |
| Kiểu câu hỏi, giá trị mặc định, dữ liệu dự án cũ | `BLOCK_TYPES` khai báo kiểu. `migrateLegacyBlock()` nâng cấp khối nhập từ tệp. `normalizeBlockData()` chuẩn hóa dữ liệu theo kiểu. [Schema](js/core/block-types.js) |
| Kéo thả, thêm/xóa khối, thứ tự câu | `createBlock()` và `removeBlock()` quản lý cả `blocks[]` lẫn DOM. Đổi tọa độ, mức zoom hoặc cử chỉ ở lớp hình học và tương tác. [Quản lý khối](js/workspace/block-manager.js) · [Hình học](js/workspace/geometry.js) · [Chuột và cảm ứng](js/workspace/interactions.js) |
| Xem trước, cấu hình và lưu câu hỏi | Builder dựng lại sân khấu qua `refreshStageAndProperties()`. Desktop và mobile cùng gọi `renderEditorFormInto(block, target)` và `collectEditorData(block, scope)`. Dùng đúng vùng form khi lấy dữ liệu. [Render](js/ui/render.js) · [Editor](js/ui/editor.js) |
| Biến ngẫu nhiên, điều kiện và đáp án tự sinh | `buildRandomForm()` và `collectRandomSettings()` xử lý form. `QuizRandom` sinh giá trị, tính biểu thức và tạo lựa chọn. [Form](js/ui/random-editor.js) · [Bộ tính và sinh số liệu](js/core/random-vars.js) |
| Khối lệnh và chạy thử chương trình | `QuizCoding` quản lý cấu trúc chương trình và thực thi. `QuizCodingUI` dựng vùng soạn khối, xử lý thao tác kéo hoặc chạm. [Engine](js/coding/coding-engine.js) · [Giao diện lập trình](js/coding/coding-ui.js) |
| Dựng câu, đồng hồ, nộp bài, tính điểm | Đi theo `startQuiz()` → `showQuestion()` → `buildQuestionCard()` → `buildAnswerArea()`. Lần theo hàm đang được gọi nếu gặp nhiều phiên bản hàm dựng cùng một loại câu. [Player](js/player/player.js) |
| Menu Tệp, tên dự án, lưu và nhập workspace | `handleFileAction()` điều phối menu. `serializeProject()` và `deserializeProject()` nối dữ liệu đã lưu với Builder. [Ứng dụng](js/app/app.js) |
| Danh sách, form, lập trình hoặc chạy thử trên điện thoại | Lớp mobile cung cấp giao diện và chuyển thao tác tới logic chung. [Danh sách và bảng chọn](js/mobile/mobile-list.js) · [Form](js/mobile/mobile-editor.js) · [Khối lệnh](js/mobile/mobile-coding.js) · [Player mobile](js/mobile/mobile-player.js) |
| Ghost, lịch sử ván chơi, Top 20 và sao lưu | Hồ sơ Ghost chứa đặc tính và logic thời gian. Arena tạo kế hoạch chơi và cung cấp hộp thoại. Kho Ghost quản lý phiên bản, giao dịch và định dạng sao lưu. [Hồ sơ](js/ghost/ghost-profiles.js) · [Arena](js/ghost/ghost-arena.js) · [Kho dữ liệu](js/ghost/ghost-storage.js) |

## Từ Builder đến Player

1. **Soạn câu.** `blocks[]` là danh sách câu hỏi của cả hai giao diện. Mỗi phần tử có `id`, `type`, `x`, `y`, `data` và `el`. `el` là nút DOM của Builder. Dự án JSON chỉ ghi dữ liệu thuần cùng tọa độ và định danh. [State](js/core/state.js) · [Tuần tự hóa](js/app/app.js)
2. **Lưu cấu hình câu.** `collectEditorData()` thu thập dữ liệu, chuẩn hóa và gọi `bumpQuestionVersionIfChanged()`. ID câu và ID đáp án kết nối nội dung với lịch sử Ghost. Khi đổi form cần giữ các ID hiện có cho cùng đối tượng. [Editor](js/ui/editor.js) · [Định danh và phiên bản](js/ghost/ghost-storage.js)
3. **Chạy một lượt.** `QuizCoding.prepareRuntimeBlock()` sao chép `block.data`, tạo ngữ cảnh, chạy stack `setup` rồi áp dụng kết quả lên bản sao. Các biến `randomVars` sinh theo thứ tự khai báo và `randomCondition` giới hạn tổ hợp hợp lệ. Engine thay biến hoặc biểu thức trong mẫu và bảo toàn dấu `{{1}}` dành cho ô trống. `autoAnswer` dùng cho trắc nghiệm. [Engine](js/coding/coding-engine.js) · [Số liệu ngẫu nhiên](js/core/random-vars.js)
Ở bản Random Engine 2.0, `prepareRuntimeBlock(block, state)` nhận `attemptSeed`, `sessionSeed` hoặc `seed` để phát lại một câu. Seed cố định lấy từ `data.randomSeed.value`. Chế độ `shared-session` ghép mã phiên với ID câu và đặt biến Điểm ban đầu của setup bằng 0 để người chơi có điểm khác nhau vẫn nhận cùng đề. Khi chấm, mỗi người dùng thời gian nộp và điểm của mình. Dự án thiếu cấu hình dùng seed mới mỗi lượt. PRNG phiên bản 1 dùng hàm băm FNV-1a và Mulberry32 hiện có của Ghost Arena.

Câu hợp lệ mang `seed`, `algorithmVersion`, `templateVersion`, `randomValues`, `answerOrder` và `snapshot`. Các biểu thức placeholder giống nhau dùng chung kết quả trong một câu. Player giữ câu trong `playOrder`. Điểm hiển thị trên đồng hồ và điểm Ghost được tính với bản sao biến và trạng thái PRNG. Khi sinh thất bại, Player hiển thị lỗi và cho trở về Builder.

4. **Nộp bài.** Player chốt thời gian nộp, tính điểm và chạy logic `correct` hoặc `wrong` của câu. Khi đấu Ghost, thời điểm nộp của người chơi được chốt trước lúc hiển thị kết quả đồng bộ. Việc chấm Ghost dùng bản sao ngữ cảnh để điểm và thời gian của từng người độc lập. [Player](js/player/player.js) · [Điều phối người chơi giả](js/player/bots.js)

## Soạn và xem thử đề ngẫu nhiên

Trong mục **Số liệu ngẫu nhiên**, khai báo biến theo thứ tự sử dụng. Range nhận biểu thức ở hai cận và bước. Formula đọc các biến trước đó. List nhận giá trị chữ và số. Bật **Tính các mục bắt đầu bằng =** để dùng công thức. Khi đó một mục bắt đầu bằng dấu `=` sẽ được tính, ví dụ `=a, =round(a/2, 0)`. Cú pháp điều kiện hỗ trợ `AND`, `OR`, `NOT` và các từ tiếng Việt tương ứng. Hết 300 lần thử sẽ trả lỗi. Tắt công tắc giữ lại cấu hình để có thể bật lại.

Trắc nghiệm nhận đáp án đúng ở `autoAnswer.expr`. Nhiễu có thể dùng riêng các công thức hoặc tự bù theo số bước lệch. Khi giới hạn hai chữ số thập phân, mỗi bước lệch là 0,01. Lựa chọn phải khác nhau sau làm tròn và đủ số lượng người soạn yêu cầu. Cloze có thể dùng `numericTolerance` cho đáp án số với sai số tuyệt đối, phần trăm tương đối hoặc số chữ số làm tròn. Các đáp án chữ vẫn được so sau khi cắt khoảng trắng và chuyển về chữ thường.

Form PC và mobile cùng gọi engine trên bản sao dữ liệu đang nhập. Kiểm thử hàng loạt đếm đề thành công, đề lỗi, số bộ biến lặp sau lần xuất hiện đầu, số lần loại bộ biến trên tổng lần thử và số đáp án nhiễu hợp lệ trên số yêu cầu. Seed cố định cố ý lặp lại cùng một đề. Mở từng kết quả để xem seed, biến, đáp án hoặc lỗi.

## Sáu loại câu hỏi

| Kiểu trong JSON | Hành vi cần giữ khi thay đổi |
| --- | --- |
| `multiple-choice` | Mỗi lựa chọn có nội dung và cờ `correct`. Số đáp án đúng quyết định chế độ chọn một hoặc nhiều. `shuffleOptions` xáo thứ tự hiển thị và giữ ánh xạ về đáp án gốc. `multi-answer` là bí danh ẩn của dự án cũ. |
| `ordering` | `items[]` của tác giả là thứ tự đúng. Player xáo bản sao, kéo hàng trong hệ tọa độ viewport với phần tử giữ chỗ. Khi trả lời sai, hoạt ảnh Bubble Sort trình bày thứ tự đúng. |
| `matching` | `pairs[].id` xác định khái niệm, `explanations[]` chứa các liên kết đúng. `explanationsAll` cấp dữ liệu cho cột phải. Lựa chọn khi chơi nằm trong `answers` dưới dạng cặp `[idKháiNiệm, nộiDungGiảiThích]`. Hỗ trợ nhiều-nhiều và dữ liệu liên kết cũ dạng object. |
| `cloze` | Nội dung form được lưu vào cả `question` và `paragraph`. `{{N}}` trỏ đến `blanks[N - 1]`, kể cả khi dòng đáp án trước đó rỗng. Player so khớp với từng chuỗi trong `answers[]` sau khi bỏ khoảng trắng hai đầu và chuyển về chữ thường. Gợi ý sau nộp hiển thị được nhiều đáp án. |
| `dropdown` | Mỗi phần tử `blanks[]` có `options` và `correct` riêng, được đặt vào `{{N}}` tương ứng. Editor dùng chung nội dung câu và đoạn văn như Cloze. Chuẩn hóa dữ liệu dự án cũ trước khi dựng lựa chọn hoặc xem trước. |
| `hotspot` | `regions[]` lưu `x`, `y`, `w`, `h` theo phần trăm ảnh cùng `shape` và `label`. Player so vùng người chơi với vùng đáp án bằng diện tích giao thực của hình tròn/chữ nhật và ngưỡng `matchThreshold`. Sau nộp, màu vàng, đỏ và xanh lần lượt biểu thị đáp án, vùng người chơi và phần giao. |

Riêng **Matching**, Editor có nút thêm liên kết ở mỗi khái niệm. Player dùng một điểm neo mỗi ô, cho phép nhiều dây chung điểm neo và so sánh hai tập cặp khi chấm. Bấm hai đầu để bật/tắt một cặp, kéo để thêm cặp, bấm nút phải đang nối khi chưa chọn khái niệm để gỡ các dây tới nút đó. Dây đúng, sai và còn thiếu lần lượt màu xanh, đỏ và vàng sau khi nộp. Khi sửa tọa độ, dùng các hàm SVG chung để chuyển điểm viewport sang hệ tọa độ của overlay, kể cả khi preview hoặc modal đang scale. [Hình học và thao tác cặp nối](js/core/utils.js) · [Editor](js/ui/editor.js) · [Player](js/player/player.js)

## Giao diện điện thoại và cảm ứng

- `isMobileView()` chọn giao diện mobile ở bề rộng ≤ 1000 px. Khi quay lại desktop, `updateMobileShellVisibility()` đóng lớp phủ mobile và gọi `syncWorkspaceDomWithBlocks()` để đồng bộ các khối đã thêm hoặc xóa. [Khung mobile](js/mobile/mobile-ui.js) · [Đồng bộ canvas](js/workspace/block-manager.js)
- Điện thoại dùng form cấu hình trong vùng riêng, thư viện khối trong bảng chọn và Player chung. Hành động Lưu/Hủy, nội dung xem trước và điểm số phải tương ứng giữa hai cách mở cùng một câu. [Editor mobile](js/mobile/mobile-editor.js) · [Khối lệnh mobile](js/mobile/mobile-coding.js) · [Xem trước](js/mobile/mobile-player.js)
- Trong workspace cảm ứng, một ngón kéo khối hoặc pan nền, hai ngón pan và zoom quanh tâm chạm. Khi sửa bộ điều khiển, giữ xử lý di chuyển/kết thúc trên `document` để tiếp tục nhận sự kiện khi ngón tay rời khối. CSS của Player phải cho phép `#player-view` hiển thị trên lớp mobile khi chạy thử. [Tiện ích cảm ứng](js/core/touch.js) · [Cử chỉ workspace](js/workspace/interactions.js) · [Bố cục](css/responsive.css)

## Lưu, nhập và sao lưu

Có hai dạng dữ liệu mà người dùng có thể chọn tại giao diện. `identifyQuizImport()` nhận diện kiểu tệp. Tệp nhận diện là bản sao lưu còn phải qua kiểm tra schema và quan hệ tham chiếu. [Nhận diện định dạng](js/app/app.js) · [Kiểm tra bản sao lưu](js/ghost/ghost-storage.js)

| Dữ liệu | Luồng thực thi |
| --- | --- |
| **JSON dự án**, có `blocks[]`, thường kèm `quizId`, `title`, `settings` | Tệp → Nhập dự án gọi `deserializeProject()`. Hàm chuẩn hóa dữ liệu cũ, dựng và kiểm tra đủ khối trước khi thay workspace. Tệp hỏng giữ nội dung đang mở. Chọn JSON dự án ở Ghost Arena sẽ hiện nút mở dự án đó. |
| **Bản sao lưu Ghost Arena**, JSON có `schemaVersion` và `data`, hoặc ZIP chứa `data.json` và media | Tệp → Sao lưu / Nhập dữ liệu (trên điện thoại là ⋯ → Sao lưu / Nhập dữ liệu) và nút Dữ liệu & Sao lưu trong Ghost Arena cùng mở một hộp thoại. Hộp thoại giải gói ZIP nếu cần, gọi `QuizGhostDB.previewImportBundle()`, rồi `importFullBundle()` khi xác nhận. |

**Lưu vào trình duyệt.** `saveProjectToStorage()` ghi JSON dự án vào `localStorage`, sau đó chờ `QuizGhostDB.saveQuizSnapshot()` ghi quiz và phiên bản vào IndexedDB. Đây là hai thao tác nối tiếp. Nếu bước IndexedDB lỗi, bản JSON có thể đã ghi và giao diện cần báo lỗi lưu. Mobile lên lịch qua `scheduleAutoSave()`. Trạng thái “Đã lưu” phụ thuộc kết quả của `await saveProjectToStorage(false)`. [Lưu dự án](js/app/app.js) · [Tự lưu trên điện thoại](js/mobile/mobile-store.js)

**Xuất từ giao diện.** `downloadGhostBackup()` chờ ghi snapshot của workspace đang có nội dung hoặc chỉnh sửa rồi mới gọi `QuizGhostDB.exportFullBundle()` và tạo tệp tải xuống. Gọi riêng `exportFullBundle()` chỉ đọc các store tại thời điểm giao dịch. ZIP của ứng dụng dùng phương thức STORE và kiểm tra CRC khi đọc. [Nút xuất và xử lý kết quả](js/ghost/ghost-arena.js) · [Đọc kho và đóng gói](js/ghost/ghost-storage.js)

**Gộp và Thay thế.** `importFullBundle()` dùng `ghostChangeStores()` để áp dụng các thao tác xóa và ghi của lần nhập. `ghostTransaction()` đọc trạng thái hiện có và thực hiện các thay đổi trong cùng giao dịch IndexedDB, trả kết quả tại `oncomplete`. Gộp có thể dùng tham chiếu đã có ở máy đích. Thay thế yêu cầu gói tự đủ tham chiếu vì toàn bộ dữ liệu Ghost sẽ được thay trong giao dịch. Cả hai dựng lại Top 20. Khi IndexedDB không khả dụng và ứng dụng dùng bộ nhớ tạm, hộp thoại dữ liệu cảnh báo dữ liệu chỉ tồn tại trong phiên. [Kiểm tra và ghi giao dịch](js/ghost/ghost-storage.js) · [Trạng thái trên giao diện](js/ghost/ghost-arena.js)

**Mở sau nhập.** Kết quả nhập cho biết số quiz, câu hỏi, ván chơi và các bộ có thể mở. Nút **Mở quiz vừa nhập** kiểm tra chỉnh sửa chưa lưu, rồi gọi `QuizGhostDB.openRestoredQuiz()` để đưa nội dung vào Builder. Bản sao cũ chỉ có lịch sử và thiếu `blocks[]` ở cả quiz lẫn các phiên bản sẽ hiện lý do thiếu câu hỏi. [Giao diện khôi phục](js/ghost/ghost-arena.js) · [Tìm nội dung đã lưu](js/ghost/ghost-storage.js)

## Ghost Arena và Top 20

- `GHOST_ROSTER` chứa 20 hồ sơ. `GhostArena.prepareMatch()` chọn lịch sử người thật tương thích, dùng `createGhostRng(seed)` để lập kế hoạch và mô phỏng khi thiếu dữ liệu. Chế độ Replay giữ thời gian của bản ghi tương thích. Mix có thể hoán đổi bản ghi giữa các Ghost của cùng câu. [Hồ sơ và thời gian](js/ghost/ghost-profiles.js) · [Lập kế hoạch](js/ghost/ghost-arena.js)
- `computeQuizRevisionInfo()` tạo `scoringSignature` từ cấu hình chấm và chữ ký câu được sắp theo ID. Đổi thứ tự câu trong cùng bộ vẫn sử dụng được bảng xếp hạng tương thích. `getBestSessionsForQuizMatch()` còn tìm lịch sử theo câu để dùng lại phần tương thích sau khi thêm hoặc sửa câu. [Phiên bản và truy vấn lịch sử](js/ghost/ghost-storage.js)
- Bảy store là `quizzes`, `quizRevisions`, `sessions`, `answerEvents`, `leaderboards`, `statistics` và `ghostSettings`. `recordHumanSession()` ghi lượt hoàn thành của người thật. Top 20 theo cặp `quizId` và `scoringSignature` ưu tiên tỉ lệ điểm, rồi độ chính xác, thời gian làm và thời điểm kết thúc. Player hiện thành tích sau khi ghi thành công. [Kho Ghost](js/ghost/ghost-storage.js) · [Kết quả ván](js/player/player.js)
- Gộp hai bản sao dùng ID ván và ID sự kiện để nhận diện bản trùng. Khi có xung đột định danh, mã nhập ánh xạ lại các tham chiếu liên quan. `sessionDeltas` lưu đóng góp thống kê theo ID ván để hai nhánh có thể cộng phần phát sinh riêng. Bản cũ có thể chỉ chứa bộ đếm theo nguồn và danh sách ID giới hạn. [Gộp và thống kê](js/ghost/ghost-storage.js)

**Lịch sử đề.** Trong Ghost Arena, nhập **Mã phiên chung** để chia sẻ đề cho các câu ở chế độ chung phiên. Nút **Lịch sử đề** đọc bản chụp trong `answerEvents[].runtimeSnapshot` của quiz, kể cả khi mẫu đã đổi phiên bản. Bản chụp chứa dữ liệu hiển thị, ảnh, khóa đáp án, thứ tự lựa chọn và biến ngay sau setup. Sự kiện giữ riêng câu trả lời, thời gian nộp và số điểm. JSON/ZIP và IndexedDB bảo toàn các trường bổ sung. Bản cũ thiếu snapshot vẫn dùng được cho Top 20 và được ghi rõ khi xem lịch sử.

Cách chạy và chọn ca kiểm thử theo bề mặt thay đổi nằm trong [Hướng dẫn kiểm thử](TESTING_GUIDE.md). Các giới hạn đã biết và kết quả của bản phát hành nằm trong [Trạng thái dự án](PROJECT_STATE.md).
