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

var GHOST_STORE_KEYPATHS = {
    quizzes: 'quizId',
    quizRevisions: 'revisionId',
    sessions: 'sessionId',
    answerEvents: 'eventId',
    leaderboards: 'key',
    statistics: 'key',
    ghostSettings: 'key'
};
var GHOST_STORE_NAMES = Object.keys(GHOST_STORE_KEYPATHS);

/** Chế độ lưu trữ thực tế ('indexeddb' | 'memory') */
var ghostStorageMode = 'indexeddb';

function isGhostStorageVolatile() {
    return ghostStorageMode === 'memory';
}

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
    if (d.randomCondition) core.randomCondition = d.randomCondition;
    if (d.randomEnabled === false) core.randomEnabled = false;
    if (d.randomSeed) core.randomSeed = d.randomSeed;
    if (d.numericTolerance) core.numericTolerance = d.numericTolerance;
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
    var version = Number(block.data.version);
    block.data.version = Number.isSafeInteger(version) && version >= 1 ? version : 1;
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
    var version = Number(block.data.version);
    block.data.version = Number.isSafeInteger(version) && version >= 1 ? version : 1;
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
    var qid = quizId || ensureCurrentQuizId();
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
    return new Promise(function (resolve, reject) {
        function onOpenError(error) {
            if (error && error.name !== 'SecurityError' && error.name !== 'InvalidStateError') {
                reject(error);
                return;
            }
            ghostStorageMode = 'memory';
            resolve(null);
        }
        if (typeof indexedDB === 'undefined') {
            onOpenError();
            return;
        }
        try {
            var req = indexedDB.open(GHOST_DB_NAME, GHOST_DB_VERSION);
            req.onupgradeneeded = function (e) {
                var db = e.target.result;
                GHOST_STORE_NAMES.forEach(function (name) {
                    if (db.objectStoreNames.contains(name)) return;
                    var store = db.createObjectStore(name, { keyPath: GHOST_STORE_KEYPATHS[name] });
                    if (name === 'quizRevisions' || name === 'sessions') store.createIndex('by_quiz', 'quizId');
                    if (name === 'answerEvents') {
                        store.createIndex('by_session', 'sessionId');
                        store.createIndex('by_question', ['quizId', 'questionId']);
                    }
                });
            };
            req.onsuccess = function () {
                ghostStorageMode = 'indexeddb';
                resolve(req.result);
            };
            req.onerror = function () { onOpenError(req.error); };
        } catch (error) {
            onOpenError(error);
        }
    });
}

function ghostStoreKeyOf(storeName, value) {
    return value && value[GHOST_STORE_KEYPATHS[storeName]];
}

/**
 * Đọc, tính và ghi trong cùng transaction. Khóa null đọc toàn bộ store.
 * Callback đồng bộ nhận dữ liệu đọc và các thao tác put/delete/clear.
 */
function ghostTransaction(reads, writeStores, update) {
    var readStores = Object.keys(reads);
    var scope = Array.from(new Set(readStores.concat(writeStores)));
    return openGhostDatabase().then(function (db) {
        var rows = Object.create(null);
        if (!db) {
            var staged = Object.create(null);
            writeStores.forEach(function (name) {
                staged[name] = Object.assign(Object.create(null), ghostMemoryFallback[name]);
            });
            readStores.forEach(function (name) {
                var store = ghostMemoryFallback[name];
                var key = reads[name];
                rows[name] = structuredClone(key === null ? Object.values(store) : (Object.hasOwn(store, key) ? store[key] : null));
            });
            var result = update(rows, function (name) {
                return {
                    put: function (value) {
                        var key = ghostStoreKeyOf(name, value);
                        if (!isQuizId(key)) throw new DOMException('Thiếu khóa ' + GHOST_STORE_KEYPATHS[name], 'DataError');
                        staged[name][key] = structuredClone(value);
                    },
                    delete: function (key) { delete staged[name][key]; },
                    clear: function () { staged[name] = Object.create(null); }
                };
            });
            Object.assign(ghostMemoryFallback, staged);
            return result;
        }

        return new Promise(function (resolve, reject) {
            var tx;
            try {
                tx = db.transaction(scope, writeStores.length ? 'readwrite' : 'readonly');
            } finally {
                db.close();
            }
            var result;
            var failure;
            tx.oncomplete = function () { resolve(result); };
            tx.onerror = function (event) { failure = failure || event.target.error || tx.error; };
            tx.onabort = function () {
                reject(failure || tx.error || new DOMException('Giao dịch IndexedDB đã bị hủy.', 'AbortError'));
            };

            function applyUpdate() {
                try {
                    result = update(rows, function (name) { return tx.objectStore(name); });
                } catch (error) {
                    failure = error;
                    tx.abort();
                }
            }

            var pending = readStores.length;
            try {
                readStores.forEach(function (name) {
                    var store = tx.objectStore(name);
                    var req = reads[name] === null ? store.getAll() : store.get(reads[name]);
                    req.onsuccess = function () {
                        rows[name] = req.result ?? null;
                        if (--pending === 0) applyUpdate();
                    };
                });
                if (!pending) applyUpdate();
            } catch (error) {
                failure = error;
                tx.abort();
            }
        });
    });
}

function ghostDbGetAll(storeName) {
    return ghostTransaction({ [storeName]: null }, [], function (rows) { return rows[storeName]; });
}

function ghostDbGet(storeName, key) {
    return ghostTransaction({ [storeName]: key }, [], function (rows) { return rows[storeName]; });
}

function ghostDbPut(storeName, value) {
    return ghostTransaction({}, [storeName], function (_, store) {
        store(storeName).put(value);
        return true;
    });
}

function ghostDbClear(storeName) {
    return ghostTransaction({}, [storeName], function (_, store) {
        store(storeName).clear();
        return true;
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
function ghostStatParts(stat) {
    var contributions = Object.assign(Object.create(null), stat?.contributions);
    var deltas = Object.assign(Object.create(null), stat?.sessionDeltas);
    var legacySamples = stat?.legacySamples;
    if (stat && !stat.sessionDeltas) {
        if (!Object.keys(contributions).length && (stat.totalSessions || stat.totalAnswers)) {
            var legacyId = 'legacy_' + ghostHashString(ghostStableStringify({
                key: stat.key, counted: (stat.countedSessionIds || []).slice().sort(),
                total: stat.totalSessions, answers: stat.totalAnswers
            }));
            contributions[legacyId] = {
                totalSessions: stat.totalSessions, totalAnswers: stat.totalAnswers,
                totalCorrect: stat.totalCorrect, byType: stat.byType || {}
            };
        }
        var origins = Object.keys(contributions);
        if (origins.length === 1 && !contributions[origins[0]].sessionIds) {
            contributions[origins[0]] = Object.assign({}, contributions[origins[0]], {
                sessionIds: stat.countedSessionIds || []
            });
        }
        legacySamples = {
            overallRatios: stat.overallRatios || [],
            byType: Object.fromEntries(Object.entries(stat.byType || {}).map(function ([type, bucket]) {
                return [type, bucket.timeRatios || []];
            }))
        };
    }
    return { contributions: contributions, deltas: deltas, legacySamples: legacySamples };
}

function mergeLegacyGhostContribution(previous, incoming) {
    if (!previous) return incoming;
    var previousIds = previous.sessionIds || [];
    var incomingIds = incoming.sessionIds || [];
    var ids = Array.from(new Set(previousIds.concat(incomingIds)));
    var count = ids.length + Math.max(0, previous.totalSessions - previousIds.length, incoming.totalSessions - incomingIds.length);
    var latest = incoming.totalSessions > previous.totalSessions || incoming.totalAnswers > previous.totalAnswers
        ? incoming : previous;
    return Object.assign({}, latest, { totalSessions: count, sessionIds: ids });
}

function ghostStatCounted(stat, sessionId) {
    return !!(stat && (Object.hasOwn(stat.sessionDeltas || {}, sessionId)
        || (stat.countedSessionIds || []).includes(sessionId)
        || Object.values(stat.contributions || {}).some(function (part) {
            return (part.sessionIds || []).includes(sessionId);
        })));
}

function summarizeGhostStatistics(key, parts, legacyIds) {
    var stat = {
        key: key, totalSessions: 0, totalAnswers: 0, totalCorrect: 0,
        byType: Object.create(null),
        overallRatios: (parts.legacySamples?.overallRatios || []).slice(),
        countedSessionIds: [], contributions: parts.contributions, sessionDeltas: parts.deltas
    };
    if (parts.legacySamples) stat.legacySamples = parts.legacySamples;

    function add(part) {
        stat.totalSessions += part.totalSessions;
        stat.totalAnswers += part.totalAnswers;
        stat.totalCorrect += part.totalCorrect;
        Object.entries(part.byType || {}).forEach(function ([type, source]) {
            if (!stat.byType[type]) {
                stat.byType[type] = {
                    attempts: 0, correct: 0, partialSum: 0, timeouts: 0,
                    timeRatios: (parts.legacySamples?.byType[type] || []).slice()
                };
            }
            var bucket = stat.byType[type];
            bucket.attempts += source.attempts;
            bucket.correct += source.correct;
            bucket.partialSum += source.partialSum;
            bucket.timeouts += source.timeouts;
        });
    }

    var coveredIds = new Set(legacyIds);
    Object.values(parts.contributions).forEach(function (part) {
        add(part);
        (part.sessionIds || []).forEach(function (id) { coveredIds.add(id); });
    });
    Object.entries(parts.deltas).sort(function (a, b) {
        return a[1].finishedAt - b[1].finishedAt || a[0].localeCompare(b[0]);
    }).forEach(function ([id, delta]) {
        if (coveredIds.has(id)) return;
        add(delta);
        coveredIds.add(id);
        (delta.timeSamples || []).forEach(function ([type, ratio]) {
            var samples = stat.byType[type].timeRatios;
            samples.push(ratio);
            if (samples.length > 200) samples.shift();
            stat.overallRatios.push(ratio);
            if (stat.overallRatios.length > 400) stat.overallRatios.shift();
        });
    });
    stat.countedSessionIds = Array.from(coveredIds).slice(-500);
    return stat;
}

/** Mỗi ván có một phần thống kê riêng, kể cả khi rời Top 20. */
function mergeSessionIntoStatistics(stat, key, session, events) {
    if (ghostStatCounted(stat, session.sessionId)) return stat;
    var parts = ghostStatParts(stat);
    var delta = {
        finishedAt: session.finishedAt || 0, totalSessions: 1, totalAnswers: events.length, totalCorrect: 0,
        byType: Object.create(null), timeSamples: []
    };
    events.forEach(function (event) {
        var type = event.questionType || 'multiple-choice';
        if (!delta.byType[type]) delta.byType[type] = { attempts: 0, correct: 0, partialSum: 0, timeouts: 0 };
        var bucket = delta.byType[type];
        bucket.attempts += 1;
        if (event.status === 'correct') {
            delta.totalCorrect += 1;
            bucket.correct += 1;
        }
        if (event.status === 'timeout') bucket.timeouts += 1;
        bucket.partialSum += event.partialRatio ?? (event.status === 'correct' ? 1 : 0);
        if (event.timeLimitMs > 0 && event.usedTimeMs > 0) {
            delta.timeSamples.push([type, Math.max(0.05, Math.min(1, event.usedTimeMs / event.timeLimitMs))]);
        }
    });
    parts.deltas[session.sessionId] = delta;
    var legacyIds = (stat?.countedSessionIds || []).filter(function (id) { return !Object.hasOwn(parts.deltas, id); });
    return summarizeGhostStatistics(key, parts, legacyIds);
}

/** Hợp nhất phần thống kê theo ID ván, giữ các bộ đếm cũ làm số liệu nền. */
function mergeExternalStatistics(current, incoming, sessionRemap = Object.create(null)) {
    var merged = ghostStatParts(current);
    var source = ghostStatParts(incoming);
    var legacyIds = (current?.countedSessionIds || []).filter(function (id) { return !Object.hasOwn(merged.deltas, id); });
    (incoming.countedSessionIds || []).forEach(function (id) {
        if (!Object.hasOwn(source.deltas, id)) legacyIds.push(sessionRemap[id] || id);
    });
    Object.entries(source.contributions).forEach(function ([origin, part]) {
        var contribution = Object.assign({}, part, {
            sessionIds: (part.sessionIds || []).map(function (id) { return sessionRemap[id] || id; })
        });
        merged.contributions[origin] = mergeLegacyGhostContribution(merged.contributions[origin], contribution);
    });
    Object.entries(source.deltas).forEach(function ([id, delta]) {
        var target = sessionRemap[id] || id;
        if (!Object.hasOwn(merged.deltas, target)) merged.deltas[target] = delta;
    });
    if (!merged.legacySamples || (source.legacySamples?.overallRatios.length || 0) > merged.legacySamples.overallRatios.length) {
        merged.legacySamples = source.legacySamples;
    }
    return summarizeGhostStatistics(incoming.key, merged, legacyIds);
}

function ghostIndexRows(rows, key) {
    return Object.assign(Object.create(null), Object.fromEntries(rows.map(function (row) { return [row[key], row]; })));
}

function ghostSessionSummary(session) {
    var { sessionId, quizId, revisionId, scoringSignature, finishedAt, totalScore, maxPossibleScore,
        scoreRatio, correctCount, totalQuestions, accuracyRatio, totalTimeMs } = session;
    return { sessionId, quizId, revisionId, scoringSignature, finishedAt, totalScore, maxPossibleScore,
        scoreRatio, correctCount, totalQuestions, accuracyRatio, totalTimeMs, isComplete: true };
}

function buildGhostLeaderboards(sessions) {
    var groups = Object.create(null);
    sessions.forEach(function (session) {
        if (session.isGhost || !session.isComplete) return;
        var key = session.quizId + '::' + session.scoringSignature;
        if (!groups[key]) {
            groups[key] = { key: key, quizId: session.quizId, scoringSignature: session.scoringSignature, entries: [] };
        }
        groups[key].entries.push(ghostSessionSummary(session));
    });
    return Object.values(groups).map(function (group) {
        group.entries.sort(compareSessionsForTop20);
        group.entries = group.entries.slice(0, 20);
        return group;
    });
}

function ghostChangeStores(reads, stores, change) {
    return ghostTransaction(reads, stores, function (rows, store) {
        var plan = change(rows);
        (plan.clear || []).forEach(function (name) { store(name).clear(); });
        Object.entries(plan.put || {}).forEach(function ([name, values]) {
            values.forEach(function (row) { store(name).put(row); });
        });
        Object.entries(plan.remove || {}).forEach(function ([name, keys]) {
            keys.forEach(function (key) { store(name).delete(key); });
        });
        return plan.result;
    });
}

var GHOST_READ_ALL = Object.fromEntries(GHOST_STORE_NAMES.map(function (name) { return [name, null]; }));

function ghostRestoreProject(quiz, revisions) {
    var candidates = revisions.filter(function (revision) {
        return revision.quizId === quiz.quizId && Array.isArray(revision.blocks);
    });
    var revision = candidates.find(function (row) { return row.revisionId === quiz.currentRevisionId; })
        || candidates.sort(function (a, b) { return b.createdAt - a.createdAt; })[0];
    var source = Array.isArray(quiz.blocks) ? quiz : revision;
    return source && { quizId: quiz.quizId, title: quiz.title, settings: source.settings, blocks: source.blocks };
}

function validateGhostBundle(bundle) {
    if (!isQuizObject(bundle) || (bundle.app != null && bundle.app !== 'ScratchQuizBuilder-GhostArena')) {
        throw new Error('Tệp không phải bản sao lưu Ghost Arena.');
    }
    if (bundle.schemaVersion !== GHOST_SCHEMA_VERSION) {
        throw new Error('Phiên bản dữ liệu (schemaVersion) không được hỗ trợ.');
    }
    if (!isQuizObject(bundle.data)) throw new Error('Bản sao lưu thiếu nhóm dữ liệu.');
    var data = Object.create(null);
    var required = ['quizzes', 'sessions', 'answerEvents'];
    var keyFields = {
        quizzes: ['quizId'],
        quizRevisions: ['revisionId', 'quizId', 'scoringSignature'],
        sessions: ['sessionId', 'quizId', 'revisionId', 'scoringSignature'],
        answerEvents: ['eventId', 'sessionId', 'quizId', 'questionId'],
        leaderboards: ['key', 'quizId', 'scoringSignature'],
        statistics: ['key'],
        ghostSettings: ['key']
    };
    var countFields = ['totalSessions', 'totalAnswers', 'totalCorrect'];

    function invalid(path) { throw new Error('Dữ liệu không hợp lệ tại ' + path + '.'); }
    function checkFields(row, fields, predicate, path) {
        fields.forEach(function (field) {
            if (!predicate(row[field])) invalid(path + '.' + field);
        });
    }
    function checkOptional(row, fields, predicate, path) {
        checkFields(row, fields.filter(function (field) { return Object.hasOwn(row, field); }), predicate, path);
    }
    function count(value) { return Number.isSafeInteger(value) && value >= 0; }
    function ratios(value) {
        return Array.isArray(value) && value.every(function (n) { return Number.isFinite(n) && n >= 0 && n <= 1; });
    }
    function ids(value) {
        return Array.isArray(value) && value.every(isQuizId) && new Set(value).size === value.length;
    }
    function questionType(value) { return typeof value === 'string' && Object.hasOwn(BLOCK_TYPES, value); }
    function checkStats(part, path) {
        if (!isQuizObject(part)) invalid(path);
        checkFields(part, countFields, count, path);
        if (!isQuizObject(part.byType)) invalid(path + '.byType');
        Object.entries(part.byType).forEach(function ([type, bucket]) {
            if (!questionType(type) || !isQuizObject(bucket)) invalid(path + '.byType');
            checkFields(bucket, ['attempts', 'correct', 'timeouts'], count, path + '.byType.' + type);
            checkFields(bucket, ['partialSum'], Number.isFinite, path + '.byType.' + type);
            checkOptional(bucket, ['timeRatios'], ratios, path + '.byType.' + type);
        });
    }

    GHOST_STORE_NAMES.forEach(function (name) {
        var rows = bundle.data[name];
        if (!Object.hasOwn(bundle.data, name) && !required.includes(name)) rows = [];
        if (!Array.isArray(rows)) invalid(name);
        var keys = new Set();
        rows.forEach(function (row, index) {
            var path = name + '[' + index + ']';
            if (!isQuizObject(row)) invalid(path);
            checkFields(row, keyFields[name], isQuizId, path);
            var key = ghostStoreKeyOf(name, row);
            if (keys.has(key)) invalid(path + ' (ID trùng)');
            keys.add(key);
            if (name === 'quizzes' || name === 'quizRevisions') {
                checkOptional(row, ['settings'], function (value) { return value === null || isQuizObject(value); }, path);
                checkOptional(row, ['blocks'], function (value) {
                    return Array.isArray(value) && value.every(isProjectBlock)
                        && ids(value.map(function (block) { return block.id; }));
                }, path);
            }
            if (name === 'quizzes') {
                checkOptional(row, ['title'], function (value) { return typeof value === 'string'; }, path);
                checkOptional(row, ['currentRevisionId', 'scoringSignature'], isQuizId, path);
                checkOptional(row, ['updatedAt', 'blocksCount'], count, path);
                if (row.blocks && row.blocksCount != null && row.blocks.length !== row.blocksCount) invalid(path + '.blocksCount');
            }
            if (name === 'quizRevisions') {
                checkOptional(row, ['createdAt'], count, path);
                if (!Array.isArray(row.questionSignatures)) invalid(path + '.questionSignatures');
                var questionIds = new Set();
                row.questionSignatures.forEach(function (question) {
                    if (!isQuizObject(question) || !isQuizId(question.questionId) || questionIds.has(question.questionId)
                        || !questionType(question.type) || !Number.isSafeInteger(question.version) || question.version < 1) {
                        invalid(path + '.questionSignatures');
                    }
                    questionIds.add(question.questionId);
                });
                if (row.blocks && (row.blocks.length !== questionIds.size || row.blocks.some(function (block) {
                    return !questionIds.has(block.id);
                }))) invalid(path + '.blocks');
            }
            if (name === 'sessions') {
                checkFields(row, ['isComplete'], function (value) { return value === true; }, path);
                checkOptional(row, ['isGhost'], function (value) { return typeof value === 'boolean'; }, path);
                checkOptional(row, ['finishedAt', 'totalTimeMs', 'totalQuestions', 'correctCount', 'scoreRatio',
                    'accuracyRatio', 'totalScore', 'maxPossibleScore'], Number.isFinite, path);
            }
            if (name === 'answerEvents') {
                checkFields(row, ['questionType'], questionType, path);
                checkFields(row, ['questionVersion'], function (value) { return Number.isSafeInteger(value) && value > 0; }, path);
                checkFields(row, ['status'], function (value) { return ['correct', 'wrong', 'partial', 'timeout'].includes(value); }, path);
                checkOptional(row, ['partialRatio', 'timeLimitMs', 'usedTimeMs', 'timeLeftMs', 'earnedScore', 'maxScore'], Number.isFinite, path);
            }
            if (name === 'leaderboards') {
                if (key !== row.quizId + '::' + row.scoringSignature || !Array.isArray(row.entries)
                    || row.entries.some(function (entry) { return !isQuizObject(entry); })
                    || !ids(row.entries.map(function (entry) { return entry.sessionId; }))) invalid(path);
            }
            if (name === 'statistics') {
                checkStats(row, path);
                checkOptional(row, ['countedSessionIds'], ids, path);
                checkOptional(row, ['overallRatios'], ratios, path);
                checkOptional(row, ['contributions', 'sessionDeltas', 'legacySamples'], isQuizObject, path);
                Object.entries(row.contributions || {}).forEach(function ([origin, part]) {
                    if (!isQuizId(origin)) invalid(path + '.contributions');
                    checkStats(part, path + '.contributions');
                    checkOptional(part, ['sessionIds'], ids, path + '.contributions');
                });
                Object.entries(row.sessionDeltas || {}).forEach(function ([sessionId, delta]) {
                    if (!isQuizId(sessionId)) invalid(path + '.sessionDeltas');
                    checkStats(delta, path + '.sessionDeltas');
                    if (delta.totalSessions !== 1 || !count(delta.finishedAt) || !Array.isArray(delta.timeSamples)
                        || !delta.timeSamples.every(function (sample) {
                            return Array.isArray(sample) && sample.length === 2 && Object.hasOwn(delta.byType, sample[0])
                                && ratios([sample[1]]);
                        })) invalid(path + '.sessionDeltas');
                });
                if (row.legacySamples && (!ratios(row.legacySamples.overallRatios)
                    || !isQuizObject(row.legacySamples.byType)
                    || !Object.values(row.legacySamples.byType).every(ratios))) invalid(path + '.legacySamples');
            }
            if (name === 'ghostSettings') {
                if (row.key !== 'default') invalid(path);
                checkOptional(row, ['enabled'], function (value) { return typeof value === 'boolean'; }, path);
                checkOptional(row, ['ghostCount'], function (value) { return count(value) && value >= 1 && value <= 20; }, path);
                checkOptional(row, ['mode'], function (value) { return ['mix', 'replay'].includes(value); }, path);
                checkOptional(row, ['mixKeepRatio', 'mixSwapRatio'], function (value) { return ratios([value]); }, path);
                checkOptional(row, ['autoAdvanceSec'], count, path);
            }
        });
        data[name] = rows;
    });
    return data;
}

function checkGhostBundleReferences(data, existing) {
    function index(storeName, key) {
        return ghostIndexRows((existing?.[storeName] || []).concat(data[storeName]), key);
    }
    var quizzes = index('quizzes', 'quizId');
    var revisions = index('quizRevisions', 'revisionId');
    var sessions = index('sessions', 'sessionId');
    var stats = index('statistics', 'key');
    var questions = new Map();
    Object.values(revisions).forEach(function (revision) {
        (revision.questionSignatures || []).forEach(function (question) {
            var key = JSON.stringify([revision.quizId, question.questionId, question.version, question.type]);
            if (!questions.has(key)) questions.set(key, new Set());
            questions.get(key).add(revision.revisionId);
        });
    });
    function check(ok, store, id) {
        if (!ok) throw new Error('Tham chiếu không hợp lệ trong ' + store + ' (' + id + ').');
    }
    data.quizzes.forEach(function (quiz) {
        var revision = revisions[quiz.currentRevisionId];
        check(!quiz.currentRevisionId || (revision?.quizId === quiz.quizId
            && (!quiz.scoringSignature || revision.scoringSignature === quiz.scoringSignature)), 'quizzes', quiz.quizId);
    });
    data.quizRevisions.forEach(function (revision) {
        check(quizzes[revision.quizId], 'quizRevisions', revision.revisionId);
    });
    data.sessions.forEach(function (session) {
        var revision = revisions[session.revisionId];
        check(quizzes[session.quizId] && revision?.quizId === session.quizId
            && revision.scoringSignature === session.scoringSignature, 'sessions', session.sessionId);
    });
    data.answerEvents.forEach(function (event) {
        var session = sessions[event.sessionId];
        var key = JSON.stringify([event.quizId, event.questionId, event.questionVersion, event.questionType]);
        var validRevisions = questions.get(key);
        // Định dạng 1 giữ sự kiện câu hỏi để ước lượng thời gian kể cả khi một ván đã rời Top 20.
        var knownHistory = ghostStatCounted(stats[event.quizId], event.sessionId);
        check(quizzes[event.quizId] && validRevisions
            && (session ? session.quizId === event.quizId && validRevisions.has(session.revisionId) : knownHistory),
        'answerEvents', event.eventId);
    });
    data.leaderboards.forEach(function (board) {
        check(quizzes[board.quizId] && board.entries.every(function (entry) {
            var session = sessions[entry.sessionId];
            return session?.quizId === board.quizId && session.scoringSignature === board.scoringSignature;
        }), 'leaderboards', board.key);
    });
    data.statistics.forEach(function (stat) {
        check(stat.key === '__global__' || quizzes[stat.key], 'statistics', stat.key);
    });
}

function makeGhostPreview(bundle, data, current) {
    var sessions = ghostIndexRows(current.sessions, 'sessionId');
    var revisions = ghostIndexRows(current.quizRevisions, 'revisionId');
    var duplicates = data.sessions.filter(function (session) {
        return sessions[session.sessionId] && ghostSessionHash(sessions[session.sessionId]) === ghostSessionHash(session);
    }).length;
    var conflicts = data.quizRevisions.filter(function (revision) {
        var local = revisions[revision.revisionId];
        return local && ghostRevisionSignature(local) !== ghostRevisionSignature(revision);
    }).length;
    return {
        valid: true,
        schemaVersion: bundle.schemaVersion,
        exportedAt: typeof bundle.exportedAt === 'string' ? bundle.exportedAt : '',
        counts: {
            quizzes: data.quizzes.length, quizRevisions: data.quizRevisions.length,
            sessions: data.sessions.length, answerEvents: data.answerEvents.length,
            leaderboards: data.leaderboards.length, newSessions: data.sessions.length - duplicates,
            duplicateSessions: duplicates, revConflicts: conflicts
        }
    };
}

function ghostRevisionSignature(revision) {
    var signatures = (revision.questionSignatures || []).slice().sort(function (a, b) {
        return a.questionId.localeCompare(b.questionId);
    });
    return ghostStableStringify([revision.quizId, revision.scoringSignature, signatures]);
}

function ghostSessionHash(session) {
    return session.contentHash || ghostHashString(ghostStableStringify(ghostSessionSummary(session)));
}

function ghostImportResult(mode, preview, imported, quizzes, revisions, addedSessions) {
    var rows = imported.quizzes.map(function (incoming) {
        var quiz = quizzes[incoming.quizId];
        var project = ghostRestoreProject(quiz, revisions);
        return { quizId: quiz.quizId, title: quiz.title, questions: project?.blocks.length ?? 0, canOpen: !!project };
    });
    return {
        mode: mode, preview: preview, quizzes: rows, addedSessions: addedSessions,
        questions: rows.reduce(function (sum, row) { return sum + row.questions; }, 0),
        sessions: imported.sessions.filter(function (row) { return !row.isGhost; }).length
    };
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
        var list = Array.isArray(quizBlocks) ? quizBlocks : [];
        var serializedBlocks = list.map(function (b) {
            ensureQuestionIdentity(b);
            return {
                id: b.id,
                type: b.type,
                x: Number.isFinite(b.x) ? Math.round(b.x) : 40,
                y: Number.isFinite(b.y) ? Math.round(b.y) : 40,
                data: JSON.parse(JSON.stringify(b.data))
            };
        });
        var serializedSettings = playSettings ? {
            symbolSubject: playSettings.symbolSubject || 'math',
            useTimer: playSettings.useTimer !== false,
            shuffle: !!playSettings.shuffle,
            instantScore: playSettings.instantScore !== false,
            fx: playSettings.fx !== false,
            bots: playSettings.bots !== false,
            botCount: Math.max(1, Math.min(20, parseInt(playSettings.botCount, 10) || 4)),
            botLevel: playSettings.botLevel || 'mixed',
            ghostSeed: String(playSettings.ghostSeed ?? ''),
            ghostMode: playSettings.ghostMode === 'replay' ? 'replay' : 'mix'
        } : null;

        var quizRecord = {
            quizId: rev.quizId,
            title: title || 'Dự án Quiz',
            updatedAt: Date.now(),
            currentRevisionId: rev.revisionId,
            scoringSignature: rev.scoringSignature,
            blocksCount: rev.questionCount,
            settings: serializedSettings,
            blocks: serializedBlocks
        };
        var revRecord = {
            revisionId: rev.revisionId,
            quizId: rev.quizId,
            createdAt: Date.now(),
            scoringSignature: rev.scoringSignature,
            questionSignatures: rev.questionSignatures,
            settings: serializedSettings,
            blocks: serializedBlocks
        };
        return ghostChangeStores({ quizRevisions: rev.revisionId }, ['quizzes', 'quizRevisions'], function (rows) {
            var existing = rows.quizRevisions;
            return {
                put: {
                    quizzes: [quizRecord],
                    quizRevisions: existing && Array.isArray(existing.blocks) ? [] : [revRecord]
                },
                result: rev
            };
        });
    },

    /**
     * Khôi phục một bộ quiz đã lưu trong IndexedDB lên trình xây dựng.
     */
    openRestoredQuiz: function (quizId) {
        return ghostTransaction({ quizzes: quizId, quizRevisions: null }, [], function (rows) {
            var project = rows.quizzes && ghostRestoreProject(rows.quizzes, rows.quizRevisions);
            if (!project) throw new Error('Bộ quiz chỉ có lịch sử và không có câu hỏi để khôi phục.');
            return project;
        }).then(function (project) {
            deserializeProject(project);
            return project;
        });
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
        var cleanEvents = (events || []).map(function (ev, index) {
            return Object.assign({}, ev, {
                eventId: ev.eventId || session.sessionId + '_ev_' + index,
                sessionId: session.sessionId,
                quizId: session.quizId
            });
        });

        return ghostChangeStores({ leaderboards: lbKey, statistics: null, sessions: null },
            ['leaderboards', 'statistics', 'sessions', 'answerEvents'], function (rows) {
                var stats = ghostIndexRows(rows.statistics, 'key');
                var lb = rows.leaderboards || { key: lbKey, quizId: session.quizId, scoringSignature: session.scoringSignature, entries: [] };
                if (ghostStatCounted(stats[session.quizId], session.sessionId)) {
                    var previousRank = lb.entries.findIndex(function (entry) { return entry.sessionId === session.sessionId; }) + 1;
                    return { result: { enteredTop20: previousRank > 0, rank: previousRank || null, top20: lb.entries } };
                }
                var entries = lb.entries.filter(function (entry) { return entry.sessionId !== session.sessionId; });
                var summary = ghostSessionSummary(session);
                entries.push(summary);
                entries.sort(compareSessionsForTop20);
                lb.entries = entries.slice(0, 20);
                var rank = lb.entries.findIndex(function (entry) { return entry.sessionId === session.sessionId; }) + 1;
                var enteredTop20 = rank > 0;
                var topIds = new Set(lb.entries.map(function (entry) { return entry.sessionId; }));
                var retiredSessions = rows.sessions.filter(function (old) {
                    return old.quizId === session.quizId && old.scoringSignature === session.scoringSignature && !topIds.has(old.sessionId);
                });
                return {
                    put: {
                        leaderboards: [lb],
                        statistics: [
                            mergeSessionIntoStatistics(stats[session.quizId], session.quizId, session, cleanEvents),
                            mergeSessionIntoStatistics(stats.__global__, '__global__', session, cleanEvents)
                        ],
                        sessions: enteredTop20
                            ? [Object.assign({}, session, { contentHash: ghostHashString(ghostStableStringify(summary)) })] : [],
                        answerEvents: enteredTop20 ? cleanEvents : cleanEvents.filter(event => event.runtimeSnapshot)
                    },
                    remove: { sessions: retiredSessions.map(function (old) { return old.sessionId; }) },
                    result: { enteredTop20: enteredTop20, rank: rank || null, top20: lb.entries }
                };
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
     * Lấy danh sách ván lịch sử tốt nhất để làm Ghost (QA-03):
     *   - Ưu tiên ván cùng scoringSignature (Top 20 tương thích hoàn toàn).
     *   - Nếu thiếu (ví dụ sau khi thêm câu hỏi mới), bổ sung từ các ván cũ của
     *     cùng quizId có ít nhất 1 câu tương thích (questionId + version),
     *     KHÔNG gộp điểm vào Top 20 của phiên bản mới.
     */
    getBestSessionsForQuizMatch: function (quizId, scoringSignature, questionBlocks) {
        var qList = Array.isArray(questionBlocks) ? questionBlocks : [];
        var qKeys = {};
        qList.forEach(function (b) {
            if (!b) return;
            ensureQuestionIdentity(b);
            qKeys[b.id + '::v' + ((b.data && b.data.version) || 1)] = true;
        });

        return Promise.all([
            QuizGhostDB.getCompatibleTopSessions(quizId, scoringSignature),
            ghostDbGetAll('sessions'),
            ghostDbGetAll('answerEvents')
        ]).then(function (res) {
            var exactTop = res[0] || [];
            var allSessions = res[1] || [];
            var allEvents = res[2] || [];

            var usedSessionIds = {};
            exactTop.forEach(function (s) { usedSessionIds[s.sessionId] = true; });

            var eventsBySession = {};
            allEvents.forEach(function (ev) {
                if (!ev || !ev.sessionId) return;
                if (!eventsBySession[ev.sessionId]) eventsBySession[ev.sessionId] = [];
                eventsBySession[ev.sessionId].push(ev);
            });

            var fallbackCandidates = [];
            allSessions.forEach(function (s) {
                if (!s || s.isGhost || !s.isComplete || s.quizId !== quizId || usedSessionIds[s.sessionId]) return;
                var evs = eventsBySession[s.sessionId] || [];
                var compatCount = 0;
                evs.forEach(function (ev) {
                    var k = ev.questionId + '::v' + (ev.questionVersion || 1);
                    if (qKeys[k]) compatCount += 1;
                });
                if (compatCount > 0) {
                    fallbackCandidates.push(Object.assign({}, s, {
                        compatCount: compatCount,
                        events: evs
                    }));
                }
            });

            fallbackCandidates.sort(function (a, b) {
                if (b.compatCount !== a.compatCount) return b.compatCount - a.compatCount;
                return compareSessionsForTop20(a, b);
            });

            var combined = exactTop.slice();
            fallbackCandidates.forEach(function (s, idx) {
                combined.push(Object.assign({}, s, {
                    topRank: exactTop.length + idx + 1,
                    partialRevisionMatch: true
                }));
            });
            return combined.slice(0, 20);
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
        return ghostChangeStores({ sessions: null }, ['leaderboards'], function (rows) {
            var boards = buildGhostLeaderboards(rows.sessions);
            return { clear: ['leaderboards'], put: { leaderboards: boards }, result: boards };
        });
    },

    /** Đọc tất cả nhóm dữ liệu từ cùng một snapshot IndexedDB. */
    exportFullBundle: function () {
        return ghostTransaction(GHOST_READ_ALL, [], function (data) {
            return {
                schemaVersion: GHOST_SCHEMA_VERSION, app: 'ScratchQuizBuilder-GhostArena',
                exportedAt: new Date().toISOString(), exportId: ghostGenId('exp'), data: data
            };
        });
    },

    previewImportBundle: async function (bundle) {
        var data = validateGhostBundle(bundle);
        return ghostTransaction(GHOST_READ_ALL, [], function (current) {
            checkGhostBundleReferences(data, current);
            var preview = makeGhostPreview(bundle, data, current);
            try {
                checkGhostBundleReferences(data, null);
            } catch (error) {
                preview.replaceError = error.message;
            }
            return preview;
        });
    },

    /** Gộp hoặc thay thế chỉ được xác nhận sau khi cả giao dịch đã commit. */
    importFullBundle: async function (bundle, mode) {
        if (mode !== 'merge' && mode !== 'replace') throw new Error('Chế độ nhập dữ liệu không hợp lệ.');
        var data = validateGhostBundle(structuredClone(bundle));
        return ghostChangeStores(GHOST_READ_ALL, GHOST_STORE_NAMES, function (current) {
            var preview = makeGhostPreview(bundle, data, current);
            checkGhostBundleReferences(data, mode === 'merge' ? current : null);
            var humanSessions = data.sessions.filter(function (session) { return !session.isGhost; });
            var ghostIds = new Set(data.sessions.filter(function (session) { return session.isGhost; }).map(function (session) {
                return session.sessionId;
            }));
            var humanEvents = data.answerEvents.filter(function (event) { return !ghostIds.has(event.sessionId); });
            if (mode === 'replace') {
                var replacement = Object.assign({}, data, {
                    sessions: humanSessions, answerEvents: humanEvents, leaderboards: buildGhostLeaderboards(humanSessions)
                });
                return {
                    clear: GHOST_STORE_NAMES, put: replacement,
                    result: ghostImportResult(mode, preview, data, ghostIndexRows(data.quizzes, 'quizId'),
                        data.quizRevisions, humanSessions.length)
                };
            }

            var quizzes = ghostIndexRows(current.quizzes, 'quizId');
            var revisions = ghostIndexRows(current.quizRevisions, 'revisionId');
            var sessions = ghostIndexRows(current.sessions, 'sessionId');
            var events = ghostIndexRows(current.answerEvents, 'eventId');
            var stats = ghostIndexRows(current.statistics, 'key');
            var put = { quizzes: [], quizRevisions: [], sessions: [], answerEvents: [], statistics: [], leaderboards: [] };

            var revisionRemap = Object.create(null);
            data.quizRevisions.forEach(function (revision) {
                var previous = revisions[revision.revisionId];
                if (previous && ghostRevisionSignature(previous) !== ghostRevisionSignature(revision)) {
                    var original = revision.revisionId;
                    var alternate = original + '_merge_' + ghostHashString(ghostRevisionSignature(revision));
                    revisionRemap[original] = alternate;
                    revision = Object.assign({}, revision, { revisionId: alternate });
                    previous = revisions[alternate];
                }
                if (!previous || (!Array.isArray(previous.blocks) && Array.isArray(revision.blocks))) {
                    revisions[revision.revisionId] = revision;
                    put.quizRevisions.push(revision);
                }
            });
            data.quizzes.forEach(function (quiz) {
                if (revisionRemap[quiz.currentRevisionId]) {
                    quiz = Object.assign({}, quiz, { currentRevisionId: revisionRemap[quiz.currentRevisionId] });
                }
                var previous = quizzes[quiz.quizId];
                if (!previous || (!Array.isArray(previous.blocks) && Array.isArray(quiz.blocks))
                    || ((quiz.updatedAt || 0) > (previous.updatedAt || 0) && (!previous.blocks || quiz.blocks))) {
                    quizzes[quiz.quizId] = quiz;
                    put.quizzes.push(quiz);
                }
            });

            var remap = Object.create(null);
            var added = Object.create(null);
            var patchedEvents = Object.create(null);
            var incomingIds = new Set(humanSessions.map(function (session) { return session.sessionId; }));
            humanSessions.forEach(function (session) {
                var id = session.sessionId;
                var hash = ghostSessionHash(session);
                if (sessions[id]) {
                    if (ghostSessionHash(sessions[id]) === hash) return;
                    // Một va chạm sinh cùng ID qua mọi lần nhập cùng một ván.
                    id += '_merge_' + hash;
                    remap[session.sessionId] = id;
                    if (sessions[id]) return;
                }
                added[id] = Object.assign({}, session, {
                    sessionId: id, contentHash: hash,
                    revisionId: revisionRemap[session.revisionId] || session.revisionId
                });
                sessions[id] = added[id];
                put.sessions.push(added[id]);
            });

            humanEvents.forEach(function (event) {
                var sessionId = remap[event.sessionId] || event.sessionId;
                if (incomingIds.has(event.sessionId) && !added[sessionId]) return;
                var id = event.eventId;
                if (events[id]) {
                    if (ghostStableStringify(events[id]) === ghostStableStringify(event)) return;
                    id += '_merge_' + ghostHashString(ghostStableStringify([sessionId, event]));
                    if (events[id]) return;
                }
                var restored = Object.assign({}, event, { sessionId: sessionId, eventId: id });
                events[id] = restored;
                put.answerEvents.push(restored);
                (patchedEvents[sessionId] ??= []).push(restored);
            });

            var changedStats = new Set();
            data.statistics.forEach(function (incoming) {
                stats[incoming.key] = mergeExternalStatistics(stats[incoming.key], incoming, remap);
                changedStats.add(incoming.key);
            });
            Object.values(added).forEach(function (session) {
                [session.quizId, '__global__'].forEach(function (key) {
                    stats[key] = mergeSessionIntoStatistics(stats[key], key, session, patchedEvents[session.sessionId] || []);
                    changedStats.add(key);
                });
            });
            put.statistics = Array.from(changedStats, function (key) { return stats[key]; });
            put.leaderboards = buildGhostLeaderboards(Object.values(sessions));
            return {
                clear: ['leaderboards'], put: put,
                result: ghostImportResult(mode, preview, data, quizzes, Object.values(revisions), put.sessions.length)
            };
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
    var out = Object.create(null);
    var pos = 0;
    var directory = bytes.length - 22;
    if (directory < 0 || view.getUint32(directory, true) !== 0x06054b50) {
        throw new Error('Tệp ZIP bị thiếu phần kết thúc.');
    }
    var directoryStart = view.getUint32(directory + 16, true);
    var entryCount = view.getUint16(directory + 10, true);

    while (pos + 30 <= directoryStart && directoryStart <= directory) {
        var sig = view.getUint32(pos, true);
        if (sig !== 0x04034b50) break;
        var method = view.getUint16(pos + 8, true);
        if (method !== 0) throw new Error('Chỉ hỗ trợ tệp ZIP không nén (STORE) của Quiz Studio.');
        var compSize = view.getUint32(pos + 18, true);
        var nameLen = view.getUint16(pos + 26, true);
        var extraLen = view.getUint16(pos + 28, true);
        var nameStart = pos + 30;
        var dataStart = nameStart + nameLen + extraLen;
        var end = dataStart + compSize;
        if (end > directoryStart) throw new Error('Tệp ZIP có mục bị cắt dở.');
        var name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
        var entry = bytes.subarray(dataStart, end);
        if (!name || Object.hasOwn(out, name) || ghostCrc32(entry) !== view.getUint32(pos + 14, true)) {
            throw new Error('Tệp ZIP có mục bị lỗi hoặc trùng tên.');
        }
        out[name] = entry;
        pos = end;
    }
    if (!entryCount || pos !== directoryStart || Object.keys(out).length !== entryCount) {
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
                if (!Object.hasOwn(zipFiles, pathKey)) throw new Error('Tệp ZIP thiếu media: ' + pathKey);
                var ext = pathKey.split('.').pop().toLowerCase();
                obj[k] = toDataUrl(zipFiles[pathKey], ext);
            } else if (v && typeof v === 'object') {
                walk(v);
            }
        });
    }

    walk(bundle);
    return bundle;
}
