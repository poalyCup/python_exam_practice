"""Offline unit & mocked integration tests for GitHub OAuth + Secret Gist sync."""

from __future__ import annotations

import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

APP_DIR = Path(__file__).resolve().parent.parent


def _find_js_runtime() -> tuple[str, str]:
    node_bin = shutil.which("node")
    if node_bin:
        return ("node", node_bin)
    jsc_bin = Path("/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc")
    if jsc_bin.is_file():
        return ("jsc", str(jsc_bin))
    raise RuntimeError("Need either node or JavaScriptCore (jsc) to run JS sync tests.")


def _run_js_test_suite(test_js_body: str) -> dict:
    runtime_kind, runtime_bin = _find_js_runtime()
    sync_cfg = str(APP_DIR / "js" / "sync_config.js")
    sync_js = str(APP_DIR / "js" / "sync.js")
    worker_src = (APP_DIR / "deploy" / "oauth-relay" / "cloudflare-worker.js").read_text(encoding="utf-8")
    # Convert ES module export in worker script to a plain object for runtime testing
    worker_eval_src = worker_src.replace("export default {", "const WORKER_HANDLER = {")

    prelude = (
        "var window = globalThis;\n"
        "function makeStorage() {\n"
        "  const map = new Map();\n"
        "  return {\n"
        "    getItem(k) { return map.has(k) ? map.get(k) : null; },\n"
        "    setItem(k, v) { map.set(String(k), String(v)); },\n"
        "    removeItem(k) { map.delete(k); },\n"
        "    clear() { map.clear(); }\n"
        "  };\n"
        "}\n"
        "var localStorage = makeStorage();\n"
        "var sessionStorage = makeStorage();\n"
        "var document = {\n"
        "  title: 'Test',\n"
        "  visibilityState: 'visible',\n"
        "  addEventListener() {}\n"
        "};\n"
        "var navigator = { onLine: true };\n"
        "var location = {\n"
        "  protocol: 'https:',\n"
        "  origin: 'https://tester.github.io',\n"
        "  pathname: '/python-exam-practice/',\n"
        "  href: 'https://tester.github.io/python-exam-practice/',\n"
        "  search: '',\n"
        "  assign(u) { globalThis.__navigatedUrl = u; }\n"
        "};\n"
        "window.location = location;\n"
        "var history = {\n"
        "  replaceState(_s, _t, u) { location.href = u; globalThis.__replacedUrl = u; }\n"
        "};\n"
        "window.history = history;\n"
        "window.addEventListener = () => {};\n"
        "function assert(cond, msg) { if (!cond) throw new Error('ASSERT FAILED: ' + msg); }\n"
    )

    if runtime_kind == "node":
        # Polyfill print for compatibility with jsc output style
        prelude = "const print = console.log;\n" + prelude

    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as pre_f, \
         tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as worker_f, \
         tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as test_f:
        pre_f.write(prelude)
        worker_f.write(worker_eval_src)
        test_f.write(test_js_body)
        pre_path, worker_path, test_path = pre_f.name, worker_f.name, test_f.name

    try:
        if runtime_kind == "node":
            runner_code = (
                "const fs = require('fs');\n"
                "const vm = require('vm');\n"
                f"for (const p of {json.dumps([pre_path, sync_cfg, sync_js, worker_path, test_path])}) {{\n"
                "  vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: p });\n"
                "}\n"
            )
            proc = subprocess.run(
                [runtime_bin, "-e", runner_code],
                cwd=str(APP_DIR),
                capture_output=True,
                text=True,
                encoding="utf-8",
            )
        else:
            proc = subprocess.run(
                [runtime_bin, pre_path, sync_cfg, sync_js, worker_path, test_path],
                cwd=str(APP_DIR),
                capture_output=True,
                text=True,
                encoding="utf-8",
            )
        if proc.returncode != 0:
            raise AssertionError(f"JS suite failed ({runtime_kind}):\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}")
        lines = [ln.strip() for ln in proc.stdout.splitlines() if ln.strip()]
        assert lines, f"JS suite produced no output ({runtime_kind}). STDERR:\n{proc.stderr}"
        try:
            return json.loads(lines[-1])
        except json.JSONDecodeError as exc:
            raise AssertionError(
                f"JS suite failed ({runtime_kind}):\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}"
            ) from exc
    finally:
        for p in (pre_path, worker_path, test_path):
            Path(p).unlink(missing_ok=True)


JS_TESTS = r"""
const DEFAULT_STATE = {
  answers: {},
  wrongIds: [],
  bookmarks: [],
  examHistory: [],
  activeExam: null,
  filters: { chapter: "all", type: "all", ability: "all", sourceGroup: "all", mode: "all", inSyllabusOnly: true, search: "" },
  currentPracticeId: null,
  syllabusTab: "chapters",
  syllabusChapter: 1,
  cheatsheetCat: "builtins",
  reviewTab: "wrong",
  reviewChapter: "all",
  lab: {
    presetId: "perfect-numbers",
    code: "print(1)",
    stdin: "",
    activeRightTab: "output",
    files: { "data.txt": "abc" },
    updatedAt: 0
  },
  syncMeta: EALSync.createEmptySyncMeta()
};

// 1. Test normalizeState with legacy backup (missing syncMeta)
{
  const legacy = {
    answers: { "ch1_q1": { status: "wrong", userAnswer: 2, updatedAt: 500 } },
    wrongIds: ["ch1_q1"],
    bookmarks: ["ch1_q2"],
    examHistory: [{ id: "exam_1000", score: 82, total: 100, durationUsedSec: 1200 }]
  };
  const norm = EALSync.normalizeState(legacy, DEFAULT_STATE);
  assert(norm.wrongIds.includes("ch1_q1"), "legacy wrongIds preserved");
  assert(norm.syncMeta.wrongMeta["ch1_q1"].active === true, "legacy wrongMeta backfilled");
  assert(norm.syncMeta.bookmarkMeta["ch1_q2"].active === true, "legacy bookmarkMeta backfilled");
  assert(norm.examHistory[0].updatedAt === 1000, "legacy examHistory timestamp parsed");
}

// 2. Test mergeStates: disjoint answers + conflict resolution + tombstones + wrong/bookmark removal + lab + reset
{
  const devA = EALSync.normalizeState({
    answers: {
      "q1": { status: "wrong", userAnswer: 1, updatedAt: 100 },
      "q2": { status: "correct", userAnswer: 0, updatedAt: 150 },
      "q3": { status: "correct", userAnswer: 1, updatedAt: 100 }
    },
    wrongIds: ["q1"],
    bookmarks: ["q1", "q2"],
    examHistory: [{ id: "exam_100", score: 70, total: 100, durationUsedSec: 900, updatedAt: 100 }],
    activeExam: { id: "exam_300", startedAtMs: 300, durationSec: 9000, items: [], currentIndex: 1, responses: { q1: 2 }, flagged: [], submitted: false, grading: null, updatedAt: 350 },
    filters: { chapter: "2" },
    lab: { presetId: "blank", code: "print('A')", stdin: "", files: { "data.txt": "A" }, updatedAt: 120 },
    syncMeta: {
      schemaVersion: 2,
      resetAt: 0,
      answerTombstones: { "q4": 250 },
      wrongMeta: {
        "q1": { active: true, updatedAt: 100 },
        "q5": { active: false, updatedAt: 280 }
      },
      bookmarkMeta: {
        "q1": { active: true, updatedAt: 100 },
        "q2": { active: false, updatedAt: 260 }
      },
      activeExamUpdatedAt: 350,
      activeExamClearedAt: 0
    }
  }, DEFAULT_STATE);

  const devB = EALSync.normalizeState({
    answers: {
      "q1": { status: "correct", userAnswer: 3, updatedAt: 220 },
      "q4": { status: "correct", userAnswer: 0, updatedAt: 180 },
      "q6": { status: "wrong", userAnswer: 1, updatedAt: 240 }
    },
    wrongIds: ["q5", "q6"],
    bookmarks: ["q2", "q6"],
    examHistory: [
      { id: "exam_100", score: 75, total: 100, durationUsedSec: 900, updatedAt: 290 },
      { id: "exam_200", score: 88, total: 100, durationUsedSec: 1100, updatedAt: 200 }
    ],
    activeExam: { id: "exam_300", startedAtMs: 300, durationSec: 9000, items: [], currentIndex: 0, responses: {}, flagged: [], submitted: false, grading: null, updatedAt: 310 },
    filters: { chapter: "8" },
    lab: { presetId: "numpy-demo", code: "print('B')", stdin: "inB", files: { "data.txt": "B" }, updatedAt: 270 },
    syncMeta: {
      schemaVersion: 2,
      resetAt: 0,
      answerTombstones: {},
      wrongMeta: {
        "q5": { active: true, updatedAt: 150 },
        "q6": { active: true, updatedAt: 240 }
      },
      bookmarkMeta: {
        "q2": { active: true, updatedAt: 150 },
        "q6": { active: true, updatedAt: 240 }
      },
      activeExamUpdatedAt: 310,
      activeExamClearedAt: 0
    }
  }, DEFAULT_STATE);

  const res = EALSync.mergeStates(devA, devB, DEFAULT_STATE);
  const m = res.mergedState;
  assert(res.localChanged === true && res.remoteNeedsUpdate === true, "both sides changed");
  assert(m.answers["q1"].status === "correct" && m.answers["q1"].updatedAt === 220, "newer answer wins");
  assert(m.answers["q2"].updatedAt === 150, "devA unique answer kept");
  assert(m.answers["q3"].updatedAt === 100, "devA q3 kept");
  assert(!m.answers["q4"], "q4 deleted by tombstone at 250 > 180");
  assert(m.answers["q6"].updatedAt === 240, "devB q6 kept");
  assert(!m.wrongIds.includes("q5"), "q5 removed from wrongIds at 280 > 150");
  assert(m.wrongIds.includes("q6") && m.wrongIds.includes("q1"), "q1 and q6 remain in wrongIds");
  assert(!m.bookmarks.includes("q2"), "q2 unbookmarked at 260 > 150");
  assert(m.bookmarks.includes("q1") && m.bookmarks.includes("q6"), "q1 & q6 bookmarked");
  assert(m.examHistory.length === 2 && m.examHistory[0].id === "exam_200", "examHistory merged & sorted");
  assert(m.examHistory.find((h) => h.id === "exam_100").score === 75, "newer exam score kept");
  assert(m.activeExam && m.activeExam.responses.q1 === 2, "newer activeExam kept");
  assert(m.lab.code === "print('B')" && m.lab.files["data.txt"] === "B", "newer lab won");
  assert(m.filters.chapter === "2", "local UI filters stay local");

  // Test global reset propagation
  const wiped = EALSync.normalizeState({
    ...DEFAULT_STATE,
    syncMeta: { ...EALSync.createEmptySyncMeta(), resetAt: 1000 }
  }, DEFAULT_STATE);
  const afterReset = EALSync.mergeStates(m, wiped, DEFAULT_STATE);
  assert(Object.keys(afterReset.mergedState.answers).length === 0, "resetAt clears older answers");
  assert(afterReset.mergedState.wrongIds.length === 0, "resetAt clears older wrongIds");
  assert(afterReset.mergedState.examHistory.length === 0, "resetAt clears older examHistory");
  assert(afterReset.mergedState.activeExam === null, "resetAt clears older activeExam");
}

// 3. Test sanitizeStateForExport
{
  const dirty = { ...DEFAULT_STATE, accessToken: "secret_tok", auth: { token: "x" } };
  const clean = EALSync.sanitizeStateForExport(dirty);
  assert(!("accessToken" in clean) && !("auth" in clean), "export strips auth fields");
}

// 3b. Test sewing subpage state sync merge, tombstones, independent reset, and legacy compatibility
{
  const sewDevA = EALSync.normalizeState({
    answers: { "ch1_q1": { status: "correct", userAnswer: 0, updatedAt: 100 } },
    sewing: {
      answers: {
        "1": { choice: "A", isCorrect: false, updatedAt: 100 },
        "2": { choice: "B", isCorrect: true, updatedAt: 200 }
      },
      wrongIds: ["1"],
      bookmarks: ["1", "2"],
      examHistory: [{ id: "exam_500", total: 100, right: 85, score: 85, durationUsedSec: 600, updatedAt: 500 }],
      syncMeta: {
        schemaVersion: 2,
        resetAt: 0,
        answerTombstones: { "3": 260 },
        wrongMeta: { "1": { active: true, updatedAt: 100 }, "4": { active: false, updatedAt: 300 } },
        bookmarkMeta: { "1": { active: true, updatedAt: 100 }, "2": { active: false, updatedAt: 250 } }
      }
    }
  }, DEFAULT_STATE);

  // Remote legacy payload (missing `sewing` field entirely) should merge cleanly without wiping local sewing progress
  const legacyRemote = {
    answers: { "ch1_q2": { status: "correct", userAnswer: 1, updatedAt: 120 } },
    syncMeta: EALSync.createEmptySyncMeta()
  };
  const legacyMerged = EALSync.mergeStates(sewDevA, legacyRemote, DEFAULT_STATE);
  assert(legacyMerged.mergedState.sewing.answers["2"].choice === "B", "legacy Gist preserves local sewing answers");
  assert(legacyMerged.remoteNeedsUpdate === true && legacyMerged.localChanged === true, "both Python and sewing merge together");

  const sewDevB = EALSync.normalizeState({
    sewing: {
      answers: {
        "1": { choice: "B", isCorrect: true, updatedAt: 220 },
        "3": { choice: "A", isCorrect: true, updatedAt: 180 },
        "5": { choice: "正确", isCorrect: true, updatedAt: 240 }
      },
      wrongIds: ["4", "5"],
      bookmarks: ["2", "5"],
      examHistory: [{ id: "exam_600", total: 50, right: 45, score: 90, durationUsedSec: 400, updatedAt: 600 }],
      syncMeta: {
        schemaVersion: 2,
        resetAt: 0,
        answerTombstones: {},
        wrongMeta: { "4": { active: true, updatedAt: 150 }, "5": { active: true, updatedAt: 240 } },
        bookmarkMeta: { "2": { active: true, updatedAt: 150 }, "5": { active: true, updatedAt: 240 } }
      }
    }
  }, DEFAULT_STATE);

  const sewRes = EALSync.mergeStates(sewDevA, sewDevB, DEFAULT_STATE);
  const ms = sewRes.mergedState.sewing;
  assert(ms.answers["1"].choice === "B" && ms.answers["1"].isCorrect === true, "newer sewing answer wins");
  assert(!ms.answers["3"], "sewing tombstone at 260 removes older answer at 180");
  assert(ms.answers["5"].choice === "正确", "remote sewing answer merged");
  assert(!ms.wrongIds.includes("4"), "sewing wrongMeta removal at 300 > 150 wins");
  assert(ms.wrongIds.includes("5"), "sewing wrongId 5 kept");
  assert(!ms.bookmarks.includes("2") && ms.bookmarks.includes("1") && ms.bookmarks.includes("5"), "sewing bookmarks merged");
  assert(ms.examHistory.length === 2 && ms.examHistory[0].id === "exam_600", "sewing examHistory merged");

  // Resetting sewing does NOT wipe Python answers
  const sewReset = EALSync.normalizeState({
    ...sewRes.mergedState,
    sewing: {
      answers: {},
      wrongIds: [],
      bookmarks: [],
      examHistory: [],
      syncMeta: { schemaVersion: 2, resetAt: 1000, answerTombstones: {}, wrongMeta: {}, bookmarkMeta: {} }
    }
  }, DEFAULT_STATE);
  const afterSewReset = EALSync.mergeStates(sewRes.mergedState, sewReset, DEFAULT_STATE);
  assert(Object.keys(afterSewReset.mergedState.sewing.answers).length === 0, "sewing resetAt clears sewing answers");
  assert(Boolean(afterSewReset.mergedState.answers["ch1_q1"]), "sewing reset preserves Python answers");
}

// 4. Test OAuth + Secret Gist Controller lifecycle & Cloudflare Worker handler
async function runAsyncTests() {
  // 4a. Test Cloudflare Worker OAuth relay
  const env = {
    GITHUB_CLIENT_ID: "cid_test_123",
    GITHUB_CLIENT_SECRET: "csecret_never_leak",
    ALLOWED_ORIGINS: "https://tester.github.io"
  };

  globalThis.fetch = async (url, init) => {
    assert(url === "https://github.com/login/oauth/access_token", "worker calls GitHub token URL");
    const body = JSON.parse(init.body);
    assert(body.client_secret === "csecret_never_leak", "worker injects secret");
    assert(body.code === "valid_code_1", "worker forwards code");
    return {
      ok: true,
      status: 200,
      headers: { get: () => "" },
      async json() { return { access_token: "gho_test_token_999", token_type: "bearer", scope: "gist" }; }
    };
  };

  // Disallowed origin -> 403
  const r403 = await WORKER_HANDLER.fetch(
    new Request("https://relay.workers.dev/", { method: "POST", headers: { Origin: "https://evil.example" }, body: "{}" }),
    env
  );
  assert(r403.status === 403, "disallowed origin blocked");

  // Preflight OPTIONS -> 204
  const rOpt = await WORKER_HANDLER.fetch(
    new Request("https://relay.workers.dev/", { method: "OPTIONS", headers: { Origin: "https://tester.github.io" } }),
    env
  );
  assert(rOpt.status === 204 && rOpt.headers.get("Access-Control-Allow-Origin") === "https://tester.github.io", "OPTIONS preflight ok");

  // Valid POST -> 200 without leaking client_secret
  const rOk = await WORKER_HANDLER.fetch(
    new Request("https://relay.workers.dev/", {
      method: "POST",
      headers: { Origin: "https://tester.github.io", "Content-Type": "application/json" },
      body: JSON.stringify({ code: "valid_code_1", redirect_uri: "https://tester.github.io/python-exam-practice/" })
    }),
    env
  );
  const rOkJson = await rOk.json();
  assert(rOk.status === 200 && rOkJson.access_token === "gho_test_token_999", "worker returns token");
  assert(!JSON.stringify(rOkJson).includes("csecret_never_leak"), "worker response never leaks secret");

  // 4b. Test EALSync.createController OAuth login -> create Gist -> second device sync
  localStorage.clear();
  sessionStorage.clear();
  window.EAL_SYNC_CONFIG.githubClientId = "cid_test_123";
  window.EAL_SYNC_CONFIG.oauthExchangeUrl = "https://relay.workers.dev";

  let currentState = EALSync.normalizeState({
    answers: { "ch1_q1": { status: "correct", userAnswer: 0, updatedAt: 1111 } }
  }, DEFAULT_STATE);

  const gistsDb = {};
  let nextGistSeq = 1;

  globalThis.fetch = async (url, init = {}) => {
    if (url === "https://relay.workers.dev") {
      return {
        ok: true,
        status: 200,
        headers: { get: () => "" },
        async json() { return { access_token: "gho_device_tok", token_type: "bearer", scope: "gist" }; }
      };
    }
    if (url === "https://api.github.com/user") {
      return {
        ok: true,
        status: 200,
        headers: { get: () => "" },
        async json() { return { login: "poalyCup", name: "poalyCup", avatar_url: "" }; }
      };
    }
    if (url.startsWith("https://api.github.com/gists?")) {
      const items = Object.values(gistsDb);
      return {
        ok: true,
        status: 200,
        headers: { get: () => "" },
        async json() { return items; }
      };
    }
    if (url === "https://api.github.com/gists" && init.method === "POST") {
      const body = JSON.parse(init.body);
      assert(body.public === false, "created Gist must be Secret (public: false)");
      const id = "gist_" + nextGistSeq++;
      gistsDb[id] = {
        id,
        public: false,
        description: body.description,
        updated_at: "2026-12-12T14:00:00Z",
        etag: '"etag_1"',
        files: {
          "eal_py08074_progress_v1.json": { content: body.files["eal_py08074_progress_v1.json"].content }
        }
      };
      return {
        ok: true,
        status: 201,
        headers: { get: (k) => (k === "ETag" ? '"etag_1"' : "") },
        async json() { return gistsDb[id]; }
      };
    }
    if (url.startsWith("https://api.github.com/gists/gist_")) {
      const id = url.split("/").pop();
      const g = gistsDb[id];
      if (!g) return { ok: false, status: 404, headers: { get: () => "" }, async json() { return {}; } };
      if ((init.method || "GET") === "GET") {
        const inm = init.headers?.["If-None-Match"];
        if (inm && inm === g.etag) {
          return { ok: false, status: 304, headers: { get: () => g.etag }, async json() { return {}; } };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: (k) => (k === "ETag" ? g.etag : "") },
          async json() { return g; }
        };
      }
      if (init.method === "PATCH") {
        const body = JSON.parse(init.body);
        g.files["eal_py08074_progress_v1.json"].content = body.files["eal_py08074_progress_v1.json"].content;
        g.etag = '"etag_2"';
        return {
          ok: true,
          status: 200,
          headers: { get: (k) => (k === "ETag" ? g.etag : "") },
          async json() { return g; }
        };
      }
    }
    throw new Error("Unexpected fetch: " + url);
  };

  let lastStatusSnap = null;
  const ctrl1 = EALSync.createController({
    defaultState: DEFAULT_STATE,
    getState: () => currentState,
    applyMergedState: (m) => { currentState = m; },
    onStatusChange: (s) => { lastStatusSnap = s; }
  });

  // Start login on device 1
  const loginRes = ctrl1.startOAuthLogin();
  assert(loginRes.ok === true, "startOAuthLogin succeeds");
  const authUrl = new URL(globalThis.__navigatedUrl);
  const stateParam = authUrl.searchParams.get("state");
  assert(authUrl.searchParams.get("scope") === "gist", "requests minimal gist scope");
  assert(Boolean(stateParam), "state param generated");

  // Simulate GitHub callback redirect
  location.href = `https://tester.github.io/python-exam-practice/?code=cb_code_1&state=${stateParam}`;
  await ctrl1.boot();
  assert(!location.href.includes("code="), "callback cleans code from URL");
  assert(ctrl1.getSnapshot().isLoggedIn && ctrl1.getSnapshot().user.login === "poalyCup", "device 1 logged in");
  assert(Object.keys(gistsDb).length === 1, "created exactly 1 secret Gist");
  const authStored = JSON.parse(localStorage.getItem("eal_py08074_sync_auth_v1"));
  assert(authStored.accessToken === "gho_device_tok", "token stored in auth key");

  // Simulate Device 2 (fresh localStorage, answers ch2_q1 locally before login, then logs in and syncs)
  localStorage.clear();
  sessionStorage.clear();
  let dev2State = EALSync.normalizeState({
    answers: { "ch2_q1": { status: "wrong", userAnswer: 1, updatedAt: 2222 } },
    wrongIds: ["ch2_q1"]
  }, DEFAULT_STATE);

  const ctrl2 = EALSync.createController({
    defaultState: DEFAULT_STATE,
    getState: () => dev2State,
    applyMergedState: (m) => { dev2State = m; },
    onStatusChange: () => {}
  });
  ctrl2.startOAuthLogin();
  const state2 = new URL(globalThis.__navigatedUrl).searchParams.get("state");
  location.href = `https://tester.github.io/python-exam-practice/?code=cb_code_2&state=${state2}`;
  await ctrl2.boot();

  assert(Boolean(dev2State.answers["ch1_q1"]) && Boolean(dev2State.answers["ch2_q1"]), "device 2 has both ch1_q1 and ch2_q1");
  assert(dev2State.wrongIds.includes("ch2_q1"), "device 2 keeps wrongIds");

  // Device 1 syncs again -> pulls ch2_q1 from Gist!
  // Re-seed device 1 auth to simulate separate device
  localStorage.setItem("eal_py08074_sync_auth_v1", JSON.stringify(authStored));
  const ctrl1Reloaded = EALSync.createController({
    defaultState: DEFAULT_STATE,
    getState: () => currentState,
    applyMergedState: (m) => { currentState = m; },
    onStatusChange: () => {}
  });
  await ctrl1Reloaded.syncNow({ manual: true });
  assert(Boolean(currentState.answers["ch2_q1"]), "device 1 pulled ch2_q1 from device 2");

  // 4c. Test 401 token expiry keeps local state safe
  globalThis.fetch = async () => ({ ok: false, status: 401, headers: { get: () => "" }, async json() { return {}; } });
  const expRes = await ctrl1Reloaded.syncNow({ forcePull: true });
  assert(!expRes.ok && ctrl1Reloaded.getSnapshot().status === "auth_expired", "401 moves to auth_expired");
  assert(Boolean(currentState.answers["ch1_q1"]) && Boolean(currentState.answers["ch2_q1"]), "local study progress untouched on 401");

  print(JSON.stringify({ ok: true, gistCount: Object.keys(gistsDb).length, status: lastStatusSnap?.status }));
}

runAsyncTests().catch((err) => {
  print("ASYNC TEST ERROR: " + String(err) + "\n" + (err && err.stack ? err.stack : ""));
  throw err;
});
if (typeof drainMicrotasks === "function") {
  drainMicrotasks();
}
"""


def test_js_sync_and_worker() -> None:
    # Provide minimal Web API polyfills (Request/Response/URL/URLSearchParams) if running on bare jsc
    jsc_polyfill = """
if (typeof Request === "undefined") {
  globalThis.Request = class Request {
    constructor(url, init = {}) {
      this.url = url;
      this.method = (init.method || "GET").toUpperCase();
      this._body = init.body || "";
      const hdrs = new Map();
      for (const [k, v] of Object.entries(init.headers || {})) {
        hdrs.set(k.toLowerCase(), String(v));
      }
      this.headers = { get: (k) => hdrs.get(String(k).toLowerCase()) || null };
    }
    async json() { return JSON.parse(this._body); }
  };
}
if (typeof Response === "undefined") {
  globalThis.Response = class Response {
    constructor(body, init = {}) {
      this._body = body;
      this.status = init.status || 200;
      const hdrs = new Map();
      for (const [k, v] of Object.entries(init.headers || {})) {
        hdrs.set(k.toLowerCase(), String(v));
      }
      this.headers = { get: (k) => hdrs.get(String(k).toLowerCase()) || null };
    }
    async json() { return JSON.parse(this._body); }
  };
}
if (typeof URLSearchParams === "undefined") {
  globalThis.URLSearchParams = class URLSearchParams {
    constructor(init = "") {
      this._pairs = [];
      if (typeof init === "string") {
        const clean = init.startsWith("?") ? init.slice(1) : init;
        for (const part of clean ? clean.split("&") : []) {
          if (!part) continue;
          const idx = part.indexOf("=");
          const k = decodeURIComponent(idx >= 0 ? part.slice(0, idx) : part);
          const v = decodeURIComponent(idx >= 0 ? part.slice(idx + 1) : "");
          this._pairs.push([k, v]);
        }
      } else if (init && typeof init === "object") {
        for (const [k, v] of Object.entries(init)) this._pairs.push([String(k), String(v)]);
      }
    }
    get(k) { const f = this._pairs.find(([pk]) => pk === k); return f ? f[1] : null; }
    set(k, v) { this.delete(k); this._pairs.push([String(k), String(v)]); }
    delete(k) { this._pairs = this._pairs.filter(([pk]) => pk !== k); }
    toString() { return this._pairs.map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(v)).join("&"); }
  };
}
if (typeof URL === "undefined") {
  globalThis.URL = class URL {
    constructor(raw) {
      const m = /^([a-zA-Z]+:\\/\\/[^/?#]+)([^?#]*)(\\?[^#]*)?(#.*)?$/.exec(String(raw));
      if (!m) throw new Error("Invalid URL: " + raw);
      this._base = m[1];
      this.pathname = m[2] || "/";
      this.search = m[3] || "";
      this.hash = m[4] || "";
      this.searchParams = new URLSearchParams(this.search);
    }
    toString() {
      const q = this.searchParams.toString();
      return this._base + this.pathname + (q ? "?" + q : "") + this.hash;
    }
  };
}
"""
    res = _run_js_test_suite(jsc_polyfill + JS_TESTS)
    assert res.get("ok") is True and res.get("gistCount") == 1, res
    print("[OK] JS sync merge, tombstones, reset propagation, OAuth + Gist lifecycle, and Worker relay passed")


def test_browser_sync_ui() -> None:
    """Verify Sync UI and mocked HTTP sync flow in headless Microsoft Edge."""
    from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
    import threading
    from selenium.webdriver.common.by import By
    from selenium.webdriver.support.ui import WebDriverWait

    from verify_practice_app import _build_headless_browser

    driver = _build_headless_browser()
    driver.set_script_timeout(30)

    class QuietHandler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(APP_DIR), **kwargs)

        def log_message(self, format, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    try:
        # 1. file:// mode shows local offline sync status & backup modal works
        driver.get((APP_DIR / "index.html").resolve().as_uri())
        WebDriverWait(driver, 15).until(
            lambda d: "本地存储" in d.find_element(By.ID, "sync-status-btn").text
        )
        driver.find_element(By.ID, "btn-backup").click()
        WebDriverWait(driver, 5).until(
            lambda d: d.find_element(By.ID, "btn-sync-login").get_attribute("disabled") is not None
        )
        driver.find_element(By.ID, "btn-close-modal").click()
        print("[OK] Browser file:// mode sync UI & modal verified")

        # 2. http://127.0.0.1:<port>/ mode enables OAuth config, shows redirect_uri, and completes mocked sync
        driver.get(f"http://127.0.0.1:{port}/index.html")
        WebDriverWait(driver, 15).until(
            lambda d: "配置云同步" in d.find_element(By.ID, "sync-status-btn").text
        )
        driver.find_element(By.ID, "sync-status-btn").click()
        redirect_val = driver.find_element(By.ID, "sync-redirect-uri-display").get_attribute("value")
        assert redirect_val == f"http://127.0.0.1:{port}/", f"Unexpected canonical redirect_uri: {redirect_val}"

        # Save custom OAuth config via modal UI
        driver.find_element(By.ID, "input-sync-client-id").send_keys("cid_e2e_test")
        driver.find_element(By.ID, "input-sync-exchange-url").send_keys("https://relay.example.com/gh-oauth")
        driver.find_element(By.ID, "btn-save-sync-cfg").click()
        WebDriverWait(driver, 5).until(
            lambda d: "GitHub 登录同步" in d.find_element(By.ID, "sync-status-btn").text
        )
        driver.find_element(By.ID, "btn-close-modal").click()

        # Simulate logged-in browser session with CDP pre-load mocked fetch and verify auto pull+merge updates UI!
        first_q_id = driver.execute_script("return window.EXAM_QUESTIONS[0].id;")
        remote_payload = {
            "schemaVersion": 2,
            "syncedAt": "2026-12-12T14:00:00Z",
            "answers": {
                first_q_id: {"status": "wrong", "userAnswer": 1, "updatedAt": 9999999999999}
            },
            "wrongIds": [first_q_id],
            "bookmarks": [first_q_id],
            "examHistory": [],
            "activeExam": None,
            "lab": {"presetId": "perfect-numbers", "code": "print('remote_synced')", "stdin": "", "files": {}, "updatedAt": 9999999999999},
            "syncMeta": {
                "schemaVersion": 2,
                "resetAt": 0,
                "answerTombstones": {},
                "wrongMeta": {first_q_id: {"active": True, "updatedAt": 9999999999999}},
                "bookmarkMeta": {first_q_id: {"active": True, "updatedAt": 9999999999999}},
                "activeExamUpdatedAt": 0,
                "activeExamClearedAt": 0
            }
        }
        driver.execute_cdp_cmd(
            "Page.addScriptToEvaluateOnNewDocument",
            {
                "source": f"""
                window.__mockPatchCalls = 0;
                const __remotePayload = {json.dumps(remote_payload)};
                localStorage.setItem('eal_py08074_sync_auth_v1', JSON.stringify({{
                  accessToken: 'gho_mock_browser',
                  user: {{ login: 'e2eUser', name: 'e2eUser', avatarUrl: '' }},
                  gistId: 'gist_e2e_1',
                  lastSyncAt: 0,
                  lastRemoteUpdatedAt: '',
                  lastRemoteEtag: '',
                  syncDirty: false,
                  customClientId: 'cid_e2e_test',
                  customOAuthExchangeUrl: 'https://relay.example.com/gh-oauth'
                }}));
                const __origFetch = window.fetch;
                window.fetch = async (url, init = {{}}) => {{
                  const s = String(url);
                  if (s.includes('/gists/gist_e2e_1')) {{
                    if ((init.method || 'GET').toUpperCase() === 'PATCH') {{
                      window.__mockPatchCalls += 1;
                      return {{
                        ok: true,
                        status: 200,
                        headers: {{ get: (k) => k === 'ETag' ? '"e2e_etag_2"' : '' }},
                        async json() {{ return {{ id: 'gist_e2e_1', updated_at: '2026-12-12T14:01:00Z' }}; }}
                      }};
                    }}
                    return {{
                      ok: true,
                      status: 200,
                      headers: {{ get: (k) => k === 'ETag' ? '"e2e_etag"' : '' }},
                      async json() {{
                        return {{
                          id: 'gist_e2e_1',
                          public: false,
                          updated_at: '2026-12-12T14:00:00Z',
                          files: {{ 'eal_py08074_progress_v1.json': {{ content: JSON.stringify(__remotePayload) }} }}
                        }};
                      }}
                    }};
                  }}
                  return __origFetch(url, init);
                }};
                """
            },
        )
        driver.get(f"http://127.0.0.1:{port}/index.html")
        WebDriverWait(driver, 15).until(
            lambda d: "已同步 · @e2eUser" in d.find_element(By.ID, "sync-status-btn").text
        )
        badge_text = driver.find_element(By.ID, "nav-wrong-badge").text.strip()
        assert badge_text == "1", f"Expected wrong badge 1 after Gist sync merge, got {badge_text}"

        # Click sync status pill -> opens modal showing @e2eUser & manual sync button
        driver.find_element(By.ID, "sync-status-btn").click()
        WebDriverWait(driver, 5).until(
            lambda d: "@e2eUser" in d.find_element(By.ID, "sync-user-card").text
        )
        driver.find_element(By.ID, "btn-sync-now").click()
        WebDriverWait(driver, 5).until(
            lambda d: "已同步" in d.find_element(By.ID, "sync-modal-badge").text or "已连接" in d.find_element(By.ID, "sync-modal-badge").text
        )
        driver.find_element(By.ID, "btn-close-modal").click()

        # Verify exported JSON never leaks accessToken
        exported_ok = driver.execute_script(
            """
            const raw = JSON.parse(localStorage.getItem('eal_py08074_state_v1'));
            const sanitized = window.EALSync.sanitizeStateForExport(raw);
            return !JSON.stringify(sanitized).includes('gho_mock_browser');
            """
        )
        assert exported_ok is True
        driver.execute_script("localStorage.clear();")
        print("[OK] Browser HTTP mode OAuth config, auto pull+merge, and sync UI verified")
    finally:
        driver.quit()
        server.shutdown()


def main() -> None:
    test_js_sync_and_worker()
    if "--browser" in sys.argv:
        test_browser_sync_ui()
    print("[ALL SYNC TESTS PASSED]")


if __name__ == "__main__":
    main()
