/* ============================================================================
 *  tests/syntax-check.js — KIỂM TRA NHANH CẤU TRÚC DỰ ÁN (không cần Chrome)
 *  ---------------------------------------------------------------------------
 *  Cách chạy:  node tests/syntax-check.js
 *
 *  Nội dung kiểm tra:
 *    1. Mọi file <script src> / <link href> trong index.html đều tồn tại.
 *    2. Tất cả file .js trong thư mục js/ đều hợp lệ cú pháp (dùng vm.Script).
 *    3. Các module bắt buộc phải có (engine, ui, player, app...).
 *    4. index.html nạp script theo đúng thứ tự phụ thuộc.
 *
 *  Ưu điểm: chạy vài giây, dùng được trong CI mà không cần trình duyệt.
 * ========================================================================== */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
let failed = 0;

function ok(label, detail) {
    console.log('  ✅ ' + label + (detail ? '  →  ' + detail : ''));
}

function no(label, detail) {
    failed += 1;
    console.log('  ❌ ' + label + (detail ? '  →  ' + detail : ''));
}

/* --------------------------------------------------------------------------
 * 1. Kiểm tra các tài nguyên được index.html tham chiếu
 * ------------------------------------------------------------------------ */
console.log('--- 1. TÀI NGUYÊN TRONG index.html ---');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const refs = [];
html.replace(/<script[^>]+src="([^"]+)"/g, function (_, src) { refs.push(src); return _; });
html.replace(/<link[^>]+href="([^"]+\.css)"/g, function (_, href) { refs.push(href); return _; });

let missing = 0;
refs.forEach(function (rel) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) {
        missing += 1;
        no('Thiếu file: ' + rel);
    }
});
if (missing === 0) ok('Đủ ' + refs.length + ' file CSS/JS được tham chiếu');

/* --------------------------------------------------------------------------
 * 2. Kiểm tra cú pháp toàn bộ file JS
 * ------------------------------------------------------------------------ */
console.log('');
console.log('--- 2. CÚ PHÁP JAVASCRIPT ---');
const jsFiles = [];

(function walk(dir) {
    fs.readdirSync(dir).forEach(function (name) {
        const full = path.join(dir, name);
        if (fs.statSync(full).isDirectory()) walk(full);
        else if (name.endsWith('.js')) jsFiles.push(full);
    });
})(path.join(ROOT, 'js'));

jsFiles.sort().forEach(function (file) {
    const code = fs.readFileSync(file, 'utf8');
    try {
        new vm.Script(code, { filename: file });
        ok(path.relative(ROOT, file), code.split('\n').length + ' dòng');
    } catch (err) {
        no(path.relative(ROOT, file), err.message);
    }
});

/* --------------------------------------------------------------------------
 * 3. Các module bắt buộc
 * ------------------------------------------------------------------------ */
console.log('');
console.log('--- 3. MODULE BẮT BUỘC ---');
const required = [
    'js/core/utils.js',
    'js/ghost/ghost-profiles.js',
    'js/ghost/ghost-storage.js',
    'js/core/block-types.js',
    'js/core/random-vars.js',      // bản 2.9: số liệu ngẫu nhiên
    'js/core/state.js',
    'js/workspace/geometry.js',
    'js/workspace/block-manager.js',
    'js/workspace/interactions.js',
    'js/ui/render.js',
    'js/ui/editor.js',
    'js/ui/symbols.js',
    'js/ui/random-editor.js',      // bản 2.9: form số liệu ngẫu nhiên
    'js/coding/coding-engine.js',
    'js/coding/coding-ui.js',
    'js/player/player.js',
    'js/ghost/ghost-arena.js',
    'js/player/bots.js',           // bản 2.9: người chơi giả
    'js/app/app.js',
    // Lớp giao diện điện thoại (bản 2.8)
    'js/mobile/mobile-store.js',
    'js/mobile/mobile-list.js',
    'js/mobile/mobile-editor.js',
    'js/mobile/mobile-coding.js',
    'js/mobile/mobile-player.js',
    'js/mobile/mobile-ui.js'
];

required.forEach(function (rel) {
    if (fs.existsSync(path.join(ROOT, rel))) ok(rel);
    else no('Thiếu module: ' + rel);
});

/* --------------------------------------------------------------------------
 * 4. Thứ tự nạp script
 * ------------------------------------------------------------------------ */
console.log('');
console.log('--- 4. THỨ TỰ NẠP SCRIPT ---');
const order = [];
html.replace(/<script[^>]+src="(js\/[^"]+)"/g, function (_, src) { order.push(src); return _; });

function before(a, b, label) {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    if (ia !== -1 && ib !== -1 && ia < ib) ok(label, a + ' trước ' + b);
    else no(label, 'thứ tự sai: ' + a + ' / ' + b);
}

before('js/core/utils.js', 'js/core/state.js', 'utils trước state');
before('js/core/block-types.js', 'js/workspace/block-manager.js', 'block-types trước block-manager');
before('js/workspace/block-manager.js', 'js/ui/editor.js', 'workspace trước editor');
before('js/coding/coding-engine.js', 'js/coding/coding-ui.js', 'engine trước coding-ui');
before('js/coding/coding-ui.js', 'js/app/app.js', 'coding-ui trước app (khởi tạo)');
before('js/player/player.js', 'js/app/app.js', 'player trước app (khởi tạo)');
// Bản 2.9: số liệu ngẫu nhiên & người chơi giả
before('js/ghost/ghost-profiles.js', 'js/core/random-vars.js', 'PRNG trước random-vars');
before('js/core/random-vars.js', 'js/coding/coding-engine.js', 'random-vars trước coding-engine');
before('js/ui/editor.js', 'js/ui/random-editor.js', 'editor trước random-editor');
before('js/ui/symbols.js', 'js/ui/editor.js', 'bảng ký hiệu trước form');
before('js/player/player.js', 'js/ghost/ghost-arena.js', 'player trước ghost-arena');
before('js/ghost/ghost-profiles.js', 'js/ghost/ghost-storage.js', 'ghost-profiles trước ghost-storage');
before('js/ghost/ghost-storage.js', 'js/ghost/ghost-arena.js', 'ghost-storage trước ghost-arena');
before('js/ghost/ghost-arena.js', 'js/player/bots.js', 'ghost-arena trước bots');
before('js/player/player.js', 'js/player/bots.js', 'player trước bots');
before('js/player/bots.js', 'js/app/app.js', 'bots trước app (khởi tạo)');
// Bản 2.8: lớp mobile nạp SAU app.js (dùng handleFileAction, scheduleAutoSave...)
before('js/app/app.js', 'js/mobile/mobile-store.js', 'app trước mobile (khởi tạo)');
before('js/mobile/mobile-list.js', 'js/mobile/mobile-editor.js', 'mobile-list trước mobile-editor');
before('js/mobile/mobile-editor.js', 'js/mobile/mobile-coding.js', 'mobile-editor trước mobile-coding');
before('js/mobile/mobile-coding.js', 'js/mobile/mobile-player.js', 'mobile-coding trước mobile-player');

/* --------------------------------------------------------------------------
 * 5. Thứ tự nạp CSS (bản 2.8)
 * ------------------------------------------------------------------------ */
console.log('');
console.log('--- 5. THỨ TỰ NẠP CSS ---');
const cssOrder = [];
html.replace(/<link[^>]+href="(css\/[^"]+\.css)"/g, function (_, href) { cssOrder.push(href); return _; });

function cssBefore(a, b, label) {
    const ia = cssOrder.indexOf(a);
    const ib = cssOrder.indexOf(b);
    if (ia !== -1 && ib !== -1 && ia < ib) ok(label, a + ' trước ' + b);
    else no(label, 'thứ tự sai: ' + a + ' / ' + b);
}

cssBefore('css/responsive.css', 'css/mobile.css', 'responsive.css trước mobile.css (mobile thắng)');

/* --------------------------------------------------------------------------
 * TỔNG KẾT
 * ------------------------------------------------------------------------ */
console.log('');
console.log('================ KẾT QUẢ ================');
console.log(failed === 0
    ? '  ✅ CẤU TRÚC DỰ ÁN HỢP LỆ (' + jsFiles.length + ' file JS)'
    : '  ❌ CÓ ' + failed + ' LỖI CẤU TRÚC');
console.log('=========================================');

process.exitCode = failed === 0 ? 0 : 1;
