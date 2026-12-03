// Shared helpers and interactions for the public pages (home and project page).

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Allow only safe link targets. */
export function safeUrl(url, { image = false } = {}) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (image && /^data:image\/(png|jpe?g|webp|gif|svg\+xml);/i.test(u)) return u;
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  if (!/^[\w+.-]+:/.test(u)) return u; // relative path
  return '';
}
export const ext = (url) => (/^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : '');
export const paragraphs = (text) => String(text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
export const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';

export const ICON = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
export const arrowCircle = () => `<span class="circle-arrow" aria-hidden="true">${ICON.arrow}</span>`;

/* ---------------- theme ---------------- */

const THEME_KEY = 'aa-theme';
export function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch { /* storage off */ }
  setTheme(saved === 'light' ? 'light' : 'dark', false);
  for (const b of $$('[data-theme-toggle]')) {
    b.addEventListener('click', () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true));
  }
}
export const currentTheme = () => document.documentElement.dataset.theme || 'dark';
function setTheme(theme, save) {
  document.documentElement.dataset.theme = theme;
  for (const b of $$('[data-theme-toggle]')) b.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'dark' ? '#050507' : '#F1F0EB';
  if (save) { try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage off */ } }
  dispatchEvent(new CustomEvent('themechange', { detail: theme }));
}

/* ---------------- one scroll loop for every effect ---------------- */

const effects = new Set();
let ticking = false;
export function onScrollFrame(fn) { effects.add(fn); fn(); return () => effects.delete(fn); }
function runEffects() { ticking = false; for (const fn of effects) fn(); }
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(runEffects); } }, { passive: true });
addEventListener('resize', () => requestAnimationFrame(runEffects));

/** 0 when the element's top reaches the bottom of the screen, 1 when its bottom leaves the top. */
export function progress(el) {
  const r = el.getBoundingClientRect();
  return Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
}

/* ---------------- header and menu ---------------- */

export function initHeader() {
  const header = $('.site-header');
  let lastY = scrollY;
  onScrollFrame(() => {
    const y = scrollY;
    header.classList.toggle('scrolled', y > 30);
    const menuOpen = document.body.classList.contains('menu-open');
    header.classList.toggle('hide', !menuOpen && y > 400 && y > lastY + 4);
    if (y < lastY - 4 || y < 400) header.classList.remove('hide');
    lastY = y;
  });

  const btn = $('.menu-btn');
  const overlay = $('.menu-overlay');
  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    btn?.setAttribute('aria-expanded', String(open));
    overlay?.setAttribute('aria-hidden', String(!open));
    if (open) $('a', overlay)?.focus();
  };
  btn?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  overlay?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); btn?.focus(); } });

  // Underline the menu item for the section on screen.
  const links = new Map($$('.nav a.link[href*="#"]').map((a) => [a.getAttribute('href').split('#')[1], a]));
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      links.forEach((a) => a.removeAttribute('aria-current'));
      links.get(en.target.id)?.setAttribute('aria-current', 'true');
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

/* ---------------- custom cursor ---------------- */

export function initCursor() {
  if (!finePointer() || reducedMotion()) return;
  const ring = Object.assign(document.createElement('div'), { className: 'cursor', innerHTML: '<span class="cursor-label"></span>' });
  const dot = Object.assign(document.createElement('div'), { className: 'cursor-dot' });
  ring.setAttribute('aria-hidden', 'true'); dot.setAttribute('aria-hidden', 'true');
  document.body.append(ring, dot);
  document.documentElement.classList.add('has-cursor');
  const label = $('.cursor-label', ring);
  let x = -100, y = -100, rx = -100, ry = -100;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    ring.classList.add('on'); dot.classList.add('on');
  }, { passive: true });
  document.addEventListener('pointerleave', () => { ring.classList.remove('on'); dot.classList.remove('on'); });
  document.addEventListener('pointerover', (e) => {
    const view = e.target.closest('[data-cursor="view"]');
    const hover = e.target.closest('a, button, [data-cursor], input, textarea, label');
    ring.classList.toggle('view', Boolean(view));
    ring.classList.toggle('hover', Boolean(hover) && !view);
    label.textContent = view?.dataset.cursorLabel || 'View';
  });
  const loop = () => {
    rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    requestAnimationFrame(loop);
  };
  loop();
}

/* ---------------- reveals, split text, magnetic buttons, parallax ---------------- */

let revealIO;
export function splitWords(el) {
  if (el.dataset.split === 'done') return;
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map((w, i) => `<span class="w"><span style="--i:${i}">${esc(w)}</span></span>`).join(' ');
  el.dataset.split = 'done';
  el.classList.add('split');
  el.setAttribute('aria-label', words.join(' '));
}

export function refreshEffects(root = document) {
  document.documentElement.classList.add('js');
  if (!revealIO) {
    revealIO = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  }
  for (const el of $$('[data-split]', root)) { splitWords(el); if (!el.classList.contains('in')) revealIO.observe(el); }
  for (const el of $$('[data-reveal]', root)) if (!el.classList.contains('in')) revealIO.observe(el);

  if (finePointer() && !reducedMotion()) {
    for (const el of $$('[data-magnetic]', root)) {
      if (el.dataset.magOn) continue;
      el.dataset.magOn = '1';
      const strength = Number(el.dataset.magnetic) || 0.3;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * strength}px, ${(e.clientY - r.top - r.height / 2) * strength}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transition = 'transform .6s var(--ease)'; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; }, 600); });
    }
  }
  if (!reducedMotion()) {
    for (const img of $$('[data-parallax]', root)) {
      if (img.dataset.pxOn) continue;
      img.dataset.pxOn = '1';
      const amount = Number(img.dataset.parallax) || 10;
      const box = img.parentElement;
      onScrollFrame(() => {
        const p = progress(box);
        img.style.transform = `translate3d(0, ${(p - 0.5) * -amount}%, 0)`;
      });
    }
  }
  watchImages(root);
}

/** Replace images that fail to load with a quiet label instead of a broken icon. */
export function watchImages(root = document) {
  for (const im of $$('img', root)) {
    if (im.dataset.watched) continue;
    im.dataset.watched = '1';
    const fail = () => {
      const box = im.parentElement;
      if (!box) return;
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
      const note = Object.assign(document.createElement('div'), { className: 'img-fallback', textContent: im.alt || 'Image unavailable' });
      im.replaceWith(note);
    };
    if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) fail();
    else im.addEventListener('error', fail, { once: true });
  }
}

/* ---------------- lightbox ---------------- */

export function createLightbox() {
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', 'Image preview');
  dlg.innerHTML = `
    <button class="icon-btn lb-close" type="button" aria-label="Close preview">${ICON.close}</button>
    <button class="icon-btn lb-prev" type="button" aria-label="Previous image">${ICON.prev}</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button class="icon-btn lb-next" type="button" aria-label="Next image">${ICON.next}</button>`;
  document.body.append(dlg);
  let items = [], index = 0;
  const show = (i) => {
    index = (i + items.length) % items.length;
    const it = items[index];
    $('img', dlg).src = it.src;
    $('img', dlg).alt = it.title || '';
    $('figcaption', dlg).innerHTML = `${it.title ? `<b>${esc(it.title)}</b>` : ''}${esc(it.sub || '')}`;
    const many = items.length > 1;
    $('.lb-prev', dlg).hidden = !many; $('.lb-next', dlg).hidden = !many;
  };
  $('.lb-close', dlg).addEventListener('click', () => dlg.close());
  $('.lb-prev', dlg).addEventListener('click', () => show(index - 1));
  $('.lb-next', dlg).addEventListener('click', () => show(index + 1));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(index - 1); if (e.key === 'ArrowRight') show(index + 1); });
  return {
    open(list, i = 0) { items = list; if (!items.length) return; show(i); if (!dlg.open) dlg.showModal(); }
  };
}

/* ---------------- footer ---------------- */

export function renderFooter(c, { home = true } = {}) {
  const s = c.settings || {};
  const base = home ? '' : 'index.html';
  const socials = (c.socials || []).map((x) => ({ u: safeUrl(x.url), t: x.label || x.platform })).filter((x) => x.u);
  const labels = { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', github: 'GitHub', x: 'X', tiktok: 'TikTok', youtube: 'YouTube', behance: 'Behance', dribbble: 'Dribbble', website: 'Website' };
  $('.footer').innerHTML = `
    <div class="wrap">
      <div class="footer-cols">
        <div><h3>Menu</h3><ul>
          <li><a href="${base}#work">Work</a></li><li><a href="${base}#about">About</a></li>
          <li><a href="${base}#services">Services</a></li><li><a href="${base}#contact">Contact</a></li></ul></div>
        <div><h3>Social</h3><ul>${socials.slice(0, 7).map((x) => `<li><a href="${esc(x.u)}"${ext(x.u)}>${esc(labels[x.t] || x.t)}</a></li>`).join('')}</ul></div>
        <div><h3>Say hello</h3><ul>
          ${s.email ? `<li><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>` : ''}
          ${s.phone ? `<li><a href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a></li>` : ''}</ul></div>
        <div><h3>Based in</h3><ul><li>${esc(s.location || 'Nepal')}</li></ul></div>
      </div>
      <div class="footer-copy"><span>© ${new Date().getFullYear()} ${esc(s.name || '')}</span><a href="#top">Back to top</a></div>
    </div>
    <div class="wordmark" aria-hidden="true">${esc(firstName(s.name) || 'Angel')}</div>`;
  fitWordmark();
}

/** Size the giant footer word so it spans the full width of the screen. */
function fitWordmark() {
  const el = $('.wordmark');
  if (!el) return;
  el.style.fontSize = '100px';
  const w = el.scrollWidth;
  if (w) el.style.fontSize = `${(100 * document.documentElement.clientWidth * 0.985) / w}px`;
}
addEventListener('resize', fitWordmark);
document.fonts?.ready.then(fitWordmark);
