(() => {
  "use strict";

  const BANK_DATA = window.SEWING_EXAM_DATA || { meta: {}, questions: [] };
  const QUESTIONS = Array.isArray(BANK_DATA.questions) ? BANK_DATA.questions : [];

  let ctx = null;
  let multiDraft = {}; // { [qId]: Set<string> }
  let mockSession = null; // { active, submitted, questions, answers, onlyWrong, remainingSec, totalSec, startedAtMs, timerId }

  function ensureSewingContainers() {
    const state = ctx.getState();
    if (!state.sewing || typeof state.sewing !== "object") {
      state.sewing = {
        answers: {},
        wrongIds: [],
        bookmarks: [],
        examHistory: [],
        syncMeta: { schemaVersion: 2, resetAt: 0, answerTombstones: {}, wrongMeta: {}, bookmarkMeta: {} }
      };
    }
    if (!state.sewing.syncMeta || typeof state.sewing.syncMeta !== "object") {
      state.sewing.syncMeta = { schemaVersion: 2, resetAt: 0, answerTombstones: {}, wrongMeta: {}, bookmarkMeta: {} };
    }
    if (!state.sewing.syncMeta.answerTombstones) state.sewing.syncMeta.answerTombstones = {};
    if (!state.sewing.syncMeta.wrongMeta) state.sewing.syncMeta.wrongMeta = {};
    if (!state.sewing.syncMeta.bookmarkMeta) state.sewing.syncMeta.bookmarkMeta = {};
    if (!Array.isArray(state.sewing.wrongIds)) state.sewing.wrongIds = [];
    if (!Array.isArray(state.sewing.bookmarks)) state.sewing.bookmarks = [];
    if (!Array.isArray(state.sewing.examHistory)) state.sewing.examHistory = [];
    if (!state.sewing.answers || typeof state.sewing.answers !== "object") state.sewing.answers = {};

    if (!state.sewingUi || typeof state.sewingUi !== "object") {
      state.sewingUi = {
        mode: "practice",
        currentPos: 0,
        filters: { type: "ALL", status: "ALL", dedup: false, search: "" }
      };
    }
    if (!state.sewingUi.filters || typeof state.sewingUi.filters !== "object") {
      state.sewingUi.filters = { type: "ALL", status: "ALL", dedup: false, search: "" };
    }
    return { sew: state.sewing, ui: state.sewingUi };
  }

  function escapeHtml(value) {
    return ctx.escapeHtml(value);
  }

  function normalizeChoice(q, raw) {
    if (q.type === "多选题") {
      return Array.from(new Set(String(raw || "").toUpperCase().replace(/[^A-Z]/g, "").split(""))).sort().join("");
    }
    return String(raw || "").trim();
  }

  function optionValueForCompare(q, opt) {
    if (q.type === "判断题") return String(opt.text || "").trim();
    return String(opt.label || "").trim().toUpperCase();
  }

  function isCorrectChoice(q, choice) {
    if (!choice) return false;
    if (q.type === "多选题") {
      return normalizeChoice(q, choice) === normalizeChoice(q, q.correctAnswer);
    }
    if (q.type === "判断题") {
      if (choice === "A") return q.correctAnswer === "正确";
      if (choice === "B") return q.correctAnswer === "错误";
      return choice === q.correctAnswer;
    }
    return String(choice).toUpperCase() === String(q.correctAnswer).toUpperCase();
  }

  function setSewingWrongFlag(sew, qId, active, now = Date.now()) {
    sew.syncMeta.wrongMeta[qId] = { active: Boolean(active), updatedAt: now };
    sew.wrongIds = Object.keys(sew.syncMeta.wrongMeta).filter((id) => sew.syncMeta.wrongMeta[id].active);
  }

  function setSewingBookmarkFlag(sew, qId, active, now = Date.now()) {
    sew.syncMeta.bookmarkMeta[qId] = { active: Boolean(active), updatedAt: now };
    sew.bookmarks = Object.keys(sew.syncMeta.bookmarkMeta).filter((id) => sew.syncMeta.bookmarkMeta[id].active);
  }

  function recordSewingAnswer(q, choice) {
    const { sew } = ensureSewingContainers();
    const now = Date.now();
    const qId = String(q.index);
    const ok = isCorrectChoice(q, choice);
    sew.answers[qId] = { choice, isCorrect: ok, updatedAt: now };
    delete sew.syncMeta.answerTombstones[qId];
    setSewingWrongFlag(sew, qId, !ok, now);
    ctx.saveState();
    render();
  }

  function clearSewingAnswer(q) {
    const { sew } = ensureSewingContainers();
    const now = Date.now();
    const qId = String(q.index);
    delete sew.answers[qId];
    delete multiDraft[qId];
    sew.syncMeta.answerTombstones[qId] = now;
    ctx.saveState();
    render();
  }

  function toggleSewingBookmark(q) {
    const { sew } = ensureSewingContainers();
    const qId = String(q.index);
    const active = !sew.bookmarks.includes(qId);
    setSewingBookmarkFlag(sew, qId, active, Date.now());
    ctx.saveState();
    render();
  }

  function importPlatformHistory() {
    const { sew } = ensureSewingContainers();
    const now = Date.now();
    let count = 0;
    for (const q of QUESTIONS) {
      if (q.platformMyAnswer && q.platformMyAnswer !== "未作答") {
        const qId = String(q.index);
        const ok = isCorrectChoice(q, q.platformMyAnswer);
        sew.answers[qId] = { choice: q.platformMyAnswer, isCorrect: ok, updatedAt: now };
        delete sew.syncMeta.answerTombstones[qId];
        setSewingWrongFlag(sew, qId, !ok, now);
        count += 1;
      }
    }
    ctx.saveState({ immediate: true });
    render();
    alert(`已导入你在原平台的 ${count} 道答题记录（含 ${sew.wrongIds.length} 道错题），如已登录 GitHub 将自动同步至云端。`);
  }

  function resetSewingProgress() {
    if (!confirm("确定清空【缝纫工五级 5.14】的全部刷题记录、错题本、收藏夹与模考历史吗？（不会影响 Python 08074 记录）")) {
      return;
    }
    const { sew, ui } = ensureSewingContainers();
    const now = Date.now();
    sew.answers = {};
    sew.wrongIds = [];
    sew.bookmarks = [];
    sew.examHistory = [];
    sew.syncMeta = {
      schemaVersion: 2,
      resetAt: now,
      answerTombstones: {},
      wrongMeta: {},
      bookmarkMeta: {}
    };
    multiDraft = {};
    ui.currentPos = 0;
    ctx.saveState({ immediate: true });
    render();
  }

  function getFilteredQuestions() {
    const { sew, ui } = ensureSewingContainers();
    if (ui.mode === "mock" && mockSession && mockSession.questions) {
      if (mockSession.submitted && mockSession.onlyWrong) {
        return mockSession.questions.filter((q) => !isCorrectChoice(q, mockSession.answers[String(q.index)]));
      }
      return mockSession.questions;
    }

    const kw = (ui.filters.search || "").trim().toLowerCase();
    const wrongSet = new Set(sew.wrongIds);
    const favSet = new Set(sew.bookmarks);
    return QUESTIONS.filter((q) => {
      const qId = String(q.index);
      if (ui.mode === "wrong" && !wrongSet.has(qId)) return false;
      if (ui.mode === "fav" && !favSet.has(qId)) return false;
      if (ui.filters.type !== "ALL" && q.type !== ui.filters.type) return false;
      if (ui.filters.dedup && q.isDuplicateStem) return false;
      const rec = sew.answers[qId];
      if (ui.filters.status === "UNANSWERED" && rec) return false;
      if (ui.filters.status === "WRONG" && !wrongSet.has(qId)) return false;
      if (ui.filters.status === "RIGHT" && (!rec || !rec.isCorrect)) return false;
      if (kw) {
        if (/^\d+$/.test(kw) && qId === kw) return true;
        const hay = `${q.index} ${q.stem} ${(q.options || []).map((o) => o.text).join(" ")}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function stopMockTimer() {
    if (mockSession && mockSession.timerId) {
      clearInterval(mockSession.timerId);
      mockSession.timerId = null;
    }
  }

  function formatTimer(sec) {
    const s = Math.max(0, sec);
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function startMockExam() {
    const nSingle = Math.max(0, Math.min(197, Number(document.getElementById("sew-mock-single")?.value) || 0));
    const nMulti = Math.max(0, Math.min(72, Number(document.getElementById("sew-mock-multi")?.value) || 0));
    const nJudge = Math.max(0, Math.min(375, Number(document.getElementById("sew-mock-judge")?.value) || 0));
    const mins = Math.max(0, Number(document.getElementById("sew-mock-mins")?.value) || 0);
    const dedup = Boolean(document.getElementById("sew-mock-dedup")?.checked);

    const pool = (t) => QUESTIONS.filter((q) => q.type === t && (!dedup || !q.isDuplicateStem));
    const picked = [
      ...shuffle(pool("单选题")).slice(0, nSingle),
      ...shuffle(pool("多选题")).slice(0, nMulti),
      ...shuffle(pool("判断题")).slice(0, nJudge)
    ];
    if (!picked.length) {
      alert("请至少选择 1 道题开始模拟考试。");
      return;
    }

    stopMockTimer();
    const totalSec = mins > 0 ? mins * 60 : null;
    mockSession = {
      active: true,
      submitted: false,
      questions: picked,
      answers: {},
      onlyWrong: false,
      totalSec,
      remainingSec: totalSec,
      startedAtMs: Date.now(),
      timerId: null
    };
    if (totalSec !== null) {
      mockSession.timerId = setInterval(() => {
        if (!mockSession || mockSession.submitted) return;
        mockSession.remainingSec -= 1;
        const timerEl = document.getElementById("sew-mock-timer");
        if (timerEl) {
          timerEl.textContent = `剩余 ${formatTimer(mockSession.remainingSec)}`;
          timerEl.classList.toggle("urgent", mockSession.remainingSec <= 300);
        }
        if (mockSession.remainingSec <= 0) {
          submitMockExam();
        }
      }, 1000);
    }

    const { ui } = ensureSewingContainers();
    ui.currentPos = 0;
    ctx.saveState({ sync: false });
    render();
  }

  function submitMockExam() {
    if (!mockSession || mockSession.submitted) return;
    stopMockTimer();
    mockSession.submitted = true;
    const { sew, ui } = ensureSewingContainers();
    const now = Date.now();
    let rightCount = 0;

    for (const q of mockSession.questions) {
      const qId = String(q.index);
      const ans = mockSession.answers[qId];
      const ok = isCorrectChoice(q, ans);
      if (ok) {
        rightCount += 1;
      } else {
        setSewingWrongFlag(sew, qId, true, now);
      }
    }

    const total = mockSession.questions.length;
    const score = Math.round((rightCount / Math.max(total, 1)) * 100);
    const usedSec = Math.max(1, Math.round((now - (mockSession.startedAtMs || now)) / 1000));
    sew.examHistory = [
      {
        id: `exam_${now}`,
        total,
        right: rightCount,
        score,
        durationUsedSec: usedSec,
        updatedAt: now
      },
      ...sew.examHistory
    ].slice(0, 30);

    ui.currentPos = 0;
    ctx.saveState({ immediate: true });
    render();
  }

  function renderMockPanel(sew) {
    if (!mockSession || !mockSession.active) {
      const historyHtml = sew.examHistory.length > 0
        ? `
          <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border);">
            <strong style="font-size:13px;">最近模拟考记录（云端同步）</strong>
            <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:8px;">
              ${sew.examHistory.slice(0, 6).map((h) => `
                <span class="tag ${h.score >= 60 ? "tag-green" : "tag-red"}">
                  ${h.score}分（${h.right}/${h.total}）· ${Math.max(1, Math.round((h.durationUsedSec || 0) / 60))}分钟
                </span>
              `).join("")}
            </div>
          </div>
        `
        : "";

      return `
        <div class="card" style="margin-bottom:16px;">
          <h3 style="margin:0 0 6px;">缝纫工五级 · 自定义随机模拟考试</h3>
          <p class="muted" style="margin:0 0 12px;">从 644 题库中按题型随机抽题组卷，交卷自动判分并同步错题到错题本。</p>
          <div class="sew-mock-grid">
            <div class="filter-group" style="flex-direction:column; align-items:stretch;">
              <label for="sew-mock-single">单选题（最多 197）</label>
              <input id="sew-mock-single" type="number" min="0" max="197" value="40" />
            </div>
            <div class="filter-group" style="flex-direction:column; align-items:stretch;">
              <label for="sew-mock-multi">多选题（最多 72）</label>
              <input id="sew-mock-multi" type="number" min="0" max="72" value="20" />
            </div>
            <div class="filter-group" style="flex-direction:column; align-items:stretch;">
              <label for="sew-mock-judge">判断题（最多 375）</label>
              <input id="sew-mock-judge" type="number" min="0" max="375" value="40" />
            </div>
            <div class="filter-group" style="flex-direction:column; align-items:stretch;">
              <label for="sew-mock-mins">限时（分钟，0=不限时）</label>
              <input id="sew-mock-mins" type="number" min="0" max="180" value="60" />
            </div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:12px; align-items:center; margin-top:14px;">
            <button id="sew-btn-start-mock" class="btn btn-primary" type="button">开始模拟考试（默认 100 题）</button>
            <label style="font-size:13px; display:inline-flex; align-items:center; gap:5px; cursor:pointer;">
              <input id="sew-mock-dedup" type="checkbox" checked /> 抽题时跳过重复题干
            </label>
          </div>
          ${historyHtml}
        </div>
      `;
    }

    const total = mockSession.questions.length;
    const answeredCount = mockSession.questions.filter((q) => Boolean(mockSession.answers[String(q.index)])).length;
    if (!mockSession.submitted) {
      const timerText = mockSession.remainingSec === null ? "不限时" : `剩余 ${formatTimer(mockSession.remainingSec)}`;
      return `
        <div class="exam-sticky-bar">
          <div>
            <strong>缝纫模拟考试进行中</strong>
            <span class="muted" style="margin-left:10px;">已答 ${answeredCount} / ${total} 题</span>
          </div>
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <span id="sew-mock-timer" class="timer-box ${mockSession.remainingSec !== null && mockSession.remainingSec <= 300 ? "urgent" : ""}">${timerText}</span>
            <button id="sew-btn-submit-mock" class="btn btn-success btn-sm" type="button">交卷评分</button>
            <button id="sew-btn-quit-mock" class="btn btn-secondary btn-sm" type="button">放弃本次</button>
          </div>
        </div>
      `;
    }

    const right = mockSession.questions.filter((q) => isCorrectChoice(q, mockSession.answers[String(q.index)])).length;
    const score = Math.round((right / Math.max(total, 1)) * 100);
    return `
      <div class="card" style="margin-bottom:16px;">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
          <div>
            <strong style="font-size:18px;">模考成绩：${score} 分（答对 ${right} / ${total} 题）</strong>
            <span class="muted" style="margin-left:10px;">错题已自动收录进「错题本」并触发云同步</span>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button id="sew-btn-mock-only-wrong" class="btn ${mockSession.onlyWrong ? "btn-primary" : "btn-secondary"} btn-sm" type="button">
              ${mockSession.onlyWrong ? "查看全部模考题" : `只看本次错题 (${total - right})`}
            </button>
            <button id="sew-btn-new-mock" class="btn btn-primary btn-sm" type="button">重新组卷</button>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    const container = document.getElementById("view-sewing");
    if (!container || !ctx) return;
    const { sew, ui } = ensureSewingContainers();

    const doneIds = Object.keys(sew.answers);
    const okCount = doneIds.filter((id) => sew.answers[id]?.isCorrect).length;
    const rate = doneIds.length ? Math.round((okCount / doneIds.length) * 100) : 0;
    const list = getFilteredQuestions();

    if (ui.currentPos >= list.length) ui.currentPos = Math.max(0, list.length - 1);
    if (ui.currentPos < 0) ui.currentPos = 0;

    const isMock = ui.mode === "mock";
    const isStudy = ui.mode === "study";

    const headerHtml = `
      <div class="card hero-card sew-hero">
        <div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <span class="tag tag-blue">2026.12.19 海珠区缝纫工五级</span>
            <span class="tag tag-green">共 644 题（单选 197 · 多选 72 · 判断 375）</span>
            <span class="tag tag-violet">支持 GitHub 云同步</span>
          </div>
          <h2 style="margin:0 0 4px;">缝纫工五级 5.14 · 题库刷题子站</h2>
          <p class="muted" style="margin:0;">作答、错题本、收藏夹与模拟考历史自动与你的 08074 Python 存档一同同步至同一私有 Gist。</p>
        </div>
        <div class="hero-actions">
          <button id="sew-btn-back-main" class="btn btn-secondary btn-sm" type="button">← 返回 Python 08074</button>
          <button id="sew-btn-import-platform" class="btn btn-primary btn-sm" type="button">导入原平台 257 题记录</button>
          <button id="sew-btn-reset" class="btn btn-ghost btn-sm" type="button" style="color:var(--danger);">清空缝纫记录</button>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-tile">
          <div class="stat-label">当前列表</div>
          <div class="stat-value">${list.length}</div>
          <div class="stat-sub">全库 ${QUESTIONS.length} 题（去重 624 题）</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">已刷题数</div>
          <div class="stat-value">${doneIds.length} / ${QUESTIONS.length}</div>
          <div class="stat-sub">覆盖率 ${Math.round((doneIds.length / Math.max(QUESTIONS.length, 1)) * 100)}%</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">累计答对</div>
          <div class="stat-value" style="color:var(--success);">${okCount}</div>
          <div class="stat-sub">正确率 ${rate}%</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">缝纫错题本</div>
          <div class="stat-value" style="color:var(--danger);">${sew.wrongIds.length}</div>
          <div class="stat-sub">已收藏 ${sew.bookmarks.length} 题</div>
        </div>
      </div>

      <div class="subtabs" role="tablist">
        <button class="nav-btn ${ui.mode === "practice" ? "active" : ""}" data-sew-mode="practice" type="button">顺序刷题</button>
        <button class="nav-btn ${ui.mode === "study" ? "active" : ""}" data-sew-mode="study" type="button">背题模式</button>
        <button class="nav-btn ${ui.mode === "wrong" ? "active" : ""}" data-sew-mode="wrong" type="button">错题本 <span class="pill-count ${sew.wrongIds.length ? "" : "hidden"}">${sew.wrongIds.length}</span></button>
        <button class="nav-btn ${ui.mode === "fav" ? "active" : ""}" data-sew-mode="fav" type="button">收藏夹 (${sew.bookmarks.length})</button>
        <button class="nav-btn ${ui.mode === "mock" ? "active" : ""}" data-sew-mode="mock" type="button">随机模拟考</button>
      </div>
    `;

    const filterHtml = isMock ? "" : `
      <div class="card filter-bar">
        <div class="filter-group">
          <label for="sew-filter-type">题型</label>
          <select id="sew-filter-type">
            <option value="ALL" ${ui.filters.type === "ALL" ? "selected" : ""}>全部题型 (644)</option>
            <option value="单选题" ${ui.filters.type === "单选题" ? "selected" : ""}>单选题 (197)</option>
            <option value="多选题" ${ui.filters.type === "多选题" ? "selected" : ""}>多选题 (72)</option>
            <option value="判断题" ${ui.filters.type === "判断题" ? "selected" : ""}>判断题 (375)</option>
          </select>
        </div>
        <div class="filter-group">
          <label for="sew-filter-status">状态</label>
          <select id="sew-filter-status">
            <option value="ALL" ${ui.filters.status === "ALL" ? "selected" : ""}>全部状态</option>
            <option value="UNANSWERED" ${ui.filters.status === "UNANSWERED" ? "selected" : ""}>仅未做</option>
            <option value="WRONG" ${ui.filters.status === "WRONG" ? "selected" : ""}>错题</option>
            <option value="RIGHT" ${ui.filters.status === "RIGHT" ? "selected" : ""}>已答对</option>
          </select>
        </div>
        <label style="display:inline-flex; align-items:center; gap:5px; font-size:13px; cursor:pointer;">
          <input id="sew-filter-dedup" type="checkbox" ${ui.filters.dedup ? "checked" : ""} /> 隐藏重复题干 (624题)
        </label>
        <input id="sew-filter-search" type="search" value="${escapeHtml(ui.filters.search || "")}" placeholder="搜索题号(如 88)或关键词(熨烫、粘合衬、劳动法)..." style="flex:1; min-width:170px;" />
      </div>
    `;

    const mockHtml = isMock ? renderMockPanel(sew) : "";

    let mainWorkspaceHtml = "";
    if (isMock && (!mockSession || !mockSession.active)) {
      mainWorkspaceHtml = "";
    } else if (!list.length) {
      mainWorkspaceHtml = `
        <div class="card" style="text-align:center; padding:36px 20px;">
          <h3 style="margin-top:0;">当前筛选条件下暂无题目</h3>
          <p class="muted">可以重置筛选条件、切换题型，或切回「顺序刷题」。</p>
          <button id="sew-btn-clear-filters" class="btn btn-primary" type="button">重置筛选条件</button>
        </div>
      `;
    } else {
      const q = list[ui.currentPos];
      const qId = String(q.index);
      const isFav = sew.bookmarks.includes(qId);
      const rec = isMock
        ? (mockSession.answers[qId]
          ? { choice: mockSession.answers[qId], isCorrect: isCorrectChoice(q, mockSession.answers[qId]) }
          : null)
        : (sew.answers[qId] || null);
      const reveal = isStudy || (isMock ? mockSession.submitted : Boolean(rec));
      const draftSet = multiDraft[qId] || new Set((rec && q.type === "多选题" ? String(rec.choice || "").split("") : []));

      const optionsHtml = (q.options || []).map((opt) => {
        const val = optionValueForCompare(q, opt);
        let cls = "option-btn";
        if (reveal) {
          const correctHit = q.type === "多选题"
            ? String(q.correctAnswer).includes(opt.label)
            : (q.type === "判断题" ? q.correctAnswer === opt.text : q.correctAnswer === opt.label);
          const userHit = rec
            ? (q.type === "多选题"
              ? String(rec.choice || "").includes(opt.label)
              : (q.type === "判断题" ? (rec.choice === opt.text || rec.choice === opt.label) : rec.choice === opt.label))
            : false;
          if (correctHit) cls += " correct";
          else if (userHit) cls += " wrong";
        } else if (isMock && rec) {
          const picked = q.type === "多选题" ? draftSet.has(opt.label) : (rec.choice === val);
          if (picked) cls += " selected";
        } else if (q.type === "多选题" && draftSet.has(opt.label)) {
          cls += " selected";
        }
        return `
          <button class="${cls}" type="button" data-sew-opt-label="${escapeHtml(opt.label)}" data-sew-opt-val="${escapeHtml(val)}">
            <strong>${escapeHtml(opt.label)}.</strong> ${escapeHtml(opt.text)}
          </button>
        `;
      }).join("");

      const multiActionHtml = (q.type === "多选题" && !reveal && !(isMock && mockSession.submitted))
        ? `
          <div style="margin-top:12px; display:flex; gap:10px; align-items:center;">
            <button id="sew-btn-submit-multi" class="btn btn-primary" type="button">
              ${isMock ? "确认本题多选" : "提交多选答案"}
            </button>
            <span class="muted">已选：${Array.from(draftSet).sort().join("") || "无"}</span>
          </div>
        `
        : "";

      let answerBoxHtml = "";
      if (reveal) {
        let boxCls = "explanation-box";
        let title = `正确答案：${escapeHtml(q.correctAnswer)}`;
        if (rec) {
          boxCls += rec.isCorrect ? " correct-box" : " wrong-box";
          title = rec.isCorrect
            ? `回答正确！正确答案：${escapeHtml(q.correctAnswer)}`
            : `回答有误 · 你的答案：${escapeHtml(rec.choice)} ｜ 正确答案：${escapeHtml(q.correctAnswer)}`;
        }
        const origHint = q.platformMyAnswer && q.platformMyAnswer !== "未作答"
          ? `<div class="muted" style="font-size:12.5px; margin-top:4px;">原平台记录：${escapeHtml(q.platformMyAnswer)}（${q.platformMyAnswer === q.correctAnswer ? "原正确" : "原答错"}）</div>`
          : "";
        const expl = q.explanation && q.explanation !== "暂无解析"
          ? `<div style="margin-top:6px;">解析：${escapeHtml(q.explanation)}</div>`
          : "";
        answerBoxHtml = `<div class="${boxCls}"><strong>${title}</strong>${origHint}${expl}</div>`;
      }

      const redoBtn = (!isMock && !isStudy && rec)
        ? `<button id="sew-btn-redo-one" class="btn btn-secondary btn-sm" type="button">重做本题</button>`
        : "";

      const paletteHtml = list.map((item, pos) => {
        const itemId = String(item.index);
        let cls = "";
        if (isMock && mockSession) {
          const ans = mockSession.answers[itemId];
          if (mockSession.submitted) cls = isCorrectChoice(item, ans) ? "done-correct" : "done-wrong";
          else if (ans) cls = "exam-answered";
        } else {
          const itemRec = sew.answers[itemId];
          if (itemRec) cls = itemRec.isCorrect ? "done-correct" : "done-wrong";
        }
        const curCls = pos === ui.currentPos ? "current" : "";
        const flagCls = sew.bookmarks.includes(itemId) ? "flagged" : "";
        return `<button class="palette-btn ${cls} ${curCls} ${flagCls}" data-sew-jump="${pos}" type="button">${item.index}</button>`;
      }).join("");

      mainWorkspaceHtml = `
        <div class="workspace-split">
          <div class="card">
            <div class="q-header">
              <div class="q-badges">
                <span class="tag tag-slate">第 ${q.index} / ${QUESTIONS.length} 题（当前 ${ui.currentPos + 1}/${list.length}）</span>
                <span class="tag tag-blue">${escapeHtml(q.type)}</span>
                ${q.isDuplicateStem ? `<span class="tag tag-amber">题库重复题干</span>` : ""}
              </div>
              <div style="display:flex; gap:8px;">
                ${redoBtn}
                <button id="sew-btn-toggle-fav" class="btn btn-sm ${isFav ? "btn-primary" : "btn-secondary"}" type="button">
                  ${isFav ? "★ 已收藏" : "☆ 收藏"}
                </button>
              </div>
            </div>

            <div class="q-prompt">${escapeHtml(q.stem)}</div>
            <div class="options-list">${optionsHtml}</div>
            ${multiActionHtml}
            ${answerBoxHtml}

            <div class="q-footer-nav">
              <div style="display:flex; gap:8px;">
                <button id="sew-btn-prev" class="btn btn-secondary" type="button" ${ui.currentPos === 0 ? "disabled" : ""}>← 上一题</button>
                <button id="sew-btn-next" class="btn btn-primary" type="button" ${ui.currentPos >= list.length - 1 ? "disabled" : ""}>下一题 →</button>
              </div>
              ${isMock ? "" : `
                <button id="sew-btn-quick-mode" class="btn btn-ghost btn-sm" type="button">
                  ${ui.mode === "study" ? "切回刷题模式" : "切到背题模式"}
                </button>
              `}
            </div>
            <div class="muted" style="font-size:12px; margin-top:10px;">
              快捷键：←/→ 切题 ｜ A-D 或 1-4 选答案 ｜ Enter 提交或下一题 ｜ S 收藏 ｜ M 切换背题模式
            </div>
          </div>

          <aside class="card q-palette-card">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong>答题卡 (${ui.currentPos + 1}/${list.length})</strong>
              ${isMock ? "" : `<button id="sew-btn-next-unsolved" class="btn-link" type="button">跳到下一未做</button>`}
            </div>
            <div class="palette-grid">${paletteHtml}</div>
            <div style="display:flex; gap:10px; margin-top:12px; font-size:12px; color:var(--ink-muted); flex-wrap:wrap;">
              <span><span class="tag tag-green">绿</span> 已掌握</span>
              <span><span class="tag tag-red">红</span> 错题</span>
              <span>黄点 已收藏</span>
            </div>
          </aside>
        </div>
      `;
    }

    container.innerHTML = `${headerHtml}${filterHtml}${mockHtml}${mainWorkspaceHtml}`;
    bindEvents(container, list);
  }

  function movePos(delta) {
    const { ui } = ensureSewingContainers();
    const list = getFilteredQuestions();
    const next = ui.currentPos + delta;
    if (next >= 0 && next < list.length) {
      ui.currentPos = next;
      ctx.saveState({ sync: false });
      render();
    }
  }

  function handleOptionClick(q, label, val) {
    const { ui } = ensureSewingContainers();
    const isMock = ui.mode === "mock";
    if (ui.mode === "study" || (isMock && mockSession?.submitted)) return;
    const qId = String(q.index);

    if (!isMock) {
      const { sew } = ensureSewingContainers();
      if (sew.answers[qId]) return;
    }

    if (q.type === "多选题") {
      if (!multiDraft[qId]) multiDraft[qId] = new Set();
      if (multiDraft[qId].has(label)) multiDraft[qId].delete(label);
      else multiDraft[qId].add(label);
      if (isMock && mockSession) {
        const joined = Array.from(multiDraft[qId]).sort().join("");
        if (joined) mockSession.answers[qId] = joined;
        else delete mockSession.answers[qId];
      }
      render();
      return;
    }

    if (isMock && mockSession) {
      mockSession.answers[qId] = val;
      render();
      return;
    }
    recordSewingAnswer(q, val);
  }

  function submitMulti(q) {
    const { ui } = ensureSewingContainers();
    const qId = String(q.index);
    const set = multiDraft[qId];
    if (!set || set.size === 0) {
      alert("请至少选择一个选项");
      return;
    }
    const choice = Array.from(set).sort().join("");
    if (ui.mode === "mock" && mockSession) {
      mockSession.answers[qId] = choice;
      render();
      return;
    }
    recordSewingAnswer(q, choice);
  }

  function bindEvents(container, list) {
    const { sew, ui } = ensureSewingContainers();

    document.getElementById("sew-btn-back-main")?.addEventListener("click", () => ctx.switchBack());
    document.getElementById("sew-btn-import-platform")?.addEventListener("click", importPlatformHistory);
    document.getElementById("sew-btn-reset")?.addEventListener("click", resetSewingProgress);

    container.querySelectorAll("[data-sew-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.mode = btn.dataset.sewMode;
        ui.currentPos = 0;
        ctx.saveState({ sync: false });
        render();
      });
    });

    const syncFilterChange = () => {
      ui.filters.type = document.getElementById("sew-filter-type")?.value || "ALL";
      ui.filters.status = document.getElementById("sew-filter-status")?.value || "ALL";
      ui.filters.dedup = Boolean(document.getElementById("sew-filter-dedup")?.checked);
      ui.filters.search = document.getElementById("sew-filter-search")?.value || "";
      ui.currentPos = 0;
      ctx.saveState({ sync: false });
      render();
    };
    ["sew-filter-type", "sew-filter-status", "sew-filter-dedup"].forEach((id) => {
      document.getElementById(id)?.addEventListener("change", syncFilterChange);
    });
    document.getElementById("sew-filter-search")?.addEventListener("input", (e) => {
      const val = e.target.value;
      const pos = e.target.selectionStart;
      ui.filters.search = val;
      ui.currentPos = 0;
      ctx.saveState({ sync: false });
      render();
      const restored = document.getElementById("sew-filter-search");
      if (restored) {
        restored.focus();
        if (typeof pos === "number") restored.setSelectionRange(pos, pos);
      }
    });

    document.getElementById("sew-btn-clear-filters")?.addEventListener("click", () => {
      ui.filters = { type: "ALL", status: "ALL", dedup: false, search: "" };
      ui.currentPos = 0;
      ctx.saveState({ sync: false });
      render();
    });

    document.getElementById("sew-btn-start-mock")?.addEventListener("click", startMockExam);
    document.getElementById("sew-btn-submit-mock")?.addEventListener("click", submitMockExam);
    document.getElementById("sew-btn-quit-mock")?.addEventListener("click", () => {
      stopMockTimer();
      mockSession = null;
      render();
    });
    document.getElementById("sew-btn-mock-only-wrong")?.addEventListener("click", () => {
      if (!mockSession) return;
      mockSession.onlyWrong = !mockSession.onlyWrong;
      ui.currentPos = 0;
      render();
    });
    document.getElementById("sew-btn-new-mock")?.addEventListener("click", () => {
      mockSession = null;
      render();
    });

    const activeQ = list[ui.currentPos];
    if (activeQ) {
      container.querySelectorAll("[data-sew-opt-label]").forEach((btn) => {
        btn.addEventListener("click", () => {
          handleOptionClick(activeQ, btn.dataset.sewOptLabel, btn.dataset.sewOptVal);
        });
      });
      document.getElementById("sew-btn-submit-multi")?.addEventListener("click", () => submitMulti(activeQ));
      document.getElementById("sew-btn-redo-one")?.addEventListener("click", () => clearSewingAnswer(activeQ));
      document.getElementById("sew-btn-toggle-fav")?.addEventListener("click", () => toggleSewingBookmark(activeQ));
      document.getElementById("sew-btn-prev")?.addEventListener("click", () => movePos(-1));
      document.getElementById("sew-btn-next")?.addEventListener("click", () => movePos(1));
      document.getElementById("sew-btn-quick-mode")?.addEventListener("click", () => {
        ui.mode = ui.mode === "study" ? "practice" : "study";
        ctx.saveState({ sync: false });
        render();
      });
    }

    container.querySelectorAll("[data-sew-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.currentPos = Number(btn.dataset.sewJump) || 0;
        ctx.saveState({ sync: false });
        render();
      });
    });

    document.getElementById("sew-btn-next-unsolved")?.addEventListener("click", () => {
      const nextPos = list.findIndex((item, pos) => pos > ui.currentPos && !sew.answers[String(item.index)]);
      const fallbackPos = nextPos >= 0 ? nextPos : list.findIndex((item) => !sew.answers[String(item.index)]);
      if (fallbackPos >= 0) {
        ui.currentPos = fallbackPos;
        ctx.saveState({ sync: false });
        render();
      }
    });
  }

  function handleKeydown(e) {
    if (!ctx || !ctx.isActiveView()) return;
    if (document.querySelector("dialog[open]")) return;
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.key === "ArrowLeft") {
      e.preventDefault();
      movePos(-1);
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      movePos(1);
      return;
    }

    const { ui } = ensureSewingContainers();
    const list = getFilteredQuestions();
    const q = list[ui.currentPos];
    if (!q) return;

    if (e.key.toLowerCase() === "s") {
      toggleSewingBookmark(q);
      return;
    }
    if (e.key.toLowerCase() === "m" && ui.mode !== "mock") {
      ui.mode = ui.mode === "study" ? "practice" : "study";
      ctx.saveState({ sync: false });
      render();
      return;
    }

    const keyMap = { "1": "A", "2": "B", "3": "C", "4": "D", a: "A", b: "B", c: "C", d: "D" };
    const mapped = keyMap[e.key.toLowerCase()];
    if (mapped) {
      const btn = document.querySelector(`[data-sew-opt-label="${mapped}"]`);
      if (btn) btn.click();
      return;
    }
    if (e.key === "Enter") {
      const submitBtn = document.getElementById("sew-btn-submit-multi");
      if (submitBtn) submitBtn.click();
      else movePos(1);
    }
  }

  function init(bridge) {
    ctx = bridge;
    document.addEventListener("keydown", handleKeydown);
  }

  function getStats() {
    if (!ctx) return { total: QUESTIONS.length, done: 0, wrong: 0 };
    const { sew } = ensureSewingContainers();
    return {
      total: QUESTIONS.length,
      done: Object.keys(sew.answers || {}).length,
      wrong: (sew.wrongIds || []).length
    };
  }

  window.SewingSubpage = {
    init,
    render,
    getStats
  };
})();
