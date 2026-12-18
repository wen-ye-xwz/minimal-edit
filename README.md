# Edit, Don't Imitate: project page

Interactive project page for **Edit, Don't Imitate: Minimal-Edit On-Policy Distillation for
Multimodal Reasoning** ([arXiv:2610.30231](https://arxiv.org/abs/2610.30231)).

Live page: https://wen-ye-xwz.github.io/minimal-edit/

## Layout

| path | what it is |
| --- | --- |
| `index.html` | the article |
| `style.css` | design tokens and components (light and dark mode) |
| `app.js` | the interactive figures, plain JavaScript, no build step |
| `data.js` | every number shown on the page, generated from the paper's tables and figure data (edit the generator, not this file) |
| `media/` | the three worked-example diagrams (Geometry3K), the USC logotype, and the paper's overview figure (shown only without JavaScript; the page draws an animated version) |
| `og.png`, `tools/og.html` | social preview card and its source |
| `tools/make_blog_assets.py` | writes `media/overview.png` and the example diagrams, and reads the numbers that exist only inside figure PDFs |
| `tools/make_blog_data.py` | writes `data.js` from the arXiv LaTeX tables, the per-token k1 data and the training logs |
| `tools/og_shot.py`, `tools/cdp_shot.py` | headless Chrome: render `og.png`; QA screenshots and console errors |
| `fonts/` | Montserrat, SIL Open Font License 1.1 (`fonts/OFL.txt`) |
| `vendor/mathjax/` | MathJax 3.2.2 SVG build, Apache License 2.0 (`vendor/mathjax/LICENSE`) |

Everything is static and self-contained (no CDN requests), so the page also works offline.

## Preview locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly from disk also works.

## Regenerate

`data.js` and the generated images in `media/` come from the generators; edit those, not the outputs. From the
repository root:

```bash
python tools/make_blog_assets.py --src path/to/arxiv_source --work path/to/results
python tools/make_blog_data.py   --src path/to/arxiv_source --work path/to/results
```

`--src` is the paper's arXiv source (`arxiv.tex`, `appendix.tex`, `figures/`). `--work` is the experiment results
directory: `k1_tokens.html`, `k1_tokens_4way.json`, and `make_ablation_figure.py`, whose loaders read the training
logs so the page's curves use the same smoothing as the paper's figures. These inputs are not in this repository.
`make_blog_assets.py` needs PyMuPDF and writes `build/derived.json`, which `make_blog_data.py` reads.

## Deploy

GitHub Pages, branch `main`, folder `/` (root). `.nojekyll` makes Pages serve the files as they are.
