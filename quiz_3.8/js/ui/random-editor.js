/* ============================================================================
 *  MODULE: js/ui/random-editor.js — CẤU HÌNH SỐ LIỆU NGẪU NHIÊN (bản 2.9)
 *  ---------------------------------------------------------------------------
 *  Dựng mục "🎲 Số liệu ngẫu nhiên" trong form cấu hình của MỌI loại câu hỏi:
 *    - Danh sách biến: tên + kiểu (số ngẫu nhiên / công thức / danh sách).
 *    - Điều kiện ràng buộc (ví dụ a > b) — sinh lại tới khi thoả.
 *    - Trắc nghiệm: tự tạo đáp án đúng từ công thức + đáp án nhiễu, vị trí
 *      đáp án đúng ngẫu nhiên.
 *    - Nút "Xem thử đề" sinh một bộ số mẫu ngay trong form.
 *
 *  Dữ liệu ghi vào block.data (xem js/core/random-vars.js):
 *      randomVars[], randomCondition, autoAnswer{}
 *
 *  Form này được renderEditorFormInto() (js/ui/editor.js) chèn vào, nên PC
 *  và lớp mobile (js/mobile/mobile-editor.js) dùng chung một giao diện.
 *  Mọi sự kiện gắn TRỰC TIẾP lên phần tử của mục (không dùng data-action)
 *  để không đụng bộ xử lý uỷ quyền setupEditorEvents().
 * ========================================================================== */

/** Các kiểu biến hiển thị trong hộp chọn */
var RANDOM_VAR_MODES = [
    { value: 'range', label: 'Số ngẫu nhiên' },
    { value: 'formula', label: 'Công thức' },
    { value: 'list', label: 'Chọn từ danh sách' }
];

/**
 * Dựng một dòng biến ngẫu nhiên.
 * @param {Object} def - { name, mode, min, max, step, nonZero, expr, list }
 * @returns {HTMLElement} phần tử .rv-row
 */
function buildRandomVarRow(def) {
    var d = def || {};
    var mode = d.mode || 'range';
    var modeOptions = RANDOM_VAR_MODES.map(function (m) {
        return '<option value="' + m.value + '"' + (m.value === mode ? ' selected' : '') + '>'
            + escapeHtml(m.label) + '</option>';
    }).join('');

    function val(v, fallback) {
        return escapeHtml(v === undefined || v === null ? fallback : String(v));
    }

    var row = htmlToElement(
        '<div class="rv-row" data-mode="' + mode + '">'
        + '<input type="text" class="form-input rv-name" data-rv="name" value="' + val(d.name, '') + '"'
        +   ' placeholder="Tên biến" aria-label="Tên biến" autocomplete="off" spellcheck="false">'
        + '<select class="form-select rv-mode" data-rv="mode" aria-label="Kiểu biến">' + modeOptions + '</select>'
        + '<div class="rv-params" data-for="range">'
        +   '<label class="rv-field"><span>Từ</span><input type="text" class="form-input" data-rv="min" value="' + val(d.min, 1) + '" inputmode="decimal"></label>'
        +   '<label class="rv-field"><span>Đến</span><input type="text" class="form-input" data-rv="max" value="' + val(d.max, 10) + '" inputmode="decimal"></label>'
        +   '<label class="rv-field"><span>Bước</span><input type="text" class="form-input" data-rv="step" value="' + val(d.step, 1) + '" inputmode="decimal"></label>'
        +   '<label class="rv-check"><input type="checkbox" data-rv="nonZero"' + (d.nonZero ? ' checked' : '') + '><span>Khác 0</span></label>'
        + '</div>'
        + '<div class="rv-params" data-for="formula">'
        +   '<input type="text" class="form-input" data-rv="expr" value="' + val(d.expr, '') + '"'
        +   ' placeholder="Ví dụ: a + b" aria-label="Công thức" spellcheck="false">'
        + '</div>'
        + '<div class="rv-params" data-for="list">'
        +   '<input type="text" class="form-input" data-rv="list" value="' + val(d.list, '') + '"'
        +   ' placeholder="Ví dụ: An, Bình, Chi" aria-label="Danh sách giá trị">'
        + '</div>'
        + '<button type="button" class="icon-btn rv-remove" data-rv-action="remove" aria-label="Xoá biến" title="Xoá biến">✕</button>'
        + '</div>'
    );
    syncRandomVarRowMode(row);
    return row;
}

/** Chỉ hiện nhóm tham số ứng với kiểu biến đang chọn. */
function syncRandomVarRowMode(row) {
    var select = row.querySelector('[data-rv="mode"]');
    var mode = select ? select.value : 'range';
    row.dataset.mode = mode;
    row.querySelectorAll('.rv-params').forEach(function (p) {
        p.hidden = p.dataset.for !== mode;
    });
}

/** Đánh dấu tên biến sai cú pháp hoặc bị trùng. */
function validateRandomVarNames(section) {
    var seen = {};
    section.querySelectorAll('.rv-row').forEach(function (row) {
        var input = row.querySelector('[data-rv="name"]');
        var name = input ? input.value.trim() : '';
        var bad = name !== '' && (!QuizRandom.isValidName(name) || seen[name]);
        if (name) seen[name] = true;
        if (input) {
            input.classList.toggle('is-invalid', !!bad);
            input.title = bad ? 'Tên biến chỉ gồm chữ, số, gạch dưới, không bắt đầu bằng số và không trùng nhau' : '';
        }
    });
}

/**
 * Dựng mục "Số liệu ngẫu nhiên" cho form cấu hình.
 * @param {Object} block - khối câu hỏi đang chỉnh sửa
 * @returns {HTMLElement} phần tử .random-form
 */
function buildRandomForm(block) {
    var d = block.data || {};
    var isChoice = block.type === 'multiple-choice' || block.type === 'multi-answer';
    var auto = d.autoAnswer || {};

    var section = htmlToElement(
        '<div class="random-form">'
        + '<div class="section-title orange">🎲 Số liệu ngẫu nhiên</div>'
        + '<p class="rv-intro">Mỗi lượt chơi, các biến nhận giá trị mới. Dùng <code>{{a}}</code> hoặc '
        +   'biểu thức như <code>{{a + b}}</code> trong đề bài, đáp án và ghi chú.</p>'
        + '<div class="rv-list"></div>'
        + '<button type="button" class="btn btn-add rv-add" data-rv-action="add">+ Thêm biến</button>'
        + '<div class="form-group rv-condition">'
        +   '<label>Điều kiện ràng buộc (không bắt buộc)</label>'
        +   '<input type="text" class="form-input" data-rv="condition" spellcheck="false"'
        +   ' placeholder="Ví dụ: a > b và a - b < 10">'
        +   '<div class="form-hint">Bộ số không thoả điều kiện sẽ được sinh lại.</div>'
        + '</div>'
        + '</div>'
    );

    var list = section.querySelector('.rv-list');
    (Array.isArray(d.randomVars) ? d.randomVars : []).forEach(function (def) {
        list.appendChild(buildRandomVarRow(def));
    });
    section.querySelector('[data-rv="condition"]').value = d.randomCondition || '';

    /* --- Trắc nghiệm: tự tạo đáp án từ công thức --- */
    if (isChoice) {
        var autoBox = htmlToElement(
            '<div class="rv-auto">'
            + '<div class="switch-row"><span>Tự tạo đáp án từ công thức (đáp án đúng nằm ở vị trí ngẫu nhiên)</span></div>'
            + '<div class="rv-auto-fields">'
            +   '<div class="form-group">'
            +     '<label>Công thức đáp án đúng</label>'
            +     '<input type="text" class="form-input" data-rv="autoExpr" spellcheck="false" placeholder="Ví dụ: a + b">'
            +   '</div>'
            +   '<div class="form-row">'
            +     '<div class="form-group"><label>Số lựa chọn</label>'
            +       '<input type="number" class="form-input" data-rv="autoCount" min="2" max="8" step="1"></div>'
            +     '<div class="form-group"><label>Đáp án nhiễu lệch tối đa</label>'
            +       '<input type="number" class="form-input" data-rv="autoSpread" min="1" max="100" step="1"></div>'
            +   '</div>'
            +   '<div class="form-group">'
            +     '<label>Đáp án nhiễu tự nhập (không bắt buộc)</label>'
            +     '<textarea class="form-textarea" data-rv="autoDistractors" rows="2" spellcheck="false"'
            +     ' placeholder="Mỗi dòng một công thức, ví dụ: a - b"></textarea>'
            +     '<div class="form-hint">Dùng cho các lỗi sai thường gặp. Phần còn thiếu được sinh quanh đáp án đúng. '
            +     'Khi bật, danh sách đáp án bên trên chỉ dùng khi công thức bị lỗi.</div>'
            +   '</div>'
            + '</div>'
            + '</div>'
        );
        var sw = htmlToElement('<label class="switch"><input type="checkbox" data-rv="autoEnabled"'
            + (auto.enabled ? ' checked' : '') + '><span class="switch-slider"></span></label>');
        autoBox.querySelector('.switch-row').appendChild(sw);
        autoBox.querySelector('[data-rv="autoExpr"]').value = auto.expr || '';
        autoBox.querySelector('[data-rv="autoCount"]').value = auto.count || 4;
        autoBox.querySelector('[data-rv="autoSpread"]').value = auto.spread || 5;
        autoBox.querySelector('[data-rv="autoDistractors"]').value = auto.distractors || '';
        var fields = autoBox.querySelector('.rv-auto-fields');
        var toggle = sw.querySelector('input');
        fields.hidden = !toggle.checked;
        toggle.addEventListener('change', function () { fields.hidden = !toggle.checked; });
        section.appendChild(autoBox);
    }

    /* --- Xem thử đề --- */
    section.appendChild(htmlToElement(
        '<div class="rv-preview-bar">'
        + '<button type="button" class="btn btn-ghost rv-preview-btn" data-rv-action="preview">🎲 Xem thử một đề</button>'
        + '</div>'
    ));
    section.appendChild(htmlToElement('<div class="rv-preview" hidden aria-live="polite"></div>'));

    /* --- Sự kiện --- */
    section.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-rv-action]');
        if (!btn || !section.contains(btn)) return;
        var action = btn.dataset.rvAction;
        if (action === 'add') {
            var row = buildRandomVarRow({ name: suggestRandomVarName(section), mode: 'range', min: 1, max: 10, step: 1 });
            list.appendChild(row);
            var nameInput = row.querySelector('[data-rv="name"]');
            if (nameInput) nameInput.focus();
            validateRandomVarNames(section);
        } else if (action === 'remove') {
            var r = btn.closest('.rv-row');
            if (r) r.remove();
            validateRandomVarNames(section);
        } else if (action === 'preview') {
            renderRandomPreview(block, section);
        }
    });
    section.addEventListener('change', function (e) {
        if (e.target.matches('[data-rv="mode"]')) syncRandomVarRowMode(e.target.closest('.rv-row'));
    });
    section.addEventListener('input', function (e) {
        if (e.target.matches('[data-rv="name"]')) validateRandomVarNames(section);
    });

    validateRandomVarNames(section);
    return section;
}

/** Gợi ý tên biến kế tiếp: a, b, c, ... */
function suggestRandomVarName(section) {
    var used = {};
    section.querySelectorAll('[data-rv="name"]').forEach(function (i) { used[i.value.trim()] = true; });
    var letters = 'abcdefghkmnpqrstuvwxyz';
    for (var i = 0; i < letters.length; i++) {
        if (!used[letters[i]]) return letters[i];
    }
    return 'bien' + (section.querySelectorAll('.rv-row').length + 1);
}

/** Đọc một ô tham số: số nếu là số, ngược lại giữ chuỗi (cho phép biểu thức). */
function readRandomParam(row, key, fallback) {
    var el = row.querySelector('[data-rv="' + key + '"]');
    var raw = el ? el.value.trim() : '';
    if (raw === '') return fallback;
    var n = Number(raw.replace(',', '.'));
    return isFinite(n) ? n : raw;
}

/**
 * Ghi cấu hình số liệu ngẫu nhiên từ form vào dữ liệu câu hỏi.
 * Không có mục .random-form (form khác) ⇒ giữ nguyên dữ liệu cũ.
 *
 * @param {HTMLElement} form - vùng chứa form cấu hình
 * @param {Object} d - block.data
 */
function collectRandomSettings(form, d) {
    var section = form ? form.querySelector('.random-form') : null;
    if (!section || !d) return;

    var vars = [];
    section.querySelectorAll('.rv-row').forEach(function (row) {
        var name = (row.querySelector('[data-rv="name"]') || {}).value || '';
        name = name.trim();
        if (!name) return;
        var mode = (row.querySelector('[data-rv="mode"]') || {}).value || 'range';
        var def = { name: name, mode: mode };
        if (mode === 'range') {
            def.min = readRandomParam(row, 'min', 1);
            def.max = readRandomParam(row, 'max', 10);
            def.step = readRandomParam(row, 'step', 1);
            var nz = row.querySelector('[data-rv="nonZero"]');
            def.nonZero = !!(nz && nz.checked);
        } else if (mode === 'formula') {
            def.expr = ((row.querySelector('[data-rv="expr"]') || {}).value || '').trim();
        } else {
            def.list = ((row.querySelector('[data-rv="list"]') || {}).value || '').trim();
        }
        vars.push(def);
    });
    d.randomVars = vars;

    var cond = section.querySelector('[data-rv="condition"]');
    d.randomCondition = cond ? cond.value.trim() : '';

    var autoToggle = section.querySelector('[data-rv="autoEnabled"]');
    if (autoToggle) {
        var count = parseInt((section.querySelector('[data-rv="autoCount"]') || {}).value, 10);
        var spread = parseInt((section.querySelector('[data-rv="autoSpread"]') || {}).value, 10);
        d.autoAnswer = {
            enabled: !!autoToggle.checked,
            expr: ((section.querySelector('[data-rv="autoExpr"]') || {}).value || '').trim(),
            count: isFinite(count) ? Math.max(2, Math.min(8, count)) : 4,
            spread: isFinite(spread) ? Math.max(1, Math.min(100, spread)) : 5,
            distractors: ((section.querySelector('[data-rv="autoDistractors"]') || {}).value || '').trim()
        };
    }
}

/** Tìm vùng chứa toàn bộ form (PC: #editor-form-container; mobile: khung form). */
function findRandomFormScope(section) {
    var node = section.parentElement;
    while (node && !node.querySelector('[data-field="question"]')) node = node.parentElement;
    return node || DOM.editorForm;
}

/**
 * Sinh một đề mẫu từ dữ liệu ĐANG NHẬP (chưa lưu) và hiển thị ngay dưới mục.
 * Làm trên bản sao nên không thay đổi dữ liệu câu hỏi.
 */
function renderRandomPreview(block, section) {
    var box = section.querySelector('.rv-preview');
    if (!box) return;

    var temp = { id: block.id, type: block.type, x: block.x, y: block.y, data: deepClone(block.data || {}) };
    try {
        collectEditorData(temp, findRandomFormScope(section));
    } catch (e) { /* dùng dữ liệu đã lưu nếu không đọc được form */ }

    var out = QuizCoding.runPreview(temp);
    var sample = out.sample || {};
    var html = '';

    var error = out.randomError || out.error;
    if (error) html += '<div class="rv-preview-error">⚠️ ' + escapeHtml(error) + '</div>';

    var names = (temp.data.randomVars || []).map(function (v) { return v.name; })
        .filter(function (n) { return Object.prototype.hasOwnProperty.call(out.vars, n); });
    if (names.length) {
        html += '<div class="rv-preview-vars">' + names.map(function (n) {
            return '<span class="rv-chip"><b>' + escapeHtml(n) + '</b> = ' + escapeHtml(QuizRandom.formatValue(out.vars[n])) + '</span>';
        }).join('') + '</div>';
    }

    html += '<div class="rv-preview-label">Đề bài</div>'
        + '<div class="rv-preview-question">' + escapeHtml(sample.question || out.question || '(chưa có nội dung)') + '</div>';

    if (Array.isArray(sample.options) && sample.options.length && typeof sample.options[0] === 'object') {
        html += '<div class="rv-preview-label">Đáp án</div><ol class="rv-preview-options">'
            + sample.options.map(function (o) {
                return '<li class="' + (o.correct ? 'is-correct' : '') + '">' + escapeHtml(o.text)
                    + (o.correct ? ' <span class="rv-correct-tag">đúng</span>' : '') + '</li>';
            }).join('') + '</ol>';
    } else if (block.type === 'cloze' && Array.isArray(sample.blanks)) {
        html += '<div class="rv-preview-label">Đáp án các chỗ trống</div><ol class="rv-preview-options">'
            + sample.blanks.map(function (b) {
                return '<li>' + escapeHtml((b.answers || []).join(' ; ') || '(trống)') + '</li>';
            }).join('') + '</ol>';
    } else if (block.type === 'dropdown' && Array.isArray(sample.answers)) {
        html += '<div class="rv-preview-label">Đáp án các danh sách</div><ol class="rv-preview-options">'
            + sample.answers.map(function (a) { return '<li>' + escapeHtml(a || '(trống)') + '</li>'; }).join('')
            + '</ol>';
    }

    box.innerHTML = html;
    box.hidden = false;
    var btn = section.querySelector('.rv-preview-btn');
    if (btn) btn.textContent = '🔄 Sinh đề khác';
}
