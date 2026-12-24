const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, canvas = $('#world'), sections = $$('.stop'), links = $$('.route a');
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };

/* ---- Motion: on by default, off when the system asks for less, and always the visitor's choice ---- */
const calm = matchMedia('(prefers-reduced-motion: reduce)'), saved = read('g5_motion');
let motion = saved ? saved === 'on' : !calm.matches;
const motionBtn = $('#motion');

/* ---- Where we are: each stop holds until its text has been read, then the camera travels ---- */
let tops = [], vh = innerHeight;
function measure() { vh = innerHeight; tops = sections.map((s) => s.offsetTop); }
function place() {
  const y = scrollY, n = sections.length;
  let i = 0;
  while (i < n - 1 && y >= tops[i + 1]) i++;
  if (i === n - 1) return n - 1;
  const gap = tops[i + 1] - tops[i], travel = Math.min(vh, gap);
  return i + Math.max(0, (y - (tops[i + 1] - travel)) / travel);
}

let world = null;
try {
  const { createWorld } = await import('./world.js');
  await Promise.race([document.fonts.load('700 88px Gabarito'), new Promise((r) => setTimeout(r, 1200))]);
  world = createWorld(canvas);
} catch (e) {
  root.classList.add('flat');
  console.warn('3D is not available here, so the page shows its text only.', e);
}

/* ---- Choices: every list drives its 3D stop, and the 3D stop drives the list ---- */
const choice = sections.map(() => null), own = sections.map(() => false);
function choose(i, key, byVisitor) {
  const list = $$('[data-pick]', sections[i]);
  if (!list.some((b) => b.dataset.pick === key)) return;
  choice[i] = key;
  if (byVisitor) own[i] = true;
  list.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === key)));
  const on = list.find((b) => b.dataset.pick === key);
  $('.now', sections[i]).textContent = $$('.d, .far', on).map((n) => n.textContent).join('. ');
  world?.stops[i].pick(key);
  world?.touch();
}
sections.forEach((s, i) => {
  const list = $$('[data-pick]', s);
  list.forEach((b) => b.addEventListener('click', () => choose(i, b.dataset.pick, true)));
  if (list.length) choose(i, list[0].dataset.pick);
});
/* Until someone chooses, the stop shows each choice in turn. */
let turnAt = 0;
function showNext(i) {
  const keys = $$('[data-pick]', sections[i]).map((b) => b.dataset.pick);
  if (keys.length && !own[i]) choose(i, keys[(keys.indexOf(choice[i]) + 1) % keys.length]);
}

/* ---- Sky, route bar and current stop ---- */
const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const skies = sections.map((s) => rgb(s.dataset.sky)), marker = $('#marker'), themeColor = $('meta[name=theme-color]');
const copies = sections.map((s) => $('.copy', s));
let current = -1;
function paint(u) {
  const i = Math.min(skies.length - 2, Math.floor(u)), f = u - i, e = f * f * (3 - 2 * f);
  const c = `rgb(${skies[i].map((a, k) => Math.round(a + (skies[i + 1][k] - a) * e)).join(' ')})`;
  document.body.style.backgroundColor = c;
  themeColor.content = c;
  marker.style.transform = `translateX(${(u / (skies.length - 1)) * 100}%)`;
  /* The words arrive once the ride is over. Without motion they simply stay. */
  copies.forEach((c, k) => { c.style.opacity = motion && world ? Math.max(0, Math.min(1, (0.6 - Math.abs(u - k)) / 0.25)) : 1; });
  const near = Math.round(u);
  if (near === current) return;
  current = near;
  turnAt = performance.now() + 2600;
  links.forEach((a, k) => { if (k === near) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
  $('#where').textContent = links[near].textContent;
  world?.unturn(near);
}

/* ---- The loop sleeps when the page is hidden or nothing is moving ---- */
let frame = 0, last = 0;
function tick(now) {
  frame = 0;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  if (!world) { paint(Math.round(place())); return; }
  world.goTo(place());
  if (motion && now > turnAt && world.settled) { showNext(current); turnAt = now + 2400; }
  const stop = world.step(dt);
  paint(motion ? world.at : stop);
  world.clean();
  if (motion && !document.hidden) wake();
}
function wake() { if (!frame) frame = requestAnimationFrame(tick); }

function setMotion(on, keep) {
  motion = on;
  root.dataset.motion = on ? 'on' : 'off';
  $('span', motionBtn).textContent = on ? 'Pause motion' : 'Play motion';
  world?.setMotion(on);
  if (keep) save('g5_motion', on ? 'on' : 'off');
  wake();
}
motionBtn.addEventListener('click', () => setMotion(!motion, true));

addEventListener('scroll', wake, { passive: true });
document.addEventListener('visibilitychange', wake);
let lastW = 0, lastH = 0;
function resize() {
  measure();
  /* A phone's address bar sliding away is not a reason to redraw everything. */
  if (innerWidth !== lastW || Math.abs(innerHeight - lastH) > 140) { lastW = innerWidth; lastH = innerHeight; world?.resize(); }
  wake();
}
addEventListener('resize', resize);
document.fonts.ready.then(resize);

/* ---- Turning and picking in 3D ---- */
let drag = null;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: false }; });
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') world?.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  if (!drag || !world) {
    if (world && e.target === canvas) canvas.style.cursor = world.hit(e.clientX, e.clientY) ? 'pointer' : 'grab';
    return;
  }
  if (Math.abs(e.clientX - drag.x) > 5) { drag.moved = true; canvas.style.cursor = 'grabbing'; }
  if (drag.moved) { world.turn((e.clientX - drag.last) * 0.007); wake(); }
  drag.last = e.clientX;
});
addEventListener('pointerup', (e) => {
  if (drag && !drag.moved && world && e.target === canvas) {
    const key = world.hit(e.clientX, e.clientY);
    if (key === 'open') $('#open-demo').click();
    else if (key) { choose(current, key, true); wake(); }
  }
  drag = null;
});
addEventListener('pointercancel', () => { drag = null; });

$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const to = $(a.getAttribute('href'));
  if (!to) return;
  e.preventDefault();
  /* offsetTop, so the stop always lands exactly */
  scrollTo({ top: to.offsetTop, behavior: motion ? 'smooth' : 'auto' });
  history.replaceState(null, '', a.getAttribute('href'));
}));

if (new URLSearchParams(location.search).has('debug')) window.world = world;
resize();
setMotion(motion);
root.classList.add('ready');
