/* ============================================================================
 *  MODULE: js/core/random-vars.js — SỐ LIỆU NGẪU NHIÊN & BIỂU THỨC (bản 2.9)
 *  ---------------------------------------------------------------------------
 *  Cho phép tác giả khai báo các BIẾN NGẪU NHIÊN ngay trong form cấu hình của
 *  từng câu hỏi (không cần lập trình khối lệnh):
 *
 *      data.randomVars = [
 *          { name: 'a',  mode: 'range',   min: 1, max: 20, step: 1 },
 *          { name: 'b',  mode: 'range',   min: 1, max: 'a', step: 1 },
 *          { name: 'kq', mode: 'formula', expr: 'a * b' },
 *          { name: 'ten', mode: 'list',   list: 'An, Bình, Chi' }
 *      ]
 *      data.randomCondition = 'a > b'            // tuỳ chọn: ràng buộc
 *      data.autoAnswer = {                        // chỉ cho trắc nghiệm
 *          enabled: true, expr: 'kq', count: 4, spread: 5
 *      }
 *
 *  Đề bài và đáp án dùng placeholder {{a}} hoặc BIỂU THỨC {{a + b}}; engine
 *  khối lệnh (js/coding/coding-engine.js) gọi module này khi tạo runtime block.
 *
 *  BỘ TÍNH BIỂU THỨC AN TOÀN: tự viết bằng đệ quy xuống (recursive descent),
 *  KHÔNG dùng eval/new Function ⇒ không chạy được mã tuỳ ý.
 *    Toán tử : + - * / % ^ (× ÷ cũng được), so sánh > < >= <= = == != ≠ ≥ ≤,
 *              logic && || ! (hoặc "và", "hoặc", "không")
 *    Hàm     : round(x[, sốChữSốThậpPhân]), floor, ceil, abs, sqrt, min, max,
 *              pow, random(min, max), gcd (ucln), lcm (bcnn)
 *    Chuỗi   : '...' hoặc "..." ; dấu + ghép chuỗi khi một vế là chữ.
 *
 *  API toàn cục: window.QuizRandom
 *      evaluate(expr, vars)          → giá trị (ném lỗi nếu biểu thức sai)
 *      tryEvaluate(expr, vars)       → { ok, value, error }
 *      generate(data, vars)          → ghi biến ngẫu nhiên vào vars, trả về
 *                                      { ok, attempts, error }
 *      buildAutoOptions(data, vars)  → mảng { text, correct } hoặc null
 *      formatValue(v)                → chuỗi hiển thị (bỏ sai số dấu phẩy động)
 *      hasRandomSetup(data)          → true nếu câu hỏi có khai báo biến
 *      isValidName(name)             → kiểm tra tên biến hợp lệ
 * ========================================================================== */

(function (global) {
    'use strict';

    /** Số lần thử tối đa để tìm bộ số thoả điều kiện ràng buộc */
    var MAX_ATTEMPTS = 300;

    /** Giới hạn độ dài biểu thức để tránh treo trình duyệt */
    var MAX_EXPR_LENGTH = 500;

    /** Tên biến: bắt đầu bằng chữ cái/gạch dưới, sau đó chữ, số, gạch dưới */
    /* Dải chữ cái Latin mở rộng (có dấu tiếng Việt), LOẠI TRỪ × (D7) và ÷ (F7)
       vì hai ký hiệu đó là toán tử. Viết bằng mã \u để không lẫn khi lưu tệp. */
    var LETTERS = 'A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u024F\\u1E00-\\u1EFF';
    var NAME_RE = new RegExp('^[' + LETTERS + '][' + LETTERS + '0-9]*$');

    var IDENT_START = new RegExp('[' + LETTERS + ']');
    var IDENT_PART = new RegExp('[' + LETTERS + '0-9]');

    /* ========================================================================
     *  1. TIỆN ÍCH GIÁ TRỊ
     * ====================================================================== */

    function checkedValue(value) {
        if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('Kết quả không xác định');
        return value;
    }

    /** Ép giá trị sang số; chuỗi số "3,5" hoặc "3.5" đều đọc được. */
    function toNum(v) {
        if (typeof v === 'number') return v;
        if (typeof v === 'boolean') return v ? 1 : 0;
        if (typeof v === 'string') {
            var s = v.trim().replace(',', '.');
            if (s !== '' && isFinite(Number(s))) return Number(s);
        }
        return NaN;
    }

    /** Một giá trị có "trông như số" không (dùng cho phép + và so sánh). */
    function looksNumeric(v) {
        return isFinite(toNum(v)) && !(typeof v === 'string' && v.trim() === '');
    }

    /**
     * Định dạng giá trị để hiển thị: làm tròn 6 chữ số thập phân để bỏ sai số
     * dấu phẩy động (0.1 + 0.2 ⇒ 0.3), true/false ⇒ 1/0.
     */
    function formatValue(v) {
        if (typeof v === 'number') {
            if (!isFinite(v)) return '0';
            var r = Number(v.toFixed(6));
            return String(Object.is(r, -0) ? 0 : r);
        }
        if (typeof v === 'boolean') return v ? '1' : '0';
        return v == null ? '' : String(v);
    }

    function truthy(v) {
        if (typeof v === 'boolean') return v;
        if (typeof v === 'number') return v !== 0 && !isNaN(v);
        var s = String(v == null ? '' : v).trim().toLowerCase();
        return !(s === '' || s === '0' || s === 'false' || s === 'sai');
    }

    function decimalsOf(n) {
        var s = String(n);
        if (s.indexOf('e-') !== -1) return parseInt(s.split('e-')[1], 10) || 0;
        var dot = s.indexOf('.');
        return dot === -1 ? 0 : s.length - dot - 1;
    }

    function roundTo(n, digits) {
        var places = Math.max(0, Math.min(10, Math.trunc(digits)));
        if (!places || !Number.isFinite(n)) return Math.round(n);
        const [mantissa, exponent = 0] = String(n).split('e');
        const shifted = Number(mantissa + 'e' + (Number(exponent) + places));
        if (!Number.isFinite(shifted)) return n;
        const [rounded, power = 0] = String(Math.round(shifted)).split('e');
        return Number(rounded + 'e' + (Number(power) - places));
    }

    function gcd(a, b) {
        a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
        while (b) { var t = b; b = a % b; a = t; }
        return a;
    }

    function newSeed() {
        return Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-');
    }

    function questionSeed(block, state) {
        var cfg = block.data.randomSeed || {};
        if (state.seed != null) return String(state.seed);
        if (cfg.mode === 'fixed') return String(cfg.value == null ? '' : cfg.value);
        var base = cfg.mode === 'shared-session' ? state.sessionSeed : state.attemptSeed;
        return JSON.stringify([base == null ? newSeed() : String(base), block.id]);
    }

    function randInt(min, max, rng) {
        min = Math.ceil(min); max = Math.floor(max);
        if (max < min) { var t = min; min = max; max = t; }
        return Math.floor((rng || Math.random)() * (max - min + 1)) + min;
    }

    /* ========================================================================
     *  2. TÁCH TỪ (TOKENIZER)
     * ====================================================================== */

    function tokenize(src) {
        var tokens = [];
        var i = 0;
        var n = src.length;

        while (i < n) {
            var c = src[i];

            if (/\s/.test(c)) { i++; continue; }

            // Số: 12, 3.5, .5
            if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
                var start = i;
                while (i < n && /[0-9.]/.test(src[i])) i++;
                var numText = src.slice(start, i);
                if ((numText.match(/\./g) || []).length > 1) throw new Error('Số không hợp lệ: ' + numText);
                tokens.push({ t: 'num', v: Number(numText) });
                continue;
            }

            // Chuỗi: '...' hoặc "..."
            if (c === '"' || c === "'") {
                var quote = c;
                var j = i + 1;
                var text = '';
                while (j < n && src[j] !== quote) { text += src[j]; j++; }
                if (j >= n) throw new Error('Thiếu dấu đóng chuỗi ' + quote);
                tokens.push({ t: 'str', v: text });
                i = j + 1;
                continue;
            }

            // Tên biến / hàm / từ khoá
            if (IDENT_START.test(c)) {
                var s2 = i;
                while (i < n && IDENT_PART.test(src[i])) i++;
                var word = src.slice(s2, i);
                var lower = word.toLowerCase();
                if (lower === 'và' || lower === 'and') tokens.push({ t: 'op', v: '&&' });
                else if (lower === 'hoặc' || lower === 'or') tokens.push({ t: 'op', v: '||' });
                else if (lower === 'không' || lower === 'not') tokens.push({ t: 'op', v: '!' });
                else tokens.push({ t: 'id', v: word });
                continue;
            }

            // Toán tử 2 ký tự
            var two = src.substr(i, 2);
            if (['>=', '<=', '==', '!=', '&&', '||', '<>'].indexOf(two) !== -1) {
                tokens.push({ t: 'op', v: two === '<>' ? '!=' : two });
                i += 2;
                continue;
            }

            // Toán tử 1 ký tự (kèm ký hiệu tiếng Việt quen dùng)
            var map = { '×': '*', '÷': '/', ':': '/', '≥': '>=', '≤': '<=', '≠': '!=', '=': '==' };
            if (Object.prototype.hasOwnProperty.call(map, c)) {
                tokens.push({ t: 'op', v: map[c] });
                i++;
                continue;
            }
            if ('+-*/%^()<>!,'.indexOf(c) !== -1) {
                tokens.push({ t: c === '(' || c === ')' || c === ',' ? c : 'op', v: c });
                i++;
                continue;
            }

            throw new Error('Ký tự không hợp lệ: "' + c + '"');
        }
        return tokens;
    }

    /* ========================================================================
     *  3. PHÂN TÍCH & TÍNH (RECURSIVE DESCENT)
     *     or → and → compare → add → mul → unary → power → primary
     * ====================================================================== */

    var FUNCTIONS = {
        round: function (x, d) { return roundTo(toNum(x), d === undefined ? 0 : toNum(d)); },
        lamtron: function (x, d) { return FUNCTIONS.round(x, d); },
        floor: function (x) { return Math.floor(toNum(x)); },
        ceil: function (x) { return Math.ceil(toNum(x)); },
        abs: function (x) { return Math.abs(toNum(x)); },
        sqrt: function (x) { return Math.sqrt(toNum(x)); },
        pow: function (a, b) { return Math.pow(toNum(a), toNum(b)); },
        min: function () { return Math.min.apply(null, Array.prototype.map.call(arguments, toNum)); },
        max: function () { return Math.max.apply(null, Array.prototype.map.call(arguments, toNum)); },
        random: function (a, b) { return randInt(toNum(a), toNum(b), this.rng); },
        gcd: function (a, b) { return gcd(toNum(a), toNum(b)); },
        ucln: function (a, b) { return gcd(toNum(a), toNum(b)); },
        lcm: function (a, b) {
            var g = gcd(toNum(a), toNum(b));
            return g === 0 ? 0 : Math.abs(Math.round(toNum(a)) * Math.round(toNum(b))) / g;
        },
        bcnn: function (a, b) { return FUNCTIONS.lcm(a, b); }
    };

    function Parser(tokens, vars, rng) {
        this.tokens = tokens;
        this.rng = rng;
        this.pos = 0;
        this.vars = vars || {};
    }

    Parser.prototype.peek = function () { return this.tokens[this.pos]; };
    Parser.prototype.next = function () { return this.tokens[this.pos++]; };
    Parser.prototype.isOp = function (ops) {
        var tk = this.peek();
        return !!tk && tk.t === 'op' && ops.indexOf(tk.v) !== -1;
    };
    Parser.prototype.expect = function (type) {
        var tk = this.next();
        if (!tk || tk.t !== type) throw new Error('Thiếu "' + type + '"');
        return tk;
    };

    Parser.prototype.parseOr = function () {
        var left = this.parseAnd();
        while (this.isOp(['||'])) {
            this.next();
            var skipped = this.skipValue;
            this.skipValue = skipped || truthy(left);
            var right = this.parseAnd();
            this.skipValue = skipped;
            left = truthy(left) || truthy(right);
        }
        return left;
    };

    Parser.prototype.parseAnd = function () {
        var left = this.parseCompare();
        while (this.isOp(['&&'])) {
            this.next();
            var skipped = this.skipValue;
            this.skipValue = skipped || !truthy(left);
            var right = this.parseCompare();
            this.skipValue = skipped;
            left = truthy(left) && truthy(right);
        }
        return left;
    };

    Parser.prototype.parseCompare = function () {
        var left = this.parseAdd();
        while (this.isOp(['>', '<', '>=', '<=', '==', '!='])) {
            var op = this.next().v;
            var right = this.parseAdd();
            var bothNum = looksNumeric(left) && looksNumeric(right);
            var a = bothNum ? toNum(left) : String(left).trim().toLowerCase();
            var b = bothNum ? toNum(right) : String(right).trim().toLowerCase();
            var eq = bothNum ? Math.abs(a - b) < 1e-9 : a === b;
            switch (op) {
                case '>': left = a > b && !eq; break;
                case '<': left = a < b && !eq; break;
                case '>=': left = a > b || eq; break;
                case '<=': left = a < b || eq; break;
                case '==': left = eq; break;
                case '!=': left = !eq; break;
            }
        }
        return left;
    };

    Parser.prototype.parseAdd = function () {
        var left = this.parseMul();
        while (this.isOp(['+', '-'])) {
            var op = this.next().v;
            var right = this.parseMul();
            if (op === '+' && !(looksNumeric(left) && looksNumeric(right))) {
                left = formatValue(left) + formatValue(right);    // ghép chuỗi
            } else {
                left = this.skipValue ? 0 : checkedValue(op === '+' ? toNum(left) + toNum(right) : toNum(left) - toNum(right));
            }
        }
        return left;
    };

    Parser.prototype.parseMul = function () {
        var left = this.parseUnary();
        while (this.isOp(['*', '/', '%'])) {
            var op = this.next().v;
            var right = toNum(this.parseUnary());
            var l = toNum(left);
            if (this.skipValue) { left = 0; continue; }
            if ((op === '/' || op === '%') && right === 0) throw new Error('Chia cho 0');
            left = checkedValue(op === '*' ? l * right : (op === '/' ? l / right : l % right));
        }
        return left;
    };

    Parser.prototype.parseUnary = function () {
        if (this.isOp(['-', '+'])) {
            var op = this.next().v;
            var n = toNum(this.parseUnary());
            return this.skipValue ? 0 : checkedValue(op === '-' ? -n : n);
        }
        if (this.isOp(['!'])) { this.next(); return !truthy(this.parseUnary()); }
        return this.parsePower();
    };

    Parser.prototype.parsePower = function () {
        var base = this.parsePrimary();
        if (this.isOp(['^'])) {
            this.next();
            var exp = this.parseUnary();          // ^ kết hợp phải: 2^3^2 = 2^9
            return this.skipValue ? 0 : checkedValue(Math.pow(toNum(base), toNum(exp)));
        }
        return base;
    };

    Parser.prototype.parsePrimary = function () {
        var tk = this.next();
        if (!tk) throw new Error('Biểu thức bị thiếu');

        if (tk.t === 'num' || tk.t === 'str') return this.skipValue ? 0 : checkedValue(tk.v);

        if (tk.t === '(') {
            var v = this.parseOr();
            this.expect(')');
            return v;
        }

        if (tk.t === 'id') {
            var nextTk = this.peek();
            // Lời gọi hàm
            if (nextTk && nextTk.t === '(') {
                var fn = Object.prototype.hasOwnProperty.call(FUNCTIONS, tk.v.toLowerCase()) && FUNCTIONS[tk.v.toLowerCase()];
                if (!fn) throw new Error('Không có hàm "' + tk.v + '"');
                this.next();
                var args = [];
                if (!(this.peek() && this.peek().t === ')')) {
                    args.push(this.parseOr());
                    while (this.peek() && this.peek().t === ',') {
                        this.next();
                        args.push(this.parseOr());
                    }
                }
                this.expect(')');
                return this.skipValue ? 0 : checkedValue(fn.apply(this, args));
            }
            // Hằng số
            if (tk.v === 'pi' || tk.v === 'PI') return Math.PI;
            // Biến
            if (isSafeName(tk.v) && Object.prototype.hasOwnProperty.call(this.vars, tk.v)) {
                var raw = this.vars[tk.v];
                return looksNumeric(raw) ? toNum(raw) : raw;
            }
            throw new Error('Biến "' + tk.v + '" chưa được khai báo');
        }

        throw new Error('Không hiểu "' + tk.v + '"');
    };

    /**
     * Tính một biểu thức với bảng biến cho trước.
     * @param {string} expr - biểu thức, ví dụ "a * b + 1"
     * @param {Object} vars - bảng biến
     * @returns {*} kết quả (số, chuỗi hoặc true/false)
     */
    function evaluate(expr, vars, rng) {
        var src = String(expr == null ? '' : expr).trim();
        if (src === '') throw new Error('Biểu thức trống');
        if (src.length > MAX_EXPR_LENGTH) throw new Error('Biểu thức quá dài');
        var parser = new Parser(tokenize(src), vars, rng);
        var value = parser.parseOr();
        if (parser.pos < parser.tokens.length) {
            throw new Error('Thừa "' + parser.tokens[parser.pos].v + '"');
        }
        return checkedValue(value);
    }

    function tryEvaluate(expr, vars, rng) {
        try {
            return { ok: true, value: evaluate(expr, vars, rng), error: '' };
        } catch (err) {
            return { ok: false, value: undefined, error: err.message || String(err) };
        }
    }

    /* ========================================================================
     *  4. SINH SỐ LIỆU NGẪU NHIÊN CHO MỘT CÂU HỎI
     * ====================================================================== */

    function isSafeName(name) {
        return name !== 'prototype' && !(name in Object.prototype);
    }

    function isValidName(name) {
        return typeof name === 'string' && NAME_RE.test(name) && isSafeName(name) && !/^(pi|and|or|not|và|hoặc|không)$/i.test(name);
    }

    function hasRandomSetup(data) {
        return !!data && data.randomEnabled !== false && !!((data.randomVars || []).length || data.randomCondition);
    }

    function listItems(def) {
        if (Array.isArray(def.list)) return def.list.map(String);
        if (!def.listExpressions) return String(def.list ?? '').split(/[,;|\n]/).map(s => s.trim()).filter(Boolean);
        const items = [];
        let item = '', depth = 0, quote = '';
        for (const ch of String(def.list ?? '')) {
            if (item.trimStart().startsWith('=')) {
                if (quote) {
                    item += ch;
                    if (ch === quote) quote = '';
                    continue;
                }
                if (ch === '"' || ch === "'") quote = ch;
                if (ch === '(') depth++;
                if (ch === ')') depth--;
            }
            if (!depth && !quote && ',;|\n'.includes(ch)) {
                if (item.trim()) items.push(item.trim());
                item = '';
            } else item += ch;
        }
        if (item.trim()) items.push(item.trim());
        return items;
    }

    function validateDefinitions(defs) {
        const dependencies = new Map();
        for (const def of defs) {
            if (!def || !isValidName(def.name)) throw new Error('Tên biến không hợp lệ: ' + (def && def.name || '(trống)'));
            if (dependencies.has(def.name)) throw new Error('Tên biến bị trùng: ' + def.name);
            let fields;
            switch (def.mode || 'range') {
                case 'formula': fields = [def.expr]; break;
                case 'list': fields = (def.listExpressions ? listItems(def) : []).filter(s => s.startsWith('=')).map(s => s.slice(1)); break;
                case 'range': fields = [def.min, def.max, def.step].filter(v => v != null && !looksNumeric(v)); break;
                default: throw new Error('Kiểu biến không hợp lệ: ' + def.mode);
            }
            const refs = new Set();
            for (const field of fields) {
                const expr = String(field || '');
                if (expr.length > MAX_EXPR_LENGTH) throw new Error('Biểu thức quá dài: ' + def.name);
                const tokens = tokenize(expr);
                tokens.forEach((t, i) => {
                    if (t.t === 'id' && tokens[i + 1]?.t !== '(') refs.add(t.v);
                });
            }
            dependencies.set(def.name, refs);
        }
        const done = new Set();
        const visiting = new Set();
        function visit(name) {
            if (visiting.has(name)) throw new Error('Tham chiếu vòng tại biến ' + name);
            if (done.has(name)) return;
            visiting.add(name);
            for (const ref of dependencies.get(name)) if (dependencies.has(ref)) visit(ref);
            visiting.delete(name);
            done.add(name);
        }
        for (const name of dependencies.keys()) visit(name);
        done.clear();
        for (const [name, refs] of dependencies) {
            for (const ref of refs) {
                if (dependencies.has(ref) && !done.has(ref)) throw new Error(name + ' tham chiếu biến khai báo sau: ' + ref);
            }
            done.add(name);
        }
    }

    /** Ô "min/max/step" có thể là số hoặc biểu thức tham chiếu biến trước đó. */
    function numberParam(raw, vars, fallback, rng) {
        if (raw === '' || raw == null) return fallback;
        var direct = toNum(raw);
        if (isFinite(direct)) return direct;
        var r = evaluate(String(raw), vars, rng);
        var n = toNum(r);
        if (!isFinite(n)) throw new Error('"' + raw + '" không phải số');
        return n;
    }

    /** Sinh giá trị cho MỘT biến. */
    function generateOne(def, vars, rng) {
        var mode = def.mode || 'range';

        if (mode === 'formula') {
            return evaluate(def.expr, vars, rng);
        }

        if (mode === 'list') {
            var items = listItems(def).map(item => def.listExpressions && item.startsWith('=') ? evaluate(item.slice(1), vars, rng) : item);
            if (!items.length) throw new Error('Danh sách của biến "' + def.name + '" đang trống');
            var picked = items[Math.floor((rng || Math.random)() * items.length)];
            return looksNumeric(picked) ? toNum(picked) : picked;
        }

        // mode === 'range'
        var min = numberParam(def.min, vars, 1, rng);
        var max = numberParam(def.max, vars, 10, rng);
        // Tệp 3.9 cho phép đảo hai cận, bước âm và bước 0 (mặc định là 1).
        var step = Math.abs(numberParam(def.step, vars, 1, rng)) || 1;
        if (max < min) [min, max] = [max, min];
        var count = Math.floor((max - min) / step + 1e-9);
        if (!Number.isSafeInteger(count)) throw new Error('Khoảng hoặc bước nhảy quá lớn: ' + def.name);
        var value = min + step * randInt(0, count, rng);
        var digits = Math.max(decimalsOf(step), decimalsOf(min));
        value = roundTo(value, digits);
        if (def.nonZero && value === 0) {
            if (count === 0) throw new Error('Biến "' + def.name + '" chỉ có thể bằng 0');
            throw new RetrySignal();
        }
        return value;
    }

    /** Tín hiệu nội bộ: bộ số hiện tại không hợp lệ ⇒ thử lại. */
    function RetrySignal() {}

    /**
     * Sinh toàn bộ biến ngẫu nhiên và ghi vào `vars`.
     * Lặp lại tối đa MAX_ATTEMPTS lần cho tới khi thoả `randomCondition`.
     *
     * @param {Object} data - block.data
     * @param {Object} vars - bảng biến của ngữ cảnh chạy (bị ghi đè)
     * @returns {{ok:boolean, attempts:number, error:string}}
     */
    function generate(data, vars, rng) {
        var result = { ok: true, attempts: 0, error: '' };
        if (!hasRandomSetup(data)) return result;

        var defs = data.randomVars || [];
        try { validateDefinitions(defs); }
        catch (err) { return { ok: false, attempts: 0, rejected: 0, error: err.message }; }
        result.rejected = 0;
        var condition = String(data.randomCondition || '').trim();
        var success = null;     // bộ số thoả điều kiện

        for (var attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            result.attempts = attempt;
            var trial = Object.assign(Object.create(null), vars);
            try {
                defs.forEach(function (def) {
                    trial[def.name] = generateOne(def, trial, rng);
                });
            } catch (err) {
                if (err instanceof RetrySignal) { result.rejected++; continue; }
                result.ok = false;
                result.error = err.message || String(err);
                break;
            }

            if (!condition) { success = trial; break; }
            var check = tryEvaluate(condition, trial, rng);
            if (!check.ok) {
                result.ok = false;
                result.error = 'Điều kiện: ' + check.error;
                break;
            }
            if (truthy(check.value)) { success = trial; break; }
            result.rejected++;
        }

        if (success) {
            defs.forEach(function (def) {
                vars[def.name] = success[def.name];
            });
        }
        if (!success && result.ok) {
            result.ok = false;
            result.error = 'Không tìm được bộ số thoả điều kiện sau ' + MAX_ATTEMPTS + ' lần thử';
        }
        return result;
    }

    /* ========================================================================
     *  5. TỰ TẠO ĐÁP ÁN TRẮC NGHIỆM (đáp án đúng + đáp án nhiễu, vị trí ngẫu nhiên)
     * ====================================================================== */

    function shuffleInPlace(arr, rng) {
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor((rng || Math.random)() * (i + 1));
            var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        }
        return arr;
    }

    /**
     * Dựng danh sách lựa chọn trắc nghiệm từ công thức đáp án đúng.
     * Đáp án nhiễu được sinh quanh đáp án đúng (± tối đa `spread` đơn vị),
     * không trùng nhau, không âm nếu đáp án đúng không âm, sau đó xáo trộn để
     * đáp án đúng nằm ở vị trí ngẫu nhiên.
     *
     * @param {Object} data - block.data (đọc data.autoAnswer)
     * @param {Object} vars - bảng biến đã sinh
     * @returns {Array<{text:string, correct:boolean}>|null} null nếu không bật
     */
    function buildAutoOptions(data, vars, rng, stats) {
        var cfg = data && data.autoAnswer;
        if (data.randomEnabled === false || !cfg || !cfg.enabled) return null;
        var count = Number(cfg.count == null ? 4 : cfg.count);
        if (!Number.isInteger(count) || count < 2 || count > 8) throw new Error('Số lựa chọn phải từ 2 đến 8');
        if (stats) stats.requested = count - 1;
        var correct = evaluate(cfg.expr, vars, rng);
        var digits = cfg.decimals == null || cfg.decimals === '' ? null : Number(cfg.decimals);
        if (digits !== null && (!Number.isInteger(digits) || digits < 0 || digits > 6)) throw new Error('Số chữ số thập phân phải từ 0 đến 6');
        var options = [];
        var used = new Set();
        function add(value, isCorrect) {
            var number = toNum(value);
            if (digits !== null && Number.isFinite(number)) value = roundTo(number, digits);
            if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('Đáp án không hữu hạn');
            var text = formatValue(value).trim();
            if (!text) throw new Error('Đáp án trống');
            var key = looksNumeric(text) ? String(toNum(text)) : text.toLowerCase();
            if (used.has(key)) return;
            used.add(key);
            options.push({ id: 'auto_' + options.length, text: text, correct: isCorrect });
            if (stats && !isCorrect) stats.valid++;
        }
        add(correct, true);
        var formulas = String(cfg.distractors || '').split(/[;\n]/).map(s => s.trim()).filter(Boolean);
        for (const expr of formulas) {
            const value = evaluate(expr, vars, rng);
            if (options.length < count) add(value, false);
        }
        if (options.length < count && looksNumeric(correct) && cfg.method !== 'formula') {
            var c = toNum(options[0].text);
            var places = digits === null ? Math.min(4, decimalsOf(c)) : digits;
            var spread = Number(cfg.spread == null ? 5 : cfg.spread);
            if (!Number.isSafeInteger(spread) || spread < 1 || spread > 10000) throw new Error('Độ lệch phải từ 1 đến 10000 bước');
            var offsets = [];
            for (var k = 1; k <= spread; k++) offsets.push(-k, k);
            shuffleInPlace(offsets, rng);
            for (const offset of offsets) {
                const candidate = roundTo(c + offset / Math.pow(10, places), places);
                if (c < 0 || candidate >= 0) add(candidate, false);
                if (options.length === count) break;
            }
        }
        if (options.length !== count) throw new Error('Chỉ tạo được ' + options.length + '/' + count + ' lựa chọn khác nhau');
        return shuffleInPlace(options, rng);
    }

    function matchesAnswer(input, answer, tolerance) {
        var actual = String(input ?? '').trim().toLowerCase();
        var expected = String(answer ?? '').trim().toLowerCase();
        if (!actual || !expected) return false;
        if (actual === expected) return true;
        if (!tolerance || !looksNumeric(actual) || !looksNumeric(expected)) return false;
        var a = toNum(actual), b = toNum(expected);
        var amount = Number(tolerance.value);
        if (!Number.isFinite(amount) || amount < 0) return false;
        if (tolerance.mode === 'round') return roundTo(a, amount) === roundTo(b, amount);
        if (tolerance.mode !== 'absolute' && tolerance.mode !== 'relative') return false;
        var limit = tolerance.mode === 'relative' ? Math.abs(b) * amount / 100 : amount;
        return a === b || (limit > 0 && Math.abs(a - b) <= limit * (1 + Number.EPSILON) + Math.min(limit * 1e-12, Number.EPSILON * Math.abs(b)));
    }

    /* ========================================================================
     *  6. XUẤT API
     * ====================================================================== */
    global.QuizRandom = {
        matchesAnswer: matchesAnswer,
        algorithmVersion: 1,
        newSeed: newSeed,
        questionSeed: questionSeed,
        shuffle: shuffleInPlace,
        MAX_ATTEMPTS: MAX_ATTEMPTS,
        evaluate: evaluate,
        tryEvaluate: tryEvaluate,
        generate: generate,
        buildAutoOptions: buildAutoOptions,
        formatValue: formatValue,
        hasRandomSetup: hasRandomSetup,
        isValidName: isValidName,
        truthy: truthy
    };

})(window);
