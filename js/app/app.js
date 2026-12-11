/* ============================================================================
 *  MODULE: js/app/app.js — KHỞI TẠO, TAB, MENU & LƯU TRỮ DỰ ÁN
 *  ---------------------------------------------------------------------------
 *  Vai trò:
 *    - setupTopBarEvents(): nút cờ xanh (chạy quiz), nút dừng, nút quay lại,
 *      nút xem kết quả.
 *    - setupTabs(): đổi tab "Code" / "Câu hỏi" ở cột toolbox.
 *    - setupMenus(): menu File (mới/lưu/mở/xuất/nhập) và menu Setting.
 *    - Lưu trữ: localStorage + xuất/nhập JSON.
 *    - renderQuestionList(): danh sách câu hỏi ở tab "Câu hỏi".
 *    - init(): điểm khởi động DUY NHẤT của ứng dụng.
 *  Ghi chú cho AI:
 *    - Không dùng bundler: các file JS là classic script dùng chung phạm vi
 *      toàn cục, nạp theo đúng thứ tự khai báo trong index.html.
 *    - Dữ liệu lưu xuống localStorage/JSON có chứa data.program (khối lệnh).
 *      deserializeProject() sao chép nguyên vẹn mọi khoá của data, và
 *      QuizCoding.ensureProgram() sẽ nâng cấp dự án cũ khi mở bảng cấu hình.
 * ========================================================================== */


/* ------------------------------------------------------------
 *  8. KHỞI TẠO ỨNG DỤNG
 * ------------------------------------------------------------ */

/**
 * Gắn sự kiện cho các nút trên thanh điều hướng.
 */
function setupTopBarEvents() {
    // Nút bắt đầu: chuyển sang chế độ chơi (nếu đang chơi thì chơi lại từ đầu)
    DOM.startBtn.addEventListener('click', function () {
        if (DOM.playerView.style.display === 'flex') {
            startQuiz();
            return;
        }
        startQuiz();
    });

    // Nút dừng: quay lại trình xây dựng
    const ghostBtn = document.getElementById('ghost-arena-btn');
    if (ghostBtn) {
        ghostBtn.addEventListener('click', function () {
            if (typeof openGhostLobbyModal === 'function') openGhostLobbyModal();
        });
    }
    DOM.stopBtn.addEventListener('click', stopQuiz);

    // Nút quay lại builder trong màn hình chơi
    DOM.backBtn.addEventListener('click', stopQuiz);

    // Nút xem kết quả trong màn hình chơi
    if (DOM.resultBtn) {
        DOM.resultBtn.addEventListener('click', function () {
            const answered = playerResults.filter(function (r) { return r !== undefined; }).length;
            if (answered === 0) {
                showToast('⚠️ Bạn chưa trả lời câu nào. Hãy kiểm tra đáp án trước nhé!');
                return;
            }
            showResultScreen();
        });
    }
}

/**
 * Đưa vùng làm việc về vị trí giữa khi vừa tải trang.
 */
function centerWorkspace() {
    const targetScrollLeft = (DOM.canvas.offsetWidth - DOM.workspace.clientWidth) / 2;
    DOM.workspace.scrollLeft = Math.max(0, targetScrollLeft);
    DOM.workspace.scrollTop = 0;
}

/**
 * Hàm khởi tạo chính, chạy khi trang vừa tải xong.
 */
function init() {
    setupBlockListDrag();
    setupWorkspaceDrop();
    setupPan();
    setupZoom();

    // Bản 2.7: bật thao tác cảm ứng (chạm-đặt, kéo cảm ứng, pan & pinch-zoom).
    // Nhánh này CHỈ hoạt động với con trỏ ngón tay ⇒ không ảnh hưởng chuột.
    if (typeof setupTouchSupport === 'function') {
        setupTouchSupport();
    }

    setupTopBarEvents();
    setupTabs();
    setupMenus();

    // Bản 2.7: nút thu gọn toolbox + nút toàn màn hình
    setupToolboxToggle();
    setupFullscreenToggle();

    // Gắn sự kiện cho modal cấu hình (bản 2.3): Lưu/Huỷ/Đóng + 2 tab.
    if (typeof initEditorModalHooks === 'function') {
        initEditorModalHooks();
    }

    // Đồng bộ kích thước khung cuộn với mức zoom hiện tại (bản 2.0)
    applyWorkspaceScale();

    // Gắn sự kiện nhập dự án từ tệp
    const importInput = document.getElementById('import-file-input');
    if (importInput) {
        importInput.addEventListener('change', function () {
            if (importInput.files && importInput.files[0]) {
                handleImportFile(importInput.files[0]);
            }
        });
    }

    // Vẽ sân khấu và bảng thuộc tính ban đầu
    refreshStageAndProperties();

    // Căn giữa vùng làm việc
    centerWorkspace();
    rememberWorkspaceState();

    if (typeof ghostDbGet === 'function') {
        const initialCheckpoint = workspaceCheckpoint;
        ghostDbGet('ghostSettings', 'default').then(function (savedGhost) {
            if (!savedGhost || workspaceCheckpoint !== initialCheckpoint || hasUnsavedWorkspace()) return;
            settings.bots = savedGhost.enabled !== false;
            settings.botCount = Math.max(1, Math.min(20, parseInt(savedGhost.ghostCount, 10) || 4));
            settings.ghostMode = savedGhost.mode === 'replay' ? 'replay' : 'mix';
            syncSettingsUI();
            rememberWorkspaceState();
        }).catch(function (error) {
            showToast('❌ Không đọc được cài đặt Ghost Arena: ' + error.message);
        });
    }

    /* ------------------------------------------------------------
     *  BẢN 2.8: KHỞI TẠO LỚP GIAO DIỆN ĐIỆN THOẠI
     *  ------------------------------------------------------------
     *  Được gọi SAU CÙNG để chắc chắn mọi thành phần PC đã sẵn sàng.
     *  Lớp mobile:
     *    - Tự ẩn/hiện theo bề rộng màn hình (ngưỡng 1000px).
     *    - Dùng CHUNG `blocks[]`, `BLOCK_TYPES`, form cấu hình, engine khối lệnh
     *      và Player của PC ⇒ không có state riêng, không lệch dữ liệu.
     *  - Các hàm được bảo vệ bằng `typeof ... === 'function'` để nếu tệp
     *    mobile chưa được nạp thì ứng dụng PC vẫn chạy bình thường.
     *  ------------------------------------------------------------ */
    if (typeof initMobileUI === 'function') {
        initMobileUI();
    }
    if (typeof setupMobileResize === 'function') {
        setupMobileResize();
    }
    if (typeof setupMobileSheetEvents === 'function') {
        setupMobileSheetEvents();
    }
}

/* ------------------------------------------------------------
 *  9. TAB, MENU FILE/SETTING & LƯU TRỮ DỰ ÁN
 * ------------------------------------------------------------ */

/** Thu gọn bảng công cụ desktop mà vẫn giữ tab và danh sách đang cuộn. */
function setupToolboxToggle() {
    const btn = document.getElementById('toolbox-toggle-btn');
    const pane = document.getElementById('toolbox-pane');
    if (!btn || !pane) return;

    btn.addEventListener('click', function () {
        const collapsed = pane.classList.toggle('is-collapsed');
        btn.title = collapsed ? 'Mở bảng công cụ' : 'Thu gọn bảng công cụ';
        btn.setAttribute('aria-label', btn.title);
        btn.setAttribute('aria-expanded', String(!collapsed));

        if (typeof fitStagePlayerPreview === 'function') fitStagePlayerPreview();
    });
}

/**
 * Gắn sự kiện cho nút bật / tắt chế độ toàn màn hình.
 *
 * Trạng thái toàn màn hình được theo dõi bằng sự kiện `fullscreenchange`
 * của trình duyệt ⇒ nút luôn hiển thị đúng trạng thái thực tế.
 */
function setupFullscreenToggle() {
    const btn = document.getElementById('fullscreen-btn');
    if (!btn) return;

    /** Cập nhật biểu tượng + nhãn của nút theo trạng thái toàn màn hình. */
    function syncButton() {
        const active = !!(document.fullscreenElement || document.webkitFullscreenElement);
        btn.textContent = active ? '⤡' : '⛶';
        btn.title = active ? 'Tắt toàn màn hình' : 'Bật toàn màn hình';
        btn.setAttribute('aria-label', btn.title);
        btn.classList.toggle('is-fullscreen', active);
    }

    btn.addEventListener('click', function (e) {
        e.stopPropagation();

        const active = !!(document.fullscreenElement || document.webkitFullscreenElement);

        if (active) {
            // Đang ở toàn màn hình ⇒ thoát ra
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            }
            return;
        }

        // Chưa ở toàn màn hình ⇒ bật lên
        const target = document.documentElement;
        if (target.requestFullscreen) {
            target.requestFullscreen().catch(function () {
                showToast('⚠️ Trình duyệt không cho phép bật toàn màn hình.');
            });
        } else if (target.webkitRequestFullscreen) {
            target.webkitRequestFullscreen();
        } else {
            showToast('⚠️ Trình duyệt không hỗ trợ toàn màn hình.');
        }
    });

    // Theo dõi trạng thái thực tế (người dùng có thể tắt bằng phím Esc)
    document.addEventListener('fullscreenchange', syncButton);
    document.addEventListener('webkitfullscreenchange', syncButton);
    syncButton();
}

/** Tuỳ chọn của dự án */
const settings = {
    symbolSubject: 'math',
    useTimer: true,       // Có dùng thanh thời gian đếm ngược hay không
    shuffle: false,       // Xáo trộn câu hỏi khi chơi
    instantScore: true,   // Hiện điểm ngay khi trả lời
    fx: true,             // Bản 2.2: hiệu ứng nền (icon rơi) khi chơi
    bots: true,           // Bản 2.9: thi đấu với người chơi giả
    botCount: 4,          // Bản 2.9: số người chơi giả (1–8)
    botLevel: 'mixed',    // Tương thích dự án cũ
    ghostMode: 'mix',     // 'mix' (70/30 theo tính cách) | 'replay' (tái hiện lịch sử)
    ghostSeed: ''         // Seed cố định (rỗng = tự sinh mỗi trận)
};

/** Khoá lưu trữ trong trình duyệt */
const STORAGE_KEY = 'scratch-quiz-builder-project';

/**
 * Gắn sự kiện cho các tab trong cột toolbox.
 */
function setupTabs() {
    const tabs = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('[data-panel]');

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            const name = tab.dataset.tab;

            // Đánh dấu tab đang chọn
            tabs.forEach(function (t) { t.classList.remove('active'); });
            tab.classList.add('active');

            // Hiện panel tương ứng
            panels.forEach(function (p) {
                p.hidden = (p.dataset.panel !== name);
            });
        });
    });
}

/**
 * Gắn sự kiện cho menu File và menu Setting.
 */
function setupMenus() {
    const fileBtn = document.getElementById('file-menu-btn');
    const fileMenu = document.getElementById('file-menu');
    const setBtn = document.getElementById('setting-menu-btn');
    const setMenu = document.getElementById('setting-menu');

    setMenu.prepend(QuizSymbols.setting());

    // Mở/đóng menu khi bấm nút
    fileBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const willOpen = fileMenu.hidden;
        fileMenu.hidden = !willOpen;
        setMenu.hidden = true;
    });

    setBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const willOpen = setMenu.hidden;
        setMenu.hidden = !willOpen;
        fileMenu.hidden = true;
    });

    // Bấm ra ngoài thì đóng tất cả menu
    document.addEventListener('click', function () {
        fileMenu.hidden = true;
        setMenu.hidden = true;
    });

    // Ngăn menu đóng khi bấm bên trong nó
    [fileMenu, setMenu].forEach(function (menu) {
        menu.addEventListener('click', function (e) { e.stopPropagation(); });
    });

    // Các mục trong menu File
    fileMenu.addEventListener('click', function (e) {
        const item = e.target.closest('.menu-item');
        if (!item) return;
        fileMenu.hidden = true;
        handleFileAction(item.dataset.action);
    });

    // Các tuỳ chọn trong menu Setting
    const timerChk = document.getElementById('setting-timer');
    const shuffleChk = document.getElementById('setting-shuffle');
    const instantChk = document.getElementById('setting-instant-score');

    timerChk.addEventListener('change', function () {
        settings.useTimer = timerChk.checked;
    });
    shuffleChk.addEventListener('change', function () {
        settings.shuffle = shuffleChk.checked;
    });
    instantChk.addEventListener('change', function () {
        settings.instantScore = instantChk.checked;
    });

    // Bản 2.2: bật/tắt hiệu ứng nền (icon rơi) khi chơi
    const fxChk = document.getElementById('setting-fx');
    if (fxChk) {
        fxChk.addEventListener('change', function () {
            settings.fx = fxChk.checked;
            if (DOM.playerView.style.display === 'flex') {
                if (settings.fx) startFallingIcons();
                else stopFallingIcons();
            }
        });
    }

    // Bản 2.9: người chơi giả (áp dụng từ ván chơi kế tiếp)
    const botsChk = document.getElementById('setting-bots');
    const botCountSel = document.getElementById('setting-bot-count');
    const botLevelSel = document.getElementById('setting-bot-level');
    if (botsChk) {
        botsChk.addEventListener('change', function () {
            settings.bots = botsChk.checked;
            syncSettingsUI();
        });
    }
    if (botCountSel) {
        botCountSel.addEventListener('change', function () {
            settings.botCount = Math.max(1, Math.min(20, parseInt(botCountSel.value, 10) || 4));
            if (typeof QuizGhostDB !== 'undefined') {
                saveCurrentGhostSettings();
            }
        });
    }
    if (botLevelSel) {
        botLevelSel.addEventListener('change', function () {
            settings.botLevel = botLevelSel.value || 'mixed';
        });
    }
    const ghostModeSel = document.getElementById('setting-ghost-mode');
    if (ghostModeSel) {
        ghostModeSel.addEventListener('change', function () {
            settings.ghostMode = ghostModeSel.value === 'replay' ? 'replay' : 'mix';
            if (typeof QuizGhostDB !== 'undefined') {
                saveCurrentGhostSettings();
            }
        });
    }
    const openLobbyBtn = document.getElementById('setting-ghost-lobby-btn');
    if (openLobbyBtn) openLobbyBtn.addEventListener('click', function () {
        setMenu.hidden = true;
        if (typeof openGhostLobbyModal === 'function') openGhostLobbyModal();
    });
    const openTop20Btn = document.getElementById('setting-ghost-top20-btn');
    if (openTop20Btn) openTop20Btn.addEventListener('click', function () {
        setMenu.hidden = true;
        if (typeof openGhostLeaderboardModal === 'function') openGhostLeaderboardModal();
    });
}

/**
 * Xử lý các thao tác trong menu File.
 * @param {string} action - hành động cần thực hiện
 */
function handleFileAction(action) {
    switch (action) {
        case 'new':    newProject(); break;
        case 'save':   saveProjectToStorage(); break;
        case 'load':   loadProjectFromStorage(); break;
        case 'export': exportProjectToFile(); break;
        case 'import': openImportDialog(); break;
        case 'toggle-bots':
            // Bản 2.9: bật/tắt người chơi giả (dùng cho menu của giao diện điện thoại)
            settings.bots = !settings.bots;
            syncSettingsUI();
            showToast(settings.bots ? '🤖 Đã bật người chơi giả.' : '🤖 Đã tắt người chơi giả.');
            if (typeof scheduleAutoSave === 'function') scheduleAutoSave();
            break;
        case 'ghost-lobby':
            if (typeof openGhostLobbyModal === 'function') openGhostLobbyModal();
            break;
        case 'ghost-top20':
            if (typeof openGhostLeaderboardModal === 'function') openGhostLeaderboardModal();
            break;
        case 'ghost-data':
            if (typeof openGhostDataModal === 'function') openGhostDataModal();
            break;
    }
}

/**
 * Tạo dự án mới: xoá toàn bộ khối trong vùng làm việc.
 */
function newProject() {
    settings.symbolSubject = 'math';
    syncSettingsUI();
    blocks.slice().forEach(function (b) { removeBlock(b); });
    setWorkspaceTitle(DOM.projectTitle.defaultValue);
    if (typeof ensureCurrentQuizId === 'function') { currentQuizId = ''; ensureCurrentQuizId(); }
    if (typeof resetMobileAutoSave === 'function') resetMobileAutoSave();
    if (typeof renderMobileQuestionList === 'function') renderMobileQuestionList();
    rememberWorkspaceState();
    showToast('🆕 Đã tạo dự án mới.');
}

let workspaceCheckpoint = null;

function setWorkspaceTitle(title) {
    DOM.projectTitle.value = title;
    if (typeof MobileDOM !== 'undefined' && MobileDOM.title) MobileDOM.title.value = title;
}

function rememberWorkspaceState(project = serializeProject()) {
    workspaceCheckpoint = JSON.stringify(project);
}

function hasUnsavedWorkspace() {
    if (!workspaceCheckpoint) return blocks.length > 0 || DOM.projectTitle.value !== DOM.projectTitle.defaultValue;
    return JSON.stringify(serializeProject()) !== workspaceCheckpoint;
}

function confirmWorkspaceReplacement() {
    return !hasUnsavedWorkspace()
        || window.confirm('Workspace có chỉnh sửa chưa lưu. Bạn có muốn mở bộ Quiz khác và bỏ các thay đổi này không?');
}

function isQuizObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isQuizId(value) {
    return typeof value === 'string' && value.trim().length > 0;
}

function isProjectBlock(item) {
    if (!isQuizObject(item) || typeof item.type !== 'string' || !Object.hasOwn(BLOCK_TYPES, item.type)
        || !isQuizObject(item.data) || !['x', 'y'].every(key => item[key] == null || Number.isFinite(item[key]))) return false;
    const listFields = {
        'multiple-choice': ['options'],
        'multi-answer': ['options'],
        ordering: ['items'],
        matching: ['pairs', 'explanationsAll'],
        hotspot: ['regions', 'userRegions'],
        cloze: ['blanks'],
        dropdown: ['blanks']
    };
    const data = item.data;
    if (listFields[item.type].some(key => Object.hasOwn(data, key) && !Array.isArray(data[key]))) return false;
    const program = data.program;
    if (program == null) return true;
    if (!isQuizObject(program) || (program.vars != null && !Array.isArray(program.vars))) return false;
    return program.stacks == null || (isQuizObject(program.stacks)
        && ['setup', 'correct', 'wrong'].every(key => program.stacks[key] == null || Array.isArray(program.stacks[key])));
}

function identifyQuizImport(payload) {
    if (!isQuizObject(payload)) return 'invalid';
    if (Object.hasOwn(payload, 'schemaVersion') || payload.app === 'ScratchQuizBuilder-GhostArena') return 'ghostBackup';
    if (Array.isArray(payload.blocks) && payload.blocks.every(isProjectBlock)
        && (payload.title == null || typeof payload.title === 'string')
        && (payload.settings == null || isQuizObject(payload.settings))
        && (payload.quizId == null || payload.quizId === '' || isQuizId(payload.quizId))) return 'standaloneQuiz';
    return 'invalid';
}

/**
 * Chuyển toàn bộ trạng thái dự án thành đối tượng JSON thuần.
 * @returns {Object} dữ liệu dự án
 */
function serializeProject() {
    return {
        quizId: typeof ensureCurrentQuizId === 'function' ? ensureCurrentQuizId() : '',
        title: DOM.projectTitle.value,
        settings: {
            symbolSubject: settings.symbolSubject,
            useTimer: settings.useTimer,
            shuffle: settings.shuffle,
            instantScore: settings.instantScore,
            fx: settings.fx,
            bots: settings.bots,
            botCount: settings.botCount,
            botLevel: settings.botLevel,
            ghostMode: settings.ghostMode,
            ghostSeed: settings.ghostSeed
        },
        blocks: blocks.map(function (b) {
            return {
                id: b.id,
                type: b.type,
                x: Math.round(b.x),
                y: Math.round(b.y),
                data: JSON.parse(JSON.stringify(b.data))
            };
        })
    };
}

/**
 * Khôi phục dự án từ dữ liệu JSON.
 * @param {Object} project - dữ liệu dự án
 */
function deserializeProject(project) {
    if (identifyQuizImport(project) !== 'standaloneQuiz') throw new Error('Tệp dự án không hợp lệ.');
    const items = project.blocks.map(rawItem => {
        const item = migrateLegacyBlock(structuredClone(rawItem));
        const defaults = BLOCK_TYPES[item.type].create();
        // Giữ các khóa bổ sung như chương trình khối trong dự án cũ.
        item.data = { ...defaults, ...item.data };
        QuizCoding.ensureProgram(item.data);
        return item;
    });

    // Giữ các khối cũ cho đến khi đã dựng và kiểm tra toàn bộ dự án mới.
    const previous = blocks.splice(0);
    const seenIds = new Set();
    try {
        items.forEach(function (item) {
            const block = createBlock(item.type, item.x || 0, item.y || 0);
            const desiredId = item.id == null ? '' : String(item.id);
            if (desiredId && !seenIds.has(desiredId)) {
                block.id = desiredId;
                block.el.dataset.id = desiredId;
            }
            seenIds.add(block.id);
            const numericId = /^block-(\d+)$/.exec(block.id);
            if (numericId && Number.isSafeInteger(Number(numericId[1]))) {
                blockIdCounter = Math.max(blockIdCounter, Number(numericId[1]));
            }
            block.data = item.data;
            ensureQuestionIdentity(block);
            renderBlock(block);
        });
        if (blocks.length !== items.length || blocks.some(block => block.el.parentNode !== DOM.content)) {
            throw new Error('Không dựng được đầy đủ câu hỏi.');
        }
    } catch (error) {
        blocks.slice().forEach(removeBlock);
        blocks.push(...previous);
        refreshStageAndProperties();
        throw error;
    }
    const restored = blocks.splice(0);
    blocks.push(...previous);
    previous.forEach(removeBlock);
    blocks.push(...restored);

    if (typeof ensureCurrentQuizId === 'function') {
        currentQuizId = '';
        ensureCurrentQuizId(project.quizId);
    }
    setWorkspaceTitle(project.title == null ? DOM.projectTitle.defaultValue : project.title);

    settings.symbolSubject = QuizSymbols.normalize(project.settings?.symbolSubject);
    settings.ghostSeed = String(project.settings?.ghostSeed ?? '');
    if (project.settings) {
        settings.useTimer = project.settings.useTimer !== false;
        settings.shuffle = !!project.settings.shuffle;
        settings.instantScore = project.settings.instantScore !== false;
        settings.fx = project.settings.fx !== false;
        settings.bots = project.settings.bots !== false;
        settings.botCount = Math.max(1, Math.min(20, parseInt(project.settings.botCount, 10) || 4));
        settings.ghostMode = project.settings.ghostMode === 'replay' ? 'replay' : 'mix';
        settings.botLevel = ['easy', 'medium', 'hard', 'mixed'].indexOf(project.settings.botLevel) !== -1
            ? project.settings.botLevel : 'mixed';
    }
    syncSettingsUI();

    sortBlocksByPosition();
    refreshStageAndProperties();
    if (typeof resetMobileAutoSave === 'function') resetMobileAutoSave();
    if (typeof renderMobileQuestionList === 'function') renderMobileQuestionList();
    rememberWorkspaceState();
    return true;
}
/**
 * Lưu dự án vào bộ nhớ của trình duyệt.
 */
async function saveProjectToStorage(showStatus = true) {
    try {
        blocks.forEach(ensureQuestionIdentity);
        const project = serializeProject();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
        await QuizGhostDB.saveQuizSnapshot(project.quizId, project.title, project.blocks, project.settings);
        if (currentQuizId === project.quizId) rememberWorkspaceState(project);
        if (showStatus) showToast('💾 Đã lưu dự án vào trình duyệt.');
        return true;
    } catch (e) {
        /* Bản 2.2: ảnh nhúng (data URL) có thể làm đầy bộ nhớ trình duyệt */
        const isQuota = e && (e.name === 'QuotaExceededError' || e.code === 22);
        const message = isQuota
            ? '❌ Bộ nhớ trình duyệt đã đầy — có thể do ảnh nhúng quá lớn. Hãy dùng URL ảnh hoặc xuất JSON.'
            : '❌ Không lưu được dự án: ' + e.message;
        if (!showStatus) throw new Error(message, { cause: e });
        showToast(message);
        return false;
    }
}

/**
 * Mở dự án đã lưu trong trình duyệt.
 */
function loadProjectFromStorage() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
        showToast('⚠️ Chưa có dự án nào được lưu trong trình duyệt.');
        return;
    }
    try {
        deserializeProject(JSON.parse(raw));
        showToast('📂 Đã mở dự án đã lưu.');
    } catch (e) {
        showToast('❌ Dữ liệu dự án bị lỗi: ' + e.message);
    }
}

/**
 * Xuất dự án ra tệp JSON để người dùng tải về.
 */
function exportProjectToFile() {
    const data = JSON.stringify(serializeProject(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = (DOM.projectTitle.value || 'quiz') + '.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast('📤 Đã xuất tệp JSON.');
}

/**
 * Mở hộp thoại chọn tệp để nhập dự án.
 */
function openImportDialog() {
    const input = document.getElementById('import-file-input');
    input.value = '';
    input.click();
}

/**
 * Đọc tệp JSON do người dùng chọn và nạp vào trình xây dựng.
 * @param {File} file - tệp được chọn
 */
function importStandaloneQuiz(project) {
    if (deserializeProject(project)) showToast('📥 Đã nhập dự án từ tệp.');
}

async function handleImportFile(file) {
    try {
        const menu = isMobileView() ? '⋯' : 'Tệp';
        if (file.name.toLowerCase().endsWith('.zip')) {
            showToast('📂 Để nhập bản sao lưu ZIP, hãy chọn ' + menu + ' → Sao lưu / Nhập dữ liệu.');
            return;
        }
        const project = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
        if (identifyQuizImport(project) === 'ghostBackup') {
            showToast('📂 Đây là bản sao lưu Ghost Arena. Hãy chọn ' + menu + ' → Sao lưu / Nhập dữ liệu.');
            return;
        }
        importStandaloneQuiz(project);
    } catch (e) {
        showToast('❌ Không thể nhập dự án: ' + e.message);
    }
}

/**
 * Vẽ danh sách câu hỏi ở tab "Câu hỏi".
 */
function renderQuestionList() {
    const list = document.getElementById('question-list');
    if (!list) return;

    if (blocks.length === 0) {
        list.innerHTML = '<div class="question-list-empty">Chưa có câu hỏi nào trong dự án.</div>';
        return;
    }

    list.innerHTML = '';

    blocks.forEach(function (block, i) {
        const meta = BLOCK_TYPES[block.type];
        const item = htmlToElement(
            '<div class="question-item" data-block-id="' + escapeHtml(block.id) + '">'
            // Nút xoá nhanh ở góc trên bên trái (bản 2.7)
            + '<button type="button" class="qi-delete-btn" data-action="delete-question"'
            + ' title="Xoá câu hỏi này" aria-label="Xoá câu hỏi này">×</button>'
            + '<div class="qi-title">' + (i + 1) + '. ' + escapeHtml(block.data.question || 'Chưa có nội dung') + '</div>'
            + '<div class="qi-meta">' + meta.icon + ' ' + escapeHtml(meta.label)
            + ' · ⏱️ ' + block.data.timeLimit + 's · ⭐ ' + block.data.score + 'đ</div>'
            + '</div>'
        );
        item.style.animationDelay = (i * 0.05) + 's';

        // Bấm vào mục => cuộn tới khối tương ứng trong vùng làm việc
        item.addEventListener('click', function (e) {
            // Bấm nút "x" ⇒ xoá câu hỏi, KHÔNG cuộn tới khối
            if (e.target.closest('[data-action="delete-question"]')) return;

            DOM.workspace.scrollTo({
                left: block.x * currentScale - DOM.workspace.clientWidth / 2,
                top: block.y * currentScale - 60,
                behavior: 'smooth'
            });
            block.el.classList.add('anim-pulse');
            setTimeout(function () { block.el.classList.remove('anim-pulse'); }, 1900);
        });

        // Nút "x" => xoá câu hỏi khỏi danh sách và khỏi vùng làm việc
        const delBtn = item.querySelector('[data-action="delete-question"]');
        if (delBtn) {
            delBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                removeBlock(block);
                showToast('🗑️ Đã xoá câu hỏi "' +
                    escapeHtml(block.data.question || 'Chưa có nội dung') + '".');
            });
        }

        list.appendChild(item);
    });
}


/**
 * Đồng bộ giao diện với các tuỳ chọn trong menu Setting.
 */
function syncSettingsUI() {
    document.querySelectorAll('.symbol-default').forEach(select => { select.value = settings.symbolSubject; });
    const timerChk = document.getElementById('setting-timer');
    const shuffleChk = document.getElementById('setting-shuffle');
    const instantChk = document.getElementById('setting-instant-score');
    const fxChk = document.getElementById('setting-fx');
    if (timerChk) timerChk.checked = settings.useTimer;
    if (shuffleChk) shuffleChk.checked = settings.shuffle;
    if (instantChk) instantChk.checked = settings.instantScore;
    if (fxChk) fxChk.checked = settings.fx !== false;

    // Bản 2.9: người chơi giả
    const botsChk = document.getElementById('setting-bots');
    const botCountSel = document.getElementById('setting-bot-count');
    const botLevelSel = document.getElementById('setting-bot-level');
    if (botsChk) botsChk.checked = settings.bots !== false;
    if (botCountSel) {
        botCountSel.value = String(settings.botCount || 4);
        botCountSel.disabled = settings.bots === false;
    }
    if (botLevelSel) {
        botLevelSel.value = settings.botLevel || 'mixed';
        botLevelSel.disabled = settings.bots === false;
    }
    const ghostModeSel = document.getElementById('setting-ghost-mode');
    if (ghostModeSel) {
        ghostModeSel.value = settings.ghostMode === 'replay' ? 'replay' : 'mix';
        ghostModeSel.disabled = settings.bots === false;
    }
    const mobileBots = document.querySelector('.mobile-menu-item[data-action="toggle-bots"]');
    if (mobileBots) {
        mobileBots.textContent = '👻 Ghost Arena: ' + (settings.bots !== false ? 'Đang bật' : 'Đang tắt');
    }
}

// Chạy khởi tạo khi DOM đã sẵn sàng
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

