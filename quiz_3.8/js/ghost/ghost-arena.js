/* ============================================================================
 *  MODULE: js/ghost/ghost-arena.js — ĐIỀU PHỐI GHOST ARENA & GIAO DIỆN QUẢN LÝ
 *  ---------------------------------------------------------------------------
 *  Thực hiện theo đặc tả:
 *    - Mục 3  : Chọn 1–20 Ghost (realGhosts = min(N, availableSessions) + simulated)
 *    - Mục 5  : Thuật toán hành vi (Tái hiện lịch sử vs Trộn theo tính cách 70/30)
 *    - Mục 6  : Xử lý câu hỏi mới / thiếu dữ liệu (4 cấp ưu tiên)
 *    - Mục 8  : Cơ chế tính điểm dùng chung với Quiz Studio
 *    - Mục 11 & 13 : Giao diện Trước trận, Top 20 và Xuất/Nhập JSON/ZIP (Merge/Replace)
 * ========================================================================== */

var GHOST_ARENA_CONFIG = {
    mixKeepRatio: 0.70,
    mixSwapRatio: 0.30,
    defaultSimAccuracy: 0.65
};

/** Bộ điều phối dữ liệu trận đấu Ghost Arena */
var GhostArena = {
    /** Cache thông tin tương thích gần nhất để hiển thị đồng bộ trên UI */
    lastLineupPreview: {
        totalSelected: 4,
        realCount: 0,
        simulatedCount: 4,
        availableCount: 0
    },

    /**
     * Tính điểm dùng chung cho CẢ người chơi thật và Ghost trong Ghost Arena.
     * - Nếu câu hỏi có chương trình khối `correct` tùy chỉnh: chạy QuizCoding.award() trên bản sao ctx.
     * - Nếu không có công thức tùy chỉnh: áp dụng công thức mặc định theo thời gian:
     *     Score = round(MaxScore * (1 - (Time - T) / Time))
     * - Hỗ trợ điểm một phần (partialRatio trong [0, 1]) khi câu hỏi cho phép.
     */
    scoreParticipant: function (params) {
        var block = params.block;
        var isCorrect = !!params.isCorrect;
        var partialRatio = typeof params.partialRatio === 'number'
            ? Math.max(0, Math.min(1, params.partialRatio))
            : (isCorrect ? 1 : 0);
        var isTimeout = !!params.isTimeout;
        var timeLeft = Math.max(0, Number(params.timeLeft) || 0);
        var timeLimit = Math.max(0, Number(params.timeLimit) || 0);
        var totalScore = Number(params.totalScore) || 0;

        if (isTimeout || (!isCorrect && partialRatio <= 0)) {
            return 0;
        }

        var d = (block && block.data) || {};
        var hasCustomCorrect = !!(d.program && d.program.stacks
            && Array.isArray(d.program.stacks.correct) && d.program.stacks.correct.length > 0);

        if (hasCustomCorrect && typeof QuizCoding !== 'undefined') {
            try {
                var ctx = block.ctx || null;
                var probe = Object.assign({}, block, {
                    ctx: ctx ? Object.assign({}, ctx, { vars: Object.assign({}, ctx.vars || {}) }) : null
                });
                var customScore = QuizCoding.award(probe, { timeLeft: timeLeft, totalScore: totalScore });
                if (!isCorrect && partialRatio > 0 && partialRatio < 1) {
                    return Math.max(0, Math.round(customScore * partialRatio));
                }
                return Math.max(0, Math.round(customScore * 100) / 100);
            } catch (e) {
                /* dự phòng sang công thức chuẩn nếu custom block lỗi */
            }
        }

        var maxScore = Math.max(0, Number(d.score) || 0);
        var factor = 1;
        if (timeLimit > 0 && (typeof settings === 'undefined' || settings.useTimer !== false)) {
            var clampedT = Math.max(0, Math.min(timeLimit, timeLeft));
            factor = 1 - (timeLimit - clampedT) / timeLimit;
        }
        var raw = maxScore * factor * (isCorrect ? 1 : partialRatio);
        return Math.max(0, Math.round(raw));
    },

    /**
     * Tính thông số ước lượng (4 cấp ưu tiên) cho câu hỏi mới hoặc Ghost mô phỏng.
     */
    estimateQuestionParams: function (opts) {
        var profile = opts.profile;
        var qBlock = opts.qBlock;
        var qType = qBlock.type;
        var qId = qBlock.id;
        var qVersion = (qBlock.data && qBlock.data.version) || 1;
        var ghostEvents = opts.ghostEvents || [];
        var quizEvents = opts.quizEvents || [];
        var quizStats = opts.quizStats;
        var globalStats = opts.globalStats;
        var rng = opts.rng;

        // 1. Lịch sử đúng câu hỏi & phiên bản tương thích trong lịch sử Ghost hoặc quiz
        var sameQ = ghostEvents.filter(function (ev) {
            return ev.questionId === qId && Number(ev.questionVersion || 1) === Number(qVersion);
        });
        if (!sameQ.length) {
            sameQ = quizEvents.filter(function (ev) {
                return ev.questionId === qId && Number(ev.questionVersion || 1) === Number(qVersion);
            });
        }

        // Các tỷ lệ thời gian trong lịch sử riêng của Ghost (để tính baseRatio theo đặc tả thời gian)
        var ghostSameTypeRatios = [];
        var ghostAllRatios = [];
        ghostEvents.forEach(function (ev) {
            if (ev.timeLimitMs > 0 && ev.usedTimeMs > 0) {
                var r = ev.usedTimeMs / ev.timeLimitMs;
                ghostAllRatios.push(r);
                if (ev.questionType === qType) ghostSameTypeRatios.push(r);
            }
        });

        var baseRatio;
        var estAccuracy = profile.simAccuracy || GHOST_ARENA_CONFIG.defaultSimAccuracy;
        var estPartialMean = 0.5;
        var dataSource = 'simulated';

        if (sameQ.length > 0) {
            var pick = sameQ[Math.floor(rng() * sameQ.length)];
            baseRatio = GhostTimeGenerator.computeBaseRatio({
                historicalTimeMs: pick.usedTimeMs,
                historicalTimeLimitMs: pick.timeLimitMs,
                sameTypeRatios: ghostSameTypeRatios,
                allRatios: ghostAllRatios
            });
            var okCnt = sameQ.filter(function (e) { return e.status === 'correct'; }).length;
            estAccuracy = 0.5 * (okCnt / sameQ.length) + 0.5 * estAccuracy;
        } else {
            // 2. Câu cùng loại và độ khó tương tự -> 3. Thống kê tổng thể -> 4. Mặc định
            var sameTypeEvents = quizEvents.filter(function (ev) { return ev.questionType === qType; });
            var typeStat = (quizStats && quizStats.byType && quizStats.byType[qType])
                || (globalStats && globalStats.byType && globalStats.byType[qType])
                || null;

            var sameTypePool = ghostSameTypeRatios.length
                ? ghostSameTypeRatios
                : (typeStat && Array.isArray(typeStat.timeRatios) ? typeStat.timeRatios : []);
            var allPool = ghostAllRatios.length
                ? ghostAllRatios
                : ((quizStats && quizStats.overallRatios) || (globalStats && globalStats.overallRatios) || []);

            baseRatio = GhostTimeGenerator.computeBaseRatio({
                sameTypeRatios: sameTypePool,
                allRatios: allPool
            });

            if (sameTypeEvents.length > 0) {
                var typeAcc = sameTypeEvents.filter(function (e) { return e.status === 'correct'; }).length / sameTypeEvents.length;
                var weight = Math.min(0.65, sameTypeEvents.length / (sameTypeEvents.length + 5));
                estAccuracy = weight * typeAcc + (1 - weight) * estAccuracy;
            } else if (typeStat && typeStat.attempts > 0) {
                var statAcc = typeStat.correct / typeStat.attempts;
                var w2 = Math.min(0.6, typeStat.attempts / (typeStat.attempts + 5));
                estAccuracy = w2 * statAcc + (1 - w2) * estAccuracy;
            } else if (globalStats && globalStats.totalAnswers > 0) {
                var gAcc = globalStats.totalCorrect / globalStats.totalAnswers;
                estAccuracy = 0.4 * gAcc + 0.6 * estAccuracy;
            }
        }

        // Điều chỉnh nhẹ theo tính cách Ghost (không vượt quá [0.25, 0.95])
        estAccuracy = Math.max(0.25, Math.min(0.95, estAccuracy));

        var timeLimit = Number(qBlock.data && qBlock.data.timeLimit) || 0;
        var effectiveLimit = timeLimit > 0 ? timeLimit : 12;

        var timing = GhostTimeGenerator.generateFinishTime({
            baseRatio: baseRatio,
            timeLimit: effectiveLimit,
            profile: profile.timeProfile,
            questionIndex: opts.questionIndex,
            totalQuestions: opts.totalQuestions,
            rng: rng,
            phaseNoise: opts.phaseNoise
        });

        var isTimeout = timeLimit > 0 && timing.isTimeout;
        var isCorrect = !isTimeout && (rng() < estAccuracy);
        var partialRatio = isCorrect ? 1 : 0;

        if (!isTimeout && !isCorrect && qBlock.data && qBlock.data.allowPartial) {
            // Một số câu sai có thể đạt điểm một phần nếu cấu hình cho phép
            if (rng() < 0.45) {
                partialRatio = Math.round((0.25 + rng() * 0.55) * 100) / 100;
            }
        }

        return {
            source: dataSource,
            originSessionId: null,
            correct: isCorrect,
            partialRatio: partialRatio,
            isTimeout: isTimeout,
            status: isTimeout ? 'timeout' : (isCorrect ? 'correct' : (partialRatio > 0 ? 'partial' : 'wrong')),
            finishTimeMs: timing.finishTimeMs,
            usedRatio: timing.usedRatio,
            timeLeft: timeLimit > 0 ? Math.max(0, timeLimit - (timing.finishTimeMs / 1000)) : 0
        };
    },

    /**
     * Chọn bản ghi phù hợp nhất với tính cách Ghost khi hoán đổi (chế độ Mix 70/30).
     * Tuyệt đối KHÔNG thay đổi nội dung bên trong bản ghi.
     */
    pickSwappedEventForGhost: function (profile, candidates, rng) {
        if (!candidates || !candidates.length) return null;
        if (candidates.length === 1) return candidates[0];

        var sorted = candidates.slice();
        var bias = profile.mixBias || 'balanced';
        if (bias === 'accuracy' || bias === 'score') {
            sorted.sort(function (a, b) {
                var pa = a.status === 'correct' ? 2 : (a.partialRatio || 0);
                var pb = b.status === 'correct' ? 2 : (b.partialRatio || 0);
                if (pb !== pa) return pb - pa;
                return (b.earnedScore || 0) - (a.earnedScore || 0);
            });
            // Ưu tiên nhóm đầu nhưng vẫn giữ ngẫu nhiên nhẹ theo rng
            var topIdx = Math.floor(rng() * Math.min(2, sorted.length));
            return sorted[topIdx];
        }
        if (bias === 'speed') {
            sorted.sort(function (a, b) {
                var ra = a.timeLimitMs > 0 ? (a.usedTimeMs / a.timeLimitMs) : 1;
                var rb = b.timeLimitMs > 0 ? (b.usedTimeMs / b.timeLimitMs) : 1;
                return ra - rb;
            });
            var fastIdx = Math.floor(rng() * Math.min(2, sorted.length));
            return sorted[fastIdx];
        }
        return sorted[Math.floor(rng() * sorted.length)];
    },

    /**
     * Tạo toàn bộ kịch bản trận đấu trước khi ván bắt đầu, cố định bằng randomSeed.
     * @param {Object} opts - { quizId, revisionInfo, playSources, ghostCount, mode, randomSeed }
     * @returns {Promise<Object>} matchData
     */
    prepareMatch: function (opts) {
        var quizId = ensureCurrentQuizId(opts.quizId);
        var rev = opts.revisionInfo || computeQuizRevisionInfo(quizId, opts.playSources, opts.playSettings);
        var ghostCount = Math.max(1, Math.min(20, parseInt(opts.ghostCount, 10) || 4));
        var mode = opts.mode === 'replay' ? 'replay' : 'mix';
        var randomSeed = opts.randomSeed != null ? String(opts.randomSeed) : ('seed_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));
        var rng = createGhostRng(randomSeed);
        var questions = opts.playSources || [];

        return Promise.all([
            QuizGhostDB.getCompatibleTopSessions(quizId, rev.scoringSignature),
            QuizGhostDB.getQuizHistoryContext(quizId)
        ]).then(function (res) {
            var topSessions = res[0] || [];
            var historyCtx = res[1] || {};
            var realGhostsCount = Math.min(ghostCount, topSessions.length);
            var simulatedCount = ghostCount - realGhostsCount;
            var roster = getGhostRosterSlice(ghostCount);

            GhostArena.lastLineupPreview = {
                totalSelected: ghostCount,
                realCount: realGhostsCount,
                simulatedCount: simulatedCount,
                availableCount: topSessions.length
            };

            // Lập bảng event tương thích theo (questionId, questionVersion) từ các ván Top N được chọn
            var selectedSessions = topSessions.slice(0, realGhostsCount);
            var eventsByGhostIndex = {};
            var compatPoolByQKey = {}; // qKey -> [{ sessionIndex, event }]

            selectedSessions.forEach(function (ses, sIdx) {
                var evList = ses.events || [];
                eventsByGhostIndex[sIdx] = {};
                evList.forEach(function (ev) {
                    var qKey = ev.questionId + '::v' + (ev.questionVersion || 1);
                    eventsByGhostIndex[sIdx][qKey] = ev;
                    if (!compatPoolByQKey[qKey]) compatPoolByQKey[qKey] = [];
                    compatPoolByQKey[qKey].push({ sessionIndex: sIdx, sessionId: ses.sessionId, event: ev });
                });
            });

            // Theo dõi bản ghi nào đã dùng cho mỗi câu hỏi để bảo đảm mỗi bản ghi dùng tối đa 1 lần trong đội hình
            var usedRecordIdsPerQuestion = {};
            questions.forEach(function (qBlock) {
                ensureQuestionIdentity(qBlock);
                var qKey = qBlock.id + '::v' + ((qBlock.data && qBlock.data.version) || 1);
                usedRecordIdsPerQuestion[qKey] = {};
            });

            // Tạo đội hình & kịch bản cho từng Ghost
            var ghosts = roster.map(function (profile, gIdx) {
                var isReal = gIdx < realGhostsCount;
                var assignedSession = isReal ? selectedSessions[gIdx] : null;
                var phaseNoises = GhostTimeGenerator.generatePhaseNoises(profile.timeProfile, questions.length, rng);
                var ghostEvents = assignedSession ? (assignedSession.events || []) : [];

                var ghostRatiosAll = [];
                var ghostRatiosByType = {};
                ghostEvents.forEach(function (ev) {
                    if (ev.timeLimitMs > 0 && ev.usedTimeMs > 0) {
                        var r = ev.usedTimeMs / ev.timeLimitMs;
                        ghostRatiosAll.push(r);
                        if (!ghostRatiosByType[ev.questionType]) ghostRatiosByType[ev.questionType] = [];
                        ghostRatiosByType[ev.questionType].push(r);
                    }
                });

                var questionPlans = questions.map(function (qBlock, qIdx) {
                    var qKey = qBlock.id + '::v' + ((qBlock.data && qBlock.data.version) || 1);
                    var timeLimit = Number(qBlock.data && qBlock.data.timeLimit) || 0;
                    var effectiveLimit = timeLimit > 0 ? timeLimit : 12;

                    if (isReal) {
                        var ownEvent = eventsByGhostIndex[gIdx] ? eventsByGhostIndex[gIdx][qKey] : null;
                        var pool = compatPoolByQKey[qKey] || [];

                        if (ownEvent) {
                            var chosenEvent = ownEvent;
                            var planSource = 'history';

                            // Chế độ Mix (70% giữ gốc / 30% hoán đổi tương thích)
                            if (mode === 'mix' && pool.length > 1 && rng() < GHOST_ARENA_CONFIG.mixSwapRatio) {
                                var avail = pool.filter(function (item) {
                                    return item.sessionIndex !== gIdx && !usedRecordIdsPerQuestion[qKey][item.event.eventId];
                                });
                                if (avail.length > 0) {
                                    var picked = GhostArena.pickSwappedEventForGhost(
                                        profile,
                                        avail.map(function (x) { return x.event; }),
                                        rng
                                    );
                                    if (picked) {
                                        chosenEvent = picked;
                                        planSource = 'mixed';
                                    }
                                }
                            }

                            usedRecordIdsPerQuestion[qKey][chosenEvent.eventId] = true;

                            var baseRatio = GhostTimeGenerator.computeBaseRatio({
                                historicalTimeMs: chosenEvent.usedTimeMs,
                                historicalTimeLimitMs: chosenEvent.timeLimitMs,
                                sameTypeRatios: ghostRatiosByType[qBlock.type] || [],
                                allRatios: ghostRatiosAll
                            });

                            var timing = GhostTimeGenerator.generateFinishTime({
                                baseRatio: baseRatio,
                                timeLimit: effectiveLimit,
                                profile: profile.timeProfile,
                                questionIndex: qIdx,
                                totalQuestions: questions.length,
                                rng: rng,
                                phaseNoise: phaseNoises[qIdx]
                            });

                            var isTimeout = chosenEvent.status === 'timeout' || (timeLimit > 0 && timing.isTimeout);
                            var isCorrect = !isTimeout && chosenEvent.status === 'correct';
                            var partialRatio = isTimeout ? 0
                                : (isCorrect ? 1 : (typeof chosenEvent.partialRatio === 'number' ? chosenEvent.partialRatio : 0));

                            return {
                                questionId: qBlock.id,
                                questionVersion: (qBlock.data && qBlock.data.version) || 1,
                                source: planSource,
                                originSessionId: chosenEvent.sessionId,
                                correct: isCorrect,
                                partialRatio: partialRatio,
                                isTimeout: isTimeout,
                                status: isTimeout ? 'timeout' : (isCorrect ? 'correct' : (partialRatio > 0 ? 'partial' : 'wrong')),
                                finishTimeMs: timing.finishTimeMs,
                                usedRatio: timing.usedRatio,
                                timeLeft: timeLimit > 0 ? Math.max(0, timeLimit - (timing.finishTimeMs / 1000)) : 0
                            };
                        }
                    }

                    // Thiếu dữ liệu / câu hỏi mới / Ghost mô phỏng
                    var simPlan = GhostArena.estimateQuestionParams({
                        profile: profile,
                        qBlock: qBlock,
                        questionIndex: qIdx,
                        totalQuestions: questions.length,
                        ghostEvents: ghostEvents,
                        quizEvents: historyCtx.quizEvents || [],
                        quizStats: historyCtx.quizStats,
                        globalStats: historyCtx.globalStats,
                        rng: rng,
                        phaseNoise: phaseNoises[qIdx]
                    });
                    simPlan.questionId = qBlock.id;
                    simPlan.questionVersion = (qBlock.data && qBlock.data.version) || 1;
                    return simPlan;
                });

                return {
                    id: profile.id,
                    rankOrder: profile.rankOrder,
                    name: profile.name,
                    avatar: profile.avatar,
                    color: profile.color,
                    personality: profile.personality,
                    group: profile.group,
                    timeProfile: profile.timeProfile,
                    dialogues: profile.dialogues,
                    sourceType: isReal ? 'history' : 'simulated',
                    originSessionId: assignedSession ? assignedSession.sessionId : null,
                    originRank: assignedSession ? assignedSession.topRank : null,
                    score: 0,
                    correct: 0,
                    totalTimeMs: 0,
                    speedSum: 0,
                    lastDelta: 0,
                    lastStatus: 'doing',
                    lastDialogue: '',
                    rankDelta: 0,
                    answered: false,
                    isMe: false,
                    plans: questionPlans
                };
            });

            return {
                quizId: quizId,
                revisionId: rev.revisionId,
                scoringSignature: rev.scoringSignature,
                mode: mode,
                randomSeed: randomSeed,
                ghostCount: ghostCount,
                realGhostsCount: realGhostsCount,
                simulatedCount: simulatedCount,
                ghosts: ghosts
            };
        });
    },

    /**
     * Lấy thống kê số Ghost lịch sử thật vs mô phỏng cho quiz hiện tại (hiển thị Trước trận).
     */
    getLineupPreview: function (ghostCount) {
        var qid = ensureCurrentQuizId();
        var rev = computeQuizRevisionInfo(qid, typeof blocks !== 'undefined' ? blocks : [], typeof settings !== 'undefined' ? settings : {});
        var count = Math.max(1, Math.min(20, parseInt(ghostCount, 10) || 4));
        return QuizGhostDB.getCompatibleTopSessions(qid, rev.scoringSignature).then(function (top) {
            var real = Math.min(count, top.length);
            var sim = count - real;
            GhostArena.lastLineupPreview = {
                totalSelected: count,
                realCount: real,
                simulatedCount: sim,
                availableCount: top.length
            };
            return GhostArena.lastLineupPreview;
        });
    }
};

/* ============================================================================
 *  GIAO DIỆN QUẢN LÝ GHOST ARENA (TRƯỚC TRẬN, TOP 20, SAO LƯU JSON/ZIP)
 * ========================================================================== */

/**
 * Đóng modal Ghost Arena đang mở (nếu có).
 */
function closeGhostModal() {
    var existing = document.getElementById('ghost-arena-modal-overlay');
    if (existing) existing.remove();
}

/**
 * Tạo khung modal dùng chung cho PC & Mobile.
 */
function openGhostModalShell(opts) {
    closeGhostModal();
    var overlay = htmlToElement(
        '<div id="ghost-arena-modal-overlay" class="ghost-modal-overlay" role="dialog" aria-modal="true">'
        + '<div class="ghost-modal">'
        +   '<header class="ghost-modal-header">'
        +     '<h3>' + escapeHtml(opts.title || 'Ghost Arena') + '</h3>'
        +     '<button type="button" class="ghost-modal-close" aria-label="Đóng">&times;</button>'
        +   '</header>'
        +   '<div class="ghost-modal-body"></div>'
        +   '<footer class="ghost-modal-footer"></footer>'
        + '</div>'
        + '</div>'
    );
    overlay.querySelector('.ghost-modal-close').addEventListener('click', closeGhostModal);
    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closeGhostModal();
    });
    document.body.appendChild(overlay);
    return {
        overlay: overlay,
        body: overlay.querySelector('.ghost-modal-body'),
        footer: overlay.querySelector('.ghost-modal-footer')
    };
}

/**
 * Mở màn hình thiết lập Ghost Arena Trước Trận (1–20 Ghost, Re-play / Mix, danh sách 20 Ghost).
 */
function openGhostLobbyModal() {
    var shell = openGhostModalShell({ title: '👻 Ghost Arena — Thiết lập trước trận' });
    var isEnabled = typeof settings !== 'undefined' ? (settings.bots !== false) : true;
    var count = typeof settings !== 'undefined' ? Math.max(1, Math.min(20, parseInt(settings.botCount, 10) || 4)) : 4;
    var mode = (typeof settings !== 'undefined' && settings.ghostMode === 'replay') ? 'replay' : 'mix';

    var bodyHtml =
        '<div class="ghost-lobby-controls">'
        + '<label class="ghost-switch-row">'
        +   '<span><b>Bật Ghost Arena</b> (thi đấu đồng bộ 1–20 Ghost)</span>'
        +   '<input type="checkbox" id="gl-enabled" ' + (isEnabled ? 'checked' : '') + '>'
        + '</label>'
        + '<div class="ghost-control-grid">'
        +   '<div class="ghost-control-item">'
        +     '<label for="gl-count">Số lượng Ghost: <b id="gl-count-val">' + count + '</b> (1–20)</label>'
        +     '<input type="range" id="gl-count" min="1" max="20" value="' + count + '">'
        +   '</div>'
        +   '<div class="ghost-control-item">'
        +     '<label for="gl-mode">Chế độ tạo hành vi</label>'
        +     '<select id="gl-mode">'
        +       '<option value="mix"' + (mode === 'mix' ? ' selected' : '') + '>Trộn theo tính cách (70/30 — mặc định)</option>'
        +       '<option value="replay"' + (mode === 'replay' ? ' selected' : '') + '>Tái hiện nguyên vẹn lịch sử</option>'
        +     '</select>'
        +   '</div>'
        + '</div>'
        + '<div class="ghost-source-summary" id="gl-source-summary">Đang kiểm tra lịch sử Top 20...</div>'
        + '</div>'
        + '<div class="ghost-roster-title">Danh sách 20 Ghost (chọn ' + count + ' Ghost đầu tiên theo thứ tự)</div>'
        + '<div class="ghost-roster-grid" id="gl-roster-grid"></div>';

    shell.body.innerHTML = bodyHtml;

    var grid = shell.body.querySelector('#gl-roster-grid');
    function renderRoster(selectedN, realN) {
        grid.innerHTML = '';
        GHOST_ROSTER.forEach(function (g, idx) {
            var active = idx < selectedN;
            var sourceTag = active
                ? (idx < realN ? '<span class="ghost-badge is-real">Lịch sử thật</span>' : '<span class="ghost-badge is-sim">Mô phỏng</span>')
                : '<span class="ghost-badge is-idle">Nghỉ</span>';
            var card = htmlToElement(
                '<div class="ghost-roster-card' + (active ? ' is-active' : '') + '" style="--ghost-color:' + g.color + '">'
                + '<div class="grc-head">'
                +   '<span class="grc-avatar">' + g.avatar + '</span>'
                +   '<div class="grc-title">'
                +     '<div class="grc-name">#' + g.rankOrder + ' ' + escapeHtml(g.name) + '</div>'
                +     '<div class="grc-trait">' + escapeHtml(g.personality) + '</div>'
                +   '</div>'
                +   sourceTag
                + '</div>'
                + '<div class="grc-meta">'
                +   '<span>⚡ Speed ×' + g.timeProfile.speed.toFixed(2) + '</span>'
                +   '<span>〰️ ±' + Math.round(g.timeProfile.jitter * 100) + '%</span>'
                +   '<span>' + escapeHtml(g.trendLabel) + '</span>'
                + '</div>'
                + '</div>'
            );
            grid.appendChild(card);
        });
    }

    function refreshPreview() {
        var n = parseInt(shell.body.querySelector('#gl-count').value, 10) || 4;
        var enabled = shell.body.querySelector('#gl-enabled').checked;
        shell.body.querySelector('#gl-count-val').textContent = String(n);
        shell.body.querySelector('.ghost-roster-title').textContent =
            'Danh sách 20 Ghost (' + (enabled ? 'đang chọn ' + n + ' Ghost' : 'đang tắt') + ')';

        GhostArena.getLineupPreview(n).then(function (info) {
            var sumEl = shell.body.querySelector('#gl-source-summary');
            if (sumEl) {
                sumEl.innerHTML = enabled
                    ? '📊 Đội hình dự kiến: <b>' + info.realCount + '</b> Ghost từ lịch sử thật (Top ' + info.availableCount + ' khả dụng) · <b>' + info.simulatedCount + '</b> Ghost mô phỏng'
                    : '⏸️ Ghost Arena đang tắt — bạn sẽ chơi một mình.';
            }
            renderRoster(enabled ? n : 0, info.realCount);
        });
    }

    function syncToSettings() {
        if (typeof settings === 'undefined') return;
        settings.bots = shell.body.querySelector('#gl-enabled').checked;
        settings.botCount = Math.max(1, Math.min(20, parseInt(shell.body.querySelector('#gl-count').value, 10) || 4));
        settings.ghostMode = shell.body.querySelector('#gl-mode').value === 'replay' ? 'replay' : 'mix';
        if (typeof syncSettingsUI === 'function') syncSettingsUI();
        QuizGhostDB.saveSettings({
            enabled: settings.bots,
            ghostCount: settings.botCount,
            mode: settings.ghostMode
        });
    }

    shell.body.querySelector('#gl-enabled').addEventListener('change', function () { syncToSettings(); refreshPreview(); });
    shell.body.querySelector('#gl-count').addEventListener('input', function () { syncToSettings(); refreshPreview(); });
    shell.body.querySelector('#gl-mode').addEventListener('change', syncToSettings);

    var topBtn = htmlToElement('<button type="button" class="btn btn-ghost">🏆 Top 20</button>');
    topBtn.addEventListener('click', function () { openGhostLeaderboardModal(); });

    var dataBtn = htmlToElement('<button type="button" class="btn btn-ghost">💾 Dữ liệu</button>');
    dataBtn.addEventListener('click', function () { openGhostDataModal(); });

    var playBtn = htmlToElement('<button type="button" class="btn btn-primary">▶ Bắt đầu ngay</button>');
    playBtn.addEventListener('click', function () {
        syncToSettings();
        closeGhostModal();
        if (typeof startQuiz === 'function') startQuiz();
    });

    shell.footer.appendChild(topBtn);
    shell.footer.appendChild(dataBtn);
    shell.footer.appendChild(playBtn);

    refreshPreview();
}

/**
 * Mở modal xem bảng thành tích Top 20 (chỉ chứa lịch sử người chơi thật).
 */
function openGhostLeaderboardModal() {
    var shell = openGhostModalShell({ title: '🏆 Bảng thành tích Top 20 (Lịch sử thật)' });
    shell.body.innerHTML = '<div class="ghost-loading">Đang tải bảng Top 20...</div>';

    var qid = ensureCurrentQuizId();
    var rev = computeQuizRevisionInfo(qid, typeof blocks !== 'undefined' ? blocks : [], typeof settings !== 'undefined' ? settings : {});

    QuizGhostDB.getCompatibleTopSessions(qid, rev.scoringSignature).then(function (list) {
        if (!list.length) {
            shell.body.innerHTML =
                '<div class="ghost-empty">'
                + '<p>Chưa có lượt chơi hoàn thành nào cho phiên bản cấu hình hiện tại.</p>'
                + '<p>Hãy chơi hết một ván để lưu thành tích đầu tiên vào Top 20!</p>'
                + '</div>';
            return;
        }
        var rows = list.map(function (s, i) {
            var medal = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : '#' + (i + 1)));
            var dateStr = s.finishedAt ? new Date(s.finishedAt).toLocaleString('vi-VN') : '';
            var pct = Math.round((Number(s.scoreRatio) || 0) * 100);
            var sec = ((Number(s.totalTimeMs) || 0) / 1000).toFixed(1);
            return '<tr>'
                + '<td>' + medal + '</td>'
                + '<td><b>' + escapeHtml(formatPoints(s.totalScore)) + '</b> <small>(' + pct + '%)</small></td>'
                + '<td>' + (s.correctCount || 0) + '/' + (s.totalQuestions || 0) + '</td>'
                + '<td>' + sec + 's</td>'
                + '<td><small>' + escapeHtml(dateStr) + '</small></td>'
                + '</tr>';
        }).join('');

        shell.body.innerHTML =
            '<p class="ghost-lb-note">Chỉ ghi nhận các ván hoàn thành của người chơi thật ở bộ câu hỏi tương thích (không bao gồm Ghost).</p>'
            + '<div class="ghost-table-wrap"><table class="ghost-top20-table">'
            + '<thead><tr><th>Hạng</th><th>Điểm</th><th>Đúng</th><th>Thời gian</th><th>Ngày chơi</th></tr></thead>'
            + '<tbody>' + rows + '</tbody></table></div>';
    });

    var backBtn = htmlToElement('<button type="button" class="btn btn-ghost">← Quay lại Ghost Arena</button>');
    backBtn.addEventListener('click', openGhostLobbyModal);
    var closeBtn = htmlToElement('<button type="button" class="btn btn-primary">Đóng</button>');
    closeBtn.addEventListener('click', closeGhostModal);
    shell.footer.appendChild(backBtn);
    shell.footer.appendChild(closeBtn);
}

/**
 * Tải xuống Blob với tên tệp cho trước.
 */
function triggerGhostDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * Mở modal Cài đặt dữ liệu: Xem Top 20, Xuất JSON/ZIP, Nhập JSON/ZIP (Xem trước + Merge/Replace).
 */
function openGhostDataModal() {
    var shell = openGhostModalShell({ title: '💾 Quản lý dữ liệu & Sao lưu Ghost Arena' });
    shell.body.innerHTML = '<div class="ghost-loading">Đang đọc dữ liệu IndexedDB...</div>';

    var pendingBundle = null;

    QuizGhostDB.exportFullBundle().then(function (bundle) {
        var d = bundle.data;
        var rawStr = JSON.stringify(bundle);
        var hasLargeMedia = rawStr.length > GHOST_ZIP_MEDIA_THRESHOLD_BYTES;

        shell.body.innerHTML =
            '<div class="ghost-data-stats">'
            + '<div><b>' + d.quizzes.length + '</b><span>Bộ Quiz</span></div>'
            + '<div><b>' + d.sessions.length + '</b><span>Ván Top 20</span></div>'
            + '<div><b>' + d.answerEvents.length + '</b><span>Bản ghi câu</span></div>'
            + '<div><b>' + d.leaderboards.length + '</b><span>Bảng xếp hạng</span></div>'
            + '</div>'
            + '<div class="ghost-data-section">'
            +   '<h4>📤 Xuất dữ liệu</h4>'
            +   '<p>Xuất toàn bộ bộ quiz, phiên bản câu hỏi, Top 20, lịch sử trả lời, thống kê Ghost và cấu hình (<code>schemaVersion ' + GHOST_SCHEMA_VERSION + '</code>).</p>'
            +   '<div class="ghost-btn-row">'
            +     '<button type="button" class="btn btn-primary" id="gd-export-json">📤 Xuất toàn bộ JSON</button>'
            +     '<button type="button" class="btn btn-ghost" id="gd-export-zip">🗜️ Xuất gói ZIP (kèm media)</button>'
            +     '<button type="button" class="btn btn-ghost" id="gd-export-quiz">📄 Xuất riêng bộ Quiz hiện tại</button>'
            +   '</div>'
            +   (hasLargeMedia ? '<p class="ghost-warn">⚠️ Dữ liệu có nhiều media dung lượng lớn — khuyến nghị xuất gói ZIP.</p>' : '')
            + '</div>'
            + '<div class="ghost-data-section">'
            +   '<h4>📥 Nhập dữ liệu (JSON / ZIP)</h4>'
            +   '<p>Chọn tệp sao lưu để xem trước, sau đó chọn <b>Gộp (Merge)</b> hoặc <b>Thay thế (Replace)</b>.</p>'
            +   '<input type="file" id="gd-import-file" accept=".json,.zip,application/json,application/zip" class="ghost-file-input">'
            +   '<div id="gd-import-preview" class="ghost-import-preview" hidden></div>'
            + '</div>';

        shell.body.querySelector('#gd-export-json').addEventListener('click', function () {
            QuizGhostDB.exportFullBundle().then(function (full) {
                var json = JSON.stringify(full, null, 2);
                triggerGhostDownload(new Blob([json], { type: 'application/json' }),
                    'quiz-ghost-backup-' + new Date().toISOString().slice(0, 10) + '.json');
                if (typeof showToast === 'function') showToast('📤 Đã xuất toàn bộ dữ liệu JSON.');
            });
        });

        shell.body.querySelector('#gd-export-zip').addEventListener('click', function () {
            QuizGhostDB.exportFullBundle().then(function (full) {
                var packed = extractBundleMediaForZip(full);
                triggerGhostDownload(packed.blob,
                    'quiz-ghost-backup-' + new Date().toISOString().slice(0, 10) + '.zip');
                if (typeof showToast === 'function') {
                    showToast('🗜️ Đã xuất gói ZIP (' + packed.mediaCount + ' tệp media).');
                }
            });
        });

        shell.body.querySelector('#gd-export-quiz').addEventListener('click', function () {
            if (typeof exportProjectToFile === 'function') exportProjectToFile();
        });

        var fileInput = shell.body.querySelector('#gd-import-file');
        var previewBox = shell.body.querySelector('#gd-import-preview');

        fileInput.addEventListener('change', function () {
            var file = fileInput.files && fileInput.files[0];
            if (!file) return;
            pendingBundle = null;
            previewBox.hidden = false;
            previewBox.innerHTML = 'Đang kiểm tra tệp...';

            var parsePromise;
            if (file.name.toLowerCase().endsWith('.zip')) {
                parsePromise = file.arrayBuffer().then(function (buf) {
                    var files = parseGhostZipBuffer(buf);
                    return restoreBundleMediaFromZip(files);
                });
            } else {
                parsePromise = file.text().then(function (txt) {
                    return JSON.parse(txt);
                });
            }

            parsePromise.then(function (parsed) {
                return QuizGhostDB.previewImportBundle(parsed).then(function (info) {
                    pendingBundle = parsed;
                    previewBox.innerHTML =
                        '<div class="gip-summary">'
                        + '<div>✅ Tệp hợp lệ (<code>schemaVersion ' + info.schemaVersion + '</code> · ' + escapeHtml(info.exportedAt || '') + ')</div>'
                        + '<ul>'
                        +   '<li>Bộ Quiz: <b>' + info.counts.quizzes + '</b> · Phiên bản: <b>' + info.counts.quizRevisions + '</b></li>'
                        +   '<li>Ván chơi: <b>' + info.counts.sessions + '</b> (' + info.counts.newSessions + ' mới, ' + info.counts.duplicateSessions + ' trùng sẽ bỏ qua khi Merge)</li>'
                        +   '<li>Bản ghi câu: <b>' + info.counts.answerEvents + '</b> · Xung đột phiên bản giữ nguyên: <b>' + info.counts.revConflicts + '</b></li>'
                        + '</ul>'
                        + '<div class="ghost-btn-row">'
                        +   '<button type="button" class="btn btn-primary" id="gd-confirm-merge">🔀 Xác nhận Gộp (Merge)</button>'
                        +   '<button type="button" class="btn btn-danger" id="gd-confirm-replace">♻️ Xác nhận Thay thế (Replace)</button>'
                        + '</div>'
                        + '</div>';

                    previewBox.querySelector('#gd-confirm-merge').addEventListener('click', function () {
                        if (!pendingBundle) return;
                        QuizGhostDB.importFullBundle(pendingBundle, 'merge').then(function () {
                            if (typeof showToast === 'function') showToast('✅ Đã gộp dữ liệu và tính lại Top 20!');
                            openGhostDataModal();
                        }).catch(function (err) {
                            if (typeof showToast === 'function') showToast('❌ Gộp thất bại (giữ nguyên dữ liệu cũ): ' + err.message);
                        });
                    });

                    previewBox.querySelector('#gd-confirm-replace').addEventListener('click', function () {
                        if (!pendingBundle) return;
                        QuizGhostDB.importFullBundle(pendingBundle, 'replace').then(function () {
                            if (typeof showToast === 'function') showToast('✅ Đã thay thế toàn bộ dữ liệu!');
                            openGhostDataModal();
                        }).catch(function (err) {
                            if (typeof showToast === 'function') showToast('❌ Thay thế thất bại (giữ nguyên dữ liệu cũ): ' + err.message);
                        });
                    });
                });
            }).catch(function (err) {
                pendingBundle = null;
                previewBox.innerHTML = '<div class="gip-error">❌ Không thể nhập tệp (dữ liệu cũ được giữ nguyên): ' + escapeHtml(err.message) + '</div>';
            });
        });
    });

    var lbBtn = htmlToElement('<button type="button" class="btn btn-ghost">🏆 Xem Top 20</button>');
    lbBtn.addEventListener('click', openGhostLeaderboardModal);
    var backBtn = htmlToElement('<button type="button" class="btn btn-ghost">← Ghost Arena</button>');
    backBtn.addEventListener('click', openGhostLobbyModal);
    var closeBtn = htmlToElement('<button type="button" class="btn btn-primary">Đóng</button>');
    closeBtn.addEventListener('click', closeGhostModal);
    shell.footer.appendChild(lbBtn);
    shell.footer.appendChild(backBtn);
    shell.footer.appendChild(closeBtn);
}
