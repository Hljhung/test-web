/* Bảng ký hiệu dùng chung cho trình soạn và câu điền từ. */
const QuizSymbols = (() => {
    const subjects = {
        math: ['Toán học', '≤:nhỏ hơn hoặc bằng|≥:lớn hơn hoặc bằng|≠:khác|≈:xấp xỉ|∈:thuộc|∉:không thuộc|∩:giao|∪:hợp|∫:tích phân|√:căn|∞:vô cực|π:pi|²:mũ hai|³:mũ ba'],
        physics: ['Vật lí', 'λ:lambda|Δ:delta hoa|ω:omega thường|Ω:ôm|μ:mu|°C:độ C|±:cộng trừ|²:mũ hai|³:mũ ba'],
        chemistry: ['Hóa học', '→:tạo thành|⇌:cân bằng|⁺:điện tích dương|⁻:điện tích âm|²⁺:điện tích hai dương|²⁻:điện tích hai âm|' +
            Array.from('₀₁₂₃₄₅₆₇₈₉', (ch, i) => ch + ':chỉ số dưới ' + i).join('|')],
        statistics: ['Xác suất – Thống kê', '∩:giao|∪:hợp|μ:trung bình tổng thể|σ:độ lệch chuẩn|x̄:trung bình mẫu|p̂:tỷ lệ mẫu']
    };
    const normalize = value => Object.hasOwn(subjects, value) ? value : 'math';
    let playSubject;

    function subjectSelect(value, label) {
        const select = document.createElement('select');
        select.setAttribute('aria-label', label);
        for (const [key, [name]] of Object.entries(subjects)) select.add(new Option(name, key));
        select.value = normalize(value);
        return select;
    }

    function setting() {
        const label = document.createElement('label');
        label.className = 'menu-item menu-select';
        label.textContent = 'Môn mặc định của bảng ký hiệu';
        const select = subjectSelect(settings.symbolSubject, label.textContent);
        select.className = 'symbol-default menu-select-input';
        select.onchange = () => {
            settings.symbolSubject = select.value;
            syncSettingsUI();
            if (isMobileView()) scheduleAutoSave();
        };
        label.append(select);
        return label;
    }

    const fields = ['question', 'blanks', 'multipleChoice', 'orderingItems', 'matchConcept', 'matchExplanation', 'ddOptions', 'hsLabel'];
    const editorSelector = fields.map(field => '[data-field="' + field + '"]').join(',');

    function attach(root, play = false) {
        const bar = htmlToElement('<div class="symbol-bar"><button type="button" aria-expanded="false">Ký hiệu</button><div class="symbol-panel" hidden></div></div>');
        const toggle = bar.firstElementChild;
        const panel = bar.lastElementChild;
        const select = subjectSelect(settings.symbolSubject, 'Môn học');
        const grid = document.createElement('div');
        grid.className = 'symbol-grid';
        panel.append(select, grid);
        let target;
        let chosen;
        const selector = play ? '.cloze-blank' : editorSelector;
        function resolveTarget() {
            return root.contains(target) ? target : root.querySelector(selector);
        }
        function draw() {
            grid.replaceChildren();
            for (const entry of subjects[select.value][1].split('|')) {
                const [symbol, name] = entry.split(':');
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.title = name;
                btn.setAttribute('aria-label', symbol + ' — ' + name);
                btn.textContent = symbol;
                btn.onclick = () => {
                    const field = resolveTarget();
                    if (!field || field.disabled || field.readOnly) return;
                    field.setRangeText(symbol, field.selectionStart, field.selectionEnd, 'end');
                    field.focus({ preventScroll: true });
                    field.dispatchEvent(new Event('input', { bubbles: true }));
                };
                grid.append(btn);
            }
        }
        bar.addEventListener('mousedown', e => {
            if (e.target.closest('button')) e.preventDefault();
        });
        select.onchange = () => {
            chosen = select.value;
            if (play) playSubject = chosen;
            draw();
        };
        toggle.onclick = () => {
            panel.hidden = !panel.hidden;
            toggle.setAttribute('aria-expanded', String(!panel.hidden));
            if (!panel.hidden) {
                select.value = normalize((play ? playSubject : chosen) || settings.symbolSubject);
                draw();
            }
        };
        bar.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !panel.hidden) {
                toggle.click();
                resolveTarget()?.focus();
                e.stopPropagation();
            }
        });
        root.addEventListener('focusin', e => {
            if (e.target.matches(selector)) target = e.target;
        });
        root.append(bar);
    }

    return { normalize, setting, attach, startRound() { playSubject = null; } };
})();
