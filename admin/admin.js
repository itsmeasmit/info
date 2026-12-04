import * as store from '../assets/js/store.js?v=30';
import { COLLECTIONS, SETTINGS_GROUPS, SERVICE_ICONS, IMAGE_FIELDS } from '../assets/js/schema.js?v=30';

/* ================= helpers ================= */

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const imgSrc = (u) => (/^(https?:|data:image\/)/i.test(u || '') ? u : (u ? new URL(u, location.href.replace(/admin\/.*$/, '')).href : ''));

const ICONS = {
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
};
const icon = (k, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${ICONS[k]}</svg>`;

const state = { content: null, messages: [], profileDirty: false };
const panel = () => $('#panel');
const recovering = /type=recovery/.test(location.hash);

function toast(text, type = '') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = text;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), type === 'error' ? 7000 : 3200);
}

function confirmDialog({ title, text, ok = 'Delete', danger = true }) {
  return new Promise((resolve) => {
    const d = $('#confirm');
    $('#confirm-title').textContent = title;
    $('#confirm-text').textContent = text;
    const b = $('#confirm-ok');
    b.textContent = ok;
    b.className = `btn ${danger ? 'btn-danger' : 'btn-ink'}`;
    d.returnValue = '';
    d.addEventListener('close', () => resolve(d.returnValue === 'ok'), { once: true });
    d.showModal();
  });
}

function showOnly(id) {
  for (const s of ['boot', 'login', 'set-password', 'app']) $(`#${s}`).hidden = s !== id;
}

const dateFmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const fmtDate = (v) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v || '') : dateFmt.format(d); };

/* ================= form fields (built from schema.js) ================= */

let seq = 0;
function fieldHTML(f, value) {
  const id = `f-${f.key}-${++seq}`;
  const req = f.required ? ' <span class="req" aria-hidden="true">*</span>' : '';
  const helpId = `${id}-help`;
  const help = f.help ? `<p class="help" id="${helpId}">${esc(f.help)}</p>` : '';
  const desc = f.help ? ` aria-describedby="${helpId}"` : '';
  const required = f.required ? ' required aria-required="true"' : '';
  const v = value ?? '';
  const wrap = (control, extra = '') =>
    `<div class="f" data-key="${f.key}" data-type="${f.type}"><label for="${id}">${esc(f.label)}${req}</label>${control}${help}${extra}<p class="err-text" hidden></p></div>`;

  switch (f.type) {
    case 'checkbox':
      return `<div class="f" data-key="${f.key}" data-type="checkbox"><label class="check"><input type="checkbox" id="${id}"${value ? ' checked' : ''}${desc}> ${esc(f.label)}</label>${help}</div>`;
    case 'textarea':
      return wrap(`<textarea id="${id}" rows="${f.rows || 4}"${desc}${required}>${esc(v)}</textarea>`);
    case 'select': {
      const opts = f.options.map((o) => `<option value="${esc(o)}"${o === v ? ' selected' : ''}>${esc(f.optionLabels?.[o] || o)}</option>`).join('');
      return wrap(`<select id="${id}"${desc}${required}>${f.required ? '' : '<option value="">None</option>'}${opts}</select>`);
    }
    case 'tags':
      return wrap(`<input type="text" id="${id}" value="${esc((v || []).join(', '))}"${desc}>`);
    case 'icon': {
      const radios = Object.entries(SERVICE_ICONS).map(([name, paths]) =>
        `<label title="${esc(name)}"><input type="radio" name="${id}" value="${name}"${name === (v || 'brand') ? ' checked' : ''}><span><svg viewBox="0 0 24 24">${paths}</svg><span class="sr-only">${esc(name)}</span></span></label>`).join('');
      return `<div class="f" data-key="${f.key}" data-type="icon"><fieldset class="icon-grid-wrap" style="border:0;padding:0;margin:0"><legend class="label" style="font-weight:500;margin-bottom:.35rem">${esc(f.label)}</legend><div class="icon-grid">${radios}</div></fieldset></div>`;
    }
    case 'images': {
      const list = Array.isArray(v) ? v : [];
      return `<div class="f" data-key="${f.key}" data-type="images" data-value="${esc(JSON.stringify(list))}">
        <span class="label" id="${id}-label">${esc(f.label)}</span>
        <ul class="images-list">${imagesListHTML(list)}</ul>
        <div class="media-buttons"><button type="button" class="btn btn-line" data-upload-many>Add images</button></div>
        <input type="file" accept="image/*" multiple aria-labelledby="${id}-label" tabindex="-1">
        <p class="uploading" hidden></p>
        ${help}
      </div>`;
    }
    case 'image':
    case 'file': {
      const isImg = f.type === 'image';
      const preview = v ? (isImg ? `<img src="${esc(imgSrc(v))}" alt="">` : 'File added') : (isImg ? 'No image' : 'No file');
      return `<div class="f" data-key="${f.key}" data-type="${f.type}">
        <span class="label" id="${id}-label">${esc(f.label)}${req}</span>
        <div class="media-field">
          <div class="media-preview">${preview}</div>
          <div class="media-controls">
            <div class="media-buttons">
              <button type="button" class="btn btn-line" data-upload>${isImg ? 'Upload image' : 'Upload file'}</button>
              <button type="button" class="btn btn-ghost" data-clear${v ? '' : ' hidden'}>Remove</button>
            </div>
            <input type="file" accept="${isImg ? 'image/*' : esc(f.accept || '*/*')}" aria-labelledby="${id}-label" tabindex="-1">
            <label class="help" for="${id}">Or paste a link</label>
            <input type="url" id="${id}" value="${esc(String(v).startsWith('data:') ? '' : v)}" data-value="${esc(v)}" placeholder="https://…"${desc}>
            <p class="uploading" hidden></p>
            ${help}
            <p class="err-text" hidden></p>
          </div>
        </div>
      </div>`;
    }
    default: {
      const type = f.type === 'url' ? 'url' : f.type === 'email' ? 'email' : 'text';
      const list = f.suggestions ? ` list="${id}-list"` : '';
      const dl = f.suggestions ? `<datalist id="${id}-list">${f.suggestions.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>` : '';
      return wrap(`<input type="${type}" id="${id}" value="${esc(v)}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}${list}${desc}${required}>`, dl);
    }
  }
}

function imagesListHTML(list) {
  return list.map((u, i) => `<li><img src="${esc(imgSrc(u))}" alt="" loading="lazy">
    <button type="button" class="icon-btn danger" data-remove-img="${i}" aria-label="Remove image ${i + 1}">${icon('trash', 16)}</button></li>`).join('');
}

/** Render fields, putting consecutive half-width fields side by side. */
function fieldsHTML(fields, values) {
  let out = '';
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    if (f.half && fields[i + 1]?.half) {
      out += `<div class="row-2">${fieldHTML(f, values[f.key])}${fieldHTML(fields[i + 1], values[fields[i + 1].key])}</div>`;
      i++;
    } else out += fieldHTML(f, values[f.key]);
  }
  return out;
}

function readFields(root, fields) {
  const out = {};
  for (const f of fields) {
    const box = $(`[data-key="${f.key}"]`, root);
    if (!box) continue;
    if (f.type === 'checkbox') out[f.key] = $('input', box).checked;
    else if (f.type === 'icon') out[f.key] = $('input:checked', box)?.value || 'brand';
    else if (f.type === 'tags') out[f.key] = $('input', box).value.split(',').map((t) => t.trim()).filter(Boolean);
    else if (f.type === 'images') out[f.key] = JSON.parse(box.dataset.value || '[]');
    else if (f.type === 'image' || f.type === 'file') {
      const input = $('input[type="url"]', box);
      out[f.key] = input.value.trim() || input.dataset.value || '';
    } else out[f.key] = $('input, textarea, select', box).value.trim();
  }
  return out;
}

// "instagram.com/me" or "www.site.com" (no https://) is a web address, not a page on this site.
function withScheme(url) {
  const u = String(url || '').trim();
  if (!u || /^[a-z][\w+.-]*:/i.test(u) || /^[/.#?]/.test(u)) return u;
  const host = u.split(/[/?#]/)[0];
  if (/\.(html?|php|jpe?g|png|gif|webp|svg|pdf|css|js|json)$/i.test(host)) return u;
  return /^(www\.)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?$/i.test(host) ? `https://${u}` : u;
}

/** Show messages next to fields that need fixing. Returns the first bad control, if any. */
function validate(root, fields) {
  let first = null;
  for (const f of fields) {
    const box = $(`[data-key="${f.key}"]`, root);
    if (!box || f.type === 'checkbox' || f.type === 'icon' || f.type === 'images') continue;
    const control = $('input[type="url"], input:not([type="file"]), textarea, select', box);
    const errEl = $('.err-text', box);
    let value = control.value.trim();
    if (f.type === 'url' && value) { value = withScheme(value); control.value = value; }
    if (f.type === 'image' || f.type === 'file') value = value || control.dataset.value || '';
    let msg = '';
    if (f.required && !value) msg = `Add ${f.type === 'image' ? 'an image' : `a ${f.label.toLowerCase()}`}.`;
    else if (value && (f.type === 'url' || f.type === 'image' || f.type === 'file') && !/^(https?:\/\/|data:)/i.test(value) && !/^[\w./-]+$/.test(value)) msg = 'Enter a full link that starts with https://';
    else if (value && f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) msg = 'Enter an email address like name@example.com.';
    control.setAttribute('aria-invalid', String(Boolean(msg)));
    if (errEl) { errEl.textContent = msg; errEl.hidden = !msg; }
    if (msg && !first) first = control;
  }
  first?.focus();
  return first;
}

/** Upload buttons, link pasting and removal for image/file fields inside `root`. */
function wireMedia(root, { folder, onChange, onBusy }) {
  root.addEventListener('click', (e) => {
    const many = e.target.closest('[data-type="images"]');
    if (many) {
      if (e.target.closest('[data-upload-many]')) $('input[type="file"]', many).click();
      const rm = e.target.closest('[data-remove-img]');
      if (rm) {
        const list = JSON.parse(many.dataset.value || '[]');
        list.splice(Number(rm.dataset.removeImg), 1);
        setMany(many, list);
      }
      return;
    }
    const box = e.target.closest('[data-type="image"], [data-type="file"]');
    if (!box) return;
    if (e.target.closest('[data-upload]')) $('input[type="file"]', box).click();
    if (e.target.closest('[data-clear]')) setMedia(box, '');
  });
  root.addEventListener('change', async (e) => {
    const input = e.target;
    if (input.type !== 'file') return;
    const box = input.closest('[data-key]');
    if (box.dataset.type === 'images') {
      const files = [...input.files].filter((f) => f.type.startsWith('image/'));
      input.value = '';
      if (!files.length) return;
      const status = $('.uploading', box);
      status.hidden = false;
      onBusy(1);
      try {
        for (const [n, file] of files.entries()) {
          status.textContent = `Compressing and uploading ${n + 1} of ${files.length}…`;
          const url = await store.upload(file, { folder, image: true });
          setMany(box, [...JSON.parse(box.dataset.value || '[]'), url]);
        }
        status.textContent = 'Uploaded.';
        setTimeout(() => { status.hidden = true; }, 2000);
      } catch (err) {
        status.hidden = true;
        toast(`Upload failed: ${err.message}`, 'error');
      } finally { onBusy(-1); }
      return;
    }
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    const isImg = box.dataset.type === 'image';
    if (isImg && !file.type.startsWith('image/')) { toast('Choose an image file (JPG, PNG or WebP).', 'error'); return; }
    const status = $('.uploading', box);
    status.hidden = false;
    status.textContent = isImg ? 'Compressing and uploading…' : 'Uploading…';
    onBusy(1);
    try {
      const url = await store.upload(file, { folder, image: isImg });
      setMedia(box, url);
      status.textContent = 'Uploaded.';
      setTimeout(() => { status.hidden = true; }, 2000);
    } catch (err) {
      status.hidden = true;
      toast(`Upload failed: ${err.message}`, 'error');
    } finally { onBusy(-1); }
  });
  root.addEventListener('input', (e) => {
    const box = e.target.closest('[data-type="image"], [data-type="file"]');
    if (box && e.target.type === 'url') { e.target.dataset.value = ''; previewMedia(box, e.target.value.trim()); }
  });

  function setMany(box, list) {
    box.dataset.value = JSON.stringify(list);
    $('.images-list', box).innerHTML = imagesListHTML(list);
    onChange();
  }
  function setMedia(box, url) {
    const input = $('input[type="url"]', box);
    input.value = url.startsWith('data:') ? '' : url;
    input.dataset.value = url;
    previewMedia(box, url);
    $$('.err-text', box).forEach((el) => { el.hidden = true; });
    onChange();
  }
  function previewMedia(box, url) {
    const isImg = box.dataset.type === 'image';
    $('.media-preview', box).innerHTML = url ? (isImg ? `<img src="${esc(imgSrc(url))}" alt="">` : 'File added') : (isImg ? 'No image' : 'No file');
    $('[data-clear]', box).hidden = !url;
  }
}

/* ================= navigation ================= */

const ROUTES = [
  ['', 'Overview'], ['profile', 'Profile'], null,
  ...Object.entries(COLLECTIONS).map(([k, c]) => [k, c.label]), null,
  ['messages', 'Messages']
];
const currentRoute = () => location.hash.replace(/^#\/?/, '');

function renderNav() {
  const r = currentRoute();
  const unread = state.messages.filter((m) => !m.is_read).length;
  $('#side-nav').innerHTML = ROUTES.map((item) => {
    if (!item) return '<div class="side-sep" role="separator"></div>';
    const [key, label] = item;
    let extra = '';
    if (COLLECTIONS[key]) extra = `<span class="count">${state.content[key].length}</span>`;
    if (key === 'messages' && unread) extra = `<span class="unread" aria-label="${unread} unread">${unread}</span>`;
    return `<a href="#/${key}"${r === key ? ' aria-current="page"' : ''}>${label}${extra}</a>`;
  }).join('');
}

let lastRoute = null;
async function onHashChange() {
  const r = currentRoute();
  if (state.profileDirty && lastRoute === 'profile' && r !== 'profile') {
    history.replaceState(null, '', '#/profile');
    const leave = await confirmDialog({ title: 'Discard unsaved changes?', text: 'You changed your profile but haven\'t saved it.', ok: 'Discard changes' });
    if (!leave) return;
    state.profileDirty = false;
    history.replaceState(null, '', `#/${r}`);
  }
  route();
}

function route() {
  const r = currentRoute();
  lastRoute = r;
  renderNav();
  if (r === '') overview();
  else if (r === 'profile') profile();
  else if (r === 'messages') messages();
  else if (COLLECTIONS[r]) collection(r);
  else { location.hash = '#/'; return; }
  panel().focus({ preventScroll: true });
  scrollTo(0, 0);
}

/* ================= overview ================= */

function imagesNeedingWork() {
  const c = state.content;
  let n = store.needsOptimizing(c.settings.photo_url) ? 1 : 0;
  for (const [t, keys] of Object.entries(IMAGE_FIELDS)) for (const row of c[t]) for (const k of keys) if (store.needsOptimizing(row[k])) n++;
  return n;
}

function overview() {
  const c = state.content;
  const first = (c.settings.name || '').split(/\s+/)[0];
  const unread = state.messages.filter((m) => !m.is_read).length;
  const toFix = imagesNeedingWork();
  const demo = store.mode === 'demo';

  panel().innerHTML = `
    <div class="panel-head">
      <div><h1>${first ? `Hi ${esc(first)}` : 'Overview'}</h1>
      <p>${demo ? 'Try anything here. Your changes show on the site in this browser only.' : 'Changes you save here appear on your site right away.'}</p></div>
      <a class="btn btn-ink" href="../" target="_blank" rel="noopener">View site</a>
    </div>
    ${demo ? `<div class="banner"><p><strong>Demo mode.</strong> Changes are saved in this browser only, so visitors won't see them.</p>
      <p>To go live, add your Supabase URL and key to <code>assets/js/config.js</code>. The README walks you through it.</p></div>` : ''}
    <div class="stats">
      ${Object.entries(COLLECTIONS).map(([k, d]) => {
        const hidden = c[k].filter((i) => !i.published).length;
        return `<a class="stat" href="#/${k}"><b>${c[k].length}</b><span>${d.label}${hidden ? `, ${hidden} hidden` : ''}</span></a>`;
      }).join('')}
      <a class="stat" href="#/messages"><b>${unread}</b><span>Unread message${unread === 1 ? '' : 's'}</span></a>
    </div>

    <h2 class="section-title">Tools</h2>
    <div class="tools">
      <div class="tool">
        <div><h3>Optimize images</h3>
          <p>${toFix ? `${toFix} image${toFix === 1 ? ' is' : 's are'} still the original large file${toFix === 1 ? '' : 's'}. This makes small copies (max 1600 px, WebP) so the site loads faster.` : 'All images are optimized. New uploads are optimized automatically.'}</p>
          <p class="progress" id="optimize-progress" hidden></p></div>
        <div class="tool-actions">${toFix ? `<button class="btn btn-ink" data-act="optimize">Optimize ${toFix} image${toFix === 1 ? '' : 's'}</button>` : ''}</div>
      </div>
      <div class="tool">
        <div><h3>Backup</h3><p>Download all your content as one file, or restore it from a file you downloaded earlier.</p></div>
        <div class="tool-actions">
          <button class="btn btn-line" data-act="export">Download backup</button>
          <button class="btn btn-ghost" data-act="import">Restore from backup</button>
          <input type="file" accept="application/json,.json" id="import-file" hidden>
        </div>
      </div>
      ${demo ? `
      <div class="tool">
        <div><h3>Reset demo</h3><p>Throw away your demo changes and start again from the original content.</p></div>
        <div class="tool-actions"><button class="btn btn-ghost" data-act="reset">Reset demo</button></div>
      </div>` : `
      <div class="tool">
        <div><h3>Starter content</h3><p>Fill any empty sections with the content from your old site.</p></div>
        <div class="tool-actions"><button class="btn btn-ghost" data-act="starter">Add starter content</button></div>
      </div>`}
    </div>`;
}

async function overviewAction(act, btn) {
  if (act === 'optimize') {
    const progress = $('#optimize-progress');
    btn.disabled = true;
    progress.hidden = false;
    const { done, failed } = await store.optimizeImages(({ index, total, job }) => {
      progress.textContent = job ? `Optimizing ${index + 1} of ${total}: ${job.label}` : 'Finishing…';
    });
    await reload();
    overview();
    if (done.length) toast(`Optimized ${done.length} image${done.length === 1 ? '' : 's'}.`);
    if (failed.length) toast(`${failed.length} image${failed.length === 1 ? '' : 's'} couldn't be downloaded. Upload ${failed.length === 1 ? 'it' : 'them'} again by hand: ${failed.map((f) => f.label).join(', ')}.`, 'error');
  }
  if (act === 'export') {
    const data = await store.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup downloaded.');
  }
  if (act === 'import') $('#import-file').click();
  if (act === 'reset') {
    if (!(await confirmDialog({ title: 'Reset the demo?', text: 'Your demo changes will be replaced with the original content.', ok: 'Reset demo' }))) return;
    store.resetDemo();
    await reload(); overview(); toast('Demo reset.');
  }
  if (act === 'starter') {
    btn.disabled = true;
    try {
      const added = await store.importStarter();
      await reload(); overview();
      toast(added.length ? `Added starter content to: ${added.join(', ')}.` : 'Every section already has content, so nothing was added.');
    } catch (err) { toast(`Couldn't add starter content: ${err.message}`, 'error'); btn.disabled = false; }
  }
}

async function importBackup(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { toast('That file isn\'t a valid backup. Choose a .json file downloaded from this page.', 'error'); return; }
  if (!data.settings || !Object.keys(COLLECTIONS).some((k) => Array.isArray(data[k]))) { toast('That file isn\'t a portfolio backup.', 'error'); return; }
  const ok = await confirmDialog({ title: 'Replace all content?', text: `Everything on your site will be replaced with the content in ${file.name}. Messages are kept.`, ok: 'Replace content' });
  if (!ok) return;
  try { await store.importAll(data); await reload(); overview(); toast('Backup restored.'); } catch (err) { toast(`Restore failed: ${err.message}`, 'error'); }
}

/* ================= profile ================= */

function profile() {
  const s = state.content.settings;
  const all = SETTINGS_GROUPS.flatMap((g) => g.fields);
  panel().innerHTML = `
    <div class="panel-head"><div><h1>Profile</h1><p>Your name, photo, introduction and contact details.</p></div></div>
    <form class="settings-form" id="settings-form" novalidate>
      ${SETTINGS_GROUPS.map((g) => `<fieldset class="settings-group"><legend>${esc(g.title)}</legend>${fieldsHTML(g.fields, s)}</fieldset>`).join('')}
      <div class="save-bar"><span class="dirty" id="dirty" hidden>You have unsaved changes</span><button class="btn btn-ink" type="submit">Save changes</button></div>
    </form>`;
  const form = $('#settings-form');
  clearErrorsOnInput(form);
  let busy = 0;
  const markDirty = () => { state.profileDirty = true; $('#dirty').hidden = false; };
  form.addEventListener('input', markDirty);
  form.addEventListener('change', (e) => { if (e.target.type !== 'file') markDirty(); });
  wireMedia(form, { folder: 'profile', onChange: markDirty, onBusy: (d) => { busy += d; } });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) { toast('Wait for the upload to finish, then save.'); return; }
    if (validate(form, all)) return;
    const btn = $('button[type="submit"]', form);
    btn.disabled = true; btn.textContent = 'Saving…';
    try {
      const data = { ...s, ...readFields(form, all) };
      await store.saveSettings(data);
      state.content.settings = data;
      state.profileDirty = false;
      $('#dirty').hidden = true;
      toast('Profile saved.');
    } catch (err) { toast(`Couldn't save your profile: ${err.message}`, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Save changes'; }
  });
}

/* ================= collections ================= */

function thumb(table, item) {
  const def = COLLECTIONS[table];
  const url = def.imageKey && item[def.imageKey];
  if (url) return `<span class="row-thumb"><img src="${esc(imgSrc(url))}" alt="" loading="lazy"></span>`;
  if (table === 'services') return `<span class="row-thumb"><svg viewBox="0 0 24 24">${SERVICE_ICONS[item.icon] || SERVICE_ICONS.brand}</svg></span>`;
  const title = def.display ? def.display(item) : item[def.titleKey];
  return `<span class="row-thumb" aria-hidden="true" style="font-weight:700;color:var(--ink-2)">${esc(String(title || '?').charAt(0).toUpperCase())}</span>`;
}

function collection(table) {
  const def = COLLECTIONS[table];
  const items = state.content[table];
  const name = (i) => (def.display ? def.display(i) : i[def.titleKey]) || 'Untitled';
  panel().innerHTML = `
    <div class="panel-head">
      <div><h1>${esc(def.label)}</h1><p>${esc(def.hint)}</p></div>
      <button class="btn btn-ink" data-act="add">Add ${esc(def.singular)}</button>
    </div>
    ${items.length ? `<ul class="rows">${items.map((it, i) => `
      <li class="row${it.published ? '' : ' hidden-item'}" data-id="${esc(it.id)}">
        ${thumb(table, it)}
        <div class="row-text"><span class="row-title">${esc(name(it))}</span><span class="row-sub">${esc(def.subtitle(it) || '')}</span></div>
        <label class="switch"><input type="checkbox" data-act="publish"${it.published ? ' checked' : ''} aria-label="Show ${esc(name(it))} on the site"><span>${it.published ? 'Shown' : 'Hidden'}</span></label>
        <div class="row-actions">
          <button class="icon-btn" data-act="up" aria-label="Move ${esc(name(it))} up"${i === 0 ? ' disabled' : ''}>${icon('up')}</button>
          <button class="icon-btn" data-act="down" aria-label="Move ${esc(name(it))} down"${i === items.length - 1 ? ' disabled' : ''}>${icon('down')}</button>
          <button class="icon-btn" data-act="edit" aria-label="Edit ${esc(name(it))}">${icon('edit')}</button>
          <button class="icon-btn danger" data-act="delete" aria-label="Delete ${esc(name(it))}">${icon('trash')}</button>
        </div>
      </li>`).join('')}</ul>`
    : `<div class="empty"><p>No ${esc(def.label.toLowerCase())} yet. Add your first ${esc(def.singular)} and it will appear on your site.</p><button class="btn btn-ink" data-act="add">Add ${esc(def.singular)}</button></div>`}`;
}

async function collectionAction(table, act, el) {
  const def = COLLECTIONS[table];
  const items = state.content[table];
  const row = el.closest('[data-id]');
  const id = row?.dataset.id;
  const index = items.findIndex((i) => i.id === id);
  const item = items[index];
  const name = item ? ((def.display ? def.display(item) : item[def.titleKey]) || 'this item') : '';

  try {
    if (act === 'add') openEditor(table, null);
    if (act === 'edit') openEditor(table, item);
    if (act === 'publish') {
      const published = el.checked;
      el.disabled = true;
      await store.updateItem(table, id, { published });
      item.published = published;
      collection(table); renderNav();
      toast(published ? `${cap(def.singular)} shown on the site.` : `${cap(def.singular)} hidden from the site.`);
    }
    if (act === 'up' || act === 'down') {
      const to = act === 'up' ? index - 1 : index + 1;
      if (to < 0 || to >= items.length) return;
      [items[index], items[to]] = [items[to], items[index]];
      items.forEach((it, i) => { it.sort_order = i; });
      collection(table);
      const moved = $(`[data-id="${CSS.escape(id)}"] [data-act="${act}"]`);
      (moved && !moved.disabled ? moved : $(`[data-id="${CSS.escape(id)}"] [data-act="edit"]`))?.focus();
      await store.reorder(table, items.map((i) => i.id));
    }
    if (act === 'delete') {
      const ok = await confirmDialog({ title: `Delete ${name}?`, text: `This removes the ${def.singular} from your site. You can't undo this.`, ok: `Delete ${def.singular}` });
      if (!ok) return;
      await store.deleteItem(table, id);
      items.splice(index, 1);
      collection(table); renderNav();
      toast(`${cap(def.singular)} deleted.`);
    }
  } catch (err) {
    toast(`Something went wrong: ${err.message}`, 'error');
    await reload(); collection(table); renderNav();
  }
}

/* ================= editor dialog ================= */

let editor = null;

function openEditor(table, item) {
  const def = COLLECTIONS[table];
  editor = { table, id: item?.id || null, dirty: false, busy: 0 };
  $('#editor-title').textContent = item ? `Edit ${def.singular}` : `Add ${def.singular}`;
  $('#editor-save').textContent = item ? 'Save changes' : `Add ${def.singular}`;
  const values = item || { featured: false };
  $('#editor-body').innerHTML = fieldsHTML(def.fields, values) +
    fieldHTML({ key: 'published', label: 'Show on the site', type: 'checkbox' }, item ? item.published : true);
  $('#editor').showModal();
  $('#editor-body input:not([type="file"]):not([type="radio"]), #editor-body textarea')?.focus();
}

async function closeEditor() {
  if (editor?.dirty) {
    const ok = await confirmDialog({ title: 'Discard changes?', text: 'You have changes that haven\'t been saved.', ok: 'Discard changes' });
    if (!ok) return;
  }
  editor = null;
  $('#editor').close();
}

/** Clear a field's error as soon as the person edits it. */
function clearErrorsOnInput(root) {
  root.addEventListener('input', (e) => {
    const box = e.target.closest('[data-key]');
    if (!box) return;
    $$('[aria-invalid="true"]', box).forEach((el) => el.setAttribute('aria-invalid', 'false'));
    $$('.err-text', box).forEach((el) => { el.hidden = true; });
  });
}

function setupEditor() {
  clearErrorsOnInput($('#editor-body'));
  const dlg = $('#editor'), form = $('#editor-form'), body = $('#editor-body');
  const markDirty = () => { if (editor) editor.dirty = true; };
  body.addEventListener('input', markDirty);
  body.addEventListener('change', (e) => { if (e.target.type !== 'file') markDirty(); });
  wireMedia(body, {
    folder: 'uploads',
    onChange: markDirty,
    onBusy: (d) => { if (editor) editor.busy += d; }
  });
  $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', closeEditor));
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeEditor(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!editor) return;
    if (editor.busy) { toast('Wait for the upload to finish, then save.'); return; }
    const { table, id } = editor;
    const def = COLLECTIONS[table];
    const fields = [...def.fields, { key: 'published', type: 'checkbox' }];
    if (validate(body, def.fields)) return;
    const data = readFields(body, fields);
    const btn = $('#editor-save');
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Saving…';
    try {
      const items = state.content[table];
      if (id) {
        const saved = await store.updateItem(table, id, data);
        const i = items.findIndex((x) => x.id === id);
        items[i] = { ...items[i], ...data, ...saved };
        toast(`${cap(def.singular)} saved.`);
      } else {
        const saved = await store.createItem(table, data);
        items.unshift(saved);
        toast(`${cap(def.singular)} added.`);
      }
      editor = null;
      dlg.close();
      collection(table); renderNav();
    } catch (err) {
      toast(`Couldn't save: ${err.message}`, 'error');
    } finally { btn.disabled = false; btn.textContent = label; }
  });
}

/* ================= messages ================= */

async function messages({ refresh = true } = {}) {
  if (refresh) {
    panel().innerHTML = '<div class="panel-head"><div><h1>Messages</h1><p>Loading…</p></div></div>';
    try { state.messages = await store.listMessages(); } catch (err) { toast(`Couldn't load messages: ${err.message}`, 'error'); }
    if (currentRoute() !== 'messages') return;
    renderNav();
  }
  const list = state.messages;
  panel().innerHTML = `
    <div class="panel-head"><div><h1>Messages</h1><p>What visitors sent through the contact form.</p></div></div>
    ${list.length ? `<div class="rows">${list.map((m) => `
      <details class="msg${m.is_read ? '' : ' unread'}" data-id="${esc(m.id)}">
        <summary>
          <span class="msg-from">${esc(m.name)}${m.subject ? `: ${esc(m.subject)}` : ''}</span>
          <span class="msg-date">${esc(fmtDate(m.created_at))}</span>
          <span class="msg-preview">${esc(m.message)}</span>
        </summary>
        <p class="msg-meta">From ${esc(m.name)}, <a href="mailto:${esc(m.email)}">${esc(m.email)}</a></p>
        <p class="msg-body">${esc(m.message)}</p>
        <div class="msg-actions">
          <a class="btn btn-ink" href="mailto:${esc(m.email)}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your message'}`)}">Reply by email</a>
          <button class="btn btn-line" data-act="toggle-read">${m.is_read ? 'Mark as unread' : 'Mark as read'}</button>
          <button class="btn btn-ghost" data-act="delete-msg">Delete</button>
        </div>
      </details>`).join('')}</div>`
    : '<div class="empty"><p>No messages yet. When someone uses the contact form on your site, their message shows up here.</p></div>'}`;

  $$('.msg', panel()).forEach((d) => d.addEventListener('toggle', async () => {
    const m = state.messages.find((x) => x.id === d.dataset.id);
    if (d.open && m && !m.is_read) {
      m.is_read = true;
      d.classList.remove('unread');
      $('[data-act="toggle-read"]', d).textContent = 'Mark as unread';
      renderNav();
      store.updateMessage(m.id, { is_read: true }).catch((err) => toast(`Couldn't update the message: ${err.message}`, 'error'));
    }
  }));
}

async function messageAction(act, el) {
  const d = el.closest('.msg');
  const m = state.messages.find((x) => x.id === d.dataset.id);
  try {
    if (act === 'toggle-read') {
      m.is_read = !m.is_read;
      await store.updateMessage(m.id, { is_read: m.is_read });
      d.classList.toggle('unread', !m.is_read);
      el.textContent = m.is_read ? 'Mark as unread' : 'Mark as read';
      renderNav();
    }
    if (act === 'delete-msg') {
      if (!(await confirmDialog({ title: 'Delete this message?', text: `The message from ${m.name} will be deleted. You can't undo this.`, ok: 'Delete message' }))) return;
      await store.deleteMessage(m.id);
      state.messages = state.messages.filter((x) => x.id !== m.id);
      messages({ refresh: false }); renderNav();
      toast('Message deleted.');
    }
  } catch (err) { toast(`Something went wrong: ${err.message}`, 'error'); }
}

/* ================= app shell ================= */

async function reload() {
  state.content = await store.loadAll({ all: true });
  state.messages = await store.listMessages().catch(() => []);
}

let appStarted = false;
async function openApp() {
  showOnly('boot');
  try {
    await reload();
  } catch (err) {
    showOnly('app');
    $('#side-nav').innerHTML = '';
    panel().innerHTML = `<div class="panel-head"><div><h1>Your content couldn't be loaded</h1>
      <p>${esc(err.message)}</p>
      <p>Check that you ran <code>supabase/schema.sql</code> in your Supabase project and that the URL and key in <code>assets/js/config.js</code> are correct (README, steps 2 and 3).</p></div></div>`;
    return;
  }
  // First sign-in: bring the old site's content in so everything is editable here.
  if (store.mode === 'supabase' && !state.content.settings.name) {
    try {
      const added = await store.importStarter({ merge: true });
      if (added.length) { await reload(); setTimeout(() => toast(`Your old site's content is now here to edit: ${added.join(', ')}.`), 400); }
    } catch (err) { setTimeout(() => toast(`Couldn't copy your old content in: ${err.message}`, 'error'), 400); }
  }
  showOnly('app');
  const pill = $('#mode-pill');
  pill.textContent = store.mode === 'demo' ? 'Demo mode' : 'Live';
  pill.classList.toggle('live', store.mode !== 'demo');
  $('#sign-out').hidden = store.mode === 'demo';
  if (!appStarted) {
    appStarted = true;
    addEventListener('hashchange', onHashChange);
    addEventListener('beforeunload', (e) => { if (state.profileDirty || editor?.dirty) { e.preventDefault(); e.returnValue = ''; } });
    panel().addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el || el.dataset.act === 'publish') return;
      const r = currentRoute();
      if (r === '') overviewAction(el.dataset.act, el);
      else if (r === 'messages') messageAction(el.dataset.act, el);
      else if (COLLECTIONS[r]) collectionAction(r, el.dataset.act, el);
    });
    panel().addEventListener('change', (e) => {
      if (e.target.dataset.act === 'publish') collectionAction(currentRoute(), 'publish', e.target);
      if (e.target.id === 'import-file' && e.target.files[0]) { importBackup(e.target.files[0]); e.target.value = ''; }
    });
  }
  if (/access_token|type=recovery/.test(location.hash)) history.replaceState(null, '', '#/');
  route();
}

function showLogin(message = '', isError = true) {
  showOnly('login');
  const msg = $('#login-msg');
  msg.textContent = message;
  msg.classList.toggle('ok', !isError);
  $('#login-email').focus();
}

function setupAuth() {
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#login-email').value.trim(), password = $('#login-password').value;
    if (!email || !password) { showLogin('Enter your email and password.'); return; }
    const btn = $('#login-form .btn');
    btn.disabled = true; btn.textContent = 'Signing in…';
    try {
      await store.signIn(email, password);
      if (!(await store.isAdmin())) {
        await store.signOut();
        showLogin(`${email} isn't on the admin list. Add it to the admins table in Supabase (README, step 3).`);
        return;
      }
      $('#login-password').value = '';
      await openApp();
    } catch (err) { showLogin(err.message); }
    finally { btn.disabled = false; btn.textContent = 'Sign in'; }
  });

  $('#forgot').addEventListener('click', async () => {
    const email = $('#login-email').value.trim();
    if (!email) { showLogin('Enter your email above, then select "Forgot your password?" again.'); return; }
    try {
      await store.sendPasswordReset(email);
      showLogin(`If ${email} has an account, a reset link is on its way. Check your inbox.`, false);
    } catch (err) { showLogin(err.message); }
  });

  $('#password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = $('#new-password').value;
    const msg = $('#password-msg');
    if (pw.length < 8) { msg.textContent = 'Use at least 8 characters.'; return; }
    try {
      await store.setPassword(pw);
      msg.classList.add('ok'); msg.textContent = 'Password saved.';
      setTimeout(openApp, 800);
    } catch (err) { msg.textContent = err.message; }
  });

  $('#sign-out').addEventListener('click', async () => {
    if (state.profileDirty && !(await confirmDialog({ title: 'Sign out without saving?', text: 'Your unsaved profile changes will be lost.', ok: 'Sign out' }))) return;
    state.profileDirty = false;
    await store.signOut();
    location.hash = '';
    location.reload();
  });
}

async function start() {
  setupEditor();
  setupAuth();
  if (store.mode === 'demo') { await openApp(); return; }
  try {
    await store.onAuthChange((event) => { if (event === 'PASSWORD_RECOVERY') showOnly('set-password'); });
    if (recovering) { showOnly('set-password'); return; }
    const user = await store.currentUser();
    if (!user) { showLogin(); return; }
    if (!(await store.isAdmin())) {
      await store.signOut();
      showLogin(`${user.email} isn't on the admin list. Add it to the admins table in Supabase (README, step 3).`);
      return;
    }
    await openApp();
  } catch (err) {
    showLogin(`Couldn't reach Supabase: ${err.message}. Check the URL and key in assets/js/config.js.`);
  }
}

start();
