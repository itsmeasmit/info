// Project page: project.html?id=<project id>
import { loadPublic, cachedContent, fallbackContent } from './store.js?v=30';
import {
  $, esc, safeUrl, ext, paragraphs, ICON, arrowCircle,
  initTheme, initHeader, initCursor, refreshEffects, createLightbox, renderFooter
} from './ui.js?v=30';
import { initLiquid } from './liquid.js?v=30';

const lightbox = createLightbox();
const id = new URLSearchParams(location.search).get('id');

function cover(p) {
  const img = safeUrl(p.cover_url, { image: true });
  return img ? `<img src="${esc(img)}" alt="${esc(p.title)} cover" data-parallax="12">` : `<div class="work-cover"><b>${esc(p.title)}</b></div>`;
}

function render(c) {
  for (const a of document.querySelectorAll('[data-nav="testimonials"]')) a.hidden = !(c.testimonials || []).length;
  const projects = c.projects || [];
  const i = projects.findIndex((p) => String(p.id) === String(id));
  const el = $('#project');
  for (const f of document.querySelectorAll('[data-field="name"]')) if (c.settings?.name) f.textContent = c.settings.name;
  renderFooter(c, { home: false });

  if (i < 0) {
    document.title = `Project not found – ${c.settings?.name || 'Portfolio'}`;
    el.innerHTML = `<div class="p-missing">
      <span class="label">404</span>
      <h1 style="margin-top:1.25rem">This project isn't here</h1>
      <p style="color:var(--fg-2);max-width:34rem">It may have been renamed or hidden. Have a look at the other work instead.</p>
      <a class="pill solid" href="index.html#work" style="margin-top:1.5rem">See all projects</a></div>`;
    return;
  }

  const p = projects[i];
  const next = projects[(i + 1) % projects.length];
  const link = safeUrl(p.link_url);
  const images = (p.images || []).map((u) => safeUrl(u, { image: true })).filter(Boolean);
  const paras = paragraphs(p.description);
  document.title = `${p.title} – ${c.settings?.name || 'Portfolio'}`;
  const md = document.querySelector('meta[name="description"]');
  if (md && p.summary) md.content = p.summary;

  const meta = [
    ['Role', p.role && esc(p.role)],
    ['Year', p.year && esc(p.year)],
    ['Tags', (p.tags || []).length && p.tags.map(esc).join(', ')],
    ['Link', link && `<a href="${esc(link)}"${ext(link)}>${esc(p.link_label || 'Open')}</a>`]
  ].filter(([, v]) => v);

  el.innerHTML = `
    <header class="p-hero">
      <a class="back" href="index.html#work">${ICON.back} All projects</a>
      <span class="label" style="display:block;margin-bottom:1.25rem">case study ${String(i + 1).padStart(2, '0')}</span>
      <h1 class="p-title" data-split>${esc(p.title)}</h1>
      ${p.summary ? `<p class="p-summary" data-reveal>${esc(p.summary)}</p>` : ''}
      ${meta.length ? `<dl class="p-meta" data-reveal>${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
    </header>
    <div class="p-cover" data-reveal>${cover(p)}</div>
    ${paras.length ? `<section class="p-body"><span class="label">overview</span><div class="prose" data-reveal>${paras.map((x) => `<p>${esc(x)}</p>`).join('')}
      ${link ? `<a class="pill solid" href="${esc(link)}"${ext(link)} data-magnetic="0.2" style="margin-top:1rem">${esc(p.link_label || 'View project')}</a>` : ''}</div></section>` : ''}
    ${images.length ? `<section class="p-gallery" aria-label="Project images">${images.map((u, n) => `
      <figure data-reveal><button type="button" data-img="${n}" data-cursor="view" data-cursor-label="Zoom" aria-label="Open image ${n + 1}"><img src="${esc(u)}" alt="${esc(p.title)} image ${n + 1}" loading="lazy"></button></figure>`).join('')}</section>` : ''}
    ${next && next !== p ? `<a class="p-next" href="project.html?id=${encodeURIComponent(next.id)}" data-cursor="view" data-cursor-label="Next">
      <span class="label">next project</span><b>${esc(next.title)} ${arrowCircle()}</b></a>` : ''}`;

  el.querySelector('.p-gallery')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-img]');
    if (b) lightbox.open(images.map((src, n) => ({ src, title: p.title, sub: `${n + 1} / ${images.length}` })), Number(b.dataset.img));
  });
  refreshEffects();
}

initTheme();
initLiquid();
initHeader();
initCursor();
const cached = cachedContent();
if (cached) render(cached);
let live = false;
loadPublic().then((c) => { live = true; render(c); });
if (!cached) setTimeout(async () => { if (!live) render(await fallbackContent()); }, 3500);
