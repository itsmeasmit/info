import { loadPublic, cachedContent, fallbackContent, sendMessage, mode } from './store.js';
import { SERVICE_ICONS, SOCIAL_PLATFORMS, range } from './schema.js';

/* ---------- helpers ---------- */

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Allow only safe link targets. */
function safeUrl(url, { image = false } = {}) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (image && /^data:image\/(png|jpe?g|webp|gif|svg\+xml);/i.test(u)) return u;
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  if (/^(\.{0,2}\/|[\w-]+\/|[\w-]+\.\w+)/.test(u) && !/^[\w+.-]+:/.test(u)) return u; // relative path
  return '';
}
const ext = (url) => (/^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : '');
const paragraphs = (text) => String(text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const img = (url, alt, attrs = '') => {
  const src = safeUrl(url, { image: true });
  return src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" ${attrs}>` : '';
};
const placeholder = (title, sub = '') =>
  `<div class="placeholder" role="img" aria-label="${esc(title)}"><span class="placeholder-title">${esc(title)}</span>${sub ? `<span class="placeholder-sub">${esc(sub)}</span>` : ''}</div>`;
const show = (el, on) => { if (el) el.hidden = !on; };

/* ---------- sections ---------- */

function renderSettings(s) {
  const firstName = String(s.name || '').trim().split(/\s+/)[0] || '';
  const values = { ...s, first_name: firstName, photo_label: firstName ? `${firstName}.jpg` : 'Photo' };
  for (const el of $$('[data-field]')) {
    const v = values[el.dataset.field];
    if (v) el.textContent = v;
  }
  document.title = [s.name, s.role].filter(Boolean).join(' – ') || document.title;
  if (s.seo_description) $('meta[name="description"]').setAttribute('content', s.seo_description);

  show($('#status'), s.freelance && s.availability_note);

  const photo = safeUrl(s.photo_url, { image: true });
  const fig = $('#hero-photo');
  show(fig, Boolean(photo));
  if (photo) {
    const im = $('img', fig);
    if (im.getAttribute('src') !== photo) im.src = photo;
    im.alt = `Photo of ${s.name || ''}`.trim();
  }

  $('#bio').innerHTML = paragraphs(s.bio);
  const cv = safeUrl(s.cv_url);
  const cvLink = $('#cv-link');
  show(cvLink, Boolean(cv));
  if (cv) cvLink.href = cv;

  const facts = [
    ['Based in', s.location && esc(s.location)],
    ['Languages', s.languages && esc(s.languages)],
    ['Freelance', s.freelance ? 'Available' : ''],
    ['Email', s.email && `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`],
    ['Phone', s.phone && `<a href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a>`]
  ].filter(([, v]) => v);
  $('#facts').innerHTML = facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  show($('#facts'), facts.length > 0);

  const email = $('#contact-email');
  show(email, Boolean(s.email));
  if (s.email) { email.href = `mailto:${s.email}`; email.textContent = s.email; }
  const cfacts = [
    ['Phone', s.phone && `<a href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a>`],
    ['Based in', s.location && esc(s.location)]
  ].filter(([, v]) => v);
  $('#contact-facts').innerHTML = cfacts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

function renderProjects(items) {
  show($('#work'), items.length > 0);
  const featured = items.filter((p) => p.featured);
  const rest = items.filter((p) => !p.featured);
  const link = (p) => {
    const u = safeUrl(p.link_url);
    return u ? `<a class="btn btn-ink" href="${esc(u)}"${ext(u)}>${esc(p.link_label || 'View project')}</a>` : '';
  };
  const cover = (p) => img(p.cover_url, `${p.title} cover`) || placeholder(p.title, p.summary ? '' : (p.tags || []).join(', '));

  const big = featured.map((p) => `
    <article class="project">
      <figure class="frame">
        <figcaption class="frame-label">${esc(p.title)}</figcaption>
        ${cover(p)}
      </figure>
      <div class="project-body">
        <h3>${esc(p.title)}</h3>
        ${p.summary ? `<p class="project-summary">${esc(p.summary)}</p>` : ''}
        ${paragraphs(p.description)}
        ${(p.role || p.year) ? `<dl class="meta">${p.role ? `<dt>Role</dt><dd>${esc(p.role)}</dd>` : ''}${p.year ? `<dt>Year</dt><dd>${esc(p.year)}</dd>` : ''}</dl>` : ''}
        ${p.tags?.length ? `<ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        ${link(p)}
      </div>
    </article>`).join('');

  const small = rest.length ? `<div class="projects-more">${rest.map((p) => {
    const u = safeUrl(p.link_url);
    return `<article>
      <figure class="frame"><figcaption class="frame-label">${esc(p.title)}</figcaption>${cover(p)}</figure>
      <h3>${esc(p.title)}</h3>
      ${p.summary ? `<p>${esc(p.summary)}</p>` : ''}
      ${u ? `<a class="text-link" href="${esc(u)}"${ext(u)}>${esc(p.link_label || 'View project')}</a>` : ''}
    </article>`;
  }).join('')}</div>` : '';

  $('#projects').innerHTML = big + small;
}

let galleryItems = [];
let galleryFilter = 'All';
function renderGallery(items) {
  galleryItems = items.filter((g) => safeUrl(g.image_url, { image: true }));
  show($('#gallery'), galleryItems.length > 0);
  const cats = [...new Set(galleryItems.map((g) => g.category).filter(Boolean))];
  if (!cats.includes(galleryFilter)) galleryFilter = 'All';
  $('#gallery-filters').innerHTML = cats.length > 1
    ? ['All', ...cats].map((c) => `<button type="button" class="chip" aria-pressed="${c === galleryFilter}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')
    : '';
  drawGallery();
}
function visibleGallery() {
  return galleryItems.filter((g) => galleryFilter === 'All' || g.category === galleryFilter);
}
function drawGallery() {
  $('#gallery-grid').innerHTML = visibleGallery().map((g, i) => `
    <figure class="tile">
      <button type="button" data-index="${i}" aria-label="Open ${esc(g.title)}">
        ${img(g.image_url, g.title)}
      </button>
      <figcaption>${esc(g.title)}${(g.client || g.year) ? `<span class="sub">${esc([g.client, g.year].filter(Boolean).join(', '))}</span>` : ''}</figcaption>
    </figure>`).join('');
}

function renderServices(items) {
  show($('#services'), items.length > 0);
  $('#services-list').innerHTML = items.map((s) => {
    const u = safeUrl(s.link_url);
    return `<li class="service">
      <span class="service-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${SERVICE_ICONS[s.icon] || SERVICE_ICONS.brand}</svg></span>
      <div>
        <h3>${esc(s.title)}</h3>
        ${s.description ? `<p>${esc(s.description)}</p>` : ''}
        ${u ? `<a class="text-link" href="${esc(u)}"${ext(u)}>${esc(s.link_label || 'Learn more')}</a>` : ''}
      </div>
    </li>`;
  }).join('');
}

function renderSkills(items) {
  const groups = new Map();
  for (const s of items) {
    const k = s.category || 'Other';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(s.name);
  }
  $('#skills').innerHTML = items.length ? [...groups].map(([cat, names]) => `
    <div class="skill-group">
      <h3>${esc(cat)}</h3>
      <ul>${names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
    </div>`).join('') : '';
}

function renderExperience(c) {
  const anything = c.experience.length || c.education.length || c.events.length;
  show($('#experience'), anything);
  $$('[data-nav="experience"]').forEach((a) => show(a, anything));

  const timeline = (title, items, head, sub) => items.length ? `
    <h3 class="block-title">${title}</h3>
    <ol class="timeline">${items.map((i) => {
      const u = safeUrl(i.link_url);
      const place = sub(i);
      return `<li>
        <span class="when">${esc(range(i))}</span>
        <h4>${esc(head(i))}</h4>
        ${place ? `<p class="where">${u ? `<a href="${esc(u)}"${ext(u)}>${esc(place)}</a>` : esc(place)}</p>` : ''}
        ${i.description ? `<p class="desc">${esc(i.description)}</p>` : ''}
      </li>`;
    }).join('')}</ol>` : '';

  $('#experience-block').innerHTML = timeline('Work', c.experience, (i) => i.role, (i) => [i.company, i.location].filter(Boolean).join(', '));
  $('#education-block').innerHTML = timeline('Education', c.education, (i) => i.degree, (i) => [i.school, i.location].filter(Boolean).join(', '));

  $('#events-block').className = c.events.length ? 'events' : '';
  $('#events-block').innerHTML = c.events.length ? `
    <h3 class="block-title">Community</h3>
    <ul class="event-list">${c.events.map((e) => {
      const u = safeUrl(e.link_url);
      return `<li class="event">
        ${img(e.image_url, e.title)}
        <div class="event-top"><span class="when">${esc(e.date_text || '')}</span>${e.role ? `<span class="badge ${/organi|won|spoke|mentor/i.test(e.role) ? 'lead' : ''}">${esc(e.role)}</span>` : ''}</div>
        <h4>${u ? `<a href="${esc(u)}"${ext(u)}>${esc(e.title)}</a>` : esc(e.title)}</h4>
        ${e.organizer ? `<p class="by">${esc(e.organizer)}</p>` : ''}
        ${e.description ? `<p class="desc">${esc(e.description)}</p>` : ''}
      </li>`;
    }).join('')}</ul>` : '';
}

function renderSocials(items) {
  $('#socials').innerHTML = items.map((s) => {
    const u = safeUrl(s.url);
    if (!u) return '';
    return `<li><a href="${esc(u)}"${ext(u)}>${esc(s.label || SOCIAL_PLATFORMS[s.platform] || s.platform)}</a></li>`;
  }).join('');
}

function render(c) {
  renderSettings(c.settings || {});
  renderProjects(c.projects || []);
  renderGallery(c.gallery || []);
  renderServices(c.services || []);
  renderSkills(c.skills || []);
  renderExperience(c);
  renderSocials(c.socials || []);
  $$('[data-nav]').forEach((a) => {
    const key = a.dataset.nav;
    if (key !== 'experience') show(a, (c[key] || []).length > 0);
  });
  // Swap images that fail to load for a quiet placeholder instead of a broken icon.
  $$('main img, .contact img').forEach((im) => {
    if (im.dataset.watched) return;
    im.dataset.watched = '1';
    im.addEventListener('error', () => {
      const fig = im.closest('.tile, .frame');
      if (im.closest('.hero-photo')) { show($('#hero-photo'), false); return; }
      im.replaceWith(Object.assign(document.createElement('div'), { className: 'placeholder', innerHTML: `<span class="placeholder-title" style="font-size:1.5rem">${esc(im.alt)}</span>` }));
      if (fig) fig.classList.add('no-image');
    }, { once: true });
  });
}

/* ---------- interactions ---------- */

function setupNav() {
  const btn = $('#menu-btn'), nav = $('#site-nav');
  const close = () => { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  const bar = $('#topbar');
  const onScroll = () => bar.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Highlight the menu item for the section on screen.
  const links = new Map($$('.site-nav a[href^="#"]:not(.btn)').map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      links.forEach((a) => a.removeAttribute('aria-current'));
      links.get(en.target.id)?.setAttribute('aria-current', 'true');
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

function setupGallery() {
  $('#gallery-filters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    galleryFilter = b.dataset.cat;
    $$('#gallery-filters .chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    drawGallery();
  });

  const dlg = $('#lightbox');
  let index = 0;
  const open = (i) => {
    const list = visibleGallery();
    if (!list.length) return;
    index = (i + list.length) % list.length;
    const g = list[index];
    $('#lb-img').src = safeUrl(g.image_url, { image: true });
    $('#lb-img').alt = g.title;
    $('#lb-caption').innerHTML = `<strong>${esc(g.title)}</strong>${(g.client || g.year) ? `<br>${esc([g.client, g.year].filter(Boolean).join(', '))}` : ''}`;
    const many = list.length > 1;
    show($('#lb-prev'), many); show($('#lb-next'), many);
    if (!dlg.open) dlg.showModal();
  };
  $('#gallery-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-index]');
    if (b) open(Number(b.dataset.index));
  });
  $('#lb-close').addEventListener('click', () => dlg.close());
  $('#lb-prev').addEventListener('click', () => open(index - 1));
  $('#lb-next').addEventListener('click', () => open(index + 1));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') open(index - 1);
    if (e.key === 'ArrowRight') open(index + 1);
  });
}

function setupContact(getSettings) {
  const form = $('#contact-form'), status = $('#form-status');
  const btn = $('button[type="submit"]', form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.className = 'form-status'; status.textContent = '';
    const data = Object.fromEntries(new FormData(form));
    if (data.website) return; // bots fill the hidden field

    let firstBad = null;
    for (const name of ['name', 'email', 'message']) {
      const el = form.elements[name];
      const bad = !el.value.trim() || (name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
      el.setAttribute('aria-invalid', String(bad));
      if (bad && !firstBad) firstBad = el;
    }
    if (firstBad) {
      status.classList.add('err');
      status.textContent = firstBad.name === 'email' && firstBad.value.trim()
        ? 'Check your email address. It should look like name@example.com.'
        : 'Fill in your name, email and message.';
      firstBad.focus();
      return;
    }

    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      await sendMessage(data);
      form.reset();
      status.classList.add('ok');
      status.textContent = `Message sent. I'll reply to ${data.email.trim()} soon.`;
    } catch (err) {
      console.error(err);
      const email = getSettings().email;
      status.classList.add('err');
      status.textContent = `Your message wasn't sent. Check your connection and try again${email ? `, or email ${email} directly` : ''}.`;
    } finally {
      btn.disabled = false; btn.textContent = 'Send message';
    }
  });
  form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
}

/* ---------- start ---------- */

let current = { settings: {} };
$('#year').textContent = new Date().getFullYear();
setupNav();
setupGallery();
setupContact(() => current.settings || {});

const cached = cachedContent();
if (cached) { current = cached; render(cached); }
document.body.classList.add('animate');

// If the database is slow to answer (for example a paused Supabase project),
// show the fallback content after a few seconds instead of an empty page.
let live = false;
const slow = cached ? null : setTimeout(async () => {
  if (live) return;
  const fb = await fallbackContent();
  if (!live) { current = fb; render(fb); }
}, 3500);

loadPublic().then((content) => { live = true; clearTimeout(slow); current = content; render(content); })
  .catch((err) => console.error('[portfolio] Could not load content', err));

if (mode === 'demo') console.info('[portfolio] Demo mode: add your Supabase keys to assets/js/config.js to go live.');
