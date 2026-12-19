(() => {
  "use strict";

  const themes = {
    light: {
      sky: ["#3b8de0", "#8fd0f5", "#f3fbff", "#dff5fd"],
      cloud: ["#c9d9f2", "#e2edff", "#ffffff", "#fffdf4"],
      cube: ["#ffffff", "#e1f8fa", "#b8e4ed"],
      edge: "#1aa6b76b", ink: "#096480"
    },
    dark: {
      sky: ["#050a1a", "#0d2148", "#1a3c74", "#081630"],
      cloud: ["#101937", "#192954", "#274784", "#96faff"],
      cube: ["#295278", "#152f50", "#091a34"],
      edge: "#69eaffbf", ink: "#91faff"
    }
  };
  const canvas = document.getElementById("bg");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false });
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const tau = Math.PI * 2;
  const pad = 16;
  let w, h, dpr, unit, night, palette, sky, overlay, seed;
  const clouds = [], cubes = [], stars = [];

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function surface(width, height) {
    const el = document.createElement("canvas");
    el.width = Math.ceil(width * dpr);
    el.height = Math.ceil(height * dpr);
    const c = el.getContext("2d");
    c.scale(dpr, dpr);
    return c;
  }

  function stops(gradient, colors, positions) {
    colors.forEach((color, i) => gradient.addColorStop(
      positions ? positions[i] : i / (colors.length - 1), color
    ));
    return gradient;
  }

  function polygon(c, color, ...points) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }

  function glow(c, x, y, r, colors, positions) {
    c.fillStyle = stops(c.createRadialGradient(x, y, 0, x, y, r), colors, positions);
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  const rainbow = ["#ff4e61", "#ffe44a", "#55ff92", "#42edff", "#9761ff"];

  function daylight(c) {
    c.translate(w * 0.9, -h * 0.04);
    glow(c, 0, 0, unit * 0.68, ["#fff", "#fffde4db", "#d8ffff54", "#d8ffff00"],
      [0, 0.12, 0.52, 1]);
    c.globalCompositeOperation = "lighter";
    for (const angle of [0.28, 0.43, 0.48, 0.75, 1.14, 1.36]) {
      c.save();
      c.rotate(-angle);
      const length = Math.max(w, h);
      const ray = stops(c.createLinearGradient(0, 0, 0, length),
        ["#fffbe21f", "#fffbe209", "#fffbe200"]);
      polygon(c, ray, 0, 0, -length * 0.05, length, length * random() * 0.09, length);
      c.restore();
    }
    c.rotate(-Math.atan2(h * 0.37, w));
    const prism = stops(c.createLinearGradient(-w, 0, 0, 0), rainbow);
    c.shadowBlur = 9;
    c.shadowColor = "#c1fbff";
    c.globalAlpha = 0.25;
    c.fillStyle = prism;
    c.fillRect(-w * 1.2, 0, w * 1.2, 1.4);
    c.globalAlpha = 0.09;
    c.fillRect(-w * 1.2, 4, w * 1.2, 3);
  }

  function burst(c) {
    c.translate(w * 0.885, h * 0.114);
    const r = unit * 0.091;
    c.globalCompositeOperation = "lighter";
    glow(c, 0, 0, r * 5, ["#54faff", "#109eef9c", "#2540bb45", "#231bae00"],
      [0, 0.14, 0.45, 1]);
    glow(c, 0, 0, r, ["#ffffff", "#b8ffff", "#19baff88", "#0879f400"],
      [0, 0.09, 0.35, 1]);
    c.strokeStyle = stops(c.createLinearGradient(-r, -r / 2, r, r / 2), rainbow);
    for (const scale of [1, 1.045, 1.9]) {
      c.globalAlpha = scale === 1 ? 0.78 : 0.13;
      c.lineWidth = scale === 1 ? 1.4 : 0.8;
      c.beginPath();
      c.arc(0, 0, r * scale, 0, tau);
      c.stroke();
    }
    c.globalAlpha = 1;
    for (const [angle, length] of [[-0.14, 7], [-1.18, 3.2], [0.64, 1.55]]) {
      c.save();
      c.rotate(angle);
      const l = length * r;
      const beam = stops(c.createLinearGradient(-l, 0, l, 0),
        ["#428aff00", "#65ecff99", "#fff", "#65ecff99", "#428aff00"]);
      polygon(c, beam, -l, 0, 0, -1.9, l, 0, 0, 1.9);
      c.globalAlpha = 0.15;
      polygon(c, beam, -l, 0, 0, -9, l, 0, 0, 9);
      c.restore();
    }
    for (let i = 0; i < 46; i++) {
      c.rotate(random() * tau);
      const length = r * (0.3 + random() ** 3 * 1.6);
      polygon(c, "#a5ffff35", 0, -1, length, 0, 0, 1);
    }
  }

  function makeSky() {
    const c = surface(w + pad * 2, h + pad * 2);
    c.translate(pad, pad);
    c.fillStyle = stops(c.createLinearGradient(0, 0, 0, h), palette.sky, [0, 0.37, 0.71, 1]);
    c.fillRect(-pad, -pad, w + 2 * pad, h + 2 * pad);
    if (night) burst(c);
    else daylight(c);
    return c.canvas;
  }

  // Clip successive offset silhouettes to the same bank for hard cel shadows.
  function cloudSprite(size) {
    const c = surface(size, size * 0.55);
    c.scale(size / 500, size / 500);
    const lobes = [[256, 207, 205, 23], [241, 145, 91, 95],
      [155, 173, 61, 54], [323, 164, 73, 61], [397, 194, 44, 32]];
    for (let i = 0; i < 34; i++) {
      const x = 50 + random() * 400;
      const k = 1 - Math.abs(x - 245) / 205;
      const radius = 10 + random() * (16 + 25 * k);
      lobes.push([x, 207 - k * k * random() * 135, radius, radius * 0.86]);
    }
    for (let i = 0; i < 12; i++) {
      lobes.push([48 + random() * 401, 212 + random() * 36, 12 + random() * 34, 1 + random() * 4]);
    }
    function shape(dx, dy, color) {
      c.beginPath();
      for (const [x, y, a, b] of lobes) {
        c.moveTo(x + dx + a, y + dy);
        c.ellipse(x + dx, y + dy, a, b, 0, 0, tau);
      }
      c.fillStyle = color;
      c.fill();
    }
    const [base, middle, light, rim] = palette.cloud;
    shape(0, 0, night ? rim : base);
    c.clip();
    if (night) {
      shape(-2, 3, light);
      shape(-9, 12, middle);
      shape(-19, 35, base);
    } else {
      shape(9, -22, middle);
      shape(21, -36, light);
      // Restore the warm crown while retaining the blue underside.
      c.fillStyle = stops(c.createLinearGradient(0, 42, 0, 186), ["#fffdf3a6", "#ffffff00"]);
      c.fillRect(0, 0, 500, 190);
    }
    return c.canvas;
  }

  function makeClouds() {
    seed = 132;
    clouds.length = 0;
    const layout = [
      [0.19, 0.54, 0.36], [0.77, 0.49, 0.42], [0.47, 0.68, 0.52],
      [0.02, 0.39, 0.31], [0.98, 0.35, 0.27],
      [0.04, 0.52, 0.58], [0.97, 0.59, 0.67], [0.11, 0.73, 0.71],
      [0.83, 0.8, 0.55], [0.53, 0.92, 0.64]
    ];
    layout.forEach(([x, y, scale], i) => {
      const size = unit * scale;
      const far = i < 5;
      clouds.push({ x: x * w, y: y * h - size * 0.45, size, far,
        image: cloudSprite(size), speed: (far ? 1 : 2.5) + random() });
    });
  }

  function cubeSprite(s, lit) {
    const c = surface(2 * s + 16, 2.32 * s + 16);
    c.translate(s + 8, s * 1.16 + 8);
    const a = s / Math.sqrt(3);
    const [top, left, right] = palette.cube;
    c.strokeStyle = palette.edge;
    c.lineWidth = 0.8;
    polygon(c, left, -s, -a, 0, 0, 0, 2*a, -s, a);
    c.stroke();
    polygon(c, right, 0, 0, s, -a, s, a, 0, 2*a);
    c.stroke();
    polygon(c, night && lit ? "#6adfee" : top, 0, -2*a, s, -a, 0, 0, -s, -a);
    c.stroke();
    if (night) {
      c.shadowColor = "#00dcff";
      c.shadowBlur = 5 * dpr;
      c.stroke();
      c.beginPath();
      c.moveTo(-s, -a);
      c.lineTo(-s, a);
      c.lineTo(0, 2*a);
      c.lineTo(s, a);
      c.lineTo(s, -a);
      c.moveTo(0, 0);
      c.lineTo(0, 2*a);
      c.stroke();
    }
    return c.canvas;
  }

  function makeCubes() {
    seed = 721;
    cubes.length = 0;
    const anchors = [[0.09, 0.86], [0.27, 0.98], [0.65, 0.95],
      [0.83, 0.89], [0.94, 0.74], [0.93, 0.49]];
    for (let i = 0; i < 48; i++) {
      const [ax, ay] = anchors[i % anchors.length];
      const depth = (i + 1) / 48;
      const s = unit * (0.006 + 0.064 * depth ** 2 * (0.45 + random()));
      const x = ax + (random() - 0.5) * (ay < 0.8 ? 0.13 : 0.25);
      const y = ay + (random() - 0.5) * 0.23 - (1 - depth) * 0.08;
      cubes.push({
        x: x * w, y: Math.min(0.99, x > 0.18 && x < 0.82 ? Math.max(y, 0.82) : y) * h,
        depth, phase: random() * tau, speed: 0.34 + random() * 0.6,
        image: cubeSprite(s, i % 7 === 2)
      });
    }
  }

  function makeStars() {
    seed = 352;
    stars.length = 0;
    const sprites = new Map();
    for (let i = 0; i < (night ? 218 : 34); i++) {
      const x = random(), y = random() ** 1.45 * 0.89;
      const central = x > 0.2 && x < 0.8 && y > 0.19;
      const large = !night || i < 18;
      const r = large ? Math.round(3 + random() ** 2 * 10) : Math.round(2 + random() * 4) / 4;
      const key = i % 3 || large ? r : -r;
      if (!sprites.has(key)) sprites.set(key, starSprite(r, large, key < 0));
      stars.push({ image: sprites.get(key), x: x * w, y: y * h, phase: random() * tau,
        speed: 0.6 + random() * 1.8, alpha: central ? 0.14 : 0.55 + random() * 0.45 });
    }
  }

  function starSprite(r, large, blue) {
      const c = surface(r * 3 + 2, r * 3 + 2);
      c.translate(r * 1.5 + 1, r * 1.5 + 1);
      if (large) {
        glow(c, 0, 0, r * 1.5, ["#ffffffde", "#80eeff00"]);
        polygon(c, "#fff", 0, -r, r*0.1, -r*0.1, r*0.75, 0, r*0.1, r*0.1,
          0, r, -r*0.1, r*0.1, -r*0.75, 0, -r*0.1, -r*0.1);
      } else {
        c.fillStyle = blue ? "#96dbff" : "#fff";
        c.beginPath();
        c.arc(0, 0, r, 0, tau);
        c.fill();
      }
      return c.canvas;
  }

  function makeOverlay() {
    const c = surface(w, h);
    c.fillStyle = palette.ink;
    c.globalAlpha = 0.076;
    for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 0.8, h);
    for (let y = 0; y < h; y += 64) c.fillRect(0, y, w, 0.8);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "destination-in";
    glow(c, w / 2, h / 2, Math.hypot(w, h) / 2, ["#0000", "#0000", "#000"], [0, 0.4, 1]);
    c.globalCompositeOperation = "source-over";
    const reach = unit * 0.44;
    for (let x = 5; x < reach; x += 9) {
      for (let y = 5; y < reach; y += 9) {
        const r = (1 - Math.hypot(x, y) / reach) * 2;
        if (r <= 0) continue;
        c.fillStyle = palette.ink;
        c.globalAlpha = 0.15;
        c.beginPath();
        c.arc(x, h - y, r, 0, tau);
        c.fill();
      }
    }
    c.globalAlpha = 0.35;
    c.font = "10px monospace";
    function label(x, y, text) {
      c.fillRect(x - 5, y, 11, 1);
      c.fillRect(x, y - 5, 1, 11);
      c.fillText(text, x + 12, y + 4);
    }
    label(24, h * 0.24, "SKY-01");
    label(w - 97, h * 0.67, "ALT 0420");
    label(28, h - 30, "N 21.03 / E 105.85");
    return c.canvas;
  }

  let time = 0, mx = 0, my = 0, tx = 0, ty = 0;
  function sprite(img, x, y) {
    ctx.drawImage(img, x * dpr - img.width / 2, y * dpr - img.height / 2);
  }

  // Draw at native backing resolution so no sprite needs rescaling.
  function paint() {
    ctx.drawImage(sky, Math.round((mx * 2 - pad) * dpr), Math.round((my * 2 - pad) * dpr));
    for (const s of stars) {
      ctx.globalAlpha = s.alpha * (0.68 + 0.32 * Math.sin(time * s.speed + s.phase));
      sprite(s.image, s.x + mx * 4, s.y + my * 4);
    }
    for (const bank of clouds) {
      const span = w + bank.size + pad * 2;
      const start = bank.x - bank.size / 2;
      const x = start - (time * bank.speed % span);
      const pos = x < -bank.size - pad ? x + span : x;
      const offset = bank.far ? 4 : 8;
      const edge = Math.abs((pos + bank.size / 2) / w - 0.5);
      ctx.globalAlpha = (bank.far ? 0.47 : 1) * Math.min(1, 0.21 + 2.7 * Math.max(0, edge - 0.12));
      ctx.drawImage(bank.image, (pos + mx * offset) * dpr, (bank.y + my * offset) * dpr);
    }
    for (const b of cubes) {
      const offset = 4 + 8 * b.depth;
      const bob = (2 + b.depth * 5) * Math.sin(time * b.speed + b.phase);
      ctx.globalAlpha = 0.18 + 0.82 * b.depth;
      sprite(b.image, b.x + mx * offset, b.y + my * offset + bob);
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(overlay, 0, 0);
  }

  let frame, last, resizeTimer;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const delta = now - last;
    if (delta < 1000 / 30 - 0.5) return;
    last = now;
    const dt = Math.min(delta / 1000, 0.1);
    time += dt;
    const ease = 1 - Math.exp(-5 * dt);
    mx += (tx - mx) * ease;
    my += (ty - my) * ease;
    paint();
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    if (motion.matches) mx = my = 0;
    paint();
    last = performance.now();
    if (!motion.matches) frame = requestAnimationFrame(tick);
  }

  function layout() {
    w = Math.max(1, innerWidth);
    h = Math.max(1, innerHeight);
    unit = Math.min(w, h);
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = "100vw";
    canvas.style.height = "100vh";
    night = root.dataset.theme === "dark";
    palette = night ? themes.dark : themes.light;
    seed = 33;
    sky = makeSky();
    overlay = makeOverlay();
    makeClouds();
    makeCubes();
    makeStars();
    sync();
  }

  window.addEventListener("mousemove", e => {
    tx = 2 * e.clientX / w - 1;
    ty = 2 * e.clientY / h - 1;
  });
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 150);
  });
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  new MutationObserver(layout).observe(root, { attributeFilter: ["data-theme"] });
  layout();
})();
