#!/usr/bin/env python
"""Static assets for the project page (github.com/wen-ye-xwz/minimal-edit).

Reads the published arXiv source (2610.30231v1) and the k1-token report, and writes, with nothing
typed in by hand:

  <page>/media/overview.png        Figure 1 of the paper, rasterised from its PDF
  <page>/media/ex<idx>.png          the three worked-example diagrams (from k1_tokens.html)
  <build>/derived.json              numbers that exist only inside figure PDFs:
                                      oracle  : Geometry3K pass@1/pass@8, 2B/4B/8B, with and
                                                without the reference figure description
                                      captions: the reference figure description of each example

Needs PyMuPDF. make_blog_data.py consumes derived.json. From the repository root:

  python tools/make_blog_assets.py --src path/to/arxiv_source --work path/to/results

--src holds arxiv.tex, appendix.tex and figures/ (minimal_edit_overview.pdf, oracle_bottleneck.pdf,
example_captions.pdf); --work holds k1_tokens.html. --page defaults to the repository root and
--build to build/ (git-ignored).
"""
from __future__ import annotations

import argparse
import base64
import json
import re
from pathlib import Path

import fitz  # PyMuPDF

REPO = Path(__file__).resolve().parent.parent
EXAMPLES = ["602", "674", "1584"]
# keyword in the caption paragraph -> example idx (the paper figure shows exactly these three)
CAPTION_KEYS = {"right triangle": "602", "rectangle ABCD": "674", "circle": "1584"}


def render_overview(src: Path, page_dir: Path) -> None:
    doc = fitz.open(src / "figures/minimal_edit_overview.pdf")
    pix = doc[0].get_pixmap(matrix=fitz.Matrix(2.0, 2.0), alpha=False)
    out = page_dir / "media/overview.png"
    pix.save(out)
    print(f"wrote {out} ({pix.width}x{pix.height})")


def example_diagrams(report: Path, page_dir: Path) -> None:
    s = report.read_text()
    for idx in EXAMPLES:
        i = s.index(f"Example idx {idx}")
        j = s.find("Example idx", i + 10)
        sec = s[i:j if j != -1 else len(s)]
        m = re.search(r'<img[^>]*src="data:image/png;base64,([A-Za-z0-9+/=]+)"', sec)
        out = page_dir / f"media/ex{idx}.png"
        out.write_bytes(base64.b64decode(m.group(1)))
        print(f"wrote {out}")


def oracle_numbers(src: Path) -> dict:
    """Bar labels of the oracle figure. Value labels carry three decimals; axis ticks carry one."""
    page = fitz.open(src / "figures/oracle_bottleneck.pdf")[0]
    mid = page.rect.width / 2
    vals = {"p1": [], "p8": []}
    for x0, y0, x1, y1, word, *_ in page.get_text("words"):
        if re.fullmatch(r"0\.\d{3}", word):
            vals["p1" if x0 < mid else "p8"].append((x0, float(word)))
    out = {"models": ["2B", "4B", "8B"]}
    for panel, pts in vals.items():
        seq = [v for _, v in sorted(pts)]
        assert len(seq) == 6, (panel, seq)
        out[panel] = {"none": seq[0::2], "desc": seq[1::2]}   # bars alternate none/desc per model
    return out


def caption_texts(src: Path) -> dict:
    page = fitz.open(src / "figures/example_captions.pdf")[0]
    out = {}
    for b in page.get_text("blocks"):
        text = re.sub(r"\s+", " ", b[4]).strip()
        for key, idx in CAPTION_KEYS.items():
            if key in text and idx not in out:
                out[idx] = text
                break
    assert sorted(out) == sorted(EXAMPLES), out.keys()
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, type=Path, help="staged arXiv source directory")
    ap.add_argument("--work", required=True, type=Path, help="directory holding k1_tokens.html")
    ap.add_argument("--page", default=REPO, type=Path)
    ap.add_argument("--build", default=REPO / "build", type=Path)
    args = ap.parse_args()
    page_dir = args.page
    (page_dir / "media").mkdir(parents=True, exist_ok=True)
    args.build.mkdir(parents=True, exist_ok=True)
    render_overview(args.src, page_dir)
    example_diagrams(args.work / "k1_tokens.html", page_dir)
    derived = {"oracle": oracle_numbers(args.src), "captions": caption_texts(args.src)}
    (args.build / "derived.json").write_text(json.dumps(derived, indent=1))
    print(json.dumps(derived, indent=1))


if __name__ == "__main__":
    main()
