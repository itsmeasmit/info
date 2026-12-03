// Data layer shared by the public site and the admin panel.
// Supabase mode: reads and writes your Supabase database and storage.
// Demo mode (no keys in config.js): starts from seed.json and saves changes
// in this browser's localStorage, so you can try everything without setup.

import config from './config.js?v=13';
import { COLLECTIONS, IMAGE_FIELDS } from './schema.js?v=13';

export const TABLES = Object.keys(COLLECTIONS);
export const mode = config.supabaseUrl && config.supabaseKey ? 'supabase' : 'demo';

const DEMO_KEY = 'aa-portfolio-demo-v1';
const CACHE_KEY = 'aa-portfolio-cache-v1';
const SEED_URL = new URL('../data/seed.json?v=13', import.meta.url);
const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';
const PUBLIC_PATH = `/storage/v1/object/public/${config.bucket}/`;

/* ---------- small helpers ---------- */

const ls = {
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } }
};
const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID()
  : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const now = () => new Date().toISOString();
const bySort = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || String(a.created_at).localeCompare(String(b.created_at));
const clone = (v) => JSON.parse(JSON.stringify(v));

/** Only keep keys that exist as columns, so stray fields never reach the database. */
function columns(table, item) {
  const keys = new Set([...COLLECTIONS[table].fields.map((f) => f.key), 'published', 'sort_order']);
  const out = {};
  for (const [k, v] of Object.entries(item)) if (keys.has(k)) out[k] = v;
  return out;
}

let seedCache;
export async function loadSeed() {
  if (!seedCache) {
    const r = await fetch(SEED_URL);
    if (!r.ok) throw new Error('Could not load assets/data/seed.json');
    seedCache = await r.json();
  }
  return clone(seedCache);
}

function normalize(content) {
  const out = { settings: { ...(content.settings || {}) }, messages: content.messages || [] };
  for (const t of TABLES) {
    out[t] = (content[t] || []).map((row, i) => ({
      ...row,
      id: row.id || uid(),
      published: row.published ?? true,
      sort_order: row.sort_order ?? i,
      created_at: row.created_at || now()
    }));
  }
  return out;
}

function view(state, all) {
  const c = { settings: { ...state.settings } };
  for (const t of TABLES) c[t] = (state[t] || []).filter((r) => all || r.published).sort(bySort);
  return clone(c);
}

/* ---------- demo storage ---------- */

/** Starter content with stable ids, so links like project.html?id=projects-1 keep working. */
async function seedContent() {
  const seed = await loadSeed();
  for (const t of TABLES) (seed[t] || []).forEach((r, i) => { r.id ||= `${t}-${i + 1}`; });
  return normalize(seed);
}

async function demoState() {
  let state = ls.get(DEMO_KEY);
  if (!state) {
    state = await seedContent();
    ls.set(DEMO_KEY, state);
  }
  return state;
}
function demoSave(state) {
  if (!ls.set(DEMO_KEY, state)) {
    throw new Error('Browser storage is full. Delete some uploaded images, or export a backup and reset the demo.');
  }
}
export function resetDemo() { ls.del(DEMO_KEY); }

/* ---------- supabase ---------- */

let clientPromise;
export function client() {
  if (mode !== 'supabase') return Promise.resolve(null);
  clientPromise ||= import(SUPABASE_JS).then((m) => m.createClient(config.supabaseUrl, config.supabaseKey));
  return clientPromise;
}
async function run(request) {
  const { data, error } = await request;
  if (error) throw new Error(error.message || 'The database request failed.');
  return data;
}

/* ---------- reading ---------- */

/** Everything on the site. `all` includes hidden (unpublished) items, for the admin. */
export async function loadAll({ all = false } = {}) {
  if (mode === 'demo') return view(await demoState(), all);
  const sb = await client();
  const [settingsRow, ...lists] = await Promise.all([
    run(sb.from('site_settings').select('data').eq('id', 1).maybeSingle()),
    ...TABLES.map((t) => {
      let req = sb.from(t).select('*').order('sort_order').order('created_at');
      if (!all) req = req.eq('published', true);
      return run(req);
    })
  ]);
  const content = { settings: settingsRow?.data || {} };
  TABLES.forEach((t, i) => { content[t] = lists[i] || []; });
  if (!all && !Object.keys(content.settings).length) {
    // The profile hasn't been set up in the admin panel yet, so the site shows
    // the starter content (from the old site). Test entries stay private until
    // "Add starter content" or a saved profile switches the live data on.
    const seed = view(await seedContent(), false);
    content.settings = seed.settings;
    for (const t of TABLES) content[t] = seed[t];
  }
  if (!all) ls.set(CACHE_KEY, content);
  return content;
}

/** Last content this browser saw, for instant first paint. */
export function cachedContent() {
  return mode === 'supabase' ? ls.get(CACHE_KEY) : null;
}

/** Public site loader that never leaves the page empty: live data, then cache, then seed. */
export async function loadPublic() {
  try {
    return await loadAll();
  } catch (err) {
    console.warn('[portfolio] Live content unavailable, using fallback:', err.message);
    return fallbackContent();
  }
}

/** What to show when the database can't be reached: the last cached copy, else seed.json. */
export async function fallbackContent() {
  return ls.get(CACHE_KEY) || view(await seedContent(), false);
}

/* ---------- writing ---------- */

export async function saveSettings(data) {
  if (mode === 'demo') {
    const s = await demoState(); s.settings = { ...data }; demoSave(s); return;
  }
  const sb = await client();
  await run(sb.from('site_settings').upsert({ id: 1, data, updated_at: now() }));
}

/** New items go to the top of their list. */
export async function createItem(table, item) {
  const row = columns(table, item);
  if (mode === 'demo') {
    const s = await demoState();
    const min = Math.min(0, ...s[table].map((r) => r.sort_order ?? 0));
    const saved = { published: true, ...row, id: uid(), sort_order: min - 1, created_at: now() };
    s[table].push(saved); demoSave(s); return saved;
  }
  const sb = await client();
  const first = await run(sb.from(table).select('sort_order').order('sort_order').limit(1));
  row.sort_order = Math.min(0, first[0]?.sort_order ?? 0) - 1;
  return run(sb.from(table).insert(row).select().single());
}

export async function updateItem(table, id, patch) {
  const row = columns(table, patch);
  if (mode === 'demo') {
    const s = await demoState();
    const i = s[table].findIndex((r) => r.id === id);
    if (i < 0) throw new Error('That item no longer exists. Reload the page.');
    s[table][i] = { ...s[table][i], ...row }; demoSave(s); return s[table][i];
  }
  const sb = await client();
  return run(sb.from(table).update(row).eq('id', id).select().single());
}

export async function deleteItem(table, id) {
  if (mode === 'demo') {
    const s = await demoState(); s[table] = s[table].filter((r) => r.id !== id); demoSave(s); return;
  }
  const sb = await client();
  await run(sb.from(table).delete().eq('id', id));
}

/** Save a new order. `ids` is the full list in the order it should appear. */
export async function reorder(table, ids) {
  if (mode === 'demo') {
    const s = await demoState();
    for (const r of s[table]) r.sort_order = ids.indexOf(r.id);
    demoSave(s); return;
  }
  const sb = await client();
  await Promise.all(ids.map((id, i) => run(sb.from(table).update({ sort_order: i }).eq('id', id))));
}

/* ---------- contact messages ---------- */

export async function sendMessage({ name, email, subject, message }) {
  const row = { name: name.trim(), email: email.trim(), subject: (subject || '').trim(), message: message.trim() };
  if (mode === 'demo') {
    const s = await demoState();
    s.messages.unshift({ ...row, id: uid(), created_at: now(), is_read: false }); demoSave(s); return;
  }
  const sb = await client();
  await run(sb.from('messages').insert(row));
}

export async function listMessages() {
  if (mode === 'demo') return clone((await demoState()).messages || []).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const sb = await client();
  return run(sb.from('messages').select('*').order('created_at', { ascending: false }));
}

export async function updateMessage(id, patch) {
  if (mode === 'demo') {
    const s = await demoState(); const m = s.messages.find((x) => x.id === id);
    if (m) Object.assign(m, patch); demoSave(s); return;
  }
  const sb = await client();
  await run(sb.from('messages').update(patch).eq('id', id));
}

export async function deleteMessage(id) {
  if (mode === 'demo') {
    const s = await demoState(); s.messages = s.messages.filter((x) => x.id !== id); demoSave(s); return;
  }
  const sb = await client();
  await run(sb.from('messages').delete().eq('id', id));
}

/* ---------- sign-in ---------- */

export async function currentUser() {
  if (mode === 'demo') return { email: 'demo mode' };
  const sb = await client();
  const { data } = await sb.auth.getSession();
  return data.session?.user || null;
}
export async function signIn(email, password) {
  const sb = await client();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message === 'Invalid login credentials' ? 'That email and password don\'t match. Check them and try again.' : error.message);
  return data.user;
}
export async function signOut() { const sb = await client(); if (sb) await sb.auth.signOut(); }
export async function isAdmin() {
  if (mode === 'demo') return true;
  const sb = await client();
  return Boolean(await run(sb.rpc('is_admin')));
}
export async function sendPasswordReset(email) {
  const sb = await client();
  await run(sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }));
}
export async function setPassword(password) {
  const sb = await client();
  await run(sb.auth.updateUser({ password }));
}
export async function onAuthChange(cb) {
  const sb = await client();
  if (sb) sb.auth.onAuthStateChange((event, session) => cb(event, session));
}

/* ---------- uploads ---------- */

/** Resize to `max` px on the long side and convert to WebP (JPEG where WebP is unsupported). */
export async function compressImage(blob, { max = 1600, quality = 0.82, name = 'image' } = {}) {
  if (/svg|gif/.test(blob.type)) return new File([blob], name, { type: blob.type });
  let bmp;
  try { bmp = await createImageBitmap(blob); } catch {
    throw new Error('This image format can\'t be read in the browser. Use JPG, PNG or WebP.');
  }
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const toBlob = (type) => new Promise((res) => canvas.toBlob(res, type, quality));
  let out = await toBlob('image/webp');
  if (!out || out.type !== 'image/webp') out = await toBlob('image/jpeg');
  const ext = out.type === 'image/webp' ? 'webp' : 'jpg';
  return new File([out], `${name.replace(/\.[^.]+$/, '') || 'image'}.${ext}`, { type: out.type });
}

const readAsDataURL = (file) => new Promise((res, rej) => {
  const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Could not read the file.')); r.readAsDataURL(file);
});

/** Upload a file and return its public URL. Images are compressed first. */
export async function upload(file, { folder = 'uploads', image = true } = {}) {
  let f = file;
  if (image) f = await compressImage(file, mode === 'demo' ? { max: 1000, quality: 0.75, name: file.name } : { name: file.name });
  if (mode === 'demo') {
    if (f.size > 1.5 * 1024 * 1024) throw new Error('In demo mode files must be under 1.5 MB. Connect Supabase to upload larger files.');
    return readAsDataURL(f);
  }
  const sb = await client();
  const ext = (f.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  await run(sb.storage.from(config.bucket).upload(path, f, { contentType: f.type, cacheControl: '31536000', upsert: false }));
  return sb.storage.from(config.bucket).getPublicUrl(path).data.publicUrl;
}

const isOptimized = (url) => !url || url.startsWith('data:') || url.includes(PUBLIC_PATH);
export const needsOptimizing = (url) => !isOptimized(url);

/** Images that still point at large originals (for example your old site's files). */
export async function imagesToOptimize() {
  const c = await loadAll({ all: true });
  const jobs = [];
  if (!isOptimized(c.settings.photo_url)) jobs.push({ table: 'settings', key: 'photo_url', url: c.settings.photo_url, label: 'Profile photo' });
  for (const t of TABLES) for (const row of c[t]) for (const key of IMAGE_FIELDS[t]) {
    if (!isOptimized(row[key])) jobs.push({ table: t, id: row.id, key, url: row[key], label: row[COLLECTIONS[t].titleKey] || t });
  }
  return { jobs, settings: c.settings };
}

/** Download each large image, compress it, upload the small copy and point the item at it. */
export async function optimizeImages(onProgress = () => {}) {
  const { jobs, settings } = await imagesToOptimize();
  const done = [], failed = [];
  for (const [i, job] of jobs.entries()) {
    onProgress({ index: i, total: jobs.length, job });
    try {
      const r = await fetch(job.url, { mode: 'cors' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const blob = await r.blob();
      const name = decodeURIComponent(job.url.split('/').pop().split('?')[0]) || 'image';
      const url = await upload(new File([blob], name, { type: blob.type }), { folder: job.table });
      if (job.table === 'settings') { settings[job.key] = url; await saveSettings(settings); }
      else await updateItem(job.table, job.id, { [job.key]: url });
      done.push({ ...job, before: blob.size });
    } catch (err) {
      failed.push({ ...job, error: err.message });
    }
  }
  onProgress({ index: jobs.length, total: jobs.length });
  return { done, failed };
}

/* ---------- backup, restore, starter content ---------- */

export async function exportAll() {
  const content = await loadAll({ all: true });
  content.messages = await listMessages();
  return { exported_at: now(), mode, ...content };
}

/** Replace all content with a backup file. Messages are kept as they are. */
export async function importAll(backup) {
  const data = normalize(backup);
  if (mode === 'demo') {
    const s = await demoState();
    data.messages = s.messages; demoSave(data); return;
  }
  const sb = await client();
  await saveSettings(data.settings);
  for (const t of TABLES) {
    await run(sb.from(t).delete().not('id', 'is', null));
    // Every row gets a valid UUID so the bulk insert has the same columns throughout.
    const rows = data[t].map((r) => ({ ...columns(t, r), id: /^[0-9a-f-]{36}$/i.test(r.id || '') ? r.id : crypto.randomUUID() }));
    if (rows.length) await run(sb.from(t).insert(rows));
  }
}

/** Copy the starter content (from the old site) into the database (Supabase only).
 *  Empty sections get everything. With `merge`, sections that already have a few
 *  entries also get the starter items they're missing (matched by title). */
export async function importStarter({ merge = false } = {}) {
  const seed = await loadSeed();
  const current = await loadAll({ all: true });
  const filled = [];
  if (!current.settings.name) { await saveSettings({ ...seed.settings, ...current.settings }); filled.push('Profile'); }
  const sb = await client();
  for (const t of TABLES) {
    const rows = seed[t] || [];
    if (!rows.length) continue;
    const key = COLLECTIONS[t].titleKey;
    const have = new Set(current[t].map((r) => String(r[key] || '').trim().toLowerCase()));
    const missing = current[t].length && !merge ? [] : rows.filter((r) => !have.has(String(r[key] || '').trim().toLowerCase()));
    if (!missing.length) continue;
    const start = current[t].length;
    await run(sb.from(t).insert(missing.map((r, i) => ({ ...columns(t, r), sort_order: start + i, published: true }))));
    filled.push(COLLECTIONS[t].label);
  }
  return filled;
}
