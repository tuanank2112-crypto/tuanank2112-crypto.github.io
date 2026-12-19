# lenq.dev: portfolio of Lê Như Ý

Live: **https://tuanank2112-crypto.github.io**

Plain static site, no build step. English by default; the **EN / VI** switch in the top bar shows Vietnamese.

| File | Role |
|---|---|
| `index.html` | Content (English source text) |
| `assets/js/i18n-vi.js` | Vietnamese strings, keyed by `data-i18n` / `data-i18n-attr` |
| `assets/js/portfolio.js` | Hash router, sub-menu + scroll-spy, filters, theme and language switches |
| `assets/js/bg.js` | Animated anime-style background drawn on a canvas (original procedural art) |
| `assets/css/portfolio.css` | "Operator file" UI: tokens for light and dark, components, responsive rules |
| `assets/css/fonts.css` | Self-hosted Saira Condensed, JetBrains Mono (+ Geist), SIL OFL |

To translate a new element, give it `data-i18n="key"` and add `key` to `i18n-vi.js`. Navigation labels use `data-nav-vi`, `data-nav-sub-vi`, `data-title-vi` and `data-filters-vi`.

Pages are hash routes: `#overview`, `#case`, `#projects`, `#experience`, `#about`.

Preview locally over HTTP; fonts and mask icons are blocked on `file://`:

```bash
python -m http.server 8000
```
