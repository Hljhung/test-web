# Trạng thái dự án

**Dự án:** Scratch Quiz Builder  
**Cập nhật:** 02-12-2026

## Tổng quan

Ứng dụng trình duyệt thuần HTML5, CSS3 và Vanilla JavaScript. Builder hiện hỗ
trợ tạo khối câu hỏi, chỉnh sửa nội dung, lưu/khôi phục dự án và chạy quiz ở
Player View. Các loại câu hỏi gồm trắc nghiệm, sắp xếp, nối ô, chọn vùng ảnh,
điền từ và chọn từ trong danh sách.

Từ **bản 2.7**, ứng dụng đã hỗ trợ đầy đủ **giao diện điện thoại và máy tính
bảng** ở cả hai chế độ **xoay dọc** lẫn **xoay ngang**, kèm bộ cử chỉ cảm ứng
riêng cho vùng làm việc.

Từ **bản 2.8**, ứng dụng có thêm một **lớp giao diện điện thoại chuyên biệt**
(thay vì chỉ thu nhỏ bố cục PC): danh sách câu hỏi dọc, Bottom Sheet, trang cấu
hình toàn màn hình, màn hình lập trình khối riêng và màn hình xem trước/chạy
thử. Lớp này **dùng chung dữ liệu và logic với PC** — cùng `blocks[]`, cùng
form cấu hình, cùng engine khối lệnh, cùng Player, cùng bộ chấm điểm và timer.

Từ **bản 2.9**, mỗi câu hỏi có thể **random số liệu** ngay trong form cấu hình
(không cần lập trình khối): đề bài, đáp án và đáp án đúng đổi theo mỗi lượt
chơi. Ván chơi có thêm **người chơi giả** và **bảng xếp hạng** để tạo cạnh tranh.

## Ghost Arena (cập nhật 02-12-2026)

- **20 Ghost cố định & Logic thời gian (`js/ghost/ghost-profiles.js`)**: `GHOST_ROSTER` (20 Ghost `Ace` → `Ember` với `TimeProfile`: `speed`, `jitter`, `trendStrength`, `hesitationProbability`, `phaseGroup` cho `Cipher`/`Mochi`/`Chaos`), `createGhostRng(seed)` và `GhostTimeGenerator` (`computeBaseRatio`, `generatePhaseNoises`, `generateFinishTime` tính theo mili giây với `minTime = min(0.5s, 5% timeLimit)`).
- **Định danh, Phiên bản & Lưu trữ IndexedDB (`js/ghost/ghost-storage.js`)**: ID cố định cho quiz (`quizId`), câu hỏi (`block.id`), thành phần đáp án; tự động tăng `block.data.version` qua `bumpQuestionVersionIfChanged()`; giữ nguyên `scoringSignature` khi đảo thứ tự câu hỏi; IndexedDB `QuizStudioGhostArena` 7 object stores (`quizzes`, `quizRevisions`, `sessions`, `answerEvents`, `leaderboards`, `statistics`, `ghostSettings`); xuất/nhập toàn bộ dữ liệu JSON & ZIP (Xem trước + Merge/Replace, chống trùng `sessionId`, tự tính lại Top 20).
- **Điều phối trận đấu & Giao diện (`js/ghost/ghost-arena.js`, `bots.js`, `player.js`)**: chọn **1–20 Ghost** (`realGhosts = min(N, available)` + mô phỏng), chế độ **Trộn theo tính cách (70/30)** hoặc **Tái hiện lịch sử**, ước lượng câu mới 4 cấp, thi đấu đồng bộ (không lộ đáp án khi Ghost đang làm), chấm điểm dùng chung (`Score = round(MaxScore * (1 - (Time - T) / Time))` hoặc `QuizCoding.award()`), hỗ trợ điểm một phần & nhiều lần thử, modal Trước trận / Top 20 / Sao lưu trên cả PC và Mobile.

## Số liệu ngẫu nhiên & người chơi giả (bản 2.9)

### Số liệu ngẫu nhiên

- Mục **"🎲 Số liệu ngẫu nhiên"** trong form cấu hình của **mọi loại câu hỏi**
  (PC và trang cấu hình điện thoại — nhóm thu gọn riêng).
- Ba kiểu biến: **Số ngẫu nhiên** (Từ / Đến / Bước, tuỳ chọn "Khác 0"; cận có
  thể là biểu thức như `a`), **Công thức** (ví dụ `a * b`) và **Chọn từ danh
  sách** (ví dụ `An, Bình, Chi`).
- **Điều kiện ràng buộc** (ví dụ `a > b và a - b < 10`): bộ số không thoả sẽ
  được sinh lại (tối đa 300 lần; quá số lần thì báo lỗi trong Player).
- Đề bài, đáp án, ghi chú dùng `{{a}}` hoặc **biểu thức** `{{a + b}}`,
  `{{round(a / b, 2)}}`. Áp dụng cho trắc nghiệm, sắp xếp, nối ô, hotspot,
  Cloze (giữ nguyên chỗ trống `{{1}}`) và Dropdown.
- **Trắc nghiệm — tự tạo đáp án từ công thức**: đáp án đúng tính từ công thức,
  đáp án nhiễu gồm các công thức tác giả nhập (lỗi sai thường gặp) và số sinh
  quanh đáp án đúng (không trùng, không âm khi đáp án không âm), **vị trí đáp án
  đúng ngẫu nhiên**. Công thức lỗi ⇒ dùng danh sách đáp án nhập tay.
- Nút **"Xem thử một đề"** sinh đề mẫu từ dữ liệu đang nhập (chưa lưu): hiện giá
  trị biến, đề bài đã thay số và đáp án đúng.
- Biến ngẫu nhiên dùng được trong chương trình khối lệnh (sinh trước stack
  "khi bắt đầu câu hỏi").
- Bộ tính biểu thức tự viết, **không dùng `eval`**, chỉ chấp nhận toán tử và
  danh sách hàm cố định.

### Người chơi giả

- Menu **Setting**: bật/tắt "Thi đấu với người chơi giả" (mặc định bật), số
  người chơi giả 1–8 (mặc định 4), trình độ Dễ / Vừa / Khó / Hỗn hợp. Lưu cùng
  dự án. Menu "⋯" trên điện thoại có mục bật/tắt.
- **Bảng xếp hạng trực tiếp** phía trên thẻ câu hỏi: chip tên + ảnh đại diện +
  điểm; dấu ✓ khi người chơi giả đã nộp (không lộ đúng/sai); sau khi bạn nộp,
  hiện "+điểm" và các chip trượt sang vị trí mới.
- Người chơi giả được chấm bằng **chính công thức điểm của câu hỏi** (kể cả
  thưởng nhanh tay theo biến "Thời gian").
- **Bảng xếp hạng chung cuộc** ở màn hình kết quả: huy chương top 3, số câu
  đúng, điểm, "Bạn đứng hạng X trên N người chơi".
- Tắt "Hiện điểm ngay" ⇒ bảng trực tiếp hiện `?` thay cho điểm.

### Sửa lỗi kèm theo

- **Dropdown**: số liệu từ `{{biến}}` trong lựa chọn/đáp án từng ô trước đây
  không được thay (engine chỉ render `options`/`answers` cũ, còn Player đọc
  `blanks[]`). Nay render cả `blanks[].options` và `blanks[].correct`.
- **Chạy thử trên điện thoại** (lỗi từ bản 2.8): `#player-view` bị `.mobile-root`
  che nên không thấy ván chơi. Nay Player và toast nằm trên lớp mobile.

## Tính năng đã hoàn thành

- Bố cục Builder ba cột, toolbox, workspace có kéo thả, pan và zoom.

- Cấu hình chi tiết từng loại câu hỏi và lập trình khối lệnh theo sự kiện.
- Player View có tiến trình, đồng hồ, chấm điểm, phản hồi và màn hình kết quả.
- Câu hỏi sắp xếp đưa ô kéo tạm ra `document.body` để giữ đúng tọa độ con trỏ,
  đồng thời tắt transform/animation đầu vào gây lệch. Khe giữ chỗ đổi vị trí
  theo con trỏ, các hàng lân cận trượt bằng FLIP và ô snap vào khe khi thả.
  Trả lời đúng chuyển các hàng sang nền/viền xanh và bounce đồng thời; trả lời
  sai tô đỏ, shake cả danh sách rồi chạy Bubble Sort để hiển thị đáp án chuẩn.
  Có hỗ trợ giảm chuyển động.
- Trắc nghiệm có toggle tùy chọn xáo trộn thứ tự lựa chọn; mặc định tắt. Việc
  xáo trộn chỉ đổi thứ tự chỉ số hiển thị nên giữ nguyên dữ liệu gốc và ánh xạ
  đáp án đúng cho cả chế độ chọn một lẫn chọn nhiều.
- Đã bỏ gợi ý số lượng đáp án đúng khỏi cấu hình và màn hình chơi. Sau khi nộp,
  phản hồi trắc nghiệm chỉ đổi viền xanh/đỏ, không đổi nền hoặc làm mờ lựa chọn.
- Matching hỗ trợ một khái niệm nối nhiều giải thích và thể hiện đường nối SVG.
- Hai cột Matching trong Player dùng lưới cân đối; các điểm nối lấy tọa độ từ
  nút thực tế và đường nối được vẽ lại khi vùng hiển thị đổi kích thước.
- **Sửa lỗi hiển thị đường nối trong Editor (bản 2.4):** đường nối trước đây lấy
  thẳng số đo từ `getBoundingClientRect()` (đã bị scale) nên bị lệch khi modal
  cấu hình chạy animation `sbPopIn`; `ResizeObserver` không nhận biết transform
  nên đường nối không được vẽ lại. Nay tọa độ được đổi qua `getScreenCTM()`
  sang user space của SVG, nên mở lại bảng cấu hình lần hai (hay bất kỳ lúc nào)
  đường nối vẫn bám đúng 100% vào cúc tròn.
- **Sửa lỗi Player không hiện / kẹt đường nối (bản 2.4):** `applyToData()` trong
  engine từng ghi đè `pairs` thành `{ left, right }`, làm mất `id` và `concept`
  trong bản sao runtime ⇒ Player dựng ra hai cột rỗng, mọi khái niệm trùng id
  `"undefined"`, không vẽ được đường nối và người chơi chỉ nối được đúng một cặp
  rồi bị kẹt (bấm ô phải báo *"Hãy bấm một ô tròn bên trái trước"*). Nay engine
  chỉ render placeholder và giữ nguyên schema `{ id, concept, explanations[] }`.
- **Matching trong Player (bản 2.4):** hỗ trợ bấm-chọn lẫn kéo-thả; khi đang
  chọn có đường nối nháp bám theo con trỏ và tô sáng ô đích; nối xong thì đường
  nối được cố định và ô tròn ở cả hai cột chuyển màu xanh. Người chơi nối được
  đủ các cặp, bấm lại ô tròn đã nối (hoặc ô phải đã nối) để bỏ nối, và giải
  thích đang nối với khái niệm khác sẽ được chuyển sang khái niệm mới — không
  bao giờ bị kẹt hay báo lỗi sai logic.
- **Giao diện "mỗi ô 1 nút" chỉ ở chế độ chơi (bản 2.5):** Player View dựng mỗi
  ô match-box với **đúng 1 nút tròn** làm điểm neo. Dây nối xuất phát trực tiếp
  từ nút của ô bên trái, bám theo con trỏ khi kéo và được neo chính xác vào
  nút của ô đích bên phải khi ghép cặp thành công. Một khái niệm nối N giải
  thích thì có N dây, tất cả cùng xuất phát từ một nút. Nút trái hiển thị số
  giải thích đang nối.
- **Giao diện trình chỉnh sửa giữ nguyên (bản 2.5):** phần thiết lập câu hỏi
  vẫn dùng bố cục cặp khái niệm – giải thích (mỗi khái niệm có N cúc tròn
  **+ 1 cúc "+"** để thêm giải thích mới). Ranh giới hai giao diện được đánh dấu
  bằng lớp `.match-2n-player`; mọi kiểu CSS riêng cho Player đều gắn với lớp
  này nên không bao giờ lan sang Editor.
- **Quan hệ nối ô NHIỀU-NHIỀU ở Player View (bản 2.6):** một ô khái niệm nối
  được **nhiều** ô giải thích và một ô giải thích cũng nối được **nhiều** ô
  khái niệm. Kéo từ nút trái sang nút phải (hoặc ngược lại) chỉ **vẽ thêm dây**,
  các dây nối cũ được giữ nguyên — không còn hành vi 1-1 ghi đè/xoá dây cũ.
  Mỗi nút có thể mang nhiều dây cùng lúc.
- **Cấu trúc dữ liệu cặp nối (bản 2.6):** `block.data.answers` lưu các cặp nối
  dưới dạng **danh sách mảng** `[idKháiNiệm, nộiDungGiảiThích]`
  (ví dụ `[['c1','Gải thích A'],['c1','Gải thích B'],['c2','Gải thích A']]`).
  Định dạng cũ `{id: [giải thích, ...]}` vẫn được đọc và tự chuyển đổi khi
  mở dự án cũ. Toàn bộ thao tác thêm/gỡ đi qua các hàm dùng chung
  `matchingNormalizeLinks()`, `matchingAddLink()`, `matchingRemoveLink()`,
  `matchingRemoveLinksTo()`, `matchingTargetsOf()`, `matchingOwnersOf()`,
  `matchingOwnerCount()` trong `js/core/utils.js`.
- **Chấm điểm nhiều-nhiều (bản 2.6):** so sánh **tập các cặp**
  `khái niệm|giải thích` giữa lựa chọn của người chơi và đáp án của tác giả —
  đúng khi hai tập trùng khít. Nút trái hiện số giải thích đang nối; ô bên phải
  có huy hiệu số khái niệm đang nối.
- **Phản hồi màu dây Matching sau khi nộp:** Player View tô xanh các cặp người
  chơi nối đúng, tô đỏ các cặp đã nối sai và vẽ thêm dây vàng cho từng cặp đúng
  còn thiếu. Phản hồi chỉ xuất hiện sau khi nộp; Editor và trạng thái trước nộp
  không thay đổi.
- **Editor Cloze:** một textarea nội dung với placeholder `{{N}}` thay thế
  trường tên riêng và trường “Nội dung đoạn văn”; danh sách đáp án theo từng ô
  và nút thêm dòng nằm chung trong nhóm “Tên / nội dung câu hỏi”. Khi lưu,
  nội dung được ghi vào cả `question` và `paragraph`; dòng đáp án rỗng được
  giữ để chỉ số đáp án không lệch placeholder. Player ẩn tiêu đề câu hỏi trùng
  với đoạn văn hiển thị ở vùng trả lời.
- **Chấm và phản hồi Cloze:** so khớp từng đáp án hợp lệ sau khi bỏ khoảng trắng
  đầu/cuối và chuẩn hóa chữ hoa/thường. Khi nộp, ô đúng chuyển xanh; ô sai hoặc
  bỏ trống chuyển đỏ. Đáp án chuẩn hiện trong ô vàng dạng chữ nếu có một đáp án,
  hoặc danh sách thả màu vàng nếu có nhiều đáp án. Có thể nộp ngay cả khi bỏ
  trống tất cả ô.
- **Sửa lỗi mất đáp án Cloze trong bản runtime:** `QuizCoding.applyToData()` nay
  render toàn bộ `blanks[].answers[]` thay vì chỉ chuyển một trường `answer`.
  Điều này giữ được mảng đáp án hợp lệ mà Player dùng để chấm và dựng gợi ý;
  trường `answer` đầu tiên vẫn được giữ để tương thích ngược.
- **Dropdown trong Editor:** nội dung có placeholder `{{N}}` được chuyển vào
  trường “Tên / nội dung câu hỏi”. Đã bỏ trường đoạn văn và danh sách từ dùng
  chung; mỗi chỗ trống tiếp tục có danh sách lựa chọn và đáp án đúng riêng.
  Dữ liệu cũ có `paragraph`/`options` vẫn đọc được để tương thích, nhưng không
  hiện thành các phần cấu hình riêng.
- **Hotspot hình tròn:** Editor có nút đổi từng vùng giữa hình chữ nhật và hình
  tròn; dữ liệu lưu loại hình ở `regions[].shape`. Player giữ hình tròn đúng tỷ
  lệ ảnh và tính phần trăm giao chính xác cho cặp hình chữ nhật/hình tròn.
  Sau khi nộp, vùng đáp án màu vàng, vùng người chơi màu đỏ, phần giao màu xanh.
- **Tên vùng Hotspot trong Player:** mỗi vùng kéo thả hiển thị đúng nhãn đã đặt
  trong Editor, thay cho ký tự A/B/C; nhãn được sao chép cùng hình dạng và kích
  thước sang vùng người chơi.
- `normalizeMatching()` bảo đảm `id` khái niệm luôn duy nhất và
  `explanationsAll` luôn chứa đủ mọi giải thích đang được gắn (thiếu một giải
  thích thì cột phải thiếu ô ⇒ không vẽ được đường nối).
- Double-click một khối workspace để hiển thị thẻ Player thu nhỏ của khối đó
  trong `#stage-area`. Bản xem trước chỉ đọc và tự thu tỷ lệ theo kích thước
  sân khấu.
- Triple-click hoặc nút bánh răng tiếp tục mở cấu hình; kéo khối không kích
  hoạt thao tác xem trước/cấu hình.
- Bộ tài liệu gốc gồm `AI_CONTEXT.md`, `ARCHITECTURE.md`, `PROJECT_STATE.md`
  và `TESTING_GUIDE.md`; AI_CONTEXT yêu cầu đồng bộ đủ bốn tệp sau khi có thay
  đổi code.

## Giao diện điện thoại & thao tác cảm ứng (bản 2.7)

### Lớp responsive

- **File mới `css/responsive.css`** (nạp cuối cùng trong `index.html`) gom toàn bộ
  quy tắc responsive theo 14 mục: biến dùng chung (`--app-vh` dựa trên `100dvh`
  có fallback `100vh`, `--tap-min` = 44px), chặn zoom mặc định, máy tính hẹp
  (≤1280px), máy tính bảng (≤1000px), điện thoại ngang (≤768px), điện thoại dọc
  (≤560px), điện thoại rất nhỏ (≤400px), thiết bị cảm ứng (`pointer: coarse`),
  modal cấu hình, vùng lập trình khối, các loại câu hỏi, phụ kiện cảm ứng,
  **chế độ xoay ngang** và bảng xoay ngang.
- **Chế độ xoay dọc**: 3 cột chuyển thành xếp dọc (toolbox → workspace → xem
  trước); Matching trong Player xếp 1 cột dọc; modal cấu hình chiếm toàn màn
  hình với chân modal dính đáy; ô nhập dùng cỡ chữ 16px để iOS không tự phóng.
- **Chế độ xoay ngang**: toolbox thành thanh ngang 46px ở trên, vùng làm việc
  chiếm hết màn hình, cột xem trước được ẩn, Player dùng toàn khung ngang.
- **Chặn zoom mặc định của trình duyệt di động**: `touch-action: none` trên
  `#workspace-pane` và `#canvas-content` (chỉ khi `pointer: coarse`) ⇒ trình
  duyệt không tự phóng to / cuộn trang khi vuốt, cử chỉ của ứng dụng kiểm soát
  hoàn toàn.
- **Thiết bị cảm ứng**: nút bấm ≥44px, bỏ các hiệu ứng chỉ xuất hiện khi rê
  chuột, nút ⚙️ trên khối luôn hiện, nút tròn nối ô to hơn.

### Cử chỉ cảm ứng trên vùng làm việc

- **Module mới `js/core/touch.js`**: `isTouchDevice()`, `isTouchPointerEvent()`,
  `pointerPoint()`, `pointerDistance()`, `pointerMidpoint()`.
- **1 ngón trên khối `.dropped-block`** ⇒ **chỉ di chuyển khối đó**, tuyệt đối
  **không** làm trượt (pan) vùng làm việc.
- **1 ngón trên nền trống** ⇒ pan vùng làm việc.
- **2 ngón** ⇒ vuốt cùng chiều để **pan**, tách/túm để **zoom**; hai hiệu ứng
  tính toàn cộp nên có thể vừa pan vừa zoom rất mượt, không xung đột.
- Chuyển từ 1 ngón sang 2 ngón ⇒ khối đang kéo được trả về vị trí cũ.
- Thả khối ra ngoài vùng làm việc hoặc lên vùng xoá ⇒ xoá khối (giống chuột).
- `pointermove`/`pointerup` lắng nghe ở `document` để không bị rơi khi ngón tay
  rời khỏi phần tử ban đầu.

### Thao tác cảm ứng khác

- **Toolbox → Workspace**: chạm nhanh khối mẫu ⇒ thêm khối ngay; giữ & kéo ⇒
  bóng ma bám ngón tay, thả xuống vùng làm việc để đặt đúng chỗ.
- **Vùng lập trình khối**: chạm để **chọn** khối lệnh (khe/ổ nhập hợp lệ được
  làm nổi), chạm vào khe/ổ để **đặt**, chạm vào danh mục để **xoá**.

### Nút giao diện mới

- **Nút Toàn màn hình** (`#fullscreen-btn`) trên thanh điều hướng: bật/tắt chế
  độ toàn màn hình của trình duyệt; biểu tượng và nhãn được đồng bộ theo sự
  kiện `fullscreenchange` nên luôn phản ánh đúng trạng thái thực tế.
- **Nút mũi tên thu gọn/mở rộng toolbox** (`#toolbox-toggle-btn`): ở chế độ dọc
  thu gọn cột toolbox còn 42px (vùng làm việc rộng hơn); ở chế độ xoay ngang
  mở/thu danh sách khối xuống dưới thanh tab.
- **Nút xoá nhanh "×"** (`.qi-delete-btn`) ở góc trên bên trái mỗi câu hỏi trong
  tab "Câu hỏi": xoá câu hỏi khỏi danh sách và khỏi workspace.

## Lớp giao diện điện thoại chuyên biệt (bản 2.8)

### Nguyên tắc

> **Mobile KHÔNG có state riêng.** Mọi thao tác trên điện thoại thao tác trực
> tiếp lên `blocks[]` — cùng mảng dữ liệu với PC — và **dùng chung** form cấu
> hình, engine khối lệnh, Player, bộ chấm điểm và timer của PC.

### Đã hoàn thành

- **Khung mobile** (`js/mobile/mobile-ui.js`): topbar tối giản (tên dự án, nhãn
  trạng thái lưu, menu tuỳ chọn dự án) + 2 chế độ **✏️ Thiết kế** / **👁️ Xem
  trước**. Tự ẩn/hiện khi bề rộng ≤ **1000px**; rời chế độ mobile ⇒ đóng mọi
  lớp phủ mobile và trả bố cục PC về nguyên trạng.
- **Danh sách câu hỏi dọc** (`js/mobile/mobile-list.js`): thẻ dọc với vạch màu
  nhận diện theo loại (giống PC), tóm tắt số đáp án, huy hiệu "Có lập trình khối".
  Đầy đủ thao tác **thêm / sửa / xoá / nhân bản / đổi thứ tự**.
- **Bottom Sheet dùng chung** (`openMobileSheet()`): thêm câu hỏi (lưới 6 loại +
  chọn vị trí chèn trước/sau), menu thao tác của một câu hỏi, thư viện khối lệnh.
- **Nút FAB** "＋" 58px ở góc dưới phải để thêm câu hỏi (dễ chạm bằng một tay).
- **Trang cấu hình toàn màn hình** (`js/mobile/mobile-editor.js`): dựng lại
  **chính form PC** qua `renderEditorFormInto()`, bọc thành **6 nhóm thu gọn**
  (Nội dung · Đáp án · Điểm & thời gian · Hình ảnh · Ghi chú · Nâng cao).
  Có 2 tab **Cấu hình** / **Lập trình khối**; nút **Lưu cấu hình** / **Hủy bỏ**
  dính đáy màn hình (không bị bàn phím ảo che). Hủy bỏ hoàn tác dữ liệu.
- **Màn hình lập trình khối** (`js/mobile/mobile-coding.js`): dùng chung
  `QuizCodingUI.mount()`; thư viện khối mở trong Bottom Sheet; chọn khối rồi
  chạm vào khe/ổ để đặt; có zoom (nút + pinch 2 ngón), căn giữa và chạy thử.
- **Xem trước & chạy thử** (`js/mobile/mobile-player.js`): xem trước là bản
  read-only dùng chung `buildQuestionCard()`; "▶ Chạy thử" gọi `startQuiz()`
  ⇒ dùng nguyên bộ chấm điểm & timer của PC.
- **Tự động lưu** (`js/mobile/mobile-store.js`): trạng thái **Đang lưu / Đã lưu
  / Lỗi lưu** trên topbar; ghi bằng chính `serializeProject()` của PC.
- **`css/mobile.css`**: safe-area, bàn phím ảo, vùng chạm ≥44px, ô nhập 16px,
  portrait/landscape, nạp **sau** `css/responsive.css`.

### Sửa đồng bộ cho PC (tương thích ngược)

- `js/ui/editor.js`: `collectEditorData(block, scope)`, `setupEditorEvents(scope)`,
  `renderEditorFormInto(block, target)` — nhận thêm vùng chứa form. Hành vi PC
  **không đổi** (gọi không truyền `scope` vẫn dùng `DOM.editorForm`).
- `js/coding/coding-ui.js`: bổ sung API công khai cho lớp mobile —
  `pickBlock()`, `hasPick()`, `dropPickToGap()`, `dropPickToSlot()`,
  `canDropToGap()`, `canDropToSlot()`, `clearPick()`.

## Trạng thái kiểm thử

- `node tests/syntax-check.js`: đạt, cú pháp **25** module JavaScript, thứ tự nạp script và CSS hợp lệ (thêm `ghost-profiles.js`, `ghost-storage.js`, `ghost-arena.js`).
- `node tests/scope-check.js`: đạt, phạm vi hàm toàn cục hợp lệ trên **25** module.
- `node tests/e2e-cdp.js`: **318/324** kiểm tra đạt (thêm **12** kiểm tra mới ở mục 23 Ghost Arena — **tất cả đều đạt**, gồm điểm rút dần `1000 → 0` theo thời gian & bảng xếp hạng tốc độ/mốc thời gian + nút `Câu tiếp theo` sau khi chốt mỗi câu; 6 kiểm tra chưa đạt vẫn là lỗi thanh thời gian có từ trước).
  ở mục 22 — **tất cả đều đạt**: 40 lượt sinh đề đều thay đúng số, thoả điều
  kiện, đáp án đúng khớp công thức, 4 lựa chọn không trùng và vị trí đáp án đúng
  thay đổi; Cloze/Dropdown render đúng; chặn mã tuỳ ý; Editor thêm biến / xem
  thử / lưu; bảng xếp hạng trực tiếp và chung cuộc; chấm bot không ghi đè biến
  "Thời gian"; trên 390×844 không tràn ngang và ván chơi không bị lớp mobile che.
- Bản 2.8 (mục 21, **35** kiểm tra — **tất cả đều đạt**):
  - Lớp mobile được dựng, hiện khi bề rộng ≤1000px, đủ 6 API, đã nạp
    `mobile.css`, giao diện PC **còn nguyên** trong DOM.
  - CRUD danh sách dọc: thêm / nhân bản / đổi thứ tự / xoá — và **danh sách PC
    cập nhật song song** (cùng `blocks[]`).
  - Bottom Sheet thêm câu hỏi: đủ **6 loại**, có **2 lựa chọn vị trí chèn**, nhớ
    vị trí đã chọn, thêm đúng vị trí, đóng lại sau khi chọn.
  - Trang cấu hình: mở toàn màn hình, form chia **nhóm thu gọn**, có ô nhập,
    tab **Lập trình khối** hiện giao diện khối lệnh (22 khối mẫu), **Lưu** ghi
    đúng vào `block.data`, **Hủy bỏ** không ghi dữ liệu đã sửa.
  - Xem trước: dựng được thẻ (dùng chung Player), **khoá mọi điều khiển**, có
    nút Chạy thử + thanh tiến trình, bộ đếm đúng.
  - Trạng thái lưu trên topbar = **"đang lưu"** sau khi thay đổi.
  - Quay lại desktop: lớp mobile ẩn, **mọi lớp phủ đóng**, bố cục PC hiện lại,
    **dữ liệu không mất**.
  - Không có lỗi runtime/console trong toàn bộ quá trình test.
- Sáu kiểm tra chưa đạt đều là **lỗi thanh thời gian đã có từ trước** (trạng thái
  đầy, đếm ngược, thời gian còn lại, trạng thái chốt, điểm trên thanh và làm mới ở
  câu tiếp theo) — **không liên quan** tới các thay đổi của bản 2.7/2.8/2.9; xem
  `tests/last-run.txt`.

## Ghi chú bảo trì

- Ứng dụng không dùng thư viện ngoài hoặc framework.
- Script là classic script dùng phạm vi toàn cục; không thay đổi thứ tự nạp nếu
  chưa xử lý đầy đủ phụ thuộc. `js/core/touch.js` phải nạp sau `utils.js` và
  trước `js/workspace/*`, `js/coding/*`.
- **Mọi thay đổi phải hỗ trợ cả điện thoại lẫn máy tính** (quy ước vàng trong
  `AI_CONTEXT.md`). Quy tắc responsive mới đặt trong `css/responsive.css`.
- Nhánh cảm ứng phải tách biệt hoàn toàn với nhánh chuột để không phá vỡ trải
  nghiệm desktop; `isTouchPointerEvent()` là hàng rào chuẩn.
- Khi thay đổi hành vi, cập nhật cả bốn tệp tài liệu gốc theo quy tắc trong
  `AI_CONTEXT.md`.
- Bản 2.9: `js/core/random-vars.js` phải nạp trước `js/coding/coding-engine.js`;
  `js/player/bots.js` nạp sau `player.js` và trước `app.js`. Bot luôn được chấm
  trên bản sao ngữ cảnh chạy (xem `ARCHITECTURE.md`).

