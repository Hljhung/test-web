module.exports = async function testSymbols({ cdp, evaluate, pressButton, check, sleep }) {
    const run = expression => evaluate(cdp, expression);
    const press = async (selector, touch) => {
        await run('document.querySelector(' + JSON.stringify(selector) + ').scrollIntoView({ block: "center" })');
        await sleep(100);
        await pressButton(cdp, selector, touch);
    };
    const quiz = {
        title: 'Ký hiệu', settings: { bots: false, useTimer: false, symbolSubject: 'chemistry' },
        blocks: [{ id: 'ion', type: 'cloze', x: 0, y: 0, data: {
            question: 'Điền {{1}} và {{2}}', paragraph: 'Điền {{1}} và {{2}}',
            blanks: [{ answers: ['Ω'] }, { answers: ['SO₄²⁻'] }]
        } }]
    };
    for (const touch of [false, true]) {
        const label = touch ? 'Cảm ứng' : 'Chuột';
        await cdp.send('Emulation.setDeviceMetricsOverride', {
            width: touch ? 390 : 1440, height: touch ? 844 : 900, deviceScaleFactor: 1, mobile: touch
        });
        await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: touch });
        await run('deserializeProject(' + JSON.stringify(quiz) + ')');
        await sleep(300);
        await run('startQuiz()');
        await sleep(3100);
        const host = '#quiz-card-host ';
        await press(host + '.cloze-blank[data-blank="2"]', touch);
        await run(`(() => {
            const field = document.querySelector('#quiz-card-host .cloze-blank[data-blank="2"]');
            field.focus();
            field.value = 'SO?';
            field.setSelectionRange(2, 3);
        })()`);
        await press(host + '.symbol-bar > button', touch);
        await press(host + '.symbol-grid button[title="chỉ số dưới 4"]', touch);
        await press(host + '.symbol-grid button[title="điện tích hai âm"]', touch);
        check(label + ' chèn liên tiếp đúng ô và thay vùng chọn', await run(`(() => {
            const [first, second] = document.querySelectorAll('#quiz-card-host .cloze-blank');
            return first.value === '' && second.value === 'SO₄²⁻' && second.selectionStart === second.value.length;
        })()`));
        await run('stopQuiz()');
    }
    check('Xuất JSON giữ môn mặc định và đáp án Unicode', await run(`(() => {
        const project = JSON.parse(JSON.stringify(serializeProject()));
        return project.settings.symbolSubject === 'chemistry' && project.blocks[0].data.blanks[1].answers[0] === 'SO₄²⁻';
    })()`));
    check('Phông ký hiệu tải được từ ứng dụng', await run(`document.fonts.load('18px "Quiz Symbols"', 'Ω⇌₄x̄p̂').then(faces => faces.length === 1 && faces[0].status === 'loaded')`));
    check('Câu hỏi xuống dòng nguyên tiếng và giữ dấu tổ hợp', await run(`(() => {
        const el = document.createElement('div');
        el.className = 'q-text';
        el.style.cssText = 'position:fixed;top:0;left:0;width:max-content';
        el.textContent = 'thí nghiệm ngh';
        document.body.append(el);
        el.style.width = Math.ceil(el.offsetWidth) + 'px';
        el.textContent = 'thí nghiệm ' + 'nghiêm'.normalize('NFD');
        animateQuestionText(el);
        const chars = [...el.querySelectorAll('.qch')];
        const top = node => node.getBoundingClientRect().top;
        const lastWord = chars.slice(-6);
        const ok = lastWord[4].textContent === 'ê'.normalize('NFD') && top(lastWord[0]) > top(chars[0])
            && lastWord.every(node => top(node) === top(lastWord[0])) && chars.length === 15;
        el.remove();
        return ok;
    })()`));
};
