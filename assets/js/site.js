// Home page: loads the content, draws every section, and runs the motion.
import { loadPublic, cachedContent, fallbackContent, sendMessage, mode } from './store.js?v=3';
import { SERVICE_ICONS, SOCIAL_PLATFORMS, range } from './schema.js?v=3';
import {
  $, $$, esc, safeUrl, ext, paragraphs, ICON, arrowCircle, reducedMotion,
  initTheme, initHeader, initCursor, refreshEffects, onScrollFrame, createLightbox, renderFooter, currentTheme
} from './ui.js?v=3';
import { initLiquid, slidingThumb } from './liquid.js?v=3';

const lightbox = createLightbox();
let current = { settings: {} };

/* =============== intro loader =============== */

function runLoader(ready) {
  const loader = $('#loader');
  const skip = document.documentElement.classList.contains('no-intro') || reducedMotion();
  if (skip) { loader.remove(); return Promise.resolve(); }
  try { sessionStorage.setItem('aa-intro', '1'); } catch { /* storage off */ }

  // Construction lines drawn across the screen.
  const svg = $('#loader-art');
  const w = innerWidth, h = innerHeight, cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.3;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const L = (x1, y1, x2, y2, cls = '', d = 0) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" pathLength="1" class="${cls}" style="--d:${d}s"/>`;
  svg.innerHTML = [
    L(cx - r, 0, cx - r, h, 'faint', 0), L(cx + r, 0, cx + r, h, 'faint', 0.05),
    L(0, cy, w, cy, 'faint', 0.1), L(0, cy - r * 0.55, w, cy - r * 0.55, 'faint', 0.15), L(0, cy + r * 0.55, w, cy + r * 0.55, 'faint', 0.2),
    `<circle cx="${cx}" cy="${cy}" r="${r}" pathLength="1" style="--d:.2s"/>`,
    `<circle cx="${cx}" cy="${cy}" r="${r * 0.62}" pathLength="1" class="faint" style="--d:.3s"/>`,
    L(cx - r * 1.6, cy - r * 1.6, cx + r * 1.6, cy + r * 1.6, 'faint', 0.3), L(cx + r * 1.6, cy - r * 1.6, cx - r * 1.6, cy + r * 1.6, 'faint', 0.35),
    `<rect x="${cx - r * 0.7}" y="${cy - r * 0.7}" width="${r * 1.4}" height="${r * 1.4}" pathLength="1" style="--d:.4s"/>`,
    `<circle cx="${cx}" cy="${cy}" r="${r * 1.0}" pathLength="1" class="amber" style="--d:.6s;stroke-dasharray:.25 .75"/>`
  ].join('');

  const count = $('#loader-count');
  const started = performance.now();
  return new Promise((resolve) => {
    let shown = 0, isReady = false;
    ready.then(() => { isReady = true; });
    setTimeout(() => { isReady = true; }, 4000); // never hold visitors longer than this
    const tick = () => {
      const elapsed = performance.now() - started;
      const target = isReady ? 100 : Math.min(90, elapsed / 18);
      shown += (target - shown) * (isReady ? 0.12 : 0.08);
      if (isReady && 100 - shown < 0.6) shown = 100;
      count.textContent = String(Math.round(shown)).padStart(3, '0');
      if (shown >= 100 && elapsed > 1500) {
        loader.classList.add('done');
        setTimeout(() => loader.remove(), 1200);
        resolve();
      } else requestAnimationFrame(tick);
    };
    tick();
  });
}

/* =============== sections =============== */

function setFields(s) {
  const loc = String(s.location || '').split(',').map((x) => x.trim()).filter(Boolean);
  const values = { ...s, role_label: s.role ? `[ ${s.role} ]` : '', location_short: loc.slice(-2).join(', ') };
  for (const el of $$('[data-field]')) {
    const v = values[el.dataset.field];
    if (v) el.textContent = v;
  }
  document.title = [s.name, s.role].filter(Boolean).join(' – ') || document.title;
  if (s.seo_description) $('meta[name="description"]').setAttribute('content', s.seo_description);
}

let heroName = '';
function renderHero(s) {
  $('#status').hidden = !(s.freelance && s.availability_note);
  const full = String(s.name || 'Angel Acharya').trim();
  if (full === heroName) return;
  heroName = full;
  const parts = full.split(/\s+/);
  const rows = [parts[0], parts.slice(1).join(' ')].filter(Boolean);
  let i = 0;
  const name = $('#hero-name');
  name.innerHTML = rows.map((row, r) => `<span class="row${r === 1 ? ' outline' : ''}" aria-hidden="true">${[...row].map((ch) => `<span class="ch" style="--i:${i++}">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join('')}</span>`).join('')
    + `<span class="sr-only">${esc(full)}</span>`;
}

function renderMarquee(c) {
  const words = (c.services.length ? c.services.map((x) => x.title) : ['UI/UX design', 'Graphic design', 'Branding']).filter(Boolean);
  $('#marquee-a').innerHTML = words.map((w) => `<span>${esc(w)}</span>`).join('').repeat(4);
  const skills = c.skills.length ? c.skills.map((x) => x.name) : words;
  $('#marquee-b').innerHTML = skills.map((w) => `<span>${esc(w)}</span>`).join('').repeat(4);
}

function renderAbout(c) {
  const s = c.settings;
  const paras = paragraphs(s.bio);
  const lead = paras[0] || s.intro || '';
  $('#statement').innerHTML = lead.split(/\s+/).map((w) => `<span class="word">${esc(w)}</span>`).join(' ');
  $('#bio').innerHTML = paras.slice(1).map((p) => `<p>${esc(p)}</p>`).join('');

  const photo = safeUrl(s.photo_url, { image: true });
  const fig = $('#about-photo');
  fig.hidden = !photo;
  if (photo) {
    const im = $('img', fig);
    if (im && im.getAttribute('src') !== photo) im.src = photo;
    if (im) im.alt = `Photo of ${s.name || ''}`.trim();
  }

  const tel = s.phone ? s.phone.replace(/[^\d+]/g, '') : '';
  const facts = [
    ['Based in', s.location && esc(s.location)],
    ['Languages', s.languages && esc(s.languages)],
    ['Email', s.email && `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`],
    ['Phone', s.phone && `<a href="tel:${esc(tel)}">${esc(s.phone)}</a>`]
  ].filter(([, v]) => v);
  $('#facts').innerHTML = facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  $('#facts').hidden = !facts.length;

  const groups = new Map();
  for (const sk of c.skills) { const k = sk.category || 'Tools'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(sk.name); }
  $('#skills').innerHTML = [...groups].map(([cat, names]) => `<div><h3>${esc(cat)}</h3><ul>${names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>`).join('');

  const cv = safeUrl(s.cv_url);
  $('#cv-link').hidden = !cv;
  if (cv) $('#cv-link').href = cv;

  $('#stats').innerHTML = c.stats.map((st, i) => {
    const num = parseFloat(String(st.value).replace(/[^\d.]/g, '')) || 0;
    return `<div class="stat" data-reveal style="--d:${i * 0.08}s"><b><span data-count="${num}">0</span><em>${esc(st.suffix || '')}</em></b><span>${esc(st.label)}</span></div>`;
  }).join('');
  $('#stats').hidden = !c.stats.length;
}

const projectUrl = (p) => `project.html?id=${encodeURIComponent(p.id)}`;
function coverHTML(p) {
  const img = safeUrl(p.cover_url, { image: true });
  return img
    ? `<img src="${esc(img)}" alt="${esc(p.title)} cover" loading="lazy" decoding="async" data-parallax="10">`
    : `<div class="work-cover"><b>${esc(p.title)}</b></div>`;
}

function renderWorks(items) {
  $('#work').hidden = !items.length;
  const title = $('#work-title');
  title.innerHTML = `<span class="w"><span>Projects</span></span><sup>(${String(items.length).padStart(2, '0')})</sup>`;
  title.dataset.split = 'done';
  title.classList.add('split');
  $('#works').innerHTML = items.map((p, i) => `
    <a class="work" href="${projectUrl(p)}" data-cursor="view" data-cursor-label="View" data-reveal style="--d:${(i % 2) * 0.1}s">
      <div class="work-media">${coverHTML(p)}</div>
      <div class="work-info">
        <div>
          <h3>${esc(p.title)}</h3>
          ${p.summary ? `<p>${esc(p.summary)}</p>` : ''}
          ${(p.tags || []).length ? `<p class="tags">${p.tags.map(esc).join(' / ')}</p>` : ''}
        </div>
        ${arrowCircle()}
      </div>
    </a>`).join('');
}

let galleryAll = [], galleryFilter = 'All';
function renderGallery(items) {
  galleryAll = items.filter((g) => safeUrl(g.image_url, { image: true }));
  $('#graphics').hidden = !galleryAll.length;
  const cats = [...new Set(galleryAll.map((g) => g.category).filter(Boolean))];
  if (!cats.includes(galleryFilter)) galleryFilter = 'All';
  const filters = $('#filters');
  const thumb = filters.querySelector(':scope > .lg-thumb');
  filters.innerHTML = cats.length > 1 ? ['All', ...cats].map((c) => `<button type="button" class="chip" aria-pressed="${c === galleryFilter}" data-cat="${esc(c)}">${esc(c)}</button>`).join('') : '';
  if (thumb) filters.prepend(thumb);
  else if (cats.length > 1) slidingThumb(filters, { itemSelector: '.chip', activeSelector: '.chip[aria-pressed="true"]', className: 'amber' });
  drawGallery();
}
const galleryVisible = () => galleryAll.filter((g) => galleryFilter === 'All' || g.category === galleryFilter);
function drawGallery() {
  $('#htrack').innerHTML = galleryVisible().map((g, i) => `
    <figure class="gcard" style="margin:0">
      <button type="button" data-index="${i}" data-cursor="view" data-cursor-label="Open" aria-label="Open ${esc(g.title)}">
        <div class="gmedia"><img src="${esc(safeUrl(g.image_url, { image: true }))}" alt="${esc(g.title)}" loading="lazy" decoding="async"></div>
        <figcaption class="gcap"><b>${esc(g.title)}</b><span>${esc([g.client, g.year].filter(Boolean).join(', '))}</span></figcaption>
      </button>
    </figure>`).join('');
  sizeHScroll();
  refreshEffects($('#htrack'));
}

function renderServices(items) {
  $('#services').hidden = !items.length;
  $('#services-list').innerHTML = items.map((s, i) => {
    const u = safeUrl(s.link_url);
    return `<li class="service" data-reveal style="--d:${i * 0.05}s">
      <div class="service-row">
        <span class="service-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${SERVICE_ICONS[s.icon] || SERVICE_ICONS.brand}</svg></span>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.description || '')}</p>
        <span class="s-end">${u ? `<a class="s-link" href="${esc(u)}"${ext(u)}>${esc(s.link_label || 'Learn more')}</a>` : ''}</span>
      </div>
    </li>`;
  }).join('');
}

function renderExperience(c) {
  const any = c.experience.length || c.education.length || c.events.length;
  $('#experience').hidden = !any;
  const tl = (title, items, head, place) => items.length ? `
    <h3 class="col-title label">${title}</h3>
    <ol class="timeline"><span class="progress" aria-hidden="true"></span>${items.map((i) => {
      const u = safeUrl(i.link_url); const where = place(i);
      return `<li data-reveal>
        <span class="when">${esc(range(i))}</span>
        <h4>${esc(head(i))}</h4>
        ${where ? `<p class="where">${u ? `<a href="${esc(u)}"${ext(u)}>${esc(where)}</a>` : esc(where)}</p>` : ''}
        ${i.description ? `<p class="desc">${esc(i.description)}</p>` : ''}
      </li>`;
    }).join('')}</ol>` : '';
  $('#exp-work').innerHTML = tl('work', c.experience, (i) => i.role, (i) => [i.company, i.location].filter(Boolean).join(', '));
  $('#exp-edu').innerHTML = tl('education', c.education, (i) => i.degree, (i) => [i.school, i.location].filter(Boolean).join(', '));
  $('#events').innerHTML = c.events.length ? `
    <h3 class="col-title label">community</h3>
    <ul class="event-list">${c.events.map((e, i) => {
      const u = safeUrl(e.link_url); const img = safeUrl(e.image_url, { image: true });
      return `<li class="event" data-reveal style="--d:${(i % 3) * 0.08}s">
        ${img ? `<img src="${esc(img)}" alt="${esc(e.title)}" loading="lazy">` : ''}
        <div class="event-top"><span class="when">${esc(e.date_text || '')}</span>${e.role ? `<span class="badge${/organi|won|spoke|mentor/i.test(e.role) ? ' lead' : ''}">${esc(e.role)}</span>` : ''}</div>
        <h4>${u ? `<a href="${esc(u)}"${ext(u)}>${esc(e.title)}</a>` : esc(e.title)}</h4>
        ${e.organizer ? `<p class="by">${esc(e.organizer)}</p>` : ''}
        ${e.description ? `<p class="desc">${esc(e.description)}</p>` : ''}
      </li>`;
    }).join('')}</ul>` : '';
}

let quoteIndex = 0, quoteTimer;
function renderTestimonials(items) {
  $('#testimonials').hidden = !items.length;
  if (!items.length) return;
  $('#quote-stage').innerHTML = items.map((q, i) => {
    const img = safeUrl(q.photo_url, { image: true });
    const who = [q.role, q.company].filter(Boolean).join(', ');
    return `<figure class="quote${i === 0 ? ' active' : ''}" aria-hidden="${i !== 0}">
      <blockquote>${esc(q.quote)}</blockquote>
      <figcaption>${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ''}<div><b>${esc(q.name)}</b>${who ? `<span>${esc(who)}</span>` : ''}</div></figcaption>
    </figure>`;
  }).join('');
  $('#quote-nav').innerHTML = items.length > 1
    ? `<button class="icon-btn" type="button" data-q="-1" aria-label="Previous testimonial">${ICON.prev}</button><button class="icon-btn" type="button" data-q="1" aria-label="Next testimonial">${ICON.next}</button><span class="mono" id="quote-count"></span>`
    : '';
  showQuote(0);
}
function showQuote(i) {
  const all = $$('#quote-stage .quote');
  if (!all.length) return;
  quoteIndex = (i + all.length) % all.length;
  all.forEach((q, n) => { q.classList.toggle('active', n === quoteIndex); q.setAttribute('aria-hidden', String(n !== quoteIndex)); });
  const ct = $('#quote-count');
  if (ct) ct.textContent = `${String(quoteIndex + 1).padStart(2, '0')} / ${String(all.length).padStart(2, '0')}`;
  clearInterval(quoteTimer);
  if (all.length > 1 && !reducedMotion()) quoteTimer = setInterval(() => showQuote(quoteIndex + 1), 7000);
}

function renderContact(c) {
  const s = c.settings;
  const mail = $('#mail-btn');
  mail.hidden = !s.email;
  if (s.email) { mail.href = `mailto:${s.email}`; mail.innerHTML = 'Send an<br>email'; }
  const tel = s.phone ? s.phone.replace(/[^\d+]/g, '') : '';
  $('#contact-list').innerHTML = [
    s.email && `<li><a href="mailto:${esc(s.email)}"><span class="k">Email</span><span class="v">${esc(s.email)}</span>${arrowCircle()}</a></li>`,
    s.phone && `<li><a href="tel:${esc(tel)}"><span class="k">Phone</span><span class="v">${esc(s.phone)}</span>${arrowCircle()}</a></li>`,
    s.location && `<li><div class="row"><span class="k">Based in</span><span class="v">${esc(s.location)}</span></div></li>`
  ].filter(Boolean).join('');
  const links = c.socials.map((x) => ({ u: safeUrl(x.url), t: x.label || SOCIAL_PLATFORMS[x.platform] || x.platform })).filter((x) => x.u);
  const html = links.map((x) => `<a class="pill" href="${esc(x.u)}"${ext(x.u)}>${esc(x.t)}</a>`).join('');
  $('#socials').innerHTML = html;
  $('#menu-socials').innerHTML = html;
}

function render(c) {
  for (const k of ['projects', 'gallery', 'services', 'skills', 'experience', 'education', 'events', 'testimonials', 'stats', 'socials']) c[k] ||= [];
  c.settings ||= {};
  current = c;
  setFields(c.settings);
  renderHero(c.settings);
  renderMarquee(c);
  renderAbout(c);
  renderWorks(c.projects);
  renderGallery(c.gallery);
  renderServices(c.services);
  renderExperience(c);
  renderTestimonials(c.testimonials);
  renderContact(c);
  renderFooter(c);
  for (const a of $$('[data-nav]')) {
    const k = a.dataset.nav;
    a.hidden = k === 'experience' ? !(c.experience.length || c.education.length || c.events.length) : !(c[k] || []).length;
  }
  refreshEffects();
  watchCounts();
  requestAnimationFrame(() => dispatchEvent(new Event('resize')));
}

/* =============== scroll-driven motion =============== */

const counted = new WeakSet();
const countIO = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (!en.isIntersecting || counted.has(en.target)) continue;
    counted.add(en.target);
    const el = en.target, end = Number(el.dataset.count) || 0;
    if (reducedMotion()) { el.textContent = end; continue; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 1600);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 4)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}, { threshold: 0.5 });
function watchCounts() { $$('[data-count]').forEach((el) => countIO.observe(el)); }

function initMotion() {
  // Statement words light up as you scroll through them.
  onScrollFrame(() => {
    const words = $$('#statement .word');
    if (!words.length) return;
    const r = $('#statement').getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3)));
    const lit = reducedMotion() ? words.length : Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < lit));
  });

  // Marquee: always moving, faster while scrolling, direction follows the scroll.
  let offA = 0, offB = 0, lastY = scrollY, velocity = 0, dir = 1;
  const a = $('#marquee-a'), b = $('#marquee-b');
  const marquee = () => {
    const dy = scrollY - lastY; lastY = scrollY;
    if (dy) dir = dy > 0 ? 1 : -1;
    velocity += (Math.min(60, Math.abs(dy)) * 0.12 - velocity) * 0.1;
    const speed = reducedMotion() ? 0 : (0.7 + velocity) * dir;
    const wa = a.scrollWidth / 4 || 1, wb = b.scrollWidth / 4 || 1;
    offA = ((offA + speed) % wa + wa) % wa;
    offB = ((offB + speed) % wb + wb) % wb;
    a.style.transform = `translate3d(${-offA}px,0,0)`;
    b.style.transform = `translate3d(${offB - wb}px,0,0)`;
    requestAnimationFrame(marquee);
  };
  marquee();

  // Graphics section scrolls sideways while pinned.
  onScrollFrame(() => {
    const sec = $('#graphics');
    if (sec.hidden || innerWidth <= 760) return;
    const track = $('#htrack');
    const r = sec.getBoundingClientRect();
    const total = sec.offsetHeight - innerHeight;
    const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    const dist = Math.max(0, track.scrollWidth - innerWidth);
    track.style.transform = `translate3d(${-p * dist}px,0,0)`;
    $('#hprogress').style.transform = `scaleX(${p})`;
  });

  // Timeline lines fill as you read down them.
  onScrollFrame(() => {
    for (const tl of $$('.timeline')) {
      const r = tl.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / Math.max(1, r.height)));
      const bar = $('.progress', tl);
      if (bar) bar.style.transform = `scaleY(${p})`;
    }
  });
}

function sizeHScroll() {
  const sec = $('#graphics');
  if (innerWidth <= 760) { sec.style.height = ''; return; }
  const dist = Math.max(0, $('#htrack').scrollWidth - innerWidth);
  sec.style.height = `${innerHeight + dist}px`;
}
addEventListener('resize', sizeHScroll);
addEventListener('load', sizeHScroll);

/* =============== interactions =============== */

function initInteractions() {
  $('#filters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    galleryFilter = b.dataset.cat;
    $$('#filters .chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    drawGallery();
  });
  $('#htrack').addEventListener('click', (e) => {
    const b = e.target.closest('[data-index]');
    if (!b) return;
    lightbox.open(galleryVisible().map((g) => ({ src: safeUrl(g.image_url, { image: true }), title: g.title, sub: [g.client, g.year].filter(Boolean).join(', ') })), Number(b.dataset.index));
  });
  $('#quote-nav').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) showQuote(quoteIndex + Number(b.dataset.q)); });

  const form = $('#contact-form'), status = $('#form-status'), btn = $('button[type="submit"]', form);
  form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.className = 'form-status'; status.textContent = '';
    const data = Object.fromEntries(new FormData(form));
    if (data.website) return;
    let bad = null;
    for (const n of ['name', 'email', 'message']) {
      const el = form.elements[n];
      const wrong = !el.value.trim() || (n === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
      el.setAttribute('aria-invalid', String(wrong));
      if (wrong && !bad) bad = el;
    }
    if (bad) {
      status.classList.add('err');
      status.textContent = bad.name === 'email' && bad.value.trim() ? 'Check your email address. It should look like name@example.com.' : 'Fill in your name, email and message.';
      bad.focus(); return;
    }
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      await sendMessage(data);
      form.reset();
      status.classList.add('ok');
      status.textContent = `Message sent. I'll reply to ${data.email.trim()} soon.`;
    } catch (err) {
      console.error(err);
      const em = current.settings.email;
      status.classList.add('err');
      status.textContent = `Your message wasn't sent. Check your connection and try again${em ? `, or email ${em} directly` : ''}.`;
    } finally { btn.disabled = false; btn.textContent = 'Send message'; }
  });
}

/* =============== start =============== */

initTheme();
initLiquid();
initHeader();
initCursor();
initInteractions();
initMotion();

const cached = cachedContent();
if (cached) render(cached);

let live = false;
const contentReady = loadPublic().then((c) => { live = true; render(c); })
  .catch((err) => console.error('[portfolio] Could not load content', err));
const slow = cached ? null : setTimeout(async () => {
  if (live) return;
  const fb = await fallbackContent();
  if (!live) render(fb);
}, 3500);
contentReady.then(() => clearTimeout(slow));

const fontsReady = document.fonts?.ready || Promise.resolve();
runLoader(Promise.race([Promise.all([contentReady, fontsReady]), new Promise((r) => setTimeout(r, 3500))]))
  .then(() => { $('#hero-name').classList.add('in'); });

// 3D hero: loaded after the first paint so the text shows first.
const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
later(startScene);
async function startScene() {
  try {
    const { startHero } = await import('./hero3d.js?v=3');
    const ctl = await startHero($('#hero-canvas'), { reduced: reducedMotion(), light: currentTheme() === 'light' });
    if (!ctl) throw new Error('WebGL unavailable');
    addEventListener('themechange', (e) => ctl.setTheme(e.detail === 'light'));
  } catch (err) {
    console.info('[portfolio] 3D hero unavailable, showing the still version.', err.message);
    $('#hero-fallback').hidden = false;
  }
}

if (mode === 'demo') console.info('[portfolio] Demo mode: add Supabase keys to assets/js/config.js to go live.');
