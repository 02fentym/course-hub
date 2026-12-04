const green = ['#5cc84a', '#36a13c'], teal = ['#2fbf8f', '#168f72'];
const UNITS = [
  { name: 'Basics', land: 'Sunny Meadow', bloom: '#ff6f91', sky: '#a6dc4f', night: '#1f4a3a', patch: '#8fce3f', road: '#fff3cf', edge: '#d19a52',
    scenery: [['windmill'], ['tree', green], ['mushroom'], ['bush', green], ['sign']],
    lessons: ['Output', 'Variables', 'Input', 'Math Operations', 'Types and Casting', 'Judge-Style Programs'] },
  { name: 'Decisions', land: 'Forked Forest', bloom: '#ffe066', sky: '#3fae72', night: '#123a35', patch: '#35995f', road: '#f6dfa6', edge: '#9a6b3c',
    scenery: [['pine', teal], ['sign'], ['pine', ['#247f56', '#17603f']], ['mushroom'], ['tree', teal]],
    lessons: ['if and if-else', 'else-if Chains', 'Logical Operators', 'Nested ifs'] },
  { name: 'Loops', land: 'Roundabout Hills', bloom: '#fff3a0', sky: '#ffb45c', night: '#53303f', patch: '#f79f45', road: '#fff0d4', edge: '#c0653a',
    scenery: [['windmill'], ['mountain', ['#b9708a', '#955470']], ['tree', ['#ff7f5c', '#de5a43']], ['bush', ['#e8693f', '#c84e2e']]],
    lessons: ['while Loops', 'Counting and Totals', 'Input-Driven Loops', 'for Loops', 'Loop Patterns', 'Digits and Simulation', 'Nested Loops: Shapes', 'Nested Loops: Pairs'] },
  { name: 'Methods', land: 'Workshop Village', bloom: '#ffffff', sky: '#f58fb4', night: '#4a2650', patch: '#e97aa3', road: '#fff1f4', edge: '#ad4f7c',
    scenery: [['house', ['#6f5cf0', '#5240c9']], ['tree', ['#ffd1dd', '#f7a8c0']], ['house', ['#2fb4c9', '#1f8ea3']], ['lantern']],
    lessons: ['Methods and Parameters', 'Return Values', 'Helper Methods', 'Scope and Stack Traces'] },
  { name: 'Strings', land: 'Letter Lake', bloom: '#ffffff', sky: '#4cc3e8', night: '#123a66', patch: '#3db2db', road: '#fdf0c2', edge: '#b98a4a',
    scenery: [['boat'], ['bush', ['#62c96b', '#3fa653']], ['boat'], ['tree', green]],
    lessons: ['Looping over Strings', 'Cutting and Comparing', 'Characters', 'Parsing'] },
  { name: 'Arrays', land: 'Array Desert', bloom: '#ff7a59', sky: '#ffd778', night: '#4d3b4f', patch: '#f8c75c', road: '#fff7e0', edge: '#c98b34',
    scenery: [['pyramid'], ['cactus'], ['pyramid'], ['cactus'], ['sign']],
    lessons: ['Array Basics', 'Arrays and Loops', 'Array Patterns', 'Manipulating Arrays', 'split and Parallel Arrays', 'Sorting and Frequency', 'ArrayList Basics', 'ArrayList Problems'] },
  { name: '2D Arrays', land: 'Frozen Grid', bloom: '#ffffff', sky: '#bfe3fb', night: '#243a66', patch: '#acd6f6', road: '#ffffff', edge: '#6c9fd0',
    scenery: [['pine', ['#3d9d8c', '#2a7a6e'], true], ['snowman'], ['mountain', ['#8aa6d6', '#6a86bb']], ['crystal', ['#9fe8ff', '#5fbfe8']]],
    lessons: ['2D Array Basics', 'Traversing Grids', 'Searching Grids', 'Neighbours and Movement'] },
  { name: 'Files', land: 'Crystal Caves', bloom: '#6ff2d0', sky: '#8468c9', night: '#271c4f', patch: '#7658bd', road: '#e7dcff', edge: '#4b3490',
    scenery: [['crystal', ['#ff8fd8', '#d65ab4']], ['lantern'], ['crystal', ['#6ff2d0', '#35bfa3']], ['mushroom']],
    lessons: ['Exceptions', 'File Reading'] },
  { name: 'Game Programming', land: 'Star Station', bloom: '#ffe27a', sky: '#3c3a86', night: '#15143a', patch: '#46449a', road: '#cfd2ff', edge: '#7a6fe0',
    scenery: [['rocket'], ['planet'], ['crystal', ['#ffe27a', '#e8b53a']], ['planet']],
    lessons: ['Drawing to the Screen', 'Motion and Methods', 'Keyboard and Mouse', 'Rectangles and Collisions', 'Many Objects', 'Levels and Tile Maps', 'Saving Files', 'Game States', 'Images', 'Timing'] },
];

const art = ([name, colors, extra]) => sprite(name, colors ? [...colors, extra] : []);
const TOTAL = UNITS.reduce((n, u) => n + u.lessons.length, 0);
const KEY = 'coursehub-demo-2';
const START = { stars: [], night: matchMedia('(prefers-color-scheme: dark)').matches };
const PAGES = { 0: 'lesson.html' }; // lessons that have a screen so far
const $ = id => document.getElementById(id);
const world = $('world'), card = $('card');
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || structuredClone(START); } catch { return structuredClone(START); } };
let state = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('This browser blocked saving, so progress will reset when you leave.'); } };

// A lumpy island outline: left and right extremes stay level so the cliff meets them.
function blob(x, y, rx, ry, k) {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2, w = i % 5 ? .84 + rand(k * 19 + i) * .34 : 1; return [x + Math.cos(a) * rx * w, y + Math.sin(a) * ry * w]; });
  const half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return pts.reduce((d, p, i) => `${d}Q${p} ${half(p, pts[(i + 1) % 10])}`, `M${half(pts[9], pts[0])}`) + 'Z';
}

const STEP = 148, HEAD = 190, FOOT = 120;
// Deterministic jitter, so scenery stays put between renders.
const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function render() {
  const W = world.clientWidth, mid = W / 2, amp = Math.min(210, W * .27), narrow = W < 720;
  let index = 0, first = 0;
  const sections = UNITS.map((u, ui) => {
    const count = u.lessons.length + 1; // +1 for the unit chest
    const foot = ui ? FOOT : FOOT + 90; // room under lesson 1.1 for its labels
    const H = HEAD + foot + (count - 1) * STEP;
    const pts = Array.from({ length: count }, (_, i) => ({ x: mid + Math.sin((first + i) * 1.12) * amp, y: H - foot - i * STEP }));
    // The road enters and leaves each land at the centre so neighbouring lands join up.
    const all = [{ x: mid, y: H + 2 }, ...pts, { x: mid, y: -2 }];
    const d = all.slice(1).reduce((s, p, i) => { const a = all[i], m = (a.y + p.y) / 2; return `${s} C${a.x} ${m} ${p.x} ${m} ${p.x} ${p.y}`; }, `M${all[0].x} ${all[0].y}`);

    const nodes = u.lessons.map((title, i) => {
      const n = index++, p = pts[i], got = state.stars[n];
      const status = n < state.stars.length ? 'done' : n === state.stars.length ? 'current' : 'locked';
      const label = `${ui + 1}.${i + 1}`;
      const face = status === 'locked' ? '<svg viewBox="0 0 24 24" class="lock"><use href="#i-lock"/></svg>' : `<b>${label}</b>`;
      const stars = status === 'done' ? `<span class="node-stars">${[1, 2, 3].map(s => `<svg viewBox="0 0 24 24" class="${s > got ? 'empty' : ''}"><use href="#i-star"/></svg>`).join('')}</span>` : '';
      const pin = status === 'current' ? `<span class="pin">${sprite('bit')}</span><span class="here">Start here!</span>` : '';
      const side = p.x > mid ? 'left' : 'right';
      return `<button type="button" class="node ${status}" style="left:${p.x}px;top:${p.y}px" data-n="${n}" data-u="${ui}" data-i="${i}"
        aria-label="Lesson ${label}, ${title}. ${status === 'done' ? `Finished with ${got} of 3 stars` : status === 'current' ? 'Your current lesson' : 'Locked'}">
        <span class="disc">${face}</span>${stars}${pin}<span class="name ${side}">${title}</span></button>`;
    }).join('');

    const cp = pts[count - 1], open = state.stars.length >= index;
    const chest = `<button type="button" class="chest ${open ? 'open' : ''}" style="left:${cp.x}px;top:${cp.y}px" data-chest="${ui}" aria-label="Unit ${ui + 1} chest, ${open ? 'unlocked' : 'locked'}">${sprite('chest', [open])}</button>`;

    // Big landmarks sit opposite the road; small tufts fill the margins.
    let deco = '';
    pts.forEach((p, i) => {
      const k = first + i, entry = u.scenery[i % u.scenery.length];
      const size = (narrow ? 82 : 132) + rand(k) * (narrow ? 14 : 42);
      const left = p.x > mid;
      let x = left ? p.x - (narrow ? 150 : 270) - rand(k + 3) * 70 : p.x + (narrow ? 150 : 270) + rand(k + 3) * 70;
      x = Math.max(size / 2 - 12, Math.min(W - size / 2 + 12, x));
      if (Math.abs(x - p.x) > size / 2 + 55) deco += `<div class="prop" style="left:${x}px;top:${p.y - 10}px;width:${size}px">${art(entry)}</div>`;
      // Smaller pieces fill whatever margin the road leaves on either side.
      if (!narrow && W < 1000) [-1, 1].forEach((dir, s) => {
        const sz = 54 + rand(k * 7 + s) * 50, inner = mid + dir * (amp + 130), outer = dir < 0 ? 30 : W - 30;
        const fx = inner + (outer - inner) * rand(k * 13 + s), fy = p.y - 74 + rand(k + s * 9) * 30;
        const clearOfRoad = Math.abs(fx - mid) > amp + 90, clearOfProp = Math.abs(fx - x) > (size + sz) / 2;
        if (clearOfRoad && clearOfProp) deco += `<div class="prop" style="left:${fx}px;top:${fy}px;width:${sz}px">${art(u.scenery[(i + 1 + s * 2) % u.scenery.length])}</div>`;
      });
      // Flowers and pebbles along the verge.
      [0, 1, 2].forEach(t => {
        const dir = rand(k * 31 + t) > .5 ? 1 : -1, fx = p.x + dir * (72 + rand(k * 17 + t) * 70), fy = p.y - 40 - rand(k * 23 + t) * 80;
        if (fx > 10 && fx < W - 10) deco += `<div class="prop bit${t}" style="left:${fx}px;top:${fy}px;width:${22 + rand(k + t) * 16}px">${sprite('tuft', [u.bloom, u.patch])}</div>`;
      });
    });
    // Raised terraces in the margins give the ground height; each carries a small cluster.
    let hills = '';
    if (!narrow) for (let t = 0, y = 150; y < H - 60; t++, y += 190) [-1, 1].forEach((dir, side) => {
      const k = ui * 41 + t * 2 + side, room = mid - amp - 120;
      const rx = Math.min(210, Math.max(70, room * .42)) * (.75 + rand(k) * .5), ry = rx * .38;
      const x = dir < 0 ? rand(k + 5) * Math.max(10, room - rx) : W - rand(k + 5) * Math.max(10, room - rx);
      const yy = y + side * 95 + rand(k + 2) * 40;
      if (Math.abs(x - mid) - rx < amp + 70) return;
      const top = blob(x, yy, rx, ry, k), low = blob(x, yy + 22, rx, ry, k);
      hills += `<g class="terrace"><path class="cast" d="${blob(x, yy + 36, rx + 5, ry, k)}"/><path class="cliff" d="${low}"/><path class="cliff" d="M${x - rx * .97} ${yy}h${rx * 1.94}v22h${-rx * 1.94}Z"/><path class="top" d="${top}"/></g>`;
      [-.45, .4].forEach((off, c) => {
        const sz = 56 + rand(k * 3 + c) * 54, px = x + off * rx, py = yy - sz * .36 + c * 10;
        if (px > 0 && px < W) deco += `<div class="prop high" style="left:${px}px;top:${py}px;width:${sz}px">${art(u.scenery[(t + c + side) % u.scenery.length])}</div>`;
      });
    });
    const dots = Array.from({ length: Math.round(H * W / 26000) }, (_, i) => `<ellipse cx="${rand(ui * 99 + i) * W}" cy="${rand(ui * 57 + i * 3) * H}" rx="${14 + rand(i) * 46}" ry="${6 + rand(i + 1) * 14}"/>`).join('');
    const above = UNITS[ui + 1];
    let seam = '';
    if (above) {
      const n = Math.ceil(W / 150), step = W / n;
      const wave = Array.from({ length: n }, (_, i) => `q${-step / 2} ${i % 2 ? 58 : 18} ${-step} 0`).join('');
      seam = `<g class="seam" style="--day:${above.sky};--dark:${above.night};--edge:${above.edge}"><path class="drop" d="M0 -2H${W}V34${wave}Z" transform="translate(0 14)"/><path class="spill" d="M0 -2H${W}V34${wave}Z"/></g>`;
    }
    first += count;

    return `<section class="land" id="unit${ui}" data-u="${ui}" style="height:${H}px;--day:${u.sky};--dark:${u.night};--patch:${u.patch};--road:${u.road};--edge:${u.edge}">
      <svg class="ground" width="${W}" height="${H}" aria-hidden="true">${seam}<g class="patches">${dots}</g>${hills}
        <path class="road-shadow" d="${d}"/><path class="road-edge" d="${d}"/><path class="road" d="${d}"/><path class="road-dash" d="${d}"/></svg>
      ${deco}
      <div class="plaque"><h2>Unit ${ui + 1}: ${u.name}</h2><span>${u.land}</span></div>
      ${nodes}${chest}
    </section>`;
  });
  // Unit 1 sits at the bottom: students climb.
  world.innerHTML = sections.reverse().join('');
  const total = state.stars.reduce((a, b) => a + b, 0);
  $('stars').textContent = total;
  $('done').textContent = `${state.stars.length}/${TOTAL}`;
}

const current = () => world.querySelector('.node.current') || world.querySelector('[data-chest="8"]');
function jump(smooth = true) {
  const el = current(), y = el.getBoundingClientRect().top + scrollY - innerHeight * .56;
  scrollTo({ top: y, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
}

function banner() {
  const probe = innerHeight * .55;
  const el = [...world.children].find(s => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom > probe; });
  if (!el) return;
  const ui = +el.dataset.u, u = UNITS[ui];
  if ($('banner').dataset.u === String(ui)) return;
  $('banner').dataset.u = ui;
  $('bannerTitle').textContent = u.land;
  $('bannerSub').textContent = `Unit ${ui + 1}: ${u.name}`;
  $('bannerIcon').innerHTML = art(u.scenery[0]);
}

let toastTimer;
function toast(text) {
  $('toast').textContent = text; $('toast').classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3200);
}

let opener, selected;
function openCard(btn) {
  opener = btn;
  const n = +btn.dataset.n, u = UNITS[+btn.dataset.u], title = u.lessons[+btn.dataset.i];
  const done = n < state.stars.length, isCurrent = n === state.stars.length;
  selected = { n, isCurrent };
  $('cardTitle').textContent = `${+btn.dataset.u + 1}.${+btn.dataset.i + 1} ${title}`;
  $('cardText').textContent = done ? 'Finished. Play it again to collect all three stars.' : 'You are up to this lesson. Finish it to unlock the next one.';
  $('cardStars').innerHTML = [1, 2, 3].map(s => `<svg viewBox="0 0 24 24" class="${done && s <= state.stars[n] ? '' : 'empty'}"><use href="#i-star"/></svg>`).join('');
  $('primary').textContent = done ? 'Replay lesson' : 'Start lesson';
  $('simulate').hidden = !isCurrent;
  $('simulate').textContent = 'Demo: mark as finished';
  card.hidden = false; $('primary').focus();
}
function closeCard() { if (card.hidden) return; card.hidden = true; opener?.isConnected && opener.focus({ preventScroll: true }); }

world.addEventListener('click', e => {
  const node = e.target.closest('.node'), chest = e.target.closest('.chest');
  if (node) {
    if (node.classList.contains('locked')) {
      closeCard(); node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake');
      toast('Locked. Finish your current lesson first.');
    } else openCard(node);
  } else if (chest) toast(chest.classList.contains('open') ? 'Unit complete! Chest unlocked.' : `Finish every lesson in Unit ${+chest.dataset.chest + 1} to open this chest.`);
  else closeCard();
});
$('primary').onclick = () => {
  if (PAGES[selected.n]) location.href = PAGES[selected.n];
  else toast('Only lesson 1.1 is built so far.');
};
$('simulate').onclick = () => {
  if (!selected.isCurrent) return;
  state.stars.push(3); save(); card.hidden = true; render();
  world.querySelector(`[data-n="${selected.n}"]`).classList.add('burst');
  setTimeout(() => { jump(); current().focus({ preventScroll: true }); }, 700);
  toast('Three stars! Next lesson unlocked.');
};
$('close').onclick = closeCard;
addEventListener('keydown', e => e.key === 'Escape' && closeCard());
$('jump').onclick = $('banner').onclick = () => { closeCard(); jump(); };
$('reset').onclick = () => {
  if (!confirm('Erase the demo progress and your lesson code in this browser?')) return;
  try { localStorage.removeItem('coursehub-lesson-1.1'); } catch {}
  state = { ...structuredClone(START), night: state.night }; save(); closeCard(); render(); jump();
};

function theme() {
  document.documentElement.classList.toggle('night', state.night);
  $('theme').setAttribute('aria-pressed', state.night);
  $('themeIcon').setAttribute('href', state.night ? '#i-sun' : '#i-moon');
}
$('theme').onclick = () => { state.night = !state.night; save(); theme(); };

let width = 0, resizeTimer;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (world.clientWidth !== width) { width = world.clientWidth; render(); jump(false); } }, 150); });
addEventListener('scroll', banner, { passive: true });
theme(); render(); width = world.clientWidth;
history.scrollRestoration = 'manual';
jump(false); banner();
if (location.hash === '#finished') { history.replaceState(null, '', location.pathname); toast(`Lesson finished with ${state.stars[0]} of 3 stars!`); world.querySelector('[data-n="0"]')?.classList.add('burst'); }
// Returning with the browser's Back button must show the newest progress.
addEventListener('pageshow', e => { if (e.persisted) { state = load(); theme(); render(); jump(false); } });
document.fonts.ready.then(() => { jump(false); banner(); });
