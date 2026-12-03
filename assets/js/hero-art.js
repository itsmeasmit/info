// Hero design board: 3D tilt with the mouse, clickable swatches and toggle,
// and a short looping "design session" played by two collaboration cursors.

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function startArt(art) {
  if (!art) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => art.querySelector(s);

  // Wrap everything in a stage that can tilt in 3D.
  const stage = document.createElement('div');
  stage.className = 'art-stage';
  while (art.firstChild) stage.append(art.firstChild);
  art.append(stage);
  requestAnimationFrame(() => art.classList.add('in'));

  /* ---------- interactions anyone can try ---------- */
  const select = $('#art-select'), size = select.querySelector('.art-size');
  let selected = null;
  const place = () => {
    if (!selected) return;
    const sr = stage.getBoundingClientRect(), r = selected.getBoundingClientRect();
    const scale = stage.offsetWidth / sr.width || 1;
    select.style.transform = `translate(${(r.left - sr.left) * scale - 3}px, ${(r.top - sr.top) * scale - 3}px)`;
    select.style.width = `${r.width * scale + 6}px`;
    select.style.height = `${r.height * scale + 6}px`;
    size.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`;
  };
  const choose = (el) => { selected = el; select.style.opacity = '1'; place(); };

  const setColor = (btn) => {
    art.style.setProperty('--app', btn.dataset.color);
    art.querySelectorAll('.swatch').forEach((s) => { const on = s === btn; s.classList.toggle('on', on); s.setAttribute('aria-pressed', String(on)); });
  };
  art.addEventListener('click', (e) => {
    const sw = e.target.closest('.swatch');
    if (sw) { setColor(sw); choose(sw.querySelector('i')); }
    const tg = e.target.closest('.ui-toggle');
    if (tg) { e.preventDefault(); toggle(tg); choose(tg); }
    const bt = e.target.closest('.ui-btn');
    if (bt) { press(bt); choose(bt); }
  });
  const toggle = (tg) => { const on = !tg.classList.contains('on'); tg.classList.toggle('on', on); tg.setAttribute('aria-checked', String(on)); };
  const press = (bt) => { bt.classList.add('press'); setTimeout(() => bt.classList.remove('press'), 220); };

  /* ---------- 3D tilt and depth with the mouse ---------- */
  const layers = [...stage.querySelectorAll('[data-depth]')].map((el) => ({ el, d: Number(el.dataset.depth) }));
  let mx = 0, my = 0, tx = 0, ty = 0, tilting = false;
  if (!reduced) {
    addEventListener('pointermove', (e) => {
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
      if (!tilting) { tilting = true; requestAnimationFrame(tilt); }
    }, { passive: true });
  }
  function tilt() {
    mx += (tx - mx) * 0.08; my += (ty - my) * 0.08;
    stage.style.transform = `rotateY(${mx * 7}deg) rotateX(${my * -6}deg)`;
    for (const { el, d } of layers) el.style.translate = `${mx * d * 3}px ${my * d * 3}px`;
    place();
    if (Math.abs(tx - mx) + Math.abs(ty - my) > 0.002) requestAnimationFrame(tilt); else tilting = false;
  }

  /* ---------- the looping design session ---------- */
  const me = $('#cur-me'), client = $('#cur-client'), comment = $('#art-comment');
  const point = (el, dx = 0.5, dy = 0.5) => {
    const sr = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    const scale = stage.offsetWidth / sr.width || 1;
    return { x: (r.left - sr.left + r.width * dx) * scale, y: (r.top - sr.top + r.height * dy) * scale };
  };
  const moveTo = (cur, el, dx, dy) => { const p = point(el, dx, dy); cur.style.transform = `translate(${p.x}px, ${p.y}px)`; };
  const click = async (cur) => { cur.classList.add('click'); await sleep(160); cur.classList.remove('click'); };

  // resting positions
  const rest = () => {
    me.style.transform = `translate(${stage.offsetWidth * 0.78}px, ${stage.offsetWidth * 0.46}px)`;
    client.style.transform = `translate(${stage.offsetWidth * 0.12}px, ${stage.offsetWidth * 0.3}px)`;
  };
  rest();
  addEventListener('resize', () => { rest(); place(); });

  if (reduced) { choose($('#ui-btn')); return; }

  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(art);
  const waitVisible = async () => { while (!visible || document.hidden) await sleep(400); };
  const swatches = [...art.querySelectorAll('.swatch')];

  (async function loop() {
    await sleep(1800);
    for (let round = 0; ; round++) {
      await waitVisible();
      const pick = swatches[1 + (round % 3)];
      moveTo(me, pick, 0.12, 0.5); await sleep(1150);
      await click(me); setColor(pick); choose(pick.querySelector('i')); await sleep(900);

      await waitVisible();
      const btn = $('#ui-btn');
      moveTo(client, btn, 0.7, 0.6); await sleep(1150);
      await click(client); press(btn); choose(btn);
      const p = point(btn, 0.85, -0.2);
      comment.style.transform = `translate(${p.x}px, ${p.y - 34}px)`;
      comment.classList.add('show'); await sleep(1800); comment.classList.remove('show');

      await waitVisible();
      const tg = $('#ui-toggle');
      moveTo(me, tg, 0.5, 0.6); await sleep(1150);
      await click(me); toggle(tg); choose(tg); await sleep(700);
      art.style.setProperty('--v', `${30 + Math.round(Math.random() * 55)}%`);
      await sleep(900);

      await waitVisible();
      moveTo(me, swatches[0], 0.12, 0.5); await sleep(1150);
      await click(me); setColor(swatches[0]); choose(swatches[0].querySelector('i')); await sleep(800);
      rest(); await sleep(2600);
    }
  })();
}
