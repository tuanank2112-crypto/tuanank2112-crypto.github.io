# lenq.dev: portfolio of Lê Như Ý

Live: **https://tuanank2112-crypto.github.io**

Plain static site with no build step: `index.html`, `assets/css/portfolio.css`, `assets/js/portfolio.js`.

The design follows a soft-UI (neumorphic) system with a single light source:

- **Tokens** (light and dark themes): canvas, ink, accent, and the relief gradients, all at the top of `portfolio.css`.
- **Relief**: raised and recessed surfaces built from gradient faces, gradient borders and paired shadows.
- **Layout**: dock, a notched frame with a title tab, a sub-menu with a sliding active pill, and the content pane.
- **Font**: Geist Variable (SIL OFL, see `assets/fonts/Geist-OFL.txt`).
- **Icons**: SVG files tinted with CSS `mask-image` + `currentColor`.

Pages are hash routes: `#overview`, `#case`, `#projects`, `#experience`, `#about`.

Preview locally over HTTP; fonts and mask icons are blocked on `file://`:

```bash
python -m http.server 8000
```
