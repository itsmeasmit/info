// "Liquid glass" for buttons and controls: light bending at the edges (Chromium),
// a highlight that follows the pointer, jelly-like stretch and springy presses,
// and glass highlights that slide between menu items and filters.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const SPRING = 'cubic-bezier(.34, 1.56, .64, 1)';

// Everything that gets the glass treatment and reacts to the pointer.
export const GLASS = '.pill, .icon-btn, .chip, .mail-btn, .circle-arrow, .status, .theme-switch, .lg';

/* ---------- refraction maps (drawn once, used by SVG filters) ---------- */

function displacementMap(kind) {
  const n = 128;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n - 0.5, v = (y + 0.5) / n - 0.5;
      // distance to the edge of a squircle, 0 at the rim, 0.5 at the centre
      const r = Math.pow(Math.pow(Math.abs(u) * 2, 4) + Math.pow(Math.abs(v) * 2, 4), 0.25);
      const edge = Math.max(0, 1 - r);
      const len = Math.hypot(u, v) || 1;
      let dx = 0, dy = 0;
      const band = kind === 'lens' ? 0.45 : 0.28;
      if (edge < band && kind !== 'ripple') {
        const m = Math.pow(1 - edge / band, 2.2);
        dx -= (u / len) * m; dy -= (v / len) * m;   // bend light inward at the rim
      }
      if (kind === 'lens') { dx -= u * 0.9; dy -= v * 0.9; } // magnify the middle
      if (kind === 'ripple') {
        // concentric waves that fade towards the edge, like a drop hitting water
        const rr = Math.min(1, len * 2);
        const wave = rr < 1 ? Math.sin(rr * Math.PI * 5) * Math.pow(1 - rr, 1.4) : 0;
        dx = (u / len) * wave; dy = (v / len) * wave;
      }
      const i = (y * n + x) * 4;
      img.data[i] = 128 + Math.max(-1, Math.min(1, dx)) * 127;
      img.data[i + 1] = 128 + Math.max(-1, Math.min(1, dy)) * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

function injectFilters() {
  const rim = displacementMap('rim'), lens = displacementMap('lens');
  const filter = (id, href, scale) => `
    <filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feImage href="${href}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="bent"/>
      <feGaussianBlur in="bent" stdDeviation="0.4"/>
    </filter>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  svg.innerHTML = `<defs>${filter('lg-rim', rim, 28)}${filter('lg-rim-lg', rim, 46)}${filter('lg-lens', lens, 38)}</defs>`;
  document.body.prepend(svg);
}

/** Only Chromium can bend the backdrop with an SVG filter; others get frosted glass. */
function canRefract() {
  const brands = navigator.userAgentData?.brands || [];
  return brands.some((b) => /Chromium|Google Chrome|Microsoft Edge|Opera/i.test(b.brand));
}

/* ---------- pointer: highlight, jelly stretch, springy press ---------- */

function initPointer() {
  let el = null, raf = 0;
  const st = new WeakMap();
  const frame = () => {
    raf = 0;
    if (!el) return;
    const s = st.get(el);
    if (!s) return;
    s.x += (s.tx - s.x) * 0.25; s.y += (s.ty - s.y) * 0.25;
    s.sx += (s.tsx - s.sx) * 0.2; s.sy += (s.tsy - s.sy) * 0.2;
    el.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`;
    el.style.scale = `${s.sx.toFixed(4)} ${s.sy.toFixed(4)}`;
    if (Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) + Math.abs(s.tsx - s.sx) * 50 > 0.05) raf = requestAnimationFrame(frame);
  };

  document.addEventListener('pointermove', (e) => {
    const t = e.target.closest?.(GLASS);
    if (!t) return;
    const r = t.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    t.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    t.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    if (e.pointerType !== 'mouse' || reduced() || t.matches('.status')) return;
    el = t;
    const k = t.dataset.magnetic !== undefined ? (Number(t.dataset.magnetic) || 0.25) : 0.12;
    const dx = px - 0.5, dy = py - 0.5;
    const s = st.get(t) || { x: 0, y: 0, sx: 1, sy: 1 };
    // follow the pointer a little, and stretch towards it like a drop of liquid
    s.tx = dx * r.width * k; s.ty = dy * r.height * k;
    const pull = Math.min(1, Math.hypot(dx, dy) * 1.6);
    const horiz = Math.abs(dx) >= Math.abs(dy);
    s.tsx = 1 + (horiz ? 0.06 : -0.025) * pull;
    s.tsy = 1 + (horiz ? -0.03 : 0.05) * pull;
    st.set(t, s);
    if (!raf) raf = requestAnimationFrame(frame);
  }, { passive: true });

  document.addEventListener('pointerout', (e) => {
    const t = e.target.closest?.(GLASS);
    if (!t || t.contains(e.relatedTarget)) return;
    const s = st.get(t);
    if (s) {
      // let go with a wobble
      st.delete(t);
      t.style.transition = `translate .7s ${SPRING}, scale .7s ${SPRING}`;
      t.style.translate = ''; t.style.scale = '';
      setTimeout(() => { if (!st.get(t)) t.style.transition = ''; }, 700);
    }
    if (el === t) el = null;
  });

  const press = (t) => {
    if (reduced()) return;
    t.animate([
      { transform: 'scale(1, 1)' },
      { transform: 'scale(1.08, 0.88)', offset: 0.35 },
      { transform: 'scale(0.96, 1.05)', offset: 0.6 },
      { transform: 'scale(1.02, 0.98)', offset: 0.8 },
      { transform: 'scale(1, 1)' }
    ], { duration: 560, easing: 'ease-out' });
  };
  document.addEventListener('pointerdown', (e) => { const t = e.target.closest?.(GLASS); if (t) t.classList.add('lg-down'); });
  document.addEventListener('pointerup', (e) => {
    const t = e.target.closest?.(GLASS);
    document.querySelectorAll('.lg-down').forEach((x) => x.classList.remove('lg-down'));
    if (t) press(t);
  });
  document.addEventListener('pointercancel', () => document.querySelectorAll('.lg-down').forEach((x) => x.classList.remove('lg-down')));
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.(GLASS)) press(e.target);
  });
}

/* ---------- a glass blob that slides between items ---------- */

export function slidingThumb(container, { itemSelector, activeSelector, followHover = false, className = '' }) {
  if (!container || container.querySelector(':scope > .lg-thumb')) return;
  const thumb = document.createElement('span');
  thumb.className = `lg-thumb ${className}`;
  thumb.setAttribute('aria-hidden', 'true');
  container.prepend(thumb);
  container.classList.add('lg-track');
  let last = null;

  const place = (item, animate = true) => {
    if (!item || item.hidden || !item.offsetParent) { thumb.style.opacity = '0'; last = null; return; }
    const cr = container.getBoundingClientRect(), ir = item.getBoundingClientRect();
    const to = { x: ir.left - cr.left + container.scrollLeft, y: ir.top - cr.top, w: ir.width, h: ir.height };
    const from = last;
    thumb.style.opacity = '1';
    thumb.style.width = `${to.w}px`; thumb.style.height = `${to.h}px`;
    thumb.style.transform = `translate(${to.x}px, ${to.y}px)`;
    if (animate && from && !reduced() && (from.x !== to.x || from.w !== to.w)) {
      // stretch across both positions mid-way, then settle with a wobble
      const left = Math.min(from.x, to.x), right = Math.max(from.x + from.w, to.x + to.w);
      thumb.animate([
        { transform: `translate(${from.x}px, ${from.y}px)`, width: `${from.w}px`, height: `${from.h}px` },
        { transform: `translate(${left + (right - left) * 0.08}px, ${to.y + to.h * 0.08}px)`, width: `${(right - left) * 0.84}px`, height: `${to.h * 0.84}px`, offset: 0.45 },
        { transform: `translate(${to.x - 2}px, ${to.y}px)`, width: `${to.w + 4}px`, height: `${to.h}px`, offset: 0.78 },
        { transform: `translate(${to.x}px, ${to.y}px)`, width: `${to.w}px`, height: `${to.h}px` }
      ], { duration: 620, easing: 'cubic-bezier(.3, .7, .2, 1)' });
    }
    last = to;
  };
  const active = () => container.querySelector(activeSelector);
  const sync = (animate = true) => place(active(), animate);

  if (followHover && fine()) {
    container.addEventListener('pointerover', (e) => { const it = e.target.closest(itemSelector); if (it && container.contains(it)) place(it); });
    container.addEventListener('pointerleave', () => sync());
    container.addEventListener('focusin', (e) => { const it = e.target.closest(itemSelector); if (it) place(it); });
    container.addEventListener('focusout', () => sync());
  }
  new MutationObserver(() => requestAnimationFrame(() => sync())).observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed', 'hidden'] });
  addEventListener('resize', () => sync(false));
  document.fonts?.ready.then(() => sync(false));
  sync(false);
}

/* ---------- glass theme switch ---------- */

function initThemeSwitch() {
  for (const b of document.querySelectorAll('[data-theme-toggle]')) {
    b.classList.add('theme-switch');
    b.classList.remove('icon-btn');
    b.setAttribute('role', 'switch');
    if (!b.querySelector('.knob')) b.insertAdjacentHTML('afterbegin', '<span class="knob" aria-hidden="true"></span>');
    const sync = () => b.setAttribute('aria-checked', String(document.documentElement.dataset.theme === 'light'));
    addEventListener('themechange', () => {
      sync();
      if (reduced()) return;
      b.querySelector('.knob').animate([
        { scale: '1 1' }, { scale: '1.35 0.8', offset: 0.4 }, { scale: '0.92 1.08', offset: 0.7 }, { scale: '1 1' }
      ], { duration: 600, easing: 'ease-out' });
    });
    sync();
  }
}

/* ---------- liquid cursor: a glass droplet that stretches, plus water ripples ---------- */

function initLiquidCursor() {
  if (!fine() || reduced()) return;
  const cur = document.createElement('div');
  cur.className = 'cursor';
  cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<span class="cursor-blob"></span><span class="cursor-label"></span>';
  document.body.append(cur);
  document.documentElement.classList.add('has-cursor');
  const blob = cur.firstElementChild, label = cur.lastElementChild;

  let x = -200, y = -200, px = x, py = y;          // pointer now / last frame
  let stretch = 0, sv = 0, angle = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    cur.classList.add('on');
  }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.remove('on'));
  addEventListener('pointerdown', () => cur.classList.add('down'));
  addEventListener('pointerup', () => cur.classList.remove('down'));
  document.addEventListener('pointerover', (e) => {
    const view = e.target.closest?.('[data-cursor="view"]');
    const hover = e.target.closest?.('a, button, [data-cursor], label, summary');
    cur.classList.toggle('view', Boolean(view));
    cur.classList.toggle('hover', Boolean(hover) && !view);
    label.textContent = view?.dataset.cursorLabel || 'View';
  });

  const loop = () => {
    const vx = x - px, vy = y - py;
    const speed = Math.hypot(vx, vy);
    px = x; py = y;
    if (speed > 0.5) angle = Math.atan2(vy, vx);
    // spring towards a stretch that grows with speed; overshoot gives the wobble
    const big = cur.classList.contains('view') || cur.classList.contains('hover');
    const target = Math.min(big ? 0.25 : 0.7, speed / (big ? 90 : 38));
    sv += (target - stretch) * 0.2;
    sv *= 0.7;
    stretch += sv;
    const sx = 1 + stretch, sy = 1 / (1 + stretch * 0.85);
    cur.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    blob.style.transform = `rotate(${angle}rad) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    requestAnimationFrame(loop);
  };
  loop();
}

/* ---------- water: the whole screen behaves like a liquid surface ----------
   A small wave simulation runs on a low-resolution grid. Moving the cursor (or a
   finger) pushes the surface; waves spread, bounce and fade, and are drawn as
   soft highlights and shadows over the page. It sleeps when the water is still. */

function initWater() {
  if (reduced()) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'water';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });
  const CELL = fine() ? 6 : 8;
  let W = 0, H = 0, a, b, img;
  const size = () => {
    W = Math.ceil(innerWidth / CELL) + 2; H = Math.ceil(innerHeight / CELL) + 2;
    canvas.width = W; canvas.height = H;
    a = new Float32Array(W * H); b = new Float32Array(W * H);
    img = ctx.createImageData(W, H);
  };
  size();
  addEventListener('resize', size);

  let running = false, quiet = 0, last = null;
  const isLight = () => document.documentElement.dataset.theme === 'light';

  const push = (cx, cy, strength, radius) => {
    const gx = Math.round(cx / CELL) + 1, gy = Math.round(cy / CELL) + 1;
    for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) {
      const d = Math.hypot(x, y);
      if (d > radius) continue;
      const i = (gy + y) * W + (gx + x);
      if (i > 0 && i < a.length) a[i] += strength * (1 - d / radius) ** 2;
    }
    quiet = 0;
    if (!running && !document.hidden) { running = true; requestAnimationFrame(step); }
  };

  addEventListener('pointermove', (e) => {
    const p = { x: e.clientX, y: e.clientY };
    if (last) {
      // draw a stroke between samples so fast moves leave a continuous wake
      const dist = Math.hypot(p.x - last.x, p.y - last.y);
      const n = Math.min(12, Math.ceil(dist / (CELL * 2)));
      const strength = Math.min(260, 40 + dist * 4.5);
      for (let k = 1; k <= n; k++) push(last.x + (p.x - last.x) * k / n, last.y + (p.y - last.y) * k / n, strength / n, 3);
    }
    last = p;
  }, { passive: true });
  addEventListener('pointerdown', (e) => push(e.clientX, e.clientY, 420, 5), { passive: true });
  document.addEventListener('pointerleave', () => { last = null; });

  function step() {
    // wave equation with damping
    let energy = 0;
    for (let y = 1; y < H - 1; y++) {
      const row = y * W;
      for (let x = 1; x < W - 1; x++) {
        const i = row + x;
        const v = (a[i - 1] + a[i + 1] + a[i - W] + a[i + W]) * 0.5 - b[i];
        b[i] = v * 0.972;
        energy += v < 0 ? -v : v;
      }
    }
    const t = a; a = b; b = t;

    // shade: light from the top left; bright crests, soft shadows in the troughs
    const d = img.data, light = isLight();
    for (let y = 1; y < H - 1; y++) {
      const row = y * W;
      for (let x = 1; x < W - 1; x++) {
        const i = row + x;
        const nx = a[i - 1] - a[i + 1], ny = a[i - W] - a[i + W];
        const s = (nx * 0.6 + ny * 0.8) * 1.35;
        const j = i * 4;
        if (s > 0) { d[j] = 255; d[j + 1] = light ? 255 : 246; d[j + 2] = light ? 255 : 225; d[j + 3] = Math.min(light ? 170 : 150, s); }
        else { d[j] = light ? 30 : 0; d[j + 1] = light ? 30 : 0; d[j + 2] = light ? 60 : 10; d[j + 3] = Math.min(light ? 60 : 130, -s); }
      }
    }
    ctx.putImageData(img, 0, 0);

    quiet = energy < W * H * 0.002 ? quiet + 1 : 0;
    if (quiet > 30 || document.hidden) { running = false; a.fill(0); b.fill(0); ctx.clearRect(0, 0, W, H); return; }
    requestAnimationFrame(step);
  }
}

/* ---------- start ---------- */

export function initLiquid() {
  injectFilters();
  if (canRefract()) document.documentElement.classList.add('lg-refract');
  initPointer();
  initThemeSwitch();
  initLiquidCursor();
  initWater();
  slidingThumb(document.querySelector('.nav'), { itemSelector: 'a.link', activeSelector: 'a.link[aria-current="true"]', followHover: true });
}
