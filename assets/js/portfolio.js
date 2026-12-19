/* lenq.dev portfolio — page router, dock + sub-menu indicators, scroll-spy,
   project filters, theme toggle, count-up numbers, copy email. No deps. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 820px)");

  const pages = $$(".page");
  const pageIds = pages.map((p) => p.id);
  // Old single-page anchors keep working after the redesign.
  const legacy = { casestudies: "case", benchmarks: "overview", stack: "about", education: "about" };

  const content = $("#content");
  const subItems = $("#subItems");
  const subChips = $("#subChips");
  const subPill = $(".sub-pill");
  const dock = $(".dock");
  const dockIndicator = $(".dock-indicator");

  /* ---------- Language (English source, Vietnamese overlay) ---------- */
  const VI = window.LENQ_VI || {};
  const STR = {
    en: { onPage: "On this page", filter: "Filter by group", projects: (n) => n + (n === 1 ? " project" : " projects"),
          lat: "ms per step · lower is better", vram: "Peak VRAM vs the 4.0 GB limit",
          dark: "Dark mode", light: "Light mode", copied: "Email copied", site: "Lê Như Ý (lenq) — AI & Edge AI Engineer" },
    vi: { onPage: "Trong trang này", filter: "Lọc theo nhóm", projects: (n) => n + " dự án",
          lat: "ms mỗi bước · thấp hơn là tốt hơn", vram: "VRAM đỉnh so với giới hạn 4.0 GB",
          dark: "Giao diện tối", light: "Giao diện sáng", copied: "Đã copy email", site: "Lê Như Ý (lenq) — Kỹ sư AI & Edge AI" },
  };
  let lang = root.lang === "vi" ? "vi" : "en";
  const t = (k) => STR[lang][k];
  // Read data-<name>, or data-<name>-vi when Vietnamese is on and it exists.
  const pick = (el, name) => (lang === "vi" && el.dataset[name + "Vi"] != null ? el.dataset[name + "Vi"] : el.dataset[name]);
  const enHtml = new Map(), enAttr = new Map();
  function applyText() {
    $$("[data-i18n]").forEach((el) => {
      if (!enHtml.has(el)) enHtml.set(el, el.innerHTML); // English source, captured once
      const vi = VI[el.dataset.i18n];
      el.innerHTML = lang === "vi" && vi != null ? vi : enHtml.get(el);
    });
    $$("[data-i18n-attr]").forEach((el) => {
      if (!enAttr.has(el)) enAttr.set(el, {});
      const store = enAttr.get(el);
      el.dataset.i18nAttr.split(";").forEach((pair) => {
        const [attr, key] = pair.split(":");
        if (!(attr in store)) store[attr] = el.getAttribute(attr);
        el.setAttribute(attr, lang === "vi" && VI[key] != null ? VI[key] : store[attr]);
      });
    });
    $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false"));
  }
  let current = null;
  let spyLock = 0; // ignore scroll-spy while a programmatic scroll is running

  // The element that actually scrolls: the content pane on desktop, the window on phones.
  const scroller = () => (mobile.matches ? window : content);
  const scrollTopOf = () => (mobile.matches ? window.scrollY : content.scrollTop);

  /* ---------- Count-up numbers ---------- */
  function format(v, el) {
    const d = +(el.dataset.decimals || 0);
    let s = v.toFixed(d);
    if (el.dataset.sep) s = (+s).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    return s + (el.dataset.suffix || "");
  }
  function countUp(page) {
    $$("[data-count]", page).forEach((el) => {
      const end = parseFloat(el.dataset.count);
      if (reduced.matches) { el.textContent = format(end, el); return; }
      const t0 = performance.now(), dur = 900;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - k, 3); // ease-out cubic
        el.textContent = format(end * e, el);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- Dock indicator ---------- */
  function moveDockIndicator() {
    const active = $(".dock-btn[aria-current='page']", dock);
    if (!active || mobile.matches) return;
    const y = active.offsetTop + active.offsetHeight / 2 - dockIndicator.offsetHeight / 2;
    dockIndicator.style.setProperty("--y", y + "px");
  }

  /* ---------- Sub-menu (built from the page's [data-nav] sections or its filters) ---------- */
  function buildSubmenu(page) {
    $$(".sub-btn", subItems).forEach((b) => b.remove());
    subChips.innerHTML = "";
    const filters = page.dataset.filters ? JSON.parse(pick(page, "filters")) : null;
    $("#subTitle").textContent = filters ? t("filter") : t("onPage");

    const items = filters
      ? filters.map(([key, label, icon]) => ({
          key, label, icon,
          sub: t("projects")((key === "all" ? $$(".project", page) : $$(`.project[data-category="${key}"]`, page)).length),
        }))
      : $$("[data-nav]", page).map((s) => ({ key: s.id, label: pick(s, "nav"), icon: s.dataset.navIcon || "i-right", sub: pick(s, "navSub") || "" }));

    items.forEach((it, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sub-btn";
      b.dataset.key = it.key;
      b.innerHTML = `<span class="ico-holder"><span class="ico ${it.icon}"></span></span><span>${it.label}${it.sub ? `<small>${it.sub}</small>` : ""}</span>`;
      b.addEventListener("click", () => (filters ? applyFilter(page, it.key) : goToSection(it.key)));
      subItems.appendChild(b);

      const c = document.createElement("button");
      c.type = "button";
      c.className = "chip";
      c.dataset.key = it.key;
      c.textContent = it.label;
      c.addEventListener("click", () => (filters ? applyFilter(page, it.key) : goToSection(it.key)));
      subChips.appendChild(c);
      if (i === 0) setSubActive(it.key, true);
    });
    if (filters) applyFilter(page, "all", true);
  }

  function setSubActive(key, instant) {
    let activeBtn = null;
    $$(".sub-btn", subItems).forEach((b) => {
      const on = b.dataset.key === key;
      b.setAttribute("aria-current", on ? "true" : "false");
      if (on) activeBtn = b;
    });
    $$(".chip", subChips).forEach((c) => c.setAttribute("aria-pressed", c.dataset.key === key ? "true" : "false"));
    if (activeBtn) {
      if (instant) subPill.style.transition = "none";
      subPill.style.setProperty("--y", activeBtn.offsetTop + "px");
      subPill.style.setProperty("--h", activeBtn.offsetHeight + "px");
      subPill.style.opacity = 1;
      if (instant) requestAnimationFrame(() => (subPill.style.transition = ""));
    }
  }

  function goToSection(id) {
    const el = document.getElementById(id);
    if (!el) return;
    setSubActive(id);
    spyLock = performance.now() + 700;
    el.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" });
  }

  function applyFilter(page, key, instant) {
    $$(".project", page).forEach((p) => (p.hidden = !(key === "all" || p.dataset.category === key)));
    setSubActive(key, instant);
  }

  /* Scroll-spy: highlight the last section whose top has passed the top of the scroller. */
  function spy() {
    if (!current || current.dataset.filters || performance.now() < spyLock) return;
    const secs = $$("[data-nav]", current);
    if (!secs.length) return;
    const top = mobile.matches ? 90 : content.getBoundingClientRect().top + 90;
    let active = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top <= top) active = s;
    // At the very bottom, the last section wins.
    const atEnd = mobile.matches
      ? window.innerHeight + window.scrollY >= document.body.scrollHeight - 4
      : content.scrollTop + content.clientHeight >= content.scrollHeight - 4;
    if (atEnd) active = secs[secs.length - 1];
    setSubActive(active.id);
  }

  /* ---------- Router ---------- */
  function resolve() {
    let h = decodeURIComponent(location.hash.slice(1));
    if (legacy[h]) h = legacy[h];
    return pageIds.includes(h) ? h : "overview";
  }

  function show(id, opts = {}) {
    const page = document.getElementById(id);
    if (!page) return;
    const changed = current !== page;
    pages.forEach((p) => (p.hidden = p !== page));
    current = page;

    $$(".dock-btn[data-page-link]").forEach((a) => {
      if (a.dataset.pageLink === id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    $("#tabText").textContent = pick(page, "title");
    $("#tabIcon").className = "ico " + page.dataset.icon;
    $("#tabCode").textContent = String(pageIds.indexOf(id) + 1).padStart(2, "0");
    document.title = (id === "overview" ? "" : pick(page, "title") + " · ") + t("site");
    moveDockIndicator();

    if (changed) {
      buildSubmenu(page);
      if (mobile.matches) window.scrollTo(0, 0); else content.scrollTop = 0;
      if (!reduced.matches) {
        page.classList.remove("is-entering");
        void page.offsetWidth; // restart the entrance animation
        page.classList.add("is-entering");
      }
      countUp(page);
    }
    else if (opts.force) {
      // Language switch: rebuild labels but keep the scroll position and active item.
      const active = $(".sub-btn[aria-current='true']");
      const key = active && active.dataset.key;
      buildSubmenu(page);
      if (key) (page.dataset.filters ? applyFilter(page, key, true) : setSubActive(key, true));
    }
    if (opts.section) requestAnimationFrame(() => goToSection(opts.section));
  }

  // Page ids double as hashes, so the browser's native anchor jump would scroll past the
  // header (phones) or the sub-menu chips (tablets). Undo it whenever the hash names a whole page rather than a section.
  const undoAnchorJump = () => {
    const raw = location.hash.slice(1);
    if (!(pageIds.includes(raw) || !raw)) return;
    if (mobile.matches) window.scrollTo(0, 0); else content.scrollTop = 0;
  };
  window.addEventListener("hashchange", () => {
    const raw = location.hash.slice(1);
    // Legacy section anchors (e.g. #benchmarks) map to a page + section.
    show(resolve(), raw === "benchmarks" ? { section: "ov-bench" } : {});
    undoAnchorJump();
  });
  window.addEventListener("load", () => requestAnimationFrame(undoAnchorJump));

  // Links that should open a page AND jump to one of its sections.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-goto]");
    if (!a) return;
    e.preventDefault();
    const pageId = a.getAttribute("href").slice(1);
    if (location.hash.slice(1) !== pageId) history.pushState(null, "", "#" + pageId);
    show(pageId, { section: a.dataset.goto });
  });

  content.addEventListener("scroll", spy, { passive: true });
  window.addEventListener("scroll", spy, { passive: true });
  window.addEventListener("resize", () => { moveDockIndicator(); const a = $(".sub-btn[aria-current='true']"); if (a) setSubActive(a.dataset.key, true); });

  /* ---------- Benchmark view toggle ---------- */
  $$("[data-bench]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const v = btn.dataset.bench;
      $$("[data-bench]").forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      $$("[data-bench-view]").forEach((el) => {
        el.hidden = el.dataset.benchView !== v;
        // Replay the bar growth when a view appears.
        if (!el.hidden) $$(".track > span", el).forEach((s) => { s.style.animation = "none"; void s.offsetWidth; s.style.animation = ""; });
      });
      $("#benchNote").textContent = t(v);
    })
  );

  /* ---------- Theme ---------- */
  const themeIcon = $("#themeIcon"), themeTip = $("#themeTip");
  function syncThemeUi() {
    const dark = root.dataset.theme === "dark";
    themeIcon.className = "ico " + (dark ? "i-moon" : "i-sun");
    themeTip.textContent = dark ? t("light") : t("dark");
  }
  $("#themeToggle").addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => { root.dataset.theme = next; syncThemeUi(); };
    try { localStorage.setItem("lenq-theme", next); } catch (e) {}
    if (document.startViewTransition && !reduced.matches) document.startViewTransition(apply);
    else apply();
  });
  syncThemeUi();

  /* ---------- Copy email ---------- */
  const toast = $("#toast");
  let toastTimer;
  $("#copyEmail").addEventListener("click", async () => {
    const email = "lenkuy435@gmail.com";
    let ok = false;
    try { await navigator.clipboard.writeText(email); ok = true; } catch (e) {
      const t = document.createElement("textarea"); // fallback for non-secure contexts
      t.value = email; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand("copy"); } catch (e2) {}
      t.remove();
    }
    if (!ok) { location.href = "mailto:" + email; return; }
    $("#toastText").textContent = t("copied") + ": " + email;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  });

  /* ---------- Language switch ---------- */
  function setLang(next) {
    lang = next;
    root.lang = next;
    try { localStorage.setItem("lenq-lang", next); } catch (e) {}
    applyText();
    syncThemeUi();
    const benchOn = $("[data-bench][aria-pressed='true']");
    $("#benchNote").textContent = t(benchOn ? benchOn.dataset.bench : "lat");
    if (current) show(current.id, { force: true });
  }
  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => { if (b.dataset.lang !== lang) setLang(b.dataset.lang); }));

  /* ---------- HUD clock (Hanoi time) ---------- */
  const hudClock = $("#hudClock");
  const tick = () => { hudClock.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour12: false }); };
  tick(); setInterval(tick, 1000);

  /* ---------- Boot ---------- */
  applyText();
  $("#benchNote").textContent = t("lat");
  syncThemeUi();
  show(resolve(), location.hash.slice(1) === "benchmarks" ? { section: "ov-bench" } : {});
  // Fonts change metrics; re-measure indicators once they are ready.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { moveDockIndicator(); spy(); });
})();
