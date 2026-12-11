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
                var probe = params.commit ? block : QuizCoding.copyRuntimeContext(block);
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
            QuizGhostDB.getBestSessionsForQuizMatch(quizId, rev.scoringSignature, questions),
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

            selectedSessions.forEach(function (ses, sIdx) {
                var evList = ses.events || [];
                eventsByGhostIndex[sIdx] = {};
                evList.forEach(function (ev) {
                    var qKey = ev.questionId + '::v' + (ev.questionVersion || 1);
                    eventsByGhostIndex[sIdx][qKey] = ev;
                });
            });

            // QA-04: Phân công 1-1 (hoán vị khép kín trên nhóm ~30% hoán đổi) theo từng câu hỏi
            // Bảo đảm 100% không bao giờ dùng trùng bản ghi lịch sử giữa 2 Ghost ở cùng một câu.
            var assignedByQuestionAndGhost = {};
            questions.forEach(function (qBlock) {
                ensureQuestionIdentity(qBlock);
                var qKey = qBlock.id + '::v' + ((qBlock.data && qBlock.data.version) || 1);
                var map = {};
                var compatIndices = [];
                for (var gi = 0; gi < realGhostsCount; gi++) {
                    var ev = eventsByGhostIndex[gi] ? eventsByGhostIndex[gi][qKey] : null;
                    if (ev) {
                        compatIndices.push(gi);
                        map[gi] = { event: ev, source: 'history' };
                    }
                }
                if (mode === 'mix' && compatIndices.length >= 2) {
                    var swapIdx = [];
                    compatIndices.forEach(function (gi) {
                        if (rng() < GHOST_ARENA_CONFIG.mixSwapRatio) swapIdx.push(gi);
                    });
                    if (swapIdx.length === 1) {
                        var others = compatIndices.filter(function (x) { return x !== swapIdx[0]; });
                        if (others.length > 0 && rng() < 0.5) {
                            swapIdx.push(others[Math.floor(rng() * others.length)]);
                        } else {
                            swapIdx = [];
                        }
                    }
                    if (swapIdx.length >= 2) {
                        // Sắp xếp lại bằng hoán vị không điểm bất động (derangement) kết hợp ưu tiên tính cách
                        var poolEvents = swapIdx.map(function (gi) { return map[gi].event; });
                        var remainingPool = poolEvents.slice();
                        var permOk = true;
                        var nextEvents = {};

                        for (var k = 0; k < swapIdx.length; k++) {
                            var targetGi = swapIdx[k];
                            var origEv = map[targetGi].event;
                            var candidates = remainingPool.filter(function (ev) {
                                return ev.eventId !== origEv.eventId;
                            });
                            if (!candidates.length) { permOk = false; break; }
                            var chosen = GhostArena.pickSwappedEventForGhost(roster[targetGi], candidates, rng);
                            nextEvents[targetGi] = chosen;
                            var remPos = remainingPool.indexOf(chosen);
                            if (remPos !== -1) remainingPool.splice(remPos, 1);
                        }

                        if (!permOk) {
                            // Dự phòng xoay vòng chắc chắn không trùng và không giữ chỗ cũ
                            var rotated = poolEvents.slice(1).concat([poolEvents[0]]);
                            swapIdx.forEach(function (gi, idx) {
                                map[gi] = { event: rotated[idx], source: 'mixed' };
                            });
                        } else {
                            swapIdx.forEach(function (gi) {
                                map[gi] = { event: nextEvents[gi], source: 'mixed' };
                            });
                        }
                    }
                }
                assignedByQuestionAndGhost[qKey] = map;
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
                        var slot = assignedByQuestionAndGhost[qKey] ? assignedByQuestionAndGhost[qKey][gIdx] : null;
                        if (slot && slot.event) {
                            var chosenEvent = slot.event;
                            var planSource = slot.source;
                            var finishTimeMs;
                            var usedRatio;
                            var isTimeout;

                            if (mode === 'replay') {
                                // QA-11: Chế độ Replay giữ nguyên thời gian lịch sử gốc
                                // (chỉ quy đổi tỉ lệ khi giới hạn thời gian câu thay đổi)
                                var histUsed = Math.max(0, Number(chosenEvent.usedTimeMs) || 0);
                                var histLimit = Number(chosenEvent.timeLimitMs) || 0;
                                if (chosenEvent.status === 'timeout') {
                                    isTimeout = timeLimit > 0;
                                    finishTimeMs = Math.round(effectiveLimit * 1000);
                                    usedRatio = 1;
                                } else if (timeLimit > 0 && histLimit > 0) {
                                    var scaled = Math.round(histUsed * ((timeLimit * 1000) / histLimit));
                                    var minMs = Math.round(Math.min(500, timeLimit * 50));
                                    var maxMs = Math.round(timeLimit * 1000);
                                    isTimeout = scaled >= maxMs;
                                    finishTimeMs = Math.max(minMs, Math.min(scaled, maxMs));
                                    usedRatio = Math.max(0, Math.min(1, finishTimeMs / maxMs));
                                } else {
                                    isTimeout = false;
                                    finishTimeMs = Math.max(300, Math.round(histUsed || 3000));
                                    usedRatio = Math.max(0, Math.min(1, finishTimeMs / (effectiveLimit * 1000)));
                                }
                            } else {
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
                                finishTimeMs = timing.finishTimeMs;
                                usedRatio = timing.usedRatio;
                                isTimeout = chosenEvent.status === 'timeout' || (timeLimit > 0 && timing.isTimeout);
                            }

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
                                finishTimeMs: finishTimeMs,
                                usedRatio: usedRatio,
                                timeLeft: timeLimit > 0 ? Math.max(0, timeLimit - (finishTimeMs / 1000)) : 0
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
        var qList = typeof blocks !== 'undefined' ? blocks : [];
        var rev = computeQuizRevisionInfo(qid, qList, typeof settings !== 'undefined' ? settings : {});
        var count = Math.max(1, Math.min(20, parseInt(ghostCount, 10) || 4));
        return QuizGhostDB.getBestSessionsForQuizMatch(qid, rev.scoringSignature, qList).then(function (top) {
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
        + '<label>Mã phiên chung<input id="gl-seed" class="form-input" placeholder="Để trống để sinh mã mới mỗi trận"></label>'
        + '<div class="ghost-source-summary" id="gl-source-summary">Đang kiểm tra lịch sử Top 20...</div>'
        + '</div>'
        + '<div class="ghost-roster-title">Danh sách 20 Ghost (chọn ' + count + ' Ghost đầu tiên theo thứ tự)</div>'
        + '<div class="ghost-roster-grid" id="gl-roster-grid"></div>';

    shell.body.innerHTML = bodyHtml;

    const seedInput = shell.body.querySelector('#gl-seed');
    seedInput.value = settings.ghostSeed || '';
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

    var previewRequest = 0;
    function refreshPreview() {
        var request = ++previewRequest;
        var n = parseInt(shell.body.querySelector('#gl-count').value, 10) || 4;
        var enabled = shell.body.querySelector('#gl-enabled').checked;
        shell.body.querySelector('#gl-count-val').textContent = String(n);
        shell.body.querySelector('.ghost-roster-title').textContent =
            'Danh sách 20 Ghost (' + (enabled ? 'đang chọn ' + n + ' Ghost' : 'đang tắt') + ')';

        GhostArena.getLineupPreview(n).then(function (info) {
            if (request !== previewRequest || !shell.body.isConnected) return;
            var sumEl = shell.body.querySelector('#gl-source-summary');
            if (sumEl) {
                sumEl.innerHTML = enabled
                    ? '📊 Đội hình dự kiến: <b>' + info.realCount + '</b> Ghost từ lịch sử thật (Top ' + info.availableCount + ' khả dụng) · <b>' + info.simulatedCount + '</b> Ghost mô phỏng'
                    : '⏸️ Ghost Arena đang tắt — bạn sẽ chơi một mình.';
            }
            renderRoster(enabled ? n : 0, info.realCount);
        }).catch(function (error) {
            if (request !== previewRequest || !shell.body.isConnected) return;
            shell.body.querySelector('#gl-source-summary').textContent = '❌ Không đọc được lịch sử Ghost Arena: ' + error.message;
        });
    }

    function syncToSettings() {
        if (typeof settings === 'undefined') return;
        settings.ghostSeed = seedInput.value.trim();
        settings.bots = shell.body.querySelector('#gl-enabled').checked;
        settings.botCount = Math.max(1, Math.min(20, parseInt(shell.body.querySelector('#gl-count').value, 10) || 4));
        settings.ghostMode = shell.body.querySelector('#gl-mode').value === 'replay' ? 'replay' : 'mix';
        if (typeof syncSettingsUI === 'function') syncSettingsUI();
        saveCurrentGhostSettings();
    }

    shell.body.querySelector('#gl-enabled').addEventListener('change', function () { syncToSettings(); refreshPreview(); });
    shell.body.querySelector('#gl-count').addEventListener('input', function () { syncToSettings(); refreshPreview(); });
    seedInput.addEventListener('change', syncToSettings);
    shell.body.querySelector('#gl-mode').addEventListener('change', syncToSettings);

    var topBtn = htmlToElement('<button type="button" class="btn btn-ghost">🏆 Top 20</button>');
    topBtn.addEventListener('click', function () { openGhostLeaderboardModal(); });

    var historyBtn = htmlToElement('<button type="button" class="btn btn-ghost">Lịch sử đề</button>');
    historyBtn.addEventListener('click', openGhostQuestionHistory);
    shell.footer.appendChild(historyBtn);
    var dataBtn = htmlToElement('<button type="button" class="btn btn-ghost">💾 Dữ liệu &amp; Sao lưu</button>');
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

    renderRoster(settings.bots !== false ? settings.botCount || 4 : 0, 0);
    refreshPreview();
}

/**
 * Mở modal xem bảng thành tích Top 20 (chỉ chứa lịch sử người chơi thật).
 */
function openGhostQuestionHistory() {
    const shell = openGhostModalShell({ title: 'Lịch sử đề đã chơi' });
    shell.body.textContent = 'Đang đọc lịch sử…';
    QuizGhostDB.getQuizHistoryContext(ensureCurrentQuizId()).then(({ quizEvents }) => {
        const sessions = new Map();
        for (const event of quizEvents.slice().sort((a, b) => b.createdAt - a.createdAt)) {
            if (!sessions.has(event.sessionId)) sessions.set(event.sessionId, []);
            sessions.get(event.sessionId).push(event);
        }
        shell.body.textContent = sessions.size ? '' : 'Chưa có câu hỏi đã chơi.';
        for (const events of sessions.values()) {
            const details = document.createElement('details');
            const summary = document.createElement('summary');
            summary.textContent = new Date(events[0].createdAt).toLocaleString('vi-VN') + ' · ' + events.length + ' câu';
            details.appendChild(summary);
            details.addEventListener('toggle', () => {
                if (!details.open || details.children.length > 1) return;
                for (const ev of events.sort((a, b) => (a.questionIndex ?? a.createdAt) - (b.questionIndex ?? b.createdAt))) {
                    const article = document.createElement('article');
                    const snapshot = ev.runtimeSnapshot;
                    const title = document.createElement('p');
                    title.textContent = snapshot ? 'Seed ' + snapshot.seed + ' · Thuật toán ' + snapshot.algorithmVersion
                        + ' · Mẫu ' + snapshot.templateVersion + ' · ' + ev.earnedScore + ' điểm'
                        : 'Bản ghi cũ chưa lưu nội dung đề · ' + ev.earnedScore + ' điểm';
                    article.appendChild(title);
                    if (snapshot?.data) {
                        try {
                            if (snapshot.data.imageUrl) {
                                const image = document.createElement('img');
                                image.alt = snapshot.data.imageAlt || 'Ảnh của câu hỏi đã chơi';
                                image.src = snapshot.data.imageUrl;
                                image.style.maxWidth = '100%';
                                article.appendChild(image);
                            }
                            article.insertAdjacentHTML('beforeend', randomSampleHtml(snapshot));
                            const response = document.createElement('p');
                            response.textContent = 'Đã nộp: ' + JSON.stringify(ev.submittedPayload ?? '') + ' · '
                                + (ev.usedTimeMs / 1000).toFixed(1) + ' giây';
                            article.appendChild(response);
                        }
                        catch { article.append('Bản chụp câu hỏi thiếu dữ liệu.'); }
                    }
                    details.appendChild(article);
                }
            });
            shell.body.appendChild(details);
        }
    }).catch(err => { shell.body.textContent = 'Không đọc được lịch sử: ' + err.message; });
    const back = htmlToElement('<button class="btn btn-primary">Quay lại Ghost Arena</button>');
    back.onclick = openGhostLobbyModal;
    shell.footer.appendChild(back);
}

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
    }).catch(function (error) {
        shell.body.textContent = '❌ Không đọc được Top 20: ' + error.message;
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

function saveCurrentGhostSettings() {
    return QuizGhostDB.saveSettings({ enabled: settings.bots, ghostCount: settings.botCount, mode: settings.ghostMode })
        .catch(function (error) { showToast('❌ Không lưu được cài đặt Ghost Arena: ' + error.message); });
}

/**
 * Mở modal Cài đặt dữ liệu: Xem Top 20, Xuất JSON/ZIP, Nhập JSON/ZIP (Xem trước + Merge/Replace).
 */
function renderGhostQuizRows(rows, imported) {
    return rows.map(function (row) {
        var title = escapeHtml(row.title || 'Quiz');
        return '<div class="ghost-saved-quiz-row"><span><b>' + title + '</b> · ' + row.questions + ' câu</span>'
            + (row.canOpen
                ? '<button type="button" class="btn btn-ghost gd-open-quiz" data-quiz-id="' + escapeHtml(row.quizId) + '">'
                    + (imported ? '📂 Mở quiz vừa nhập' : '📂 Mở quiz') + '</button>'
                : '<small>Chỉ có lịch sử, không thể khôi phục câu hỏi từ tệp này.</small>')
            + '</div>';
    }).join('');
}

function bindGhostQuizOpen(container) {
    container.querySelectorAll('.gd-open-quiz').forEach(function (button) {
        button.addEventListener('click', async function () {
            if (!confirmWorkspaceReplacement()) return;
            button.disabled = true;
            try {
                var project = await QuizGhostDB.openRestoredQuiz(button.dataset.quizId);
                closeGhostModal();
                showToast('📂 Đã mở bộ Quiz "' + (project.title || 'Quiz') + '".');
            } catch (error) {
                showToast('❌ Không mở được bộ Quiz: ' + error.message);
            } finally {
                button.disabled = false;
            }
        });
    });
}

function renderGhostImportResult(result) {
    if (!result) return '';
    var hasQuestions = result.quizzes.some(function (row) { return row.canOpen; });
    var counts = '✅ Đã nhập ' + result.quizzes.length + ' bộ Quiz, ' + result.questions + ' câu hỏi, '
        + result.sessions + ' ván chơi.';
    var status = isGhostStorageVolatile() ? 'Dữ liệu đã lưu tạm trong phiên này.' : 'Dữ liệu đã lưu.';
    return '<section class="ghost-data-section gip-summary" id="gd-import-result" tabindex="-1">'
        + '<h4>' + counts + '</h4>'
        + '<p>' + status + (hasQuestions ? ' Hãy nhấn Mở quiz vừa nhập để xem câu hỏi.' : '') + '</p>'
        + (result.sessions > result.addedSessions
            ? '<p>Đã thêm ' + result.addedSessions + ' ván mới. Các ván trùng được giữ một lần.</p>' : '')
        + renderGhostQuizRows(result.quizzes, true) + '</section>';
}

async function downloadGhostBackup(zip) {
    if (blocks.length || DOM.projectTitle.value !== DOM.projectTitle.defaultValue || hasUnsavedWorkspace()) {
        await QuizGhostDB.saveQuizSnapshot(ensureCurrentQuizId(), DOM.projectTitle.value, blocks, settings);
    }
    var bundle = await QuizGhostDB.exportFullBundle();
    var name = 'quiz-ghost-backup-' + new Date().toISOString().slice(0, 10);
    if (zip) {
        var packed = extractBundleMediaForZip(bundle);
        triggerGhostDownload(packed.blob, name + '.zip');
        showToast('🗜️ Đã xuất gói ZIP (' + packed.mediaCount + ' tệp media).');
    } else {
        triggerGhostDownload(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }), name + '.json');
        showToast('📤 Đã xuất bản sao lưu Ghost Arena.');
    }
}

function openGhostDataModal(result) {
    var shell = openGhostModalShell({ title: '💾 Quản lý dữ liệu & Sao lưu Ghost Arena' });
    shell.body.innerHTML = renderGhostImportResult(result) + '<div class="ghost-loading">Đang đọc dữ liệu…</div>';
    bindGhostQuizOpen(shell.body);

    QuizGhostDB.exportFullBundle().then(function (bundle) {
        if (!shell.body.isConnected) return;
        var d = bundle.data;
        var hasLargeMedia = JSON.stringify(bundle).length > GHOST_ZIP_MEDIA_THRESHOLD_BYTES;
        var saved = d.quizzes.map(function (quiz) {
            var project = ghostRestoreProject(quiz, d.quizRevisions);
            return { quizId: quiz.quizId, title: quiz.title, questions: project?.blocks.length ?? 0, canOpen: !!project };
        });
        var volatileNotice = isGhostStorageVolatile()
            ? '<div class="ghost-warn">⚠️ IndexedDB không khả dụng. Dữ liệu lưu tạm sẽ mất khi tải lại trang.</div>' : '';
        shell.body.innerHTML =
            renderGhostImportResult(result) + volatileNotice
            + '<div class="ghost-data-stats">'
            + '<div><b>' + d.quizzes.length + '</b><span>Bộ Quiz</span></div>'
            + '<div><b>' + d.sessions.length + '</b><span>Ván Top 20</span></div>'
            + '<div><b>' + d.answerEvents.length + '</b><span>Bản ghi câu</span></div>'
            + '<div><b>' + d.leaderboards.length + '</b><span>Bảng xếp hạng</span></div>'
            + '</div>'
            + (saved.length
                ? '<div class="ghost-data-section"><h4>📂 Các bộ Quiz đã lưu / khôi phục (' + saved.length + ')</h4>'
                    + '<div class="ghost-saved-quiz-list">' + renderGhostQuizRows(saved, false) + '</div></div>' : '')
            + '<div class="ghost-data-section">'
            +   '<h4>📤 Xuất dữ liệu</h4>'
            +   '<p>Bản sao lưu Ghost Arena chứa các bộ Quiz, Top 20, lịch sử và cài đặt. '
            +   'Tệp JSON dự án chỉ chứa bộ Quiz đang mở.</p>'
            +   '<div class="ghost-btn-row">'
            +     '<button type="button" class="btn btn-primary" id="gd-export-json">📤 Xuất toàn bộ JSON</button>'
            +     '<button type="button" class="btn btn-ghost" id="gd-export-zip">🗜️ Xuất gói ZIP (kèm media)</button>'
            +     '<button type="button" class="btn btn-ghost" id="gd-export-quiz">📄 Xuất riêng bộ Quiz (JSON dự án)</button>'
            +   '</div>'
            +   (hasLargeMedia ? '<p class="ghost-warn">⚠️ Có nhiều ảnh hoặc media. Nên dùng gói ZIP.</p>' : '')
            + '</div>'
            + '<div class="ghost-data-section">'
            +   '<h4>📥 Nhập bản sao lưu Ghost Arena (JSON / ZIP)</h4>'
            +   '<p>Chọn tệp để xem trước. Bạn cũng có thể chọn JSON dự án và mở trực tiếp trong workspace.</p>'
            +   '<input type="file" id="gd-import-file" aria-label="Nhập bản sao lưu Ghost Arena hoặc JSON dự án"'
            +       ' accept=".json,.zip,application/json,application/zip" class="ghost-file-input">'
            +   '<div id="gd-import-preview" class="ghost-import-preview" aria-live="polite" hidden></div>'
            + '</div>';
        bindGhostQuizOpen(shell.body);
        if (result) shell.body.querySelector('#gd-import-result').focus();

        var jsonButton = shell.body.querySelector('#gd-export-json');
        var zipButton = shell.body.querySelector('#gd-export-zip');
        async function exportBackup(zip) {
            jsonButton.disabled = zipButton.disabled = true;
            try {
                await downloadGhostBackup(zip);
            } catch (error) {
                showToast('❌ Không xuất được bản sao lưu Ghost Arena: ' + error.message);
            } finally {
                jsonButton.disabled = zipButton.disabled = false;
            }
        }
        jsonButton.addEventListener('click', function () { exportBackup(false); });
        zipButton.addEventListener('click', function () { exportBackup(true); });
        shell.body.querySelector('#gd-export-quiz').addEventListener('click', exportProjectToFile);

        var fileInput = shell.body.querySelector('#gd-import-file');
        var previewBox = shell.body.querySelector('#gd-import-preview');
        var selected = 0;

        fileInput.addEventListener('change', async function () {
            var file = fileInput.files?.[0];
            if (!file) return;
            var token = ++selected;
            function stillSelected() { return token === selected && previewBox.isConnected; }
            previewBox.hidden = false;
            previewBox.textContent = 'Đang kiểm tra tệp…';

            try {
                var parsed = file.name.toLowerCase().endsWith('.zip')
                    ? restoreBundleMediaFromZip(parseGhostZipBuffer(await file.arrayBuffer()))
                    : JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
                if (!stillSelected()) return;
                var kind = identifyQuizImport(parsed);
                if (kind === 'standaloneQuiz') {
                    previewBox.innerHTML = '<p>Đây là tệp dự án Quiz. Bạn có thể mở dự án ngay tại đây.</p>'
                        + '<button type="button" class="btn btn-primary" id="gd-open-project">📂 Mở dự án từ tệp này</button>';
                    previewBox.querySelector('#gd-open-project').addEventListener('click', function () {
                        if (!confirmWorkspaceReplacement()) return;
                        try {
                            importStandaloneQuiz(parsed);
                            closeGhostModal();
                        } catch (error) {
                            showToast('❌ Không thể nhập dự án: ' + error.message);
                        }
                    });
                    return;
                }
                if (kind !== 'ghostBackup') throw new Error('Tệp không đúng định dạng dự án hoặc bản sao lưu Ghost Arena.');

                var info = await QuizGhostDB.previewImportBundle(parsed);
                if (!stillSelected()) return;
                previewBox.innerHTML =
                    '<div class="gip-summary">'
                    + '<div>✅ Bản sao lưu hợp lệ (<code>schemaVersion ' + info.schemaVersion + '</code>)</div>'
                    + '<ul>'
                    + '<li>Bộ Quiz <b>' + info.counts.quizzes + '</b> · Phiên bản <b>' + info.counts.quizRevisions + '</b></li>'
                    + '<li>Ván chơi <b>' + info.counts.sessions + '</b> · Ván trùng <b>' + info.counts.duplicateSessions + '</b></li>'
                    + '<li>Bản ghi câu <b>' + info.counts.answerEvents + '</b> · Phiên bản xung đột <b>' + info.counts.revConflicts + '</b></li>'
                    + '</ul>'
                    + '<p class="ghost-warn">Thay thế sẽ xóa dữ liệu Ghost Arena đã lưu. Workspace chỉ đổi khi bạn mở bộ Quiz khác.</p>'
                    + '<div class="ghost-btn-row">'
                    + '<button type="button" class="btn btn-primary" id="gd-confirm-merge">🔀 Xác nhận Gộp (Merge)</button>'
                    + '<button type="button" class="btn btn-danger" id="gd-confirm-replace">♻️ Xác nhận Thay thế (Replace)</button>'
                    + '</div><div class="gip-error" role="status"></div></div>';
                var mergeBtn = previewBox.querySelector('#gd-confirm-merge');
                var replaceBtn = previewBox.querySelector('#gd-confirm-replace');
                var errorBox = previewBox.querySelector('.gip-error');
                if (info.replaceError) {
                    replaceBtn.disabled = true;
                    errorBox.textContent = 'Tệp phụ thuộc vào dữ liệu đang lưu, chỉ có thể gộp. ' + info.replaceError;
                }

                async function importBackup(mode) {
                    fileInput.disabled = mergeBtn.disabled = replaceBtn.disabled = true;
                    errorBox.textContent = '';
                    try {
                        var receipt = await QuizGhostDB.importFullBundle(parsed, mode);
                        if (stillSelected()) openGhostDataModal(receipt);
                    } catch (error) {
                        errorBox.textContent = '❌ Không thể nhập bản sao lưu: ' + error.message;
                    } finally {
                        fileInput.disabled = mergeBtn.disabled = false;
                        replaceBtn.disabled = !!info.replaceError;
                    }
                }
                mergeBtn.addEventListener('click', function () { importBackup('merge'); });
                replaceBtn.addEventListener('click', function () { importBackup('replace'); });
            } catch (error) {
                if (!stillSelected()) return;
                previewBox.textContent = '❌ Không thể nhập tệp: ' + error.message;
            }
        });
    }).catch(function (error) {
        if (!shell.body.isConnected) return;
        shell.body.innerHTML = renderGhostImportResult(result)
            + '<div class="gip-error">❌ Không đọc được dữ liệu Ghost Arena: ' + escapeHtml(error.message) + '</div>';
        bindGhostQuizOpen(shell.body);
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
