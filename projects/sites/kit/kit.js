// Site kit runtime: runs a site's simulation (sim.js) on every [data-sim] canvas,
// wires lab controls, keeps readouts updating, runs the auto-tour, and handles nav.
const cfg = JSON.parse(document.getElementById('site-config').textContent);
const qs = new URLSearchParams(location.search);
const poster = qs.has('poster');
if (poster) document.body.classList.add('poster');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- nav menu + reveal + toc ----
const menuBtn = document.querySelector('.menu-btn');
const nav = document.querySelector('.nav');
menuBtn?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', String(open));
});
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
const tocLinks = [...document.querySelectorAll('.toc a')];
if (tocLinks.length) {
  const secIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) tocLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('.article section[id]').forEach((s) => secIO.observe(s));
}

// ---- simulations ----
const controls = cfg.controls || [];
const params = Object.fromEntries(controls.map((c) => [c.id, c.value]));
for (const c of controls) if (qs.has(c.id)) params[c.id] = parseFloat(qs.get(c.id));

const fmt = (v) => typeof v === 'number' ? (v !== 0 && Math.abs(v) < 0.01 ? v.toPrecision(2) : Math.abs(v) >= 1000 ? v.toLocaleString(undefined, { maximumFractionDigits: 0 }) : v.toLocaleString(undefined, { maximumFractionDigits: 2 })) : v;

async function boot() {
  let mod;
  try { mod = await import(new URL('sim.js', location.href).href); }
  catch (err) { console.error('sim failed to load', err); return; }
  const instances = [];
  for (const canvas of document.querySelectorAll('canvas[data-sim]')) {
    const mode = poster ? 'poster' : canvas.dataset.sim;
    const host = canvas.parentElement;
    let sim;
    try { sim = await mod.create(canvas, { params: { ...params }, mode, reduced }); }
    catch (err) { console.error(err); host.classList.add('sim-failed'); continue; }
    const inst = { canvas, sim, host, visible: true, mode };
    instances.push(inst);
    const fit = () => {
      const r = host.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, mode === 'lab' || mode === 'poster' ? 2 : 1.5);
      sim.resize(Math.max(1, Math.round(r.width)), Math.max(1, Math.round(r.height)), dpr);
    };
    new ResizeObserver(fit).observe(host); fit();
    new IntersectionObserver((es) => { inst.visible = es[0].isIntersecting; }).observe(host);
    // pointer → normalized coords
    const pt = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    let down = false;
    canvas.addEventListener('pointerdown', (e) => { down = true; canvas.setPointerCapture?.(e.pointerId); sim.pointer?.(...pt(e), true, 'down'); stopTour(); });
    canvas.addEventListener('pointermove', (e) => sim.pointer?.(...pt(e), down, 'move'));
    addEventListener('pointerup', () => { if (down) { down = false; sim.pointer?.(0, 0, false, 'up'); } });
    canvas.addEventListener('wheel', (e) => { if (sim.wheel) { e.preventDefault(); sim.wheel(e.deltaY); } }, { passive: false });
  }
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!document.hidden) for (const i of instances) if (i.visible) { try { i.sim.frame(now / 1000, reduced ? dt * 0.5 : dt); } catch (err) { console.error(err); i.visible = false; } }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // readouts (from the first instance)
  const main = instances[0];
  const boxes = document.querySelectorAll('[data-readouts]');
  if (main && boxes.length) {
    const draw = () => {
      const rows = main.sim.readouts?.() || [];
      boxes.forEach((box) => {
        if (box.children.length !== rows.length) box.innerHTML = rows.map(() => '<div class="readout"><b></b><span></span></div>').join('');
        rows.forEach(([k, v], idx) => { const el = box.children[idx]; el.firstChild.textContent = k; el.lastChild.textContent = fmt(v); });
      });
    };
    draw(); setInterval(draw, 300);
  }

  // lab controls
  const setParam = (id, v, fromTour) => {
    params[id] = v;
    instances.forEach((i) => i.sim.set?.(id, v));
    const input = document.getElementById('c-' + id);
    if (input) { input.value = v; paint(input); }
    if (!fromTour) stopTour();
  };
  const paint = (input) => {
    const c = controls.find((x) => 'c-' + x.id === input.id);
    input.style.setProperty('--p', ((input.value - input.min) / (input.max - input.min)) * 100 + '%');
    const out = document.querySelector(`output[for="${input.id}"]`);
    if (out) out.textContent = fmt(parseFloat(input.value)) + (c?.unit ? ' ' + c.unit : '');
  };
  document.querySelectorAll('.ctl input[type=range]').forEach((input) => {
    paint(input);
    input.addEventListener('input', () => { paint(input); setParam(input.id.slice(2), parseFloat(input.value)); });
  });
  document.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => {
    instances.forEach((i) => i.sim.action?.(b.dataset.action));
  }));
  document.querySelector('[data-fullscreen]')?.addEventListener('click', () => {
    const st = document.querySelector('.stage'); if (!document.fullscreenElement) st.requestFullscreen?.(); else document.exitFullscreen?.();
  });

  // auto-tour
  const tour = cfg.tour || [];
  const tourBox = document.getElementById('tour');
  const cap = document.querySelector('.tour-cap');
  let tourIdx = 0, tourTimer = null;
  function stepTour() {
    const s = tour[tourIdx % tour.length]; tourIdx++;
    if (s.set) for (const [k, v] of Object.entries(s.set)) setParam(k, v, true);
    if (s.action) instances.forEach((i) => i.sim.action?.(s.action));
    if (cap) { cap.textContent = s.text; cap.classList.add('show'); }
  }
  function startTour() { if (!tour.length || tourTimer) return; stepTour(); tourTimer = setInterval(stepTour, 7000); if (tourBox) tourBox.checked = true; }
  function stopTour() { if (!tourTimer) return; clearInterval(tourTimer); tourTimer = null; cap?.classList.remove('show'); if (tourBox) tourBox.checked = false; }
  tourBox?.addEventListener('change', () => tourBox.checked ? startTour() : stopTour());
  if (document.body.classList.contains('lab') && !poster && !reduced && !qs.has('notour')) setTimeout(startTour, 1800);
  // scrollytelling: each chapter re-tunes the simulation as it reaches the middle of the screen
  const steps = [...document.querySelectorAll('[data-step]')];
  if (steps.length) {
    const sio = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      steps.forEach((s) => s.classList.toggle('active', s === e.target));
      const d = JSON.parse(e.target.dataset.step);
      if (d.set) for (const [k, v] of Object.entries(d.set)) setParam(k, v, true);
      if (d.action) instances.forEach((i) => i.sim.action?.(d.action));
    }), { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => sio.observe(s));
  }
  window.__kitReady = true; window.__kit = instances;
}
boot();
