#!/usr/bin/env python3
import json, os, pathlib, statistics as st
S = pathlib.Path(os.environ["ABL_DIR"])
rows = []
for f in sorted((S / "out").glob("*.grade.json")):
    g = json.loads(f.read_text())
    j = S / "judged" / f"{g['label']}.json"
    g["judge"] = json.loads(j.read_text()) if j.exists() else None
    g["total"] = g["auto"] + (g["judge"]["total"] if g["judge"] else 0)
    rows.append(g)
print("| run | auto | judge (c/v/t/s) | total | tc | sc | own tests | probe | $ | turns | s | opened .agents/.claude/next docs | skills invoked |")
print("|---|---:|---|---:|---|---|---|---|---:|---:|---:|---|---|")
for g in sorted(rows, key=lambda g: (g["task"], g["cond"], g["id"])):
    j = g["judge"] or {}
    la = g["leak_audit"]
    leaks = ",".join(k for k in ("agents_skills", "claude_skills", "next_docs") if la[k]) or "-"
    probe = f"{sum(c[1]=='passed' for c in g['probe_cases'])}/{len(g['probe_cases'])}"
    print(f"| {g['id']} | {g['auto']} | {j.get('total','?')} ({j.get('correctness','')}/{j.get('conventions','')}/{j.get('tests','')}/{j.get('scope','')}) | {g['total']} | {'✓' if g['typecheck'] else '✗'} | {'✓' if g['stylecheck'] else '✗'} | {'✓' if g['own_tests_pass'] else '✗'} | {probe} | {g['cost_usd']:.2f} | {g['turns']} | {g['duration_s']} | {leaks} | {','.join(map(str,g['skills_invoked'])) or '-'} |")
print()
print("| cond | n | median total | mean total | median auto | median judge | stylecheck pass | mean $ | mean turns |")
print("|---|---:|---:|---:|---:|---:|---:|---:|---:|")
by = {}
for c in "ABC":
    r = [g for g in rows if g["cond"] == c]
    by[c] = r
    if not r: continue
    print(f"| {c} | {len(r)} | {st.median(g['total'] for g in r)} | {st.mean(g['total'] for g in r):.2f} | {st.median(g['auto'] for g in r)} | {st.median((g['judge'] or {}).get('total',0) for g in r)} | {sum(g['stylecheck'] for g in r)}/{len(r)} | {st.mean(g['cost_usd'] for g in r):.3f} | {st.mean(g['turns'] for g in r):.1f} |")
for t in ("T1", "T2"):
    print(t, {c: st.median(g["total"] for g in by[c] if g["task"] == t) for c in "ABC"})
mA, mB, mC = (st.median(g["total"] for g in by[c]) for c in "ABC")
print(f"\nPrune rule: A-B = {mA-mB:+.1f} -> {'KEEP A extras' if mA-mB>=2 else 'DROP A extras'}; B-C = {mB-mC:+.1f} -> {'KEEP B domain text' if mB-mC>=2 else 'DROP B domain text'}")
