(() => {
  "use strict";

  const AUTH_STORAGE_KEY = "eal_py08074_sync_auth_v1";
  const OAUTH_STATE_SESSION_KEY = "eal_py08074_oauth_state_v1";
  const SYNC_SCHEMA_VERSION = 2;
  const GITHUB_API_BASE = "https://api.github.com";
  const GITHUB_OAUTH_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
  const DEFAULT_GIST_FILENAME = "eal_py08074_progress_v1.json";
  const DEFAULT_GIST_DESC = "[08074-Python-Exam] 计算机高级程序设计自考学习进度存档";

  const DEFAULT_AUTH = {
    accessToken: "",
    user: null,
    gistId: "",
    lastSyncAt: 0,
    lastRemoteUpdatedAt: "",
    lastRemoteEtag: "",
    syncDirty: false,
    customClientId: "",
    customOAuthExchangeUrl: ""
  };

  function deepClone(obj) {
    if (typeof structuredClone === "function") {
      return structuredClone(obj);
    }
    return JSON.parse(JSON.stringify(obj));
  }

  function isPlainObject(val) {
    return Boolean(val) && typeof val === "object" && !Array.isArray(val);
  }

  function parseExamTimestamp(examId) {
    const match = /^exam_(\d+)/.exec(String(examId || ""));
    return match ? Number(match[1]) : 0;
  }

  function uniqueValidStrings(arr) {
    const seen = new Set();
    const out = [];
    for (const item of Array.isArray(arr) ? arr : []) {
      if (typeof item === "string" && item && !seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
    }
    return out;
  }

  function createEmptySyncMeta() {
    return {
      schemaVersion: SYNC_SCHEMA_VERSION,
      resetAt: 0,
      answerTombstones: {},
      wrongMeta: {},
      bookmarkMeta: {},
      activeExamUpdatedAt: 0,
      activeExamClearedAt: 0
    };
  }

  /**
   * 标准化并补全 state 中的同步时间戳元数据，兼容旧版 JSON 备份与本地存档。
   */
  function normalizeState(rawState, defaultState) {
    const base = deepClone(defaultState);
    const src = isPlainObject(rawState) ? rawState : {};
    const merged = {
      ...base,
      ...src,
      filters: { ...base.filters, ...(isPlainObject(src.filters) ? src.filters : {}) },
      lab: {
        ...base.lab,
        ...(isPlainObject(src.lab) ? src.lab : {}),
        files: {
          ...base.lab.files,
          ...(isPlainObject(src.lab) && isPlainObject(src.lab.files) ? src.lab.files : {})
        }
      }
    };

    const rawMeta = isPlainObject(src.syncMeta) ? src.syncMeta : {};
    const meta = {
      ...createEmptySyncMeta(),
      ...rawMeta,
      schemaVersion: SYNC_SCHEMA_VERSION,
      resetAt: Number(rawMeta.resetAt) || 0,
      answerTombstones: isPlainObject(rawMeta.answerTombstones) ? { ...rawMeta.answerTombstones } : {},
      wrongMeta: isPlainObject(rawMeta.wrongMeta) ? { ...rawMeta.wrongMeta } : {},
      bookmarkMeta: isPlainObject(rawMeta.bookmarkMeta) ? { ...rawMeta.bookmarkMeta } : {},
      activeExamUpdatedAt: Number(rawMeta.activeExamUpdatedAt) || 0,
      activeExamClearedAt: Number(rawMeta.activeExamClearedAt) || 0
    };

    // 规范化 answers 与 tombstones
    const cleanAnswers = {};
    if (isPlainObject(merged.answers)) {
      for (const [qId, rec] of Object.entries(merged.answers)) {
        if (!isPlainObject(rec)) continue;
        const ts = Number(rec.updatedAt) || 1;
        cleanAnswers[qId] = { ...rec, updatedAt: ts };
      }
    }
    for (const [qId, ts] of Object.entries(meta.answerTombstones)) {
      const numTs = Number(ts) || 0;
      if (numTs <= 0 || numTs <= meta.resetAt) {
        delete meta.answerTombstones[qId];
      } else {
        meta.answerTombstones[qId] = numTs;
      }
    }
    for (const [qId, rec] of Object.entries(cleanAnswers)) {
      const tombTs = meta.answerTombstones[qId] || 0;
      if (rec.updatedAt <= meta.resetAt || tombTs >= rec.updatedAt) {
        delete cleanAnswers[qId];
      } else if (tombTs > 0 && rec.updatedAt > tombTs) {
        delete meta.answerTombstones[qId];
      }
    }
    merged.answers = cleanAnswers;

    // 规范化 wrongMeta 并重算 wrongIds
    const rawWrongIds = uniqueValidStrings(merged.wrongIds);
    for (const qId of rawWrongIds) {
      if (!isPlainObject(meta.wrongMeta[qId])) {
        const ansTs = Number(cleanAnswers[qId]?.updatedAt) || 1;
        meta.wrongMeta[qId] = { active: true, updatedAt: ansTs };
      }
    }
    const cleanWrongMeta = {};
    for (const [qId, entry] of Object.entries(meta.wrongMeta)) {
      if (!isPlainObject(entry)) continue;
      const ts = Number(entry.updatedAt) || 1;
      if (ts > meta.resetAt) {
        cleanWrongMeta[qId] = { active: Boolean(entry.active), updatedAt: ts };
      }
    }
    meta.wrongMeta = cleanWrongMeta;
    merged.wrongIds = Object.keys(cleanWrongMeta).filter((qId) => cleanWrongMeta[qId].active);

    // 规范化 bookmarkMeta 并重算 bookmarks
    const rawBookmarks = uniqueValidStrings(merged.bookmarks);
    for (const qId of rawBookmarks) {
      if (!isPlainObject(meta.bookmarkMeta[qId])) {
        meta.bookmarkMeta[qId] = { active: true, updatedAt: 1 };
      }
    }
    const cleanBookmarkMeta = {};
    for (const [qId, entry] of Object.entries(meta.bookmarkMeta)) {
      if (!isPlainObject(entry)) continue;
      const ts = Number(entry.updatedAt) || 1;
      if (ts > meta.resetAt) {
        cleanBookmarkMeta[qId] = { active: Boolean(entry.active), updatedAt: ts };
      }
    }
    meta.bookmarkMeta = cleanBookmarkMeta;
    merged.bookmarks = Object.keys(cleanBookmarkMeta).filter((qId) => cleanBookmarkMeta[qId].active);

    // 规范化 examHistory
    const examList = Array.isArray(merged.examHistory) ? merged.examHistory : [];
    const examById = new Map();
    for (const item of examList) {
      if (!isPlainObject(item) || !item.id) continue;
      const ts = Number(item.updatedAt) || parseExamTimestamp(item.id) || 1;
      if (ts <= meta.resetAt) continue;
      const prev = examById.get(item.id);
      if (!prev || ts >= prev.updatedAt) {
        examById.set(item.id, { ...item, updatedAt: ts });
      }
    }
    merged.examHistory = [...examById.values()]
      .sort((a, b) => (parseExamTimestamp(b.id) || b.updatedAt) - (parseExamTimestamp(a.id) || a.updatedAt))
      .slice(0, 30);

    // 规范化 activeExam
    if (isPlainObject(merged.activeExam) && merged.activeExam.id) {
      const examTs = Math.max(
        meta.activeExamUpdatedAt,
        Number(merged.activeExam.updatedAt) || 0,
        Number(merged.activeExam.startedAtMs) || 0,
        1
      );
      if (examTs <= meta.resetAt || meta.activeExamClearedAt >= examTs) {
        merged.activeExam = null;
      } else {
        meta.activeExamUpdatedAt = examTs;
        merged.activeExam = { ...merged.activeExam, updatedAt: examTs };
      }
    } else {
      merged.activeExam = null;
    }

    // 规范化 lab.updatedAt
    const labTs = Number(merged.lab.updatedAt) || 0;
    merged.lab.updatedAt = labTs > meta.resetAt ? labTs : 0;

    merged.syncMeta = meta;
    return merged;
  }

  function mergeMetaFlagMaps(localMap, remoteMap, resetAt) {
    const mergedMap = {};
    const allIds = new Set([...Object.keys(localMap || {}), ...Object.keys(remoteMap || {})]);
    for (const qId of allIds) {
      const l = localMap[qId];
      const r = remoteMap[qId];
      const lTs = l && l.updatedAt > resetAt ? Number(l.updatedAt) || 0 : 0;
      const rTs = r && r.updatedAt > resetAt ? Number(r.updatedAt) || 0 : 0;
      if (!lTs && !rTs) continue;
      if (rTs > lTs) {
        mergedMap[qId] = { active: Boolean(r.active), updatedAt: rTs };
      } else if (lTs > rTs) {
        mergedMap[qId] = { active: Boolean(l.active), updatedAt: lTs };
      } else {
        mergedMap[qId] = {
          active: Boolean((l && l.active) || (r && r.active)),
          updatedAt: Math.max(lTs, rTs)
        };
      }
    }
    return mergedMap;
  }

  function stableJsonEqual(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  /**
   * 仅提取需要跨设备同步的学习内容字段（不含本地 UI 筛选与跳转位置）。
   */
  function buildRemotePayload(state) {
    return {
      schemaVersion: SYNC_SCHEMA_VERSION,
      syncedAt: new Date().toISOString(),
      answers: state.answers || {},
      wrongIds: state.wrongIds || [],
      bookmarks: state.bookmarks || [],
      examHistory: state.examHistory || [],
      activeExam: state.activeExam || null,
      lab: {
        presetId: state.lab?.presetId || "perfect-numbers",
        code: state.lab?.code || "",
        stdin: state.lab?.stdin || "",
        files: state.lab?.files || {},
        updatedAt: Number(state.lab?.updatedAt) || 0
      },
      syncMeta: state.syncMeta || createEmptySyncMeta()
    };
  }

  /**
   * 字段级智能合并本地 state 与云端 payload。
   * 返回 { mergedState, localChanged, remoteNeedsUpdate }。
   */
  function mergeStates(localRaw, remoteRaw, defaultState) {
    const local = normalizeState(localRaw, defaultState);
    const remote = normalizeState(remoteRaw, defaultState);

    const resetAt = Math.max(local.syncMeta.resetAt || 0, remote.syncMeta.resetAt || 0);

    // 1. 合并 answers 与 answerTombstones
    const mergedAnswers = {};
    const mergedTombstones = {};
    const allAnswerIds = new Set([
      ...Object.keys(local.answers),
      ...Object.keys(remote.answers),
      ...Object.keys(local.syncMeta.answerTombstones),
      ...Object.keys(remote.syncMeta.answerTombstones)
    ]);

    for (const qId of allAnswerIds) {
      const lAns = local.answers[qId];
      const rAns = remote.answers[qId];
      const lTs = lAns && lAns.updatedAt > resetAt ? lAns.updatedAt : 0;
      const rTs = rAns && rAns.updatedAt > resetAt ? rAns.updatedAt : 0;
      const lTomb = Math.max(
        local.syncMeta.answerTombstones[qId] > resetAt ? local.syncMeta.answerTombstones[qId] : 0,
        remote.syncMeta.answerTombstones[qId] > resetAt ? remote.syncMeta.answerTombstones[qId] : 0
      );

      const bestAnsTs = Math.max(lTs, rTs);
      if (lTomb > bestAnsTs && lTomb > resetAt) {
        mergedTombstones[qId] = lTomb;
      } else if (bestAnsTs > resetAt) {
        mergedAnswers[qId] = rTs > lTs ? deepClone(rAns) : deepClone(lAns);
      }
    }

    // 2. 合并 wrongMeta & bookmarkMeta
    const mergedWrongMeta = mergeMetaFlagMaps(local.syncMeta.wrongMeta, remote.syncMeta.wrongMeta, resetAt);
    const mergedWrongIds = Object.keys(mergedWrongMeta).filter((id) => mergedWrongMeta[id].active);

    const mergedBookmarkMeta = mergeMetaFlagMaps(local.syncMeta.bookmarkMeta, remote.syncMeta.bookmarkMeta, resetAt);
    const mergedBookmarks = Object.keys(mergedBookmarkMeta).filter((id) => mergedBookmarkMeta[id].active);

    // 3. 合并 examHistory
    const historyMap = new Map();
    for (const h of [...local.examHistory, ...remote.examHistory]) {
      if (!h || !h.id) continue;
      const ts = Number(h.updatedAt) || parseExamTimestamp(h.id) || 1;
      if (ts <= resetAt) continue;
      const prev = historyMap.get(h.id);
      if (!prev || ts > prev.updatedAt) {
        historyMap.set(h.id, { ...deepClone(h), updatedAt: ts });
      }
    }
    const mergedHistory = [...historyMap.values()]
      .sort((a, b) => (parseExamTimestamp(b.id) || b.updatedAt) - (parseExamTimestamp(a.id) || a.updatedAt))
      .slice(0, 30);

    // 4. 合并 activeExam
    const lExamTs = local.activeExam ? local.syncMeta.activeExamUpdatedAt : 0;
    const rExamTs = remote.activeExam ? remote.syncMeta.activeExamUpdatedAt : 0;
    const clearedTs = Math.max(
      local.syncMeta.activeExamClearedAt > resetAt ? local.syncMeta.activeExamClearedAt : 0,
      remote.syncMeta.activeExamClearedAt > resetAt ? remote.syncMeta.activeExamClearedAt : 0
    );

    let mergedActiveExam = null;
    let mergedActiveExamUpdatedAt = 0;
    let mergedActiveExamClearedAt = clearedTs;

    if (clearedTs >= Math.max(lExamTs, rExamTs) && clearedTs > resetAt) {
      mergedActiveExam = null;
    } else if (Math.max(lExamTs, rExamTs) > resetAt) {
      if (rExamTs > lExamTs) {
        mergedActiveExam = deepClone(remote.activeExam);
        mergedActiveExamUpdatedAt = rExamTs;
      } else if (lExamTs > rExamTs) {
        mergedActiveExam = deepClone(local.activeExam);
        mergedActiveExamUpdatedAt = lExamTs;
      } else if (local.activeExam && remote.activeExam && local.activeExam.id === remote.activeExam.id) {
        const pickRemote = Boolean(remote.activeExam.submitted && !local.activeExam.submitted);
        mergedActiveExam = deepClone(pickRemote ? remote.activeExam : local.activeExam);
        mergedActiveExamUpdatedAt = Math.max(lExamTs, rExamTs);
      } else {
        mergedActiveExam = deepClone(local.activeExam || remote.activeExam);
        mergedActiveExamUpdatedAt = Math.max(lExamTs, rExamTs);
      }
    }

    // 5. 合并 lab 代码实验台
    const lLabTs = local.lab.updatedAt > resetAt ? local.lab.updatedAt : 0;
    const rLabTs = remote.lab.updatedAt > resetAt ? remote.lab.updatedAt : 0;
    const chosenLab = rLabTs > lLabTs ? remote.lab : local.lab;
    const mergedLab = {
      ...deepClone(local.lab),
      presetId: chosenLab.presetId,
      code: chosenLab.code,
      stdin: chosenLab.stdin,
      files: deepClone(chosenLab.files || {}),
      updatedAt: Math.max(lLabTs, rLabTs)
    };

    const mergedState = {
      ...deepClone(local),
      answers: mergedAnswers,
      wrongIds: mergedWrongIds,
      bookmarks: mergedBookmarks,
      examHistory: mergedHistory,
      activeExam: mergedActiveExam,
      lab: mergedLab,
      syncMeta: {
        schemaVersion: SYNC_SCHEMA_VERSION,
        resetAt,
        answerTombstones: mergedTombstones,
        wrongMeta: mergedWrongMeta,
        bookmarkMeta: mergedBookmarkMeta,
        activeExamUpdatedAt: mergedActiveExamUpdatedAt,
        activeExamClearedAt: mergedActiveExamClearedAt
      }
    };

    const localPayload = buildRemotePayload(local);
    const remotePayload = buildRemotePayload(remote);
    const mergedPayload = buildRemotePayload(mergedState);

    // 忽略 syncedAt 字段只比较实质数据
    const stripSyncedAt = (p) => ({ ...p, syncedAt: "" });
    const localChanged = !stableJsonEqual(stripSyncedAt(localPayload), stripSyncedAt(mergedPayload));
    const remoteNeedsUpdate = !stableJsonEqual(stripSyncedAt(remotePayload), stripSyncedAt(mergedPayload));

    return { mergedState, localChanged, remoteNeedsUpdate };
  }

  function sanitizeStateForExport(state) {
    const clean = deepClone(state);
    // 确保导出的学习记录绝对不含任何认证信息
    delete clean.accessToken;
    delete clean.auth;
    return clean;
  }

  // =========================================================================
  // Auth Storage & Configuration
  // =========================================================================
  function loadAuth() {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_AUTH };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_AUTH, ...(isPlainObject(parsed) ? parsed : {}) };
    } catch {
      return { ...DEFAULT_AUTH };
    }
  }

  function saveAuth(auth) {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getEffectiveConfig(auth) {
    const fileCfg = isPlainObject(window.EAL_SYNC_CONFIG) ? window.EAL_SYNC_CONFIG : {};
    const customId = String(auth?.customClientId || "").trim();
    const customUrl = String(auth?.customOAuthExchangeUrl || "").trim();
    return {
      githubClientId: customId || String(fileCfg.githubClientId || "").trim(),
      oauthExchangeUrl: (customUrl || String(fileCfg.oauthExchangeUrl || "").trim()).replace(/\/+$/, ""),
      gistFilename: String(fileCfg.gistFilename || DEFAULT_GIST_FILENAME).trim() || DEFAULT_GIST_FILENAME,
      gistDescription: String(fileCfg.gistDescription || DEFAULT_GIST_DESC).trim() || DEFAULT_GIST_DESC,
      autoSyncDebounceMs: Math.max(800, Number(fileCfg.autoSyncDebounceMs) || 2500),
      hasCustomOverride: Boolean(customId || customUrl)
    };
  }

  function isLocalFileProtocol() {
    return typeof window !== "undefined" && window.location && window.location.protocol === "file:";
  }

  function getCanonicalRedirectUri() {
    if (typeof window === "undefined" || !window.location) return "";
    if (window.location.protocol === "file:") return "";
    const cleanPath = window.location.pathname.replace(/\/index\.html$/i, "/");
    return `${window.location.origin}${cleanPath}`;
  }

  function generateRandomHex(bytesLen = 16) {
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const buf = new Uint8Array(bytesLen);
      crypto.getRandomValues(buf);
      return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
    }
    let out = "";
    for (let i = 0; i < bytesLen * 2; i += 1) {
      out += Math.floor(Math.random() * 16).toString(16);
    }
    return out;
  }

  // =========================================================================
  // Sync Controller (OAuth + Secret Gist)
  // =========================================================================
  function createController(hooks) {
    let auth = loadAuth();
    let status = "idle"; // idle | local_only | unconfigured | ready | syncing | synced | offline | auth_expired | error
    let statusMessage = "";
    let syncTimer = null;
    let inFlightPromise = null;
    let rerunRequested = false;

    function notifyStatus() {
      const cfg = getEffectiveConfig(auth);
      if (isLocalFileProtocol()) {
        status = "local_only";
      } else if (!auth.accessToken && status !== "auth_expired" && status !== "error") {
        status = cfg.githubClientId && cfg.oauthExchangeUrl ? "ready" : "unconfigured";
      }
      if (typeof hooks?.onStatusChange === "function") {
        hooks.onStatusChange(getSnapshot());
      }
    }

    function getSnapshot() {
      const cfg = getEffectiveConfig(auth);
      return {
        status,
        message: statusMessage,
        isFileProtocol: isLocalFileProtocol(),
        isConfigured: Boolean(cfg.githubClientId && cfg.oauthExchangeUrl),
        isLoggedIn: Boolean(auth.accessToken),
        user: auth.user,
        gistId: auth.gistId,
        gistUrl: auth.gistId ? `https://gist.github.com/${auth.gistId}` : "",
        lastSyncAt: auth.lastSyncAt,
        syncDirty: Boolean(auth.syncDirty),
        redirectUri: getCanonicalRedirectUri(),
        config: cfg,
        rawCustom: {
          customClientId: auth.customClientId || "",
          customOAuthExchangeUrl: auth.customOAuthExchangeUrl || ""
        }
      };
    }

    async function githubRequest(pathOrUrl, options = {}) {
      const url = pathOrUrl.startsWith("http") ? pathOrUrl : `${GITHUB_API_BASE}${pathOrUrl}`;
      const headers = {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options.headers || {})
      };
      if (auth.accessToken) {
        headers.Authorization = `Bearer ${auth.accessToken}`;
      }
      if (options.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
      }
      return fetch(url, { ...options, headers, cache: "no-store" });
    }

    async function fetchAuthenticatedUser() {
      const resp = await githubRequest("/user");
      if (resp.status === 401) {
        throw Object.assign(new Error("GitHub 授权已失效，请重新登录"), { code: "UNAUTHORIZED" });
      }
      if (!resp.ok) {
        throw new Error(`获取 GitHub 用户信息失败 (HTTP ${resp.status})`);
      }
      const data = await resp.json();
      auth.user = {
        login: data.login || "",
        name: data.name || data.login || "",
        avatarUrl: data.avatar_url || ""
      };
      saveAuth(auth);
      return auth.user;
    }

    async function readGistContent(gistObj, filename) {
      const fileEntry = gistObj?.files?.[filename];
      if (!fileEntry) return null;
      if (fileEntry.truncated && fileEntry.raw_url) {
        const rawResp = await fetch(fileEntry.raw_url, { cache: "no-store" });
        if (!rawResp.ok) throw new Error(`读取 Gist 原始内容失败 (HTTP ${rawResp.status})`);
        return JSON.parse(await rawResp.text());
      }
      if (typeof fileEntry.content === "string") {
        return JSON.parse(fileEntry.content);
      }
      return null;
    }

    async function findExistingGist(filename) {
      for (let page = 1; page <= 3; page += 1) {
        const resp = await githubRequest(`/gists?per_page=100&page=${page}`);
        if (resp.status === 401) {
          throw Object.assign(new Error("GitHub 授权已失效，请重新登录"), { code: "UNAUTHORIZED" });
        }
        if (!resp.ok) {
          throw new Error(`检索 Gist 列表失败 (HTTP ${resp.status})`);
        }
        const list = await resp.json();
        if (!Array.isArray(list) || list.length === 0) break;
        const secretMatch = list.find((g) => g.public === false && g.files && g.files[filename]);
        if (secretMatch) return secretMatch.id;
        const anyMatch = list.find((g) => g.files && g.files[filename]);
        if (anyMatch) return anyMatch.id;
        if (list.length < 100) break;
      }
      return "";
    }

    async function createArchiveGist(cfg, payload) {
      const resp = await githubRequest("/gists", {
        method: "POST",
        body: JSON.stringify({
          description: cfg.gistDescription,
          public: false,
          files: {
            [cfg.gistFilename]: {
              content: JSON.stringify(payload, null, 2)
            }
          }
        })
      });
      if (resp.status === 401) {
        throw Object.assign(new Error("GitHub 授权已失效，请重新登录"), { code: "UNAUTHORIZED" });
      }
      if (!resp.ok) {
        throw new Error(`创建私有 Gist 失败 (HTTP ${resp.status})`);
      }
      const created = await resp.json();
      auth.gistId = created.id || "";
      auth.lastRemoteUpdatedAt = created.updated_at || "";
      auth.lastRemoteEtag = resp.headers.get("ETag") || "";
      auth.lastSyncAt = Date.now();
      auth.syncDirty = false;
      saveAuth(auth);
      return created;
    }

    async function patchArchiveGist(gistId, cfg, payload) {
      const resp = await githubRequest(`/gists/${encodeURIComponent(gistId)}`, {
        method: "PATCH",
        body: JSON.stringify({
          description: cfg.gistDescription,
          files: {
            [cfg.gistFilename]: {
              content: JSON.stringify(payload, null, 2)
            }
          }
        })
      });
      if (resp.status === 401) {
        throw Object.assign(new Error("GitHub 授权已失效，请重新登录"), { code: "UNAUTHORIZED" });
      }
      if (!resp.ok) {
        throw new Error(`上传云端存档失败 (HTTP ${resp.status})`);
      }
      const updated = await resp.json();
      auth.lastRemoteUpdatedAt = updated.updated_at || "";
      auth.lastRemoteEtag = resp.headers.get("ETag") || "";
      auth.lastSyncAt = Date.now();
      auth.syncDirty = false;
      saveAuth(auth);
      return updated;
    }

    async function runSyncCycle(options = {}) {
      if (isLocalFileProtocol()) {
        status = "local_only";
        statusMessage = "当前通过 file:// 本地打开，使用浏览器本地存储";
        notifyStatus();
        return { ok: false, reason: "local_only" };
      }
      if (!auth.accessToken) {
        notifyStatus();
        return { ok: false, reason: "not_logged_in" };
      }

      const cfg = getEffectiveConfig(auth);
      status = "syncing";
      statusMessage = "正在与 GitHub 私有 Gist 同步...";
      notifyStatus();

      try {
        if (!auth.user?.login) {
          await fetchAuthenticatedUser();
        }

        const localState = hooks.getState();
        if (!auth.gistId) {
          const foundId = await findExistingGist(cfg.gistFilename);
          if (foundId) {
            auth.gistId = foundId;
            auth.lastRemoteEtag = "";
            saveAuth(auth);
          } else {
            const payload = buildRemotePayload(localState);
            await createArchiveGist(cfg, payload);
            status = "synced";
            statusMessage = "已创建私有 Gist 云存档并完成首次同步";
            notifyStatus();
            return { ok: true, action: "created" };
          }
        }

        const headers = {};
        if (!options.forcePull && auth.lastRemoteEtag) {
          headers["If-None-Match"] = auth.lastRemoteEtag;
        }
        const getResp = await githubRequest(`/gists/${encodeURIComponent(auth.gistId)}`, { headers });

        if (getResp.status === 401) {
          throw Object.assign(new Error("GitHub 授权已失效，请重新登录"), { code: "UNAUTHORIZED" });
        }
        if (getResp.status === 404) {
          // 云端 Gist 被手动删除后自动重建
          auth.gistId = "";
          auth.lastRemoteEtag = "";
          saveAuth(auth);
          const payload = buildRemotePayload(hooks.getState());
          await createArchiveGist(cfg, payload);
          status = "synced";
          statusMessage = "云端 Gist 不存在，已自动重建存档";
          notifyStatus();
          return { ok: true, action: "recreated" };
        }

        if (getResp.status === 304) {
          if (auth.syncDirty) {
            const latestLocal = hooks.getState();
            await patchArchiveGist(auth.gistId, cfg, buildRemotePayload(latestLocal));
            status = "synced";
            statusMessage = "已将本地更新同步到私有 Gist";
          } else {
            auth.lastSyncAt = Date.now();
            saveAuth(auth);
            status = "synced";
            statusMessage = "云端与本地已保持最新";
          }
          notifyStatus();
          return { ok: true, action: "up_to_date" };
        }

        if (!getResp.ok) {
          throw new Error(`读取云端存档失败 (HTTP ${getResp.status})`);
        }

        const gistData = await getResp.json();
        const remoteEtag = getResp.headers.get("ETag") || "";
        const remotePayload = await readGistContent(gistData, cfg.gistFilename);
        const latestLocal = hooks.getState();

        if (!remotePayload) {
          await patchArchiveGist(auth.gistId, cfg, buildRemotePayload(latestLocal));
          status = "synced";
          statusMessage = "云端存档已初始化并同步";
          notifyStatus();
          return { ok: true, action: "initialized" };
        }

        const { mergedState, localChanged, remoteNeedsUpdate } = mergeStates(
          latestLocal,
          remotePayload,
          hooks.defaultState
        );

        if (localChanged && typeof hooks.applyMergedState === "function") {
          hooks.applyMergedState(mergedState, { manual: Boolean(options.manual) });
        }

        if (remoteNeedsUpdate || auth.syncDirty) {
          await patchArchiveGist(auth.gistId, cfg, buildRemotePayload(mergedState));
        } else {
          auth.lastRemoteEtag = remoteEtag;
          auth.lastRemoteUpdatedAt = gistData.updated_at || "";
          auth.lastSyncAt = Date.now();
          auth.syncDirty = false;
          saveAuth(auth);
        }

        status = "synced";
        statusMessage = localChanged && remoteNeedsUpdate
          ? "已完成双端智能合并同步"
          : (localChanged ? "已拉取云端最新学习记录" : "学习记录已同步至云端");
        notifyStatus();
        return { ok: true, localChanged, remoteNeedsUpdate };
      } catch (err) {
        if (err && err.code === "UNAUTHORIZED") {
          auth.accessToken = "";
          auth.lastRemoteEtag = "";
          saveAuth(auth);
          status = "auth_expired";
          statusMessage = err.message || "GitHub 登录授权已失效，请重新登录";
        } else if (typeof navigator !== "undefined" && navigator.onLine === false) {
          auth.syncDirty = true;
          saveAuth(auth);
          status = "offline";
          statusMessage = "当前离线，进度已暂存本地，联网后自动同步";
        } else {
          auth.syncDirty = true;
          saveAuth(auth);
          status = "error";
          statusMessage = err?.message || "云同步请求失败（可能是 GitHub 网络波动，本地进度不受影响）";
        }
        notifyStatus();
        return { ok: false, error: statusMessage };
      }
    }

    async function syncNow(options = {}) {
      if (inFlightPromise) {
        rerunRequested = true;
        return inFlightPromise;
      }
      inFlightPromise = (async () => {
        let lastResult = await runSyncCycle(options);
        while (rerunRequested) {
          rerunRequested = false;
          lastResult = await runSyncCycle(options);
        }
        return lastResult;
      })();
      try {
        return await inFlightPromise;
      } finally {
        inFlightPromise = null;
      }
    }

    function markLocalDirty(immediate = false) {
      if (!auth.accessToken || isLocalFileProtocol()) return;
      auth.syncDirty = true;
      saveAuth(auth);
      if (status !== "syncing") {
        notifyStatus();
      }
      if (syncTimer) clearTimeout(syncTimer);
      const delay = immediate ? 300 : getEffectiveConfig(auth).autoSyncDebounceMs;
      syncTimer = setTimeout(() => {
        syncTimer = null;
        syncNow();
      }, delay);
    }

    function startOAuthLogin() {
      if (isLocalFileProtocol()) {
        return { ok: false, error: "当前是本地 file:// 打开，请部署到 GitHub Pages 后使用 GitHub 登录同步。" };
      }
      const cfg = getEffectiveConfig(auth);
      if (!cfg.githubClientId || !cfg.oauthExchangeUrl) {
        return { ok: false, needsConfig: true, error: "请先在配置中填入 GitHub Client ID 与 OAuth 换密接口地址。" };
      }
      const stateToken = generateRandomHex(16);
      try {
        sessionStorage.setItem(OAUTH_STATE_SESSION_KEY, stateToken);
      } catch {
        // Fallback when sessionStorage is blocked
      }
      const params = new URLSearchParams({
        client_id: cfg.githubClientId,
        redirect_uri: getCanonicalRedirectUri(),
        scope: "gist",
        state: stateToken
      });
      window.location.assign(`${GITHUB_OAUTH_AUTHORIZE_URL}?${params.toString()}`);
      return { ok: true };
    }

    async function handleOAuthCallbackIfPresent() {
      if (isLocalFileProtocol() || typeof window === "undefined") return false;
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const returnedState = url.searchParams.get("state");
      const oauthError = url.searchParams.get("error");
      const oauthErrorDesc = url.searchParams.get("error_description");

      if (!code && !oauthError) return false;

      // 清理地址栏上的 OAuth 一次性参数，避免刷新时重复提交失效 code
      url.searchParams.delete("code");
      url.searchParams.delete("state");
      url.searchParams.delete("error");
      url.searchParams.delete("error_description");
      window.history.replaceState({}, document.title, url.toString());

      let expectedState = "";
      try {
        expectedState = sessionStorage.getItem(OAUTH_STATE_SESSION_KEY) || "";
        sessionStorage.removeItem(OAUTH_STATE_SESSION_KEY);
      } catch {
        expectedState = "";
      }

      if (oauthError) {
        status = "error";
        statusMessage = oauthError === "access_denied"
          ? "已取消 GitHub 授权登录"
          : `GitHub 授权失败：${oauthErrorDesc || oauthError}`;
        notifyStatus();
        return true;
      }

      if (!expectedState || returnedState !== expectedState) {
        status = "error";
        statusMessage = "安全校验失败（OAuth state 不匹配），请重新点击登录";
        notifyStatus();
        return true;
      }

      const cfg = getEffectiveConfig(auth);
      if (!cfg.oauthExchangeUrl) {
        status = "error";
        statusMessage = "未配置 OAuth 换密接口地址，无法完成登录";
        notifyStatus();
        return true;
      }

      status = "syncing";
      statusMessage = "正在完成 GitHub 登录验证...";
      notifyStatus();

      try {
        const resp = await fetch(cfg.oauthExchangeUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            code,
            redirect_uri: getCanonicalRedirectUri()
          })
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.access_token) {
          throw new Error(data.error_description || data.error || `OAuth 换取令牌失败 (HTTP ${resp.status})`);
        }
        auth.accessToken = data.access_token;
        auth.user = null;
        auth.gistId = "";
        auth.lastRemoteEtag = "";
        auth.syncDirty = true;
        saveAuth(auth);
        await syncNow({ forcePull: true, manual: true });
      } catch (err) {
        status = "error";
        statusMessage = err?.message || "GitHub 登录交换令牌失败";
        notifyStatus();
      }
      return true;
    }

    function saveCustomConfig(clientId, exchangeUrl) {
      auth.customClientId = String(clientId || "").trim();
      auth.customOAuthExchangeUrl = String(exchangeUrl || "").trim().replace(/\/+$/, "");
      saveAuth(auth);
      if (!auth.accessToken && status === "error") {
        status = "idle";
      }
      notifyStatus();
    }

    function clearCustomConfig() {
      auth.customClientId = "";
      auth.customOAuthExchangeUrl = "";
      saveAuth(auth);
      if (!auth.accessToken && status === "error") {
        status = "idle";
      }
      notifyStatus();
    }

    function logout() {
      if (syncTimer) {
        clearTimeout(syncTimer);
        syncTimer = null;
      }
      auth.accessToken = "";
      auth.user = null;
      auth.gistId = "";
      auth.lastSyncAt = 0;
      auth.lastRemoteUpdatedAt = "";
      auth.lastRemoteEtag = "";
      auth.syncDirty = false;
      saveAuth(auth);
      status = "ready";
      statusMessage = "已退出 GitHub 云同步（本地学习记录保留）";
      notifyStatus();
    }

    async function boot() {
      notifyStatus();
      if (isLocalFileProtocol()) return;

      const handledCallback = await handleOAuthCallbackIfPresent();
      if (!handledCallback && auth.accessToken) {
        syncNow();
      }

      if (typeof window !== "undefined") {
        window.addEventListener("online", () => {
          if (auth.accessToken && auth.syncDirty) {
            syncNow();
          }
        });
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible" && auth.accessToken) {
            // 距上次同步超过 15 秒切回页面时静默检查更新
            if (Date.now() - (auth.lastSyncAt || 0) > 15000) {
              syncNow();
            }
          }
        });
      }
    }

    return {
      boot,
      syncNow,
      markLocalDirty,
      startOAuthLogin,
      saveCustomConfig,
      clearCustomConfig,
      logout,
      getSnapshot
    };
  }

  window.EALSync = {
    createController,
    normalizeState,
    mergeStates,
    buildRemotePayload,
    sanitizeStateForExport,
    createEmptySyncMeta
  };
})();
