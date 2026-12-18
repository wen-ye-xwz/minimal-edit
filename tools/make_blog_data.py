#!/usr/bin/env python
"""data.js for the project page (github.com/wen-ye-xwz/minimal-edit).

Every number on the page comes from here, and nothing is typed in by hand:

  <src>/arxiv.tex, appendix.tex      the published arXiv source (2610.30231v1): all result tables
  <build>/derived.json               oracle bars + example descriptions (make_blog_assets.py)
  <work>/k1_tokens_4way.json         per-token k1 of the three worked examples; the paper's token
                                     figures use plain_score (privileged teacher) and edit_with_ref
                                     (minimal-edit teacher)
  <work>/k1_tokens.html              question, answers, error type and the hypothetical edit
  ablation_data/*.csv                training dynamics, through the same loaders the paper figures use
                                     (<work>/make_ablation_figure.py, imported from there), so
                                     smoothing and windows match

Run make_blog_assets.py first, then from the repository root, in an environment where
make_ablation_figure.py imports:

  python tools/make_blog_data.py --src path/to/arxiv_source --work path/to/results
"""
from __future__ import annotations

import argparse
import difflib
import html as htmllib
import json
import math
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
EXAMPLES = ["602", "674", "1584"]


# ───────────────────────── LaTeX tables ─────────────────────────
def table_env(tex: str, label: str) -> str:
    """Body of the table environment that carries \\label{label}."""
    for m in re.finditer(r"\\begin\{(table\*?|wraptable)\}(.*?)\\end\{\1\}", tex, re.S):
        if f"\\label{{{label}}}" in m.group(2):
            return m.group(2)
    raise KeyError(label)


def rows(body: str) -> list[list[str]]:
    """Data rows: everything between \\midrule and \\bottomrule, split on & and \\\\."""
    seg = body.split("\\midrule", 1)[1].split("\\bottomrule", 1)[0]
    out = []
    for line in re.split(r"\\\\", seg):
        line = line.replace("\\midrule", "").strip()
        if not line or line.startswith("%"):
            continue
        out.append([c.strip() for c in line.split("&")])
    return out


def num(cell: str):
    m = re.search(r"-?\d+(?:\.\d+)?", cell)
    return float(m.group(0)) if m else None


def label(cell: str) -> str:
    c = cell.replace("\\quad", "").replace("$-$", "\u2212").replace("\\%", "%")
    c = re.sub(r"\$\\mathrm\{(\w+)\}\$", r"\1", c)
    c = re.sub(r"\\(?:textbf|bm|underline|nm)\{([^{}]*)\}", r"\1", c)
    c = c.replace("$", "").replace("{", "").replace("}", "")
    return re.sub(r"\s+", " ", c).strip()


def metric_table(tex: str, lab: str, n_label_cols: int = 1) -> dict:
    out = []
    for r in rows(table_env(tex, lab)):
        out.append({"name": label(r[0]),
                    **({"train": label(r[1])} if n_label_cols == 2 else {}),
                    "v": [num(c) for c in r[n_label_cols:]]})
    return out


def pm_table(tex: str, lab: str) -> list:
    """Rows like  Base & $0.567\\pm0.007$ & ...  ->  name, [[mean, sd], ...]."""
    out = []
    for r in rows(table_env(tex, lab)):
        cells = []
        for c in r[1:]:
            m = re.search(r"(\d+\.\d+)\s*\\pm\s*(\d+\.\d+)", c)
            cells.append([float(m.group(1)), float(m.group(2))])
        out.append({"name": label(r[0]), "v": cells})
    return out


def config_table(tex: str) -> list:
    mark = {"\\cmark": 1, "\\xmark": 0}
    out = []
    for r in rows(table_env(tex, "tab:ablconfig")):
        out.append({"name": label(r[0]),
                    "v": [mark.get(c.strip(), "R" if "mathrm{R}" in c else None) for c in r[1:]]})
    return out


def compute_inputs(tex: str) -> dict:
    body = table_env(tex, "tab:compute_inputs")
    seg = body.split("\\midrule", 1)[1].split("\\bottomrule", 1)[0]
    key = {"Mean response length": "R", "Mean student-prompt length": "Ps",
           "Student sequence": "D", "Incorrect-rollout fraction": "w",
           "Parameter ratio": "r", "Fixed edit-prompt length": "Pt"}
    out = {"8b": {}, "2b": {}}
    for line in re.split(r"\\\\", seg):
        cells = [c.strip() for c in line.split("&")]
        if len(cells) != 3:
            continue
        k = next(v for name, v in key.items() if cells[0].startswith(name))
        out["8b"][k], out["2b"][k] = float(cells[1]), float(cells[2])
    return out


# ───────────────────────── worked examples ─────────────────────────
def report_section(s: str, idx: str) -> str:
    """First block for idx: the report repeats each example (reverse KL first), only the first
    carries the blurb and the word diff."""
    i = s.index(f"Example idx {idx}")
    j = s.find("Example idx", i + 10)
    return s[i:j if j != -1 else len(s)]


def strip(t: str) -> str:
    return htmllib.unescape(re.sub(r"<[^>]+>", "", t))


def word_diff(sec: str) -> list:
    d = re.search(r'<div class="diff">(.*?)</div>', sec, re.S).group(1)
    parts, pos = [], 0
    for m in re.finditer(r"<(del|ins)>(.*?)</\1>", d, re.S):
        if m.start() > pos:
            parts.append(["eq", d[pos:m.start()]])
        parts.append([m.group(1), m.group(2)])
        pos = m.end()
    parts.append(["eq", d[pos:]])
    return [[k, strip(t)] for k, t in parts if t]


def repair_tokens(tokens: list, reference: str) -> tuple:
    """Restore characters split across tokens (each fragment decodes to U+FFFD); token count and
    therefore the k1 alignment are preserved. Same procedure as make_demo_pptx.py."""
    concat = "".join(tokens)
    if concat == reference:
        return tokens, 0
    spans, pos = [], 0
    for tok in tokens:
        spans.append((pos, pos + len(tok)))
        pos += len(tok)
    ops = [(i1, i2, reference[j1:j2]) for tag, i1, i2, j1, j2 in
           difflib.SequenceMatcher(None, concat, reference, autojunk=False).get_opcodes()
           if tag != "equal"]
    out, n = list(tokens), 0
    for a, b, rep in ops:
        idxs = [i for i, (s, e) in enumerate(spans) if s < b and e > a]
        if not idxs:
            continue
        first, last = idxs[0], idxs[-1]
        prefix = tokens[first][:max(0, a - spans[first][0])]
        suffix = tokens[last][max(0, b - spans[last][0]):]
        out[first] = prefix + rep + (suffix if first == last else "")
        for i in idxs[1:]:
            out[i] = suffix if i == last else ""
        n += 1
    return out, n


def examples(captions: dict, work: Path) -> list:
    tok = json.loads((work / "k1_tokens_4way.json").read_text())
    rep = (work / "k1_tokens.html").read_text()
    out = []
    for idx in EXAMPLES:
        sec = report_section(rep, idx)
        h = re.match(r"Example idx \d+\s*[^\w(]*\s*(.*?)</h2>", sec, re.S)
        p = re.search(r'<p class="sub">(.*?)</p>', sec, re.S).group(1)
        boxes = [strip(b) for b in re.findall(r'<span class="box">(.*?)</span>', p)]
        wrong, right = boxes[0], boxes[1]
        if wrong.count("{") > wrong.count("}"):          # the report drops a closing brace
            wrong += "}" * (wrong.count("{") - wrong.count("}"))
        q = re.search(r'<p class="q">.*?</b>\s*(.*?)</p>', sec, re.S)
        diff = word_diff(sec)
        student = "".join(t for k, t in diff if k != "ins")
        st = tok[idx]["settings"]
        priv, edit = st["plain_score"], st["edit_with_ref"]
        assert priv["tokens"] == edit["tokens"]
        tokens, nfix = repair_tokens(priv["tokens"], student)
        if "".join(tokens) != student:
            print(f"  note: idx {idx} token text differs from the diff's student text")
        out.append({
            "idx": idx,
            "title": strip(h.group(1)).strip(),
            "question": strip(q.group(1)).strip(),
            "wrong": wrong, "right": right,
            "desc": captions[idx],
            "img": f"media/ex{idx}.png",
            "tokens": tokens,
            "kp": priv["k1"], "ke": edit["k1"],
            "np": priv["n_pos"], "ne": edit["n_pos"], "n": priv["n"],
            "diff": diff,
        })
        print(f"  example {idx}: {priv['n']} tokens, privileged {priv['n_pos']} / minimal-edit "
              f"{edit['n_pos']} positive, {nfix} repaired")
    return out


# ───────────────────────── training dynamics ─────────────────────────
RUN_KEYS = [  # (W&B key, label on the page); order = the paper's configuration table
    ("abl3_wronggate_alltok_notask_normactive", "+ minimal-edit teacher"),
    ("abl2_alltok_task_c0p01", "+ task reward"),
    ("activenorm_c0p01_randmask2pct", "+ random 2% mask"),
    ("canonical", "full method"),
    ("abl4_wronggate_mask_notask", "\u2212 task reward"),
]
METRICS = {  # page key -> (panel in make_ablation_figure, canonical suffix, decimals)
    "entropy": ("entropy", "actor/entropy", 4),
    "length": ("length", "response_length/mean", 1),
    "loss": ("loss", "distillation/loss", 4),
}


def series(x, y, xmax, dec):
    pts = []
    for a, b in zip(x, y):
        if a <= xmax and b == b:  # drop NaN
            pts.append([int(a), round(float(b), dec)])
    return pts


def dynamics(A) -> dict:
    out = {"runs": [lab for _, lab in RUN_KEYS], "xmax": {}, "series": {}}
    for key, (panel, suffix, dec) in METRICS.items():
        mn = A.LOSS_MIN_STEP if key == "loss" else None
        data = A.load_panel(panel, A.WINDOW, min_step=mn)
        canon = A.canonical(suffix, A.WINDOW, min_step=mn)
        xmax = A.XMAX[panel]
        out["xmax"][key] = xmax
        out["series"][key] = []
        for run, _ in RUN_KEYS:
            x, y = canon if run == "canonical" else data[run]
            out["series"][key].append(series(x, y, xmax, dec))
    full = {}
    for key, suffix in (("keep", "distillation/corrective_keep_frac"),
                        ("correct", "distillation/task_reward_correct_frac")):
        x, y = A.canonical(suffix, A.WINDOW)
        full[key] = series(x, y, 250, 4)
    out["full"] = full
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, type=Path, help="staged arXiv source directory")
    ap.add_argument("--work", required=True, type=Path,
                    help="directory holding k1_tokens_4way.json, k1_tokens.html, make_ablation_figure.py")
    ap.add_argument("--page", default=REPO, type=Path)
    ap.add_argument("--build", default=REPO / "build", type=Path)
    args = ap.parse_args()
    sys.path.insert(0, str(args.work.resolve()))
    import make_ablation_figure as A  # same loaders and windows as the paper figure
    main_tex = (args.src / "arxiv.tex").read_text()
    app_tex = (args.src / "appendix.tex").read_text()
    derived = json.loads((args.build / "derived.json").read_text())

    D = {
        "source": "arXiv 2610.30231v1",
        "oracle": derived["oracle"],
        "metrics": ["Geometry3K pass@1", "Geometry3K pass@8", "MathVerse", "Fig-desc recall",
                    "Geoperception pass@1", "Geoperception pass@4"],
        "main2b": metric_table(main_tex, "tab:main2b"),
        "main8b": metric_table(main_tex, "tab:main8b"),
        "q25": metric_table(main_tex, "tab:qwen25vl7b", n_label_cols=2),
        "coef": metric_table(main_tex, "tab:coefsweep"),
        "ablcfg": config_table(main_tex),
        "geop": {"2b": metric_table(app_tex, "tab:geoperception_predicate_2b"),
                 "8b": metric_table(app_tex, "tab:geoperception_predicate_8b"),
                 "7b": metric_table(app_tex, "tab:geoperception_predicate_7b")},
        "geop_cols": ["Angle", "Line", "OnLine", "Equal", "OnCirc", "Parallel", "Perp", "Avg."],
        "recall_sd": {"qwen3": pm_table(app_tex, "tab:figdesc_repeated_qwen3"),
                      "q25": pm_table(app_tex, "tab:figdesc_repeated_qwen25")},
        "compute": compute_inputs(app_tex),
        "examples": examples(derived["captions"], args.work),
        "dyn": dynamics(A),
    }
    for t in ("main2b", "main8b", "q25", "coef"):
        assert all(len(r["v"]) == 6 and None not in r["v"] for r in D[t]), t
    print("  tables:", {t: len(D[t]) for t in ("main2b", "main8b", "q25", "coef", "ablcfg")})
    print("  compute:", D["compute"])

    js = ("/* Generated by make_blog_data.py from the paper's source data (arXiv 2610.30231v1).\n"
          "   Edit the generator, not this file. */\n"
          "window.D = " + json.dumps(D, ensure_ascii=False, separators=(",", ":")) + ";\n")
    out = args.page / "data.js"
    out.write_text(js)
    print(f"wrote {out} ({len(js) / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
