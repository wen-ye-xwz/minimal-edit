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
| `fonts/` | Montserrat, SIL Open Font License 1.1 (`fonts/OFL.txt`) |
| `vendor/mathjax/` | MathJax 3.2.2 SVG build, Apache License 2.0 (`vendor/mathjax/LICENSE`) |

Everything is static and self-contained (no CDN requests), so the page also works offline.

## Preview locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly from disk also works.

## Deploy

GitHub Pages, branch `main`, folder `/` (root). `.nojekyll` makes Pages serve the files as they are.
