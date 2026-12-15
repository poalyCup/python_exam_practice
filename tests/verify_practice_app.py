"""Offline & pure-static browser verification for python_exam_practice."""

from __future__ import annotations

import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

APP_DIR = Path(__file__).resolve().parent.parent
INDEX_PATH = APP_DIR / "index.html"


def _normalize_output(text: str) -> str:
    """Normalize line endings and strip trailing whitespace for grading."""
    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    lines = [line.rstrip() for line in normalized.split("\n")]
    return "\n".join(lines).strip()


def _match_output(actual: str, expected: str, mode: str = "exact") -> bool:
    """Compare normalized program output according to test case mode."""
    norm_actual = _normalize_output(actual)
    norm_expected = _normalize_output(expected)
    if mode == "contains":
        return norm_expected in norm_actual
    if mode == "lines":
        a_lines = [line.strip() for line in norm_actual.splitlines() if line.strip()]
        e_lines = [line.strip() for line in norm_expected.splitlines() if line.strip()]
        return a_lines == e_lines
    return norm_actual == norm_expected


def _run_cpython_case(code: str, stdin_text: str, virtual_files: dict[str, str]) -> dict:
    """Run one test case cleanly in isolated temp dir to double-check referenceCode."""
    with tempfile.TemporaryDirectory(prefix="py_ref_check_") as tmp_dir:
        workdir = Path(tmp_dir)
        base = workdir.resolve()
        for rel_name, content in virtual_files.items():
            clean_rel = str(rel_name).replace("\\", "/").lstrip("/")
            if not clean_rel or ".." in Path(clean_rel).parts:
                raise ValueError(f"Illegal virtual file path: {rel_name}")
            target = (base / clean_rel).resolve()
            if not target.is_relative_to(base):
                raise ValueError(f"Virtual file escapes temp directory: {rel_name}")
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(str(content), encoding="utf-8")

        script_path = workdir / "main.py"
        script_path.write_text(code, encoding="utf-8")
        env = os.environ.copy()
        env["PYTHONIOENCODING"] = "utf-8"
        env["PYTHONUTF8"] = "1"
        completed = subprocess.run(
            [sys.executable, "-B", str(script_path)],
            cwd=str(workdir),
            input=stdin_text,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=5,
            env=env,
        )
        return {
            "ok": completed.returncode == 0,
            "stdout": completed.stdout,
            "stderr": completed.stderr,
        }


def _find_js_runtime() -> tuple[str, str]:
    """Return ('node'|'jsc', executable_path) for JS syntax & data bundle checks."""
    node_bin = shutil.which("node")
    if node_bin:
        return ("node", node_bin)
    jsc_bin = Path("/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc")
    if jsc_bin.is_file():
        return ("jsc", str(jsc_bin))
    raise RuntimeError("Neither node nor JavaScriptCore (jsc) executable was found.")


def _check_js_syntax(runtime_kind: str, runtime_bin: str, rel_path: str) -> None:
    target = str(APP_DIR / rel_path)
    if runtime_kind == "node":
        subprocess.run([runtime_bin, "--check", target], check=True, capture_output=True, text=True)
        return
    # jsc parses script syntax cleanly with -s / --check-syntax? Note: jsc executes files unless wrapped;
    # wrap in Function(...) check via a tiny inline harness so syntax errors fail without running side effects.
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tf:
        src = (APP_DIR / rel_path).read_text(encoding="utf-8")
        tf.write(f"new Function({json.dumps(src)});\n")
        tf_path = tf.name
    try:
        subprocess.run([runtime_bin, tf_path], check=True, capture_output=True, text=True)
    finally:
        Path(tf_path).unlink(missing_ok=True)


def load_js_bundle_via_node() -> dict:
    """Evaluate browser data scripts using Node.js or JavaScriptCore and return JSON data."""
    runtime_kind, runtime_bin = _find_js_runtime()

    if runtime_kind == "node":
        harness = (
            "const fs = require('fs');\n"
            "const vm = require('vm');\n"
            "const ctx = { window: {} };\n"
            "ctx.window = ctx;\n"
            "vm.createContext(ctx);\n"
            "for (const rel of ['data/syllabus_data.js', 'data/q_ch1_3.js', 'data/q_ch4_6.js', 'data/q_ch7_9.js', 'data/q_web_supplements.js']) {\n"
            "  const src = fs.readFileSync(rel, 'utf8');\n"
            "  vm.runInContext(src, ctx, { filename: rel });\n"
            "}\n"
            "console.log(JSON.stringify({ syllabus: ctx.EXAM_SYLLABUS, questions: ctx.EXAM_QUESTIONS }));\n"
        )
        proc = subprocess.run(
            [runtime_bin, "-e", harness],
            cwd=str(APP_DIR),
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
        )
        return json.loads(proc.stdout)

    data_files = [
        str(APP_DIR / rel)
        for rel in (
            "data/syllabus_data.js",
            "data/q_ch1_3.js",
            "data/q_ch4_6.js",
            "data/q_ch7_9.js",
            "data/q_web_supplements.js",
        )
    ]
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as pre, \
         tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as post:
        pre.write("var window = globalThis;\n")
        post.write("print(JSON.stringify({ syllabus: window.EXAM_SYLLABUS, questions: window.EXAM_QUESTIONS }));\n")
        pre_path, post_path = pre.name, post.name
    try:
        proc = subprocess.run(
            [runtime_bin, pre_path, *data_files, post_path],
            cwd=str(APP_DIR),
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
        )
        return json.loads(proc.stdout)
    finally:
        Path(pre_path).unlink(missing_ok=True)
        Path(post_path).unlink(missing_ok=True)


def check_static_assets_and_syntax() -> None:
    """Verify local static assets, absence of backend API calls, and JS syntax."""
    runtime_kind, runtime_bin = _find_js_runtime()

    for rel in ("js/py_runner.js", "js/sync_config.js", "js/sync.js", "data/sewing_questions.js", "js/sewing.js", "js/app.js"):
        _check_js_syntax(runtime_kind, runtime_bin, rel)
    print(f"[OK] JS scripts passed syntax check ({runtime_kind})")

    html = INDEX_PATH.read_text(encoding="utf-8")
    assert "vendor/brython/brython.min.js" in html
    assert "vendor/brython/brython_stdlib.js" in html
    assert "js/py_runner.js" in html
    assert "js/sync_config.js" in html
    assert "js/sync.js" in html
    assert "data/sewing_questions.js" in html
    assert "js/sewing.js" in html
    assert "sewing-fab" in html
    assert "view-sewing" in html
    assert not (APP_DIR / "server.py").exists(), "server.py should be removed in pure-static mode"

    for asset_rel in (
        "vendor/brython/brython.min.js",
        "vendor/brython/brython_stdlib.js",
        "js/py_runner.js",
        "js/sync_config.js",
        "js/sync.js",
        "data/sewing_questions.js",
        "js/sewing.js",
        "js/app.js",
        "styles.css",
        ".nojekyll",
        ".github/workflows/deploy-pages.yml",
        "deploy/oauth-relay/supabase-edge-function.ts",
        "deploy/oauth-relay/cloudflare-worker.js",
        "deploy/DEPLOY_GITHUB_PAGES.md",
    ):
        assert (APP_DIR / asset_rel).is_file(), f"Missing static asset: {asset_rel}"

    # Verify no runtime HTTP /api/ fetches, hardcoded secrets, or external CDN <script> links remain.
    app_js = (APP_DIR / "js" / "app.js").read_text(encoding="utf-8")
    sewing_js = (APP_DIR / "js" / "sewing.js").read_text(encoding="utf-8")
    sync_cfg_js = (APP_DIR / "js" / "sync_config.js").read_text(encoding="utf-8")
    assert "/api/" not in app_js, "Found unexpected /api/ reference in js/app.js"
    assert "/api/" not in sewing_js, "Found unexpected /api/ reference in js/sewing.js"
    assert not re.search(r"gh[pousr]_[A-Za-z0-9_]{10,}", sync_cfg_js), "sync_config.js must not contain hardcoded tokens"
    assert "client_secret" not in sync_cfg_js.lower(), "sync_config.js must not contain client_secret"
    assert not re.search(r"https?://", html), "index.html should load only local static assets"
    print("[OK] All static local assets and GitHub Pages deploy files verified")


def verify_question_bank(data: dict) -> list[dict]:
    """Validate syllabus structure and question schema integrity."""
    syllabus = data["syllabus"]
    questions = data["questions"]

    chapters = syllabus["chapters"]
    assert len(chapters) == 9, f"Expected 9 chapters, got {len(chapters)}"
    assert [c["id"] for c in chapters] == list(range(1, 10))
    assert sum(c["hours"] for c in chapters) == 64, "Total syllabus hours should equal 64"

    seen_ids = set()
    by_type = {}
    in_scope_by_chapter = {i: 0 for i in range(1, 10)}
    code_questions = []

    for q in questions:
        qid = q["id"]
        assert qid not in seen_ids, f"Duplicate question id: {qid}"
        seen_ids.add(qid)
        assert 1 <= q["chapter"] <= 9, f"Invalid chapter for {qid}"
        assert q["ability"] in {"识记", "领会", "简单应用", "综合应用"}, f"Invalid ability for {qid}"
        assert q["difficulty"] in {"易", "较易", "较难", "难"}, f"Invalid difficulty for {qid}"
        assert q["explanation"].strip(), f"Empty explanation for {qid}"

        qtype = q["type"]
        by_type[qtype] = by_type.get(qtype, 0) + 1
        if q["inSyllabus"]:
            in_scope_by_chapter[q["chapter"]] += 1
        else:
            assert q.get("outOfScopeReason"), f"Missing outOfScopeReason for {qid}"

        if qtype in ("mcq", "judge"):
            opts = q["options"]
            assert isinstance(opts, list) and len(opts) >= 2
            assert 0 <= q["answer"] < len(opts), f"Invalid option index for {qid}"
        elif qtype == "fill":
            assert isinstance(q["answer"], list) and len(q["answer"]) >= 1
            for b in q["answer"]:
                assert b.get("accepted") and b.get("display"), f"Invalid fill blank in {qid}"
        elif qtype == "short":
            assert isinstance(q["answer"], str) and q["answer"].strip()
            assert q.get("keyPoints"), f"Missing keyPoints in {qid}"
        elif qtype == "code":
            assert q.get("referenceCode", "").strip(), f"Missing referenceCode in {qid}"
            assert q.get("testCases"), f"Missing testCases in {qid}"
            code_questions.append(q)
        else:
            raise AssertionError(f"Unknown question type {qtype} on {qid}")

    assert by_type.get("mcq", 0) >= 20, "Need >=20 MCQs for full 100-pt mock exam"
    assert by_type.get("fill", 0) + by_type.get("judge", 0) >= 10, "Need >=10 fill/judge for mock exam"
    assert by_type.get("short", 0) >= 2, "Need >=2 short answers for mock exam"
    assert by_type.get("code", 0) >= 3, "Need >=3 coding questions for mock exam"
    for ch_id, cnt in in_scope_by_chapter.items():
        assert cnt >= 5, f"Chapter {ch_id} only has {cnt} in-syllabus questions"

    print(
        f"[OK] Question bank validated: {len(questions)} total, "
        f"types={by_type}, in_scope_by_chapter={in_scope_by_chapter}"
    )
    return code_questions


def verify_sewing_bundle() -> None:
    """Validate integrated sewing_questions.js bundle (644 questions)."""
    runtime_kind, runtime_bin = _find_js_runtime()
    data_path = str(APP_DIR / "data" / "sewing_questions.js")
    if runtime_kind == "node":
        harness = (
            "const fs = require('fs');\n"
            "const vm = require('vm');\n"
            "const ctx = { window: {} };\n"
            "ctx.window = ctx;\n"
            "vm.createContext(ctx);\n"
            f"vm.runInContext(fs.readFileSync({json.dumps(data_path)}, 'utf8'), ctx);\n"
            "console.log(JSON.stringify(ctx.SEWING_EXAM_DATA));\n"
        )
        proc = subprocess.run(
            [runtime_bin, "-e", harness],
            cwd=str(APP_DIR),
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
        )
        sew_data = json.loads(proc.stdout)
    else:
        with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as pre, \
             tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as post:
            pre.write("var window = globalThis;\n")
            post.write("print(JSON.stringify(window.SEWING_EXAM_DATA));\n")
            pre_path, post_path = pre.name, post.name
        try:
            proc = subprocess.run(
                [runtime_bin, pre_path, data_path, post_path],
                cwd=str(APP_DIR),
                capture_output=True,
                text=True,
                encoding="utf-8",
                check=True,
            )
            sew_data = json.loads(proc.stdout)
        finally:
            Path(pre_path).unlink(missing_ok=True)
            Path(post_path).unlink(missing_ok=True)

    qs = sew_data.get("questions", [])
    assert len(qs) == 644, f"Expected 644 sewing questions, got {len(qs)}"
    assert [q["index"] for q in qs] == list(range(1, 645))
    counts = {}
    for q in qs:
        counts[q["type"]] = counts.get(q["type"], 0) + 1
        assert q.get("stem", "").strip()
        assert q.get("correctAnswer", "").strip()
        assert len(q.get("options", [])) >= 2
    assert counts == {"单选题": 197, "多选题": 72, "判断题": 375}, counts
    print(f"[OK] Sewing bundle validated: 644 total, types={counts}")


def verify_reference_solutions_cpython(code_questions: list[dict]) -> None:
    """Sanity-check referenceCode against host CPython + numpy for offline verification."""
    for q in code_questions:
        base_files = q.get("virtualFiles") if isinstance(q.get("virtualFiles"), dict) else {}
        cases = q["testCases"]
        passed = 0
        for tc in cases:
            files = {**base_files, **(tc.get("files") if isinstance(tc.get("files"), dict) else {})}
            res = _run_cpython_case(q["referenceCode"], str(tc.get("stdin") or ""), files)
            assert res["ok"] and _match_output(res["stdout"], str(tc["expectedStdout"]), tc.get("checkMode", "exact")), (
                f"CPython check failed on {q['id']} / {tc.get('name')}: {res}"
            )
            passed += 1
        print(f"[OK] CPython check passed: {q['id']} ({passed}/{len(cases)} cases)")


def _build_headless_browser():
    """Find cached ChromeDriver/EdgeDriver or Selenium Manager and launch headless browser."""
    from selenium import webdriver
    from selenium.webdriver.chrome.options import Options as ChromeOpts
    from selenium.webdriver.chrome.service import Service as ChromeService
    from selenium.webdriver.edge.options import Options as EdgeOpts
    from selenium.webdriver.edge.service import Service as EdgeService

    cache_root = Path.home() / ".cache" / "selenium"
    chromedrivers = sorted([
        p for pattern in ("chromedriver/**/chromedriver.exe", "chromedriver/**/chromedriver")
        for p in cache_root.glob(pattern)
        if p.is_file()
    ])
    if chromedrivers:
        opts = ChromeOpts()
        opts.add_argument("--headless=new")
        opts.add_argument("--disable-gpu")
        opts.add_argument("--no-sandbox")
        opts.set_capability("goog:loggingPrefs", {"browser": "ALL"})
        return webdriver.Chrome(service=ChromeService(str(chromedrivers[-1])), options=opts)

    edgedrivers = sorted([
        p for pattern in ("msedgedriver/**/msedgedriver.exe", "msedgedriver/**/msedgedriver")
        for p in cache_root.glob(pattern)
        if p.is_file()
    ])
    if edgedrivers:
        opts = EdgeOpts()
        opts.add_argument("--headless=new")
        opts.add_argument("--disable-gpu")
        opts.set_capability("ms:loggingPrefs", {"browser": "ALL"})
        return webdriver.Edge(service=EdgeService(str(edgedrivers[-1])), options=opts)

    opts = ChromeOpts()
    opts.add_argument("--headless=new")
    opts.add_argument("--disable-gpu")
    opts.add_argument("--no-sandbox")
    return webdriver.Chrome(options=opts)


def verify_static_browser_e2e(code_questions: list[dict]) -> None:
    """Open index.html directly via file:// in headless browser and verify all coding + UI flows."""
    from selenium.webdriver.common.by import By
    from selenium.webdriver.support.ui import Select, WebDriverWait

    driver = _build_headless_browser()
    driver.set_script_timeout(60)
    try:
        uri = INDEX_PATH.resolve().as_uri()
        driver.get(uri)
        WebDriverWait(driver, 20).until(
            lambda d: "status-online" in d.find_element(By.ID, "runner-status-pill").get_attribute("class")
        )
        pill_text = driver.find_element(By.ID, "runner-status-pill").text.strip()
        print(f"[OK] Loaded {uri} -> {pill_text}")

        # 1. Grade all coding questions via browser StaticPyRunner
        grade_report = driver.execute_script(
            """
            const qs = window.EXAM_QUESTIONS.filter((q) => q.type === "code");
            return qs.map((q) => ({
              id: q.id,
              res: window.StaticPyRunner.gradeSubmission(q.referenceCode, q.testCases, q.virtualFiles || {})
            }));
            """
        )
        assert len(grade_report) == len(code_questions)
        for entry in grade_report:
            assert entry["res"]["passedAll"] is True, f"StaticPyRunner failed {entry['id']}: {entry['res']}"
            print(f"[OK] Browser StaticPyRunner graded {entry['id']}: {entry['res']['passedCount']}/{entry['res']['totalCount']}")

        # 2. Verify NumPy Ch9 expressions, virtual path guard, and loop timeout guard
        extra = driver.execute_script(
            """
            const npRes = window.StaticPyRunner.runCode(
              "import numpy as np\\nx = np.array([1, 2, 3])\\ny = np.array([[4], [5], [6]])\\nz = x * y\\nprint(z[1, 2])\\nprint(list(z[np.where(z < 10)]))\\na = np.array([1, 2, 3])\\nprint(a * 2)\\n"
            );
            const pathRes = window.StaticPyRunner.runCode("print(1)", "", {"../evil.txt": "bad"});
            const timeoutRes = window.StaticPyRunner.runCode("while True:\\n    pass\\n", "", {}, 0.15);
            return { npRes, pathRes, timeoutRes };
            """
        )
        assert extra["npRes"]["ok"] and extra["npRes"]["stdout"].strip() == "15\n[4, 8, 5, 6]\n[2 4 6]", extra["npRes"]
        assert (not extra["pathRes"]["ok"]) and "Illegal virtual file path" in extra["pathRes"]["stderr"], extra["pathRes"]
        assert (not extra["timeoutRes"]["ok"]) and extra["timeoutRes"]["timedOut"], extra["timeoutRes"]
        print("[OK] Browser StaticPyRunner NumPy, path guard, and loop timeout verified")

        # 3. Practice coding grade flow
        driver.find_element(By.CSS_SELECTOR, '.nav-btn[data-view="practice"]').click()
        Select(driver.find_element(By.ID, "filter-type")).select_by_value("code")
        driver.find_element(By.ID, "btn-load-ref-code").click()
        driver.find_element(By.ID, "btn-grade-code").click()
        WebDriverWait(driver, 10).until(
            lambda d: "全部通过" in d.find_element(By.ID, "practice-code-result").text
        )
        print("[OK] Practice UI coding auto-grade passed on file://")

        # 4. Code Lab preset execution (Ch1 & Ch9 numpy preset)
        driver.find_element(By.CSS_SELECTOR, '.nav-btn[data-view="lab"]').click()
        driver.find_element(By.ID, "btn-lab-run").click()
        WebDriverWait(driver, 10).until(
            lambda d: "496" in d.find_element(By.ID, "view-lab").text
        )
        Select(driver.find_element(By.ID, "lab-preset-select")).select_by_value("numpy-demo")
        driver.find_element(By.ID, "btn-lab-load-preset").click()
        driver.find_element(By.ID, "btn-lab-run").click()
        WebDriverWait(driver, 10).until(
            lambda d: "[12, 15, 18]" in d.find_element(By.ID, "view-lab").text
        )
        print("[OK] Code Lab presets (perfect-numbers & numpy-demo) executed cleanly on file://")

        # 5. Mock exam auto-grading flow
        driver.find_element(By.CSS_SELECTOR, '.nav-btn[data-view="exam"]').click()
        driver.find_element(By.ID, "btn-start-exam").click()
        driver.find_element(By.ID, "btn-submit-exam").click()
        WebDriverWait(driver, 20).until(
            lambda d: "将本卷错题全部收入错题本" in d.find_element(By.ID, "view-exam").text
        )
        print("[OK] Mock Exam auto-submission & report verified on file://")

        # Clean up localStorage test state
        driver.execute_script(
            "localStorage.removeItem('eal_py08074_state_v1');"
            "localStorage.removeItem('eal_py08074_sync_auth_v1');"
        )

        logs = driver.get_log("browser")
        severe = [entry for entry in logs if entry.get("level") == "SEVERE"]
        assert not severe, f"Browser console errors: {severe}"
        print("[OK] Zero browser SEVERE console errors on file://")
    finally:
        driver.quit()


def main() -> None:
    check_static_assets_and_syntax()
    data = load_js_bundle_via_node()
    code_questions = verify_question_bank(data)
    verify_sewing_bundle()
    verify_reference_solutions_cpython(code_questions)
    if "--browser" in sys.argv:
        verify_static_browser_e2e(code_questions)
    print("[ALL TESTS PASSED]")


if __name__ == "__main__":
    main()
