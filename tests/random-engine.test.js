// Kiểm tra hợp đồng của engine qua các module classic script như trong trình duyệt.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

global.window = globalThis;
for (const file of ['core/utils', 'ghost/ghost-profiles', 'core/random-vars', 'coding/coding-engine']) {
    const filename = path.join(__dirname, '..', 'js', file + '.js');
    vm.runInThisContext(fs.readFileSync(filename, 'utf8'), { filename });
}

function template(type = 'multiple-choice', data = {}) {
    return { id: 'cau-7', type, data: {
        version: 3, question: '{{a}} + {{b}}', score: 20, timeLimit: 15,
        randomVars: [
            { name: 'a', mode: 'range', min: 2, max: 7, step: 0.25 },
            { name: 'b', mode: 'list', listExpressions: true, list: '=round(a, 0), =a*2' },
            { name: 'c', mode: 'formula', expr: 'a+b' }
        ],
        options: [{ id: 'x', text: '{{c}}', correct: true }, { id: 'y', text: '0', correct: false }],
        ...data
    } };
}

function prepare(block, state) {
    const runtime = QuizCoding.prepareRuntimeBlock(block, state);
    assert.equal(runtime.randomError, '');
    return runtime;
}

test('Khoảng, bước thực, danh sách, biểu thức và phụ thuộc theo thứ tự', () => {
    for (let seed = 0; seed < 100; seed++) {
        const block = template();
        block.data.randomVars.push({ name: 'd', min: 1, max: 'a' }, { name: 'ten', mode: 'list', list: ['An', 'Bình'] });
        const { a, b, c, d, ten } = prepare(block, { seed }).ctx.vars;
        assert.ok(a >= 2 && a <= 7 && Number.isInteger(a * 4));
        assert.ok([Math.round(a), a * 2].includes(b));
        assert.equal(c, a + b);
        assert.ok(d >= 1 && d <= a);
        assert.ok(['An', 'Bình'].includes(ten));
    }
    const old = { randomVars: [{ name: 'a', mode: 'list', list: '=An' }] };
    const vars = {};
    assert.equal(QuizRandom.generate(old, vars).ok, true);
    assert.equal(vars.a, '=An');
});

test('Biến chưa khai báo, tham chiếu vòng, khai báo sau, tên trùng và biểu thức lỗi', () => {
    const formula = (name, expr) => ({ name, mode: 'formula', expr });
    for (const [defs, expected] of [
        [[formula('a', 'missing')], /chưa được khai báo/],
        [[formula('a', 'b'), formula('b', 'a')], /vòng/],
        [[formula('a', 'b'), formula('b', '1')], /khai báo sau/],
        [[formula('a', '1'), formula('a', '2')], /trùng/],
        [[formula('a', 'sqrt(-1)')], /không xác định/],
        [[formula('a', 'sqrt(-1) < 10')], /không xác định/],
        [[formula('x', 'constructor(1)')], /Không có hàm/],
        [[formula('__proto__', '1')], /Tên biến/]
    ]) {
        const vars = { existing: 7 };
        const result = QuizRandom.generate({ randomVars: defs }, vars);
        assert.equal(result.ok, false);
        assert.match(result.error, expected);
        assert.deepEqual(vars, { existing: 7 });
    }
});

test('Điều kiện tổ hợp, thử lại và dừng sau đúng 300 lần', () => {
    const data = { randomVars: [{ name: 'a', min: 1, max: 4 }], randomCondition: '(a % 2 == 0 AND NOT (a == 0)) OR a > 8' };
    let draws = 0;
    const vars = {};
    assert.equal(QuizRandom.evaluate('b != 0 AND a/b < 4', { a: 3, b: 0 }), false);
    assert.equal(QuizRandom.evaluate('b == 0 OR a/b < 4', { a: 3, b: 0 }), true);
    assert.equal(QuizRandom.generate(data, vars, () => draws++ ? 0.4 : 0).attempts, 2);
    assert.equal(vars.a, 2);
    data.randomCondition = 'a > 4';
    const result = QuizRandom.generate(data, vars, () => 0);
    assert.equal(result.ok, false);
    assert.equal(result.rejected, 300);
    assert.equal(result.attempts, 300);
    assert.equal(vars.a, 2);
    const failed = QuizCoding.prepareRuntimeBlock(template('multiple-choice', data));
    assert.match(failed.randomError, /300/);
    assert.equal(failed.snapshot, undefined);
});

test('Seed cố định, theo lượt và chung phiên tái tạo toàn bộ bản runtime', () => {
    const block = template('multiple-choice', { randomSeed: { mode: 'fixed', value: '0' }, shuffleOptions: true });
    const before = JSON.stringify(block);
    const fixed = prepare(block);
    assert.deepEqual(prepare(block).snapshot, fixed.snapshot);
    assert.equal(fixed.snapshot.templateVersion, 3);
    assert.equal(fixed.snapshot.algorithmVersion, 1);
    assert.equal(JSON.stringify(block), before);
    block.data.randomSeed.mode = 'shared-session';
    const session = { sessionSeed: 'lớp A', totalScore: 5 };
    const shared = prepare(block, session);
    assert.deepEqual(prepare(block, { ...session, totalScore: 17 }).snapshot, shared.snapshot);
    block.id = 'cau-8';
    assert.notEqual(prepare(block, session).seed, shared.seed);
    delete block.data.randomSeed;
    assert.notEqual(prepare(block).seed, prepare(block).seed);
    assert.deepEqual(prepare(block, { seed: fixed.seed }).snapshot, fixed.snapshot);
});

test('Đáp án nhiễu đủ, phân biệt sau làm tròn, đúng giới hạn và vị trí có thay đổi', () => {
    const choices = new Set();
    for (let seed = 0; seed < 40; seed++) {
        const cfg = { enabled: true, expr: '3.14159', count: 5, spread: 2, decimals: 2 };
        const opts = prepare(template('multiple-choice', { autoAnswer: cfg }), { seed }).data.options;
        assert.equal(new Set(opts.map(o => o.text)).size, 5);
        assert.equal(new Set(opts.map(o => o.id)).size, 5);
        assert.deepEqual(opts.filter(o => o.correct).map(o => o.text), ['3.14']);
        assert.ok(opts.every(o => Math.abs(Number(o.text) - 3.14) < 0.020001));
        choices.add(opts.findIndex(o => o.correct));
    }
    assert.equal(choices.size, 5);
    const auto = { enabled: true, expr: "'A'", method: 'formula', count: 3, distractors: "'B';'C'" };
    assert.equal(QuizRandom.buildAutoOptions({ autoAnswer: auto }, {}).length, 3);
    for (const distractors of ["'a';'B'", "missing", '1/0']) {
        assert.throws(() => QuizRandom.buildAutoOptions({ autoAnswer: { ...auto, distractors } }, {}));
    }
});

test('Sai số tuyệt đối, tương đối, làm tròn và so khớp văn bản', () => {
    for (const [input, expected, mode, value, ok] of [
        ['3,15159', '3.14159', 'absolute', 0.01, true], ['3.15160', '3.14159', 'absolute', 0.01, false],
        ['-101', '-100', 'relative', 1, true], ['0.001', '0', 'relative', 1, false],
        ['3.144', '3.14159', 'round', 2, true], ['3.146', '3.14159', 'round', 2, false], ['1.005', '1.01', 'round', 2, true],
        [' AN ', 'An', 'absolute', 5, true], ['Bình', 'An', 'absolute', 99, false], ['', '0', 'absolute', 1, false]
    ]) assert.equal(QuizRandom.matchesAnswer(input, expected, { mode, value }), ok);
    assert.equal(QuizRandom.matchesAnswer('01', '1'), false);
});

test('Sáu loại câu giữ định danh, quan hệ và dữ liệu tác giả', () => {
    const blank = { id: 'ô', answers: ['{{c}}', 'tổng {{c}}'] };
    const region = { id: 'v1', x: 2, y: 3, w: 10, h: 20, shape: 'circle', label: '{{a}}' };
    for (const [type, data, check] of [
        ['multiple-choice', {}, (d, v) => assert.deepEqual(d.options[0], { id: 'x', correct: true, text: String(v.c) })],
        ['ordering', { items: ['{{a}}', '{{b}}'], itemIds: ['x', 'y'] }, (d, v) => {
            assert.deepEqual(d.items, [v.a, v.b].map(String)); assert.deepEqual(d.itemIds, ['x', 'y']);
        }],
        ['matching', { pairs: [{ id: 'p', concept: '{{a}}', explanations: ['{{c}}'] }], answers: [['p', '{{c}}']],
            explanationsAll: ['{{c}}'] }, (d, v) => {
            assert.equal(d.pairs[0].id, 'p'); assert.deepEqual(d.answers, [['p', String(v.c)]]);
            assert.deepEqual(d.explanationsAll, d.pairs[0].explanations);
        }],
        ['cloze', { paragraph: '{{a}} + {{b}} = {{1}} · {{2}}', blanks: [blank, { ...blank, id: 'ô2' }] }, (d, v) => {
            assert.match(d.paragraph, /\{\{1\}\} · \{\{2\}\}/); assert.deepEqual(d.blanks[0].answers, [String(v.c), 'tổng ' + v.c]);
        }],
        ['dropdown', { paragraph: '{{a}} = {{1}}', blanks: [{ id: 'ô', options: ['{{random(1, 20)}}', '{{c}}'], correct: '{{random(1, 20)}}' }] },
            d => assert.equal(d.blanks[0].correct, d.blanks[0].options[0])],
        ['hotspot', { regions: [region], imageAlt: 'Hình {{a}}' }, (d, v) => {
            assert.deepEqual(d.regions[0], { ...region, label: String(v.a) });
            assert.equal(d.imageAlt, 'Hình ' + v.a);
        }]
    ]) {
        const block = template(type, data);
        if (type !== 'multiple-choice') delete block.data.options;
        const before = JSON.stringify(block);
        const runtime = prepare(block, { seed: 27 });
        check(runtime.data, runtime.ctx.vars);
        assert.equal(JSON.stringify(block), before);
        assert.deepEqual(runtime.snapshot, prepare(block, { seed: 27 }).snapshot);
    }
});

test('Khối setup, điểm động, chấm Ghost và phản hồi dùng đúng ngữ cảnh', () => {
    const node = QuizCoding.createNode;
    const change = node('change_var');
    const changeChoice = node('set_option');
    changeChoice.slots.value.v = 'Kết quả {{a}}';
    const feedback = node('set_feedback');
    feedback.slots.value.v = 'Sai: {{a+b}}';
    const score = node('add_score');
    score.slots.value = node('random');
    const program = { vars: [], stacks: { setup: [change, changeChoice], correct: [change, score], wrong: [feedback] } };
    const block = template('multiple-choice', { program });
    const runtime = prepare(block, { seed: 29 });
    const { a, b } = runtime.ctx.vars;
    assert.equal(runtime.data.options[0].text, 'Kết quả ' + a);
    const preview = QuizCoding.previewScore(runtime, { timeLeft: 5 });
    assert.equal(QuizCoding.previewScore(runtime, { timeLeft: 2 }), preview);
    assert.equal(runtime.ctx.vars.a, a);
    assert.equal(QuizCoding.penalize(QuizCoding.copyRuntimeContext(runtime)), 'Sai: ' + (a + b));
    assert.equal(QuizCoding.award(runtime), preview);
    assert.equal(runtime.ctx.vars.a, a + 1);
    assert.equal(runtime.snapshot.randomValues.a, a);
    assert.equal(prepare(block, { seed: 29 }).snapshot.randomValues.a, a);
});

test('Setup phải giữ điều kiện và dừng vòng lặp rỗng khi vượt số bước', () => {
    const set = QuizCoding.createNode('set_var');
    set.slots.value.v = '0';
    const block = template('multiple-choice', { randomCondition: 'a > 0', program: {
        vars: [], stacks: { setup: [set], correct: [], wrong: [] }
    } });
    assert.match(QuizCoding.prepareRuntimeBlock(block).randomError, /sau khi chạy/);
    const loop = QuizCoding.createNode('repeat_block');
    loop.slots.times.v = 1e12;
    block.data.program.stacks.setup = [loop];
    assert.match(QuizCoding.prepareRuntimeBlock(block).randomError, /giới hạn/);
});
