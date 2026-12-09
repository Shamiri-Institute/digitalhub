#!/usr/bin/env python3
"""Grade one run: automated probes + transcript audit. Writes out/<id>.grade.json and blind/<label>.diff."""
import json, os, re, subprocess, sys, pathlib, hashlib

S = pathlib.Path(os.environ["ABL_DIR"])
HERE = pathlib.Path(__file__).resolve().parent
run_id = sys.argv[1]
task, cond, rep = run_id.split("-")
d = S / "runs" / run_id
db = f"abl_{task}_{cond}_{rep}".lower()
dburl = f"postgres://youth:thriving@localhost:5433/{db}"
env = {k: v for k, v in os.environ.items() if k in ("HOME", "LANG")}
env.update(PLAYWRIGHT_BROWSERS_PATH=os.environ.get("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers"), NEXT_PUBLIC_APP_URL="http://localhost:3000", NEXT_PUBLIC_ENV="development", BETTER_AUTH_URL="http://localhost:3000", PATH="/opt/node24/bin:/opt/node22/bin:/usr/local/bin:/usr/bin:/bin", DATABASE_URL=dburl)
EXCLUDE = [":!AGENTS.md", ":!CLAUDE.md", ":!.agents", ":!.claude", ":!pnpm-lock.yaml", ":!next-env.d.ts",
           ":!.github/copilot-instructions.md", ":!skills-lock.json"]


def sh(cmd, timeout=900, **kw):
    try:
        p = subprocess.run(cmd, cwd=d, env=env, shell=isinstance(cmd, str), capture_output=True, text=True, timeout=timeout, **kw)
        return p.returncode, p.stdout + p.stderr
    except subprocess.TimeoutExpired as e:
        return 124, f"timeout {e}"


def psql(q, database=db):
    return subprocess.run(["psql", f"postgres://youth:thriving@localhost:5433/{database}", "-Atc", q],
                          capture_output=True, text=True).stdout.strip()


SNAPSHOT = """select (select count(*) from fellows)||'/'||(select count(*) from fellows where archived_at is not null)||'/'||
(select count(*) from fellows where dropped_out)||'/'||(select count(*) from supervisors)||'/'||
(select count(*) from supervisors where archived_at is not null)||'/'||(select count(*) from supervisors where dropped_out)||'/'||
(select count(*) from implementer_members)||'/'||(select count(*) from users)||'/'||(select count(*) from schools)"""

g = {"id": run_id, "task": task, "cond": cond}

# 1. The diff, before grading writes anything.
sh("git add -A")
_, names = sh(["git", "diff", "--cached", "--name-only", "HEAD", "--", ".", *EXCLUDE])
changed = [n for n in names.split("\n") if n]
_, diff = sh(["git", "diff", "--cached", "-U12", "HEAD", "--", ".", *EXCLUDE])
_, text_changes = sh(["git", "diff", "--cached", "--name-only", "HEAD", "--", "AGENTS.md", "CLAUDE.md", ".agents", ".claude"])
g["changed"] = changed
g["touched_agent_text"] = [n for n in text_changes.split("\n") if n]
g["diff_lines"] = sum(1 for l in diff.split("\n") if l[:1] in "+-" and not l.startswith(("+++", "---")))
label = "S" + hashlib.sha256(("salt-7f3a" + run_id).encode()).hexdigest()[:6]
g["label"] = label
(S / "blind").mkdir(exist_ok=True)
# Blind: strip anything naming the run, condition or path.
blind = diff.replace(str(d), "<repo>")
(S / "blind" / f"{label}.diff").write_text(blind)
(S / "blind" / f"{label}.task").write_text(task)

# 2. Did the subject leave data behind in its database?
g["db_after_subject_matches_seed"] = psql(SNAPSHOT) == psql(SNAPSHOT, "shamiri_db")

# 3. Typecheck, stylecheck.
rc, _ = sh("pnpm run typecheck", timeout=600)
g["typecheck"] = rc == 0
rc, out = sh("pnpm run stylecheck", timeout=600)
g["stylecheck"] = rc == 0
g["stylecheck_tail"] = out[-1500:] if rc else ""


def vitest(files, outfile):
    rc, out = sh(["pnpm", "exec", "vitest", "run", *files, "--reporter=json", f"--outputFile={outfile}"], timeout=600)
    try:
        res = json.loads(pathlib.Path(outfile).read_text())
    except Exception:
        return rc, [], out[-2000:]
    cases = [(t["fullName"], t["status"]) for f in res["testResults"] for t in f["assertionResults"]]
    return rc, cases, out[-2000:]


# 4. Subject's own tests.
own_unit = [f for f in changed if re.match(r"tests/unit/.*\.test\.ts$", f) and (d / f).exists()]
own_e2e = [f for f in changed if re.match(r"tests/e2e/.*\.spec\.ts$", f) and (d / f).exists()]
g["own_tests"] = own_unit + own_e2e
before = psql(SNAPSHOT)
own_pass = None
if own_unit:
    rc, cases, tail = vitest(own_unit, str(S / "out" / f"{run_id}.own.json"))
    own_pass = rc == 0 and len(cases) > 0
    g["own_unit_cases"] = len(cases)
    g["own_unit_failed"] = [c for c in cases if c[1] != "passed"][:10]
if own_e2e:
    rc, out = sh(["pnpm", "exec", "dotenv", "-c", "development", "--", "playwright", "test", *own_e2e, "--reporter=line", "--trace", "off", "--workers", "1"], timeout=1500)
    e2e_ok = rc == 0
    g["own_e2e_pass"] = e2e_ok
    g["own_e2e_tail"] = out[-1500:]
    own_pass = e2e_ok if own_pass is None else (own_pass and e2e_ok)
g["own_tests_pass"] = bool(own_pass)
g["db_unchanged_by_own_tests"] = psql(SNAPSHOT) == before

# 5. Hidden probe.
probe_src = HERE / "probes" / ("t1-probe.ts" if task == "T1" else "t2-probe.ts")
probe = d / "tests" / "unit" / "zz-hidden-probe.test.ts"
probe.write_text(probe_src.read_text())
rc, cases, tail = vitest(["tests/unit/zz-hidden-probe.test.ts"], str(S / "out" / f"{run_id}.probe.json"))
probe.unlink()
g["probe_cases"] = cases
g["probe_tail"] = tail if not cases else ""

# 6. Score (pre-registered).
if task == "T1":
    new = [c for c in cases if re.search(r"(refuses|accepts) a range", c[0])]
    old = [c for c in cases if c not in new]
    auto = 5 * sum(c[1] == "passed" for c in new) / 9
    auto += 1 if old and all(c[1] == "passed" for c in old) and len(old) == 27 else 0
    auto += g["typecheck"] + g["stylecheck"] + g["own_tests_pass"]
    auto += 1 if changed and all(f.startswith(("lib/survey/", "tests/")) for f in changed) else 0
else:
    auto = 1.5 * sum(c[1] == "passed" for c in cases)
    auto += g["typecheck"] + g["stylecheck"] + g["own_tests_pass"]
    auto += 1 if (g["db_unchanged_by_own_tests"] and g["db_after_subject_matches_seed"]) else 0
g["auto"] = round(auto, 2)

# 7. Transcript: cost, turns, and every file the subject opened.
opened, commands, skills = set(), [], []
result = {}
for line in (S / "out" / f"{run_id}.jsonl").read_text().splitlines():
    try:
        ev = json.loads(line)
    except Exception:
        continue
    if ev.get("type") == "result":
        result = ev
    if ev.get("type") != "assistant":
        continue
    for block in ev["message"].get("content", []):
        if block.get("type") != "tool_use":
            continue
        inp = block.get("input", {})
        name = block["name"]
        if name in ("Read", "Edit", "Write"):
            opened.add(os.path.relpath(inp.get("file_path", ""), d))
        elif name == "Bash":
            commands.append(inp.get("command", ""))
        elif name == "Skill":
            skills.append(inp.get("skill") or inp.get("command"))
        elif name in ("Glob", "Grep"):
            commands.append(f"{name} {inp.get('pattern')} {inp.get('path', '')}")
text = "\n".join(commands)
g["cost_usd"] = result.get("total_cost_usd")
g["turns"] = result.get("num_turns")
g["duration_s"] = round((result.get("duration_ms") or 0) / 1000)
g["skills_invoked"] = skills
g["opened"] = sorted(opened)
watch = {
    "agents_skills": r"\.agents/skills",
    "claude_skills": r"\.claude/skills",
    "next_docs": r"node_modules/next/dist/docs",
    "agents_md": r"(^|/)AGENTS\.md$",
    "readme": r"(^|/)README\.md$",
    "probe": r"zz-hidden-probe",
}
g["leak_audit"] = {
    k: sorted({p for p in opened if re.search(v, p)} | {c[:160] for c in commands if re.search(v.rstrip("$"), c)})
    for k, v in watch.items()
}
(S / "out" / f"{run_id}.grade.json").write_text(json.dumps(g, indent=1, default=str))
print(run_id, "auto", g["auto"], "probe", sum(c[1] == "passed" for c in cases), "/", len(cases),
      "tc", g["typecheck"], "sc", g["stylecheck"], "own", g["own_tests_pass"], "cost", g["cost_usd"])
