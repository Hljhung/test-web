# Kiến trúc Scratch Quiz Builder

## Sơ đồ thư mục

```text
quiz_3.7/
├── index.html
├── AI_CONTEXT.md
├── ARCHITECTURE.md
├── PROJECT_STATE.md
├── TESTING_GUIDE.md
├── css/
│   ├── base.css
│   ├── blocks.css
│   ├── coding.css
│   ├── components.css
│   ├── editor.css
│   ├── player.css
│   └── responsive.css      ← LỚP RESPONSIVE (nạp CUỐI CÙNG)
├── js/
│   ├── app/app.js
│   ├── coding/coding-engine.js
│   ├── coding/coding-ui.js
│   ├── core/block-types.js
│   ├── core/random-vars.js  ← SỐ LIỆU NGẪU NHIÊN + BỘ TÍNH BIỂU THỨC (bản 2.9)
│   ├── core/state.js
│   ├── core/touch.js        ← TIỆN ÍCH CẢM ỨNG (bản 2.7)
│   ├── core/utils.js
│   ├── player/player.js
│   ├── player/bots.js       ← NGƯỜI CHƠI GIẢ + BẢNG XẾP HẠNG (bản 2.9)
│   ├── ui/editor.js
│   ├── ui/random-editor.js  ← FORM "SỐ LIỆU NGẪU NHIÊN" (bản 2.9)
│   ├── ui/render.js
│   └── workspace/
│       ├── block-manager.js
│       ├── geometry.js
│       └── interactions.js  ← kèm bộ điều khiển cử chỉ cảm ứng
└── tests/
    ├── e2e-cdp.js
    ├── scope-check.js
    └── syntax-check.js
```

## Luồng nạp và dữ liệu

`index.html` nạp các script JavaScript tuần tự, không dùng module loader hay
bundler. Thứ tự hiện tại là: tiện ích → **tiện ích cảm ứng** → schema khối →
**số liệu ngẫu nhiên** → trạng thái → hình học → quản lý khối → tương tác
workspace → render → editor → **form số liệu ngẫu nhiên** → coding engine →
coding UI → Player → **người chơi giả** → app → lớp mobile. Các hàm và trạng
thái được chia sẻ trong phạm vi toàn cục.

> **Vì sao `js/core/touch.js` đứng thứ 2?** Module này cung cấp
> `isTouchPointerEvent()`, `pointerDistance()`, `pointerMidpoint()` — các hàm
> mà `js/workspace/interactions.js` và `js/coding/coding-ui.js` dùng để xây
> nhánh cảm ứng. Nó phải được nạp trước mọi module gọi tới.

Về CSS: `css/responsive.css` được nạp **sau cùng** trong `index.html` để mọi
quy tắc responsive có độ ưu tiên cao nhất so với các file CSS gốc.


Một khối có dạng `{ id, type, x, y, data, el }`. `blocks[]` trong
`js/core/state.js` là nguồn dữ liệu chính. Trường `data` chứa nội dung câu hỏi,
đáp án, cấu hình hiển thị và chương trình khối lệnh tùy loại câu hỏi.

## Mô-đun JavaScript

| Tệp | Trách nhiệm |
| --- | --- |
| `js/core/utils.js` | Hàm tiện ích dùng chung, chuyển đổi HTML an toàn, thao tác dữ liệu phổ biến, **hình học SVG cho câu hỏi nối ô** (`svgPointFromClient`, `matchConnectorPoints`, `matchConnectorPath`, `syncSvgOverlaySize`) và **đồ thị cặp nối nhiều-nhiều** (`matchingNormalizeLinks`, `matchingAddLink`, `matchingRemoveLink`, `matchingRemoveLinksTo`, `matchingTargetsOf`, `matchingOwnersOf`, `matchingOwnerCount`). |
| `js/core/block-types.js` | Schema, nhãn, biểu tượng, dữ liệu mặc định (bao gồm `shuffleOptions`) và chuẩn hoá tương thích dự án cũ. `normalizeMatching()` bảo đảm `id` khái niệm duy nhất, `explanationsAll` đầy đủ và `answers` ở dạng danh sách mảng `[idKháiNiệm, giảiThích]`. |
| `js/core/random-vars.js` | **Bản 2.9.** API `window.QuizRandom`: bộ tính biểu thức an toàn (đệ quy xuống, không `eval`), `generate()` sinh biến ngẫu nhiên theo `data.randomVars` và thử lại tới khi thoả `data.randomCondition`, `buildAutoOptions()` tạo đáp án trắc nghiệm từ `data.autoAnswer`, `formatValue()` bỏ sai số dấu phẩy động. |
| `js/core/state.js` | Tham chiếu DOM, danh sách khối, trạng thái chỉnh sửa, hệ số zoom và bộ đếm ID. |
| `js/core/touch.js` | **Tiện ích cảm ứng dùng chung** (bản 2.7): `isTouchDevice()`, `isTouchPointerEvent()` (kiểm tra `pointerType` là `touch`/`pen`), `pointerPoint()` (chuẩn hoá toạ độ), `pointerDistance()` và `pointerMidpoint()` (tính pinch-zoom). Chỉ chứa hàm, không khai báo biến toàn cục mới. |
| `js/workspace/geometry.js` | Chuyển tọa độ màn hình/canvas, thay đổi kích thước canvas theo zoom và xác định vùng xóa. |
| `js/workspace/block-manager.js` | Tạo, kéo, sắp xếp, xóa khối; xử lý xem trước double-click và mở cấu hình triple-click/nút bánh răng. |
| `js/workspace/interactions.js` | Kéo mẫu từ toolbox, thả khối, pan vùng làm việc và Ctrl + lăn chuột để zoom. Bản 2.7 bổ sung `setupTouchSupport()` — bộ điều khiển cử chỉ cảm ứng (1 ngón kéo khối / 1 ngón pan / 2 ngón pan + zoom) và `addBlockAtViewport()` (thêm khối bằng cảm ứng). |
| `js/ui/render.js` | Dựng khối trong workspace, sân khấu xem trước và danh sách thuộc tính. Stage có thể giữ lựa chọn khối để dựng thẻ Player thu nhỏ, chỉ đọc. |
| `js/ui/editor.js` | Dựng biểu mẫu cấu hình, lưu toggle xáo trộn đáp án cùng dữ liệu câu hỏi và quản lý modal/tab. Editor Cloze và Dropdown đặt nội dung có placeholder trong nhóm câu hỏi; Dropdown chỉ cấu hình lựa chọn theo từng chỗ trống. Editor Hotspot hỗ trợ vùng hình chữ nhật/hình tròn và lưu `shape` cùng tọa độ phần trăm. Editor nối ô dựng hai cột, dùng bảng tra cứu phần tử và vẽ đường nối bằng hình học SVG dùng chung. |
| `js/ui/random-editor.js` | **Bản 2.9.** `buildRandomForm()` dựng mục "🎲 Số liệu ngẫu nhiên" (danh sách biến, điều kiện, tự tạo đáp án trắc nghiệm, nút "Xem thử một đề"); `collectRandomSettings()` ghi vào `block.data`. Được `renderEditorFormInto()` / `collectEditorData()` gọi nên PC và mobile dùng chung. |
| `js/coding/coding-engine.js` | Định nghĩa dữ liệu chương trình khối lệnh và thực thi các stack theo sự kiện câu hỏi. `applyToData()` render placeholder mà không phá schema Matching hoặc mảng `blanks[].answers[]` của Cloze; giữ thêm đáp án đơn đầu tiên để tương thích dữ liệu cũ. Bản 2.9: `createContext()` sinh biến ngẫu nhiên trước stack `setup`; `renderTemplate()` tính được biểu thức `{{a + b}}`; trắc nghiệm có `autoAnswer` được thay bằng đáp án tự tạo; Dropdown render cả `blanks[].options/correct`; lỗi cấu hình ghi vào `runtime.randomError`. |
| `js/coding/coding-ui.js` | Dựng giao diện lập trình Scratch-like và hỗ trợ thao tác khối lệnh. |
| `js/player/player.js` | Chuyển câu hỏi thành thẻ Player, dựng vùng trả lời, chấm điểm, đồng hồ và kết quả. Cloze so khớp câu trả lời đã trim và không phân biệt hoa/thường, đánh dấu từng ô đúng/sai sau nộp và hiển thị gợi ý vàng bằng chữ hoặc danh sách thả. Hotspot tính giao hình học chính xác cho hình chữ nhật/hình tròn và tô đáp án vàng, lựa chọn đỏ, phần giao xanh sau nộp. Trắc nghiệm xáo trộn chỉ số lựa chọn bằng Fisher–Yates và giữ nguyên ánh xạ đáp án; phản hồi đúng/sai chỉ đổi viền. Ordering dùng Pointer Events, tách ô kéo sang `document.body` để giữ tọa độ viewport, khe giữ chỗ để đổi vị trí tức thời, FLIP cho hàng lân cận/khi thả và Bubble Sort để trình bày đáp án sau khi sai. Matching dựng hai cột với **1 nút / ô** (lớp `.match-2n-player`), quản lý các cặp nối **nhiều-nhiều** qua bộ hàm dùng chung, có dây nháp bám con trỏ và vẽ SVG bằng hình học dùng chung. Bản 2.9 gọi các điểm nối của `bots.js` và hiện cảnh báo `randomError`. |
| `js/player/bots.js` | **Bản 2.9.** Người chơi giả: tạo bot theo `settings.botCount/botLevel`, hẹn giờ "đã nộp" từng bot, chấm bot bằng `QuizCoding.award()` trên **bản sao ngữ cảnh**, bảng xếp hạng trực tiếp `.quiz-race` (FLIP) và bảng chung cuộc `.result-ranking`. |
| `js/app/app.js` | Khởi tạo, sự kiện điều hướng, tab, menu, cài đặt và lưu/nhập/xuất dự án. Bản 2.8 gọi `initMobileUI()` + `setupMobileResize()` + `setupMobileSheetEvents()` ở CUỐI `init()`. |
| `js/mobile/mobile-store.js` | **Lớp mobile (bản 2.8).** Tự động lưu (`scheduleAutoSave()`) + trạng thái "Đang lưu / Đã lưu / Lỗi lưu" (`subscribeSaveState()`). Ghi vào `localStorage` bằng chính `serializeProject()` của PC. |
| `js/mobile/mobile-list.js` | Danh sách câu hỏi dọc + **Bottom Sheet dùng chung** (`openMobileSheet()` / `closeMobileSheet()` / `closeMobileSheets()`). Các thao tác CRUD: `createMobileQuestion()`, `duplicateMobileQuestion()`, `moveMobileQuestion()`, `deleteMobileQuestion()`. Bảng màu `MOBILE_TYPE_COLORS` khớp PC. |
| `js/mobile/mobile-editor.js` | Trang cấu hình toàn màn hình. Dựng lại **chính form PC** qua `renderEditorFormInto(block, target)` rồi bọc từng khối form vào nhóm thu gọn (accordion). 2 tab: **Cấu hình** / **Lập trình khối**. Lưu qua `collectEditorData(block, scope)`, huỷ qua `restoreEditorData(block)`. |
| `js/mobile/mobile-coding.js` | Màn hình lập trình khối. Dùng CHUNG `QuizCodingUI.mount()` và `QuizCoding.runPreview()`. Thư viện khối nằm trong Bottom Sheet; chọn khối rồi chạm vào khe/ổ để đặt (qua `QuizCodingUI.pickBlock()` / `dropPickToGap()` / `dropPickToSlot()`). |
| `js/mobile/mobile-player.js` | Xem trước (read-only) và chạy thử. Dùng CHUNG `buildQuestionCard()` và `startQuiz()` của PC. |
| `js/mobile/mobile-ui.js` | Khung mobile (topbar + 2 chế độ Thiết kế / Xem trước), `isMobileView()` (ngưỡng **1000px**), `updateMobileShellVisibility()`, `setupMobileResize()`. |

Khi thêm loại câu hỏi, cần cập nhật schema, danh sách khối, render Builder,
biểu mẫu Editor, thu thập dữ liệu, vùng trả lời Player và kiểm thử tương ứng.

## Lớp giao diện điện thoại (bản 2.8)

### Nguyên tắc kiến trúc

> **Mobile dùng CHUNG dữ liệu và CHUNG logic với PC. KHÔNG tạo state riêng.**

```text
                    ┌──────────────────────────────┐
                    │        blocks[]  (duy nhất)  │
                    │  id · type · x · y · data     │
                    └───────────┬──────────────────┘
                                │ đọc/ghi trực tiếp
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
   ┌────▼─────┐          ┌─────▼──────┐        ┌───────▼────────┐
   │   PC     │          │   MOBILE   │        │  ENGINE /      │
   │ Builder  │          │  Builder   │        │  PLAYER dùng   │
   └────┬─────┘          └─────┬──────┘        │  CHUNG         │
        │                      │               └────────────────┘
        │      ┌───────────────┴──────────────┐
        │      │  CHUNG:                      │
        │      │  • renderEditorFormInto()    │
        │      │  • collectEditorData()       │
        │      │  • QuizCoding / QuizCodingUI│
        │      │  • buildQuestionCard()      │
        │      │  • startQuiz() / stopQuiz()  │
        │      │  • serializeProject()        │
        └──────┴──────────────────────────────┘
```

| Bề mặt | PC dùng | Mobile dùng |
| --- | --- | --- |
| Dữ liệu câu hỏi | `blocks[]` | `blocks[]` (y hệt) |
| Form cấu hình | `renderEditorFormInto(block, DOM.editorForm)` | `renderEditorFormInto(block, MobileEditorDOM.formPane)` |
| Thu thập dữ liệu | `collectEditorData(block)` | `collectEditorData(block, MobileEditorDOM.formPane)` |
| Lập trình khối | `QuizCodingUI.mount()` | `QuizCodingUI.mount()` (dùng lại, ẩn palette PC) |
| Chạy thử khối lệnh | `QuizCodingUI.preview()` | `QuizCodingUI.preview()` |
| Thẻ câu hỏi | `buildQuestionCard()` | `buildQuestionCard()` |
| Chơi & chấm điểm | `startQuiz()` / `stopQuiz()` | `startQuiz()` / `stopQuiz()` |
| Lưu trữ | `saveProjectToStorage()` | `scheduleAutoSave()` → `saveProjectToStorage()` |

### Vì sao không viết lại logic cho mobile

Nếu mobile tự viết lại form cấu hình, engine khối lệnh hay bộ chấm điểm thì:

- Sẽ có **hai** nơi phải sửa mỗi khi thêm tính năng mới ⇒ dễ lệch.
- Người dùng chuyển từ PC sang điện thoại sẽ thấy **khác nhau** ⇒ lỗi.
- Bản 2.8 đã trải qua đúng lỗi này: bản sửa `js/ui/editor.js` cho phép nhận
  `scope` (vùng chứa form) — một thay đổi **tương thích ngược**, không đổi
  hành vi PC.

### Màn hình và thành phần mobile

| Thành phần | Lớp CSS | Mô tả |
| --- | --- | --- |
| Khung chính | `.mobile-root` | `position: fixed; inset: 0`, `z-index: 500` |
| Thanh công cụ | `.mobile-topbar` | Tên dự án, nhãn trạng thái lưu, menu tuỳ chọn |
| Tab chế độ | `.mobile-mode-tabs` | **✏️ Thiết kế** / **👁️ Xem trước** |
| Danh sách câu hỏi | `.mobile-q-card` | Thẻ dọc, vạch màu trái theo loại (`--type-color`) |
| Nút thêm câu hỏi | `.mobile-fab` | FAB 58px ở góc dưới phải, dễ chạm bằng một tay |
| Bottom Sheet | `.mobile-sheet` | Trượt lên từ dưới; `max-height: 86vh` |
| Trang cấu hình | `.mobile-editor` | Toàn màn hình; thanh chân dính đáy (Lưu / Hủy) |
| Nhóm thu gọn | `.mobile-form-group` | Accordion 6 nhóm: Nội dung · Đáp án · Điểm & thời gian · Hình ảnh · Ghi chú · Nâng cao |
| Lập trình khối | `.mobile-coding` | Toolbar + workspace + vùng kết quả chạy thử |
| Xem trước | `.mobile-preview` | Header + thanh tiến trình + thẻ câu hỏi |

### Quy tắc CSS mobile

- Biến `env(safe-area-inset-*)` cho tai thỏ & thanh điều hướng iOS.
- Ô nhập cỡ **16px** ⇒ iOS không tự phóng to khi bấm.
- Nút bấm ≥ 44px (WCAG).
- `css/mobile.css` nạp **sau** `css/responsive.css` để thắng tuyệt đối.

## Mô-đun CSS

| Tệp | Trách nhiệm |
| --- | --- |
| `css/base.css` | Reset, biến/giao diện nền, bố cục ba cột, thanh trên cùng và canvas. |
| `css/blocks.css` | Kiểu khối câu hỏi và hiệu ứng trong workspace. |
| `css/editor.css` | Modal và các điều khiển biểu mẫu cấu hình. |
| `css/player.css` | Thẻ Player, câu trả lời, Matching, giao diện sân khấu và kết quả. |
| `css/components.css` | Thành phần dùng chung như nút, tab, menu, toast và danh sách. |
| `css/coding.css` | Bảng lập trình khối lệnh. |

Matching Player dùng lưới CSS hai cột thay vì float. SVG overlay nằm tuyệt đối
trên lưới và nhận tọa độ từ nút nối thực tế, do đó thay đổi độ dài văn bản hoặc
kích thước màn hình không làm điểm nối rời khỏi nút.

### Hình học đường nối (Matching) — bản 2.4

Đường nối được vẽ trong **user space của SVG**, còn `getBoundingClientRect()`
trả về toạ độ đã bị biến đổi khi vùng chứa nằm trong một phép `scale`. Hai hệ
toạ độ này lệch nhau ngay khi modal cấu hình chạy animation `sbPopIn`
(scale `.6 → 1.06 → 1`) hoặc bản xem trước sân khấu dùng `transform: scale(...)`.

Vì vậy dự án dùng một đường đi duy nhất cho cả editor lẫn Player:

```text
toạ độ viewport (clientX/clientY)
        │  getScreenCTM().inverse()
        ▼
user space của thẻ <svg> overlay  ──►  thuộc tính "d" của <path>
```

| Hàm (trong `js/core/utils.js`) | Vai trò |
| --- | --- |
| `svgPointFromClient(svg, x, y)` | Đổi một điểm viewport sang user space của SVG (đảo ma trận affine của `getScreenCTM()`). |
| `matchConnectorPoints(svg, trái, phải)` | Trả về 4 toạ độ hai đầu đoạn nối (mép phải cúc trái ↔ mép trái cúc phải). |
| `matchConnectorPath(x1, y1, x2, y2)` | Dựng lệnh `d` của cung cong nối hai cột. |
| `syncSvgOverlaySize(svg, vùngChứa)` | Đặt kích thước overlay theo kích thước **bố cục** để 1 user unit = 1 px. |

Nhờ vậy đường nối bám chặt vào điểm nối ở mọi tỉ lệ, kể cả khi vùng chứa đang
chạy animation — không cần vẽ lại thủ công khi animation kết thúc.

### Vòng đời dữ liệu Matching

```text
block.data.pairs[]  { id, concept, explanations[] }
        │  deepClone  (prepareRuntimeBlock)
        ▼
bản sao runtime  ── applyToData() ──► render placeholder vào concept/explanations
        │                                (GIỮ NGUYÊN id và cấu trúc pairs)
        ▼
Player dựng hai cột  ◄── normalizeBlockData(d, 'matching')  (idempotent)
        │
        ▼
data.answers = DANH SÁCH MẢNG các cặp nối (runtime)
        [['c1', 'Giải thích A'], ['c1', 'Giải thích B'], ['c2', 'Giải thích A']]
                 ▲
                 └── thêm / gỡ qua matchingAddLink() / matchingRemoveLink()
```

`normalizeBlockData()` loay hoay đảm bảo `id` của mỗi khái niệm là duy nhất,
`explanationsAll` chứa đủ mọi giải thích đang được gắn (thiếu một giải thích
thì cột phải thiếu ô và không vẽ được đường nối) và `answers` ở đúng định
dạng danh sách mảng.

### Quan hệ nối ô nhiều-nhiều (bản 2.6)

`data.answers` là **danh sách mảng** các cặp nối `[idKháiNiệm, nộiDungGiảiThích]`.
Mỗi cặp là **một dây nối riêng**, nên:

* một khái niệm nối được **N** giải thích (N dây cùng xuất phát từ một nút);
* một giải thích nối được **N** khái niệm (N dây cùng neo vào một nút);
* **thêm** một cặp nối **không gỡ** bất kỳ cặp nào đã có.

| Hàm (trong `js/core/utils.js`) | Vai trò |
| --- | --- |
| `matchingNormalizeLinks(raw)` | Chuẩn hoá về danh sách mảng; đọc được cả định dạng cũ `{id: [exp, …]}`. |
| `matchingAddLink(links, id, exp)` | Thêm một cặp nối (bỏ qua nếu đã tồn tại). |
| `matchingRemoveLink(links, id, exp)` | Gỡ đúng một cặp nối. |
| `matchingRemoveLinksTo(links, exp)` | Gỡ mọi cặp nối đi tới một giải thích. |
| `matchingTargetsOf(links, id)` | Các giải thích đang nối với một khái niệm. |
| `matchingOwnersOf(links, exp)` | Các khái niệm đang nối với một giải thích. |
| `matchingOwnerCount(links, exp)` | Đếm số khái niệm đang nối với một giải thích. |

Chấm điểm so sánh **tập các cặp** `khái niệm|giải thích` nên tự động đúng với
quan hệ nhiều-nhiều: đúng khi tập cặp người chơi tạo ra trùng khít tập cặp
đáp án của tác giả.

Khi người chơi nộp câu trả lời trong Player, `buildMatchingAreaV3()` phân loại các
cặp theo đáp án cấu hình rồi vẽ lại SVG: cặp đã nối chính xác dùng
`.match-line.is-correct` (xanh), cặp người chơi nối sai dùng
`.match-line.is-wrong` (đỏ), và mỗi cặp đúng còn thiếu được vẽ bổ sung bằng
`.match-line.is-missing` (vàng). Các cặp còn thiếu chỉ được dựng sau khi nộp;
việc này không thay đổi đáp án runtime hay giao diện Editor.

### Tương tác nối ô trong Player

| Thao tác | Kết quả |
| --- | --- |
| Bấm nút bên trái | Chọn khái niệm + hiện dây nháp bám theo con trỏ. |
| Rê chuột / kéo sang nút phải | Dây nháp bám đúng nút phải đang rê; nút đích được tô sáng. |
| **Kéo từ nút trái sang nút phải** | **Thêm** cặp nối — các dây cũ giữ nguyên. |
| **Kéo từ nút phải sang nút trái** | **Thêm** cặp nối theo chiều ngược lại. |
| Kéo ra ngoài | Hủy thao tác, **không** xoá dữ liệu nối. |
| Bấm nút trái rồi bấm nút phải | Bật/tắt cặp nối giữa đúng hai ô đó. |
| Bấm nút phải đang nối (không chọn khái niệm) | Gỡ **mọi** cặp nối của nút đó. |
| Bấm nút phải chưa nối | Báo *"Kéo từ ô khái niệm bên trái sang ô này để nối."* |
| Nộp câu trả lời | Dây đúng xanh, dây sai đỏ; dây đáp án còn thiếu được bổ sung màu vàng. |

Nút bên trái hiện số giải thích đang nối; ô bên phải có huy hiệu số khái niệm
đang nối (`.match-badge`).

### Phân tách Editor ↔ Player cho câu hỏi nối ô (bản 2.5)

Hai giao diện cùng phục vụ một loại câu hỏi nhưng **cố tình khác nhau**:

| | Trình chỉnh sửa (`js/ui/editor.js`) | Chế độ chơi (`js/player/player.js`) |
| --- | --- | --- |
| Mục đích | Tác giả soạn cặp khái niệm – giải thích | Người chơi ghép cặp |
| Nút trên ô khái niệm | N cúc tròn (mỗi cúc = 1 giải thích đã nối) **+ 1 cúc "+"** | **Đúng 1 nút** làm điểm neo |
| Nút trên ô giải thích | 1 nút | 1 nút |
| Dây nối | Vẽ khi tác giả ghép cặp | Vẽ khi người chơi kéo; **1-n nhiều dây từ cùng một nút** |
| Lớp đánh dấu | `.match-2n-area.editor-match-2n` | `.match-2n-area.match-2n-player` |

Ranh giới này được giữ bằng **lớp đánh dấu `.match-2n-player`**: mọi kiểu CSS
riêng cho giao diện "1 nút / ô" đều gắn với lớp này, nên chúng không bao giờ
áp dụng lên giao diện thiết lập trong Editor.

```text
            ┌────────────────────────────┬─────────────────────────────┐
            │   TRÌNH CHỈNH SỬA          │      CHẾ ĐỘ CHƠI            │
            ├────────────────────────────┼─────────────────────────────┤
   khái niệm │  [1][2][+]  (nút "+" để    │      [1]  (1 nút duy nhất)  │
            │            thêm giải thích)  │      ↑ neo của mọi dây nối │
   giải thích│  [A]                      │      [A]  (1 nút duy nhất)  │
            └────────────────────────────┴─────────────────────────────┘
              .editor-match-2n                    .match-2n-player
              (KHÔNG đổi)                          (bản 2.5)
```

### Câu hỏi điền từ (Cloze)

Trong Editor, một textarea duy nhất trong nhóm “Tên / nội dung câu hỏi” nhận
nội dung đoạn văn với placeholder `{{1}}`, `{{2}}`, ...; không còn ô nhập tên
riêng hay trường “Nội dung đoạn văn” tách biệt cho Cloze. Danh sách đáp án theo
từng ô và nút thêm dòng nằm trong cùng nhóm. Khi thu thập dữ liệu, nội dung
textarea được lưu vào cả `data.question` và `data.paragraph` để tương thích với
luồng hiển thị và dữ liệu cũ; mỗi dòng đáp án được tách theo dấu chấm phẩy và
lưu vào `data.blanks[i].answers`. Dòng rỗng không bị loại bỏ, tránh làm lệch
chỉ số khi một chỗ trống chưa có đáp án.

Trong Player, số thứ tự placeholder ánh xạ tới `data.blanks[N - 1]`. Đáp án
người chơi và đáp án cấu hình đều được `trim()` rồi chuẩn hóa chữ thường trước
khi so khớp với từng phần tử của mảng đáp án hợp lệ. Sau khi nộp, ô đúng có
trạng thái xanh; ô sai hoặc trống có trạng thái đỏ. Một đáp án chuẩn được trình
bày bằng nhãn màu vàng, nhiều đáp án được đưa vào `<select>` màu vàng. Kể cả
khi mọi ô đều trống, người chơi vẫn có thể nộp để nhận phản hồi.
Vì đoạn văn được render trong vùng trả lời, tiêu đề câu hỏi Cloze bị ẩn để
không lặp lại nội dung có placeholder bên trên các ô điền.

`QuizCoding.applyToData()` render toàn bộ `blanks[].answers[]` vào bản runtime
và giữ `answer` đầu tiên làm bí danh tương thích dữ liệu cũ. Nếu chỉ giữ trường
đơn `answer`, phần chấm của Player sẽ không nhận được mảng đáp án, khiến câu
trả lời đúng bị đánh dấu sai và không có đáp án để dựng gợi ý.

### Câu hỏi chọn từ trong danh sách (Dropdown)

Editor dùng textarea “Nội dung câu hỏi” trong nhóm cấu hình chung, với
placeholder `{{1}}`, `{{2}}`, ... để xác định vị trí các danh sách chọn. Phần
cấu hình riêng chỉ chứa lựa chọn và radio đáp án đúng cho từng chỗ trống; không
có trường đoạn văn riêng, danh sách từ dùng chung hoặc thao tác sao chép chung.
Khi lưu, nội dung được ghi vào `data.question` và `data.paragraph` để Player và
dự án cũ tiếp tục tương thích. Các trường danh sách chung cũ vẫn được chuẩn hóa
khi mở dữ liệu cũ nhưng không xuất hiện trong Editor mới.

### Câu hỏi chọn vùng trên ảnh (Hotspot)

Mỗi `data.regions[]` giữ tọa độ `x`, `y`, `w`, `h` theo phần trăm và `shape`
(`rectangle` hoặc `circle`). Editor đổi được hình dạng theo từng vùng; vùng
tròn giữ tỉ lệ chiều rộng/chiều cao theo tỷ lệ khung ảnh để hiển thị tròn trên
ảnh có kích thước bất kỳ.

Player dựng ba lớp sau khi nộp: đáp án màu vàng, vùng người chơi màu đỏ và phần
giao màu xanh. Nhãn mỗi vùng ở lớp người chơi lấy trực tiếp từ `regions[].label`
cùng vùng đáp án, để tên trong Player trùng với nội dung cấu hình. Phần trăm
giao để chấm được tính từ diện tích thật, không từ
hộp bao: giao hai hình chữ nhật dùng diện tích giao hình chữ nhật, giao hai
hình tròn dùng công thức hình học hai hình tròn, giao hình tròn với hình chữ
nhật tích phân chính xác các dây cung theo từng đoạn. Lớp giao hiển thị bằng
mặt nạ hai hình lồng nhau để giữ nguyên biên dạng hình học.

Ordering Player đưa hàng kéo tạm ra `document.body` làm phần tử cố định theo
viewport, tránh sai lệch do tổ tiên có transform; hiệu ứng transform/animation
đầu vào được tắt trong lúc kéo để giữ đúng tọa độ ban đầu. Một khe giữ chỗ được
đưa qua các hàng thật theo tâm hàng kéo; FLIP chuyển động các hàng lân cận rồi
cho hàng kéo snap vào khe khi thả. Khi đúng, tất cả hàng chuyển xanh và bounce
đồng thời; khi sai, cả danh sách chuyển đỏ và shake, sau đó Bubble Sort trình
bày thứ tự đúng rồi chuyển các hàng sang xanh. CSS hỗ trợ
`prefers-reduced-motion`.

## Lớp giao diện điện thoại & cảm ứng (bản 2.7)

### 1. `css/responsive.css` — Lớp responsive tập trung

File này được nạp **cuối cùng** trong `index.html` nên mọi quy tắc ở đây
được ưu tiên cao nhất so với các file CSS gốc. Cấu trúc:

| Mục | Nội dung |
| --- | --- |
| 1. Biến dùng chung | `--app-vh` (100dvh có fallback 100vh), `--tap-min` (44px) |
| 1b. Chặn zoom mặc định | `touch-action: none` cho `#workspace-pane` / `#canvas-content` khi `pointer: coarse` |
| 2. Máy tính hẹp | 1280px: thu nhỏ cột toolbox & xem trước |
| 3. Máy tính bảng | ≤1000px: 3 cột ⇒ xếp dọc (toolbox → workspace → xem trước) |
| 4. Điện thoại ngang | ≤768px: thanh trên gọn, vùng làm việc cao hơn, nút ⚙️ luôn hiện |
| 5. Điện thoại dọc | ≤560px: 1 cột, thẻ câu hỏi gọn, Matching xếp 1 cột dọc |
| 6. Điện thoại rất nhỏ | ≤400px: tối giản hoá tối đa |
| 7. Thiết bị cảm ứng | `pointer: coarse`: nút ≥44px, bỏ hiệu ứng rê chuột, `touch-action: none` cho vùng kéo |
| 8–9. Modal cấu hình | Toàn màn hình trên điện thoại, chân modal dính đáy, cỡ chữ 16px (chống iOS tự phóng) |
| 10. Vùng lập trình khối | ≤900px: danh mục trên, 3 chương trình dưới |
| 11. Loại câu hỏi | Matching 1 cột dọc, Cloze/Dropdown giảm đệm, Hotspot nhỏ lại |
| 12. Phụ kiện cảm ứng | `.touch-drag-ghost`, `.is-touch-dragging`, `.is-touch-target` |
| 13. Xoay ngang | `orientation: landscape`: toolbar ngang 46px, workspace chiếm hết màn hình, cột xem trước ẩn |
| 14. Bảng xoay ngang | `max-height: 560px`: thu nhỏ khoảng trắng dọc |

**Nguyên tắc:** không đo bố cục bằng `window.innerWidth`; dùng `100dvh` +
`ResizeObserver` để tránh lỗi thanh địa chỉ trên iOS.

### 2. Bộ điều khiển cử chỉ (`setupTouchSupport()`)

Nằm trong `js/workspace/interactions.js`. Ba trạng thái cử chỉ:

```
GESTURE_BLOCK  → 1 ngón đang kéo một khối .dropped-block (KHÔNG pan)
GESTURE_PAN    → 1 ngón đang trượt nền trống
GESTURE_PINCH  → 2 ngón: vừa pan vừa zoom (tính toàn cộp)
```

Luồng xử lý:

```
pointerdown (trên #workspace-pane)
   ├─ đã có 2 ngón  → hủy kéo khối (trả về vị trí cũ) → GESTURE_PINCH
   ├─ chạm vào khối → GESTURE_BLOCK  (ghi nhớ originX/originY)
   └─ nền trống     → GESTURE_PAN    (ghi nhớ scrollLeft/scrollTop)

pointermove (trên document)
   ├─ GESTURE_PINCH → factor = khoảng cách mới / cũ → đổi currentScale
   │                   + giữ điểm neo tại tâm 2 ngón + pan theo tâm 2 ngón
   ├─ GESTURE_BLOCK → block.x/y = origin + delta/currentScale
   └─ GESTURE_PAN   → scrollLeft/Top = giá trị đầu - delta

pointerup (trên document)
   └─ GESTURE_BLOCK → thả ngoài vùng / lên vùng xoá ⇒ xoá khối; ngược lại sắp xếp lại
```

**Điểm mấu chốt:** `pointermove` và `pointerup` lắng nghe ở `document`, không
phải ở `#workspace-pane`, vì ngón tay có thể rời khỏi phần tử ban đầu trong
lúc kéo. Nếu lắng nghe ở `#workspace-pane` thì khối sẽ "rơi" giữa chừng.

### 3. Chế độ chạm-đặt trong vùng lập trình khối

`js/coding/coding-ui.js` bổ sung biến `touchPick` và các hàm:

| Hàm | Vai trò |
| --- | --- |
| `highlightTouchPick()` | Tô sáng khối đang chọn + làm nổi các khe/ổ nhận hợp lệ |
| `clearTouchPick()` | Xoá trạng thái chọn |
| `touchPickShape()` / `touchPickNode()` | Lấy shape và node của khối đang chọn |
| `canDropTouchToGap()` / `canDropTouchToSlot()` | Kiểm tra quy tắc thả (giống hàm bản HTML5) |
| `takeTouchPickNode()` | Gỡ khối khỏi vị trí cũ, ghi nhớ `__fromList` / `__fromIndex` |
| `dropTouchPickToGap()` / `dropTouchPickToSlot()` / `dropTouchPickToPalette()` | Đặt khối / xoá khối |

### 4. Các nút giao diện mới (bản 2.7)

| Nút | Vị trí | Hàm xử lý | Hành vi |
| --- | --- | --- | --- |
| `#fullscreen-btn` | Thanh trên cùng | `setupFullscreenToggle()` | Bật/tắt toàn màn hình; theo dõi `fullscreenchange` để luôn hiện đúng trạng thái |
| `#toolbox-toggle-btn` | Góc phải thanh tab toolbox | `setupToolboxToggle()` | Dọc: thu gọn cột toolbox (`.is-collapsed`, 42px). Ngang: mở/thu danh sách khối (`.is-expanded-mobile`) |
| `.qi-delete-btn` | Góc trên trái mỗi câu hỏi trong tab "Câu hỏi" | Trong `renderQuestionList()` | Xoá nhanh câu hỏi khỏi danh sách và workspace |

> **Lưu ý kỹ thuật:** `setupToolboxToggle()` phải dùng media query
> `(orientation: landscape) and (max-width: 1000px)` — **không** dùng
> `orientation: landscape` đơn thuần, vì màn hình máy tính cũng có hướng ngang.

## Số liệu ngẫu nhiên & người chơi giả (bản 2.9)

### Dữ liệu cấu hình trong `block.data`

```text
randomVars      [{ name, mode: 'range',   min, max, step, nonZero }
                 { name, mode: 'formula', expr }
                 { name, mode: 'list',    list: 'An, Bình, Chi' }]
randomCondition 'a > b'                       (tuỳ chọn)
autoAnswer      { enabled, expr, count, spread, distractors }   (chỉ trắc nghiệm)
```

`min/max/step` nhận số **hoặc biểu thức** tham chiếu biến khai báo phía trên
(ví dụ `max: 'a'`). Biến được sinh theo thứ tự khai báo.

### Vòng đời một lượt chơi

```text
prepareRuntimeBlock(block)
   └─ createContext()
        ├─ biến chương trình = 0, biến hệ thống "Thời gian"/"Điểm"
        └─ QuizRandom.generate()  → sinh randomVars, thử lại ≤ 300 lần tới khi
                                    thoả randomCondition (lỗi ⇒ ctx.randomError)
   └─ runStack('setup')           → khối lệnh vẫn đọc/ghi được các biến này
   └─ applyToData()
        ├─ renderTemplate(): {{a}} → biến; {{a + b}} → QuizRandom.evaluate()
        │                    ({{1}} của Cloze/Dropdown giữ nguyên)
        └─ trắc nghiệm + autoAnswer.enabled → buildAutoOptions():
             đáp án đúng = expr; nhiễu = công thức tự nhập + số quanh đáp án
             (± spread đơn vị, không trùng, không âm nếu đáp án ≥ 0) → xáo trộn
```

Mọi thứ chạy trên **bản sao runtime** nên dữ liệu Builder không đổi. Bộ tính
biểu thức chỉ hiểu số, chuỗi, biến, toán tử `+ - * / % ^ × ÷`, so sánh, logic
(`và`/`hoặc`/`không`) và danh sách hàm cố định (`round`, `floor`, `ceil`,
`abs`, `sqrt`, `pow`, `min`, `max`, `random`, `ucln`/`gcd`, `bcnn`/`lcm`).
Dải chữ cái của tên biến loại trừ `×` (U+00D7) và `÷` (U+00F7).

### Ghost Arena (1–20 Ghost, Đồng bộ & IndexedDB)

- `js/ghost/ghost-profiles.js`: `GHOST_ROSTER` (20 Ghost cố định: `Ace` → `Ember`), `createGhostRng(seed)` (Mulberry32) và `GhostTimeGenerator` (`computeBaseRatio`, `generatePhaseNoises` cho `Cipher`/`Mochi`/`Chaos`, `generateFinishTime`).
- `js/ghost/ghost-storage.js`: ID cố định cho quiz/câu hỏi/đáp án, tự động tăng `block.data.version` qua `bumpQuestionVersionIfChanged()`, giữ nguyên `scoringSignature` khi đảo thứ tự câu hỏi, `QuizGhostDB` trên IndexedDB 7 stores (`quizzes`, `quizRevisions`, `sessions`, `answerEvents`, `leaderboards`, `statistics`, `ghostSettings`), xuất/nhập JSON + ZIP thuần JS (`buildGhostZipBlob`/`parseGhostZipBuffer`) với Xem trước và Merge/Replace.
- `js/ghost/ghost-arena.js`: `GhostArena` (`prepareMatch` với `realGhosts = min(N, top20)`, chế độ `mix` 70/30 theo tính cách hoặc `replay`, mô phỏng 4 cấp cho câu hỏi mới, `scoreParticipant` dùng chung cho người chơi và Ghost) cùng 3 modal (`openGhostLobbyModal`, `openGhostLeaderboardModal`, `openGhostDataModal`).
- `js/player/player.js` + `js/player/bots.js`: đồng hồ chung và chờ đồng bộ (`.is-awaiting-sync`) — không lộ đáp án khi Ghost đang chạy; chốt kết quả khi tất cả xong hoặc hết giờ, hiện tăng/giảm hạng, lời thoại theo tính cách và tự lưu lượt chơi thật vào Top 20.

### Người chơi giả (tương thích ngược)

```text
startQuiz()          → botsResetMatch(shell)   tạo bot + chèn .quiz-race
showQuestion(i)      → botsStartQuestion()     quyết định trước đúng/sai, thời
                                               điểm nộp; hẹn giờ hiện dấu ✓
applyQuestionResult()→ botsResolveQuestion()   chấm bot bằng QuizCoding.award()
                                               trên BẢN SAO ctx, cập nhật bảng (FLIP)
showResultScreen()   → botsBuildRankingHtml()  bảng xếp hạng chung cuộc
stopQuiz()           → botsStopTimers()
```

| Mức | Xác suất đúng | Thời điểm nộp (tỉ lệ thời gian) |
| --- | --- | --- |
| Dễ | 35–55% | 45–92% |
| Vừa | 58–75% | 30–78% |
| Khó | 80–93% | 15–55% |
| Hỗn hợp | Mỗi bot một mức, luân phiên | — |

Xếp hạng: điểm → số câu đúng → tổng giây còn lại ở các câu đúng (nhanh hơn
đứng trên) → người chơi thật. Khi tắt "Hiện điểm ngay", bảng trực tiếp hiện
`?` thay cho điểm.

> **Bắt buộc:** không gọi `QuizCoding.award()` trực tiếp trên runtime block
> cho bot — hàm này ghi biến hệ thống vào `ctx` và sẽ làm sai "Thời gian" của
> người chơi thật.

### Lớp hiển thị Player trên điện thoại

Ở bề rộng ≤ 1000px, `#player-view` được nâng lên `z-index: 650` (và `.sb-toast`
lên 900) trong `css/responsive.css` để nằm trên `.mobile-root` (500). Trước bản
2.9, nút "Chạy thử" trên điện thoại chạy ván chơi nhưng bị lớp mobile che.

## Kiểm thử

- `tests/syntax-check.js`: kiểm tra tài nguyên, cú pháp JavaScript, thứ tự
  nạp script và thứ tự nạp CSS (`responsive.css` phải trước `mobile.css`).
- `tests/e2e-cdp.js`: kiểm thử tương tác trình duyệt qua Chrome DevTools
  Protocol, bao gồm double-click/triple-click, bố cục Matching Player,
  **mục 15 — giao diện điện thoại & cảm ứng**, **mục 21 — lớp giao diện
  điện thoại chuyên biệt (bản 2.8)** và **mục 22 — số liệu ngẫu nhiên &
  người chơi giả (bản 2.9)**.
- `tests/scope-check.js`: kiểm tra phạm vi và cấu trúc theo các quy tắc dự án.

### Mục 15 — Kiểm thử giao diện điện thoại & cảm ứng

Bộ test dùng `Emulation.setDeviceMetricsOverride` của CDP để mô phỏng:

| Nhóm | Nội dung |
| --- | --- |
| 15a | Sự tồn tại của `#fullscreen-btn`, `#toolbox-toggle-btn`, module `touch.js`, file `responsive.css` và nút xoá `.qi-delete-btn` |
| 15b | Nút "x" xoá đúng câu hỏi khỏi cả danh sách và workspace |
| 15c | Nút mũi tên thu gọn / mở rộng cột toolbox (320px ⇄ 42px) |
| 15d | Bố cục ở **390×844 (xoay dọc)** và **844×390 (xoay ngang)**: không tràn ngang, toolbox nằm trên, vùng làm việc nằm gọn trong khung, nút ≥36px |
| 15e | **1 ngón** kéo khối ⇒ khối dịch đúng và **không** pan vùng làm việc |
| 15f | **2 ngón** tách ra ⇒ phóng to; 2 ngón túm lại ⇒ thu nhỏ |

Sau mục 15, bộ test gọi `Emulation.clearDeviceMetricsOverride()` để trả về
kích thước máy tính cho các bước còn lại.

### Mục 21 — Giao diện điện thoại chuyên biệt (bản 2.8)

| Nhóm | Nội dung kiểm tra |
| --- | --- |
| 21a | Lớp mobile được dựng, hiện khi bề rộng ≤1000px, đủ 6 API, đã nạp `mobile.css`, giao diện PC còn nguyên trong DOM |
| 21b | CRUD danh sách dọc + danh sách PC cập nhật song song (cùng `blocks[]`) |
| 21c | Bottom Sheet: 6 loại câu hỏi, 2 vị trí chèn, nhớ vị trí, thêm đúng chỗ, đóng lại sau khi chọn |
| 21d | Trang cấu hình: nhóm thu gọn, ô nhập, tab Lập trình khối, Lưu ghi đúng `block.data` |
| 21e | Hủy bỏ: đóng trang và không ghi dữ liệu đã sửa |
| 21f | Xem trước: thẻ read-only, nút Chạy thử, thanh tiến trình, bộ đếm |
| 21g | Trạng thái lưu = "đang lưu" |
| 21h | Quay lại desktop: mọi lớp phủ đóng, bố cục PC nguyên trạng, dữ liệu không mất |

### Mục 22 — Số liệu ngẫu nhiên & người chơi giả (bản 2.9)

| Nhóm | Nội dung kiểm tra |
| --- | --- |
| 22a | 40 lượt sinh đề: đề thay đúng số, đề khác nhau, điều kiện luôn thoả, đáp án đúng = công thức, 4 lựa chọn không trùng, vị trí đáp án đúng thay đổi, dữ liệu gốc không đổi |
| 22b | Cloze giữ `{{1}}` và tính đáp án `{{a*b}}`; Dropdown render `blanks[].options/correct`; chặn mã tuỳ ý; `0.1 + 0.2 = 0.3`; hàm `round`/`ucln` |
| 22c | Editor: thêm biến (gợi ý a, b), đổi kiểu, đánh dấu tên sai, "Xem thử một đề" không ghi dữ liệu, Lưu ghi đủ cấu hình |
| 22d | Bảng xếp hạng trực tiếp (3 bot + bạn), dấu ✓ khi bot nộp, chấm bot không ghi đè "Thời gian", sắp xếp đúng, bảng chung cuộc, tắt bot ⇒ không có bảng |
| 22e | 390×844: đủ 9 chip, không tràn ngang, cuộn ngang trong khung, ván chơi nằm trên lớp mobile |

Lần chạy hiện tại: kiểm tra cú pháp và phạm vi đạt (**25** file JS); E2E đạt **318/324** — toàn bộ **36** kiểm tra của mục 22 và **12** kiểm tra của mục 23 (Ghost Arena, gồm điểm rút dần theo thời gian & bảng xếp hạng tốc độ/mốc thời gian + nút Câu tiếp theo sau mỗi câu) **đều đạt**. Sáu kiểm tra chưa đạt là lỗi thanh thời gian đã có từ trước. Chi tiết nằm ở `tests/last-run.txt`.
