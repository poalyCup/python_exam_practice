(() => {
  "use strict";

  const STORAGE_KEY = "eal_py08074_state_v1";
  const SYLLABUS = window.EXAM_SYLLABUS || { meta: {}, chapters: [], cheatsheets: {} };
  const QUESTIONS = window.EXAM_QUESTIONS || [];

  const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

  const DEFAULT_STATE = {
    answers: {},
    wrongIds: [],
    bookmarks: [],
    examHistory: [],
    activeExam: null,
    filters: {
      chapter: "all",
      type: "all",
      ability: "all",
      sourceGroup: "all",
      mode: "all",
      inSyllabusOnly: true,
      search: ""
    },
    currentPracticeId: null,
    syllabusTab: "chapters",
    syllabusChapter: 1,
    cheatsheetCat: "builtins",
    reviewTab: "wrong",
    reviewChapter: "all",
    lab: {
      presetId: "perfect-numbers",
      code: "",
      stdin: "",
      activeRightTab: "output",
      files: {
        "data.txt": "Hello Python 08074\nGuangDong SelfExam\nno upper case here\nABC_xyz_123\n",
        "scores.csv": "姓名;语文;数学\n张三;85;92\n李四;78;88\n王五;90;95\n"
      },
      updatedAt: 0
    },
    syncMeta: {
      schemaVersion: 2,
      resetAt: 0,
      answerTombstones: {},
      wrongMeta: {},
      bookmarkMeta: {},
      activeExamUpdatedAt: 0,
      activeExamClearedAt: 0
    },
    sewing: window.EALSync && typeof window.EALSync.createDefaultSewingState === "function"
      ? window.EALSync.createDefaultSewingState()
      : {
          answers: {},
          wrongIds: [],
          bookmarks: [],
          examHistory: [],
          syncMeta: { schemaVersion: 2, resetAt: 0, answerTombstones: {}, wrongMeta: {}, bookmarkMeta: {} }
        },
    sewingUi: {
      mode: "practice",
      currentPos: 0,
      filters: { type: "ALL", status: "ALL", dedup: false, search: "" }
    }
  };

  const LAB_PRESETS = [
    {
      id: "perfect-numbers",
      title: "大纲样题 · 1000以内完数个数",
      code: "count = 0\nperfects = []\nfor n in range(2, 1000):\n    s = sum(i for i in range(1, n) if n % i == 0)\n    if s == n:\n        count += 1\n        perfects.append(n)\nprint(\"完数列表:\", perfects)\nprint(\"1000以内完数个数:\", count)\n",
      stdin: ""
    },
    {
      id: "data-txt-upper",
      title: "大纲综合题 · 读取 data.txt 统计大写字母",
      code: "def count_upper(line):\n    return sum(1 for ch in line if 'A' <= ch <= 'Z')\n\nwith open('data.txt', 'r', encoding='utf-8') as f:\n    for idx, line in enumerate(f, 1):\n        print(f\"第{idx}行大写字母个数: {count_upper(line)}\")\n",
      stdin: ""
    },
    {
      id: "rose-numbers",
      title: "第3章 · 四叶玫瑰数（4位自幂数）",
      code: "res = []\nfor n in range(1000, 10000):\n    a = n // 1000\n    b = n // 100 % 10\n    c = n // 10 % 10\n    d = n % 10\n    if a**4 + b**4 + c**4 + d**4 == n:\n        res.append(str(n))\nprint(\";\".join(res))\n",
      stdin: ""
    },
    {
      id: "josephus",
      title: "第4章 · 30人过河约瑟夫环",
      code: "people = list(range(1, 31))\nboarded = []\nidx = 0\nwhile len(people) > 15:\n    idx = (idx + 8) % len(people)\n    boarded.append(people.pop(idx))\nprint(\"上船编号:\", boarded)\nprint(\"留队编号:\", people)\n",
      stdin: ""
    },
    {
      id: "csv-scores",
      title: "第7章 · 读取二维 scores.csv",
      code: "with open('scores.csv', 'r', encoding='utf-8') as f:\n    lines = f.readlines()\nfor line in lines[1:]:\n    parts = line.strip().split(';')\n    if len(parts) == 3:\n        name, c, m = parts[0], int(parts[1]), int(parts[2])\n        print(f\"{name}: 语文={c}, 数学={m}, 总分={c+m}\")\n",
      stdin: ""
    },
    {
      id: "vector-oop",
      title: "第8章 · Vector 运算符重载",
      code: "class Vector:\n    def __init__(self, x, y):\n        self.x, self.y = x, y\n    def __repr__(self):\n        return f\"vector({self.x},{self.y})\"\n    def __sub__(self, other):\n        return Vector(self.x - other.x, self.y - other.y)\n    def __mul__(self, other):\n        return self.x * other.y - other.x * self.y\n\nv1 = Vector(3, 5)\nv2 = Vector(1, 2)\nprint(\"v1 - v2 =\", v1 - v2)\nprint(\"v1 * v2 =\", v1 * v2)\n",
      stdin: ""
    },
    {
      id: "numpy-demo",
      title: "第9章 · NumPy 数组运算与布尔索引",
      code: "import numpy as np\n\nx = np.arange(1, 10)\nx.resize(3, 3)\nprint(\"3x3 数组:\\n\", x)\nprint(\"总和:\", x.sum())\nprint(\"按列求和 axis=0:\", x.sum(axis=0).tolist())\nprint(\"按行求和 axis=1:\", x.sum(axis=1).tolist())\nprint(\"大于5的元素:\", x[x > 5].tolist())\n",
      stdin: ""
    },
    {
      id: "blank",
      title: "空白编程沙盒",
      code: "# 在此自由编写 Python 测试代码\nname = input()\nprint(f\"Hello, {name or 'Python 08074'}!\")\n",
      stdin: "自考加油\n"
    }
  ];

  let state = loadState();
  let currentView = "dashboard";
  let lastMainView = "dashboard";
  let runnerStatus = { online: false, pythonVersion: "", packages: {} };
  let examTimerHandle = null;
  let labOutput = { stdout: "", stderr: "", durationMs: null, hasRun: false };
  let syncController = null;
  let modalFeedback = { text: "", kind: "" };

  function normalizeAppState(raw) {
    if (window.EALSync && typeof window.EALSync.normalizeState === "function") {
      return window.EALSync.normalizeState(raw, DEFAULT_STATE);
    }
    const base = structuredClone(DEFAULT_STATE);
    const parsed = raw && typeof raw === "object" ? raw : {};
    return {
      ...base,
      ...parsed,
      filters: { ...base.filters, ...(parsed.filters || {}) },
      lab: {
        ...base.lab,
        ...(parsed.lab || {}),
        files: { ...base.lab.files, ...((parsed.lab && parsed.lab.files) || {}) }
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = normalizeAppState(DEFAULT_STATE);
        fresh.lab.code = LAB_PRESETS[0].code;
        fresh.lab.stdin = LAB_PRESETS[0].stdin;
        return fresh;
      }
      const parsed = JSON.parse(raw);
      return normalizeAppState(parsed);
    } catch {
      const fresh = normalizeAppState(DEFAULT_STATE);
      fresh.lab.code = LAB_PRESETS[0].code;
      fresh.lab.stdin = LAB_PRESETS[0].stdin;
      return fresh;
    }
  }

  function persistLocalStateOnly() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors cleanly
    }
    updateTopBadges();
  }

  function saveState(options = {}) {
    persistLocalStateOnly();
    if (options.sync !== false && syncController) {
      syncController.markLocalDirty(Boolean(options.immediate));
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInlineCode(text) {
    const escaped = escapeHtml(text);
    return escaped.replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  function abilityTagClass(ability) {
    if (ability === "识记") return "tag-slate";
    if (ability === "领会") return "tag-blue";
    if (ability === "简单应用") return "tag-violet";
    return "tag-amber";
  }

  function normalizeFillInput(val) {
    return String(val ?? "")
      .trim()
      .replace(/，/g, ",")
      .replace(/；/g, ";")
      .replace(/\s*([,+\-*/=<>!&|%[\](){}:])\s*/g, "$1")
      .replace(/\s+/g, " ");
  }

  function checkFillAnswer(blankDef, userValue) {
    const rawUser = String(userValue ?? "").trim();
    if (!rawUser) return false;
    const normUser = normalizeFillInput(rawUser);
    return (blankDef.accepted || []).some((acc) => {
      const accStr = String(acc).trim();
      return rawUser === accStr || normUser === normalizeFillInput(accStr);
    });
  }

  function isObjectiveCorrect(q, record) {
    if (!record) return false;
    return record.status === "correct";
  }

  function getFilteredQuestions() {
    const f = state.filters;
    const searchLower = (f.search || "").trim().toLowerCase();
    return QUESTIONS.filter((q) => {
      if (f.inSyllabusOnly && !q.inSyllabus) return false;
      if (f.chapter !== "all" && q.chapter !== Number(f.chapter)) return false;
      if (f.type !== "all" && q.type !== f.type) return false;
      if (f.ability !== "all" && q.ability !== f.ability) return false;
      if (f.sourceGroup === "book" && String(q.source || "").startsWith("网搜")) return false;
      if (f.sourceGroup === "web" && !String(q.source || "").startsWith("网搜")) return false;
      if (f.mode === "unsolved" && state.answers[q.id]) return false;
      if (f.mode === "wrong" && !state.wrongIds.includes(q.id)) return false;
      if (f.mode === "bookmarked" && !state.bookmarks.includes(q.id)) return false;
      if (searchLower) {
        const hay = `${q.prompt} ${q.code || ""} ${q.explanation || ""}`.toLowerCase();
        if (!hay.includes(searchLower)) return false;
      }
      return true;
    });
  }

  function ensureSyncMeta() {
    if (!state.syncMeta || typeof state.syncMeta !== "object") {
      state.syncMeta = structuredClone(DEFAULT_STATE.syncMeta);
    }
    if (!state.syncMeta.answerTombstones) state.syncMeta.answerTombstones = {};
    if (!state.syncMeta.wrongMeta) state.syncMeta.wrongMeta = {};
    if (!state.syncMeta.bookmarkMeta) state.syncMeta.bookmarkMeta = {};
    return state.syncMeta;
  }

  function setWrongFlag(qId, active, now = Date.now()) {
    const meta = ensureSyncMeta();
    meta.wrongMeta[qId] = { active: Boolean(active), updatedAt: now };
    state.wrongIds = Object.keys(meta.wrongMeta).filter((id) => meta.wrongMeta[id].active);
  }

  function setBookmarkFlag(qId, active, now = Date.now()) {
    const meta = ensureSyncMeta();
    meta.bookmarkMeta[qId] = { active: Boolean(active), updatedAt: now };
    state.bookmarks = Object.keys(meta.bookmarkMeta).filter((id) => meta.bookmarkMeta[id].active);
  }

  function touchActiveExam(now = Date.now()) {
    const meta = ensureSyncMeta();
    meta.activeExamUpdatedAt = now;
    if (state.activeExam) {
      state.activeExam.updatedAt = now;
    }
  }

  function clearActiveExam(now = Date.now()) {
    const meta = ensureSyncMeta();
    state.activeExam = null;
    meta.activeExamClearedAt = now;
  }

  function markLabModified(now = Date.now()) {
    state.lab.updatedAt = now;
  }

  function recordOutcome(qId, status, userAnswer, extra = {}) {
    const now = Date.now();
    const meta = ensureSyncMeta();
    state.answers[qId] = { status, userAnswer, updatedAt: now, ...extra };
    delete meta.answerTombstones[qId];
    if (status === "wrong") {
      setWrongFlag(qId, true, now);
    } else if (status === "correct") {
      setWrongFlag(qId, false, now);
    }
    saveState();
  }

  function clearAnswerOutcome(qId) {
    const now = Date.now();
    const meta = ensureSyncMeta();
    delete state.answers[qId];
    meta.answerTombstones[qId] = now;
    saveState();
  }

  function toggleBookmark(qId) {
    setBookmarkFlag(qId, !state.bookmarks.includes(qId));
    saveState();
  }

  function updateTopBadges() {
    const badge = document.getElementById("nav-wrong-badge");
    if (badge) {
      if (state.wrongIds.length > 0) {
        badge.textContent = String(state.wrongIds.length);
        badge.classList.remove("hidden");
      } else {
        badge.classList.add("hidden");
      }
    }
    const sewBadge = document.getElementById("sewing-fab-badge");
    if (sewBadge && window.SewingSubpage) {
      const sewWrong = window.SewingSubpage.getStats().wrong;
      if (sewWrong > 0) {
        sewBadge.textContent = String(sewWrong);
        sewBadge.classList.remove("hidden");
      } else {
        sewBadge.classList.add("hidden");
      }
    }
  }

  async function detectRunnerHealth() {
    const pill = document.getElementById("runner-status-pill");
    // Yield once so initial DOM paints cleanly before initializing Brython.
    await new Promise((resolve) => setTimeout(resolve, 0));

    const pyStatus = window.StaticPyRunner
      ? window.StaticPyRunner.getStatus()
      : { ok: false, pythonVersion: "", packages: {}, error: "未加载 py_runner.js" };

    runnerStatus = {
      online: Boolean(pyStatus.ok),
      pythonVersion: pyStatus.pythonVersion || "3.13",
      packages: pyStatus.packages || {}
    };

    if (pill) {
      pill.classList.remove("status-checking", "status-online", "status-offline");
      if (runnerStatus.online) {
        pill.classList.add("status-online");
        pill.title = `纯静态内置 Python ${runnerStatus.pythonVersion} 沙盒已就绪（支持标准库、虚拟文件读写与内置 numpy，无需后台服务）`;
        pill.querySelector(".status-label").textContent = `纯静态就绪 · Py ${runnerStatus.pythonVersion}`;
      } else {
        pill.classList.add("status-offline");
        pill.title = pyStatus.error || "浏览器端 Python 引擎初始化失败，请检查 vendor/brython 资源是否完整";
        pill.querySelector(".status-label").textContent = "Python 引擎异常";
      }
    }
  }

  async function apiRunPython(code, stdin, files) {
    if (!window.StaticPyRunner) {
      return {
        ok: false,
        stdout: "",
        stderr: "浏览器内置 Python 运行时未加载，请确认 vendor/brython 与 js/py_runner.js 路径完整。",
        durationMs: 0
      };
    }
    await new Promise((resolve) => setTimeout(resolve, 0));
    return window.StaticPyRunner.runCode(code, stdin || "", files || {});
  }

  async function apiGradePython(code, testCases, defaultFiles = {}) {
    if (!window.StaticPyRunner) {
      return { error: "浏览器内置 Python 运行时未加载，请检查 vendor/brython 资源是否完整。" };
    }
    await new Promise((resolve) => setTimeout(resolve, 0));
    return window.StaticPyRunner.gradeSubmission(code, testCases, defaultFiles || {});
  }

  function switchView(viewName) {
    if (viewName !== "sewing") {
      lastMainView = viewName;
    }
    currentView = viewName;
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      const isTarget = btn.dataset.view === viewName;
      btn.classList.toggle("active", isTarget);
      btn.setAttribute("aria-selected", isTarget ? "true" : "false");
    });
    document.querySelectorAll(".view").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${viewName}`);
    });
    const sewFab = document.getElementById("sewing-fab");
    if (sewFab) {
      const inSewing = viewName === "sewing";
      sewFab.classList.toggle("is-active", inSewing);
      const hint = inSewing ? "返回 Python 08074" : "缝纫工五级 5.14 题库";
      sewFab.title = hint;
      sewFab.setAttribute("aria-label", hint);
    }
    window.scrollTo(0, 0);
    renderCurrentView();
  }

  function renderCurrentView() {
    if (currentView === "dashboard") renderDashboard();
    else if (currentView === "syllabus") renderSyllabus();
    else if (currentView === "practice") renderPractice();
    else if (currentView === "exam") renderExam();
    else if (currentView === "review") renderReview();
    else if (currentView === "lab") renderLab();
    else if (currentView === "sewing" && window.SewingSubpage) window.SewingSubpage.render();
  }

  function bindTabTextareaBehavior(textarea) {
    if (!textarea) return;
    textarea.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const val = textarea.value;
        textarea.value = val.slice(0, start) + "    " + val.slice(end);
        textarea.selectionStart = textarea.selectionEnd = start + 4;
      }
    });
  }

  // =========================================================================
  // 1. 备考总览 (Dashboard)
  // =========================================================================
  function renderDashboard() {
    const container = document.getElementById("view-dashboard");
    const inScopeQuestions = QUESTIONS.filter((q) => q.inSyllabus);
    const totalCount = inScopeQuestions.length;
    const solvedCount = inScopeQuestions.filter((q) => Boolean(state.answers[q.id])).length;
    const correctCount = inScopeQuestions.filter((q) => state.answers[q.id]?.status === "correct").length;
    const accuracy = solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;
    const bestExam = state.examHistory.length > 0
      ? Math.max(...state.examHistory.map((h) => h.score))
      : null;

    const chapterCardsHtml = SYLLABUS.chapters.map((ch) => {
      const chQs = inScopeQuestions.filter((q) => q.chapter === ch.id);
      const chDone = chQs.filter((q) => Boolean(state.answers[q.id])).length;
      const chRight = chQs.filter((q) => state.answers[q.id]?.status === "correct").length;
      const pct = chQs.length > 0 ? Math.round((chDone / chQs.length) * 100) : 0;
      const excludedBadge = ch.excluded.length > 0
        ? `<span class="tag tag-amber" title="${escapeHtml(ch.excluded.join("；"))}">含不考小节</span>`
        : "";

      return `
        <article class="card chapter-card">
          <div>
            <div class="chapter-card-top">
              <span class="tag tag-blue">第${ch.id}章 · 建议${ch.hours}学时</span>
              ${excludedBadge}
            </div>
            <h4 class="chapter-title">${escapeHtml(ch.shortTitle)}</h4>
            <p class="chapter-focus"><strong>重点：</strong>${escapeHtml(ch.focus)}</p>
          </div>
          <div>
            <div class="ratio-bar-label">
              <span>进度 ${chDone}/${chQs.length}（对 ${chRight}）</span>
              <span>${pct}%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
            <div style="display:flex; gap:8px; margin-top:12px;">
              <button class="btn btn-primary btn-sm" data-dash-practice="${ch.id}" type="button">刷本章 (${chQs.length}题)</button>
              <button class="btn btn-secondary btn-sm" data-dash-syllabus="${ch.id}" type="button">考纲精讲</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    const abilitiesHtml = (SYLLABUS.meta.abilityRatios || []).map((a) => `
      <div class="ratio-bar-row">
        <div class="ratio-bar-label">
          <span><strong>${escapeHtml(a.level)}</strong> — ${escapeHtml(a.desc)}</span>
          <span><strong>${a.percent}%</strong></span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${a.percent * 2.5}%"></div>
        </div>
      </div>
    `).join("");

    const excludedHtml = (SYLLABUS.meta.excludedSections || []).map((e) => `
      <li><strong>第${e.chapter}章 ${escapeHtml(e.section)}</strong>：${escapeHtml(e.title)}</li>
    `).join("");

    container.innerHTML = `
      <div class="card hero-card">
        <div>
          <h2>${escapeHtml(SYLLABUS.meta.examName)} 备考工作台</h2>
          <p class="muted" style="margin:0;">对应教材：${escapeHtml(SYLLABUS.meta.textbook)}</p>
          <div class="hero-meta">
            <span class="tag tag-blue">闭卷笔试 · ${SYLLABUS.meta.examDurationMinutes} 分钟</span>
            <span class="tag tag-green">满分 ${SYLLABUS.meta.totalScore} 分 · ${SYLLABUS.meta.passScore} 分及格</span>
            <span class="tag tag-violet">${SYLLABUS.meta.credits} 学分 · 建议 ${SYLLABUS.meta.suggestedHours} 学时</span>
            <span class="tag tag-slate">收录试题 ${QUESTIONS.length} 道（考纲内 ${totalCount} 道）</span>
          </div>
        </div>
        <div class="hero-actions">
          <button id="dash-go-practice" class="btn btn-primary" type="button">进入题库刷题</button>
          <button id="dash-go-exam" class="btn btn-secondary" type="button">100分全真模拟</button>
          <button id="dash-go-cheatsheet" class="btn btn-secondary" type="button">必背速查手册</button>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-tile">
          <div class="stat-label">大纲内已刷题数</div>
          <div class="stat-value">${solvedCount} <span style="font-size:15px; color:var(--ink-muted);">/ ${totalCount}</span></div>
          <div class="stat-sub">覆盖全部 9 章考核要点</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">综合正确率</div>
          <div class="stat-value">${accuracy}%</div>
          <div class="stat-sub">累计掌握 ${correctCount} 道题目</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">错题本待攻克</div>
          <div class="stat-value" style="color:${state.wrongIds.length ? "var(--danger)" : "var(--success)"};">${state.wrongIds.length}</div>
          <div class="stat-sub">收藏题目 ${state.bookmarks.length} 道</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">模拟考试成绩</div>
          <div class="stat-value">${bestExam !== null ? `${bestExam} 分` : "暂无"}</div>
          <div class="stat-sub">已完成模拟卷 ${state.examHistory.length} 套（≥60分及格）</div>
        </div>
      </div>

      <div class="section-header">
        <h3>九大章节专项突破</h3>
        <span class="muted">严格遵循考纲 9 章学时权重与重难点划分</span>
      </div>
      <div class="chapters-grid">${chapterCardsHtml}</div>

      <div class="blueprint-grid">
        <div class="card">
          <h3 style="margin-top:0;">考纲命题能力层次比例</h3>
          ${abilitiesHtml}
        </div>
        <div class="card">
          <h3 style="margin-top:0;">减负避坑：大纲明确不考范围</h3>
          <p class="muted">考纲第四部分第3条明确规定以下教材小节<strong>不纳入考试考核范围</strong>（刷题默认已过滤，可按需开启）：</p>
          <ul class="notes-list" style="margin-bottom:14px;">${excludedHtml}</ul>
          <p class="muted" style="margin:0;">试卷难度比例：易 20% · 较易 30% · 较难 30% · 难 20%</p>
        </div>
      </div>
    `;

    document.getElementById("dash-go-practice")?.addEventListener("click", () => switchView("practice"));
    document.getElementById("dash-go-exam")?.addEventListener("click", () => switchView("exam"));
    document.getElementById("dash-go-cheatsheet")?.addEventListener("click", () => {
      state.syllabusTab = "cheatsheets";
      saveState({ sync: false });
      switchView("syllabus");
    });

    container.querySelectorAll("[data-dash-practice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filters.chapter = btn.dataset.dashPractice;
        state.filters.mode = "all";
        state.currentPracticeId = null;
        saveState({ sync: false });
        switchView("practice");
      });
    });

    container.querySelectorAll("[data-dash-syllabus]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.syllabusTab = "chapters";
        state.syllabusChapter = Number(btn.dataset.dashSyllabus);
        saveState({ sync: false });
        switchView("syllabus");
      });
    });
  }

  // =========================================================================
  // 2. 考纲与速查 (Syllabus & Cheatsheets)
  // =========================================================================
  function renderSyllabus() {
    const container = document.getElementById("view-syllabus");
    const tab = state.syllabusTab || "chapters";

    let bodyHtml = "";
    if (tab === "chapters") {
      const ch = SYLLABUS.chapters.find((c) => c.id === state.syllabusChapter) || SYLLABUS.chapters[0];
      const chPills = SYLLABUS.chapters.map((c) => `
        <button class="pill-tab ${c.id === ch.id ? "active" : ""}" data-syl-ch="${c.id}" type="button">
          第${c.id}章 ${escapeHtml(c.shortTitle)}
        </button>
      `).join("");

      const excludedAlert = ch.excluded.length > 0
        ? `<div class="info-banner" style="margin:0 0 16px;">
             <span><strong>大纲减负提示：</strong>${ch.excluded.map(escapeHtml).join("；")}</span>
           </div>`
        : "";

      const rowsHtml = ch.objectives.map((o) => `
        <tr>
          <td style="width:150px; font-weight:600;">${escapeHtml(o.topic)}</td>
          <td style="width:100px;"><span class="tag ${abilityTagClass(o.level)}">${escapeHtml(o.level)}</span></td>
          <td>${o.items.map((it) => `• ${formatInlineCode(it)}`).join("<br>")}</td>
        </tr>
      `).join("");

      const notesHtml = ch.notes.map((n) => `<li>${formatInlineCode(n)}</li>`).join("");

      bodyHtml = `
        <div class="pill-tabs">${chPills}</div>
        ${excludedAlert}
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 6px;">${escapeHtml(ch.title)}</h2>
              <p class="muted" style="margin:0 0 10px;">${escapeHtml(ch.purpose)}</p>
              <div style="display:flex; flex-wrap:wrap; gap:8px;">
                <span class="tag tag-blue">建议学时：${ch.hours} 学时</span>
                <span class="tag tag-green">本章重点：${escapeHtml(ch.focus)}</span>
                <span class="tag tag-amber">本章难点：${escapeHtml(ch.difficulty)}</span>
              </div>
            </div>
            <button id="syl-practice-btn" class="btn btn-primary" type="button">刷第${ch.id}章题目 →</button>
          </div>

          <h3 style="margin:20px 0 10px;">考纲考核知识点与能力层次</h3>
          <div style="overflow-x:auto;">
            <table class="obj-table">
              <thead>
                <tr><th>知识单元</th><th>能力要求</th><th>考核细目</th></tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>

          <h3 style="margin:20px 0 10px;">教材核心总结与易错点提醒</h3>
          <ul class="notes-list">${notesHtml}</ul>
        </div>
      `;
    } else {
      const cat = state.cheatsheetCat || "builtins";
      const cats = [
        { id: "builtins", label: "内置函数一览 (附录A)" },
        { id: "operators", label: "运算符优先级 (表2-8)" },
        { id: "mathRandom", label: "math 与 random 模块" },
        { id: "fileModes", label: "文件打开模式 (表7-1)" },
        { id: "oopSpecialMethods", label: "OOP 特殊重载方法 (表8-1)" },
        { id: "keywords", label: "33个 Python 关键字" }
      ];
      const catPills = cats.map((c) => `
        <button class="pill-tab ${c.id === cat ? "active" : ""}" data-cheat-cat="${c.id}" type="button">${c.label}</button>
      `).join("");

      const cs = SYLLABUS.cheatsheets;
      let tableHtml = "";
      if (cat === "builtins") {
        tableHtml = `
          <div style="margin-bottom:12px;">
            <input id="cheat-search" type="search" placeholder="筛选函数名或功能说明（例如：eval、divmod、zip）..." style="width:100%; max-width:420px;" />
          </div>
          <table class="obj-table" id="cheat-table">
            <thead><tr><th>函数签名</th><th>类别</th><th>功能与考点说明</th></tr></thead>
            <tbody>
              ${(cs.builtins || []).map((b) => `
                <tr data-cheat-row="${escapeHtml((b.name + " " + b.cat + " " + b.desc).toLowerCase())}">
                  <td><code>${escapeHtml(b.name)}</code></td>
                  <td><span class="tag tag-slate">${escapeHtml(b.cat)}</span></td>
                  <td>${escapeHtml(b.desc)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
      } else if (cat === "operators") {
        tableHtml = `
          <p class="muted">优先级数字越小越先执行；比较运算符支持链式写法（如 <code>13 &lt; 15 &gt; 12</code> 等价于 <code>13 &lt; 15 and 15 &gt; 12</code>）。</p>
          <table class="obj-table">
            <thead><tr><th>优先级</th><th>类别说明</th><th>运算符</th><th>结合性</th></tr></thead>
            <tbody>
              ${(cs.operators || []).map((op) => `
                <tr>
                  <td><strong>${op.priority}</strong></td>
                  <td>${escapeHtml(op.name)}</td>
                  <td><code>${escapeHtml(op.ops)}</code></td>
                  <td>${escapeHtml(op.assoc)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
      } else if (cat === "mathRandom") {
        tableHtml = `
          <table class="obj-table">
            <thead><tr><th>模块</th><th>成员函数/常量</th><th>功能说明</th></tr></thead>
            <tbody>
              ${(cs.mathRandom || []).map((m) => `
                <tr>
                  <td><span class="tag tag-blue">${escapeHtml(m.mod)}</span></td>
                  <td><code>${escapeHtml(m.name)}</code></td>
                  <td>${escapeHtml(m.desc)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
      } else if (cat === "fileModes") {
        tableHtml = `
          <table class="obj-table">
            <thead><tr><th>模式符号</th><th>说明与注意点</th></tr></thead>
            <tbody>
              ${(cs.fileModes || []).map((f) => `
                <tr>
                  <td><code>${escapeHtml(f.mode)}</code></td>
                  <td>${escapeHtml(f.desc)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
      } else if (cat === "oopSpecialMethods") {
        tableHtml = `
          <table class="obj-table">
            <thead><tr><th>特殊方法（公有方法）</th><th>触发时机与重载用途</th></tr></thead>
            <tbody>
              ${(cs.oopSpecialMethods || []).map((m) => `
                <tr>
                  <td><code>${escapeHtml(m.method)}</code></td>
                  <td>${escapeHtml(m.desc)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
      } else if (cat === "keywords") {
        tableHtml = `
          <p class="muted">教材 1.3.2 节列出以下 33 个 Python 关键字（严格区分大小写，均不可用作标识符/变量名；Python 3.8+ 另增 <code>async</code>、<code>await</code>）：</p>
          <div class="kw-grid">
            ${(cs.keywords || []).map((k) => `<div class="kw-chip">${escapeHtml(k)}</div>`).join("")}
          </div>
        `;
      }

      bodyHtml = `
        <div class="pill-tabs">${catPills}</div>
        <div class="card">${tableHtml}</div>
      `;
    }

    container.innerHTML = `
      <div class="subtabs">
        <button class="nav-btn ${tab === "chapters" ? "active" : ""}" data-syl-tab="chapters" type="button">分章考纲精讲</button>
        <button class="nav-btn ${tab === "cheatsheets" ? "active" : ""}" data-syl-tab="cheatsheets" type="button">高频速查手册</button>
      </div>
      ${bodyHtml}
    `;

    container.querySelectorAll("[data-syl-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.syllabusTab = btn.dataset.sylTab;
        saveState({ sync: false });
        renderSyllabus();
      });
    });

    container.querySelectorAll("[data-syl-ch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.syllabusChapter = Number(btn.dataset.sylCh);
        saveState({ sync: false });
        renderSyllabus();
      });
    });

    container.querySelectorAll("[data-cheat-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cheatsheetCat = btn.dataset.cheatCat;
        saveState({ sync: false });
        renderSyllabus();
      });
    });

    document.getElementById("syl-practice-btn")?.addEventListener("click", () => {
      state.filters.chapter = String(state.syllabusChapter);
      state.filters.mode = "all";
      state.currentPracticeId = null;
      saveState({ sync: false });
      switchView("practice");
    });

    document.getElementById("cheat-search")?.addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll("#cheat-table tbody tr").forEach((tr) => {
        tr.classList.toggle("hidden", q && !tr.dataset.cheatRow.includes(q));
      });
    });
  }

  // =========================================================================
  // 3. 题库刷题 (Practice Arena)
  // =========================================================================
  function renderPractice() {
    const container = document.getElementById("view-practice");
    const list = getFilteredQuestions();
    const f = state.filters;

    let activeQ = list.find((q) => q.id === state.currentPracticeId) || list[0] || null;
    if (activeQ && state.currentPracticeId !== activeQ.id) {
      state.currentPracticeId = activeQ.id;
    }

    const filterHtml = `
      <div class="card filter-bar">
        <div class="filter-group">
          <label for="filter-chapter">章节</label>
          <select id="filter-chapter">
            <option value="all" ${f.chapter === "all" ? "selected" : ""}>全部章节</option>
            ${SYLLABUS.chapters.map((c) => `
              <option value="${c.id}" ${String(f.chapter) === String(c.id) ? "selected" : ""}>第${c.id}章 ${escapeHtml(c.shortTitle)}</option>
            `).join("")}
          </select>
        </div>
        <div class="filter-group">
          <label for="filter-type">题型</label>
          <select id="filter-type">
            <option value="all" ${f.type === "all" ? "selected" : ""}>全部题型</option>
            <option value="mcq" ${f.type === "mcq" ? "selected" : ""}>单项选择题</option>
            <option value="judge" ${f.type === "judge" ? "selected" : ""}>判断题</option>
            <option value="fill" ${f.type === "fill" ? "selected" : ""}>填空与程序分析</option>
            <option value="short" ${f.type === "short" ? "selected" : ""}>简答题</option>
            <option value="code" ${f.type === "code" ? "selected" : ""}>编程设计题</option>
          </select>
        </div>
        <div class="filter-group">
          <label for="filter-ability">层次</label>
          <select id="filter-ability">
            <option value="all" ${f.ability === "all" ? "selected" : ""}>全部能力层次</option>
            ${["识记", "领会", "简单应用", "综合应用"].map((lv) => `
              <option value="${lv}" ${f.ability === lv ? "selected" : ""}>${lv}</option>
            `).join("")}
          </select>
        </div>
        <div class="filter-group">
          <label for="filter-source">来源</label>
          <select id="filter-source">
            <option value="all" ${f.sourceGroup === "all" ? "selected" : ""}>全部来源</option>
            <option value="book" ${f.sourceGroup === "book" ? "selected" : ""}>教材原题 / 大纲样题</option>
            <option value="web" ${f.sourceGroup === "web" ? "selected" : ""}>网搜 08074 / 二级真题</option>
          </select>
        </div>
        <div class="filter-group">
          <label for="filter-mode">范围</label>
          <select id="filter-mode">
            <option value="all" ${f.mode === "all" ? "selected" : ""}>全部题目</option>
            <option value="unsolved" ${f.mode === "unsolved" ? "selected" : ""}>仅未做</option>
            <option value="wrong" ${f.mode === "wrong" ? "selected" : ""}>错题本</option>
            <option value="bookmarked" ${f.mode === "bookmarked" ? "selected" : ""}>收藏夹</option>
          </select>
        </div>
        <label style="display:inline-flex; align-items:center; gap:5px; font-size:13px; cursor:pointer;">
          <input id="filter-in-syllabus" type="checkbox" ${f.inSyllabusOnly ? "checked" : ""} />
          仅大纲考核范围
        </label>
        <input id="filter-search" type="search" value="${escapeHtml(f.search)}" placeholder="搜索题干关键词..." style="flex:1; min-width:160px;" />
      </div>
    `;

    if (!activeQ) {
      container.innerHTML = `
        ${filterHtml}
        <div class="card" style="text-align:center; padding:42px 20px;">
          <h3 style="margin-top:0;">当前筛选条件下暂无匹配题目</h3>
          <p class="muted">可以切换章节/题型，或勾选显示所有题目。</p>
          <button id="btn-clear-filters" class="btn btn-primary" type="button">重置筛选条件</button>
        </div>
      `;
      bindPracticeFilterEvents(container);
      document.getElementById("btn-clear-filters")?.addEventListener("click", () => {
        state.filters = { ...DEFAULT_STATE.filters };
        saveState({ sync: false });
        renderPractice();
      });
      return;
    }

    const activeIdx = list.findIndex((q) => q.id === activeQ.id);
    const paletteHtml = list.map((q, idx) => {
      const rec = state.answers[q.id];
      let cls = "";
      if (rec?.status === "correct") cls = "done-correct";
      else if (rec?.status === "wrong") cls = "done-wrong";
      const curCls = q.id === activeQ.id ? "current" : "";
      const flagCls = state.bookmarks.includes(q.id) ? "flagged" : "";
      return `<button class="palette-btn ${cls} ${curCls} ${flagCls}" data-jump-qid="${escapeHtml(q.id)}" type="button">${idx + 1}</button>`;
    }).join("");

    container.innerHTML = `
      ${filterHtml}
      <div class="workspace-split">
        <div class="card" id="practice-question-host"></div>
        <aside class="card q-palette-card">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong>题目导航 (${activeIdx + 1}/${list.length})</strong>
            <button id="btn-next-unsolved" class="btn-link" type="button">跳到下一未做</button>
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

    bindPracticeFilterEvents(container);
    container.querySelectorAll("[data-jump-qid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.currentPracticeId = btn.dataset.jumpQid;
        saveState({ sync: false });
        renderPractice();
      });
    });

    document.getElementById("btn-next-unsolved")?.addEventListener("click", () => {
      const nextOne = list.slice(activeIdx + 1).find((q) => !state.answers[q.id]) || list.find((q) => !state.answers[q.id]);
      if (nextOne) {
        state.currentPracticeId = nextOne.id;
        saveState({ sync: false });
        renderPractice();
      }
    });

    renderPracticeQuestionCard(
      document.getElementById("practice-question-host"),
      activeQ,
      activeIdx,
      list
    );
  }

  function bindPracticeFilterEvents(container) {
    const sync = () => {
      state.filters.chapter = document.getElementById("filter-chapter")?.value || "all";
      state.filters.type = document.getElementById("filter-type")?.value || "all";
      state.filters.ability = document.getElementById("filter-ability")?.value || "all";
      state.filters.sourceGroup = document.getElementById("filter-source")?.value || "all";
      state.filters.mode = document.getElementById("filter-mode")?.value || "all";
      state.filters.inSyllabusOnly = Boolean(document.getElementById("filter-in-syllabus")?.checked);
      state.filters.search = document.getElementById("filter-search")?.value || "";
      state.currentPracticeId = null;
      saveState({ sync: false });
      renderPractice();
    };

    ["filter-chapter", "filter-type", "filter-ability", "filter-source", "filter-mode", "filter-in-syllabus"].forEach((id) => {
      container.querySelector(`#${id}`)?.addEventListener("change", sync);
    });
    container.querySelector("#filter-search")?.addEventListener("input", () => {
      state.filters.search = document.getElementById("filter-search").value;
      saveState({ sync: false });
      renderPractice();
    });
  }

  function renderPracticeQuestionCard(host, q, index, list) {
    const rec = state.answers[q.id] || null;
    const isBookmarked = state.bookmarks.includes(q.id);

    const outOfScopeTag = !q.inSyllabus
      ? `<span class="tag tag-amber" title="${escapeHtml(q.outOfScopeReason)}">超纲/选修内容</span>`
      : "";

    const codeSnippetHtml = q.code
      ? `<div class="code-block-wrap">
           <div class="code-block-tools">
             <button id="btn-send-code-lab" class="btn-code-copy" type="button">在实验室中打开</button>
           </div>
           <pre>${escapeHtml(q.code)}</pre>
         </div>`
      : "";

    let interactionHtml = "";

    if (q.type === "mcq" || q.type === "judge") {
      const answered = Boolean(rec);
      const userChoice = answered ? Number(rec.userAnswer) : -1;
      const optsHtml = (q.options || []).map((opt, idx) => {
        let cls = "";
        if (answered) {
          if (idx === q.answer) cls = "correct";
          else if (idx === userChoice && userChoice !== q.answer) cls = "wrong";
        }
        return `<button class="option-btn ${cls}" data-opt-idx="${idx}" ${answered ? "disabled" : ""} type="button">${escapeHtml(opt)}</button>`;
      }).join("");

      interactionHtml = `<div class="options-list">${optsHtml}</div>`;
      if (answered) {
        const isRight = rec.status === "correct";
        interactionHtml += `
          <div style="margin-top:12px;">
            <button id="btn-retry-q" class="btn btn-secondary btn-sm" type="button">重新作答本题</button>
          </div>
          <div class="explanation-box ${isRight ? "correct-box" : "wrong-box"}">
            <strong>${isRight ? "回答正确" : "回答有误"}</strong>（参考答案：${escapeHtml(q.options[q.answer])}）
            <p style="margin:6px 0 0;">${formatInlineCode(q.explanation)}</p>
          </div>
        `;
      }
    } else if (q.type === "fill") {
      const blanks = q.answer || [];
      const draftArr = Array.isArray(rec?.userAnswer) ? rec.userAnswer : blanks.map(() => "");
      const answered = Boolean(rec);
      const rows = blanks.map((b, i) => {
        const ok = answered ? checkFillAnswer(b, draftArr[i]) : null;
        const inputCls = ok === null ? "" : (ok ? "is-correct" : "is-wrong");
        const hintHtml = answered
          ? `<span class="tag ${ok ? "tag-green" : "tag-red"}">${ok ? "正确" : `参考：${escapeHtml(b.display)}`}</span>`
          : "";
        return `
          <div class="fill-row">
            <span class="fill-label">${escapeHtml(b.label || `空(${i + 1})`)}</span>
            <input class="fill-input ${inputCls}" data-fill-idx="${i}" type="text" value="${escapeHtml(draftArr[i] || "")}" placeholder="请输入答案..." />
            ${hintHtml}
          </div>
        `;
      }).join("");

      interactionHtml = `
        <div class="fill-list">${rows}</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button id="btn-submit-fill" class="btn btn-primary" type="button">核对填空答案</button>
          ${answered ? `<button id="btn-retry-q" class="btn btn-secondary" type="button">清空重填</button>` : ""}
        </div>
      `;

      if (answered) {
        const isRight = rec.status === "correct";
        interactionHtml += `
          <div class="explanation-box ${isRight ? "correct-box" : "wrong-box"}">
            <strong>${isRight ? "全部填空正确" : "部分或全部填空有误"}</strong>
            <p style="margin:6px 0 0;">${formatInlineCode(q.explanation)}</p>
          </div>
        `;
      }
    } else if (q.type === "short") {
      const userDraft = typeof rec?.userAnswer === "string" ? rec.userAnswer : "";
      const revealed = Boolean(rec);
      interactionHtml = `
        <textarea id="short-draft" class="short-textarea" placeholder="建议先梳理你的答题要点，再点击下方按钮核对考纲得分点...">${escapeHtml(userDraft)}</textarea>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button id="btn-reveal-short" class="btn btn-primary" type="button">${revealed ? "保存草稿并展开参考答案" : "核对参考答案与得分点"}</button>
          ${revealed ? `
            <button id="btn-short-ok" class="btn btn-success btn-sm" type="button">自评：已掌握</button>
            <button id="btn-short-wrong" class="btn btn-danger btn-sm" type="button">自评：加入错题本</button>
          ` : ""}
        </div>
      `;
      if (revealed) {
        const kps = (q.keyPoints || []).map((k) => `<li>${escapeHtml(k)}</li>`).join("");
        interactionHtml += `
          <div class="explanation-box ${rec?.status === "correct" ? "correct-box" : (rec?.status === "wrong" ? "wrong-box" : "")}">
            <strong>标准参考答案：</strong>
            <div style="white-space:pre-wrap; margin:6px 0 10px;">${formatInlineCode(q.answer)}</div>
            <strong>阅卷采分要点：</strong>
            <ul class="keypoint-list">${kps}</ul>
            <p class="muted" style="margin:8px 0 0;">${formatInlineCode(q.explanation)}</p>
          </div>
        `;
      }
    } else if (q.type === "code") {
      const savedCode = typeof rec?.userAnswer === "string" ? rec.userAnswer : (q.starterCode || "");
      const defaultStdin = q.testCases?.[0]?.stdin || "";
      const vfilesText = q.virtualFiles
        ? Object.entries(q.virtualFiles).map(([fn, content]) => `--- ${fn} ---\n${content}`).join("\n")
        : "";

      interactionHtml = `
        <textarea id="practice-code-editor" class="code-editor" spellcheck="false">${escapeHtml(savedCode)}</textarea>
        <div class="code-toolbar">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button id="btn-run-code" class="btn btn-secondary" type="button">▶ 运行代码 (Run)</button>
            <button id="btn-grade-code" class="btn btn-primary" type="button">✓ 提交自动评测 (Grade)</button>
            <button id="btn-reset-code" class="btn btn-ghost btn-sm" type="button">重置模板</button>
            <button id="btn-load-ref-code" class="btn btn-ghost btn-sm" type="button">填入参考答案</button>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button id="btn-mark-code-ok" class="btn btn-success btn-sm" type="button">标记已掌握</button>
            <button id="btn-open-q-in-lab" class="btn btn-secondary btn-sm" type="button">在实验室打开</button>
          </div>
        </div>

        <details style="margin:10px 0;">
          <summary style="cursor:pointer; font-size:13px; font-weight:600; color:var(--ink-secondary);">查看 / 修改标准输入 (stdin) 与题目附带虚拟文件</summary>
          <div style="margin-top:8px; display:grid; gap:10px;">
            <div>
              <label style="font-size:12.5px; font-weight:600; display:block; margin-bottom:4px;">标准输入 stdin（供 input() 读取）</label>
              <textarea id="practice-code-stdin" style="width:100%; min-height:60px; font-family:var(--font-mono);">${escapeHtml(defaultStdin)}</textarea>
            </div>
            ${vfilesText ? `
              <div>
                <label style="font-size:12.5px; font-weight:600; display:block; margin-bottom:4px;">自动挂载的同目录测试文件</label>
                <pre class="code-output-box" style="max-height:130px;">${escapeHtml(vfilesText)}</pre>
              </div>
            ` : ""}
          </div>
        </details>

        <div id="practice-code-result"></div>

        <details style="margin-top:12px;">
          <summary style="cursor:pointer; font-weight:600; color:var(--primary);">查看参考实现与考纲解析</summary>
          <div class="explanation-box" style="margin-top:8px;">
            <div class="code-block-wrap" style="margin-bottom:10px;"><pre>${escapeHtml(q.referenceCode || "")}</pre></div>
            <p style="margin:0;">${formatInlineCode(q.explanation)}</p>
          </div>
        </details>
      `;
    }

    host.innerHTML = `
      <div class="q-header">
        <div class="q-badges">
          <span class="tag tag-blue">第${q.chapter}章 ${escapeHtml(q.section || "")}</span>
          <span class="tag tag-slate">${escapeHtml(q.examCategory)}</span>
          <span class="tag ${abilityTagClass(q.ability)}">${escapeHtml(q.ability)}</span>
          <span class="tag tag-slate">难度：${escapeHtml(q.difficulty)}</span>
          <span class="tag tag-green">${escapeHtml(q.source)}</span>
          ${outOfScopeTag}
        </div>
        <button id="btn-bookmark-q" class="btn btn-ghost btn-sm" type="button">
          ${isBookmarked ? "★ 已收藏" : "☆ 收藏本题"}
        </button>
      </div>

      ${!q.inSyllabus ? `<div class="info-banner" style="margin:0 0 12px;"><span>${escapeHtml(q.outOfScopeReason)}</span></div>` : ""}

      <div class="q-prompt">${formatInlineCode(q.prompt)}</div>
      ${codeSnippetHtml}
      ${interactionHtml}

      <div class="q-footer-nav">
        <button id="btn-prev-q" class="btn btn-secondary" ${index <= 0 ? "disabled" : ""} type="button">← 上一题</button>
        <span class="muted">第 ${index + 1} / ${list.length} 题</span>
        <button id="btn-next-q" class="btn btn-primary" ${index >= list.length - 1 ? "disabled" : ""} type="button">下一题 →</button>
      </div>
    `;

    // Events
    document.getElementById("btn-bookmark-q")?.addEventListener("click", () => {
      toggleBookmark(q.id);
      renderPractice();
    });

    document.getElementById("btn-prev-q")?.addEventListener("click", () => {
      if (index > 0) {
        state.currentPracticeId = list[index - 1].id;
        saveState({ sync: false });
        renderPractice();
      }
    });

    document.getElementById("btn-next-q")?.addEventListener("click", () => {
      if (index < list.length - 1) {
        state.currentPracticeId = list[index + 1].id;
        saveState({ sync: false });
        renderPractice();
      }
    });

    document.getElementById("btn-send-code-lab")?.addEventListener("click", () => {
      state.lab.code = q.code || "";
      state.lab.stdin = "";
      markLabModified();
      saveState();
      switchView("lab");
    });

    document.getElementById("btn-retry-q")?.addEventListener("click", () => {
      clearAnswerOutcome(q.id);
      renderPractice();
    });

    if (q.type === "mcq" || q.type === "judge") {
      host.querySelectorAll(".option-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const chosen = Number(btn.dataset.optIdx);
          const status = chosen === q.answer ? "correct" : "wrong";
          recordOutcome(q.id, status, chosen);
          renderPractice();
        });
      });
    } else if (q.type === "fill") {
      const submitFill = () => {
        const inputs = [...host.querySelectorAll(".fill-input")];
        const vals = inputs.map((el) => el.value);
        const allOk = (q.answer || []).every((b, idx) => checkFillAnswer(b, vals[idx]));
        recordOutcome(q.id, allOk ? "correct" : "wrong", vals);
        renderPractice();
      };
      document.getElementById("btn-submit-fill")?.addEventListener("click", submitFill);
      host.querySelectorAll(".fill-input").forEach((inp) => {
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") submitFill();
        });
      });
    } else if (q.type === "short") {
      document.getElementById("btn-reveal-short")?.addEventListener("click", () => {
        const txt = document.getElementById("short-draft").value;
        const curStatus = state.answers[q.id]?.status || "revealed";
        recordOutcome(q.id, curStatus, txt);
        renderPractice();
      });
      document.getElementById("btn-short-ok")?.addEventListener("click", () => {
        const txt = document.getElementById("short-draft").value;
        recordOutcome(q.id, "correct", txt);
        renderPractice();
      });
      document.getElementById("btn-short-wrong")?.addEventListener("click", () => {
        const txt = document.getElementById("short-draft").value;
        recordOutcome(q.id, "wrong", txt);
        renderPractice();
      });
    } else if (q.type === "code") {
      const editor = document.getElementById("practice-code-editor");
      const stdinEl = document.getElementById("practice-code-stdin");
      const outHost = document.getElementById("practice-code-result");
      bindTabTextareaBehavior(editor);

      document.getElementById("btn-reset-code")?.addEventListener("click", () => {
        editor.value = q.starterCode || "";
      });

      document.getElementById("btn-load-ref-code")?.addEventListener("click", () => {
        editor.value = q.referenceCode || "";
      });

      document.getElementById("btn-mark-code-ok")?.addEventListener("click", () => {
        recordOutcome(q.id, "correct", editor.value);
        renderPractice();
      });

      document.getElementById("btn-open-q-in-lab")?.addEventListener("click", () => {
        state.lab.code = editor.value;
        state.lab.stdin = stdinEl?.value || "";
        if (q.virtualFiles) {
          state.lab.files = { ...state.lab.files, ...q.virtualFiles };
        }
        markLabModified();
        saveState();
        switchView("lab");
      });

      document.getElementById("btn-run-code")?.addEventListener("click", async () => {
        outHost.innerHTML = `<div class="code-output-box">正在运行代码...</div>`;
        const files = q.virtualFiles || {};
        const res = await apiRunPython(editor.value, stdinEl?.value || "", files);
        outHost.innerHTML = `
          <div class="code-output-box">
            <div style="color:#94a3b8; font-size:12px; margin-bottom:6px;">标准输出 stdout（耗时 ${res.durationMs ?? 0} ms）：</div>
            <div>${escapeHtml(res.stdout || "(无标准输出)")}</div>
            ${res.stderr ? `<div class="code-output-err" style="margin-top:8px;">标准错误 stderr:\n${escapeHtml(res.stderr)}</div>` : ""}
          </div>
        `;
      });

      document.getElementById("btn-grade-code")?.addEventListener("click", async () => {
        outHost.innerHTML = `<div class="code-output-box">正在自动评测全部测试用例...</div>`;
        const codeText = editor.value;
        const res = await apiGradePython(codeText, q.testCases || [], q.virtualFiles || {});
        if (res.error) {
          outHost.innerHTML = `<div class="explanation-box wrong-box">${escapeHtml(res.error)}</div>`;
          return;
        }
        recordOutcome(q.id, res.passedAll ? "correct" : "wrong", codeText, { gradeResult: res });
        const rowsHtml = (res.results || []).map((r) => `
          <tr>
            <td>${escapeHtml(r.name)}</td>
            <td><span class="tag ${r.passed ? "tag-green" : "tag-red"}">${r.passed ? "通过" : "未通过"}</span></td>
            <td><pre>${escapeHtml(r.actualStdout || r.stderr || "(空)")}</pre></td>
            <td><pre>${escapeHtml(r.expectedStdout)}</pre></td>
            <td>${r.durationMs} ms</td>
          </tr>
        `).join("");
        outHost.innerHTML = `
          <div class="explanation-box ${res.passedAll ? "correct-box" : "wrong-box"}" style="margin-top:8px;">
            <strong>评测结果：${res.passedAll ? "全部通过！" : `通过 ${res.passedCount} / ${res.totalCount} 组用例`}</strong>
            <table class="testcases-table">
              <thead><tr><th>测试用例</th><th>状态</th><th>实际输出</th><th>期望输出</th><th>耗时</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        `;
        updateTopBadges();
      });
    }
  }

  // =========================================================================
  // 4. 全真模拟考 (Mock Exam - 150min / 100pts)
  // =========================================================================
  function sampleBalanced(pool, count) {
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const chosen = [];
    const seenChapters = new Set();

    // First pass tries to maximize chapter diversity
    for (const q of shuffled) {
      if (chosen.length >= count) break;
      if (!seenChapters.has(q.chapter)) {
        seenChapters.add(q.chapter);
        chosen.push(q);
      }
    }
    // Second pass fills remaining count
    for (const q of shuffled) {
      if (chosen.length >= count) break;
      if (!chosen.includes(q)) chosen.push(q);
    }
    return chosen.slice(0, count);
  }

  function createNewMockExam() {
    const pool = QUESTIONS.filter((q) => q.inSyllabus);
    const mcqs = sampleBalanced(pool.filter((q) => q.type === "mcq"), 20);
    const fills = sampleBalanced(pool.filter((q) => q.type === "fill" || q.type === "judge"), 10);
    const shorts = sampleBalanced(pool.filter((q) => q.type === "short"), 2);
    const simpleCodes = sampleBalanced(pool.filter((q) => q.type === "code" && q.examCategory === "简单设计题"), 2);
    let compCodes = sampleBalanced(pool.filter((q) => q.type === "code" && q.examCategory === "综合设计题"), 1);
    if (compCodes.length === 0) {
      compCodes = sampleBalanced(pool.filter((q) => q.type === "code" && !simpleCodes.includes(q)), 1);
    }

    const items = [];
    mcqs.forEach((q) => items.push({ qId: q.id, points: 2, sectionLabel: "一、单项选择题" }));
    fills.forEach((q) => items.push({ qId: q.id, points: 2, sectionLabel: "二、填空与程序分析题" }));
    shorts.forEach((q) => items.push({ qId: q.id, points: 5, sectionLabel: "三、简答题" }));
    simpleCodes.forEach((q) => items.push({ qId: q.id, points: 8, sectionLabel: "四、简单设计题" }));
    compCodes.forEach((q) => items.push({ qId: q.id, points: 14, sectionLabel: "五、综合设计题" }));

    const initialResponses = {};
    items.forEach((it) => {
      const q = QUESTION_BY_ID.get(it.qId);
      if (q?.type === "code") initialResponses[q.id] = q.starterCode || "";
      else if (q?.type === "fill") initialResponses[q.id] = (q.answer || []).map(() => "");
    });

    const now = Date.now();
    state.activeExam = {
      id: `exam_${now}`,
      startedAtMs: now,
      durationSec: 150 * 60,
      items,
      currentIndex: 0,
      responses: initialResponses,
      flagged: [],
      submitted: false,
      grading: null,
      updatedAt: now
    };
    const meta = ensureSyncMeta();
    meta.activeExamUpdatedAt = now;
    saveState();
  }

  function formatRemainingTime(secLeft) {
    const s = Math.max(0, Math.floor(secLeft));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }

  function startExamClock() {
    if (examTimerHandle) clearInterval(examTimerHandle);
    examTimerHandle = setInterval(() => {
      if (!state.activeExam || state.activeExam.submitted) {
        clearInterval(examTimerHandle);
        examTimerHandle = null;
        return;
      }
      const elapsedSec = Math.floor((Date.now() - state.activeExam.startedAtMs) / 1000);
      const remain = state.activeExam.durationSec - elapsedSec;
      const timerEl = document.getElementById("exam-timer-display");
      if (timerEl) {
        timerEl.textContent = formatRemainingTime(remain);
        timerEl.classList.toggle("urgent", remain <= 600);
      }
      if (remain <= 0) {
        clearInterval(examTimerHandle);
        submitActiveExam();
      }
    }, 1000);
  }

  async function submitActiveExam() {
    const exam = state.activeExam;
    if (!exam || exam.submitted) return;
    if (examTimerHandle) {
      clearInterval(examTimerHandle);
      examTimerHandle = null;
    }

    const results = [];
    for (const item of exam.items) {
      const q = QUESTION_BY_ID.get(item.qId);
      const resp = exam.responses[q.id];
      let earned = 0;
      let status = "pending";
      let detail = null;

      if (q.type === "mcq" || q.type === "judge") {
        const chosen = resp !== undefined && resp !== null && resp !== "" ? Number(resp) : -1;
        const ok = chosen === q.answer;
        earned = ok ? item.points : 0;
        status = ok ? "correct" : "wrong";
      } else if (q.type === "fill") {
        const arr = Array.isArray(resp) ? resp : [];
        const blanks = q.answer || [];
        const okCount = blanks.filter((b, i) => checkFillAnswer(b, arr[i])).length;
        const allOk = blanks.length > 0 && okCount === blanks.length;
        earned = blanks.length > 0 ? Math.round((okCount / blanks.length) * item.points * 2) / 2 : 0;
        status = allOk ? "correct" : "wrong";
      } else if (q.type === "code") {
        if (runnerStatus.online && typeof resp === "string") {
          const gradeRes = await apiGradePython(resp, q.testCases || [], q.virtualFiles || {});
          detail = gradeRes;
          if (!gradeRes.error) {
            earned = gradeRes.totalCount > 0
              ? Math.round((gradeRes.passedCount / gradeRes.totalCount) * item.points)
              : 0;
            status = gradeRes.passedAll ? "correct" : "wrong";
          } else {
            earned = 0;
            status = "manual";
          }
        } else {
          earned = 0;
          status = "manual";
        }
      } else if (q.type === "short") {
        earned = 0;
        status = "manual";
      }

      results.push({
        qId: q.id,
        sectionLabel: item.sectionLabel,
        maxPoints: item.points,
        earnedPoints: earned,
        status,
        detail
      });
    }

    const totalEarned = results.reduce((acc, r) => acc + r.earnedPoints, 0);
    const totalMax = results.reduce((acc, r) => acc + r.maxPoints, 0);
    const durationUsedSec = Math.min(
      exam.durationSec,
      Math.max(1, Math.floor((Date.now() - exam.startedAtMs) / 1000))
    );

    const now = Date.now();
    exam.submitted = true;
    exam.grading = {
      results,
      totalEarned,
      totalMax,
      durationUsedSec
    };
    touchActiveExam(now);

    state.examHistory.unshift({
      id: exam.id,
      date: new Date().toLocaleString("zh-CN"),
      score: totalEarned,
      total: totalMax,
      durationUsedSec,
      updatedAt: now
    });
    state.examHistory = state.examHistory.slice(0, 30);
    saveState({ immediate: true });
    renderExam();
  }

  function renderExam() {
    const container = document.getElementById("view-exam");
    const exam = state.activeExam;

    if (!exam) {
      const structRows = (SYLLABUS.meta.examPaperStructure || []).map((row) => `
        <tr>
          <td><strong>${escapeHtml(row.label)}</strong></td>
          <td>${row.count} 题</td>
          <td>每题 ${row.each} 分</td>
          <td><strong>${row.total} 分</strong></td>
        </tr>
      `).join("");

      const historyHtml = state.examHistory.length > 0
        ? `<div class="card">
             <h3 style="margin-top:0;">历史模考记录</h3>
             <table class="obj-table">
               <thead><tr><th>交卷时间</th><th>得分</th><th>结果</th><th>用时</th></tr></thead>
               <tbody>
                 ${state.examHistory.map((h) => `
                   <tr>
                     <td>${escapeHtml(h.date)}</td>
                     <td><strong>${h.score} / ${h.total}</strong></td>
                     <td><span class="tag ${h.score >= 60 ? "tag-green" : "tag-red"}">${h.score >= 60 ? "合格" : "未及格"}</span></td>
                     <td>${Math.ceil(h.durationUsedSec / 60)} 分钟</td>
                   </tr>
                 `).join("")}
               </tbody>
             </table>
           </div>`
        : "";

      container.innerHTML = `
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:16px; flex-wrap:wrap;">
            <div>
              <h2 style="margin:0 0 6px;">全真模拟考试（课程代码 08074）</h2>
              <p class="muted" style="margin:0;">严格按照广东自考考试大纲命题结构随机组卷（仅抽取考纲考核范围内题目），150分钟倒计时。</p>
            </div>
            <button id="btn-start-exam" class="btn btn-primary" type="button">生成试卷并开始考试</button>
          </div>

          <h3 style="margin:20px 0 10px;">本卷组卷题型与分值分布</h3>
          <table class="obj-table">
            <thead><tr><th>题型部分</th><th>题量</th><th>单题分值</th><th>小计分值</th></tr></thead>
            <tbody>${structRows}</tbody>
          </table>
          <p class="muted" style="margin:12px 0 0;">
            说明：客观题（单选/判断/填空）交卷后自动判分；编程设计题由浏览器内置 Python 沙盒自动运行全部测试用例判分，简答题可在交卷报告页对照采分点手动自评分并实时计入总分。
          </p>
        </div>
        ${historyHtml}
      `;

      document.getElementById("btn-start-exam")?.addEventListener("click", () => {
        createNewMockExam();
        renderExam();
      });
      return;
    }

    if (exam.submitted && exam.grading) {
      renderExamReport(container, exam);
      return;
    }

    const elapsedSec = Math.floor((Date.now() - exam.startedAtMs) / 1000);
    const remainSec = Math.max(0, exam.durationSec - elapsedSec);
    const item = exam.items[exam.currentIndex];
    const q = QUESTION_BY_ID.get(item.qId);
    const resp = exam.responses[q.id];
    const isFlagged = exam.flagged.includes(q.id);

    const answeredCount = exam.items.filter((it) => {
      const val = exam.responses[it.qId];
      const qq = QUESTION_BY_ID.get(it.qId);
      if (qq.type === "mcq" || qq.type === "judge") return val !== undefined && val !== null && val !== "";
      if (qq.type === "fill") return Array.isArray(val) && val.some((x) => String(x || "").trim() !== "");
      if (qq.type === "short") return typeof val === "string" && val.trim() !== "";
      if (qq.type === "code") return typeof val === "string" && val.trim() !== (qq.starterCode || "").trim();
      return false;
    }).length;

    const paletteHtml = exam.items.map((it, idx) => {
      const qq = QUESTION_BY_ID.get(it.qId);
      const val = exam.responses[it.qId];
      let hasAns = false;
      if (qq.type === "mcq" || qq.type === "judge") hasAns = val !== undefined && val !== null;
      else if (qq.type === "fill") hasAns = Array.isArray(val) && val.some((x) => String(x || "").trim() !== "");
      else if (qq.type === "short") hasAns = typeof val === "string" && val.trim() !== "";
      else if (qq.type === "code") hasAns = typeof val === "string" && val.trim() !== (qq.starterCode || "").trim();

      const cur = idx === exam.currentIndex ? "current" : "";
      const ans = hasAns ? "exam-answered" : "";
      const flg = exam.flagged.includes(it.qId) ? "flagged" : "";
      return `<button class="palette-btn ${cur} ${ans} ${flg}" data-exam-idx="${idx}" type="button">${idx + 1}</button>`;
    }).join("");

    let bodyHtml = "";
    if (q.type === "mcq" || q.type === "judge") {
      bodyHtml = `
        <div class="options-list">
          ${(q.options || []).map((opt, idx) => `
            <button class="option-btn ${resp === idx ? "selected" : ""}" data-exam-opt="${idx}" type="button">${escapeHtml(opt)}</button>
          `).join("")}
        </div>
      `;
    } else if (q.type === "fill") {
      const vals = Array.isArray(resp) ? resp : (q.answer || []).map(() => "");
      bodyHtml = `
        <div class="fill-list">
          ${(q.answer || []).map((b, idx) => `
            <div class="fill-row">
              <span class="fill-label">${escapeHtml(b.label || `空(${idx + 1})`)}</span>
              <input class="fill-input exam-fill-inp" data-exam-fill="${idx}" type="text" value="${escapeHtml(vals[idx] || "")}" placeholder="请输入答案..." />
            </div>
          `).join("")}
        </div>
      `;
    } else if (q.type === "short") {
      bodyHtml = `
        <textarea id="exam-short-input" class="short-textarea" placeholder="在此输入你的简答作答内容...">${escapeHtml(typeof resp === "string" ? resp : "")}</textarea>
      `;
    } else if (q.type === "code") {
      bodyHtml = `
        <textarea id="exam-code-input" class="code-editor" spellcheck="false">${escapeHtml(typeof resp === "string" ? resp : (q.starterCode || ""))}</textarea>
        <div class="code-toolbar">
          <button id="btn-exam-test-run" class="btn btn-secondary btn-sm" type="button">▶ 调试运行示例输入</button>
          <span class="muted">作答内容会自动保存在草稿中，交卷时自动判分。</span>
        </div>
        <div id="exam-code-run-out"></div>
      `;
    }

    container.innerHTML = `
      <div class="exam-sticky-bar">
        <div style="display:flex; align-items:center; gap:16px; flex-wrap:wrap;">
          <div>
            <span class="muted">剩余时间</span>
            <div id="exam-timer-display" class="timer-box ${remainSec <= 600 ? "urgent" : ""}">${formatRemainingTime(remainSec)}</div>
          </div>
          <span class="tag tag-blue">已作答 ${answeredCount} / ${exam.items.length}</span>
          <span class="tag tag-violet">${escapeHtml(item.sectionLabel)} · ${item.points}分</span>
        </div>
        <div style="display:flex; gap:8px;">
          <button id="btn-abort-exam" class="btn btn-ghost btn-sm" type="button">放弃重抽</button>
          <button id="btn-submit-exam" class="btn btn-success" type="button">交卷并评分</button>
        </div>
      </div>

      <div class="workspace-split">
        <div class="card">
          <div class="q-header">
            <div class="q-badges">
              <span class="tag tag-blue">第 ${exam.currentIndex + 1} 题</span>
              <span class="tag tag-slate">第${q.chapter}章</span>
              <span class="tag tag-violet">${item.points} 分</span>
            </div>
            <button id="btn-exam-flag" class="btn btn-ghost btn-sm" type="button">${isFlagged ? "🚩 已标记待检查" : "⚐ 标记待检查"}</button>
          </div>
          <div class="q-prompt">${formatInlineCode(q.prompt)}</div>
          ${q.code ? `<div class="code-block-wrap"><pre>${escapeHtml(q.code)}</pre></div>` : ""}
          ${bodyHtml}
          <div class="q-footer-nav">
            <button id="btn-exam-prev" class="btn btn-secondary" ${exam.currentIndex <= 0 ? "disabled" : ""} type="button">← 上一题</button>
            <button id="btn-exam-next" class="btn btn-primary" ${exam.currentIndex >= exam.items.length - 1 ? "disabled" : ""} type="button">下一题 →</button>
          </div>
        </div>

        <aside class="card q-palette-card">
          <strong>答题卡 (35题 / 100分)</strong>
          <div class="palette-grid">${paletteHtml}</div>
        </aside>
      </div>
    `;

    startExamClock();

    container.querySelectorAll("[data-exam-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        exam.currentIndex = Number(btn.dataset.examIdx);
        saveState({ sync: false });
        renderExam();
      });
    });

    document.getElementById("btn-exam-prev")?.addEventListener("click", () => {
      if (exam.currentIndex > 0) {
        exam.currentIndex -= 1;
        saveState({ sync: false });
        renderExam();
      }
    });

    document.getElementById("btn-exam-next")?.addEventListener("click", () => {
      if (exam.currentIndex < exam.items.length - 1) {
        exam.currentIndex += 1;
        saveState({ sync: false });
        renderExam();
      }
    });

    document.getElementById("btn-exam-flag")?.addEventListener("click", () => {
      if (exam.flagged.includes(q.id)) {
        exam.flagged = exam.flagged.filter((id) => id !== q.id);
      } else {
        exam.flagged.push(q.id);
      }
      touchActiveExam();
      saveState();
      renderExam();
    });

    document.getElementById("btn-abort-exam")?.addEventListener("click", () => {
      if (confirm("确定放弃当前未交卷的模拟考试吗？")) {
        clearActiveExam();
        saveState({ immediate: true });
        renderExam();
      }
    });

    document.getElementById("btn-submit-exam")?.addEventListener("click", async () => {
      const btn = document.getElementById("btn-submit-exam");
      btn.disabled = true;
      btn.textContent = "正在阅卷中...";
      await submitActiveExam();
    });

    if (q.type === "mcq" || q.type === "judge") {
      container.querySelectorAll("[data-exam-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          exam.responses[q.id] = Number(btn.dataset.examOpt);
          touchActiveExam();
          saveState();
          renderExam();
        });
      });
    } else if (q.type === "fill") {
      container.querySelectorAll(".exam-fill-inp").forEach((inp) => {
        inp.addEventListener("input", () => {
          const arr = Array.isArray(exam.responses[q.id]) ? exam.responses[q.id] : (q.answer || []).map(() => "");
          arr[Number(inp.dataset.examFill)] = inp.value;
          exam.responses[q.id] = arr;
          touchActiveExam();
          saveState();
        });
      });
    } else if (q.type === "short") {
      document.getElementById("exam-short-input")?.addEventListener("input", (e) => {
        exam.responses[q.id] = e.target.value;
        touchActiveExam();
        saveState();
      });
    } else if (q.type === "code") {
      const ed = document.getElementById("exam-code-input");
      bindTabTextareaBehavior(ed);
      ed?.addEventListener("input", () => {
        exam.responses[q.id] = ed.value;
        touchActiveExam();
        saveState();
      });
      document.getElementById("btn-exam-test-run")?.addEventListener("click", async () => {
        const out = document.getElementById("exam-code-run-out");
        out.innerHTML = `<div class="code-output-box">正在运行调试...</div>`;
        const res = await apiRunPython(ed.value, q.testCases?.[0]?.stdin || "", q.virtualFiles || {});
        out.innerHTML = `
          <div class="code-output-box">
            <div>${escapeHtml(res.stdout || "(无输出)")}</div>
            ${res.stderr ? `<div class="code-output-err">${escapeHtml(res.stderr)}</div>` : ""}
          </div>
        `;
      });
    }
  }

  function renderExamReport(container, exam) {
    const g = exam.grading;
    const isPass = g.totalEarned >= 60;

    const reviewCards = g.results.map((r, idx) => {
      const q = QUESTION_BY_ID.get(r.qId);
      const userResp = exam.responses[q.id];
      const needManual = r.status === "manual";

      let userDisplay = "";
      let stdDisplay = "";
      if (q.type === "mcq" || q.type === "judge") {
        userDisplay = userResp !== undefined && q.options[userResp] ? q.options[userResp] : "未作答";
        stdDisplay = q.options[q.answer];
      } else if (q.type === "fill") {
        userDisplay = Array.isArray(userResp) ? userResp.join(" | ") : "未作答";
        stdDisplay = (q.answer || []).map((b) => b.display).join(" | ");
      } else if (q.type === "short") {
        userDisplay = userResp || "（未作答）";
        stdDisplay = q.answer;
      } else if (q.type === "code") {
        userDisplay = userResp || "";
        stdDisplay = q.referenceCode || "";
      }

      const manualHtml = needManual
        ? `<div style="margin-top:10px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
             <span class="tag tag-amber">请对照采分点自评赋分（满分 ${r.maxPoints} 分）：</span>
             ${[0, Math.round(r.maxPoints * 0.5), r.maxPoints].map((pts) => `
               <button class="btn btn-sm ${r.earnedPoints === pts ? "btn-primary" : "btn-secondary"}" data-self-score-idx="${idx}" data-self-pts="${pts}" type="button">${pts} 分</button>
             `).join("")}
           </div>`
        : "";

      return `
        <div class="card" style="margin-top:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <div>
              <strong>第 ${idx + 1} 题</strong>
              <span class="tag tag-slate">${escapeHtml(r.sectionLabel)}</span>
              <span class="tag tag-blue">第${q.chapter}章</span>
            </div>
            <span class="tag ${r.earnedPoints === r.maxPoints ? "tag-green" : (r.earnedPoints > 0 ? "tag-amber" : "tag-red")}">
              得分：${r.earnedPoints} / ${r.maxPoints}
            </span>
          </div>
          <div class="q-prompt" style="margin-bottom:8px;">${formatInlineCode(q.prompt)}</div>
          <div class="muted"><strong>你的作答：</strong><pre style="white-space:pre-wrap; margin:4px 0 8px;">${escapeHtml(userDisplay)}</pre></div>
          <div class="explanation-box ${r.earnedPoints === r.maxPoints ? "correct-box" : "wrong-box"}">
            <strong>参考答案：</strong><pre style="white-space:pre-wrap; margin:4px 0 6px;">${escapeHtml(stdDisplay)}</pre>
            ${q.keyPoints ? `<ul class="keypoint-list">${q.keyPoints.map((kp) => `<li>${escapeHtml(kp)}</li>`).join("")}</ul>` : ""}
            <p style="margin:6px 0 0;">${formatInlineCode(q.explanation)}</p>
          </div>
          ${manualHtml}
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <div class="card">
        <div class="score-hero">
          <div class="score-circle ${isPass ? "" : "fail"}">
            <span class="score-num">${g.totalEarned}</span>
            <span style="font-size:12px;">/ ${g.totalMax} 分</span>
          </div>
          <div style="flex:1;">
            <h2 style="margin:0 0 6px;">${isPass ? "恭喜，模拟考试达标（及格线 60 分）" : "继续加油！距离 60 分及格线还需巩固"}</h2>
            <p class="muted" style="margin:0 0 12px;">本次用时 ${Math.ceil(g.durationUsedSec / 60)} 分钟；编程题已由内置沙盒自动判分，简答题可点击下方题目里的“自评赋分”实时更新总成绩。</p>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              <button id="btn-save-exam-wrong" class="btn btn-primary" type="button">将本卷错题全部收入错题本</button>
              <button id="btn-new-exam" class="btn btn-secondary" type="button">重新生成新试卷</button>
            </div>
          </div>
        </div>
      </div>
      ${reviewCards}
    `;

    document.getElementById("btn-new-exam")?.addEventListener("click", () => {
      clearActiveExam();
      saveState({ immediate: true });
      renderExam();
    });

    document.getElementById("btn-save-exam-wrong")?.addEventListener("click", () => {
      let added = 0;
      g.results.forEach((r) => {
        if (r.earnedPoints < r.maxPoints) {
          recordOutcome(r.qId, "wrong", exam.responses[r.qId]);
          added += 1;
        } else {
          recordOutcome(r.qId, "correct", exam.responses[r.qId]);
        }
      });
      alert(`已将 ${added} 道未拿满分的题目加入错题本！`);
    });

    container.querySelectorAll("[data-self-score-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const now = Date.now();
        const idx = Number(btn.dataset.selfScoreIdx);
        const pts = Number(btn.dataset.selfPts);
        g.results[idx].earnedPoints = pts;
        g.results[idx].status = pts === g.results[idx].maxPoints ? "correct" : "wrong";
        g.totalEarned = g.results.reduce((acc, r) => acc + r.earnedPoints, 0);
        touchActiveExam(now);
        const histIdx = state.examHistory.findIndex((h) => h.id === exam.id);
        if (histIdx !== -1) {
          state.examHistory[histIdx].score = g.totalEarned;
          state.examHistory[histIdx].updatedAt = now;
        }
        saveState();
        renderExam();
      });
    });
  }

  // =========================================================================
  // 5. 错题与收藏 (Review View)
  // =========================================================================
  function renderReview() {
    const container = document.getElementById("view-review");
    const tab = state.reviewTab || "wrong";
    const idList = tab === "wrong" ? state.wrongIds : state.bookmarks;

    const filtered = idList
      .map((id) => QUESTION_BY_ID.get(id))
      .filter(Boolean)
      .filter((q) => state.reviewChapter === "all" || q.chapter === Number(state.reviewChapter));

    const chOpts = SYLLABUS.chapters.map((c) => `
      <option value="${c.id}" ${String(state.reviewChapter) === String(c.id) ? "selected" : ""}>第${c.id}章 ${escapeHtml(c.shortTitle)}</option>
    `).join("");

    const cardsHtml = filtered.length > 0
      ? filtered.map((q) => `
          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
              <div class="q-badges">
                <span class="tag tag-blue">第${q.chapter}章 ${escapeHtml(q.section)}</span>
                <span class="tag tag-slate">${escapeHtml(q.examCategory)}</span>
                <span class="tag ${abilityTagClass(q.ability)}">${escapeHtml(q.ability)}</span>
              </div>
              <div style="display:flex; gap:8px;">
                <button class="btn btn-primary btn-sm" data-review-jump="${escapeHtml(q.id)}" type="button">去练习本题</button>
                <button class="btn btn-secondary btn-sm" data-review-remove="${escapeHtml(q.id)}" type="button">${tab === "wrong" ? "已掌握，移出错题本" : "取消收藏"}</button>
              </div>
            </div>
            <div class="q-prompt" style="margin-bottom:6px;">${formatInlineCode(q.prompt)}</div>
            <p class="muted" style="margin:0;">${formatInlineCode(q.explanation)}</p>
          </div>
        `).join("")
      : `<div class="card" style="text-align:center; padding:38px 20px;">
           <h3 style="margin-top:0;">${tab === "wrong" ? "错题本暂空，继续保持！" : "收藏夹暂无题目"}</h3>
           <p class="muted">刷题时做错的题目会自动收录至错题本；点击题目右上角“收藏本题”可加入收藏夹。</p>
         </div>`;

    container.innerHTML = `
      <div class="card filter-bar" style="justify-content:space-between;">
        <div style="display:flex; gap:8px;">
          <button class="nav-btn ${tab === "wrong" ? "active" : ""}" data-review-tab="wrong" type="button">错题本 (${state.wrongIds.length})</button>
          <button class="nav-btn ${tab === "bookmarks" ? "active" : ""}" data-review-tab="bookmarks" type="button">收藏夹 (${state.bookmarks.length})</button>
        </div>
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <select id="review-ch-select">
            <option value="all" ${state.reviewChapter === "all" ? "selected" : ""}>全部章节</option>
            ${chOpts}
          </select>
          ${filtered.length > 0 ? `<button id="btn-drill-review" class="btn btn-primary btn-sm" type="button">开启本列表连续刷题</button>` : ""}
        </div>
      </div>
      ${cardsHtml}
    `;

    container.querySelectorAll("[data-review-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.reviewTab = btn.dataset.reviewTab;
        saveState({ sync: false });
        renderReview();
      });
    });

    document.getElementById("review-ch-select")?.addEventListener("change", (e) => {
      state.reviewChapter = e.target.value;
      saveState({ sync: false });
      renderReview();
    });

    document.getElementById("btn-drill-review")?.addEventListener("click", () => {
      state.filters.mode = tab === "wrong" ? "wrong" : "bookmarked";
      state.filters.chapter = state.reviewChapter;
      state.filters.inSyllabusOnly = false;
      state.currentPracticeId = filtered[0]?.id || null;
      saveState({ sync: false });
      switchView("practice");
    });

    container.querySelectorAll("[data-review-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.reviewJump;
        state.filters = { ...DEFAULT_STATE.filters, inSyllabusOnly: false };
        state.currentPracticeId = qid;
        saveState({ sync: false });
        switchView("practice");
      });
    });

    container.querySelectorAll("[data-review-remove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.reviewRemove;
        if (tab === "wrong") {
          setWrongFlag(qid, false);
        } else {
          setBookmarkFlag(qid, false);
        }
        saveState();
        renderReview();
      });
    });
  }

  // =========================================================================
  // 6. Python 在线实验室 (Coding Sandbox)
  // =========================================================================
  function renderLab() {
    const container = document.getElementById("view-lab");
    const lab = state.lab;
    const rightTab = lab.activeRightTab || "output";

    const presetOpts = LAB_PRESETS.map((p) => `
      <option value="${escapeHtml(p.id)}" ${lab.presetId === p.id ? "selected" : ""}>${escapeHtml(p.title)}</option>
    `).join("");

    let rightBodyHtml = "";
    if (rightTab === "output") {
      rightBodyHtml = `
        <div class="code-output-box" style="min-height:250px; max-height:420px;">
          ${labOutput.hasRun
            ? `<div style="color:#94a3b8; font-size:12px; margin-bottom:6px;">运行耗时：${labOutput.durationMs ?? 0} ms</div>
               <div>${escapeHtml(labOutput.stdout || "(程序结束，无标准输出)")}</div>
               ${labOutput.stderr ? `<div class="code-output-err" style="margin-top:10px;">${escapeHtml(labOutput.stderr)}</div>` : ""}`
            : `<div style="color:#94a3b8;">点击上方“▶ 运行程序”后，将在这里实时显示 Python 3 标准输出与异常堆栈。</div>`}
        </div>
      `;
    } else if (rightTab === "stdin") {
      rightBodyHtml = `
        <p class="muted" style="margin-top:0;">当代码调用 <code>input()</code> 时，将按行依次从下面文本框读取：</p>
        <textarea id="lab-stdin-editor" class="code-editor" style="min-height:220px;" spellcheck="false">${escapeHtml(lab.stdin || "")}</textarea>
      `;
    } else {
      const fileEditorsHtml = Object.entries(lab.files || {}).map(([fname, content]) => `
        <label style="font-size:12.5px; font-weight:700; display:block; margin-bottom:4px;">${escapeHtml(fname)}</label>
        <textarea class="lab-vfile-editor" data-vfile-name="${escapeHtml(fname)}" style="width:100%; min-height:90px; font-family:var(--font-mono); margin-bottom:10px;">${escapeHtml(content || "")}</textarea>
      `).join("");
      rightBodyHtml = `
        <p class="muted" style="margin-top:0;">以下虚拟文件将在每次运行代码前自动挂载到当前工作目录下（纯前端内存文件系统，适合第7章文件读写练习）：</p>
        ${fileEditorsHtml}
      `;
    }

    container.innerHTML = `
      <div class="card filter-bar" style="justify-content:space-between;">
        <div class="filter-group" style="flex:1;">
          <label for="lab-preset-select">教材/考纲例题预设</label>
          <select id="lab-preset-select" style="min-width:260px;">${presetOpts}</select>
          <button id="btn-lab-load-preset" class="btn btn-secondary btn-sm" type="button">载入预设代码</button>
        </div>
        <div style="display:flex; gap:8px;">
          <button id="btn-lab-clear" class="btn btn-ghost btn-sm" type="button">清空输出</button>
          <button id="btn-lab-run" class="btn btn-primary" type="button">▶ 运行程序</button>
        </div>
      </div>

      <div class="lab-grid">
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong>Python 代码编辑器（支持 Tab 缩进）</strong>
            <span class="muted">纯静态浏览器端沙盒运行 · 超时保护 5 秒</span>
          </div>
          <textarea id="lab-code-editor" class="code-editor" style="min-height:330px;" spellcheck="false">${escapeHtml(lab.code || "")}</textarea>
        </div>

        <div class="card">
          <div class="pill-tabs" style="margin-bottom:12px;">
            <button class="pill-tab ${rightTab === "output" ? "active" : ""}" data-lab-tab="output" type="button">运行输出 (stdout/stderr)</button>
            <button class="pill-tab ${rightTab === "stdin" ? "active" : ""}" data-lab-tab="stdin" type="button">标准输入 (stdin)</button>
            <button class="pill-tab ${rightTab === "files" ? "active" : ""}" data-lab-tab="files" type="button">同目录文件 (data.txt)</button>
          </div>
          ${rightBodyHtml}
        </div>
      </div>
    `;

    const codeEditor = document.getElementById("lab-code-editor");
    bindTabTextareaBehavior(codeEditor);
    codeEditor?.addEventListener("input", () => {
      state.lab.code = codeEditor.value;
      markLabModified();
      saveState();
    });

    document.getElementById("lab-preset-select")?.addEventListener("change", (e) => {
      state.lab.presetId = e.target.value;
      markLabModified();
      saveState();
    });

    document.getElementById("btn-lab-load-preset")?.addEventListener("click", () => {
      const p = LAB_PRESETS.find((item) => item.id === state.lab.presetId);
      if (p) {
        state.lab.code = p.code;
        state.lab.stdin = p.stdin;
        state.lab.activeRightTab = "output";
        markLabModified();
        saveState();
        renderLab();
      }
    });

    container.querySelectorAll("[data-lab-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lab.activeRightTab = btn.dataset.labTab;
        saveState({ sync: false });
        renderLab();
      });
    });

    document.getElementById("lab-stdin-editor")?.addEventListener("input", (e) => {
      state.lab.stdin = e.target.value;
      markLabModified();
      saveState();
    });

    container.querySelectorAll(".lab-vfile-editor").forEach((el) => {
      el.addEventListener("input", () => {
        const fname = el.dataset.vfileName;
        if (fname) {
          state.lab.files[fname] = el.value;
          markLabModified();
          saveState();
        }
      });
    });

    document.getElementById("btn-lab-clear")?.addEventListener("click", () => {
      labOutput = { stdout: "", stderr: "", durationMs: null, hasRun: false };
      renderLab();
    });

    document.getElementById("btn-lab-run")?.addEventListener("click", async () => {
      const runBtn = document.getElementById("btn-lab-run");
      runBtn.disabled = true;
      runBtn.textContent = "正在运行...";
      const res = await apiRunPython(state.lab.code, state.lab.stdin, state.lab.files);
      labOutput = {
        stdout: res.stdout || "",
        stderr: res.stderr || "",
        durationMs: res.durationMs ?? 0,
        hasRun: true
      };
      state.lab.activeRightTab = "output";
      saveState({ sync: false });
      renderLab();
    });
  }

  // =========================================================================
  // Cloud Sync UI & Backup Modal & App Boot
  // =========================================================================
  function isEditingActiveField() {
    const active = document.activeElement;
    if (!active) return false;
    const tag = active.tagName;
    if (tag !== "TEXTAREA" && tag !== "INPUT") return false;
    return Boolean(active.closest(".app-container"));
  }

  function formatSyncTime(ts) {
    if (!ts) return "尚未同步";
    try {
      return new Date(ts).toLocaleString("zh-CN");
    } catch {
      return String(ts);
    }
  }

  function renderSyncUi(snapshot) {
    if (!snapshot) return;
    const topBtn = document.getElementById("sync-status-btn");
    if (topBtn) {
      topBtn.classList.remove("status-idle", "status-syncing", "status-synced", "status-warn", "status-ready");
      const labelEl = topBtn.querySelector(".status-label");
      if (snapshot.isFileProtocol) {
        topBtn.classList.add("status-idle");
        topBtn.title = "当前为 file:// 本地打开，部署到 GitHub Pages 后可使用 GitHub 登录同步";
        if (labelEl) labelEl.textContent = "本地存储（离线）";
      } else if (snapshot.status === "syncing") {
        topBtn.classList.add("status-syncing");
        topBtn.title = snapshot.message || "正在同步学习记录...";
        if (labelEl) labelEl.textContent = "同步中...";
      } else if (snapshot.isLoggedIn && (snapshot.status === "error" || snapshot.status === "offline")) {
        topBtn.classList.add("status-warn");
        topBtn.title = snapshot.message || "同步失败，点击查看或重试";
        if (labelEl) labelEl.textContent = snapshot.status === "offline" ? "离线待同步" : "同步待重试";
      } else if (snapshot.isLoggedIn) {
        topBtn.classList.add("status-synced");
        const loginName = snapshot.user?.login ? `@${snapshot.user.login}` : "GitHub";
        topBtn.title = `${snapshot.message || "已开启云同步"}（上次同步：${formatSyncTime(snapshot.lastSyncAt)}）`;
        if (labelEl) labelEl.textContent = snapshot.syncDirty ? `待推送 · ${loginName}` : `已同步 · ${loginName}`;
      } else if (snapshot.status === "auth_expired") {
        topBtn.classList.add("status-warn");
        topBtn.title = snapshot.message || "GitHub 登录已失效，请重新登录";
        if (labelEl) labelEl.textContent = "请重新登录";
      } else if (snapshot.isConfigured) {
        topBtn.classList.add("status-ready");
        topBtn.title = "点击使用 GitHub 登录并跨设备同步学习记录";
        if (labelEl) labelEl.textContent = "GitHub 登录同步";
      } else {
        topBtn.classList.add("status-idle");
        topBtn.title = "点击配置 GitHub OAuth 跨设备云同步";
        if (labelEl) labelEl.textContent = "配置云同步";
      }
    }

    const badge = document.getElementById("sync-modal-badge");
    const desc = document.getElementById("sync-modal-desc");
    const userCard = document.getElementById("sync-user-card");
    const feedbackEl = document.getElementById("sync-modal-feedback");
    const loginBtn = document.getElementById("btn-sync-login");
    const syncNowBtn = document.getElementById("btn-sync-now");
    const logoutBtn = document.getElementById("btn-sync-logout");
    const redirectDisplay = document.getElementById("sync-redirect-uri-display");
    const clientIdInput = document.getElementById("input-sync-client-id");
    const exchangeUrlInput = document.getElementById("input-sync-exchange-url");
    const advDetails = document.getElementById("sync-advanced-details");

    if (redirectDisplay) {
      redirectDisplay.value = snapshot.redirectUri || "部署到 GitHub Pages 后自动生成";
    }
    if (clientIdInput && document.activeElement !== clientIdInput) {
      clientIdInput.value = snapshot.rawCustom?.customClientId || "";
    }
    if (exchangeUrlInput && document.activeElement !== exchangeUrlInput) {
      exchangeUrlInput.value = snapshot.rawCustom?.customOAuthExchangeUrl || "";
    }

    if (badge) {
      badge.className = "tag";
      if (snapshot.isFileProtocol) {
        badge.classList.add("tag-slate");
        badge.textContent = "本地 file:// 模式";
      } else if (snapshot.status === "syncing") {
        badge.classList.add("tag-blue");
        badge.textContent = "同步中";
      } else if (snapshot.isLoggedIn && snapshot.status === "synced") {
        badge.classList.add("tag-green");
        badge.textContent = "已连接云存档";
      } else if (snapshot.isLoggedIn && (snapshot.status === "error" || snapshot.status === "offline")) {
        badge.classList.add("tag-amber");
        badge.textContent = snapshot.status === "offline" ? "离线暂存" : "同步异常";
      } else if (snapshot.status === "auth_expired") {
        badge.classList.add("tag-red");
        badge.textContent = "授权已失效";
      } else if (snapshot.isConfigured) {
        badge.classList.add("tag-blue");
        badge.textContent = "未登录";
      } else {
        badge.classList.add("tag-amber");
        badge.textContent = "待配置 OAuth";
      }
    }

    if (desc) {
      if (snapshot.isFileProtocol) {
        desc.textContent = "当前通过本地 file:// 协议打开，无法使用 GitHub OAuth 跳转登录；上传到 GitHub Pages 后即可开启跨设备自动同步。";
      } else if (!snapshot.isConfigured && !snapshot.isLoggedIn) {
        desc.textContent = "尚未配置 GitHub OAuth 参数。请先按 deploy/DEPLOY_GITHUB_PAGES.md 在 js/sync_config.js（或下方高级设置）填入 Client ID 与 OAuth 换密接口地址。";
      } else {
        desc.textContent = "登录你的 GitHub 账号后，刷题进度、错题本、收藏夹、模拟考记录与代码实验室将自动合并同步到你的私有 Secret Gist。";
      }
    }

    if (userCard) {
      if (snapshot.isLoggedIn) {
        const login = snapshot.user?.login ? `@${snapshot.user.login}` : "GitHub 用户";
        const avatarHtml = snapshot.user?.avatarUrl
          ? `<img class="sync-avatar" src="${escapeHtml(snapshot.user.avatarUrl)}" alt="GitHub avatar" onerror="this.style.display='none'" />`
          : "";
        const gistLink = snapshot.gistUrl
          ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(snapshot.gistUrl)}" target="_blank" rel="noopener noreferrer">查看私有 Gist</a>`
          : "";
        userCard.innerHTML = `
          <div class="sync-user-meta">
            ${avatarHtml}
            <div>
              <div style="font-weight:700; font-size:13.5px;">${escapeHtml(login)}</div>
              <div class="muted" style="font-size:12px;">最近同步：${escapeHtml(formatSyncTime(snapshot.lastSyncAt))}</div>
            </div>
          </div>
          ${gistLink}
        `;
        userCard.classList.remove("hidden");
      } else {
        userCard.innerHTML = "";
        userCard.classList.add("hidden");
      }
    }

    const activeFeedback = modalFeedback.text || snapshot.message;
    const activeKind = modalFeedback.text
      ? modalFeedback.kind
      : (snapshot.status === "error" || snapshot.status === "auth_expired" || snapshot.status === "offline"
        ? "error"
        : (snapshot.status === "synced" ? "ok" : ""));
    if (feedbackEl) {
      if (activeFeedback) {
        feedbackEl.textContent = activeFeedback;
        feedbackEl.className = `sync-feedback ${activeKind === "error" ? "is-error" : (activeKind === "ok" ? "is-ok" : "")}`;
      } else {
        feedbackEl.textContent = "";
        feedbackEl.className = "sync-feedback hidden";
      }
    }

    if (loginBtn) {
      loginBtn.classList.toggle("hidden", snapshot.isLoggedIn);
      loginBtn.disabled = snapshot.isFileProtocol;
    }
    if (syncNowBtn) {
      syncNowBtn.classList.toggle("hidden", !snapshot.isLoggedIn);
      syncNowBtn.disabled = snapshot.status === "syncing";
      syncNowBtn.textContent = snapshot.status === "syncing" ? "正在同步..." : "立即双向同步";
    }
    if (logoutBtn) {
      logoutBtn.classList.toggle("hidden", !snapshot.isLoggedIn);
    }
    if (advDetails && !snapshot.isConfigured && !snapshot.isFileProtocol && !snapshot.isLoggedIn) {
      advDetails.open = true;
    }
  }

  function prepareImportedState(parsed) {
    const now = Date.now();
    const normalized = normalizeAppState(parsed);
    const meta = normalized.syncMeta;
    for (const qId of Object.keys(normalized.answers || {})) {
      normalized.answers[qId] = { ...normalized.answers[qId], updatedAt: now };
    }
    for (const qId of Object.keys(meta.wrongMeta || {})) {
      meta.wrongMeta[qId] = { ...meta.wrongMeta[qId], updatedAt: now };
    }
    for (const qId of Object.keys(meta.bookmarkMeta || {})) {
      meta.bookmarkMeta[qId] = { ...meta.bookmarkMeta[qId], updatedAt: now };
    }
    for (const item of normalized.examHistory || []) {
      item.updatedAt = now;
    }
    if (normalized.activeExam) {
      normalized.activeExam.updatedAt = now;
      meta.activeExamUpdatedAt = now;
    }
    normalized.lab.updatedAt = now;
    if (normalized.sewing) {
      const sMeta = normalized.sewing.syncMeta || {};
      for (const qId of Object.keys(normalized.sewing.answers || {})) {
        normalized.sewing.answers[qId] = { ...normalized.sewing.answers[qId], updatedAt: now };
      }
      for (const qId of Object.keys(sMeta.wrongMeta || {})) {
        sMeta.wrongMeta[qId] = { ...sMeta.wrongMeta[qId], updatedAt: now };
      }
      for (const qId of Object.keys(sMeta.bookmarkMeta || {})) {
        sMeta.bookmarkMeta[qId] = { ...sMeta.bookmarkMeta[qId], updatedAt: now };
      }
      for (const item of normalized.sewing.examHistory || []) {
        item.updatedAt = now;
      }
    }
    return normalized;
  }

  function initGlobalEvents() {
    document.querySelectorAll(".nav-btn[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    document.getElementById("sewing-fab")?.addEventListener("click", () => {
      switchView(currentView === "sewing" ? lastMainView : "sewing");
    });

    const modal = document.getElementById("backup-modal");
    const openSyncModal = () => {
      modalFeedback = { text: "", kind: "" };
      if (syncController) renderSyncUi(syncController.getSnapshot());
      modal?.showModal();
    };

    document.getElementById("btn-backup")?.addEventListener("click", openSyncModal);
    document.getElementById("btn-close-modal")?.addEventListener("click", () => modal?.close());

    document.getElementById("sync-status-btn")?.addEventListener("click", () => {
      const snap = syncController?.getSnapshot();
      if (snap && !snap.isFileProtocol && !snap.isLoggedIn && snap.isConfigured && snap.status !== "auth_expired") {
        syncController.startOAuthLogin();
        return;
      }
      openSyncModal();
    });

    document.getElementById("btn-sync-login")?.addEventListener("click", () => {
      if (!syncController) return;
      const res = syncController.startOAuthLogin();
      if (!res.ok) {
        modalFeedback = { text: res.error || "无法启动 GitHub 登录", kind: "error" };
        if (res.needsConfig) {
          const adv = document.getElementById("sync-advanced-details");
          if (adv) adv.open = true;
        }
        renderSyncUi(syncController.getSnapshot());
      }
    });

    document.getElementById("btn-sync-now")?.addEventListener("click", async () => {
      if (!syncController) return;
      modalFeedback = { text: "", kind: "" };
      await syncController.syncNow({ forcePull: true, manual: true });
    });

    document.getElementById("btn-sync-logout")?.addEventListener("click", () => {
      if (!syncController) return;
      if (confirm("退出 GitHub 云同步不会清除本地学习记录，确定退出吗？")) {
        modalFeedback = { text: "", kind: "" };
        syncController.logout();
      }
    });

    document.getElementById("btn-copy-redirect-uri")?.addEventListener("click", async () => {
      const uri = document.getElementById("sync-redirect-uri-display")?.value || "";
      if (!uri) return;
      try {
        await navigator.clipboard.writeText(uri);
        modalFeedback = { text: "已复制 OAuth 回调地址！", kind: "ok" };
      } catch {
        modalFeedback = { text: "请手动全选复制上方回调地址。", kind: "" };
      }
      if (syncController) renderSyncUi(syncController.getSnapshot());
    });

    document.getElementById("btn-save-sync-cfg")?.addEventListener("click", () => {
      if (!syncController) return;
      const cid = document.getElementById("input-sync-client-id")?.value || "";
      const url = document.getElementById("input-sync-exchange-url")?.value || "";
      syncController.saveCustomConfig(cid, url);
      modalFeedback = { text: "已保存当前设备 OAuth 配置。", kind: "ok" };
      renderSyncUi(syncController.getSnapshot());
    });

    document.getElementById("btn-reset-sync-cfg")?.addEventListener("click", () => {
      if (!syncController) return;
      syncController.clearCustomConfig();
      modalFeedback = { text: "已恢复使用 js/sync_config.js 默认配置。", kind: "ok" };
      renderSyncUi(syncController.getSnapshot());
    });

    document.getElementById("btn-export-progress")?.addEventListener("click", () => {
      const exportData = window.EALSync ? window.EALSync.sanitizeStateForExport(state) : state;
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `py08074_progress_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("input-import-progress")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== "object" || !parsed.answers) {
          throw new Error("格式无效");
        }
        state = prepareImportedState(parsed);
        saveState({ immediate: true });
        modal?.close();
        renderCurrentView();
        alert("学习记录导入成功！");
      } catch {
        alert("导入失败：请选择有效的 JSON 备份文件。");
      }
      e.target.value = "";
    });

    document.getElementById("btn-reset-progress")?.addEventListener("click", () => {
      if (confirm("确定要清空 08074 Python 的全部刷题记录、错题本、收藏夹与模拟考历史吗？（不会影响缝纫工五级子页面记录）")) {
        const now = Date.now();
        const preservedSewing = state.sewing;
        const preservedSewingUi = state.sewingUi;
        state = normalizeAppState(DEFAULT_STATE);
        state.lab.code = LAB_PRESETS[0].code;
        state.lab.stdin = LAB_PRESETS[0].stdin;
        state.lab.updatedAt = now;
        state.syncMeta.resetAt = now;
        state.sewing = preservedSewing;
        state.sewingUi = preservedSewingUi;
        saveState({ immediate: true });
        modal?.close();
        renderCurrentView();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (window.SewingSubpage && typeof window.SewingSubpage.init === "function") {
      window.SewingSubpage.init({
        getState: () => state,
        saveState: (opts) => saveState(opts),
        switchBack: () => switchView(lastMainView),
        isActiveView: () => currentView === "sewing",
        escapeHtml
      });
    }

    if (window.EALSync && typeof window.EALSync.createController === "function") {
      syncController = window.EALSync.createController({
        defaultState: DEFAULT_STATE,
        getState: () => state,
        applyMergedState: (mergedState, opts = {}) => {
          state = mergedState;
          persistLocalStateOnly();
          if (opts.manual || !isEditingActiveField()) {
            renderCurrentView();
          } else {
            document.activeElement?.addEventListener("blur", () => renderCurrentView(), { once: true });
          }
        },
        onStatusChange: (snapshot) => {
          renderSyncUi(snapshot);
        }
      });
    }

    initGlobalEvents();
    updateTopBadges();
    if (window.location && window.location.hash === "#sewing") {
      switchView("sewing");
    } else {
      renderCurrentView();
    }
    detectRunnerHealth();
    syncController?.boot();
  });
})();
