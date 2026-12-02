/* ============================================================================
 *  MODULE: js/ghost/ghost-storage.js — ĐỊNH DANH, PHIÊN BẢN, INDEXEDDB & SAO LƯU
 *  ---------------------------------------------------------------------------
 *  Thực hiện theo đặc tả GHOST ARENA:
 *    - Mục 2  : Hệ thống lưu thành tích Top 20 theo quiz & phiên bản tương thích
 *    - Mục 9  : ID cố định cho câu hỏi/đáp án & dữ liệu answerEvents
 *    - Mục 10 : Lưu trữ IndexedDB (7 nhóm dữ liệu: quizzes, quizRevisions,
 *               sessions, answerEvents, leaderboards, statistics, ghostSettings)
 *    - Mục 11 : Xuất/nhập toàn bộ dữ liệu JSON (và ZIP khi có nhiều media)
 *               hỗ trợ Xem trước, Gộp (Merge) và Thay thế (Replace)
 *    - Mục 12 : Xử lý thay đổi nội dung Quiz (tăng version, giữ lịch sử khi đổi thứ tự)
 * ========================================================================== */

var GHOST_SCHEMA_VERSION = 1;
var GHOST_DB_NAME = 'QuizStudioGhostArena';
var GHOST_DB_VERSION = 1;
var GHOST_ZIP_MEDIA_THRESHOLD_BYTES = 1500000; // ~1.5 MB media nhúng

/** ID định danh cố định của bộ quiz đang mở trên workspace */
var currentQuizId = '';

/** Trạng thái bộ nhớ dự phòng nếu trình duyệt không hỗ trợ IndexedDB */
var ghostMemoryFallback = {
    quizzes: {},
    quizRevisions: {},
    sessions: {},
    answerEvents: {},
    leaderboards: {},
    statistics: {},
    ghostSettings: {}
};

/**
 * Sinh ID ổn định dạng tiền tố + chuỗi ngẫu nhiên/thời gian.
 * @param {string} prefix
 * @returns {string}
 */
function ghostGenId(prefix) {
    var rnd = Math.random().toString(36).slice(2, 8);
    var ts = Date.now().toString(36);
    return (prefix || 'id') + '_' + ts + '_' + rnd;
}

/**
 * Hàm băm chuỗi FNV-1a 32-bit trả về hex 8 ký tự.
 * @param {string} str
 * @returns {string}
 */
function ghostHashString(str) {
    var h = 2166136261 >>> 0;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
}

/**
 * Chuẩn hóa đối tượng trước khi băm (sắp xếp key ổn định).
 * @param {*} value
 * @returns {string}
 */
function ghostStableStringify(value) {
    if (value === null || typeof value !== 'object') {
        return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
        return '[' + value.map(ghostStableStringify).join(',') + ']';
    }
    var keys = Object.keys(value).sort();
    return '{' + keys.map(function (k) {
        return JSON.stringify(k) + ':' + ghostStableStringify(value[k]);
    }).join(',') + '}';
}

/**
 * Tạo ID cố định cho bộ quiz hiện tại nếu chưa có.
 * @param {string} [preferredId]
 * @returns {string}
 */
function ensureCurrentQuizId(preferredId) {
    if (preferredId && typeof preferredId === 'string') {
        currentQuizId = preferredId;
        return currentQuizId;
    }
    if (!currentQuizId) {
        currentQuizId = ghostGenId('quiz');
    }
    return currentQuizId;
}

/**
 * Bảo đảm mọi thành phần đáp án của 6 loại câu hỏi đều có ID cố định,
 * KHÔNG thay đổi định dạng gốc mà Player/Editor đang đọc.
 * @param {string} type
 * @param {Object} data
 */
function ensureQuestionAnswerIds(type, data) {
    if (!data || typeof data !== 'object') return;

    if (type === 'multiple-choice' || type === 'multi-answer') {
        if (Array.isArray(data.options)) {
            data.options.forEach(function (opt, i) {
                if (opt && typeof opt === 'object' && !opt.id) {
                    opt.id = 'opt_' + ghostHashString((opt.text || '') + '|' + i + '|' + Math.random());
                }
            });
        }
    } else if (type === 'ordering') {
        if (Array.isArray(data.items)) {
            if (!Array.isArray(data.itemIds)) data.itemIds = [];
            data.items.forEach(function (text, i) {
                if (!data.itemIds[i]) {
                    data.itemIds[i] = 'ord_' + ghostHashString(String(text || '') + '|' + i + '|' + Math.random());
                }
            });
            data.itemIds.length = data.items.length;
        }
    } else if (type === 'matching') {
        if (Array.isArray(data.pairs)) {
            data.pairs.forEach(function (pair, i) {
                if (pair && typeof pair === 'object' && !pair.id) {
                    pair.id = 'c_' + ghostHashString((pair.concept || '') + '|' + i + '|' + Math.random());
                }
            });
        }
        if (Array.isArray(data.explanationsAll)) {
            if (!data.expIds || typeof data.expIds !== 'object') data.expIds = {};
            data.explanationsAll.forEach(function (exp, i) {
                if (!data.expIds[exp]) {
                    data.expIds[exp] = 'exp_' + ghostHashString(String(exp || '') + '|' + i);
                }
            });
        }
    } else if (type === 'hotspot') {
        if (Array.isArray(data.regions)) {
            data.regions.forEach(function (reg, i) {
                if (reg && typeof reg === 'object' && !reg.id) {
                    reg.id = 'reg_' + ghostHashString((reg.label || '') + '|' + i + '|' + Math.random());
                }
            });
        }
    } else if (type === 'cloze' || type === 'dropdown') {
        if (Array.isArray(data.blanks)) {
            data.blanks.forEach(function (blank, i) {
                if (blank && typeof blank === 'object' && !blank.id) {
                    blank.id = 'b_' + (i + 1) + '_' + ghostHashString(String(i) + '|' + Math.random());
                }
            });
        }
    }
}

/**
 * Tính mã băm nội dung & đáp án của một câu hỏi (không phụ thuộc vị trí x, y).
 * @param {string} type
 * @param {Object} data
 * @returns {string}
 */
function computeQuestionContentHash(type, data) {
    var d = data || {};
    var core = {
        type: type,
        question: d.question || '',
        paragraph: d.paragraph || '',
        timeLimit: Number(d.timeLimit) || 0,
        score: Number(d.score) || 0,
        allowPartial: !!d.allowPartial,
        maxAttempts: Math.max(1, parseInt(d.maxAttempts, 10) || 1),
        options: d.options || null,
        items: d.items || null,
        pairs: d.pairs || null,
        explanationsAll: d.explanationsAll || null,
        answers: d.answers || null,
        regions: d.regions || null,
        blanks: d.blanks || null,
        randomVars: d.randomVars || null,
        randomConstraints: d.randomConstraints || null,
        autoAnswer: d.autoAnswer || null,
        program: d.program || null
    };
    return ghostHashString(ghostStableStringify(core));
}

/**
 * Bảo đảm một khối câu hỏi có ID cố định, version >= 1, contentHash và ID đáp án.
 * @param {Object} block
 * @returns {Object}
 */
function ensureQuestionIdentity(block) {
    if (!block || !block.data) return block;
    if (!block.id) block.id = ghostGenId('q');
    ensureQuestionAnswerIds(block.type, block.data);
    var hash = computeQuestionContentHash(block.type, block.data);
    if (!block.data.version || !isFinite(Number(block.data.version))) {
        block.data.version = 1;
    }
    if (!block.data.contentHash) {
        block.data.contentHash = hash;
    }
    return block;
}

/**
 * Kiểm tra và tăng phiên bản câu hỏi khi nội dung hoặc đáp án thay đổi.
 * Chỉ đổi thứ tự/vị trí trên canvas KHÔNG làm tăng version.
 * @param {Object} block
 * @returns {boolean} true nếu version vừa được tăng
 */
function bumpQuestionVersionIfChanged(block) {
    if (!block || !block.data) return false;
    ensureQuestionAnswerIds(block.type, block.data);
    var newHash = computeQuestionContentHash(block.type, block.data);
    if (!block.data.version || !isFinite(Number(block.data.version))) {
        block.data.version = 1;
    }
    if (block.data.contentHash && block.data.contentHash !== newHash) {
        block.data.version = Number(block.data.version) + 1;
        block.data.contentHash = newHash;
        return true;
    }
    block.data.contentHash = newHash;
    return false;
}

/**
 * Tính thông tin phiên bản tổng thể của bộ quiz hiện tại.
 * Chú ý: sắp xếp chữ ký câu hỏi theo questionId để việc ĐẢO THỨ TỰ câu hỏi
 * KHÔNG làm đổi scoringSignature và KHÔNG làm mất lịch sử / Top 20.
 * @param {string} quizId
 * @param {Array<Object>} quizBlocks
 * @param {Object} [playSettings]
 * @returns {Object}
 */
function computeQuizRevisionInfo(quizId, quizBlocks, playSettings) {
    var qid = ensureCurrentQuizId(quizId);
    var list = Array.isArray(quizBlocks) ? quizBlocks : [];
    var signatures = list.map(function (b) {
        ensureQuestionIdentity(b);
        var d = b.data || {};
        var hasCustomProgram = !!(d.program && d.program.stacks
            && ((d.program.stacks.correct && d.program.stacks.correct.length)
                || (d.program.stacks.setup && d.program.stacks.setup.length)));
        return {
            questionId: b.id,
            version: Number(d.version) || 1,
            type: b.type,
            timeLimit: Number(d.timeLimit) || 0,
            score: Number(d.score) || 0,
            allowPartial: !!d.allowPartial,
            maxAttempts: Math.max(1, parseInt(d.maxAttempts, 10) || 1),
            hasCustomProgram: hasCustomProgram,
            contentHash: d.contentHash || computeQuestionContentHash(b.type, d)
        };
    });

    var sorted = signatures.slice().sort(function (a, b) {
        return String(a.questionId).localeCompare(String(b.questionId));
    });

    var useTimerFlag = playSettings && playSettings.useTimer === false ? '0' : '1';
    var scoringSignature = ghostHashString(ghostStableStringify({
        useTimer: useTimerFlag,
        items: sorted.map(function (s) {
            return [s.questionId, s.version, s.timeLimit, s.score, s.allowPartial, s.maxAttempts, s.hasCustomProgram];
        })
    }));

    var revisionId = qid + '_rev_' + scoringSignature;
    return {
        quizId: qid,
        revisionId: revisionId,
        scoringSignature: scoringSignature,
        leaderboardKey: qid + '::' + scoringSignature,
        questionSignatures: signatures,
        questionCount: signatures.length
    };
}

/**
 * Mở kết nối IndexedDB với 7 object stores theo đặc tả.
 * @returns {Promise<IDBDatabase|null>}
 */
function openGhostDatabase() {
    return new Promise(function (resolve) {
        if (typeof indexedDB === 'undefined') {
            resolve(null);
            return;
        }
        try {
            var req = indexedDB.open(GHOST_DB_NAME, GHOST_DB_VERSION);
            req.onupgradeneeded = function (e) {
                var db = e.target.result;
                if (!db.objectStoreNames.contains('quizzes')) {
                    db.createObjectStore('quizzes', { keyPath: 'quizId' });
                }
                if (!db.objectStoreNames.contains('quizRevisions')) {
                    var revStore = db.createObjectStore('quizRevisions', { keyPath: 'revisionId' });
                    revStore.createIndex('by_quiz', 'quizId', { unique: false });
                }
                if (!db.objectStoreNames.contains('sessions')) {
                    var sesStore = db.createObjectStore('sessions', { keyPath: 'sessionId' });
                    sesStore.createIndex('by_quiz', 'quizId', { unique: false });
                }
                if (!db.objectStoreNames.contains('answerEvents')) {
                    var evStore = db.createObjectStore('answerEvents', { keyPath: 'eventId' });
                    evStore.createIndex('by_session', 'sessionId', { unique: false });
                    evStore.createIndex('by_question', ['quizId', 'questionId'], { unique: false });
                }
                if (!db.objectStoreNames.contains('leaderboards')) {
                    db.createObjectStore('leaderboards', { keyPath: 'key' });
                }
                if (!db.objectStoreNames.contains('statistics')) {
                    db.createObjectStore('statistics', { keyPath: 'key' });
                }
                if (!db.objectStoreNames.contains('ghostSettings')) {
                    db.createObjectStore('ghostSettings', { keyPath: 'key' });
                }
            };
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { resolve(null); };
        } catch (err) {
            resolve(null);
        }
    });
}

/**
 * Đọc tất cả bản ghi trong một object store.
 * @param {string} storeName
 * @returns {Promise<Array<Object>>}
 */
function ghostDbGetAll(storeName) {
    return openGhostDatabase().then(function (db) {
        if (!db) {
            var map = ghostMemoryFallback[storeName] || {};
            return Object.keys(map).map(function (k) { return JSON.parse(JSON.stringify(map[k])); });
        }
        return new Promise(function (resolve) {
            try {
                var tx = db.transaction(storeName, 'readonly');
                var store = tx.objectStore(storeName);
                var req = store.getAll();
                req.onsuccess = function () { resolve(req.result || []); };
                req.onerror = function () { resolve([]); };
            } catch (e) {
                resolve([]);
            }
        });
    });
}

/**
 * Đọc một bản ghi theo khóa chính.
 * @param {string} storeName
 * @param {string} key
 * @returns {Promise<Object|null>}
 */
function ghostDbGet(storeName, key) {
    return openGhostDatabase().then(function (db) {
        if (!db) {
            var map = ghostMemoryFallback[storeName] || {};
            return map[key] ? JSON.parse(JSON.stringify(map[key])) : null;
        }
        return new Promise(function (resolve) {
            try {
                var tx = db.transaction(storeName, 'readonly');
                var req = tx.objectStore(storeName).get(key);
                req.onsuccess = function () { resolve(req.result || null); };
                req.onerror = function () { resolve(null); };
            } catch (e) {
                resolve(null);
            }
        });
    });
}

/**
 * Ghi một bản ghi vào store.
 * @param {string} storeName
 * @param {Object} value
 * @returns {Promise<boolean>}
 */
function ghostDbPut(storeName, value) {
    return openGhostDatabase().then(function (db) {
        if (!db) {
            if (!ghostMemoryFallback[storeName]) ghostMemoryFallback[storeName] = {};
            var k = value.quizId || value.revisionId || value.sessionId || value.eventId || value.key;
            ghostMemoryFallback[storeName][k] = JSON.parse(JSON.stringify(value));
            return true;
        }
        return new Promise(function (resolve) {
            try {
                var tx = db.transaction(storeName, 'readwrite');
                tx.objectStore(storeName).put(value);
                tx.oncomplete = function () { resolve(true); };
                tx.onerror = function () { resolve(false); };
            } catch (e) {
                resolve(false);
            }
        });
    });
}

/**
 * Ghi nhiều bản ghi trong một transaction.
 * @param {string} storeName
 * @param {Array<Object>} values
 * @returns {Promise<boolean>}
 */
function ghostDbPutMany(storeName, values) {
    if (!Array.isArray(values) || !values.length) return Promise.resolve(true);
    return openGhostDatabase().then(function (db) {
        if (!db) {
            if (!ghostMemoryFallback[storeName]) ghostMemoryFallback[storeName] = {};
            values.forEach(function (value) {
                var k = value.quizId || value.revisionId || value.sessionId || value.eventId || value.key;
                ghostMemoryFallback[storeName][k] = JSON.parse(JSON.stringify(value));
            });
            return true;
        }
        return new Promise(function (resolve) {
            try {
                var tx = db.transaction(storeName, 'readwrite');
                var store = tx.objectStore(storeName);
                values.forEach(function (v) { store.put(v); });
                tx.oncomplete = function () { resolve(true); };
                tx.onerror = function () { resolve(false); };
            } catch (e) {
                resolve(false);
            }
        });
    });
}

/**
 * Xoá một bản ghi theo khoá.
 * @param {string} storeName
 * @param {string} key
 * @returns {Promise<boolean>}
 */
function ghostDbDelete(storeName, key) {
    return openGhostDatabase().then(function (db) {
        if (!db) {
            if (ghostMemoryFallback[storeName]) delete ghostMemoryFallback[storeName][key];
            return true;
        }
        return new Promise(function (resolve) {
            try {
                var tx = db.transaction(storeName, 'readwrite');
                tx.objectStore(storeName).delete(key);
                tx.oncomplete = function () { resolve(true); };
                tx.onerror = function () { resolve(false); };
            } catch (e) {
                resolve(false);
            }
        });
    });
}

/**
 * Xoá toàn bộ bản ghi trong một store.
 * @param {string} storeName
 * @returns {Promise<boolean>}
 */
function ghostDbClear(storeName) {
    return openGhostDatabase().then(function (db) {
        if (!db) {
            ghostMemoryFallback[storeName] = {};
            return true;
        }
        return new Promise(function (resolve) {
            try {
                var tx = db.transaction(storeName, 'readwrite');
                tx.objectStore(storeName).clear();
                tx.oncomplete = function () { resolve(true); };
                tx.onerror = function () { resolve(false); };
            } catch (e) {
                resolve(false);
            }
        });
    });
}

/**
 * So sánh 2 thành tích ván chơi để xếp hạng Top 20:
 *   1. Tỷ lệ điểm đạt được (scoreRatio) giảm dần
 *   2. Tỷ lệ đúng (accuracyRatio) giảm dần
 *   3. Tổng thời gian hoàn thành (totalTimeMs) tăng dần
 *   4. Thời điểm hoàn thành (finishedAt) cũ hơn đứng trước
 * @param {Object} a
 * @param {Object} b
 * @returns {number}
 */
function compareSessionsForTop20(a, b) {
    var sr = (Number(b.scoreRatio) || 0) - (Number(a.scoreRatio) || 0);
    if (Math.abs(sr) > 1e-6) return sr;
    var ar = (Number(b.accuracyRatio) || 0) - (Number(a.accuracyRatio) || 0);
    if (Math.abs(ar) > 1e-6) return ar;
    var tm = (Number(a.totalTimeMs) || 0) - (Number(b.totalTimeMs) || 0);
    if (Math.abs(tm) > 1) return tm;
    return (Number(a.finishedAt) || 0) - (Number(b.finishedAt) || 0);
}

/**
 * Cập nhật đối tượng thống kê tích lũy từ danh sách answerEvents của người thật.
 * @param {Object|null} stat
 * @param {string} key
 * @param {Object} session
 * @param {Array<Object>} events
 * @returns {Object}
 */
function mergeSessionIntoStatistics(stat, key, session, events) {
    var s = stat ? JSON.parse(JSON.stringify(stat)) : {
        key: key,
        totalSessions: 0,
        totalAnswers: 0,
        totalCorrect: 0,
        byType: {},
        overallRatios: [],
        countedSessionIds: []
    };
    if (!Array.isArray(s.countedSessionIds)) s.countedSessionIds = [];
    if (session && session.sessionId && s.countedSessionIds.indexOf(session.sessionId) !== -1) {
        return s; // Chống cộng trùng thống kê tích lũy
    }
    if (session && session.sessionId) {
        s.countedSessionIds.push(session.sessionId);
        if (s.countedSessionIds.length > 500) {
            s.countedSessionIds = s.countedSessionIds.slice(-500);
        }
    }
    s.totalSessions += 1;
    (events || []).forEach(function (ev) {
        if (!ev) return;
        s.totalAnswers += 1;
        if (ev.status === 'correct') s.totalCorrect += 1;
        var t = ev.questionType || 'multiple-choice';
        if (!s.byType[t]) {
            s.byType[t] = { attempts: 0, correct: 0, partialSum: 0, timeouts: 0, timeRatios: [] };
        }
        var bt = s.byType[t];
        bt.attempts += 1;
        if (ev.status === 'correct') bt.correct += 1;
        if (ev.status === 'timeout') bt.timeouts += 1;
        bt.partialSum += (typeof ev.partialRatio === 'number' ? ev.partialRatio : (ev.status === 'correct' ? 1 : 0));

        if (ev.timeLimitMs > 0 && ev.usedTimeMs > 0) {
            var r = Math.max(0.05, Math.min(1.0, ev.usedTimeMs / ev.timeLimitMs));
            bt.timeRatios.push(r);
            if (bt.timeRatios.length > 200) bt.timeRatios.shift();
            s.overallRatios.push(r);
            if (s.overallRatios.length > 400) s.overallRatios.shift();
        }
    });
    return s;
}

/**
 * Kho lưu trữ lịch sử, Top 20, thống kê và xuất/nhập cho Ghost Arena.
 */
var QuizGhostDB = {
    /**
     * Lưu metadata quiz & phiên bản hiện tại (chỉ lưu quiz thật).
     */
    saveQuizSnapshot: function (quizId, title, quizBlocks, playSettings) {
        var rev = computeQuizRevisionInfo(quizId, quizBlocks, playSettings);
        var quizRecord = {
            quizId: rev.quizId,
            title: title || 'Dự án Quiz',
            updatedAt: Date.now(),
            currentRevisionId: rev.revisionId,
            scoringSignature: rev.scoringSignature,
            blocksCount: rev.questionCount
        };
        var revRecord = {
            revisionId: rev.revisionId,
            quizId: rev.quizId,
            createdAt: Date.now(),
            scoringSignature: rev.scoringSignature,
            questionSignatures: rev.questionSignatures
        };
        return Promise.all([
            ghostDbPut('quizzes', quizRecord),
            ghostDbGet('quizRevisions', rev.revisionId).then(function (existing) {
                if (existing) return true; // Không ghi đè phiên bản đã có
                return ghostDbPut('quizRevisions', revRecord);
            })
        ]).then(function () { return rev; });
    },

    /**
     * Đọc cấu hình Ghost Arena từ IndexedDB.
     */
    loadSettings: function () {
        return ghostDbGet('ghostSettings', 'default').then(function (row) {
            if (!row) {
                return {
                    key: 'default',
                    enabled: true,
                    ghostCount: 4,
                    mode: 'mix',
                    mixKeepRatio: 0.70,
                    mixSwapRatio: 0.30,
                    autoAdvanceSec: 0
                };
            }
            return row;
        });
    },

    /**
     * Lưu cấu hình Ghost Arena vào IndexedDB.
     */
    saveSettings: function (cfg) {
        var next = Object.assign({
            key: 'default',
            enabled: true,
            ghostCount: 4,
            mode: 'mix',
            mixKeepRatio: 0.70,
            mixSwapRatio: 0.30,
            autoAdvanceSec: 0
        }, cfg || {}, { key: 'default' });
        next.ghostCount = Math.max(1, Math.min(20, parseInt(next.ghostCount, 10) || 4));
        next.mode = next.mode === 'replay' ? 'replay' : 'mix';
        return ghostDbPut('ghostSettings', next).then(function () { return next; });
    },

    /**
     * Ghi nhận 1 ván chơi HOÀN THÀNH của NGƯỜI CHƠI THẬT (tuyệt đối KHÔNG ghi Ghost).
     * Cập nhật thống kê tích lũy và bảng Top 20 theo (quizId, scoringSignature).
     * @param {Object} session
     * @param {Array<Object>} events
     * @returns {Promise<{ enteredTop20: boolean, rank: number|null, top20: Array<Object> }>}
     */
    recordHumanSession: function (session, events) {
        if (!session || session.isGhost || !session.isComplete) {
            return Promise.resolve({ enteredTop20: false, rank: null, top20: [] });
        }
        var lbKey = session.quizId + '::' + session.scoringSignature;
        var cleanEvents = (events || []).map(function (ev) {
            return Object.assign({}, ev, {
                eventId: ev.eventId || ghostGenId('ev'),
                sessionId: session.sessionId,
                quizId: session.quizId
            });
        });

        return Promise.all([
            ghostDbGet('leaderboards', lbKey),
            ghostDbGet('statistics', session.quizId),
            ghostDbGet('statistics', '__global__'),
            ghostDbGetAll('sessions')
        ]).then(function (res) {
            var lb = res[0] || { key: lbKey, quizId: session.quizId, scoringSignature: session.scoringSignature, entries: [] };
            var statQuiz = mergeSessionIntoStatistics(res[1], session.quizId, session, cleanEvents);
            var statGlobal = mergeSessionIntoStatistics(res[2], '__global__', session, cleanEvents);

            // Chèn ván mới vào danh sách Top 20 và sắp xếp
            var entries = (lb.entries || []).filter(function (e) { return e.sessionId !== session.sessionId; });
            var summary = {
                sessionId: session.sessionId,
                quizId: session.quizId,
                revisionId: session.revisionId,
                scoringSignature: session.scoringSignature,
                finishedAt: session.finishedAt,
                totalScore: session.totalScore,
                maxPossibleScore: session.maxPossibleScore,
                scoreRatio: session.scoreRatio,
                correctCount: session.correctCount,
                totalQuestions: session.totalQuestions,
                accuracyRatio: session.accuracyRatio,
                totalTimeMs: session.totalTimeMs,
                isComplete: true
            };
            entries.push(summary);
            entries.sort(compareSessionsForTop20);
            var trimmed = entries.slice(0, 20);
            var rankIdx = -1;
            for (var i = 0; i < trimmed.length; i++) {
                if (trimmed[i].sessionId === session.sessionId) { rankIdx = i + 1; break; }
            }
            var enteredTop20 = rankIdx !== -1;
            lb.entries = trimmed;

            var tasks = [
                ghostDbPut('leaderboards', lb),
                ghostDbPut('statistics', statQuiz),
                ghostDbPut('statistics', statGlobal)
            ];

            // Chỉ lưu lịch sử chi tiết cho tối đa 20 ván tốt nhất của nhóm tương thích này
            if (enteredTop20) {
                tasks.push(ghostDbPut('sessions', Object.assign({}, session, { contentHash: ghostHashString(ghostStableStringify(summary)) })));
                tasks.push(ghostDbPutMany('answerEvents', cleanEvents));
            }

            // Dọn ván rơi khỏi Top 20 (giữ nguyên thống kê tích lũy đã cộng)
            var topIds = {};
            trimmed.forEach(function (e) { topIds[e.sessionId] = true; });
            (res[3] || []).forEach(function (oldSes) {
                if (oldSes.quizId === session.quizId
                    && oldSes.scoringSignature === session.scoringSignature
                    && !topIds[oldSes.sessionId]) {
                    tasks.push(ghostDbDelete('sessions', oldSes.sessionId));
                }
            });

            return Promise.all(tasks).then(function () {
                return { enteredTop20: enteredTop20, rank: enteredTop20 ? rankIdx : null, top20: trimmed };
            });
        });
    },

    /**
     * Lấy danh sách Top 20 tương thích với bộ quiz & scoringSignature hiện tại,
     * kèm đầy đủ answerEvents của từng ván Top 20.
     */
    getCompatibleTopSessions: function (quizId, scoringSignature) {
        var lbKey = quizId + '::' + scoringSignature;
        return Promise.all([
            ghostDbGet('leaderboards', lbKey),
            ghostDbGetAll('sessions'),
            ghostDbGetAll('answerEvents')
        ]).then(function (res) {
            var lb = res[0];
            var allSessions = res[1] || [];
            var allEvents = res[2] || [];
            var eventsBySession = {};
            allEvents.forEach(function (ev) {
                if (!eventsBySession[ev.sessionId]) eventsBySession[ev.sessionId] = [];
                eventsBySession[ev.sessionId].push(ev);
            });
            var sessionMap = {};
            allSessions.forEach(function (s) { sessionMap[s.sessionId] = s; });

            var entries = (lb && Array.isArray(lb.entries) && lb.entries.length)
                ? lb.entries
                : allSessions.filter(function (s) {
                    return s.quizId === quizId && s.scoringSignature === scoringSignature && s.isComplete;
                }).sort(compareSessionsForTop20).slice(0, 20);

            return entries.map(function (entry, idx) {
                var full = sessionMap[entry.sessionId] || entry;
                return Object.assign({}, full, {
                    topRank: idx + 1,
                    events: eventsBySession[entry.sessionId] || []
                });
            });
        });
    },

    /**
     * Lấy lịch sử answerEvents theo quizId (dùng cả các câu cũ khi phiên bản tổng đổi).
     */
    getQuizHistoryContext: function (quizId) {
        return Promise.all([
            ghostDbGet('statistics', quizId),
            ghostDbGet('statistics', '__global__'),
            ghostDbGetAll('answerEvents')
        ]).then(function (res) {
            var events = (res[2] || []).filter(function (ev) { return ev.quizId === quizId; });
            return {
                quizStats: res[0],
                globalStats: res[1],
                quizEvents: events
            };
        });
    },

    /**
     * Tính lại toàn bộ bảng Top 20 từ tập sessions hiện có.
     */
    recomputeAllLeaderboards: function () {
        return ghostDbGetAll('sessions').then(function (allSessions) {
            var groups = {};
            (allSessions || []).forEach(function (s) {
                if (!s || s.isGhost || !s.isComplete) return;
                var key = s.quizId + '::' + s.scoringSignature;
                if (!groups[key]) {
                    groups[key] = {
                        key: key,
                        quizId: s.quizId,
                        scoringSignature: s.scoringSignature,
                        entries: []
                    };
                }
                groups[key].entries.push({
                    sessionId: s.sessionId,
                    quizId: s.quizId,
                    revisionId: s.revisionId,
                    scoringSignature: s.scoringSignature,
                    finishedAt: s.finishedAt,
                    totalScore: s.totalScore,
                    maxPossibleScore: s.maxPossibleScore,
                    scoreRatio: s.scoreRatio,
                    correctCount: s.correctCount,
                    totalQuestions: s.totalQuestions,
                    accuracyRatio: s.accuracyRatio,
                    totalTimeMs: s.totalTimeMs,
                    isComplete: true
                });
            });
            var lbs = Object.keys(groups).map(function (k) {
                groups[k].entries.sort(compareSessionsForTop20);
                groups[k].entries = groups[k].entries.slice(0, 20);
                return groups[k];
            });
            return ghostDbClear('leaderboards').then(function () {
                return ghostDbPutMany('leaderboards', lbs);
            }).then(function () { return lbs; });
        });
    },

    /**
     * Xuất toàn bộ dữ liệu Ghost Arena (7 nhóm dữ liệu + cấu hình).
     */
    exportFullBundle: function () {
        return Promise.all([
            ghostDbGetAll('quizzes'),
            ghostDbGetAll('quizRevisions'),
            ghostDbGetAll('sessions'),
            ghostDbGetAll('answerEvents'),
            ghostDbGetAll('leaderboards'),
            ghostDbGetAll('statistics'),
            ghostDbGetAll('ghostSettings')
        ]).then(function (res) {
            return {
                schemaVersion: GHOST_SCHEMA_VERSION,
                app: 'ScratchQuizBuilder-GhostArena',
                exportedAt: new Date().toISOString(),
                exportId: ghostGenId('exp'),
                data: {
                    quizzes: res[0],
                    quizRevisions: res[1],
                    sessions: res[2],
                    answerEvents: res[3],
                    leaderboards: res[4],
                    statistics: res[5],
                    ghostSettings: res[6]
                }
            };
        });
    },

    /**
     * Kiểm tra định dạng, phiên bản và tính hợp lệ của dữ liệu nhập + tạo bản xem trước.
     */
    previewImportBundle: function (rawBundle) {
        if (!rawBundle || typeof rawBundle !== 'object') {
            return Promise.reject(new Error('Tệp không phải JSON sao lưu hợp lệ.'));
        }
        if (typeof rawBundle.schemaVersion !== 'number' || rawBundle.schemaVersion > GHOST_SCHEMA_VERSION) {
            return Promise.reject(new Error('Phiên bản dữ liệu (schemaVersion) không được hỗ trợ.'));
        }
        var d = rawBundle.data;
        if (!d || !Array.isArray(d.sessions) || !Array.isArray(d.quizzes) || !Array.isArray(d.answerEvents)) {
            return Promise.reject(new Error('Thiếu nhóm dữ liệu bắt buộc (quizzes/sessions/answerEvents).'));
        }

        return Promise.all([
            ghostDbGetAll('sessions'),
            ghostDbGetAll('quizRevisions')
        ]).then(function (cur) {
            var curSessions = {};
            (cur[0] || []).forEach(function (s) { curSessions[s.sessionId] = s; });
            var curRevs = {};
            (cur[1] || []).forEach(function (r) { curRevs[r.revisionId] = r; });

            var duplicateSessions = 0;
            var newSessions = 0;
            d.sessions.forEach(function (s) {
                if (!s || !s.sessionId) return;
                if (curSessions[s.sessionId]) duplicateSessions += 1;
                else newSessions += 1;
            });

            var revConflicts = 0;
            (d.quizRevisions || []).forEach(function (r) {
                if (r && r.revisionId && curRevs[r.revisionId]) {
                    var a = ghostHashString(ghostStableStringify(curRevs[r.revisionId].questionSignatures || []));
                    var b = ghostHashString(ghostStableStringify(r.questionSignatures || []));
                    if (a !== b) revConflicts += 1;
                }
            });

            return {
                valid: true,
                schemaVersion: rawBundle.schemaVersion,
                exportedAt: rawBundle.exportedAt || '',
                exportId: rawBundle.exportId || '',
                counts: {
                    quizzes: d.quizzes.length,
                    quizRevisions: (d.quizRevisions || []).length,
                    sessions: d.sessions.length,
                    newSessions: newSessions,
                    duplicateSessions: duplicateSessions,
                    answerEvents: d.answerEvents.length,
                    leaderboards: (d.leaderboards || []).length,
                    revConflicts: revConflicts
                }
            };
        });
    },

    /**
     * Nhập dữ liệu sao lưu theo chế độ 'merge' (Gộp) hoặc 'replace' (Thay thế).
     * Nếu lỗi, giữ nguyên dữ liệu cũ.
     */
    importFullBundle: function (rawBundle, mode) {
        var importMode = mode === 'replace' ? 'replace' : 'merge';
        return QuizGhostDB.previewImportBundle(rawBundle).then(function (preview) {
            var d = rawBundle.data;

            if (importMode === 'replace') {
                return Promise.all([
                    ghostDbClear('quizzes'),
                    ghostDbClear('quizRevisions'),
                    ghostDbClear('sessions'),
                    ghostDbClear('answerEvents'),
                    ghostDbClear('leaderboards'),
                    ghostDbClear('statistics'),
                    ghostDbClear('ghostSettings')
                ]).then(function () {
                    return Promise.all([
                        ghostDbPutMany('quizzes', d.quizzes || []),
                        ghostDbPutMany('quizRevisions', d.quizRevisions || []),
                        ghostDbPutMany('sessions', (d.sessions || []).filter(function (s) { return s && !s.isGhost; })),
                        ghostDbPutMany('answerEvents', d.answerEvents || []),
                        ghostDbPutMany('statistics', d.statistics || []),
                        ghostDbPutMany('ghostSettings', d.ghostSettings || [])
                    ]);
                }).then(function () {
                    return QuizGhostDB.recomputeAllLeaderboards();
                }).then(function () {
                    return { mode: 'replace', preview: preview };
                });
            }

            // Chế độ MERGE: không trùng sessionId, không ghi đè version khác nội dung, không cộng trùng thống kê
            return Promise.all([
                ghostDbGetAll('quizzes'),
                ghostDbGetAll('quizRevisions'),
                ghostDbGetAll('sessions'),
                ghostDbGetAll('answerEvents'),
                ghostDbGetAll('statistics'),
                ghostDbGetAll('ghostSettings')
            ]).then(function (cur) {
                var curQuizzes = {}; (cur[0] || []).forEach(function (x) { curQuizzes[x.quizId] = x; });
                var curRevs = {}; (cur[1] || []).forEach(function (x) { curRevs[x.revisionId] = x; });
                var curSessions = {}; (cur[2] || []).forEach(function (x) { curSessions[x.sessionId] = x; });
                var curEvents = {}; (cur[3] || []).forEach(function (x) { curEvents[x.eventId] = x; });
                var curStats = {}; (cur[4] || []).forEach(function (x) { curStats[x.key] = x; });

                var quizzesToPut = [];
                (d.quizzes || []).forEach(function (q) {
                    if (!q || !q.quizId) return;
                    if (!curQuizzes[q.quizId] || (q.updatedAt || 0) > (curQuizzes[q.quizId].updatedAt || 0)) {
                        quizzesToPut.push(q);
                    }
                });

                var revsToPut = [];
                (d.quizRevisions || []).forEach(function (r) {
                    if (!r || !r.revisionId) return;
                    if (!curRevs[r.revisionId]) {
                        revsToPut.push(r);
                    }
                    // Nếu đã có revisionId với nội dung khác: KHÔNG ghi đè (giữ bản hiện tại)
                });

                var addedSessionIds = {};
                var sessionsToPut = [];
                (d.sessions || []).forEach(function (s) {
                    if (!s || !s.sessionId || s.isGhost) return;
                    var existing = curSessions[s.sessionId];
                    if (existing) {
                        var hOld = existing.contentHash || ghostHashString(ghostStableStringify(existing));
                        var hNew = s.contentHash || ghostHashString(ghostStableStringify(s));
                        if (hOld === hNew) return; // Trùng hoàn toàn -> bỏ qua
                        // Nếu sessionId trùng nhưng nội dung khác, tạo bản ghi mới tránh mất dữ liệu
                        var cloned = Object.assign({}, s, { sessionId: ghostGenId('ses') });
                        addedSessionIds[cloned.sessionId] = cloned;
                        sessionsToPut.push(cloned);
                    } else {
                        addedSessionIds[s.sessionId] = s;
                        sessionsToPut.push(s);
                    }
                });

                var eventsToPut = [];
                var eventsByAddedSession = {};
                (d.answerEvents || []).forEach(function (ev) {
                    if (!ev || !ev.eventId) return;
                    if (!curEvents[ev.eventId] && addedSessionIds[ev.sessionId]) {
                        eventsToPut.push(ev);
                        if (!eventsByAddedSession[ev.sessionId]) eventsByAddedSession[ev.sessionId] = [];
                        eventsByAddedSession[ev.sessionId].push(ev);
                    }
                });

                // Cộng thống kê chỉ cho những session mới thực sự được thêm (không cộng trùng)
                Object.keys(addedSessionIds).forEach(function (sid) {
                    var ses = addedSessionIds[sid];
                    var evs = eventsByAddedSession[sid] || [];
                    curStats[ses.quizId] = mergeSessionIntoStatistics(curStats[ses.quizId], ses.quizId, ses, evs);
                    curStats['__global__'] = mergeSessionIntoStatistics(curStats['__global__'], '__global__', ses, evs);
                });
                var statsToPut = Object.keys(curStats).map(function (k) { return curStats[k]; });

                return Promise.all([
                    ghostDbPutMany('quizzes', quizzesToPut),
                    ghostDbPutMany('quizRevisions', revsToPut),
                    ghostDbPutMany('sessions', sessionsToPut),
                    ghostDbPutMany('answerEvents', eventsToPut),
                    ghostDbPutMany('statistics', statsToPut)
                ]).then(function () {
                    return QuizGhostDB.recomputeAllLeaderboards();
                }).then(function () {
                    return { mode: 'merge', preview: preview, addedSessions: sessionsToPut.length };
                });
            });
        });
    }
};

/* ============================================================================
 *  HỖ TRỢ ZIP THUẦN JAVASCRIPT (STORE method 0) CHO MEDIA DUNG LƯỢNG LỚN
 * ========================================================================== */

var GHOST_CRC_TABLE = null;

function ghostCrc32(bytes) {
    if (!GHOST_CRC_TABLE) {
        GHOST_CRC_TABLE = new Uint32Array(256);
        for (var n = 0; n < 256; n++) {
            var c = n;
            for (var k = 0; k < 8; k++) {
                c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            }
            GHOST_CRC_TABLE[n] = c >>> 0;
        }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
        crc = GHOST_CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

/**
 * Đóng gói mảng { name: string, data: Uint8Array } thành Blob ZIP (STORE).
 * @param {Array<{name:string, data:Uint8Array}>} entries
 * @returns {Blob}
 */
function buildGhostZipBlob(entries) {
    var encoder = new TextEncoder();
    var localParts = [];
    var centralParts = [];
    var offset = 0;

    entries.forEach(function (entry) {
        var nameBytes = encoder.encode(entry.name);
        var data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data || 0);
        var crc = ghostCrc32(data);

        var lh = new Uint8Array(30 + nameBytes.length);
        var lv = new DataView(lh.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true); // UTF-8
        lv.setUint16(8, 0, true);      // STORE
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, data.length, true);
        lv.setUint32(22, data.length, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        lh.set(nameBytes, 30);

        localParts.push(lh, data);

        var ch = new Uint8Array(46 + nameBytes.length);
        var cv = new DataView(ch.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, data.length, true);
        cv.setUint32(24, data.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        ch.set(nameBytes, 46);
        centralParts.push(ch);

        offset += lh.length + data.length;
    });

    var centralSize = centralParts.reduce(function (s, p) { return s + p.length; }, 0);
    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob(localParts.concat(centralParts, [eocd]), { type: 'application/zip' });
}

/**
 * Đọc các tệp từ ArrayBuffer ZIP (hỗ trợ tệp xuất bởi buildGhostZipBlob).
 * @param {ArrayBuffer} buffer
 * @returns {Object<string, Uint8Array>}
 */
function parseGhostZipBuffer(buffer) {
    var view = new DataView(buffer);
    var bytes = new Uint8Array(buffer);
    var decoder = new TextDecoder();
    var out = {};
    var pos = 0;

    while (pos + 30 <= bytes.length) {
        var sig = view.getUint32(pos, true);
        if (sig !== 0x04034b50) break;
        var method = view.getUint16(pos + 8, true);
        if (method !== 0) throw new Error('Chỉ hỗ trợ tệp ZIP không nén (STORE) của Quiz Studio.');
        var compSize = view.getUint32(pos + 18, true);
        var nameLen = view.getUint16(pos + 26, true);
        var extraLen = view.getUint16(pos + 28, true);
        var nameStart = pos + 30;
        var dataStart = nameStart + nameLen + extraLen;
        var name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
        out[name] = bytes.subarray(dataStart, dataStart + compSize);
        pos = dataStart + compSize;
    }
    if (!Object.keys(out).length) {
        throw new Error('Tệp ZIP trống hoặc không hợp lệ.');
    }
    return out;
}

/**
 * Tách media data URL lớn sang thư mục media/ khi xuất ZIP, hoặc khôi phục lại khi nhập.
 */
function extractBundleMediaForZip(bundle) {
    var clone = JSON.parse(JSON.stringify(bundle));
    var mediaEntries = [];
    var mediaMap = {};

    function walk(obj) {
        if (!obj || typeof obj !== 'object') return;
        if (Array.isArray(obj)) { obj.forEach(walk); return; }
        Object.keys(obj).forEach(function (k) {
            var v = obj[k];
            if (typeof v === 'string' && v.indexOf('data:') === 0 && v.length > 4096) {
                var comma = v.indexOf(',');
                if (comma !== -1) {
                    var header = v.slice(5, comma);
                    var b64 = v.slice(comma + 1);
                    if (header.indexOf(';base64') !== -1) {
                        var mime = header.replace(';base64', '');
                        var ext = (mime.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '');
                        var pathKey = 'media/m_' + ghostHashString(v) + '.' + ext;
                        if (!mediaMap[pathKey]) {
                            var bin = atob(b64);
                            var arr = new Uint8Array(bin.length);
                            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
                            mediaMap[pathKey] = { name: pathKey, mime: mime, data: arr };
                            mediaEntries.push(mediaMap[pathKey]);
                        }
                        obj[k] = 'zip-media://' + pathKey;
                    }
                }
            } else if (v && typeof v === 'object') {
                walk(v);
            }
        });
    }

    walk(clone);
    var jsonBytes = new TextEncoder().encode(JSON.stringify(clone, null, 2));
    var entries = [{ name: 'data.json', data: jsonBytes }].concat(mediaEntries.map(function (m) {
        return { name: m.name, data: m.data };
    }));
    return { blob: buildGhostZipBlob(entries), mediaCount: mediaEntries.length };
}

function restoreBundleMediaFromZip(zipFiles) {
    if (!zipFiles['data.json']) {
        throw new Error('Tệp ZIP thiếu data.json.');
    }
    var jsonText = new TextDecoder().decode(zipFiles['data.json']);
    var bundle = JSON.parse(jsonText);

    function toDataUrl(bytes, ext) {
        var mime = ext === 'png' ? 'image/png'
            : (ext === 'jpg' || ext === 'jpeg') ? 'image/jpeg'
            : ext === 'webp' ? 'image/webp'
            : ext === 'svg' ? 'image/svg+xml'
            : 'application/octet-stream';
        var bin = '';
        for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return 'data:' + mime + ';base64,' + btoa(bin);
    }

    function walk(obj) {
        if (!obj || typeof obj !== 'object') return;
        if (Array.isArray(obj)) { obj.forEach(walk); return; }
        Object.keys(obj).forEach(function (k) {
            var v = obj[k];
            if (typeof v === 'string' && v.indexOf('zip-media://') === 0) {
                var pathKey = v.slice('zip-media://'.length);
                if (zipFiles[pathKey]) {
                    var ext = pathKey.split('.').pop().toLowerCase();
                    obj[k] = toDataUrl(zipFiles[pathKey], ext);
                }
            } else if (v && typeof v === 'object') {
                walk(v);
            }
        });
    }

    walk(bundle);
    return bundle;
}
