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
        return escapeHtml(v === undefined || v === null ? fallback : String(v)).replaceAll('"', '&quot;');
    }

    var row = htmlToElement(
        '<div class="rv-row" data-mode="' + val(mode, 'range') + '">'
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
        +   ' placeholder="Ví dụ: An, Bình hoặc =a+1, =a*2" aria-label="Danh sách giá trị">'
        +   '<label class="rv-check"><input type="checkbox" data-rv="listExpressions"' + (d.listExpressions ? ' checked' : '')
        +   '><span>Tính các mục bắt đầu bằng =</span></label>'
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
        + '<p class="rv-intro">Dùng <code>{{a}}</code> hoặc '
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

    const enabled = htmlToElement('<label class="rv-check"><input type="checkbox" data-rv="enabled"> Bật số liệu ngẫu nhiên</label>');
    enabled.firstChild.checked = d.randomEnabled !== false;
    section.querySelector('.section-title').after(enabled);

    const seed = htmlToElement(`<div class="form-group">
        <label>Chế độ seed<select class="form-select" data-rv="seedMode">
        <option value="per-attempt">Mới mỗi lượt</option><option value="shared-session">Chung phiên thi đấu</option>
        <option value="fixed">Cố định</option></select></label>
        <label>Seed cố định<input class="form-input" data-rv="seedValue" placeholder="Ví dụ: 123456"></label></div>`);
    const seedMode = seed.querySelector('select');
    seedMode.value = d.randomSeed?.mode || 'per-attempt';
    const seedValue = seed.querySelector('input');
    seedValue.value = d.randomSeed?.value ?? '';
    function updateSeedField() { seedValue.parentElement.hidden = seedMode.value !== 'fixed'; }
    seedMode.onchange = updateSeedField;
    updateSeedField();
    section.appendChild(seed);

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
            +     '<div class="form-group"><label>Số bước lệch tối đa</label>'
            +       '<input type="number" class="form-input" data-rv="autoSpread" min="1" max="100" step="1"></div>'
            +   '</div>'
            +   '<div class="form-group">'
            +     '<label>Đáp án nhiễu tự nhập (không bắt buộc)</label>'
            +     '<textarea class="form-textarea" data-rv="autoDistractors" rows="2" spellcheck="false"'
            +     ' placeholder="Mỗi dòng một công thức, ví dụ: a - b"></textarea>'
            +     '<div class="form-hint">Dùng cho các lỗi sai thường gặp. Ở chế độ tự bù, mỗi bước bằng một đơn vị ở chữ số thập phân cuối. '
            +     'Công thức lỗi hoặc thiếu lựa chọn sẽ dừng sinh đề.</div>'
            +   '</div>'
            + '</div>'
            + '</div>'
        );
        const extra = htmlToElement(`<div class="form-row">
            <label>Phương pháp nhiễu<select data-rv="method" class="form-select">
            <option value="mixed">Công thức và tự bù</option><option value="formula">Chỉ dùng công thức</option></select></label>
            <label>Số chữ số thập phân<input data-rv="decimals" class="form-input" type="number" min="0" max="6" placeholder="Tự động"></label></div>`);
        extra.querySelector('select').value = auto.method || 'mixed';
        extra.querySelector('input').value = auto.decimals ?? '';
        autoBox.querySelector('.rv-auto-fields').appendChild(extra);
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

    const configuration = document.createElement('fieldset');
    configuration.className = 'rv-configuration';
    while (enabled.nextElementSibling) configuration.appendChild(enabled.nextElementSibling);
    section.appendChild(configuration);
    function updateEnabled() { configuration.disabled = !enabled.firstChild.checked; }
    enabled.firstChild.onchange = updateEnabled;
    updateEnabled();
    if (block.type === 'cloze') {
        const tolerance = htmlToElement(`<div class="form-group">
            <label>Chấm đáp án số<select data-rv="toleranceMode" class="form-select">
            <option value="">Khớp văn bản</option><option value="absolute">Sai số tuyệt đối (±)</option>
            <option value="relative">Sai số tương đối (%)</option><option value="round">Làm tròn (số chữ số thập phân)</option></select></label>
            <label>Giá trị<input type="number" min="0" step="any" class="form-input" data-rv="toleranceValue"></label></div>`);
        const select = tolerance.querySelector('select');
        const input = tolerance.querySelector('input');
        select.value = d.numericTolerance?.mode || '';
        input.value = d.numericTolerance?.value ?? 0;
        select.onchange = () => { input.parentElement.hidden = !select.value; };
        select.onchange();
        section.appendChild(tolerance);
    }

    /* --- Xem thử đề --- */
    section.appendChild(htmlToElement(
        '<div class="rv-preview-bar">'
        + '<button type="button" class="btn btn-ghost rv-preview-btn" data-rv-action="preview">🎲 Xem thử một đề</button>'
        + '<select class="form-select" data-rv="batchCount" aria-label="Số phiên bản kiểm thử"><option>10</option><option>50</option><option>100</option></select>'
        + '<button type="button" class="btn btn-ghost" data-rv-action="batch">Kiểm thử hàng loạt</button>'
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
        } else if (action === 'preview' || action === 'batch') {
            renderRandomPreview(block, section, action === 'batch' ? Number(section.querySelector('[data-rv="batchCount"]').value) : 1);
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
            if (row.querySelector('[data-rv="listExpressions"]').checked) def.listExpressions = true;
            def.list = ((row.querySelector('[data-rv="list"]') || {}).value || '').trim();
        }
        vars.push(def);
    });
    d.randomVars = vars;
    const field = key => section.querySelector('[data-rv="' + key + '"]');
    if (field('enabled').checked) delete d.randomEnabled;
    else d.randomEnabled = false;
    if (field('seedMode').value !== 'per-attempt' || field('seedValue').value) {
        d.randomSeed = { mode: field('seedMode').value, value: field('seedValue').value };
    } else delete d.randomSeed;
    if (field('toleranceMode')) {
        if (field('toleranceMode').value) d.numericTolerance = { mode: field('toleranceMode').value, value: field('toleranceValue').value };
        else delete d.numericTolerance;
    }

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
        if (field('method').value === 'formula') d.autoAnswer.method = 'formula';
        if (field('decimals').value !== '') d.autoAnswer.decimals = Number(field('decimals').value);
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
function renderRandomPreview(block, section, count) {
    const box = section.querySelector('.rv-preview');
    box.hidden = false;
    const temp = { id: block.id, type: block.type, data: deepClone(block.data) };
    try {
        collectEditorData(temp, findRandomFormScope(section));
    } catch (err) {
        box.textContent = 'Không đọc được cấu hình: ' + err.message;
        return;
    }
    const results = [];
    const seen = new Set();
    let successes = 0, duplicates = 0, attempts = 0, rejected = 0;
    let requestedDistractors = 0, validDistractors = 0;
    for (let i = 0; i < (count || 1); i++) {
        const runtime = QuizCoding.prepareRuntimeBlock(temp, {
            timeLeft: temp.data.timeLimit, totalScore: 0, sessionSeed: settings.ghostSeed || undefined
        });
        const gen = runtime.ctx.generation;
        attempts += gen.attempts;
        rejected += gen.rejected || 0;
        const error = runtime.randomError || runtime.programError;
        requestedDistractors += runtime.ctx.distractors.requested;
        validDistractors += runtime.ctx.distractors.valid;
        let html;
        if (error) html = '<div class="rv-preview-error">' + escapeHtml(error) + '</div>';
        else {
            successes++;
            const key = JSON.stringify(runtime.randomValues);
            if (seen.has(key)) duplicates++;
            seen.add(key);
            html = randomSampleHtml(runtime);
        }
        const label = 'Đề ' + (i + 1) + ' · Seed ' + escapeHtml(runtime.seed);
        results.push(count > 1 ? '<details><summary>' + label + (error ? ' · Lỗi' : '') + '</summary>' + html + '</details>'
            : '<div class="rv-preview-label">' + label + '</div>' + html);
    }
    function percent(n, total) { return total ? (100 * n / total).toFixed(1) + '%' : '—'; }
    const stats = count > 1 ? '<p><b>' + successes + '/' + count + ' đề thành công</b> · ' + (count - successes)
        + ' thất bại · ' + duplicates + ' bộ số liệu trùng</p><p>Lần thử vi phạm điều kiện: ' + rejected + '/' + attempts
        + ' (' + percent(rejected, attempts) + '). Đáp án nhiễu hợp lệ: ' + validDistractors + '/' + requestedDistractors
        + ' (' + percent(validDistractors, requestedDistractors) + ').</p>' : '';
    box.innerHTML = stats + results.join('');
    section.querySelector('.rv-preview-btn').textContent = '🔄 Sinh đề khác';
}

/** Dùng cùng cách trình bày đáp án cho đề xem thử và bản đã lưu trong lịch sử. */
function randomSampleHtml(runtime) {
    const d = runtime.data;
    const vars = Object.entries(runtime.randomValues || {}).filter(([name]) => !QuizCoding.SYSTEM_VAR_NAMES.includes(name));
    const chip = ([name, value]) => '<span class="rv-chip"><b>' + escapeHtml(name) + '</b> = ' + escapeHtml(String(value)) + '</span>';
    const rows = [];
    function add(text, correct) {
        rows.push('<li' + (correct ? ' class="is-correct"' : '') + '>' + escapeHtml(String(text))
            + (correct ? ' <span class="rv-correct-tag">đúng</span>' : '') + '</li>');
    }
    switch (runtime.type) {
        case 'multi-answer':
        case 'multiple-choice':
            for (const i of runtime.answerOrder || d.options.map((_, i) => i)) add(d.options[i].text, d.options[i].correct);
            break;
        case 'cloze': d.blanks.forEach(b => add(b.answers.join(' / '), true)); break;
        case 'dropdown': d.blanks.forEach(b => add(b.options.join(' / ') + ' → ' + b.correct, true)); break;
        case 'matching': d.pairs.forEach(p => add(p.concept + ' → ' + p.explanations.join(', '), true)); break;
        case 'ordering':
            add('Khi hiển thị: ' + (runtime.answerOrder || []).map(i => d.items[i]).join(' → '), false);
            add(d.items.join(' → '), true);
            break;
        case 'hotspot':
            d.regions.forEach(r => add((r.label || 'Vùng') + ' · ' + (r.shape === 'circle' ? 'Hình tròn' : 'Hình chữ nhật')
                + ' (' + r.x + '%, ' + r.y + '%), ' + r.w + '% × ' + r.h + '%', r.correct !== false));
            break;
    }
    return '<div class="rv-preview-vars">' + vars.map(chip).join('') + '</div><div class="rv-preview-label">Đề bài</div>'
        + '<div class="rv-preview-question">' + escapeHtml(d.question || '(chưa có nội dung)') + '</div>'
        + (d.paragraph && d.paragraph !== d.question ? '<p>' + escapeHtml(d.paragraph) + '</p>' : '')
        + '<div class="rv-preview-label">Đáp án</div><ol class="rv-preview-options">' + rows.join('') + '</ol>';
}
