# lenq.dev: portfolio of Lê Như Ý

Live: **https://tuanank2112-crypto.github.io**

Static site (HTML + Tailwind CSS, no build step needed to serve).
Rebuild CSS after editing `index.html`:

```bash
npx tailwindcss@3 -c tailwind.config.js -i src/input.css -o assets/style.css --minify
```
