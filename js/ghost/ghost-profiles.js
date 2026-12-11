/* ============================================================================
 *  MODULE: js/ghost/ghost-profiles.js — HỒ SƠ 20 GHOST & BỘ SINH THỜI GIAN
 *  ---------------------------------------------------------------------------
 *  Thực hiện theo đặc tả:
 *    - ĐẶC TẢ TÍNH NĂNG GHOST ARENA (Mục 4: Danh sách 20 Ghost và tính cách)
 *    - ĐẶC TẢ LOGIC THỜI GIAN CỦA 20 GHOST (Mục 1–9: TimeProfile & GhostTimeGenerator)
 *
 *  Nguyên tắc:
 *    - 20 Ghost có danh tính cố định theo thứ tự 1..20.
 *    - Thông số thời gian lưu dưới dạng cấu hình (GHOST_TIME_CONFIG) để dễ tinh chỉnh.
 *    - Thời gian của Ghost KHÔNG phụ thuộc vào thời gian người dùng ở trận hiện tại.
 *    - Mọi kết quả được cố định trước khi bắt đầu trận bằng randomSeed.
 * ========================================================================== */

/**
 * Tạo bộ sinh số ngẫu nhiên có seed cố định (Mulberry32).
 * Cùng seed luôn sinh ra cùng chuỗi số trong [0, 1).
 * @param {string|number} seed
 * @returns {function(): number}
 */
function createGhostRng(seed) {
    var h = 2166136261 >>> 0;
    var s = String(seed == null ? 'ghost-default-seed' : seed);
    for (var i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return ghostRngFromState((h >>> 0) || 1);
}

function ghostRngFromState(a) {
    function next() {
        a = (a + 0x6D2B79F5) | 0;
        var t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    next.copy = function () { return ghostRngFromState(a); };
    return next;
}

/**
 * Cấu hình hệ số thời gian mặc định cho 20 Ghost (tách riêng để dễ tinh chỉnh).
 */
var GHOST_TIME_CONFIG = {
    defaultBaseRatio: 0.55,
    priorWeight: 5,
    hesitationRange: [0.10, 0.35],
    phaseChunkRange: [3, 5],
    minTimeCapSeconds: 0.5,
    minTimeRatio: 0.05
};

/**
 * Danh sách cố định 20 Ghost theo đúng thứ tự 1..20 trong đặc tả.
 */
var GHOST_ROSTER = [
    {
        rankOrder: 1,
        id: 'ghost-ace',
        avatar: '👑',
        name: 'Ace',
        color: '#f59e0b',
        group: 'stable',
        personality: 'Thủ lĩnh, tự tin, ổn định',
        trendLabel: 'Ổn định',
        mixBias: 'accuracy',
        simAccuracy: 0.84,
        timeProfile: { speed: 0.88, jitter: 0.06, trendStrength: 0, hesitationProbability: 0.04, phaseGroup: false },
        dialogues: {
            doing: 'Đang phân tích đề bài...',
            finished: 'Xong! Nhịp độ rất chuẩn.',
            correct: 'Chuẩn xác như kế hoạch!',
            wrong: 'Ồ, câu này thú vị đấy.',
            timeout: 'Hết giờ rồi, giữ bình tĩnh!',
            rankUp: 'Vươn lên dẫn đầu nào!',
            rankDown: 'Sẽ lấy lại vị trí ngay.',
            win: 'Chiến thắng thuộc về sự ổn định!'
        }
    },
    {
        rankOrder: 2,
        avatar: '⚡',
        id: 'ghost-blitz',
        name: 'Blitz',
        color: '#eab308',
        group: 'fast',
        personality: 'Nóng vội, ưu tiên tốc độ',
        trendLabel: 'Đầu nhanh, cuối chậm',
        mixBias: 'speed',
        simAccuracy: 0.72,
        timeProfile: { speed: 0.72, jitter: 0.18, trendStrength: 0.13, hesitationProbability: 0.05, phaseGroup: false },
        dialogues: {
            doing: 'Tốc độ tối đa!',
            finished: 'Chớp nhoáng luôn!',
            correct: 'Nhanh như tia chớp!',
            wrong: 'Ôi, bấm hơi vội rồi...',
            timeout: 'Hụt nhịp mất rồi!',
            rankUp: 'Vượt mặt cực gắt!',
            rankDown: 'Chậm lại một nhịp thôi.',
            win: 'Không ai bắt kịp tốc độ của tôi!'
        }
    },
    {
        rankOrder: 3,
        id: 'ghost-sage',
        avatar: '🧠',
        name: 'Sage',
        color: '#8b5cf6',
        group: 'careful',
        personality: 'Thông thái, ưu tiên chính xác',
        trendLabel: 'Hơi nhanh dần',
        mixBias: 'accuracy',
        simAccuracy: 0.88,
        timeProfile: { speed: 1.20, jitter: 0.06, trendStrength: -0.03, hesitationProbability: 0.08, phaseGroup: false },
        dialogues: {
            doing: 'Đang suy luận kỹ lưỡng...',
            finished: 'Đã kiểm chứng đáp án.',
            correct: 'Tri thức luôn lên tiếng.',
            wrong: 'Cần xem lại giả thiết này.',
            timeout: 'Suy nghĩ quá sâu rồi...',
            rankUp: 'Chậm mà chắc đang phát huy!',
            rankDown: 'Không sao, vẫn còn nhiều câu.',
            win: 'Độ chính xác là chìa khóa!'
        }
    },
    {
        rankOrder: 4,
        id: 'ghost-zen',
        avatar: '🧘',
        name: 'Zen',
        color: '#14b8a6',
        group: 'stable',
        personality: 'Điềm tĩnh, tốc độ ổn định',
        trendLabel: 'Cực kỳ ổn định',
        mixBias: 'balanced',
        simAccuracy: 0.76,
        timeProfile: { speed: 1.05, jitter: 0.03, trendStrength: 0, hesitationProbability: 0.02, phaseGroup: false },
        dialogues: {
            doing: 'Thở đều, giữ tập trung...',
            finished: 'Hoàn tất trong bình an.',
            correct: 'Tĩnh tâm đem lại kết quả tốt.',
            wrong: 'Nhẹ nhàng bỏ qua, tiếp tục nào.',
            timeout: 'Thời gian trôi thật nhẹ.',
            rankUp: 'Nhịp độ vững vàng.',
            rankDown: 'Tâm bất biến giữa bảng xếp hạng.',
            win: 'Bình tĩnh là sức mạnh.'
        }
    },
    {
        rankOrder: 5,
        id: 'ghost-cipher',
        avatar: '🕵️',
        name: 'Cipher',
        color: '#6366f1',
        group: 'unpredictable',
        personality: 'Bí ẩn, khó đoán',
        trendLabel: 'Khó dự đoán',
        mixBias: 'random',
        simAccuracy: 0.70,
        timeProfile: { speed: 1.00, jitter: 0.20, trendStrength: 0, hesitationProbability: 0.15, phaseGroup: true },
        dialogues: {
            doing: 'Đang giải mã dữ kiện...',
            finished: 'Mật mã đã khóa.',
            correct: 'Giải mã thành công.',
            wrong: 'Dữ liệu nhiễu rồi...',
            timeout: 'Tín hiệu bị ngắt!',
            rankUp: 'Xuất hiện từ bóng tối...',
            rankDown: 'Chỉ là màn tung hỏa mù thôi.',
            win: 'Không ai đoán được bước đi tiếp theo.'
        }
    },
    {
        rankOrder: 6,
        id: 'ghost-hunter',
        avatar: '🎯',
        name: 'Hunter',
        color: '#ef4444',
        group: 'fast',
        personality: 'Hiếu thắng, thích điểm cao',
        trendLabel: 'Càng chơi càng nhanh',
        mixBias: 'score',
        simAccuracy: 0.80,
        timeProfile: { speed: 0.90, jitter: 0.12, trendStrength: -0.08, hesitationProbability: 0.06, phaseGroup: false },
        dialogues: {
            doing: 'Đang ngắm chuẩn mục tiêu...',
            finished: 'Bắn trúng hồng tâm!',
            correct: 'Điểm số thuộc về tôi!',
            wrong: 'Trượt mục tiêu rồi, bực thật!',
            timeout: 'Không kịp bóp cò!',
            rankUp: 'Đang săn top 1 đây!',
            rankDown: 'Tôi sẽ bám đuổi tới cùng!',
            win: 'Con mồi điểm cao đã về tay!'
        }
    },
    {
        rankOrder: 7,
        id: 'ghost-atlas',
        avatar: '🛡️',
        name: 'Atlas',
        color: '#3b82f6',
        group: 'stable',
        personality: 'Kiên định, ít mạo hiểm',
        trendLabel: 'Ổn định',
        mixBias: 'accuracy',
        simAccuracy: 0.78,
        timeProfile: { speed: 1.10, jitter: 0.06, trendStrength: 0.02, hesitationProbability: 0.05, phaseGroup: false },
        dialogues: {
            doing: 'Đang kiểm tra chắc chắn...',
            finished: 'Phòng tuyến an toàn.',
            correct: 'Vững như bàn thạch!',
            wrong: 'Lỗ hổng nhỏ, sửa ngay.',
            timeout: 'Chưa kịp dựng khiên.',
            rankUp: 'Từng bước vững chắc.',
            rankDown: 'Giữ vững đội hình!',
            win: 'Kiên định đến phút cuối!'
        }
    },
    {
        rankOrder: 8,
        id: 'ghost-nova',
        avatar: '🌟',
        name: 'Nova',
        color: '#ec4899',
        group: 'fast',
        personality: 'Nhiệt huyết, thích ăn mừng',
        trendLabel: 'Đầu nhanh, cuối giảm tốc',
        mixBias: 'speed',
        simAccuracy: 0.74,
        timeProfile: { speed: 0.89, jitter: 0.14, trendStrength: 0.10, hesitationProbability: 0.10, phaseGroup: false },
        dialogues: {
            doing: 'Năng lượng tràn đầy!!',
            finished: 'Tỏa sáng rực rỡ!',
            correct: 'Tuyệt vời ông mặt trời! 🎉',
            wrong: 'Ái chà, suýt nữa thì đúng!',
            timeout: 'Hết pin đúng phút chót!',
            rankUp: 'Lên hạng rồi quẩy lên!',
            rankDown: 'Vẫn còn rất vui nha!',
            win: 'Bùng nổ như siêu tân tinh!'
        }
    },
    {
        rankOrder: 9,
        id: 'ghost-shade',
        avatar: '🌑',
        name: 'Shade',
        color: '#64748b',
        group: 'stable',
        personality: 'Lạnh lùng, ít biểu cảm',
        trendLabel: 'Gần như không đổi',
        mixBias: 'balanced',
        simAccuracy: 0.75,
        timeProfile: { speed: 1.04, jitter: 0.05, trendStrength: 0, hesitationProbability: 0.03, phaseGroup: false },
        dialogues: {
            doing: '...',
            finished: 'Đã gửi.',
            correct: 'Đúng.',
            wrong: 'Sai.',
            timeout: 'Hết giờ.',
            rankUp: '...',
            rankDown: '...',
            win: 'Kết quả đã rõ.'
        }
    },
    {
        rankOrder: 10,
        id: 'ghost-rex',
        avatar: '🦁',
        name: 'Rex',
        color: '#f97316',
        group: 'fast',
        personality: 'Kiêu hãnh, thích cạnh tranh',
        trendLabel: 'Nhanh dần nhẹ',
        mixBias: 'score',
        simAccuracy: 0.79,
        timeProfile: { speed: 0.85, jitter: 0.12, trendStrength: -0.04, hesitationProbability: 0.05, phaseGroup: false },
        dialogues: {
            doing: 'Hãy xem bản lĩnh của vua!',
            finished: 'Xong trước rồi nhé!',
            correct: 'Đẳng cấp lên tiếng!',
            wrong: 'Chỉ là sơ suất nhỏ thôi!',
            timeout: 'Không thể nào hết giờ!',
            rankUp: 'Ngai vàng đang gọi tên!',
            rankDown: 'Đừng hòng qua mặt tôi lâu!',
            win: 'Không đối thủ xứng tầm!'
        }
    },
    {
        rankOrder: 11,
        id: 'ghost-byte',
        avatar: '🤖',
        name: 'Byte',
        color: '#06b6d4',
        group: 'stable',
        personality: 'Kỷ luật, chính xác',
        trendLabel: 'Đều như máy',
        mixBias: 'accuracy',
        simAccuracy: 0.83,
        timeProfile: { speed: 0.96, jitter: 0.02, trendStrength: 0, hesitationProbability: 0.01, phaseGroup: false },
        dialogues: {
            doing: 'Đang thực thi thuật toán...',
            finished: 'Hoàn tất chu kỳ xử lý.',
            correct: 'Xác thực: CHÍNH XÁC 100%.',
            wrong: 'Cảnh báo: Sai lệch logic.',
            timeout: 'Lỗi: Quá thời gian chờ.',
            rankUp: 'Tối ưu hóa thứ hạng.',
            rankDown: 'Đang hiệu chỉnh tham số.',
            win: 'Hiệu suất tối ưu.'
        }
    },
    {
        rankOrder: 12,
        id: 'ghost-risk',
        avatar: '🎲',
        name: 'Risk',
        color: '#d946ef',
        group: 'fast',
        personality: 'Liều lĩnh, thích trả lời nhanh',
        trendLabel: 'Cực nhanh nhưng thất thường',
        mixBias: 'speed',
        simAccuracy: 0.65,
        timeProfile: { speed: 0.70, jitter: 0.24, trendStrength: 0.14, hesitationProbability: 0.15, phaseGroup: false },
        dialogues: {
            doing: 'All-in luôn, sợ gì!',
            finished: 'Tung xúc xắc xong!',
            correct: 'Ăn đậm kèo này rồi!!',
            wrong: 'Toang... nhưng vui!',
            timeout: 'Chưa kịp tung đã hết giờ!',
            rankUp: 'Cú nhảy vọt điên rồ!',
            rankDown: 'Rớt hạng cái rầm haha!',
            win: 'Liều ăn nhiều!'
        }
    },
    {
        rankOrder: 13,
        id: 'ghost-iris',
        avatar: '🔮',
        name: 'Iris',
        color: '#a855f7',
        group: 'careful',
        personality: 'Tinh tế, suy nghĩ cẩn thận',
        trendLabel: 'Nhanh dần nhẹ',
        mixBias: 'accuracy',
        simAccuracy: 0.81,
        timeProfile: { speed: 1.16, jitter: 0.09, trendStrength: -0.05, hesitationProbability: 0.08, phaseGroup: false },
        dialogues: {
            doing: 'Đang đọc kỹ từng chi tiết...',
            finished: 'Trực giác đã lên tiếng.',
            correct: 'Thật tinh tế và chuẩn xác.',
            wrong: 'Có một chi tiết bị ẩn mất rồi.',
            timeout: 'Quả cầu pha lê mờ quá...',
            rankUp: 'Ánh sáng đang dẫn đường.',
            rankDown: 'Vẫn giữ sự điềm đạm.',
            win: 'Sự tinh tế luôn tỏa sáng.'
        }
    },
    {
        rankOrder: 14,
        id: 'ghost-focus',
        avatar: '📚',
        name: 'Focus',
        color: '#0ea5e9',
        group: 'stable',
        personality: 'Tập trung, kỷ luật',
        trendLabel: 'Càng chơi càng nhanh',
        mixBias: 'accuracy',
        simAccuracy: 0.82,
        timeProfile: { speed: 1.03, jitter: 0.04, trendStrength: -0.09, hesitationProbability: 0.02, phaseGroup: false },
        dialogues: {
            doing: 'Tập trung cao độ...',
            finished: 'Đã ghi nhận bài làm.',
            correct: 'Ôn bài kỹ có khác!',
            wrong: 'Ghi chú lại lỗi này ngay.',
            timeout: 'Cần tăng tốc đọc đề.',
            rankUp: 'Vào guồng rồi đây!',
            rankDown: 'Tập trung hơn nữa!',
            win: 'Kỷ luật tạo nên kết quả!'
        }
    },
    {
        rankOrder: 15,
        id: 'ghost-sunny',
        avatar: '☀️',
        name: 'Sunny',
        color: '#fb923c',
        group: 'unpredictable',
        personality: 'Lạc quan, vui vẻ',
        trendLabel: 'Tương đối ổn định',
        mixBias: 'balanced',
        simAccuracy: 0.71,
        timeProfile: { speed: 0.98, jitter: 0.13, trendStrength: 0.01, hesitationProbability: 0.05, phaseGroup: false },
        dialogues: {
            doing: 'Câu này dễ thương ghê~',
            finished: 'Xong rồi nè! ☀️',
            correct: 'Yayy! Đúng rồi nè!',
            wrong: 'Hihi không sao, câu sau gỡ!',
            timeout: 'Ôi mải ngắm mây hết giờ!',
            rankUp: 'Lên hạng rồiii!',
            rankDown: 'Vẫn cười tươi nhé!',
            win: 'Hôm nay thật rực rỡ!'
        }
    },
    {
        rankOrder: 16,
        id: 'ghost-mochi',
        avatar: '🐼',
        name: 'Mochi',
        color: '#f472b6',
        group: 'unpredictable',
        personality: 'Dễ thương, hài hước',
        trendLabel: 'Lúc nhanh, lúc chậm',
        mixBias: 'random',
        simAccuracy: 0.67,
        timeProfile: { speed: 1.07, jitter: 0.21, trendStrength: 0.03, hesitationProbability: 0.12, phaseGroup: true },
        dialogues: {
            doing: 'Mochi đang nhai tre suy nghĩ...',
            finished: 'Bấm đại mà có tâm lắm á!',
            correct: 'Ủa đúng thiệt luôn hả?! 🐼',
            wrong: 'Huhu cái tay nhanh hơn cái não!',
            timeout: 'Ngủ gật mất tiêu gòi...',
            rankUp: 'Lăn tròn lên hạng nè!',
            rankDown: 'Tuột dốc êm ái~',
            win: 'Gấu trúc vô địch thiên hạ!'
        }
    },
    {
        rankOrder: 17,
        id: 'ghost-chaos',
        avatar: '🃏',
        name: 'Chaos',
        color: '#e11d48',
        group: 'unpredictable',
        personality: 'Tinh nghịch, thất thường',
        trendLabel: 'Thay đổi liên tục',
        mixBias: 'random',
        simAccuracy: 0.64,
        timeProfile: { speed: 0.95, jitter: 0.27, trendStrength: 0, hesitationProbability: 0.18, phaseGroup: true },
        dialogues: {
            doing: 'Đoán xem tôi bấm lúc nào!',
            finished: 'Bùm! Bất ngờ chưa!',
            correct: 'Trúng mánh rồi haha!!',
            wrong: 'Chọc cho vui thôi mà 😜',
            timeout: 'Quên bấm luôn cho ngầu!',
            rankUp: 'Loạn nhịp cả bảng xếp hạng!',
            rankDown: 'Tụt xuống chuẩn bị cú twist!',
            win: 'Hỗn loạn nhưng vẫn thắng!'
        }
    },
    {
        rankOrder: 18,
        id: 'ghost-stone',
        avatar: '🪨',
        name: 'Stone',
        color: '#78716c',
        group: 'careful',
        personality: 'Bền bỉ, kiên nhẫn',
        trendLabel: 'Chậm nhưng đều, nhanh dần',
        mixBias: 'accuracy',
        simAccuracy: 0.77,
        timeProfile: { speed: 1.22, jitter: 0.05, trendStrength: -0.07, hesitationProbability: 0.04, phaseGroup: false },
        dialogues: {
            doing: 'Từ từ nghiền ngẫm...',
            finished: 'Chắc chắn rồi mới nộp.',
            correct: 'Nước chảy đá mòn, bền bỉ thắng!',
            wrong: 'Đá cũng có lúc sứt mẻ...',
            timeout: 'Hơi chậm một chút.',
            rankUp: 'Lầm lũi tiến lên.',
            rankDown: 'Không nản lòng.',
            win: 'Sức bền vượt mọi chặng đường!'
        }
    },
    {
        rankOrder: 19,
        id: 'ghost-echo',
        avatar: '🎵',
        name: 'Echo',
        color: '#10b981',
        group: 'unpredictable',
        personality: 'Thân thiện, hay cổ vũ',
        trendLabel: 'Tốc độ trung bình',
        mixBias: 'balanced',
        simAccuracy: 0.73,
        timeProfile: { speed: 1.00, jitter: 0.10, trendStrength: 0, hesitationProbability: 0.07, phaseGroup: false },
        dialogues: {
            doing: 'Cố lên nhé mọi người ơi~',
            finished: 'Giữ nhịp rất tốt!',
            correct: 'Giai điệu chiến thắng! 🎶',
            wrong: 'Không sao đâu, cùng cố gắng!',
            timeout: 'Lệch nhịp một chút xíu.',
            rankUp: 'Cảm ơn sự cổ vũ!',
            rankDown: 'Bạn làm tốt lắm đó!',
            win: 'Âm vang niềm vui cùng tất cả!'
        }
    },
    {
        rankOrder: 20,
        id: 'ghost-ember',
        avatar: '🔥',
        name: 'Ember',
        color: '#dc2626',
        group: 'careful',
        personality: 'Quyết tâm, không bỏ cuộc',
        trendLabel: 'Đầu chậm, cuối tăng tốc mạnh',
        mixBias: 'score',
        simAccuracy: 0.76,
        timeProfile: { speed: 1.10, jitter: 0.13, trendStrength: -0.18, hesitationProbability: 0.08, phaseGroup: false },
        dialogues: {
            doing: 'Đang làm nóng máy...',
            finished: 'Ngọn lửa đang bùng lên!',
            correct: 'Cháy hết mình!! 🔥',
            wrong: 'Tàn lửa vẫn chưa tắt đâu!',
            timeout: 'Chậm lửa mất rồi!',
            rankUp: 'Càng về cuối càng bứt phá!',
            rankDown: 'Đừng coi thường khúc cuối!',
            win: 'Bùng cháy ở vạch đích!'
        }
    }
];

/**
 * Lấy danh sách Ghost theo số lượng (1..20).
 * @param {number} count
 * @returns {Array<Object>}
 */
function getGhostRosterSlice(count) {
    var n = parseInt(count, 10);
    if (!isFinite(n)) n = 4;
    n = Math.max(1, Math.min(20, n));
    return GHOST_ROSTER.slice(0, n);
}

/**
 * Tính trung vị của mảng số.
 * @param {Array<number>} arr
 * @returns {number|null}
 */
function ghostMedian(arr) {
    if (!Array.isArray(arr) || !arr.length) return null;
    var sorted = arr.filter(function (v) { return typeof v === 'number' && isFinite(v); }).slice()
        .sort(function (a, b) { return a - b; });
    if (!sorted.length) return null;
    var mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Bộ máy tính thời gian hoàn thành (finishTime) cho 20 Ghost.
 */
var GhostTimeGenerator = {
    config: GHOST_TIME_CONFIG,

    /**
     * Tính baseRatio theo thứ tự ưu tiên (Mục 6 đặc tả thời gian):
     *   1. Lịch sử đúng câu hỏi & phiên bản tương thích.
     *   2. Trung vị các câu cùng loại trong lịch sử Ghost.
     *   3. Trung vị toàn bộ câu trong lịch sử Ghost.
     *   4. Tỷ lệ mặc định 0.55.
     * Nếu dữ liệu ít, kết hợp: baseRatio = (n * historicalMedian + 5 * 0.55) / (n + 5).
     */
    computeBaseRatio: function (opts) {
        opts = opts || {};
        var def = GHOST_TIME_CONFIG.defaultBaseRatio;
        var prior = GHOST_TIME_CONFIG.priorWeight;

        if (typeof opts.historicalTimeMs === 'number' && opts.historicalTimeMs > 0
            && typeof opts.historicalTimeLimitMs === 'number' && opts.historicalTimeLimitMs > 0) {
            return Math.max(0.05, Math.min(1.2, opts.historicalTimeMs / opts.historicalTimeLimitMs));
        }

        var sameType = Array.isArray(opts.sameTypeRatios)
            ? opts.sameTypeRatios.filter(function (v) { return typeof v === 'number' && isFinite(v) && v > 0; })
            : [];
        if (sameType.length > 0) {
            var medSame = ghostMedian(sameType);
            return (sameType.length * medSame + prior * def) / (sameType.length + prior);
        }

        var allRatios = Array.isArray(opts.allRatios)
            ? opts.allRatios.filter(function (v) { return typeof v === 'number' && isFinite(v) && v > 0; })
            : [];
        if (allRatios.length > 0) {
            var medAll = ghostMedian(allRatios);
            return (allRatios.length * medAll + prior * def) / (allRatios.length + prior);
        }

        return def;
    },

    /**
     * Tạo dao động theo giai đoạn (3–5 câu liên tiếp) cho Cipher, Mochi, Chaos.
     * @param {Object} profile - timeProfile của Ghost
     * @param {number} totalQuestions
     * @param {function(): number} rng
     * @returns {Array<number>} mảng phaseNoise theo chỉ số câu
     */
    generatePhaseNoises: function (profile, totalQuestions, rng) {
        var out = [];
        var count = Math.max(1, totalQuestions || 1);
        if (!profile || !profile.phaseGroup) {
            for (var i = 0; i < count; i++) out.push(0);
            return out;
        }
        var idx = 0;
        while (idx < count) {
            var chunk = 3 + Math.floor(rng() * 3); // 3..5 câu
            var phaseVal = (rng() * 2 - 1) * (profile.jitter * 0.65);
            for (var k = 0; k < chunk && idx < count; k++) {
                out.push(phaseVal);
                idx += 1;
            }
        }
        return out;
    },

    /**
     * Tính finishTime (mili giây) theo công thức đặc tả (Mục 4 & 8).
     * @param {Object} params
     * @returns {{ finishTimeMs: number, isTimeout: boolean, rawTimeSeconds: number, usedRatio: number }}
     */
    generateFinishTime: function (params) {
        var baseRatio = typeof params.baseRatio === 'number' && isFinite(params.baseRatio)
            ? params.baseRatio
            : GHOST_TIME_CONFIG.defaultBaseRatio;
        var timeLimit = Number(params.timeLimit) > 0 ? Number(params.timeLimit) : 12;
        var profile = params.profile || GHOST_ROSTER[0].timeProfile;
        var questionIndex = Number(params.questionIndex) || 0;
        var totalQuestions = Number(params.totalQuestions) || 1;
        var rng = typeof params.rng === 'function' ? params.rng : Math.random;
        var phaseNoise = typeof params.phaseNoise === 'number' ? params.phaseNoise : 0;

        var progress = totalQuestions > 1 ? questionIndex / (totalQuestions - 1) : 0.5;
        var trend = (profile.trendStrength || 0) * (2 * progress - 1);
        var noise = (rng() * 2 - 1) * (profile.jitter || 0);
        var hesMin = GHOST_TIME_CONFIG.hesitationRange[0];
        var hesSpan = GHOST_TIME_CONFIG.hesitationRange[1] - hesMin;
        var hesitation = rng() < (profile.hesitationProbability || 0)
            ? (hesMin + rng() * hesSpan)
            : 0;

        var rawTime = baseRatio * timeLimit * (profile.speed || 1)
            * Math.max(0.25, 1 + trend + noise + phaseNoise)
            * (1 + hesitation);

        var minTime = Math.min(GHOST_TIME_CONFIG.minTimeCapSeconds, timeLimit * GHOST_TIME_CONFIG.minTimeRatio);
        var clampedSeconds = Math.max(minTime, Math.min(rawTime, timeLimit));
        var finishTimeMs = Math.round(clampedSeconds * 1000);
        var isTimeout = rawTime >= timeLimit;

        return {
            finishTimeMs: finishTimeMs,
            isTimeout: isTimeout,
            rawTimeSeconds: rawTime,
            usedRatio: Math.max(0, Math.min(1, clampedSeconds / timeLimit))
        };
    }
};
