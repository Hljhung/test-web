// Các thao tác chuột/chạm đi qua CDP trên cùng ứng dụng và IndexedDB với bộ E2E.
module.exports = async function testRandomEngine({ cdp, evaluate, pressButton, check, captureScreenshot, sleep }) {
    const run = expression => evaluate(cdp, expression);
    async function press(selector, touch) {
        await run(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: 'center' })`);
        await sleep(100);
        await pressButton(cdp, selector, touch);
    }
    async function waitFor(expression) {
        for (let i = 0; i < 60; i++) {
            if (await run(expression)) return;
            await sleep(100);
        }
        throw new Error('Không xuất hiện: ' + expression);
    }
    const project = {
        title: 'Kiểm thử Random 2.0', quizId: 'quiz_random_v2_browser',
        settings: { bots: false, fx: false, shuffle: false, useTimer: true, ghostSeed: 'phien-26' },
        blocks: [{ id: 'random-cloze-26', type: 'cloze', x: 15, y: 15, data: {
            question: 'Điền {{a}} + 0,25 = {{1}}', paragraph: 'Điền {{a}} + 0,25 = {{1}}',
            blanks: [{ id: 'o1', answers: ['{{a+0.25}}', 'mẫu'] }], score: 25, timeLimit: 90,
            randomSeed: { mode: 'fixed', value: 'seed-26' }, numericTolerance: { mode: 'absolute', value: 0.01 },
            randomVars: [{ name: 'a', min: 1, max: 9 }], randomCondition: 'a > 0'
        } }]
    };
    await run('deserializeProject(' + JSON.stringify(project) + ')');
    for (const touch of [false, true]) {
        const root = touch ? '.mobile-editor-config' : '#editor-form-container';
        const label = touch ? 'Mobile' : 'PC';
        await cdp.send('Emulation.setDeviceMetricsOverride', {
            width: touch ? 390 : 1440, height: touch ? 844 : 900, deviceScaleFactor: 1, mobile: touch
        });
        await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: touch });
        await sleep(250);
        await run(touch ? 'openMobileEditor(blocks[0])' : 'openBlockEditor(blocks[0])');
        await sleep(350);
        if (touch) await press(root + ' .mobile-form-group:has(.random-form) .mobile-group-head', true);
        await press(root + ' [data-rv-action="add"]', touch);
        check(label + ' thêm biến qua form chung', await run(`document.querySelectorAll('${root} .rv-row').length === 2`));
        await press(root + ' .rv-row:last-child [data-rv-action="remove"]', touch);
        await waitFor(`document.querySelectorAll('${root} .rv-row').length === 1`);
        await press(root + ' [data-rv="enabled"]', touch);
        check(label + ' tắt số liệu và giữ lại khai báo', await run(`document.querySelector('${root} .rv-configuration').disabled`));
        await press(root + ' [data-rv="enabled"]', touch);
        await run(`document.querySelector('${root} [data-rv="batchCount"]').value = '50'`);
        await press(root + ' [data-rv-action="batch"]', touch);
        await waitFor(`document.querySelectorAll('${root} .rv-preview details').length === 50`);
        check(label + ' kiểm thử 50 đề cố định và đếm đúng 49 bộ trùng',
            await run(`document.querySelector('${root} .rv-preview').textContent.includes('49 bộ số liệu trùng')`));
        await press(root + ' [data-rv-action="preview"]', touch);
        await waitFor(`!!document.querySelector('${root} .rv-preview-question') && !document.querySelector('${root} .rv-preview details')`);
        check(label + ' xem đúng câu và đáp án đã thay biến',
            await run(`document.querySelector('${root} .rv-preview-options').textContent.includes('mẫu')
                && !document.querySelector('${root} .rv-preview-question').textContent.includes('{{a}}')`));
        await run(`document.querySelector('${root} .rv-preview').scrollIntoView({block: 'center'})`);
        await sleep(200);
        await captureScreenshot(cdp, 'random-v2-' + (touch ? 'mobile' : 'desktop') + '.png');
        await run(`document.querySelector('${root} [data-rv="condition"]').value = 'a < 0'`);
        await press(root + ' [data-rv-action="preview"]', touch);
        await waitFor(`document.querySelector('${root} .rv-preview-error')?.textContent.includes('300')`);
        check(label + ' báo lỗi và bỏ đề cũ khi điều kiện bất khả thi',
            await run(`!document.querySelector('${root} .rv-preview-question')`));
        await run(`document.querySelector('${root} [data-rv="condition"]').value = 'a > 0'`);
        if (touch) await press('.mobile-editor-save', true);
        else await run('onEditorSave()');
    }
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await sleep(300);
    check('Lưu form, xuất/nhập JSON giữ seed, điều kiện và sai số', await run(`(() => {
        const project = JSON.parse(JSON.stringify(serializeProject()));
        deserializeProject(project);
        const d = blocks[0].data;
        return d.randomSeed.value === 'seed-26' && settings.ghostSeed === 'phien-26'
            && d.randomCondition === 'a > 0' && Number(d.numericTolerance.value) === 0.01;
    })()`));
    await run('startQuiz()');
    await run('window.savedRandomSnapshot = JSON.stringify(playOrder[0].snapshot)');
    await sleep(500);
    check('Đồng hồ và cập nhật điểm giữ đúng bản runtime', await run(`(() => {
        const rt = ensureRuntimeQuestion(0);
        updateDynamicScore();
        return rt === playOrder[0] && JSON.stringify(rt.snapshot) === window.savedRandomSnapshot;
    })()`));
    await run(`document.querySelector('#quiz-card-host .cloze-blank').value = String(Number(playOrder[0].data.blanks[0].answers[0]) + 0.009)`);
    await press('#quiz-card-host .cloze-text + button', false);
    await waitFor('!!playerAnswerEvents[0]');
    check('Chấm đúng sai số của câu vừa hiển thị, lưu thứ tự và bản chụp khi nộp',
        await run(`playerResults[0].correct && JSON.stringify(playerAnswerEvents[0].runtimeSnapshot) === window.savedRandomSnapshot`));
    await waitFor("!!document.querySelector('#quiz-card-host .next-btn')");
    await press('#quiz-card-host .next-btn', false);
    await waitFor("!!document.querySelector('.ghost-top20-banner')");
    const history = await run(`(async () => {
        stopQuiz();
        blocks[0].data.question = blocks[0].data.paragraph = 'Mẫu đã sửa {{1}}';
        bumpQuestionVersionIfChanged(blocks[0]);
        await saveProjectToStorage(false);
        const bundle = await QuizGhostDB.exportFullBundle();
        await QuizGhostDB.importFullBundle(JSON.parse(JSON.stringify(bundle)), 'merge');
        const { quizEvents } = await QuizGhostDB.getQuizHistoryContext(ensureCurrentQuizId());
        return quizEvents.some(ev => JSON.stringify(ev.runtimeSnapshot) === window.savedRandomSnapshot);
    })()`);
    check('IndexedDB và bản sao lưu giữ nguyên đề sau khi sửa mẫu', history);
    await run('openGhostQuestionHistory()');
    await waitFor("!!document.querySelector('.ghost-modal-body summary')");
    await press('.ghost-modal-body summary', false);
    await waitFor("!!document.querySelector('.ghost-modal-body .rv-preview-question')");
    check('Lịch sử hiển thị câu đã chơi sau khi sửa công thức', await run(`
        document.querySelector('.ghost-modal-body .rv-preview-question').textContent === JSON.parse(window.savedRandomSnapshot).data.question`));
    await run("closeGhostModal(); blocks[0].data.randomCondition = 'a < 0'; startQuiz()");
    check('Player chặn câu lỗi trước khi dựng ô nhập và khởi động lượt trả lời', await run(`
        document.querySelector('#quiz-card-host [role="alert"]').textContent.includes('300')
        && !document.querySelector('#quiz-card-host .cloze-blank') && !playerAnswerEvents.length`));
    await run('stopQuiz()');
    const shared = await run(`(() => {
        const data = blocks[0].data;
        data.randomCondition = 'a > 0';
        data.randomSeed = { mode: 'shared-session' };
        settings.bots = true;
        startQuiz();
        const first = ensureRuntimeQuestion(0);
        const ghost = first.ghostRuntime;
        const vars = JSON.stringify(first.ctx.vars);
        GhostArena.scoreParticipant({ block: ghost, totalScore: 75, timeLimit: 90, timeLeft: 20, isCorrect: true });
        const shared = ghost.seed === first.seed && ghost.data === first.data
            && ghost.ctx.vars !== first.ctx.vars && JSON.stringify(first.ctx.vars) === vars;
        stopQuiz();
        startQuiz();
        const repeated = JSON.stringify(ensureRuntimeQuestion(0).snapshot) === JSON.stringify(first.snapshot);
        stopQuiz();
        delete data.randomSeed;
        startQuiz();
        const attempt = ensureRuntimeQuestion(0).seed;
        stopQuiz();
        startQuiz();
        const fresh = ensureRuntimeQuestion(0).seed !== attempt;
        stopQuiz();
        return { shared, repeated, fresh };
    })()`);
    check('Ghost dùng cùng đề, có biến chấm điểm riêng và phát lại được cùng mã phiên', shared.shared && shared.repeated);
    check('Làm lại ở chế độ mỗi lượt nhận seed mới', shared.fresh);

    await run(`(() => {
        const b = createBlock('multiple-choice', 100, 500);
        b.data.autoAnswer = { enabled: true, expr: '5', count: 4, method: 'formula', distractors: '6;6;7' };
        openBlockEditor(b);
    })()`);
    const form = '#editor-form-container';
    await sleep(350);
    await press(form + ' [data-rv-action="batch"]', false);
    check('Kiểm thử 10 đề báo đúng số đáp án nhiễu sinh được khi thiếu lựa chọn', await run(`
        DOM.editorForm.querySelector('.rv-preview').textContent.includes('20/30')
            && DOM.editorForm.querySelectorAll('.rv-preview-error').length === 10`));
    await run(`DOM.editorForm.querySelector('[data-rv="autoDistractors"]').value = '6;7;8';
        DOM.editorForm.querySelector('[data-rv="batchCount"]').value = '100'`);
    await press(form + ' [data-rv-action="batch"]', false);
    check('Kiểm thử 100 đề xác nhận đầy đủ 300 đáp án nhiễu hợp lệ', await run(`
        DOM.editorForm.querySelector('.rv-preview').textContent.includes('300/300')
            && DOM.editorForm.querySelectorAll('.rv-preview details').length === 100`));
    await run('closeBlockEditor()');
};
