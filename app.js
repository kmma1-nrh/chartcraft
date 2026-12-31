{
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const main = $('#main'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const usd = (x, d = 0) => (x < 0 ? '−$' : '$') + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const sgnR = r => (r >= .05 ? '+' : r <= -.05 ? '−' : '') + Math.abs(r).toFixed(1) + 'R';
const low = s => s === 'FOMO' ? s : s.toLowerCase();
const terms = h => h.replace(/\{\{(\w+)\|([^}]+)\}\}/g, (_, k, t) => `<button type="button" class="term" data-t="${k}">${t}</button>`);
const T = (k, t) => terms(`{{${k}|${t}}}`);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const field = (id, label, val, attrs = '') => `<label class="f"><span>${label}</span><input id="${id}" type="number" inputmode="decimal" value="${val}" ${attrs}></label>`;
const pick = (id, label, list, val) => `<label class="f"><span>${label}</span><select id="${id}">${list.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${v}" ${v === val ? 'selected' : ''}>${t}</option>`; }).join('')}</select></label>`;
const num = id => parseFloat($('#' + id).value);

// ---------- saved state ----------
const KEY = 'chartcraft-v1';
let S = { done: {}, tried: {}, mem: {}, drills: {}, setups: { n: 0, good: 0 }, journal: [], gone: [], tests: [], plan: { at: 0, mine: {} }, weeks: {}, teach: { at: 0, seat: -1, topics: {} }, resetAt: 0, ui: {} };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* storage blocked: runs without saving */ }
let cloud = null, where = 'Saved only on this device.', queue = Promise.resolve(), timer;
const local = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { where = 'Your browser is blocking storage, so progress will not be kept.'; } };
const send = fn => { if (cloud) queue = queue.then(fn).catch(() => { where = 'Saved in this browser. Your account could not be reached.'; nav(); }); };
const progress = () => ({ done: S.done, tried: S.tried, mem: S.mem, drills: S.drills, setups: S.setups, tests: S.tests, plan: S.plan, weeks: S.weeks, teach: S.teach, resetAt: S.resetAt });
function save() { local(); if (cloud) { clearTimeout(timer); timer = setTimeout(() => send(() => cloud.doc.set(progress())), 800); } }
function saveEntry(e) { e.synced = false; local(); send(async () => { const { synced, ...d } = e; await cloud.list.doc(e.id).set(d); e.synced = true; local(); }); }
function dropEntry(e) { S.journal = S.journal.filter(x => x !== e); S.gone.push(e.id); local(); send(async () => { await cloud.list.doc(e.id).delete(); S.gone = S.gone.filter(x => x !== e.id); local(); }); }
// On claude.ai, keep a private copy in the viewer's account so progress follows them between devices.
function absorb(r) {
  // Test scores, challenges and trading rules are kept through a reset, like the journal.
  S.weeks = R.weeks(r?.weeks, S.weeks, E.week(today()));
  if (r?.teach?.at > S.teach.at) S.teach = { ...r.teach, topics: { ...r.teach.topics } };
  if (r?.tests) S.tests = [...S.tests, ...r.tests.filter(x => !S.tests.some(y => y.at === x.at))].sort((a, b) => a.at - b.at);
  if (r?.plan?.at > S.plan.at) S.plan = { at: r.plan.at, mine: { ...r.plan.mine } };
  if (r && r.resetAt > S.resetAt) Object.assign(S, { done: { ...r.done }, tried: { ...r.tried }, mem: { ...r.mem }, drills: { ...r.drills }, setups: { ...r.setups }, resetAt: r.resetAt });
  else if (r && r.resetAt === S.resetAt) { S.done = { ...r.done, ...S.done }; S.tried = { ...r.tried, ...S.tried }; S.mem = R.merge(r.mem, S.mem); for (const k in r.drills) S.drills[k] = Math.max(r.drills[k], S.drills[k] || 0); if (r.setups?.n > S.setups.n) S.setups = { ...r.setups }; }
}
async function connect() {
  if (!self.claude?.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = user && await user.id();
    if (!db || !id) return;
    const doc = db.doc(`data/users/${id}/progress`), list = db.collection(`data/users/${id}/lists/journal`);
    const [p, j] = await Promise.all([doc.get(), list.get()]);
    if (p.metadata?.fromCache || j.metadata?.fromCache) return;
    absorb(p.exists ? p.data() : null);
    const gone = new Set(S.gone), mine = S.journal.filter(e => !e.synced);
    cloud = { doc, list };
    const ids = new Set(mine.map(e => e.id));
    S.journal = [...j.docs.filter(d => !gone.has(d.id) && !ids.has(d.id)).map(d => ({ ...d.data(), id: d.id, synced: true })), ...mine].sort((a, b) => b.at - a.at);
    mine.forEach(saveEntry);
    S.gone.slice().forEach(g => send(async () => { await list.doc(g).delete(); S.gone = S.gone.filter(x => x !== g); local(); }));
    where = 'Saved privately to your Claude account.';
    save(); nav();
    if (['', 'home', 'today', 'journal', 'weak', 'ready'].includes(location.hash.slice(1)) || (['#review', '#test', '#week'].includes(location.hash) && !reviewing)) route();
    else $$('[data-w=plan]').forEach(W.plan);
  } catch { /* keep using this browser's copy */ }
}

// ---------- shared UI ----------
const tip = $('#tip');
function showTerm(b) {
  const [n, d] = TERMS[b.dataset.t];
  tip.innerHTML = `<b>${n}</b>${d}`; tip.hidden = false; b.setAttribute('aria-describedby', 'tip');
  const r = b.getBoundingClientRect(), h = tip.offsetHeight, up = r.bottom + h + 12 > innerHeight && r.top > h + 70;
  tip.style.left = Math.max(12, Math.min(innerWidth - tip.offsetWidth - 12, r.left)) + 'px';
  tip.style.top = scrollY + (up ? r.top - h - 8 : r.bottom + 8) + 'px';
}
const hideTerm = () => { tip.hidden = true; };
document.addEventListener('pointerover', e => { const b = e.target.closest('.term'); if (b) showTerm(b); else if (e.pointerType === 'mouse') hideTerm(); });
document.addEventListener('focusin', e => { e.target.matches('.term') ? showTerm(e.target) : hideTerm(); });
document.addEventListener('click', e => { const b = e.target.closest('.term'); if (b) showTerm(b); else hideTerm(); });
let toastT;
function toast(text, act, fn) {
  const el = $('#toast'); el.innerHTML = `<span>${esc(text)}</span>${act ? `<button type="button" class="link">${act}</button>` : ''}`; el.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 7000);
  if (act) $('button', el).onclick = () => { el.hidden = true; fn(); };
}
const tick = on => `<svg class="tick ${on ? 'on' : ''}" viewBox="0 0 20 20" role="img" aria-label="${on ? 'Done' : 'Not done'}"><path d="M5 10.5l3.4 3.4L15 7"/></svg>`;
const count = m => m.lessons.filter(l => S.done[l.id]).length;
const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
const ready = () => R.set(S.mem, S.done, today()).list.length;
let reviewing = false; // true once an answer is given or a test chart is open, so a late sync does not restart it
const nextLesson = () => LESSONS.find(l => !S.done[l.id]);
// Today's three steps. The review ticks itself off; a chart or lesson finished today is noted on this device.
const did = k => { if (S.ui.day?.d !== today()) S.ui.day = { d: today() }; S.ui.day[k] = 1; };
function steps() {
  const t = S.ui.day?.d === today() ? S.ui.day : {}, n = nextLesson(), due = ready(), known = Object.keys(S.mem).length > 0;
  const lesson = { t: t.lesson ? 'One lesson' : n ? `Next lesson: ${n.t}` : 'Every lesson finished', s: t.lesson ? 'Finished today.' : n ? n.lead : 'Reviews and charts keep them fresh.', go: n && '#lesson-' + n.id, ok: !!t.lesson || !n };
  const plan = { t: 'One real chart', s: 'Plan it, get your plan graded, then see the ending.', go: '#setups', ok: !!t.chart };
  // Someone brand new has nothing to review, and should not meet a real chart before the first lesson.
  return known || due ? [{ t: 'Daily review', s: due ? `${due} quick ${due === 1 ? 'question' : 'questions'} from memory.` : 'Nothing left for today.', go: '#review', ok: !due }, plan, lesson] : [lesson, plan];
}
const onward = () => { const s = steps(); return `<a class="btn" href="#today">Today: ${s.filter(x => x.ok).length} of ${s.length} done</a>`; };
// On the website version: how to install it. An iPhone keeps the installed app's progress apart from Safari's, so install first.
const install = () => self.PWA && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone ? `<details class="words"><summary>Use ChartCraft without internet</summary><p>Put it on your home screen <b>before you start</b>, and always open it from there. On an iPhone, the icon and Safari keep separate progress.</p><ul><li><b>iPhone:</b> open this page in Safari, tap Share, then Add to Home Screen. If you see Open as Web App, turn it on.</li><li><b>Android:</b> open this page in Chrome, open the menu with three dots, then choose Add to Home screen or Install app.</li></ul><p>Open it once while you are online. After that it works offline.</p></details>` : '';

function nav() {
  const here = location.hash.slice(1) || 'home', cur = LESSONS.find(l => l.id === here.slice(7) && here.startsWith('lesson-')), total = LESSONS.filter(l => S.done[l.id]).length, due = ready();
  const open = $$('#side details').filter(d => d.open).map(d => d.dataset.m), first = !$('#side details');
  $('#side').innerHTML = MODULES.map((m, i) => `<details data-m="${m.id}" ${open.includes(m.id) || cur?.m === m || (first && !cur && nextLesson()?.m === m) ? 'open' : ''}><summary>${i + 1}. ${m.t}<span>${count(m)} of ${m.lessons.length}</span></summary><ul>${m.lessons.map(l => `<li><a href="#lesson-${l.id}" ${cur === l ? 'aria-current="page"' : ''}>${tick(S.done[l.id])}${l.t}</a></li>`).join('')}</ul></details>`).join('')
    + `<h2>Practice tools</h2><ul>${LABS.map(([id, t]) => `<li><a href="#${id}" ${here === id || here.startsWith(id + '-') ? 'aria-current="page"' : ''}>${t}${id === 'review' && due ? ` (${due})` : ''}</a></li>`).join('')}</ul><p class="saved">${where}</p>`;
  // Progress drawn as a chart: one candle per lesson, filled in when its check is passed.
  $('#strip').innerHTML = `<svg viewBox="0 0 ${LESSONS.length * 11} 40" aria-hidden="true">${LESSONS.map((l, i) => { const y = 27 - i * 21 / LESSONS.length + [0, 3, -2][i % 3], h = 7 + i % 4, x = i * 11 + 5.5; return `<g class="pc ${S.done[l.id] ? 'on' : ''}"><line x1="${x}" x2="${x}" y1="${y - 4}" y2="${y + h + 3}"/><rect x="${x - 3}" y="${y}" width="6" height="${h}"/></g>`; }).join('')}</svg><span>${total} of ${LESSONS.length} lessons</span>`;
}
const menu = $('#menu'), side = $('#side');
const toggle = on => { side.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); };
menu.onclick = () => toggle(!side.classList.contains('open'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') { hideTerm(); if (side.classList.contains('open')) { toggle(false); menu.focus(); } } });
document.addEventListener('click', e => { if (side.classList.contains('open') && !e.target.closest('#side,#menu')) toggle(false); });
$('#skip').onclick = e => { e.preventDefault(); main.focus(); };

// One question, one try. Options are shuffled each time. Calls done(ok) after showing the answer.
function ask(el, q, done) {
  el.innerHTML = `<fieldset><legend>${q.q}</legend>${(q.keep ? x => x : R.shuffle)(q.a.map((a, j) => [a, j])).map(([a, j]) => `<button type="button" data-j="${j}">${a}</button>`).join('')}<p class="why" aria-live="polite"></p></fieldset>`;
  $$('button', el).forEach(b => { b.onclick = () => {
    const ok = +b.dataset.j === q.c;
    $$('button', el).forEach(x => { x.disabled = true; if (+x.dataset.j === q.c) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    $('.why', el).textContent = (ok ? 'Correct. ' : `Not this time. The answer is “${q.a[q.c]}”. ${q.note?.[+b.dataset.j] || ''}`) + q.why;
    done(ok);
  }; });
}
const COIN = { BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', BNB: 'BNB', PAXG: 'PAX Gold, a token backed by gold,' };
const defs = (keys, title) => keys.length ? `<details class="words"><summary>${title}</summary><dl class="gloss">${keys.map(k => `<dt>${TERMS[k][0]}</dt><dd>${TERMS[k][1]}</dd>`).join('')}</dl></details>` : '';
const share = list => `<div class="bars wide">${list.map(([t, right, n]) => `<div><span>${t}</span><i style="width:${right / n * 100}%"></i><span>${right} of ${n}</span></div>`).join('')}</div>`;
const mark = (id, ok) => { S.mem[id] = R.next(S.mem[id], ok, today()); save(); nav(); };

// ---------- pieces used inside lessons and labs ----------
let off = []; // cleanup for the current view
const chart = (el, o) => { const c = Chart(el, o); off.push(c.stop); return c; };
const W = {};

W.builder = (el, ctx = el.dataset.mode === 'context') => {
  const P = { 'Up candle': [48, 53, 47, 52], 'Down candle': [52, 53, 47, 48], Hammer: [51, 52.2, 46, 52], 'Shooting star': [49, 54, 47.8, 48], Doji: [50, 53, 47, 50.1], 'Strong up': [47, 53.1, 46.9, 53] };
  let [o, h, l, c] = ctx ? P.Hammer : P['Up candle'], place = 'low', vol = 'high';
  const keys = ['Open', 'High', 'Low', 'Close'], id = ctx ? 'cx' : 'cb';
  el.innerHTML = `<div class="row">${Object.keys(P).map(k => `<button type="button" data-p="${k}">${k}</button>`).join('')}</div><div class="build"><svg viewBox="0 0 280 320" role="img" aria-label="Your candle"></svg><div>
    <div ${ctx ? 'hidden' : ''}>${keys.map((k, i) => `<label class="sl"><span>${k}</span><input type="range" id="${id}${i}" min="45" max="55" step="0.1"><output></output></label>`).join('')}</div>
    <div class="fields" ${ctx ? '' : 'hidden'}>${pick(id + 'p', 'Where it formed', [['low', 'At support, after a fall'], ['mid', 'Middle of a range'], ['high', 'At resistance, after a rise']], place)}${pick(id + 'v', 'Volume', [['high', 'Well above normal'], ['low', 'Well below normal']], vol)}</div>
    <div class="out" aria-live="polite"></div></div></div>`;
  const out = $('.out', el), sl = $$('input[type=range]', el);
  function meaning(k) {
    const weak = vol === 'low' ? ' Few people traded, so give it little weight.' : ' Heavy volume adds weight.';
    if (place === 'mid') return 'In the middle of a range, this shape says very little. No level is being tested.' + (vol === 'low' ? ' Low volume makes it weaker still.' : ' Heavy volume is worth noting, but wait until price reaches a level.');
    const low = place === 'low';
    if (k === 'hammer') return (low ? 'Sellers tried to break support and failed. This is where a hammer matters.' : 'After a rise, this shows sellers testing the market near a ceiling. It is a warning, not a buy signal.') + weak;
    if (k === 'star') return (low ? 'Buyers tried to lift price off support and could not hold it. Support may be weakening.' : 'Buyers tried to break resistance and failed. This is where a shooting star matters.') + weak;
    if (k === 'doji') return 'The move stalled at a level. Wait for the next candle to show who takes over.' + weak;
    const up = c > o;
    if (low) return (up ? 'Buyers defended the level firmly.' : 'Sellers are pressing into support. Watch whether it closes below.') + weak;
    return (up ? 'Buyers are pressing into resistance. Watch whether it closes above.' : 'Sellers defended the ceiling firmly.') + weak;
  }
  function draw() {
    const Y = p => 20 + (55 - p) * 28, r = E.read({ o, h, l, c }), up = c >= o, top = Math.max(o, c), bot = Math.min(o, c);
    const ys = [['High', h], [up ? 'Close' : 'Open', top], [up ? 'Open' : 'Close', bot], ['Low', l]].map(([n, p]) => [n, p, Y(p)]);
    let last = -20; ys.forEach(y => { y[3] = last = Math.max(y[2], last + 18); });
    for (let i = 3, m = 312; i >= 0; i--, m -= 18) ys[i][3] = Math.min(ys[i][3], m);
    const side = (a, b, t) => Y(b) - Y(a) > 14 ? `<text class="lab" x="62" y="${(Y(a) + Y(b)) / 2 + 5}" text-anchor="end">${t}</text>` : '';
    $('.build svg', el).innerHTML = `<g class="${up ? 'up' : 'dn'}"><line x1="110" x2="110" y1="${Y(h)}" y2="${Y(l)}" style="stroke-width:4"/><rect x="76" width="68" y="${Y(top)}" height="${Math.max(3, Y(bot) - Y(top))}"/></g>${side(h, top, 'Wick')}${side(top, bot, 'Body')}${side(bot, l, 'Wick')}${ys.map(([n, p, y, ty]) => `<path d="M150 ${y}L172 ${ty}" stroke="var(--mute)" fill="none"/><text class="lab" x="178" y="${ty + 5}">${n} ${f2(p)}</text>`).join('')}`;
    [o, h, l, c].forEach((v, i) => { sl[i].value = v; sl[i].nextElementSibling.textContent = f2(v); });
    out.innerHTML = `<h3>${r.name}</h3>` + (ctx ? `<p>${meaning({ 'Dragonfly doji': 'hammer', 'Gravestone doji': 'star' }[r.name] || r.key)}</p>` : `<p>${r.words}</p><dl style="max-width:260px"><dt>Direction</dt><dd>${{ up: 'Bullish (up)', down: 'Bearish (down)', flat: 'Flat' }[r.dir]}</dd><dt>Body</dt><dd>${f2(r.body)}</dd><dt>Upper wick</dt><dd>${f2(r.up)}</dd><dt>Lower wick</dt><dd>${f2(r.lo)}</dd><dt>Body share of range</dt><dd>${Math.round(r.pct * 100)}%</dd></dl>`);
  }
  sl.forEach((s, i) => s.addEventListener('input', () => {
    const v = +s.value;
    if (i === 0) o = v; if (i === 3) c = v; if (i === 1) { h = v; o = Math.min(o, h); c = Math.min(c, h); l = Math.min(l, h); } if (i === 2) { l = v; o = Math.max(o, l); c = Math.max(c, l); h = Math.max(h, l); }
    h = Math.max(h, o, c); l = Math.min(l, o, c); draw();
  }));
  $$('[data-p]', el).forEach(b => { b.onclick = () => { [o, h, l, c] = P[b.dataset.p]; draw(); }; });
  $(`#${id}p`).onchange = e => { place = e.target.value; draw(); }; $(`#${id}v`).onchange = e => { vol = e.target.value; draw(); };
  draw();
};

const ictChart = (box, key, a, label) => { const s = CH[key], b = E.build(s.start, s.segs, s.seed); return chart(box, { c: b.c, h: 260, tools: ['levels'], time: timer2(s), label, ...a(b.tags) }); };
// Axis labels for example charts that do not start at 9:30, or that contain a market closure.
const timer2 = s => s.gap ? i => i < s.gap ? s.days[0] + clock(i, 1020 - s.gap * 5) : s.days[1] + clock(i - s.gap, 1080) : i => clock(i, s.t0, s.step);
W.ict = el => {
  const list = ICT.filter(x => !el.dataset.set || x.set === el.dataset.set);
  el.innerHTML = `<div class="row">${list.map((x, i) => `<button type="button" data-i="${i}">${x.n}</button>`).join('')}</div><div class="cap" style="margin-top:20px" aria-live="polite"></div><div class="c1"></div><div class="c2"></div>`;
  let live = [];
  const show = i => {
    const x = list[i]; live.forEach(c => c.stop()); $('.c1', el).innerHTML = $('.c2', el).innerHTML = '';
    $$('[data-i]', el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i));
    $('.cap', el).innerHTML = `<h3>${x.n}</h3><p>${x.d}</p>`;
    live = [ictChart($('.c1', el), x.ch, x.a, `Example of ${x.n}`)];
    if (x.ch2) live.push(ictChart($('.c2', el), x.ch2, x.a2, `Second market for ${x.n}`));
  };
  $$('[data-i]', el).forEach(b => { b.onclick = () => show(+b.dataset.i); });
  show(0);
};

const simple = (el, segs, start, seed, o, cap) => { const d = document.createElement('div'); el.append(d); chart(d, { c: E.build(start, segs, seed).c, h: 230, label: cap, ...o }); el.insertAdjacentHTML('beforeend', `<p style="margin:12px 0 0">${cap}</p>`); };
W.structure = el => simple(el, [{ n: 8, to: 50, w: .1 }, { n: 5, to: 49, w: .1 }, { n: 8, to: 51.3, w: .1 }, { n: 5, to: 50.2, w: .1 }, { n: 8, to: 52.6, w: .1 }, { n: 5, to: 51.5, w: .1 }, { n: 5, to: 53, w: .1 }], 48, 3, { marks: [{ i: 7, t: 'High' }, { i: 12, t: 'Higher low' }, { i: 20, t: 'Higher high' }, { i: 25, t: 'Higher low' }, { i: 33, t: 'Higher high' }, { i: 38, t: 'Higher low' }] }, 'An uptrend: each turning point is higher than the last one of its kind.');
W.vwap = el => simple(el, [{ n: 10, to: 51.4, v: 1.8 }, { n: 14, to: 50.6, v: .6 }, { n: 12, to: 52, v: 1.3 }, { n: 10, to: 51.7, v: .6 }], 50, 8, { tools: ['volume', 'vwap'] }, 'The violet line is VWAP. It moves most early in the day, when it has little history, and on tall volume bars.');
W.chop = el => { simple(el, [{ n: 26, to: 53, v: 1.4, w: .1 }, { n: 6, to: 52.8, v: .5, w: .35 }, { n: 7, to: 53.2, v: .4, w: .4 }, { n: 7, to: 52.8, v: .35, w: .4 }, { n: 7, to: 53.1, v: .35, w: .4 }], 49, 6, { tools: ['volume'], zones: [{ lo: 52.3, hi: 53.7, t: '', cls: '' }] }, 'Left: a clean move with volume. Right: overlapping candles, wicks both ways and fading volume. Pick any stop inside the shaded area and noise will reach it.'); };

W.streak = el => {
  el.innerHTML = `<label class="f"><span>Losing trades in a row: <b id="skn"></b></span><input type="range" id="streak" min="1" max="20" value="10"></label><div class="bars"></div><p style="margin:0">What is left of the account if you risk that share of it each time.</p>`;
  const draw = () => { const n = +$('#streak').value; $('#skn').textContent = n; $('.bars', el).innerHTML = [1, 2, 5, 10].map(p => { const x = E.afterLosses(p, n) * 100; return `<div><span>Risk ${p}%</span><i style="width:${x}%"></i><span>${x.toFixed(0)}% left</span></div>`; }).join(''); };
  $('#streak').oninput = draw; draw();
};
W.grid = el => { el.innerHTML = `<div class="scroll"><table><thead><tr><th></th><th>Made money</th><th>Lost money</th></tr></thead><tbody><tr><td><b>Followed the plan</b></td><td>Good trade. Repeat it.</td><td>Good trade. A normal cost.</td></tr><tr><td><b>Broke the plan</b></td><td>Dangerous. Luck rewarded a bad habit.</td><td>Useful. Find the rule you broke.</td></tr></tbody></table></div>`; };
W.margin = el => {
  el.innerHTML = `<h3>Margin excess, live</h3><div class="fields">${field('mgE', 'Your money ($)', 5000, 'min="0" step="500"')}${field('mgS', 'Shares held', 400, 'min="0" step="50"')}</div><label class="f"><span>Share price, bought at $40.00: <b id="mgPv"></b></span><input type="range" id="mgP" min="30" max="45" step="0.1" value="40"></label><div class="stats"></div><p id="mgT" style="margin:0" aria-live="polite"></p>`;
  const draw = () => {
    const equity = num('mgE') || 0, shares = num('mgS') || 0, price = num('mgP'), eq = equity + shares * (price - 40), need = shares * price * .25, ex = E.marginExcess({ equity, shares, entry: 40, price });
    $('#mgPv').textContent = usd(price, 2);
    $('.stats', el).innerHTML = `<div><b>${usd(shares * price)}</b>position value</div><div><b>${usd(eq)}</b>your equity now</div><div><b>${usd(need)}</b>required at 25%</div><div><b>${usd(ex)}</b>${ex >= 0 ? 'margin excess' : 'short of the requirement'}</div>`;
    $('#mgT').textContent = ex > 0 ? `You have room for roughly ${usd(ex / .25)} more in stock before the requirement catches up. Using all of it leaves no cushion.` : 'No excess is left. Buying more now would create a deficit, and your broker may act on the position you already have.';
  };
  $$('input', el).forEach(i => { i.oninput = draw; }); draw();
  el.insertAdjacentHTML('beforeend', `<p class="src" style="margin:10px 0 0">Simplified: uses the standard 25% ${T('maintenance', 'maintenance margin')} for stocks you own. Brokers often ask for more, and buying power limits also apply.</p>`);
};
W.book = el => {
  const r = E.rng(Date.now() % 1e6), fresh = d => { let p = d > 0 ? 50.02 : 50; return [0, 1, 2, 3, 4, 5].map(i => { const x = [E.cents(p), Math.round((2 + r() * 7 + i * 2)) * 100]; p += d * (.01 + Math.floor(r() * 3) * .01 * (i > 1 ? 2 : 1)); return x; }); };
  let asks = fresh(1), bids = fresh(-1), hit = [], tape = [], msg = 'Choose a size, then send a market order.';
  bids[3][1] = 9000;
  el.innerHTML = `<div class="book"><div><h3>Order book</h3><div class="bkl"></div></div><div><h3>${T('tape', 'Time and sales')}</h3><ul class="tape"></ul></div></div><label class="f" style="margin-top:14px"><span>Your order: <b id="bkn"></b></span><input type="range" id="bkq" min="100" max="5000" step="100" value="1500"></label><div class="row"><button type="button" data-a="buy" class="go">Buy at market</button><button type="button" data-a="sell">Sell at market</button><button type="button" data-a="wait">Let others trade</button><button type="button" data-a="pull">Cancel the big bid</button></div><p class="bkm" style="margin:0" aria-live="polite"></p>`;
  const print = (p, s, b) => { tape = [[p, s, b], ...tape].slice(0, 9); };
  const others = () => { for (let i = 0; i < 4; i++) { const b = r() < .5, p = (b ? asks : bids)[0][0]; print(p, Math.ceil(r() * 6) * 100, b); } };
  const draw = () => {
    const mx = Math.max(...asks.concat(bids).map(x => x[1])), row = ([p, s], k) => `<div class="bk ${hit.some(h => h[0] === p) ? 'hit' : ''}"><i style="width:${s / mx * 100}%;background:var(--${k})"></i><span>${f2(p)}</span><span>${s.toLocaleString('en-US')}</span></div>`;
    $('.bkl', el).innerHTML = `<p class="src" style="margin:0 0 4px">Sellers waiting (asks)</p>${asks.slice().reverse().map(x => row(x, 'down')).join('')}<p class="src" style="margin:8px 0 4px">Spread ${f2(asks[0][0] - bids[0][0])}. Buyers waiting (bids)</p>${bids.map(x => row(x, 'up')).join('')}`;
    $('.tape', el).innerHTML = tape.map(([p, s, b]) => `<li><span>${f2(p)}</span><span>${s.toLocaleString('en-US')}</span><span>${b ? 'at ask, buyer' : 'at bid, seller'}</span></li>`).join('');
    $('.bkm', el).textContent = msg; $('#bkn').textContent = (+$('#bkq').value).toLocaleString('en-US') + ' shares';
  };
  $('#bkq').oninput = draw;
  $$('[data-a]', el).forEach(b => { b.onclick = () => {
    const a = b.dataset.a; hit = [];
    if (a === 'wait') { others(); msg = 'New trades appear on the tape. Notice whether most happen at the ask or at the bid.'; }
    else if (a === 'pull') { const big = bids.reduce((m, x) => x[1] > m[1] ? x : m); msg = `${big[1].toLocaleString('en-US')} shares at ${f2(big[0])} just vanished. No trade happened. Anyone relying on that “support” is on their own.`; bids = bids.filter(x => x !== big); if (bids.length < 3) bids = fresh(-1); }
    else {
      asks = fresh(1); if (a === 'sell') bids = fresh(-1);
      const q = +$('#bkq').value, side = a === 'buy' ? asks : bids, w = E.walkBook(side, q); hit = w.used;
      w.used.forEach(([p, s]) => print(p, s, a === 'buy'));
      const slip = Math.abs(w.avg - side[0][0]);
      msg = `${w.filled.toLocaleString('en-US')} shares filled across ${w.used.length} price${w.used.length > 1 ? 's' : ''} (outlined). Average ${w.avg.toFixed(3)}, which is ${(slip * 100).toFixed(1)} cents per share worse than the best price. That is slippage of ${usd(slip * w.filled, 2)}.${w.filled < q ? ' The visible book ran out before your order was done.' : ''}`;
    }
    draw();
  }; });
  others(); others(); draw();
};
const STOCKS = [['BRKT', 12.4, 5.2, .02, 18], ['LUMA', 48.1, 3.1, .02, 95], ['QUILL', 3.2, 8.4, .11, 6], ['NORD', 87.5, 1.1, .03, 410], ['PYLN', 24.9, 2.4, .04, 52], ['TARN', 6.8, 1.6, .09, 30], ['VELO', 61.3, 4.0, .05, 120], ['OKRA', 1.4, 12.5, .06, 3], ['HELM', 33.0, .8, .02, 260], ['ZEST', 18.7, 2.9, .18, 14]];
W.scanner = (el, choose) => {
  el.innerHTML = `<h3>Scanner</h3><div class="fields"><label class="f"><span>Relative volume at least <b id="sc1v"></b></span><input type="range" id="sc1" min="0" max="6" step="0.5" value="2"></label><label class="f"><span>Spread at most <b id="sc2v"></b></span><input type="range" id="sc2" min="0.1" max="5" step="0.1" value="0.5"></label><label class="f"><span>Price at least <b id="sc3v"></b></span><input type="range" id="sc3" min="1" max="60" step="1" value="5"></label></div><div class="scroll"><table><thead><tr><th>Stock</th><th class="n">Price</th><th class="n">Rel. volume</th><th class="n">Spread</th><th class="n">${T('float', 'Float')}</th></tr></thead><tbody></tbody></table></div><p class="src" style="margin:0"></p>`;
  const draw = () => {
    const [v, s, p] = ['sc1', 'sc2', 'sc3'].map(num); $('#sc1v').textContent = v + '×'; $('#sc2v').textContent = s + '%'; $('#sc3v').textContent = usd(p);
    const hit = STOCKS.filter(x => x[2] >= v && x[3] / x[1] * 100 <= s && x[1] >= p).sort((a, b) => b[2] - a[2]);
    $('tbody', el).innerHTML = hit.map(x => `<tr><td>${choose ? `<button type="button" class="link" data-s="${x[0]}">${x[0]}</button>` : x[0]}</td><td class="n">${f2(x[1])}</td><td class="n">${x[2].toFixed(1)}×</td><td class="n">${(x[3] / x[1] * 100).toFixed(2)}%</td><td class="n">${x[4]}M</td></tr>`).join('') || '<tr><td colspan="5">No matches. Loosen a filter.</td></tr>';
    $('.src', el).textContent = `${hit.length} of ${STOCKS.length} made-up stocks match.${choose ? ' Choose one to open its chart.' : ''}`;
    $$('[data-s]', el).forEach(b => { b.onclick = () => choose(b.dataset.s); });
  };
  $$('input', el).forEach(i => { i.oninput = draw; }); draw();
};
W.frames = el => {
  el.innerHTML = '<div class="row"></div><div class="ch"></div><p class="cap" style="margin:12px 0 0" aria-live="polite"></p>';
  const c = E.build(48, [{ n: 18, to: 51 }, { n: 12, to: 50 }, { n: 18, to: 52.6 }, { n: 12, to: 51.4 }, { n: 18, to: 53.6 }], 12).c, ch = chart($('.ch', el), { c, h: 240, label: 'The same session on three timeframes' });
  const show = n => { $$('[data-n]', el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n)); ch.set({ c: E.agg(c, n), time: i => clock(i, 570, n * 5) }); $('.cap', el).textContent = { 1: '78 candles. Each fall looks like the trend may be over.', 3: '26 candles. The falls look like pauses between pushes up.', 6: '13 candles. One rise with small dips. You see the direction, but not the exact turn.' }[n]; };
  $('.row', el).innerHTML = [1, 3, 6].map(n => `<button type="button" data-n="${n}">${n * 5} minutes</button>`).join('');
  $$('[data-n]', el).forEach(b => { b.onclick = () => show(+b.dataset.n); }); show(1);
};
const slider = (id, label, min, max, step, val) => `<label class="f"><span>${label} <b id="${id}v"></b></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
const live = (el, draw) => { $$('input,select', el).forEach(i => { i.oninput = draw; }); draw(); };
const stats = list => `<div class="stats" aria-live="polite">${list.map(([v, t]) => `<div><b>${v}</b>${t}</div>`).join('')}</div>`;
const count0 = x => x.toLocaleString('en-US');
W.jump = el => {
  el.innerHTML = `<p>You own 100 shares at $50.00 with a stop at $49.00, so you plan to lose $100. News comes out.</p>${slider('jp', 'Price reopens at', 42, 49, .1, 46)}<div class="o"></div>`;
  live(el, () => { const p = num('jp'), loss = (50 - p) * 100; $('#jpv').textContent = usd(p, 2); $('.o', el).innerHTML = stats([[usd(100), 'loss you planned'], [usd(loss), 'loss you get'], [(loss / 100).toFixed(1) + 'R', 'instead of 1R']]) + `<p style="margin:0">${loss > 100 ? 'Nobody traded at $49.00, so your stop sold at the first price after the jump.' : 'No jump past the stop. It fills close to your price.'}</p>`; });
};
W.fair = el => {
  el.innerHTML = `<p>Bid $50.00, ask $50.02.</p>${slider('fb', 'Shares wanted at the bid', 100, 5000, 100, 3000)}${slider('fa', 'Shares offered at the ask', 100, 5000, 100, 600)}<div class="o"></div>`;
  live(el, () => { const b = num('fb'), a = num('fa'), w = E.fairPrice(50, 50.02, b, a); $('#fbv').textContent = count0(b); $('#fav').textContent = count0(a); $('.o', el).innerHTML = stats([['$50.010', 'midpoint'], ['$' + w.toFixed(3), 'weighted midpoint']]) + `<p style="margin:0">${b > a * 1.5 ? 'The ask is thin, so it is likely to run out first. The quote leans up.' : a > b * 1.5 ? 'The bid is thin, so it is likely to run out first. The quote leans down.' : 'Both sides are close in size. There is no clear lean.'}</p>`; });
};
W.vol = el => {
  el.innerHTML = `<div class="fields">${field('vp', 'Price ($)', 50, 'min="1" step="1"')}${field('vi', 'Volatility (% a year)', 32, 'min="1" step="1"')}${pick('vt', 'You hold for', [['30', '30 minutes'], ['98', 'A quarter of a day'], ['390', 'One full day'], ['1950', 'One week']], '390')}</div><div class="o"></div>`;
  live(el, () => { const p = num('vp'), v = num('vi'), m = p > 0 && v > 0 ? E.usualMove(p, v, num('vt')) : 0; $('.o', el).innerHTML = m ? stats([[usd(m, 2), 'normal move, up or down'], [(m / p * 100).toFixed(1) + '%', 'of the price'], [`${usd(Math.max(0, p - m), 2)} to ${usd(p + m, 2)}`, 'about two times in three']]) : '<p>Enter a price and a volatility above zero.</p>'; });
};
W.flow = el => {
  el.innerHTML = `${slider('fk', 'Shares traded at the ask', 0, 20000, 500, 16000)}${slider('fd', 'Shares traded at the bid', 0, 20000, 500, 5000)}${slider('fm', 'Price change in cents', -30, 30, 1, 0)}<div class="o"></div>`;
  live(el, () => {
    const a = num('fk'), b = num('fd'), m = num('fm'), d = a - b, buy = a >= 2 * b && a, sell = b >= 2 * a && b, dir = buy ? 1 : -1; $('#fkv').textContent = count0(a); $('#fdv').textContent = count0(b); $('#fmv').textContent = (m > 0 ? '+' : m < 0 ? '−' : '') + Math.abs(m);
    $('.o', el).innerHTML = stats([[(d > 0 ? '+' : d < 0 ? '−' : '') + count0(Math.abs(d)), 'delta']]) + `<p style="margin:0">${!buy && !sell ? 'Neither side is twice as busy as the other. There is nothing to read here.' : `${buy ? 'Buyers' : 'Sellers'} are in a hurry, ${m * dir >= 5 ? 'and price goes with them. The push is working.' : m * dir <= -5 ? 'but price goes the other way. Someone much larger is on the other side.' : `but price is stuck. Someone is ${buy ? 'selling to' : 'buying from'} every one of them.`}`}</p>`;
  });
};
const quotes = board => `<dl class="qb">${board.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
W.profile = el => {
  const P = {
    'Quiet day': [50, [{ n: 30, to: 50.2, min: 49, max: 51.2, w: .3 }, { n: 30, to: 50, min: 49, max: 51.2, w: .3 }], 5, 'One bulge in the middle. Buyers and sellers agreed on a price and kept returning to it.'],
    'Trend day': [48, [{ n: 60, to: 53, w: .14 }], 3, 'Thin and stretched. Price never stayed anywhere for long, so the point of control means little here.'],
    'Two areas': [49, [{ n: 26, to: 49.1, w: .22, min: 48.5, max: 49.7, v: 1.2 }, { n: 5, to: 52, w: .1, v: .8 }, { n: 29, to: 52.1, w: .22, min: 51.5, max: 52.8 }], 4, 'Two bulges with a dent between them. Price crossed the dent in a few candles. If it falls back in, it may cross quickly again. To reach 70%, the value area has to stretch over both bulges.'],
  };
  el.innerHTML = `<div class="row">${Object.keys(P).map(k => `<button type="button" data-p="${k}">${k}</button>`).join('')}</div><div class="c"></div><p class="o" aria-live="polite" style="margin:12px 0 0"></p>`;
  const made = k => E.build(P[k][0], P[k][1], P[k][2]).c, ch = chart($('.c', el), { c: made('Quiet day'), tools: ['volume', 'profile'], h: 250, label: 'Example day with a volume profile on the right' });
  const show = k => { const c = made(k), p = E.profile(c); ch.set({ c }); $$('[data-p]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k)); $('.o', el).innerHTML = `${P[k][3]}<br>The dotted line is the point of control, near ${E.price(p.poc)}. The brighter bars are the value area, about ${E.price(p.val)} to ${E.price(p.vah)}.`; };
  $$('[data-p]', el).forEach(b => { b.onclick = () => show(b.dataset.p); }); show('Quiet day');
};
W.phases = el => {
  const quiet = [{ n: 10, to: 49.8, v: 1.2 }, { n: 7, to: 50.8, v: .6, max: 51, min: 49.6 }, { n: 7, to: 49.8, v: .6, max: 51, min: 49.6 }, { n: 6, to: 50.6, v: .6, max: 51, min: 49.6 }, { n: 4, to: 49.75, v: .6, max: 51, min: 49.6 }, { k: [[49.75, 49.85, 48.9, 49.8, 2.2]] }];
  const P = { 'The story works': [{ n: 6, to: 50.9, max: 51, min: 49.7 }, { n: 12, to: 53, v: 1.3 }], 'Same start, other ending': [{ n: 5, to: 50.1, v: .7, max: 50.4, min: 49.6 }, { n: 13, to: 47.4, v: 1.3 }] };
  const T3 = { 'The story works': 'A quiet range after a fall, a false drop that closes back inside, then a rise out of the top.', 'Same start, other ending': 'The first 35 candles are identical. This time price falls out of the bottom. At the false move, both charts looked exactly the same.' };
  el.innerHTML = `<div class="row">${Object.keys(P).map(k => `<button type="button" data-p="${k}">${k}</button>`).join('')}</div><div class="c"></div><p class="o" aria-live="polite" style="margin:12px 0 0"></p>`;
  const made = k => E.build(52.4, [...quiet, ...P[k]], 9).c, ch = chart($('.c', el), { c: made('The story works'), tools: ['volume'], h: 260, label: 'Example of a quiet range, a false move and what follows' });
  const show = k => { const works = k === 'The story works'; ch.set({ c: made(k), zones: [{ a: 10, b: 34, t: '1. Quiet range' }, { a: 34, b: 35, t: '2. False move', cls: 'bad', row: 1 }, { a: 35, b: 53, t: works ? '3. Real move' : '3. No rise', cls: works ? 'good' : 'bad', row: 2 }] }); $$('[data-p]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k)); $('.o', el).textContent = T3[k]; };
  $$('[data-p]', el).forEach(b => { b.onclick = () => show(b.dataset.p); }); show('The story works');
};
W.board = el => {
  let s = 1; while (DESK.make('call', s).c) s++; // first example that is a buy
  const d = DESK.make('call', s), r = d.raw, stop = r.T * .15, room = r.T * (1 - r.used);
  el.innerHTML = `<p class="src">Simulated numbers</p>${quotes(d.board)}<ol class="steps" style="margin-top:16px">${[['News', 'nothing is due soon.'], ['Cost', `the spread is ${Math.round(r.spread * 100)}% of the stop distance.`], ['Room', `${Math.round(r.used * 100)}% of a typical day’s range is used.`], ['Flow', `${(r.ask / r.bid).toFixed(1)} times as many shares trade at the ask, and price rises.`], ['Strength', `the stock is ${r.own.toFixed(1)}% stronger than the market.`]].map(([a, b]) => `<li><b>${a}: yes.</b> ${b[0].toUpperCase() + b.slice(1)}</li>`).join('')}</ol><p style="margin:0"><b>Five yeses, so buy.</b> The stop goes ${usd(stop, 2)} below the entry. About ${usd(room, 2)} of a normal day’s range is left, so a target ${usd(stop * 2, 2)} away (2R) ${room >= stop * 2 ? 'fits inside it' : 'needs more than that'}. If you may lose $100, you buy ${Math.floor(100 / stop)} shares.</p>`;
};
W.plan = el => {
  const left = Object.keys(E.RULES);
  const draw = () => {
    const mine = S.plan.mine, n = left.filter(k => k in mine).length;
    $('.o', el).textContent = `You have chosen ${n}. ${n < 3 ? `Pick at least ${3 - n} more.` : n > 4 ? 'That is the most you can choose. More rules are harder to follow.' : 'That is a good number. They are saved.'}`;
    left.forEach(k => { $('#pr-' + k).disabled = !(k in mine) && n > 4; });
  };
  const put = fn => { fn(S.plan.mine); S.plan.at = Date.now(); save(); draw(); };
  el.innerHTML = `<h3>Your if-then rules</h3>${left.map(k => { const r = E.RULES[k], on = k in S.plan.mine, v = on && r.n ? S.plan.mine[k] : r.n; return `<div class="ifr"><input type="checkbox" id="pr-${k}" ${on ? 'checked' : ''} aria-labelledby="pt-${k}"><span id="pt-${k}">${r.t[0]}${r.n ? ` <input class="in" type="number" inputmode="decimal" id="pn-${k}" value="${v}" min="${r.min}" max="${r.max}" step="${r.step}" aria-label="Number for: ${r.s}"> ${r.t[1]}` : ''}</span></div>`; }).join('')}<p class="o" style="margin:12px 0 0" aria-live="polite"></p>`;
  left.forEach(k => {
    const r = E.RULES[k], val = () => { const v = parseFloat($('#pn-' + k).value); return v >= r.min && v <= r.max ? v : r.n; };
    $('#pr-' + k).onchange = e => put(m => { if (e.target.checked) m[k] = r.n ? val() : 1; else delete m[k]; });
    if (r.n) $('#pn-' + k).onchange = e => { e.target.value = val(); if (k in S.plan.mine) put(m => { m[k] = val(); }); };
  });
  draw();
};
const mount = root => $$('[data-w]', root).forEach(el => W[el.dataset.w](el));

function toolPanel(el, on, change, extra = '') {
  const groups = [...new Set(Object.values(TOOLS).map(t => t.g))];
  el.innerHTML = `<h3>Tools</h3><div class="tg">${groups.map(g => `<div><h3>${g}</h3><div class="row">${Object.entries(TOOLS).filter(([, t]) => t.g === g).map(([k, t]) => `<button type="button" data-k="${k}">${t.n}</button>`).join('')}</div></div>`).join('')}</div><div class="oc" aria-live="polite"></div>${extra}`;
  const draw = () => {
    $$('[data-k]', el).forEach(b => b.setAttribute('aria-pressed', on.includes(b.dataset.k)));
    const r = E.toolCheck(on), notes = [...r.clash, ...r.missing];
    $('.oc', el).innerHTML = `<div class="fb ${r.status === 'balanced' ? 'ok' : r.status === 'overloaded' ? 'no' : ''}"><b>Tool Overload Check: ${r.status}</b>${notes.length ? `<ul>${notes.map(x => `<li>${x}</li>`).join('')}</ul>` : 'You can see price, participation and context. Resist adding more.'}</div>${on.length ? `<p class="src">What is on: ${on.map(k => T(TOOLS[k].t, TOOLS[k].n)).join(', ')}. Tap a name for its meaning.</p>` : ''}`;
    return r;
  };
  $$('[data-k]', el).forEach(b => { b.onclick = () => { const k = b.dataset.k; on = on.includes(k) ? on.filter(x => x !== k) : [...on, k]; change(on, draw()); }; });
  draw();
  return list => { on = list; change(on, draw()); };
}

// ---------- views ----------
const V = {};
V.home = () => {
  const n = nextLesson(), started = Object.keys(S.done).length, sc = SCENARIOS.sweep, d = E.build(sc.start, sc.segs, sc.seed);
  main.innerHTML = `<div class="hero"><div><h1>Learn to read a chart before you trade one</h1><p style="margin-top:16px">${LESSONS.length} short lessons take you from a single candle to a full practice session. In each one you try it first, then read three or four short points. No experience needed.</p><div class="row"><a class="btn go" href="#today">Today: about 10 minutes</a>${n ? `<a class="btn" href="#lesson-${n.id}">${started ? 'Continue' : 'Start'}: ${n.t}</a>` : '<a class="btn" href="#simulator">All lessons done. Practice in the simulator</a>'}<a class="btn" href="#patterns">Pattern school</a></div>${install()}<p class="src">For learning and simulation only. Not financial advice.</p></div>
    <div><div id="hero"></div><p style="font-size:15px;margin:10px 0 0">Move over any candle, or tap it, to hear what happened in plain words.</p></div></div>
    <div class="mods">${MODULES.map((m, i) => `<section><div><h2>${i + 1}. ${m.t}</h2><p>${m.s}</p></div><ul>${m.lessons.map(l => `<li><a href="#lesson-${l.id}">${tick(S.done[l.id])}${l.t}</a></li>`).join('')}</ul></section>`).join('')}</div>
    <h2>Practice tools</h2><ul class="labs">${LABS.map(([id, t, s]) => `<li><a href="#${id}"><b>${t}</b>${s}</a></li>`).join('')}</ul>
    <p style="margin-top:32px"><button type="button" class="link" id="reset">Reset lesson and review progress</button></p>`;
  chart($('#hero'), { c: d.c, tools: ['volume', 'levels'], levels: sc.levels, plain: true, cursor: d.tags.hit, marks: [{ i: d.tags.hit }], label: 'Example chart: a dip below support that was bought back' });
  $('#reset').onclick = () => {
    const old = progress(); Object.assign(S, { done: {}, tried: {}, mem: {}, drills: {}, setups: { n: 0, good: 0 }, resetAt: Date.now() }); save(); nav(); V.home();
    toast('Lesson and review progress reset. Your journal, test scores, weekly challenges and trading rules are untouched.', 'Undo', () => { Object.assign(S, old, { resetAt: Date.now() }); save(); route(); });
  };
};

V.lesson = id => {
  const i = LESSONS.findIndex(x => x.id === id), l = LESSONS[i];
  if (!l) return V.home();
  const next = LESSONS[i + 1]; let left = l.quiz.length, first = 0;
  const lab = l.go.startsWith('lab-') && l.go.slice(4);
  main.innerHTML = `<p class="crumb">Module ${MODULES.indexOf(l.m) + 1}, lesson ${l.m.lessons.indexOf(l) + 1} of ${l.m.lessons.length}: ${l.m.t}</p><h1 tabindex="-1">${l.t}</h1><p class="lead">${l.lead}</p>
    <section class="try"><h2>Try it</h2><div id="show"></div>${lab ? '<div id="lab"></div>' : `<p><a class="btn go" href="#${l.go}">${l.cta || 'Practice this'}</a></p>`}</section>
    <h2>Remember</h2><ul class="points">${POINTS[l.id].map(p => `<li>${terms(p)}</li>`).join('')}</ul>
    <section class="box" id="more"></section>
    <section class="quiz box"><h2 style="margin-top:0">Quick check</h2>${l.quiz.map(() => '<div class="qa"></div>').join('')}<div class="res" aria-live="polite"></div></section>
    <details class="words" id="read"><summary>Read more (optional)</summary>${terms(l.body)}</details>
    ${defs(R.words(l), `Words in this lesson (${R.words(l).length})`)}
    <div class="end">${next ? `<a class="btn go" href="#lesson-${next.id}">Next: ${next.t}</a>` : '<a class="btn" href="#home">Back to all lessons</a>'}</div>`;
  // The hands-on parts of the text move to the top. A heading left with nothing under it goes.
  $('#show').append(...$$('#read .widget, #read .pats')); $$('#read h2').forEach(h => { if (!h.nextElementSibling || h.nextElementSibling.matches('h2')) h.remove(); });
  mount(main); if (lab) labTask($('#lab'), lab, l.go); rounds($('#more'), l);
  const res = () => { $('.res').innerHTML = !left ? `<p style="margin:0"><b>${first} of ${l.quiz.length} on the first try.</b> ${first < l.quiz.length ? 'What you missed comes back in your <a href="#review">daily review</a> tomorrow.' : 'These come back in your <a href="#review">daily review</a> to help you remember them.'} This lesson is ticked off.</p><div class="row" style="margin-bottom:0">${onward()}</div>` : S.done[l.id] ? '<p style="margin:0">You have finished this lesson. Try the questions again any time.</p>' : ''; };
  $$('.qa').forEach((el, k) => ask(el, l.quiz[k], ok => { left--; first += ok; if (!left) { S.done[l.id] = 1; did('lesson'); } mark(`q-${l.id}-${k}`, ok); res(); }));
  res();
};

const backTo = go => { const l = LESSONS.find(x => x.go === go); return l ? { l, next: LESSONS[LESSONS.indexOf(l) + 1], html: `<p class="crumb"><a href="#lesson-${l.id}">Back to lesson: ${l.t}</a></p>` } : { html: '' }; };
const tried = go => { const l = LESSONS.find(x => x.go === go); if (l && !S.tried[l.id]) { S.tried[l.id] = 1; save(); } };
const nextBtn = b => b.next ? `<a class="btn go" href="#lesson-${b.next.id}">Next lesson: ${b.next.t}</a>` : '';

V.lab = id => {
  const s = SCENARIOS[id]; if (!s) return V.home();
  const go = 'lab-' + id, b = backTo(go);
  main.innerHTML = `${b.html}<h1 tabindex="-1">${s.t}</h1><div id="lab"></div>`;
  labTask($('#lab'), id, go, `<div class="row">${nextBtn(b)}<a class="btn" href="#playground">Open the playground</a></div>`, true);
};
// One task on one chart, on its own page or inside a lesson. The tool list shows when the task needs it.
function labTask(el, id, go, after = '', panel = false) {
  const s = SCENARIOS[id], d = E.build(s.start, s.segs, s.seed, s.flip); let on = [...s.tools], solved = false; panel ||= !!s.goal;
  el.innerHTML = `<div class="${panel ? 'two' : ''}"><div><div class="box"><p class="task">${s.task}</p></div><div id="ch"></div><div id="fb" aria-live="polite"></div></div>${panel ? '<div class="box" id="tp"></div>' : ''}</div>`;
  const say = (ok, t) => { $('#fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><b>${ok ? 'Correct' : 'Not that one'}</b>${t}</div>${ok ? after : ''}`; };
  const ch = chart($('#ch'), { c: d.c, tools: on, time: timer2(s), levels: s.levels || [], extra: s.margin && (x => `<dt>Margin excess</dt><dd>${usd(E.marginExcess({ ...s.margin, price: x.c }))}</dd>`),
    onPick: s.goal ? null : i => { if (solved) return; const ok = i === d.tags.hit; solved = ok; if (ok) { tried(go); ch.set({ marks: [{ i, t: 'This one' }] }); } else ch.set({ marks: [{ i, cls: 'no' }] }); say(ok, ok ? s.ok : i === d.tags.decoy ? s.decoy : s.no); } });
  if (panel) toolPanel($('#tp'), on, (list, r) => { ch.set({ tools: list }); if (s.goal && r.status === s.goal && !solved) { solved = true; tried(go); say(true, s.ok); } });
}
// Endless short practice for one lesson. It is not graded and does not touch the daily review.
const DRILLED = { sweeps: 'sweep', formations: 'turn', 'ict-shift': 'breaks', 'ict-blocks': 'blocks' };
function rounds(el, l) {
  const set = DRILLED[l.id], all = [...R.ITEMS.filter(x => x.l === l && (x.kind === 'pattern' || x.kind === 'desk')), ...(set ? Object.keys(DRILLS[set].types).map(key => ({ kind: 'drill', key })) : [])], used = new Set();
  if (!all.length) return el.remove();
  let bag = [], n = 0, right = 0;
  el.innerHTML = '<h2>Practice round</h2><p class="src" id="rc">Do as many as you like. These are not graded.</p><div class="quiz" id="rq"></div><div class="row" id="rn"></div>';
  const step = () => {
    if (!bag.length) bag = R.shuffle(all);
    const it = bag.pop(), q = $('#rq'); $('#rn').innerHTML = '';
    ({ pattern: patternQ, desk: (q, f) => deskQ(q, it.key, f), drill: (q, f) => drillQ(q, D.draw(it.key, used), null, f) })[it.kind](q, ok => {
      n++; right += ok; $('#rc').textContent = `${right} of ${n} right so far.`;
      $('#rn').innerHTML = '<button type="button" class="go">Another one</button>'; $('#rn button').onclick = () => { step(); const f = $('legend', q); f.tabIndex = -1; f.focus({ preventScroll: true }); $('#rc').scrollIntoView({ block: 'nearest' }); };
    }, it);
  };
  step();
}
function patternQ(el, done, { key }) {
  const twin = { flag: 'pullback', pullback: 'flag' }[key], a = [key, ...R.shuffle(Object.keys(PATTERNS).filter(k => k !== key && k !== twin)).slice(0, 3)];
  ask(el, { q: 'Which pattern is this? Look at how it ends.', a: a.map(k => PATTERNS[k][0]), c: 0, why: PATTERNS[key][1] }, done);
  $('legend', el).insertAdjacentHTML('afterend', `<div style="margin:0 0 14px">${mini(PATTERNS[key][2], 170)}</div>`);
}

V.review = which => {
  const day = today(), { list, more } = R.set(S.mem, S.done, day), head = `<h1 tabindex="-1">${which === 'weak' ? 'Weak spots practice' : 'Daily review'}</h1>`;
  if (which === 'weak') { const w = R.weak(S.mem).slice(0, R.SIZE); if (w.length) return run(w); return V.weak(); }
  if (list.length) return run(list);
  const known = R.ITEMS.filter(x => S.mem[x.id]), soon = Math.min(...known.map(x => S.mem[x.id].due)), extra = R.ahead(S.mem, S.done);
  if (!extra.length) { main.innerHTML = `${head}<p class="lead">Finish your first lesson, and its ideas will start coming back here.</p><div class="row"><a class="btn go" href="#lesson-${LESSONS[0].id}">Start: ${LESSONS[0].t}</a></div>`; return; }
  main.innerHTML = `${head}<p class="lead">You are done for today. Coming back tomorrow helps more than doing extra now.</p>${known.length && soon > day ? `<p>Next review: ${soon - day === 1 ? 'tomorrow' : `in ${soon - day} days`}, starting with ${known.filter(x => S.mem[x.id].due === soon).length}.</p>` : ''}<div class="row"><button type="button" id="ex">Practice anyway</button></div>`;
  $('#ex').onclick = () => run(extra);

  function run(items) {
    const queue = R.shuffle(items), total = queue.length, missed = [], seen = new Set(); let n = 0;
    main.innerHTML = `${head}<p class="lead" id="ld">Answer from memory first. A miss comes back once at the end, and again tomorrow.</p><p class="crumb" id="ct"></p><div class="quiz box" id="rv"></div><div id="after" class="row"></div>`;
    const step = () => {
      off.forEach(f => f()); off = []; $('#after').innerHTML = '';
      const it = queue[n]; if (!it) return end();
      $('#ct').textContent = n < total ? `${n + 1} of ${total}` : 'Once more, from the ones you missed';
      ({ quiz: el => ask(el, it.q, got), pattern: patternQ, chart: tap, term, drill: el => drillQ(el, D.draw(it.key), null, got), desk: el => deskQ(el, it.key, got), shape: (el, f, it) => shapeQ(el, P.naming(it.key, 1), f) })[it.kind]($('#rv'), got, it);
      if (n) { const f = $('legend,h2', $('#rv')); f.tabIndex = -1; f.focus({ preventScroll: true }); $('#ct').scrollIntoView({ block: 'nearest' }); }
    };
    const got = ok => {
      const it = queue[n]; reviewing = true;
      if (!seen.has(it.id)) { seen.add(it.id); mark(it.id, ok); if (!ok) missed.push(it); }
      if (!ok && n < total) queue.push(it); // one more go, not endless
      n++;
      $('#after').innerHTML = `<button type="button" class="go" id="nx">${n < queue.length ? 'Next' : 'Finish'}</button>`;
      $('#nx').onclick = step; $('#nx').focus({ preventScroll: true });
    };
    const end = () => {
      const left = ready(), ls = [...new Set(missed.map(x => x.l).filter(Boolean))];
      main.innerHTML = `${head}<p class="lead">You got ${total - missed.length} of ${total} on the first try.</p>${ls.length ? `<p>The ${missed.length === 1 ? 'one' : missed.length} you missed will be back tomorrow. To look them up now:</p><ul>${ls.map(l => `<li><a href="#lesson-${l.id}">${l.t}</a></li>`).join('')}${missed.some(x => x.kind === 'shape') ? '<li><a href="#patterns">Pattern school</a></li>' : ''}${missed.some(x => x.kind === 'drill') ? '<li><a href="#drills">Lookalike drills</a></li>' : ''}${missed.some(x => !x.l && x.kind === 'term') ? '<li><a href="#glossary">Glossary</a></li>' : ''}</ul>` : `<p>${which ? 'They leave your weak spots after three right daily reviews in a row.' : 'Each of these will now wait longer before it returns.'}</p>`}<div class="row">${left ? `<button type="button" class="go" id="mr">Do ${left} more</button>` : ''}${onward()}<a class="btn" href="#weak">See weak spots</a></div>`;
      if (left) $('#mr').onclick = () => { if (which) location.hash = 'review'; else route(); }; reviewing = false; scrollTo(0, 0); $('h1', main).tabIndex = -1; $('h1', main).focus({ preventScroll: true });
    };
    if (more && items === list) $('#ld').insertAdjacentHTML('beforeend', ` ${more} more ${more === 1 ? 'is' : 'are'} waiting after this set.`);
    step();
  }
  function term(el, done, { key }) {
    const x = ICT.find(i => i.k === key);
    el.innerHTML = `<h2 style="margin-top:0">${TERMS[key][0]}</h2><label class="f">What does it mean? Say it out loud, or type it.<textarea id="ans" rows="2"></textarea></label><div class="row"><button type="button" id="sh" style="width:auto">Show the meaning</button></div>`;
    $('#sh').onclick = () => {
      $('#sh').parentNode.outerHTML = `<div aria-live="polite"><p style="margin-top:14px"><b>${TERMS[key][1]}</b></p><div class="c1"></div><div class="c2"></div><p>Did you have the main idea?</p><div class="row"><button type="button" id="y" style="width:auto">Yes, I had it</button><button type="button" id="no" style="width:auto">Not quite</button></div></div>`;
      if (x) { ictChart($('.c1', el), x.ch, x.a, `Example of ${x.n}`); if (x.ch2) ictChart($('.c2', el), x.ch2, x.a2, `Second market for ${x.n}`); }
      const pick = ok => { $('#y').disabled = $('#no').disabled = true; $(ok ? '#y' : '#no').classList.add(ok ? 'right' : 'wrong'); done(ok); };
      $('#y').onclick = () => pick(true); $('#no').onclick = () => pick(false); $('#y').focus({ preventScroll: true });
    };
  }
  function tap(el, done, { key }) {
    const s = SCENARIOS[key], d = fresh(key, Math.floor(Math.random() * 1e6)); let at = -1, shut = false;
    el.innerHTML = `<h2 style="margin-top:0">${s.t}</h2><p>${s.task}</p><div id="ch"></div><div class="row"><button type="button" id="bk" style="width:auto">Earlier candle</button><button type="button" id="fw" style="width:auto">Later candle</button><button type="button" class="go" id="ok" style="width:auto;background:var(--act)" disabled>Check this candle</button></div><div aria-live="polite" class="why"></div>`;
    const sel = i => { if (shut) return; at = Math.max(0, Math.min(d.c.length - 1, i)); ch.set({ marks: [{ i: at, cls: 'no' }] }); $('#ok').disabled = false; };
    const ch = chart($('#ch'), { c: d.c, tools: s.tools, levels: s.levels || [], time: timer2(s), onPick: sel });
    $('#bk').onclick = () => sel(at < 0 ? d.c.length - 1 : at - 1); $('#fw').onclick = () => sel(at + 1);
    $('#ok').onclick = () => {
      const ok = at === d.tags.hit; shut = true; ['#bk', '#fw', '#ok'].forEach(b => { $(b).disabled = true; });
      ch.set({ marks: [...(ok ? [] : [{ i: at, cls: 'no' }]), { i: d.tags.hit, t: 'This one' }] });
      $('.why', el).innerHTML = `<p>${ok ? s.ok.replace(/^Yes/, 'Correct') : `<b>Not this time.</b> ${at === d.tags.decoy ? s.decoy : s.no} The answer is now marked on the chart.`}</p>`;
      done(ok);
    };
  }
};

V.builder = () => { main.innerHTML = `<h1 tabindex="-1">Candle builder</h1><p class="lead">Move the four prices, or start from a shape. The name and meaning update as you go.</p><div class="widget" id="b1"></div><h2>Same shape, different place</h2><div class="widget" id="b2"></div>`; W.builder($('#b1'), false); W.builder($('#b2'), true); };

V.playground = () => {
  const u = S.ui.play ||= { seed: 5, sym: 'BRKT', on: ['volume', 'vwap', 'ema'], more: '' };
  main.innerHTML = `<h1 tabindex="-1">Chart playground</h1><p class="lead">Draw on a full simulated session, and add or remove tools. The overload check speaks up when they start repeating each other.</p>
    <div class="row"><b id="sym"></b><button type="button" id="new">New chart</button><button type="button" data-m="book">Order book</button><button type="button" data-m="scan">Scanner</button></div><div class="two"><div><div id="ch"></div><div id="more"></div></div><div class="box" id="tp"></div></div>`;
  const data = () => { const c = E.session(u.seed, u.seed % 3 ? '' : 'spike'), a = c.slice(0, 6); return { c, levels: [[Math.max(...a.map(x => x.h)), 'First 30 minutes high'], [Math.min(...a.map(x => x.l)), 'First 30 minutes low']] }; };
  const title = () => { $('#sym').textContent = `${u.sym}, simulated, 5-minute candles`; };
  const pad = { open: true, change: l => { u.draw = l; local(); } }, ch = chart($('#ch'), { ...data(), tools: u.on, draw: { ...pad, list: u.draw } });
  const load = (sym, seed) => { Object.assign(u, { sym, seed, draw: [] }); local(); title(); ch.set({ ...data(), draw: { ...pad, list: [] } }); };
  const set = toolPanel($('#tp'), u.on, list => { u.on = list; local(); ch.set({ tools: list }); }, '<button type="button" id="bal">Use a balanced set</button>');
  $('#bal').onclick = () => set(['volume', 'vwap', 'ema']);
  $('#new').onclick = () => { const s = 1 + Math.floor(Math.random() * 9999); load(STOCKS[s % STOCKS.length][0], s); };
  const more = () => { $$('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === u.more)); const el = $('#more'); el.innerHTML = u.more ? '<div class="widget"></div>' : ''; if (u.more === 'book') W.book(el.firstChild); if (u.more === 'scan') W.scanner(el.firstChild, sym => load(sym, 11 + STOCKS.findIndex(x => x[0] === sym) * 7)); };
  $$('[data-m]').forEach(b => { b.onclick = () => { u.more = u.more === b.dataset.m ? '' : b.dataset.m; local(); more(); }; });
  title(); more();
};

// Entry, stop and target inputs tied to a draggable chart. Used by the mini-game and the calculator.
function planner(box, ch, plan, change) {
  const step = Math.max(.01, E.cents(plan.entry * .0004));
  box.innerHTML = `<p class="src">Drag a line on the chart by its label, or type a price.</p><div class="fields">${['Entry', 'Stop', 'Target'].map(k => field('p' + k, k, '', `min="0.01" step="${step}"`)).join('')}</div>`;
  const ids = { entry: 'pEntry', stop: 'pStop', target: 'pTarget' };
  const show = skip => { for (const k in ids) if (k !== skip) $('#' + ids[k]).value = f2(plan[k]); ch.set({ plan: { entry: plan.entry, stop: plan.stop, target: plan.target } }); change(plan); };
  for (const k in ids) $('#' + ids[k]).oninput = e => { const v = parseFloat(e.target.value); if (v > 0) { plan[k] = v; show(k); } };
  ch.set({ onPrice: (p, k) => { plan[k] = p; show(); } });
  show();
}

// The plan in words, and whether it is complete enough to check
function sketch(q) {
  const up = q.target > q.entry, ok = q.entry !== q.stop && q.target !== q.entry && (q.stop < q.entry) === up, r = Math.abs(q.target - q.entry) / Math.abs(q.entry - q.stop);
  return { ok, t: ok ? `<b>${up ? 'Long (expecting a rise)' : 'Short (expecting a fall)'}</b><br>Risk ${E.price(Math.abs(q.entry - q.stop))} to make ${E.price(Math.abs(q.target - q.entry))}, or ${r.toFixed(1)}R.` : 'Put the stop and the target on opposite sides of the entry.' };
}

V.ict = () => { main.innerHTML = `<h1 tabindex="-1">ICT concept explorer</h1><p class="lead">All 30 terms, each drawn on a simulated chart. Choose one to see where it appears.</p><div class="widget" id="ix"></div><p class="src">These are popular names for chart events. They are not proof of what large traders intend.</p>`; W.ict($('#ix')); };

// The grade, then the ending on request. Used by Spot the Setup and the weekly challenge. Needs #pp, #ch and #fb on the page.
let reel; // the timer that plays an ending
function reveal(rd, p, g, ch, live, foot, next) {
  const zones = rd.dir ? [{ lo: rd.entry[0], hi: rd.entry[1], t: 'Useful entry area', cls: '' }, { lo: rd.target[0], hi: rd.target[1], t: 'Realistic target area', cls: 'good' }] : [];
  $$('#pp button,#pp input').forEach(x => { x.disabled = true; });
  ch.set({ onPrice: null, plan: p, zones, tools: rd.dir ? ['volume', 'levels'] : ['volume'], levels: rd.dir ? [[rd.inval, 'Idea is wrong past here']] : [] });
  // Grade first, ending second: a result seen first would color how the plan is judged.
  $('#fb').innerHTML = `<div class="fb ${g.good ? 'ok' : 'no'}"><b>${g.good ? 'Sound decision' : 'Room to improve'}: ${rd.name}</b><ul class="checks">${g.checks.map(k => `<li><b class="${k.ok ? 'y' : 'n'}">${k.ok ? 'Yes' : 'No'}</b><span>${k.t}</span></li>`).join('')}</ul><p style="margin:0"><b>What the chart showed</b>${rd.why}</p></div><p>This grade is final. What happens next cannot change it.</p><div class="row"><button type="button" class="go" id="sw">Show what happened</button></div>`;
  $('#sw').focus({ preventScroll: true }); $('#fb').scrollIntoView({ block: 'nearest' });
  const end = () => {
    const x = g.run, res = !x ? '' : { stop: `Your stop was hit: ${sgnR(x.r)}.`, target: `Your target was hit: ${sgnR(x.r)}.`, nofill: 'Price never reached your entry, so there was no trade.', time: `Neither level was hit. The trade ended at ${sgnR(x.r)}.` }[x.how];
    const twist = x && x.how !== 'nofill' ? g.good && x.r < 0 ? ' A sound plan that lost. This is normal.' : !g.good && x.r > 0 ? ' It made money, but the plan had problems. Do not let the profit teach you the wrong lesson.' : '' : '';
    $('#sw').parentNode.remove(); $('#fb>p').remove();
    $('#fb').insertAdjacentHTML('beforeend', `<div class="fb"><b>What happened</b><p style="margin:6px 0 8px">${res || (g.good ? 'You stayed out, so nothing was at risk.' : 'You stayed out, so there was no trade.')}${twist}</p><p style="margin:0"><b>${rd.dir ? 'When this fails' : live ? 'Why passing makes sense' : 'Why it failed'}</b>${rd.fail}</p>${live ? `<p style="margin:8px 0 0"><b>What you were looking at</b>${COIN[rd.sym]} priced in USDT, a token that tracks the U.S. dollar, on ${rd.day}. We picked this chart before looking at what came next, so the ending is not staged.</p>` : ''}</div>${foot}`);
    $('#nx').focus({ preventScroll: true }); $('#nx').onclick = next;
  };
  $('#sw').onclick = () => { $('#sw').disabled = true; $('#ch').scrollIntoView({ block: 'nearest' }); play(); };
  const play = () => { let k = 0; const all = [...rd.c, ...rd.post];
  if (calm) { ch.set({ c: all }); end(); } else reel = setInterval(() => { k++; ch.set({ c: all.slice(0, rd.c.length + k) }); if (k >= rd.post.length) { clearInterval(reel); end(); } }, 90); };
}

V.setups = which => {
  const go = which ? 'setups-' + which : 'setups', b = backTo(go); let seed = 1 + Math.floor(Math.random() * 1e6), rd, ch, plan, live = !which;
  const key = h => h.sym + h.day + h.t0, seen = h => S.setups.seen?.[key(h)] || 0, order = R.shuffle(HISTORY).sort((a, b) => seen(a) - seen(b)); let at = 0; // charts you have not seen come first
  off.push(() => clearInterval(reel));
  main.innerHTML = `${b.html}<h1 tabindex="-1">Spot the Setup</h1><p class="lead">The chart stops at a decision. Mark your entry, stop and target, or pass. Your plan is graded first. Then you see what happened.</p><div class="row" role="group" aria-label="Chart type"><button type="button" data-live="1">Real charts</button><button type="button" data-live="">Simulated charts</button></div><p class="src" id="src"></p><div class="two"><div><div id="ch"></div><div id="fb" aria-live="polite"></div></div><div class="box" id="pp"></div></div>`;
  $$('[data-live]').forEach(x => { x.onclick = () => { live = !!x.dataset.live; deal(); }; });
  const score = () => S.setups.n ? `<p class="src">Sound decisions: ${S.setups.good} of ${S.setups.n}</p>` : '';
  function deal(id) {
    clearInterval(reel); rd = live ? E.real(order[at % order.length]) : E.round(seed, id);
    $$('[data-live]').forEach(x => x.setAttribute('aria-pressed', !!x.dataset.live === live));
    $('#src').textContent = live ? `Real chart. You have done ${order.filter(seen).length} of ${order.length}, and new ones come first. 5-minute candles, New York time. The market and date appear at the end.` : 'Simulated chart. These are cleaner than real ones, so they are easier to start with.';
    const c = rd.c, p = c.at(-1).c, a = E.atr(c, c.length - 1);
    plan = { entry: p, stop: E.cents(p - a), target: E.cents(p + a) };
    $('#ch').innerHTML = ''; $('#fb').innerHTML = '';
    ch = chart($('#ch'), { c, slots: c.length + rd.post.length, tools: ['volume'], draw: {}, label: `${live ? 'Real' : 'Simulated'} chart, stopped at a decision point`, ...(live && { time: i => clock(i, rd.t0), unit: ' coins' }) });
    $('#pp').innerHTML = `<h3>Your plan</h3><div id="pl"></div><p id="rr"></p><div class="row"><button type="button" class="go" id="ck">Check my plan</button><button type="button" id="no">No trade here</button></div><p class="src">Entry above the last price waits for a rise. Entry below it waits for a dip. Put the target below the entry to trade a fall.</p>${score()}`;
    planner($('#pl'), ch, plan, q => { const s = sketch(q); $('#ck').disabled = !s.ok; $('#rr').innerHTML = s.t; });
    $('#ck').onclick = () => judge({ ...plan }); $('#no').onclick = () => judge(null);
  }
  function judge(p) {
    const g = E.grade(rd, p); S.setups.n++; if (g.good) S.setups.good++;
    const tally = (o, k, ok) => { const v = o[k] || [0, 0]; o[k] = [v[0] + ok, v[1] + 1]; };
    if (live) { (S.setups.seen ||= {})[key(rd)] = seen(rd) + 1; did('chart'); }
    tally(S.setups.by ||= {}, rd.id, g.good); if (g.checks.length > 1) g.checks.forEach((k, i) => tally(S.setups.checks ||= {}, i, k.ok));
    save(); tried(go);
    reveal(rd, p, g, ch, live, `<div class="row"><button type="button" class="go" id="nx">Next chart</button>${b.l ? '' : onward()}${b.next ? `<a class="btn" href="#lesson-${b.next.id}">Next lesson: ${b.next.t}</a>` : ''}</div>`, () => { live ? at++ : seed++; deal(); $('h1', main).scrollIntoView(); });
    $('#pp .src:last-child').outerHTML = score();
  }
  deal(which);
};

V.risk = () => {
  const b = backTo('risk'), u = S.ui.calc ||= { acct: 10000, pct: 1, slip: .02, entry: 51.3, stop: 50, target: 53.9 }, r = E.build(48, E.SETUPS[0].pre.concat(E.SETUPS[0].post[0]), 4);
  main.innerHTML = `${b.html}<h1 tabindex="-1">Position size calculator</h1><p class="lead">Drag the lines on the chart or type your own numbers. The share count follows from what you can afford to lose.</p><div class="two"><div><div id="ch"></div><div class="box" style="margin-top:16px" id="out" aria-live="polite"></div></div><div class="box"><h3>Your account</h3><div class="fields">${field('acct', 'Account ($)', u.acct, 'min="1" step="500"')}${field('pct', 'Risk per trade (%)', u.pct, 'min="0.1" max="100" step="0.25"')}${field('slip', T('slippage', 'Slippage') + ' per share ($)', u.slip, 'min="0" step="0.01"')}</div><h3>The trade</h3><div id="pl"></div></div></div>`;
  const ch = chart($('#ch'), { c: r.c, slots: r.c.length + 12, tools: ['volume'], h: 280 });
  const calc = () => {
    Object.assign(u, { acct: num('acct'), pct: num('pct'), slip: num('slip') || 0 }); local(); if (b.l) tried('risk');
    const z = E.size(u);
    if (!z) { $('#out').innerHTML = '<p>Enter an account size, a risk percentage, and a stop that differs from the entry.</p>'; return; }
    const warn = [];
    if (u.pct > 2) warn.push(`Risking ${u.pct}% per trade adds up fast. Ten losses in a row would leave ${Math.round(E.afterLosses(u.pct, 10) * 100)}% of the account.`);
    if (!(z.r > 0)) warn.push('Your target is on the same side as your stop. Move it to the other side of the entry.'); else if (z.r < 1.5) warn.push(`You aim to make only ${z.r.toFixed(1)} times your risk. Many traders look for at least 1.5.`);
    if (z.value > u.acct) warn.push(`This position costs ${usd(z.value)}, more than your account. You would need margin, or fewer shares.`);
    if (!z.shares) warn.push('Your risk budget does not cover one share at this stop distance.');
    $('#out').innerHTML = `<div class="big">${z.shares.toLocaleString('en-US')} shares</div><p>${usd(u.acct)} × ${u.pct}% = <b>${usd(z.budget, 2)}</b> at risk. Stop distance ${f2(z.dist)}${u.slip ? ` plus ${f2(u.slip)} slippage` : ''} = <b>${usd(z.dist + u.slip, 2)}</b> per share. Divide and round down.</p><div class="stats"><div><b>${usd(z.loss, 2)}</b>loss if stopped</div><div><b>${z.r > 0 ? usd(z.gain, 2) : 'None'}</b>gain at target</div><div><b>${z.r > 0 ? z.r.toFixed(2) + 'R' : 'None'}</b>${T('r', 'reward for each 1R risked')}</div><div><b>${z.r > 0 ? Math.round(z.breakeven * 100) + '%' : 'None'}</b>${T('breakeven', 'break-even win rate')}</div><div><b>${usd(z.value)}</b>position value</div></div>${warn.map(x => `<div class="fb no">${x}</div>`).join('')}${nextBtn(b)}`;
  };
  planner($('#pl'), ch, u, calc);
  ['acct', 'pct', 'slip'].forEach(i => { $('#' + i).oninput = calc; });
};

V.orders = () => {
  const b = backTo('orders'), line = (pts, seed) => { const r = E.rng(seed), a = [50]; for (const [n, to] of pts) { const f = a.at(-1); for (let i = 1; i <= n; i++) a.push(E.cents(f + (to - f) * i / n + (i < n ? (r() - .5) * .14 : 0))); } return a; };
  const M = { calm: ['Steady drift down', line([[14, 49.4], [26, 48]], 3)], gap: ['Sudden gap down', [...line([[18, 49.1]], 5), 47.1, ...line([[20, 47.6]], 7).slice(1).map((x, i) => E.cents(47.1 + (x - 50) * .2 + i * .02))]], spike: ['Spike, then fade', line([[12, 51.9], [6, 51.2], [22, 48.4]], 9)] };
  const O = { market: ['Market', 'Trade right now at the best price available.'], limit: ['Limit', 'Trade only at your price or better.'], stop: ['Stop', 'When price reaches your stop, send a market order.'], 'stop-limit': ['Stop-limit', 'When price reaches your stop, send a limit order.'], trailing: ['Trailing stop', 'A stop that follows price at a fixed distance and never moves back.'] };
  const u = { type: 'stop', side: 'sell', m: 'gap', spread: .06, stop: 48.8, limit: 48.6, trail: .8 };
  main.innerHTML = `${b.html}<h1 tabindex="-1">Order types</h1><p class="lead">You place the order at the left edge of the chart. Change the order or the market and compare what you get.</p><div class="row" id="ty">${Object.entries(O).map(([k, o]) => `<button type="button" data-k="${k}">${o[0]}</button>`).join('')}</div><p id="what"></p><div class="two"><div><div class="chart"><div class="plot"><svg id="os" role="img"></svg></div></div><div id="res" aria-live="polite"></div></div><div class="box"><div class="fields one">${pick('om', 'Market', Object.entries(M).map(([k, m]) => [k, m[0]]), u.m)}${pick('os2', 'You want to', [['sell', 'Sell shares you own'], ['buy', 'Buy shares']], u.side)}</div><div class="fields" id="op"></div><label class="f"><span>${T('spread', 'Spread')}: <b id="spv"></b></span><input type="range" id="sp" min="0.01" max="0.5" step="0.01" value="${u.spread}"></label><p class="src" style="margin:10px 0 0">The shaded band runs from the best buyer to the best seller. Widen it to feel a thin market.</p></div></div><div class="end">${nextBtn(b)}</div>`;
  const svg = $('#os');
  function inputs() {
    const buy = u.side === 'buy'; Object.assign(u, buy ? { stop: 51, limit: u.type === 'limit' ? 49.3 : 51.2 } : { stop: 48.8, limit: u.type === 'limit' ? 51 : 48.6 });
    const f = { stop: ['stop', 'Stop price'], limit: ['limit', 'Limit price'], trail: ['trail', 'Trail distance'] }, need = { market: [], limit: ['limit'], stop: ['stop'], 'stop-limit': ['stop', 'limit'], trailing: ['trail'] }[u.type];
    $('#op').innerHTML = need.map(k => field('o-' + k, f[k][1], u[k], 'min="0.01" step="0.1"')).join('');
    need.forEach(k => { $('#o-' + k).oninput = e => { const v = parseFloat(e.target.value); if (v > 0) { u[k] = v; draw(); } }; });
  }
  function draw() {
    const mids = M[u.m][1], r = E.order(u, mids, u.spread), w = svg.parentNode.clientWidth, H = 300, half = u.spread / 2, buy = u.side === 'buy';
    const use = { market: [], limit: [['Limit', u.limit]], stop: [['Stop', u.stop]], 'stop-limit': [['Stop', u.stop], ['Limit', u.limit]], trailing: [] }[u.type];
    const vals = [...mids, ...use.map(x => x[1])], lo = Math.min(...vals) - .5, hi = Math.max(...vals) + .5, X = i => 10 + i / (mids.length - 1) * (w - 70), Y = p => 10 + (hi - p) / (hi - lo) * (H - 20);
    const pts = d => mids.map((m, i) => `${X(i)},${Y(m + d)}`);
    let s = ''; for (let p = Math.ceil(lo); p < hi; p++) s += `<line class="grid" x1="0" x2="${w - 56}" y1="${Y(p)}" y2="${Y(p)}"/><text class="ax" x="${w - 48}" y="${Y(p) + 4}">${f2(p)}</text>`;
    s += `<polygon class="zone" points="${pts(half).concat(pts(-half).reverse()).join(' ')}"/><polyline class="ov ink" points="${pts(0).join(' ')}"/>`;
    if (u.type === 'trailing') { let best = mids[0]; const t = mids.slice(0, r.i < 0 ? undefined : r.i + 1).map((m, i) => { best = buy ? Math.min(best, m) : Math.max(best, m); return `${X(i)},${Y(best + (buy ? u.trail : -u.trail))}`; }); s += `<polyline class="level" fill="none" points="${t.join(' ')}"/><text class="lab halo" x="14" y="${Y(mids[0] + (buy ? u.trail : -u.trail)) + (buy ? -8 : 18)}">Trailing stop</text>`; }
    use.forEach(([n, p], i) => { s += `<line class="level" x1="0" x2="${w - 56}" y1="${Y(p)}" y2="${Y(p)}"/><text class="lab halo" x="10" y="${Y(p) + (use.length > 1 && (buy ? i === 0 : i === 1) ? 17 : -7)}">${n} ${f2(p)}</text>`; });
    if (r.i >= 0) { const x = X(r.i), y = Y(r.price), e = x > w - 180; s += `<circle cx="${x}" cy="${y}" r="7" fill="var(--act)" stroke="var(--bg)" stroke-width="2"/><text class="lab halo" x="${x + (e ? -12 : 12)}" y="${y + (y > H - 40 ? -12 : 20)}" text-anchor="${e ? 'end' : 'start'}">Filled at ${f2(r.price)}</text>`; }
    svg.setAttribute('viewBox', `0 0 ${w} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = s;
    const cents = Math.abs(r.price - (r.trigger?.price ?? 50)) , note = r.i < 0
      ? r.trigger ? `The stop triggered at ${f2(r.trigger.price)}, but price was already past your limit. ${buy ? 'You bought nothing.' : 'You still own the shares while price keeps falling.'}` : `Price never reached your ${u.type === 'limit' ? 'limit' : 'stop'}, so nothing happened.`
      : u.type === 'market' ? `Filled at once at ${f2(r.price)}. The middle price was 50.00, so half the spread cost you ${f2(half)} per share.`
      : u.type === 'limit' ? `Filled at ${f2(r.price)}, which is your price or better. You had to wait, and it might not have come.`
      : u.type === 'stop-limit' ? `Triggered at ${f2(r.trigger.price)} and filled at ${f2(r.price)}, inside your limit.`
      : `Triggered at ${f2(r.trigger.price)} and filled at ${f2(r.price)}. Slippage was ${f2(cents)} per share, or ${usd(cents * 100, 2)} on 100 shares.${cents > .5 ? ' Price jumped over your stop, and the next available price was much worse.' : ''}`;
    svg.setAttribute('aria-label', note); $('#res').innerHTML = `<div class="fb"><b>${r.i < 0 ? 'Not filled' : 'Filled'}</b>${note}</div>`;
    $('#what').textContent = O[u.type][1]; $('#spv').textContent = f2(u.spread); $$('#ty button').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === u.type));
  }
  $$('#ty button').forEach(x => { x.onclick = () => { u.type = x.dataset.k; inputs(); draw(); tried('orders'); }; });
  $('#om').onchange = e => { u.m = e.target.value; draw(); tried('orders'); }; $('#os2').onchange = e => { u.side = e.target.value; inputs(); draw(); }; $('#sp').oninput = e => { u.spread = +e.target.value; draw(); };
  const ro = new ResizeObserver(draw); ro.observe(svg.parentNode); off.push(() => ro.disconnect());
  inputs(); draw();
};

const mine = () => Object.keys(S.plan.mine).filter(k => E.RULES[k]);
V.simulator = kind => {
  const go = kind ? 'simulator-' + kind : 'simulator', b = backTo(go), WARM = 24;
  const fresh = () => ({ seed: 1 + Math.floor(Math.random() * 1e6), kind: kind || '', i: WARM, pos: null, trades: 0, dayR: 0, lossAt: null, review: null, bal: 10000, broke: 0 });
  let m = S.ui.sim && S.ui.sim.kind === (kind || '') ? S.ui.sim : fresh(), c, ch, tm = null, speed = S.ui.speed || 700, form = null;
  main.innerHTML = `${b.html}<h1 tabindex="-1">Replay simulator</h1><p class="lead">A made-up session plays one candle at a time. Plan a trade, say how you feel, and log what you did. The coach stops you when something happens.</p>${mine().length ? `<details class="words" ${kind === 'plan' ? 'open' : ''}><summary>Your if-then rules (${mine().length})</summary><ul>${mine().map(k => `<li>${E.ruleText(k, S.plan.mine[k])}</li>`).join('')}</ul><p><a href="#lesson-plan">Change them</a></p></details>` : '<p>You have no trading rules yet. <a href="#lesson-plan">Choose three to five</a>, and the simulator checks each trade against them.</p>'}
    <div class="row"><button type="button" class="go" id="play">Play</button><button type="button" id="one">Next candle</button><span class="row" style="margin:0" role="group" aria-label="Speed">${[[1400, 'Slow'], [700, 'Normal'], [180, 'Fast']].map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('')}</span><button type="button" id="new">New session</button></div>
    <div class="two"><div><div id="ch"></div><div class="box coach" id="co"></div><div class="stats" id="st"></div></div><div class="box" id="tk"></div></div>`;
  const keep = () => { S.ui.sim = m; local(); };
  const last = () => c[m.i], over = () => m.i >= c.length - 1, entry = () => S.journal.find(e => e.id === m.review);
  const stop = () => { clearInterval(tm); tm = null; $('#play').textContent = 'Play'; };
  off.push(() => clearInterval(tm));
  const liveR = () => m.pos ? (last().c - m.pos.entry) * m.pos.dir / m.pos.unit : 0;
  // ----- the coach -----
  const helped = () => S.ui.coach !== false, seen = () => c.slice(0, m.i + 1), minR = () => Math.max(COACH.MINR, S.plan.mine.reward || 0), memo = () => m.coach ||= { n: 0, same: 0, last: -9, late: 0, told: [] };
  const coachBox = (html, btns = '', note = false) => {
    $('#co').innerHTML = `<h3>Coach</h3><div aria-live="polite">${html}</div><div class="row">${btns}</div>${note ? '<p class="src">Rules of thumb for made-up charts. They win less often on real ones. Not financial advice.</p>' : ''}`;
    if ($('#cog')) $('#cog').onclick = () => $('#play').click();
  };
  const goOn = '<button type="button" id="cog">Play on</button>', near = () => $('#co').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  function idle() {
    ch.set({ marks: [], levels: [], tools: ['volume', 'vwap'] }); $('#co').hidden = !!m.review || over(); if ($('#co').hidden) return;
    coachBox(!helped() ? '' : `<p>${m.pos ? 'Watching your trade.' : 'Watching the chart.'}</p>`, (helped() ? '<button type="button" id="coa">Ask the coach</button>' : '') + `<button type="button" id="cot">Turn coach ${helped() ? 'off' : 'on'}</button>`, helped());
    $('#cot').onclick = () => { S.ui.coach = !helped(); local(); idle(); };
    if ($('#coa')) $('#coa').onclick = () => { stop(); if (m.pos) coachBox(`<p>${COACH.hold(seen(), m.pos, memo().told).t}</p>`, goOn); else quiz(COACH.read(seen(), minR())); };
  }
  // Runs after every candle. It stops the replay only for something worth a look.
  function tick2() {
    if (!helped()) return; const k = memo();
    const halt = () => { stop(); keep(); if ($('#ch').classList.contains('full')) toast('The coach has something for you. Leave full screen to see it.'); };
    if (m.pos) { const h = COACH.hold(seen(), m.pos, k.told); if (!h.key) return idle(); k.told.push(h.key); halt(); idle(); coachBox(`<p>${h.t}</p>`, goOn); return near(); }
    const r = COACH.read(seen(), minR());
    if (!r.key || m.i - k.last < 4 || r.key === 'late' && k.late++) return idle();
    k.last = m.i; halt(); idle(); quiz(r); near();
  }
  // You answer first, then the coach does
  function quiz(r) {
    const W3 = [[1, 'Look to buy'], [-1, 'Look to sell short'], [0, 'Wait']];
    ch.set({ marks: [{ i: m.i }] }); coachBox(`<p><b>${r.key ? 'Something just happened.' : 'Read the chart.'}</b> What would you do now?</p><div class="row">${W3.map(([v, t]) => `<button type="button" data-w3="${v}">${t}</button>`).join('')}</div>`);
    $$('[data-w3]').forEach(x => { x.onclick = () => {
      const k = memo(), same = +x.dataset.w3 === r.act; k.n++; if (same) k.same++; keep();
      if (r.at) ch.set({ tools: ['volume', 'vwap', 'levels'], levels: [[r.at, r.hs.some(q => q[1] === r.at) ? 'Old high' : 'Old low']] });
      coachBox(`<div class="fb ${same ? 'ok' : ''}"><b>${same ? 'The coach agrees: ' + low1(W3.find(w => w[0] === r.act)[1]) : 'The coach would ' + low1(W3.find(w => w[0] === r.act)[1])}</b>${r.see} ${r.then}</div>`, (r.act ? '<button type="button" class="go" id="cop">Show a plan</button>' : '') + goOn, true); near();
      if (r.act) $('#cop').onclick = () => { fillPlan(r.plan); $('#cop').textContent = 'Open the ticket'; $('#cop').onclick = () => $('#tk').scrollIntoView({ block: 'start' }); $('#co .fb').insertAdjacentHTML('beforeend', `<p>${pays(r.plan, true).split('</b>')[0]}</b> It pays ${r.plan.ratio.toFixed(1)} times what you risk. These prices are in the ticket. Name the setup, then review it.</p>`); near(); };
    }; });
  }
  let fillPlan = () => {};
  function view() {
    ch.set({ c: c.slice(0, m.i + 1), plan: m.pos ? { entry: m.pos.entry, stop: m.pos.stop, target: m.pos.target } : form });
    $('#st').innerHTML = `<div><b>${f2(last().c)}</b>last price</div><div><b>${m.pos ? sgnR(liveR()) : 'None'}</b>open trade</div><div><b>${sgnR(m.dayR)}</b>closed today</div><div><b>${usd(m.bal, 2)}</b>paper account</div><div><b>${c.length - 1 - m.i}</b>candles left</div>`;
    $('#play').disabled = $('#one').disabled = over() || !!m.review; $$('[data-v]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.v === speed));
  }
  function close(price, how) {
    const p = m.pos, r = (price - p.entry) * p.dir / p.unit, pnl = (price - p.entry) * p.dir * p.shares;
    const e = { id: 't' + Date.now().toString(36), at: Date.now(), kind: 'trade', setup: p.setup, dir: p.dir, feel: p.feel, tags: p.tags, entry: p.entry, stop: p.stop0, target: p.target, exit: E.cents(price), shares: p.shares, r: Math.round(r * 100) / 100, pnl: E.cents(pnl), how, rules: null, after: '', note: '' };
    S.journal.unshift(e); m.bal = E.cents(m.bal + pnl); m.dayR += r; m.lossAt = r < 0 ? m.i : null; m.pos = null; m.review = e.id; stop(); keep(); saveEntry(e); panel(); view();
    if (b.l) tried(go);
  }
  function next() {
    if (over()) return stop();
    m.i++; const x = last(), p = m.pos;
    if (p) {
      const bad = p.dir > 0 ? x.l <= p.stop : x.h >= p.stop, good = p.dir > 0 ? x.h >= p.target : x.l <= p.target;
      if (bad) { close(p.dir > 0 ? Math.min(p.stop, x.o) : Math.max(p.stop, x.o), 'Stop'); return; }
      if (good) { close(p.target, 'Target'); return; }
    }
    if (over()) { stop(); if (m.pos) { close(x.c, 'End of session'); return; } panel(); }
    keep(); view(); follow(); tick2();
  }
  let follow = () => {};
  function panel() {
    const el = $('#tk'); follow = fillPlan = () => {}; form = null; idle();
    if (m.review && entry()) return review(el, entry());
    m.review = null;
    if (m.pos) return manage(el);
    const hb = COACH.habit(S.journal);
    if (over()) { el.innerHTML = `<h3>Session over</h3><p>You took ${m.trades} trade${m.trades === 1 ? '' : 's'} and finished at ${sgnR(m.dayR)}. ${m.trades && mine().length ? `Your own if-then rules were kept on ${m.trades - (m.broke || 0)} of them. ` : ''}Look at which rules you kept before you look at the money.</p>${memo().n ? `<p>You and the coach agreed ${memo().same} of ${memo().n} times.</p>` : ''}${hb ? `<div class="fb"><b>Work on this next</b>“${hb.tag}” came up in ${hb.n} of your last 10 trades. <a href="#lesson-${hb.lesson[0]}">${hb.lesson[1]}</a></div>` : ''}<div class="row"><a class="btn go" href="#journal">Open the journal</a></div>`; return; }
    ticket(el);
  }
  function ticket(el) {
    let dir = 1, touched = false;
    el.innerHTML = `<h3>Plan a paper trade</h3><div class="row"><button type="button" data-d="1">Long (price rises)</button><button type="button" data-d="-1">Short (price falls)</button></div><div class="fields">${pick('tSet', 'Setup you see', [['', 'Choose one'], ...SETUP_NAMES], '')}${pick('tFeel', 'How you feel', [['', 'Choose one'], ...FEELINGS], '')}</div><div class="fields">${field('tStop', T('stop', 'Stop'), '', 'step="0.01" min="0.01"')}${field('tTgt', 'Target', '', 'step="0.01" min="0.01"')}${field('tRisk', 'Risk (%)', S.ui.risk || 1, 'step="0.25" min="0.1" max="100"')}</div><div id="pre" aria-live="polite"></div><div class="row"><button type="button" class="go" id="rev">Review this trade</button><button type="button" id="hes">I froze and missed one</button></div>`;
    const fill = () => { if (touched) return; const a = E.atr(c, m.i) * 1.5, p = E.cents(last().c + dir * Math.max(.01, E.cents(last().c * .0002))); $('#tStop').value = f2(p - dir * a); $('#tTgt').value = f2(p + dir * a * 2); $$('[data-d]', el).forEach(x => x.setAttribute('aria-pressed', +x.dataset.d === dir)); };
    const undo = () => { form = null; $('#pre').innerHTML = ''; $('#rev').hidden = false; view(); };
    follow = () => { fill(); if (form) undo(); }; fill();
    fillPlan = pl => { dir = pl.dir; touched = false; fill(); touched = true; $('#tStop').value = f2(pl.stop); $('#tTgt').value = f2(pl.target); undo(); ch.set({ plan: { entry: pl.entry, stop: pl.stop, target: pl.target } }); };
    $$('[data-d]', el).forEach(x => { x.onclick = () => { dir = +x.dataset.d; touched = false; fill(); undo(); }; });
    ['tStop', 'tTgt'].forEach(i => { $('#' + i).oninput = () => { touched = true; undo(); }; });
    ['tRisk', 'tSet', 'tFeel'].forEach(i => { $('#' + i).oninput = undo; });
    $('#hes').onclick = () => { stop(); if (b.l) tried(go); const e = { id: 't' + Date.now().toString(36), at: Date.now(), kind: 'missed', setup: $('#tSet').value || 'Not named', dir, feel: 'Hesitant', tags: ['Hesitation'], r: null, pnl: null, rules: null, after: '', note: '' }; S.journal.unshift(e); saveEntry(e); toast('Logged a missed trade. Noticing it is the point.'); };
    $('#rev').onclick = () => {
      stop(); const setup = $('#tSet').value, feel = $('#tFeel').value, half = Math.max(.01, E.cents(last().c * .0002)), en = E.cents(last().c + dir * half), st = num('tStop'), tg = num('tTgt'), pct = num('tRisk');
      const z = E.size({ acct: m.bal, pct, entry: en, stop: st, target: tg }), bad = !setup || !feel ? 'Choose the setup you see and how you feel. If you cannot name a setup, pick “No clear setup”.' : !z || z.dir !== dir || !(z.r > 0) ? `For a ${dir > 0 ? 'long' : 'short'}, the stop goes ${dir > 0 ? 'below' : 'above'} ${f2(en)} and the target ${dir > 0 ? 'above' : 'below'} it.` : '';
      // Buying power in the simulator is twice the account, like a standard overnight margin account.
      const shares = z && Math.min(z.shares, Math.floor(m.bal * 2 / en));
      if (bad || !shares) { $('#pre').innerHTML = `<div class="fb no">${bad || 'Your risk budget does not cover one share. Move the stop closer or raise the risk a little.'}</div>`; return; }
      const fl = E.flags({ c, i: m.i, dir, riskPct: pct, rr: z.r, sinceLoss: m.lossAt === null ? null : m.i - m.lossAt, trades: m.trades, dayR: m.dayR });
      if (setup === 'No clear setup') fl.unshift({ k: 'No setup', t: 'You said there is no clear setup. What is the reason for this trade?' });
      if (feel !== 'Calm' && feel !== 'Hesitant') fl.push({ k: 'Mood check', t: `You named “${feel}”. Would you take this trade if you felt calm?` });
      const own = E.broken(S.plan.mine, { trades: m.trades, dayR: m.dayR, sinceLoss: m.lossAt === null ? null : m.i - m.lossAt, riskPct: pct, rr: z.r, left: c.length - 1 - m.i, setup, feel }), ck = helped() ? COACH.check(seen(), { dir, stop: st, target: tg }) : [], weak = ck.filter(x => !x.ok), halt = fl.length + own.length + weak.length;
      S.ui.risk = pct; form = { entry: en, stop: st, target: tg }; view(); $('#rev').hidden = true;
      $('#pre').innerHTML = `<p>${dir > 0 ? 'Buy' : 'Short'} <b>${shares} shares</b> at about ${f2(en)}. Risk ${usd(shares * z.dist, 2)} for ${z.r.toFixed(1)}R.${shares < z.shares ? ' Size was capped by buying power.' : ''}</p>${ck.length ? `<div class="fb ${weak.length ? 'no' : 'ok'}"><b>The coach checked your plan</b><ul>${ck.map(x => `<li><b style="display:inline">${x.ok ? 'Good.' : 'Fix.'}</b> ${x.t}</li>`).join('')}</ul></div>` : ''}${own.length ? `<div class="fb no"><b>This breaks your own plan</b><ul>${own.map(k => `<li>${E.ruleText(k, S.plan.mine[k])}</li>`).join('')}</ul></div>` : ''}${fl.length ? `<div class="fb no"><b>Pause before you click</b><ul>${fl.map(x => `<li><b style="display:inline">${x.k}.</b> ${x.t}</li>`).join('')}</ul></div>` : own.length || ck.length ? '' : '<div class="fb ok">No warnings. The plan fits the rules.</div>'}<div class="row"><button type="button" class="${halt ? '' : 'go'}" id="put">${halt ? 'Place it anyway' : 'Place paper trade'}</button><button type="button" class="${halt ? 'go' : ''}" id="pass">Stand aside</button></div>`;
      $('#pass').onclick = undo;
      $('#put').onclick = () => { m.pos = { dir, entry: en, stop: st, stop0: st, target: tg, unit: Math.abs(en - st), shares, setup, feel, tags: [...own.map(k => 'Own rule: ' + E.RULES[k].s), ...fl.map(x => x.k), ...weak.map(x => x.tag)] }; memo().told = []; m.trades++; if (own.length) m.broke = (m.broke || 0) + 1; keep(); panel(); view(); };
    };
  }
  function manage(el) {
    const p = m.pos;
    el.innerHTML = `<h3>${p.dir > 0 ? 'Long' : 'Short'} ${p.shares} shares from ${f2(p.entry)}</h3><p>${p.setup}. You felt ${low(p.feel)}.</p>${field('mv', 'Stop', f2(p.stop), 'step="0.01" min="0.01"')}<div class="row"><button type="button" id="mvb">Move stop</button><button type="button" id="cl">Close now</button></div><div id="mm" aria-live="polite"></div>`;
    $('#mvb').onclick = () => {
      const v = num('mv'), msg = t => { $('#mm').innerHTML = `<div class="fb">${t}</div>`; };
      if (!(v > 0) || (last().c - v) * p.dir <= 0) return msg('The stop has to stay on the losing side of the current price. To exit now, use Close now.');
      const wide = (p.stop - v) * p.dir > 0; p.stop = v; if (wide && !p.tags.includes('Widened stop')) p.tags.push('Widened stop'); keep(); view();
      msg(wide ? 'You moved your stop further away. That turns a planned loss into a bigger one. It is noted in your journal.' : 'Stop moved. Your risk is smaller now.');
    };
    $('#cl').onclick = () => { p.tags.push('Closed by hand'); close(E.cents(last().c - p.dir * Math.max(.01, last().c * .0002)), 'Closed by hand'); };
  }
  function review(el, e) {
    el.innerHTML = `<h3>${e.how}: ${sgnR(e.r)} (${usd(e.pnl, 2)})</h3><p>Before the next candle, be honest about how you traded. The result does not matter here.</p>${helped() ? `<div class="fb"><b>Coach</b>${COACH.after(e)}</div>` : ''}${e.tags.length ? `<p class="src">The simulator noticed: ${e.tags.map(low).join(', ')}.</p>` : ''}${RULES.map((r, i) => `<label class="c"><input type="checkbox" id="rl${i}">${r}</label>`).join('')}<div class="fields">${pick('af', 'How you feel now', ['Calm', 'Relieved', 'Frustrated', 'Excited', 'Want it back'], 'Calm')}</div><label class="f">What would you do differently?<textarea id="nt" rows="3" maxlength="600"></textarea></label><div class="row"><button type="button" class="go" id="sv">Save to journal</button></div>`;
    $('#sv').onclick = () => { e.rules = RULES.map((_, i) => $('#rl' + i).checked); e.after = $('#af').value; e.note = $('#nt').value.trim(); saveEntry(e); m.review = null; keep(); panel(); view(); toast(e.after === 'Want it back' ? 'Saved. Wait three candles before you plan another trade.' : 'Saved to journal.'); };
  }
  function start() { c = E.session(m.seed, m.kind); $('#ch').innerHTML = ''; ch = chart($('#ch'), { c: c.slice(0, m.i + 1), slots: c.length, tools: ['volume', 'vwap'], draw: { list: m.draw, change: l => { m.draw = l; keep(); } }, acts: [['Next candle', () => $('#one').click()]], label: 'Simulated session replay' }); panel(); view(); }
  $('#play').onclick = () => { if (tm) return stop(); tm = setInterval(next, speed); $('#play').textContent = 'Pause'; };
  $('#one').onclick = () => { stop(); next(); };
  $$('[data-v]').forEach(x => { x.onclick = () => { speed = S.ui.speed = +x.dataset.v; local(); if (tm) { clearInterval(tm); tm = setInterval(next, speed); } view(); }; });
  $('#new').onclick = () => { stop(); const old = m; m = fresh(); keep(); start(); if (old.pos) toast('New session started. Your open trade was dropped.', 'Undo', () => { if (!$('#tk')) return; stop(); m = old; keep(); start(); }); };
  start();
};

V.journal = () => {
  const J = S.journal, ui = S.ui.jr || 'All', T2 = J.filter(e => e.kind === 'trade'), rated = T2.filter(e => e.rules), kept = e => e.rules.filter(Boolean).length;
  const avg = a => a.length ? a.reduce((x, e) => x + e.r, 0) / a.length : null, full = rated.filter(e => kept(e) === RULES.length), broke = rated.filter(e => kept(e) < RULES.length);
  const feels = FEELINGS.map(f => [f, T2.filter(e => e.feel === f)]).filter(x => x[1].length), mx = Math.max(.01, ...feels.map(x => Math.abs(avg(x[1]))));
  const show = v => v === null ? 'No data' : sgnR(v), list = J.filter(e => ui === 'All' || (ui === 'Missed' ? e.kind === 'missed' : e.feel === ui));
  main.innerHTML = `<h1 tabindex="-1">Trading journal</h1><p class="lead">Your rules come first here, and your results second.</p>${J.length ? `<div class="box"><div class="big">${rated.length ? Math.round(rated.reduce((a, e) => a + kept(e), 0) / (rated.length * RULES.length) * 100) + '%' : 'No data'}</div><p>of your rules kept across ${rated.length} reviewed trade${rated.length === 1 ? '' : 's'}</p><div class="stats"><div><b>${show(avg(full))}</b>average when you kept every rule (${full.length})</div><div><b>${show(avg(broke))}</b>average when you broke at least one (${broke.length})</div><div><b>${J.length - T2.length}</b>setups missed through hesitation</div></div>${feels.length ? `<h3>Average result by how you felt going in</h3><div class="bars">${feels.map(([f, a]) => { const v = avg(a); return `<div><span>${f} (${a.length})</span><i class="${v < 0 ? 'neg' : ''}" style="width:${Math.max(1, Math.abs(v) / mx * 100)}%"></i><span>${sgnR(v)}</span></div>`; }).join('')}</div>` : ''}${T2.length < 20 ? `<p class="src">With ${T2.length} trade${T2.length === 1 ? '' : 's'}, these numbers are mostly luck. Look for patterns after 20 or more.</p>` : ''}</div>
    <div class="row"><label class="f">Show<select id="jf">${['All', ...FEELINGS, 'Missed'].map(f => `<option ${f === ui ? 'selected' : ''}>${f}</option>`).join('')}</select></label><button type="button" id="csv" style="align-self:end">Copy as CSV</button><a class="btn go" style="align-self:end" href="#simulator">Back to the simulator</a></div>
    ${list.map(e => `<article class="ent"><header><b>${esc(e.setup)}${e.kind === 'trade' ? `, ${e.dir > 0 ? 'long' : 'short'}` : ''}</b><b>${e.kind === 'trade' ? `${sgnR(e.r)} (${usd(e.pnl, 2)})` : 'Missed'}</b><span class="meta">${new Date(e.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span><button type="button" class="link" data-x="${esc(e.id)}">Delete</button></header><p class="meta">Felt ${esc(low(e.feel))}${e.after ? `, then ${esc(e.after.toLowerCase())}` : ''}.${e.kind === 'trade' ? ` ${esc(e.how)} at ${f2(e.exit)}. ${e.rules ? `Kept ${kept(e)} of ${RULES.length} rules${kept(e) < RULES.length ? `. Not kept: ${RULES.filter((_, i) => !e.rules[i]).map(r => `“${r}”`).join(', ')}` : ''}.` : 'Not reviewed.'}` : ''}${e.tags.length ? ` Noticed: ${esc(e.tags.join(', ').toLowerCase())}.` : ''}</p>${e.note ? `<p>${esc(e.note)}</p>` : ''}</article>`).join('') || '<p>No entries with that feeling yet.</p>'}`
    : '<div class="box"><h2>No entries yet</h2><p>Every paper trade you close in the simulator lands here with your setup, your mood and the rules you kept. You can also log trades you froze on.</p><a class="btn go" href="#simulator">Open the simulator</a></div>'}`;
  if (!J.length) return;
  $('#jf').onchange = e => { S.ui.jr = e.target.value; local(); V.journal(); };
  $$('[data-x]').forEach(b => { b.onclick = () => { const e = S.journal.find(x => x.id === b.dataset.x); dropEntry(e); V.journal(); toast('Entry deleted.', 'Undo', () => { S.gone = S.gone.filter(x => x !== e.id); S.journal = [...S.journal, e].sort((a, b2) => b2.at - a.at); saveEntry(e); if (location.hash === '#journal') V.journal(); }); }; });
  $('#csv').onclick = async () => {
    // A leading apostrophe stops spreadsheets running a note that starts like a formula.
    const q = v => { const s = String(v ?? ''); return `"${(/^[=+@\t\r]/.test(s) || /^-\D/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
    const rows = [['Date', 'Type', 'Setup', 'Direction', 'Feeling before', 'Feeling after', 'Entry', 'Stop', 'Target', 'Exit', 'Shares', 'R', 'Profit', 'Rules kept', 'Noticed', 'Note'], ...J.map(e => [new Date(e.at).toLocaleString(), e.kind, e.setup, e.dir > 0 ? 'long' : 'short', e.feel, e.after, e.entry, e.stop, e.target, e.exit, e.shares, e.r, e.pnl, e.rules ? kept(e) + ' of ' + RULES.length : '', e.tags.join('; '), e.note])];
    try { await navigator.clipboard.writeText(rows.map(r => r.map(q).join(',')).join('\n')); toast('Copied. Paste it into any spreadsheet.'); } catch { toast('Your browser blocked copying.'); }
  };
};

const topicPick = (id, extra) => `<label class="f" style="max-width:360px"><span>Topic</span><select id="${id}">${extra}${R.TOPICS.map((x, i) => `<option value="${i}">${x.t} (${x.keys.length})</option>`).join('')}</select></label>`;
V.glossary = () => {
  const all = Object.keys(TERMS).filter(k => k !== 'lsweep').sort((a, b) => TERMS[a][0].localeCompare(TERMS[b][0]));
  main.innerHTML = `<h1 tabindex="-1">Glossary</h1><p class="lead">${all.length} trading words in plain English.</p><label class="f" style="max-width:360px"><span>Search</span><input class="in" id="gs" type="search" autocomplete="off"></label>${topicPick('gt', '<option value="">All topics</option>')}<div class="row"><a class="btn" id="gq"></a></div><dl class="gloss" style="margin-top:24px"></dl>`;
  const draw = () => {
    const q = $('#gs').value.trim().toLowerCase(), t = $('#gt').value, keys = t ? R.TOPICS[t].keys : null;
    $('#gq').href = '#vocab' + (t && '-' + t); $('#gq').textContent = t ? 'Quiz me on this topic' : 'Take a vocab quiz';
    $('.gloss').innerHTML = all.filter(k => (!keys || keys.includes(k)) && TERMS[k].join(' ').toLowerCase().includes(q)).map(k => `<dt>${TERMS[k][0]}</dt><dd>${TERMS[k][1]}</dd>`).join('') || '<p>No match. Try a shorter word, or all topics.</p>';
  };
  $('#gs').oninput = $('#gt').onchange = draw; draw();
};

V.vocab = arg => {
  const missed = R.weak(S.mem).filter(x => x.kind === 'term').map(x => x.key), learned = R.ITEMS.filter(x => x.kind === 'term' && x.l && S.done[x.l.id]).map(x => x.key), every = R.TOPICS.flatMap(x => x.keys);
  const sets = { all: every, learned, missed };
  main.innerHTML = `<h1 tabindex="-1">Vocab quiz</h1><p class="lead">Up to ten words at a time. The ones you know least come first.</p>${topicPick('vt', `${missed.length ? `<option value="missed">Words I have missed (${missed.length})</option>` : ''}${learned.length ? `<option value="learned">Words from finished lessons (${learned.length})</option>` : ''}<option value="all">All words (${every.length})</option>`)}<div class="row"><button type="button" class="go" id="vs">Start</button><a class="btn" href="#glossary">Read the definitions first</a></div>`;
  if (R.TOPICS[arg]) $('#vt').value = arg;
  $('#vs').onclick = () => { const v = $('#vt').value; run(sets[v] || R.TOPICS[v].keys); };

  function run(keys) {
    const qs = R.vocab(keys, S.mem), bad = []; let n = 0;
    main.innerHTML = '<h1 tabindex="-1">Vocab quiz</h1><p class="crumb" id="ct"></p><div class="quiz box" id="rv"></div><div id="after" class="row"></div>';
    const step = () => {
      if (n === qs.length) return end();
      const q = qs[n]; $('#ct').textContent = `${n + 1} of ${qs.length}`; $('#after').innerHTML = '';
      ask($('#rv'), q, ok => {
        S.mem[q.id] = R.nextWord(S.mem[q.id], ok, today()); save(); nav(); if (!ok) bad.push(q.k); n++;
        $('#after').innerHTML = `<button type="button" class="go" id="nx">${n < qs.length ? 'Next' : 'Finish'}</button>`; $('#nx').onclick = step; $('#nx').focus({ preventScroll: true });
      });
      const f = $('legend', $('#rv')); f.tabIndex = -1; f.focus({ preventScroll: true }); $('#ct').scrollIntoView({ block: 'nearest' });
    };
    const end = () => {
      main.innerHTML = `<h1 tabindex="-1">Vocab quiz</h1><p class="lead">You got ${qs.length - bad.length} of ${qs.length}.</p>${bad.length ? `<p>These come back in your <a href="#review">daily review</a> tomorrow. Read them once more now.</p><dl class="gloss">${bad.map(k => `<dt>${TERMS[k][0]}</dt><dd>${TERMS[k][1]}</dd>`).join('')}</dl>` : '<p>No misses. You will see these again in your <a href="#review">daily review</a>, after a longer wait.</p>'}<div class="row">${bad.length ? '<button type="button" class="go" id="vr">Try the missed ones again</button>' : ''}<button type="button" id="vm">New quiz</button></div>`;
      if (bad.length) $('#vr').onclick = () => run(bad);
      $('#vm').onclick = () => V.vocab(arg); scrollTo(0, 0); $('h1', main).focus({ preventScroll: true });
    };
    step(); scrollTo(0, 0);
  }
};

// One lookalike question. only = the type being learned (yes or no, with the level drawn in). Without it: name the type, no hints.
function drillQ(el, d, only, done) {
  const set = DRILLS[D.setOf(d.type)], names = Object.keys(set.types), [name, rule] = set.types[d.type], level = D.line(d);
  el.innerHTML = '<div class="dc" style="margin-bottom:14px"></div><div class="dq"></div>';
  const ch = chart($('.dc', el), { c: d.c, tools: ['volume', 'levels'], levels: only ? [level] : [], marks: [{ i: d.hit }], label: 'Chart with one marked candle', ...(d.h && { time: i => clock(i, d.h.t0), unit: ' coins' }) });
  const why = `${only && d.type !== only ? `This is a different one: ${low1(name)}.` : ''} ${rule}${d.h ? ` This is a real chart: ${COIN[d.h.sym].replace(/,$/, '')}, ${d.h.day}.` : ''}`;
  ask($('.dq', el), only ? { q: `Is this one: ${low1(set.types[only][0])}?`, a: ['Yes', 'No'], c: +(d.type !== only), keep: true, why } : { q: set.q, a: names.map(k => set.types[k][0]), c: names.indexOf(d.type), why }, ok => {
    ch.set({ levels: [level, ...(d.open ? [[d.open, 'The run started here']] : [])] }); done(ok);
  });
}
const low1 = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
V.drills = arg => {
  const [id, st] = (arg || '').split('-'), set = Object.hasOwn(DRILLS, id) && DRILLS[id], head = '<h1 tabindex="-1">Lookalike drills</h1>', at = k => S.drills[k] || 0;
  if (!set || !(st === 'mix' ? at(id) >= D.learn(id).length : +st <= at(id) && D.learn(id)[st])) {
    main.innerHTML = `${head}<p class="lead">These patterns are easy to mix up. Learn one type at a time, then tell them apart with no hints.</p>${D.SETS.map(k => {
      const ls = D.learn(k), n = at(k), step = (href, t, on, next) => on ? `<a class="btn ${next ? 'go' : ''}" href="#drills-${k}-${href}">${t}</a>` : `<button type="button" disabled>${t}</button>`;
      return `<section class="box"><h2 style="margin-top:0">${DRILLS[k].t}</h2><p>${DRILLS[k].s}</p><div class="row">${ls.map((t, i) => step(i, `${DRILLS[k].types[t][0]}${i < n ? ' (passed)' : ''}`, i <= n, i === n)).join('')}${step('mix', 'Mixed', n >= ls.length, n >= ls.length)}</div></section>`;
    }).join('')}<p class="src">Pass a type with ${D.PASS} right out of 6. Mixed opens once you have passed them all. Some charts are real and some are simulated.</p>`;
    return;
  }
  const mix = st === 'mix', me = !mix && D.learn(id)[st], used = new Set();
  if (mix) return run();
  const ex = D.make(me, Math.floor(Math.random() * 1e6)), [name, rule] = set.types[me];
  main.innerHTML = `${head}<p class="crumb">${set.t}</p><div class="box"><h2 style="margin-top:0">${name}</h2><p>${rule}</p><div id="ex"></div></div><div class="row"><button type="button" class="go" id="go">Start: 6 charts</button><a class="btn" href="#drills">All drills</a></div>`;
  chart($('#ex'), { c: ex.c, tools: ['volume', 'levels'], levels: [D.line(ex), ...(ex.open ? [[ex.open, 'The run started here']] : [])], marks: [{ i: ex.hit }], label: `Example: ${name}` });
  $('#go').onclick = run;

  function run() {
    const list = D.round(id, mix ? null : +st), miss = []; let n = 0; used.clear();
    main.innerHTML = `${head}<p class="crumb" id="ct"></p><div class="quiz box" id="rv"></div><div id="after" class="row"></div>`;
    const step = () => {
      off.forEach(f => f()); off = [];
      if (n === list.length) return end();
      const type = list[n]; $('#ct').textContent = `${set.t} ${n + 1} of ${list.length}`; $('#after').innerHTML = '';
      drillQ($('#rv'), D.draw(type, used), me, ok => {
        if (mix) { S.mem['d-' + type] = R.nextWord(S.mem['d-' + type], ok, today()); save(); nav(); }
        if (!ok) miss.push(type); n++;
        $('#after').innerHTML = `<button type="button" class="go" id="nx">${n < list.length ? 'Next' : 'Finish'}</button>`; $('#nx').onclick = step; $('#nx').focus({ preventScroll: true });
      });
      const f = $('legend', $('#rv')); f.tabIndex = -1; f.focus({ preventScroll: true }); $('#ct').scrollIntoView({ block: 'nearest' });
    };
    const end = () => {
      const right = list.length - miss.length, pass = !mix && right >= D.PASS, ls = D.learn(id);
      if (pass) { S.drills[id] = Math.max(at(id), +st + 1); save(); }
      const next = +st + 1 < ls.length ? [`${id}-${+st + 1}`, `Next: ${set.types[ls[+st + 1]][0]}`] : [`${id}-mix`, 'Next: mixed']; // only used after a pass
      const again = `<button type="button" class="${pass ? '' : 'go'}" id="ag">${mix ? 'Another ten' : 'Try six more'}</button>`;
      main.innerHTML = `${head}<p class="lead">You got ${right} of ${list.length}.${mix ? '' : pass ? ` That passes this step.` : ` You need ${D.PASS} to pass this step.`}</p>${mix && miss.length ? `<p>Read the rule for ${new Set(miss).size === 1 ? 'the one' : 'each one'} you missed:</p><dl class="gloss">${[...new Set(miss)].map(t => `<dt>${set.types[t][0]}</dt><dd>${set.types[t][1]}</dd>`).join('')}</dl><p>${miss.length === 1 ? 'It comes' : 'They come'} back in your <a href="#review">daily review</a> tomorrow.</p>` : ''}<div class="row">${pass ? `<a class="btn go" href="#drills-${next[0]}">${next[1]}</a>` : ''}${again}<a class="btn" href="#drills">All drills</a></div>`;
      $('#ag').onclick = run; scrollTo(0, 0); $('h1', main).focus({ preventScroll: true });
    };
    step(); scrollTo(0, 0);
  }
};

// ---------- pattern school ----------
// One page per pattern, away from the lessons: find it, see what can follow, watch it get messy, then five yes-or-no charts.
const PS = { pass: 4, key: id => 'p_' + id, done: id => !!S.drills['p_' + id], both: id => { const [a, b] = [P.name(id, false), P.name(id, true)]; return a === b || SHAPES[id].solo ? a : a + ' and ' + low1(b); } };
const span = g => Array.from({ length: g.hit - g.from + 1 }, (_, i) => ({ i: g.from + i })), pct = x => Math.round(x * 100) + '%';
const measured = g => g.xa ? `<p class="src">Measured on this chart: B goes back ${pct(g.xa[0])} of X to A. D goes back ${pct(g.xa[1])}.</p>` : '';
const shapeOpts = (g, lines) => ({ c: g.c, marks: P.candle(g.id) ? span(g) : [], lines: lines ? g.lines : [], dots: lines || g.xa || g.id === 'abcd' ? g.dots : [], levels: [], tools: ['volume'], label: 'Made-up chart for pattern practice' });
// One pattern question on a chart. The lines are drawn in once it is answered.
function shapeQ(el, x, done) {
  el.innerHTML = '<div class="dc" style="margin-bottom:14px"></div>' + measured(x.g) + '<div class="dq"></div>';
  const ch = chart($('.dc', el), shapeOpts(x.g)); ask($('.dq', el), x, ok => { ch.set({ lines: x.g.lines, dots: x.g.dots }); done(ok); }); return ch;
}
// A run of questions with a count and a finish
function shapeRound(el, list, end, ct) {
  let n = 0, right = 0; const miss = [];
  el.innerHTML = '<p class="crumb rc"></p><div class="quiz box rq"></div><div class="row rn"></div>';
  const step = () => {
    $('.rc', el).textContent = (ct || '') + (n + 1) + ' of ' + list.length; $('.rn', el).innerHTML = '';
    const x = list[n](); shapeQ($('.rq', el), x, ok => {
      n++; right += ok; if (!ok) miss.push(x.id || x.g.id); x.got?.(ok);
      $('.rn', el).innerHTML = `<button type="button" class="go">${n < list.length ? 'Next' : 'Finish'}</button>`; const b = $('.rn button', el); b.onclick = () => { if (n === list.length) return end(right, miss); step(); const f = $('legend', el); f.tabIndex = -1; f.focus({ preventScroll: true }); $('.rc', el).scrollIntoView({ block: 'nearest' }); }; b.focus({ preventScroll: true });
    });
  };
  step();
}
const learnShape = id => ok => { S.mem['g-' + id] = R.nextWord(S.mem['g-' + id], ok, today()); save(); nav(); };

V.patterns = id => {
  if (id === 'vague') return vaguePage();
  if (id === 'mix') return mixPage();
  if (Object.hasOwn(SHAPES, id || '')) return shapePage(id);
  const next = P.ids.find(k => !PS.done(k)), n = P.ids.filter(PS.done).length;
  const pic = k => { const g = P.make(k, 7, { m: 0 }), c = P.candle(k) ? g.c.slice(Math.max(0, g.from - 5)) : g.c; return mini(c.map(x => [x.o, x.h, x.l, x.c]), 84, 170 / c.length); };
  main.innerHTML = `<h1 tabindex="-1">Pattern school</h1><p class="lead">One page per pattern. Find it, see why it forms and what can come next, then spot it when it is messy.</p>
    <div class="row">${next ? `<a class="btn go" href="#patterns-${next}">${n ? 'Next' : 'Start'}: ${PS.both(next)}</a>` : ''}<a class="btn" href="#patterns-vague">Spot vague patterns</a><a class="btn" href="#patterns-mix">Mixed practice</a></div>
    <p class="crumb">${n} of ${P.ids.length} learned. Most pages teach a pattern and its upside-down twin.</p>
    ${Object.entries(SHAPE_GROUPS).map(([g, t]) => `<h2>${t}</h2><ul class="labs shapes">${P.ids.filter(k => SHAPES[k].g === g).map(k => `<li><a href="#patterns-${k}">${pic(k)}<b>${tick(PS.done(k))}${PS.both(k)}</b></a></li>`).join('')}</ul>`).join('')}
    <h2>More patterns in other places</h2><ul><li><a href="#lesson-formations">Breakouts and pullbacks</a></li><li><a href="#drills">Sweeps, false breaks and reversals</a></li><li><a href="#ict">ICT and smart money patterns</a></li></ul>
    <details class="words"><summary>Do patterns really work?</summary><p>The evidence is mixed. A <a href="https://mro.massey.ac.nz/bitstreams/7afc8049-23a1-4fe9-ac3a-792d6403ef1c/download">study of Dow Jones stocks</a> found no value in trading candle patterns. <a href="https://www.nber.org/papers/w7613">Another study</a> found that some chart shapes do carry a little information. The <a href="https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr42.html">New York Fed</a> found that trading head and shoulders in stocks did not pay.</p><p>Counts of what each pattern did come from <a href="https://www.thepatternsite.com/CandlePerformers.html">Thomas Bulkowski’s site</a>. They leave out trading costs. All charts here are made up.</p></details>`;
};

// The trade in four plain rules. d is the direction the chart points: 1 up, -1 down, 0 either.
function rules(id, d) {
  const s = SHAPES[id], own = P.candle(id), up = d > 0, short = T('short', 'Sell short');
  return [
    ['Get in', !d ? `buy when price goes above the top of it. ${short} when price goes below the bottom.` : `${up ? 'buy' : T('short', 'sell short')} when ${own ? `price goes ${up ? 'above its highest' : 'below its lowest'} point` : s.gap ? 'the candle that jumps away closes' : s.turn ? 'the first candle after the last point closes back the other way' : id === 'exhaustion' ? 'a candle closes back through the gap' : `a candle closes ${up ? 'above' : 'below'} the line`}.${up ? '' : ' If you already own it, this is where you sell.'}`],
    ['Get out if wrong', own ? 'just past the other end of the pattern.' : `when price goes ${up ? 'below' : 'above'} the stop, just past the point where the idea fails.`],
    ['Hold until', own ? 'you have made twice what you risked, or price reaches the next big level.' : HOLD_AT[id] ? `price ${HOLD_AT[id]}.` : `price has moved ${HOLD[id] || 'as far as the pattern is tall'}, measured from the ${s.gap || id === 'exhaustion' ? 'edge of the gap' : 'break'}.`],
    ['Neither by the end of the day', 'close the trade.'],
  ];
}
const pays = (pl, own) => `<b>${pl.s > 0 ? 'Buy' : 'Sell short'} at ${E.price(pl.entry)}. Out at ${E.price(pl.stop)} if wrong. Take profit at ${E.price(pl.target)}.</b> This pays ${pl.ratio.toFixed(1)} times what you risk. ${own || pl.ratio >= P.MINR ? 'That passes the 1.5 rule used in this course.' : `This course asks for at least 1.5, so wait for ${E.price(pl.better)} or better, or skip it.`}`;

function shapePage(id) {
  const s = SHAPES[id], own = P.candle(id), i = P.ids.indexOf(id), next = P.ids[i + 1], names = [P.name(id, false), P.name(id, true)], tabs = s.solo ? null : names[0] !== names[1] ? names : s.tg;
  let flip = false, m = 0, g, found, timer; const seed = () => 1 + Math.floor(Math.random() * 1e6), say = t => P.say(t, flip);
  off.push(() => clearInterval(timer));
  main.innerHTML = `<p class="crumb"><a href="#patterns">Pattern school</a>: ${SHAPE_GROUPS[s.g]}</p><h1 tabindex="-1">${PS.both(id)}</h1><p class="lead" id="look"></p>
    ${tabs ? `<div class="row" id="tabs" role="group" aria-label="Which way up">${tabs.map((t, k) => `<button type="button" data-k="${k}">${t}</button>`).join('')}</div>` : ''}
    <h2>1. Find it</h2><p id="task"></p><div id="c1"></div><div id="ms"></div><div id="fb" aria-live="polite"></div><div class="row"><button type="button" id="sh">Show me</button><button type="button" id="nw">New chart</button></div>
    <h2>2. What comes next?</h2><p><b>Why it forms:</b> <span id="why"></span></p><p><b>What to expect:</b> <span id="nx"></span></p>
    <h2>3. When to buy or sell</h2><ul class="points" id="pl"></ul><div class="row"><button type="button" id="dp">Draw this plan</button><button type="button" id="w1">${s.d === 0 ? 'If price goes up' : 'When it works'}</button><button type="button" id="w0">${s.d === 0 ? 'If price goes down' : 'When it fails'}</button></div><div class="quiz" id="yt"><button type="button" class="go" id="yg">Your turn: plan one</button></div><p class="src">Practice rules for made-up charts. Not financial advice.</p>
    <h2>4. Make it messy</h2><div class="row" id="mm" role="group" aria-label="How messy">${['Clear', 'Rough', 'Vague'].map((t, k) => `<button type="button" data-m="${k}">${t}</button>`).join('')}</div><p><b>What must still be there:</b> <span id="kp"></span></p><div id="c2"></div>
    <h2>5. Is it one?</h2><div id="rd"><p>Five charts, from clear to vague. Some only look like it.</p><div class="row"><button type="button" class="go" id="go">Start: 5 charts</button></div></div>
    <div class="end">${next ? `<a class="btn" href="#patterns-${next}">Next: ${PS.both(next)}</a>` : ''}<a class="btn" href="#patterns">All patterns</a></div>`;
  const fb = (ok, t) => { $('#fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><b>${ok ? 'That is it' : 'Not there'}</b>${t}</div>`; };
  const reveal = () => { found = true; c1.set({ marks: own ? span(g) : [{ i: g.hit }], lines: g.lines, dots: g.dots }); };
  const c1 = chart($('#c1'), { ...shapeOpts(P.make(id, 1)), onPick: k => {
    if (found) return; const ok = own ? k >= g.from && k <= g.hit : Math.abs(k - g.hit) < (s.turn ? 3 : 2);
    if (ok) { reveal(); return fb(true, own ? 'The marked candles make the pattern.' : s.turn ? 'It finishes here and turns.' : 'This candle closes past the line, which completes the pattern.'); }
    c1.set({ marks: [{ i: k, cls: 'no' }] }); fb(false, own ? 'Read the first line on this page again, then look for that shape.' : s.turn ? 'Look for the last point, where price turns back.' : 'Find the whole shape first. Then look for the first strong close outside it.');
  } });
  const c2 = chart($('#c2'), shapeOpts(P.make(id, 1), true));
  const deal = () => { clearInterval(timer); found = false; g = P.make(id, seed(), { m: 0, flip, tail: own ? 4 + Math.floor(Math.random() * 6) : 7 }); $('#fb').innerHTML = ''; $('#ms').innerHTML = measured(g); c1.set({ ...shapeOpts(g), marks: [], dots: s.xa || id === 'abcd' ? g.dots.slice(0, -1) : [], slots: 0, plan: null }); };
  const mess = () => { $$('#mm button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === m)); c2.set(shapeOpts(P.make(id, seed(), { m, flip }), true)); };
  const text = () => {
    $('#look').textContent = say(s.look); $('#why').textContent = say(s.why); $('#nx').textContent = say(s.next); $('#kp').textContent = say(s.keep);
    $('#task').textContent = own ? 'It is hiding in this chart. Tap any candle in it.' : s.turn ? 'Tap the candle where it finishes and turns.' : 'Tap the candle that completes it: the first strong close outside the shape.';
    $$('#tabs button').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.k === flip)); deal(); mess();
    $('#pl').innerHTML = rules(id, g.d).map(([a, b]) => `<li><b>${a}:</b> ${b}</li>`).join(''); turn();
  };
  // Draws the plan, then what followed, a few candles at a time, until the trade ends
  const lines = pl => ({ entry: pl.entry, stop: pl.stop, target: pl.target });
  const play = works => {
    clearInterval(timer); if (!found) reveal(); $('#fb').innerHTML = '';
    const base = g.c.slice(0, g.hit + 1), { c: more, plan: pl, won } = P.after({ ...g, c: base }, works, seed()); let n = calm ? more.length : 0;
    const show = () => c1.set({ c: base.concat(more.slice(0, n)), slots: base.length + more.length + 6, plan: lines(pl) });
    const end = () => { $('#fb').innerHTML = `<div class="fb ${won ? 'ok' : 'no'}"><b>${won ? 'Take profit' : 'Get out'} at ${E.price(won ? pl.target : pl.stop)}</b>${won ? `This trade made ${pl.ratio.toFixed(1)} times what it risked. Real ones often stop short of the target.` : 'This trade lost what it risked, and no more. That is what the stop is for.'}</div>`; };
    show(); $('#c1').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); if (calm) return end();
    timer = setInterval(() => { n++; show(); if (n >= more.length) { clearInterval(timer); end(); } }, 130);
  };
  $('#dp').onclick = () => {
    clearInterval(timer); if (!found) reveal(); $('#fb').innerHTML = ''; const pl = P.plan(g); c1.set({ c: g.c.slice(0, g.hit + 1), slots: g.hit + 13, plan: lines(pl) }); $('#c1').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    $('#fb').innerHTML = `<div class="fb">${pays(pl, own)}</div>`;
  };
  // Three quick questions on a new chart: which way, which line is the stop, which line is the target. Practice only, not graded.
  const turn = () => {
    $('#yt').innerHTML = '<button type="button" class="go" id="yg">Your turn: plan one</button>'; $('#yg').onclick = () => {
      const f = !s.solo && Math.random() < .5, q = P.make(id, seed(), { m: 1, flip: f }), up = Math.random() < .5, pl = P.plan(q, up), abc = [['stop', pl.stop], ['entry', pl.entry], ['target', pl.target]].sort((a, b) => b[1] - a[1]), at = k => abc.findIndex(z => z[0] === k), buy = pl.s > 0;
      $('#yt').innerHTML = '<div class="dc" style="margin-bottom:14px"></div><div class="dq"></div><div class="row yn"></div>';
      const ch = chart($('#yt .dc'), { ...shapeOpts(q, true), slots: q.hit + 13 });
      const next = (t, fn) => { $('.yn').innerHTML = `<button type="button" class="go" style="width:auto">${t}</button>`; const b = $('.yn button'); b.onclick = () => { $('.yn').innerHTML = ''; fn(); const l = $('#yt legend'); if (l) { l.tabIndex = -1; l.focus({ preventScroll: true }); } }; b.focus({ preventScroll: true }); };
      const pick = (k, t, why, then) => { ch.set({ levelEnd: true, tools: ['volume', 'levels'], levels: abc.map((z, i) => ['ABC'[i] + ':', z[1]]).map(([n, p]) => [p, n]) }); ask($('#yt .dq'), { q: t, a: ['Line A', 'Line B', 'Line C'], keep: true, c: at(k), why }, then); };
      ask($('#yt .dq'), q.d ? { q: 'The pattern is complete. What is the trade?', a: own ? ['Buy once price goes above it', 'Sell short once price goes below it', 'Buy or sell now, without waiting'] : ['Buy', 'Sell short'], keep: true, c: buy ? 0 : 1, why: own ? 'You act only when price leaves the pattern in the expected direction.' : `The pattern points ${buy ? 'up' : 'down'}, and the close confirmed it.` }
        : { q: 'The pattern is complete. What do you do?', a: ['Wait to see which side breaks', 'Buy right away', 'Sell short right away'], c: 0, why: `It has no direction of its own. Say price now goes ${buy ? 'above the top, so you buy' : 'below the bottom, so you sell short'}.` },
      () => next('Next', () => pick('stop', 'Which line gets you out if you are wrong?', `It sits ${buy ? 'below' : 'above'} where you got in, past the point where the idea fails.`, () => next('Next', () => pick('target', 'Which line is where you take profit?', 'You hold until price gets there, or until the stop is hit.', () => { ch.set({ levels: [], plan: lines(pl) }); $('#yt .dq').insertAdjacentHTML('beforeend', `<p>${pays(pl, own)}</p>`); next('Plan another', () => { turn(); $('#yg').click(); $('#yt').scrollIntoView({ block: 'start' }); }); })))));
    };
  };
  $('#sh').onclick = () => { if (!found) { reveal(); fb(true, own ? 'The marked candles make the pattern.' : 'The marked candle completes it.'); } }; $('#nw').onclick = deal;
  $('#w1').onclick = () => play(true); $('#w0').onclick = () => play(false);
  $$('#tabs button').forEach(b => { b.onclick = () => { flip = !!+b.dataset.k; text(); }; }); $$('#mm button').forEach(b => { b.onclick = () => { m = +b.dataset.m; mess(); }; });
  const round = () => {
    const yes = 2 + Math.floor(Math.random() * 2), list = R.shuffle([0, 1, 2, 3, 4].map(k => k < yes)).map((y, k) => () => { const f = !s.solo && Math.random() < .5; return { ...P.isIt(id, f, y, Math.min(2, Math.ceil(k / 2))), q: 'Is this one: ' + low1(P.name(id, f)) + '?', a: ['Yes', 'No'], keep: true }; });
    shapeRound($('#rd'), list, right => {
      const pass = right >= PS.pass; if (pass) S.drills[PS.key(id)] = 1; learnShape(id)(pass);
      $('#rd').innerHTML = `<p class="lead" tabindex="-1">You got ${right} of 5. ${pass ? 'This pattern is ticked off.' : `You need ${PS.pass} to tick it off.`}</p><p>It comes back in your <a href="#review">daily review</a>.</p><div class="row">${pass && next ? `<a class="btn go" href="#patterns-${next}">Next: ${PS.both(next)}</a>` : ''}<button type="button" class="${pass ? '' : 'go'}" id="ag">Five more</button></div>`; $('#ag').onclick = round; $('#rd .lead').focus({ preventScroll: true });
    });
  };
  $('#go').onclick = () => { round(); $('#rd').scrollIntoView({ block: 'start' }); }; text();
}

function mixPage() {
  const seen = P.ids.filter(PS.done), pool = seen.length >= 4 ? seen : P.ids;
  main.innerHTML = `<p class="crumb"><a href="#patterns">Pattern school</a></p><h1 tabindex="-1">Mixed practice</h1><p class="lead">Ten charts. Name each pattern. ${pool === seen ? `They come from the ${seen.length} you have learned.` : 'They come from every group, so learn a few pages first if this is hard.'}</p><div id="rd"></div>`;
  const run = () => shapeRound($('#rd'), [0, 1, 2].flatMap(() => R.shuffle(pool)).slice(0, 10).map((id, k) => () => ({ ...P.naming(id, k % 3 ? 1 : 0), got: learnShape(id) })), (right, miss) => {
    $('#rd').innerHTML = `<p class="lead" tabindex="-1">You got ${right} of 10.</p>${miss.length ? `<p>Look at these again:</p><ul>${[...new Set(miss)].map(k => `<li><a href="#patterns-${k}">${PS.both(k)}</a></li>`).join('')}</ul>` : ''}<div class="row"><button type="button" class="go" id="ag">Ten more</button><a class="btn" href="#patterns">All patterns</a></div>`; $('#ag').onclick = run; $('#rd .lead').focus({ preventScroll: true });
  });
  run();
}

// Messy charts with three helpers, used in the order you would use them on a real chart
function vaguePage() {
  let n = 0, right = 0;
  main.innerHTML = `<p class="crumb"><a href="#patterns">Pattern school</a></p><h1 tabindex="-1">Spot vague patterns</h1><p class="lead">Real patterns are messy. Use the three helpers from left to right, then decide. About four in ten charts hold nothing.</p>
    <div class="row" id="hp"><button type="button" data-h="closes">1. Hide the wicks</button><button type="button" data-h="turns">2. Mark the turns</button><button type="button" data-h="edges">3. Join the turns</button></div><p id="hs" class="src" aria-live="polite">Try it without help first.</p>
    <p class="crumb" id="rc"></p><div class="quiz box" id="rq"></div><div class="row" id="rn"></div>
    <h2>Remember</h2><ul class="points"><li>Look at the whole shape first, not single candles.</li><li>Compare the highs with each other, then the lows.</li><li>Name what would prove it wrong. No answer means no pattern.</li><li>If you have to talk yourself into it, pass.</li></ul>
    <details class="words"><summary>What the highs and lows tell you</summary><div class="scroll"><table><tr><th>Highs</th><th>Lows</th><th>Likely shape</th></tr>${[['Level', 'Level', 'Rectangle, double or triple top or bottom'], ['Level', 'Rising', 'Ascending triangle'], ['Falling', 'Level', 'Descending triangle'], ['Falling', 'Rising', 'Symmetrical triangle or pennant'], ['Rising', 'Falling', 'Megaphone'], ['Rising', 'Rising', 'Rising channel or wedge'], ['Falling', 'Falling', 'Falling channel or wedge'], ['Up, then down', 'Level', 'Head and shoulders'], ['Up and down with no order', 'No order', 'No clear pattern']].map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div></details>`;
  const step = () => {
    off.forEach(f => f()); off = []; const x = P.vague(), on = { closes: false, turns: false, edges: false }; $('#rn').innerHTML = ''; $('#rc').textContent = n ? right + ' of ' + n + ' right so far.' : 'Do as many as you like.'; $('#hs').textContent = 'Try it without help first.';
    const c = shapeQ($('#rq'), { ...x, q: 'What is it?' }, ok => {
      n++; right += ok; if (x.id !== 'none') learnShape(x.id)(ok); $$('#hp button').forEach(b => { b.disabled = true; }); $('#rc').textContent = right + ' of ' + n + ' right so far.';
      c.set({ closes: false, dots: x.g.dots, lines: x.g.lines }); $('#rn').innerHTML = `<button type="button" class="go">Another one</button>${x.id !== 'none' ? `<a class="btn" href="#patterns-${x.id}">Learn this one</a>` : ''}`;
      const b = $('#rn button'); b.onclick = () => { step(); $('#hp').scrollIntoView({ block: 'start' }); const f = $('#rq legend'); f.tabIndex = -1; f.focus({ preventScroll: true }); }; b.focus({ preventScroll: true });
    });
    const t = P.turns(x.g.c), way = P.steps(x.g.c), list = a => a.length ? a.join(', then ') : 'only one', join = k => t.filter(p => p[2] === k).slice(1).map((p, i) => { const q = t.filter(z => z[2] === k)[i]; return [q[0], q[1], p[0], p[1]]; });
    const note = { closes: 'Now you see only where each candle closed. Look for the big bends.', turns: 'These are the places where price really turned. Ignore the rest.', edges: `Highs: ${list(way.highs)}. Lows: ${list(way.lows)}. The table below shows what that can mean.` };
    $$('#hp button').forEach(b => { b.disabled = false; b.setAttribute('aria-pressed', false); b.onclick = () => { const h = b.dataset.h; on[h] = !on[h]; b.setAttribute('aria-pressed', on[h]); $('#hs').textContent = on[h] ? note[h] : ''; c.set({ closes: on.closes, dots: on.turns ? t.map(p => [p[0], p[1]]) : [], lines: on.edges ? [...join(1), ...join(0)] : [] }); }; });
  };
  step();
}

// ---------- numbers desk, luck, costs, sealed test ----------
function deskQ(el, k, done) {
  const d = DESK.make(k); el.innerHTML = `<p class="src" style="margin:0 0 8px">Simulated numbers</p>${quotes(d.board)}<div class="dq"></div>`;
  ask($('.dq', el), d, done);
}
V.desk = id => {
  const set = Object.hasOwn(DESK.SETS, id || '') && DESK.SETS[id], head = '<h1 tabindex="-1">Numbers desk</h1>', go = 'desk-' + id, b = backTo(go);
  if (!set) {
    main.innerHTML = `${head}<p class="lead">No charts here. You get a few numbers and one question, eight at a time.</p><ul class="labs">${Object.entries(DESK.SETS).map(([k, s]) => `<li><a href="#desk-${k}"><b>${s.t}</b>${s.s}</a></li>`).join('')}</ul><p class="src" style="margin-top:18px">All numbers are simulated. The cut-offs are practice rules from the lessons, not a proven system.</p>`;
    return;
  }
  const list = DESK.round(id), miss = []; let n = 0;
  main.innerHTML = `${b.html}${head}<p class="crumb" id="ct"></p><div class="quiz box" id="rv"></div><div id="after" class="row"></div>`;
  const step = () => {
    if (n === list.length) return end();
    const k = list[n]; $('#ct').textContent = `${set.t}: ${n + 1} of ${list.length}`; $('#after').innerHTML = '';
    deskQ($('#rv'), k, ok => {
      S.mem['n-' + k] = R.nextWord(S.mem['n-' + k], ok, today()); save(); nav(); if (!ok) miss.push(k); n++;
      $('#after').innerHTML = `<button type="button" class="go" id="nx">${n < list.length ? 'Next' : 'Finish'}</button>`; $('#nx').onclick = step; $('#nx').focus({ preventScroll: true });
    });
    if (n) { const f = $('legend', $('#rv')); f.tabIndex = -1; f.focus({ preventScroll: true }); $('#ct').scrollIntoView({ block: 'nearest' }); }
  };
  const end = () => {
    tried(go); const bad = [...new Set(miss)];
    main.innerHTML = `${b.html}${head}<p class="lead">You got ${list.length - miss.length} of ${list.length}.</p>${bad.length ? `<p>Read ${bad.length === 1 ? 'this' : 'these'} once more:</p><dl class="gloss">${bad.map(k => `<dt>${DESK.KINDS[k].t}</dt><dd>${DESK.KINDS[k].rule}</dd>`).join('')}</dl><p>${bad.length === 1 ? 'It comes' : 'They come'} back in your <a href="#review">daily review</a> tomorrow.</p>` : ''}<div class="row"><button type="button" class="${b.next ? '' : 'go'}" id="ag">Eight more</button>${nextBtn(b)}<a class="btn" href="#desk">All sets</a></div>`;
    $('#ag').onclick = () => V.desk(id); scrollTo(0, 0); $('h1', main).focus({ preventScroll: true });
  };
  step();
};

V.odds = () => {
  const b = backTo('odds'), u = S.ui.odds ||= { win: 30, rr: 2, cost: 0 }; let runs = [];
  main.innerHTML = `${b.html}<h1 tabindex="-1">Luck or edge?</h1><p class="lead">Set a strategy. See what it earns on average, and how long luck can hide the answer.</p><div class="two"><div class="box" id="out" aria-live="polite"></div><div class="box"><h3>The strategy</h3><div class="fields one">${field('ow', 'Trades it wins (%)', u.win, 'min="1" max="99" step="1"')}${field('or', 'Average win, for each 1R risked', u.rr, 'min="0.1" max="20" step="0.1"')}${field('oc', 'Costs per trade (R)', u.cost, 'min="0" max="2" step="0.01"')}</div></div></div><div class="box"><h2>Try ten trades</h2><p>Each press takes ten random trades with this strategy. Notice how different the results are.</p><div class="row"><button type="button" class="go" id="ten">Take ten trades</button></div><div id="tr" aria-live="polite"></div></div><div class="end">${nextBtn(b)}</div>`;
  const get = () => ({ win: u.win / 100, rr: u.rr, cost: u.cost }), pc = x => x > 0 && x < .005 ? 'under 1%' : x < 1 && x > .995 ? 'over 99%' : Math.round(x * 100) + '%';
  const r2 = x => (x > .004 ? '+' : x < -.004 ? '−' : '') + Math.abs(x).toFixed(2) + 'R';
  const draw = () => {
    const [w, rr, k] = ['ow', 'or', 'oc'].map(num), ok = w >= 1 && w <= 99 && rr > 0 && rr <= 20 && !(k < 0); $('#ten').disabled = !ok; runs = []; $('#tr').innerHTML = '';
    if (!ok) { $('#out').innerHTML = '<p>Enter a win rate from 1 to 99 and an average win above zero.</p>'; return; }
    Object.assign(u, { win: w, rr, cost: k || 0 }); local(); const s = get(), e = E.expect(s);
    $('#out').innerHTML = `<div class="big">${r2(e)}</div><p>on an average trade. ${Math.abs(e) < .005 ? 'It goes nowhere.' : e > 0 ? 'Over time this gains.' : 'Over time this loses.'} You break even at ${Math.round((1 + s.cost) / (1 + rr) * 100)}% wins.</p><h3>Chance of being ahead</h3><div class="bars">${[10, 50, 200, 500].map(n => { const x = E.ahead(n, s); return `<div><span>${n} trades</span><i style="width:${x * 100}%"></i><span>${pc(x)}</span></div>`; }).join('')}</div><h3>Chance of a losing streak within 100 trades</h3><div class="bars">${[3, 5, 8].map(n => { const x = E.streakOdds(100, s.win, n); return `<div><span>${n} in a row</span><i class="neg" style="width:${x * 100}%"></i><span>${pc(x)}</span></div>`; }).join('')}</div><p class="src">Assumes that every trade has the same odds and that losses are always 1R. Real trading is less tidy.</p>`;
  };
  live(main, draw);
  $('#ten').onclick = () => {
    tried('odds'); const s = get(), t = Array.from({ length: 10 }, () => Math.random() < s.win), sum = t.reduce((a, x) => a + (x ? s.rr : -1) - s.cost, 0);
    runs = [[t, sum], ...runs]; const up = runs.filter(x => x[1] > 1e-9).length;
    $('#tr').innerHTML = `<div class="scroll"><table><thead><tr><th>Try</th><th>Wins</th><th class="n">Result</th></tr></thead><tbody>${runs.slice(0, 6).map(([a, x], i) => `<tr><td>${runs.length - i}</td><td>${a.filter(Boolean).length} of 10</td><td class="n">${r2(x)}</td></tr>`).join('')}</tbody></table></div><p style="margin:0">Ahead in ${up} of ${runs.length} ${runs.length === 1 ? 'try' : 'tries'}. The strategy never changed.</p>`;
  };
};

V.costs = () => {
  const b = backTo('costs'), u = { shares: 200, price: 50, spread: .02, slip: .01, comm: 0, day: 4, borrow: 0, nights: 0, ...S.ui.costs };
  main.innerHTML = `${b.html}<h1 tabindex="-1">Trading costs</h1><p class="lead">One round trip means one buy and one sell. Change the numbers to see where the money goes.</p><div class="two"><div class="box" id="out" aria-live="polite"></div><div class="box"><h3>The trade</h3><div class="fields">${field('k-shares', 'Shares', u.shares, 'min="1" step="50"')}${field('k-price', 'Price ($)', u.price, 'min="0.01" step="1"')}${field('k-spread', 'Spread ($)', u.spread, 'min="0" step="0.01"')}${field('k-slip', 'Slippage per share, each way ($)', u.slip, 'min="0" step="0.01"')}${field('k-comm', 'Commission per order ($)', u.comm, 'min="0" step="0.5"')}${field('k-day', 'Round trips a day', u.day, 'min="1" step="1"')}</div><label class="c"><input type="checkbox" id="k-short" ${u.short ? 'checked' : ''}>This is a short</label><div class="fields" id="k-more">${field('k-borrow', 'Borrow fee (% a year)', u.borrow, 'min="0" step="1"')}${field('k-nights', 'Nights held', u.nights, 'min="0" step="1"')}</div></div></div><p class="src">U.S. stocks, rates checked December 2026. Includes the FINRA fee that starts on January 1, 2027. Taxes and margin interest are not included.</p><div class="end">${nextBtn(b)}</div>`;
  live(main, () => {
    ['shares', 'price', 'spread', 'slip', 'comm', 'day', 'borrow', 'nights'].forEach(k => { u[k] = num('k-' + k) || 0; }); u.short = $('#k-short').checked; $('#k-more').hidden = !u.short; S.ui.costs = u; local();
    if (!(u.shares > 0 && u.price > 0) || Object.values(u).some(x => x < 0)) { $('#out').innerHTML = '<p>Enter shares and a price above zero, and no negative numbers.</p>'; return; }
    const k = E.costs(u), rows = [['Spread', k.spread], ['Slippage', k.slip], ['Commission', k.comm], ['SEC and FINRA fees', k.fees], ...(u.short ? [['Borrow fee', k.loan]] : [])];
    $('#out').innerHTML = `<div class="big">${usd(k.total, 2)}</div><p>for one round trip. Price has to move ${usd(k.perShare, 3)} a share your way before you earn anything.</p><div class="scroll"><table><tbody>${rows.map(([t, x]) => `<tr><td>${t}</td><td class="n">${usd(x, 2)}</td></tr>`).join('')}</tbody></table></div>${u.short && u.nights ? '' : `<p style="margin:0">At ${u.day} a day for 250 days, that is <b>${usd(k.total * u.day * 250)}</b> a year.</p>`}`;
  });
  $$('input', main).forEach(i => i.addEventListener('change', () => tried('costs')));
};

const GAP = 28 * 864e5; // four weeks between tests
V.test = () => {
  const head = '<h1 tabindex="-1">Sealed test</h1>', last = S.tests.at(-1), open = !last || Date.now() >= last.at + GAP, date = t => new Date(t).toLocaleDateString([], { dateStyle: 'medium' });
  const past = S.tests.length ? `<h2>Your scores</h2><div class="scroll"><table><thead><tr><th>Date</th><th class="n">Score</th><th class="n">Charts with a trade</th><th class="n">Charts to skip</th></tr></thead><tbody>${S.tests.slice().reverse().map(t => `<tr><td>${date(t.at)}</td><td class="n"><b>${t.score} of ${t.n}</b></td><td class="n">${t.trade[0]} of ${t.trade[1]}</td><td class="n">${t.skip[0]} of ${t.skip[1]}</td></tr>`).join('')}</tbody></table></div><p class="src">Twenty charts is a small test. A change of two or three points can be chance.</p>` : '';
  if (S.ui.test?.res.length === SEALED.length) return finish(); // closed between the last answer and the score
  main.innerHTML = `${head}<p class="lead">${SEALED.length} real charts that appear nowhere else in ChartCraft. Take it every four weeks to see whether practice is working.</p>
    ${S.ui.test ? `<div class="row"><button type="button" class="go" id="go">Continue at chart ${S.ui.test.res.length + 1}</button></div>` : open ? `<div class="box"><ul><li>Each chart stops at a decision. Set an entry, a stop and a target, or choose no trade.</li><li>A plan counts only if all five parts are sound: direction, entry, stop, reward and target.</li><li>You get one answer per chart, and no feedback until the end.</li><li>Allow about 20 minutes. You can stop and continue later in this browser.</li></ul><div class="row"><button type="button" class="go" id="go">Start the test</button></div>${S.tests.length ? '' : '<p>Take the first one now, before more practice. A low score is fine, because it is your starting point.</p>'}</div>`
      : `<p>Your next test opens on <b>${date(last.at + GAP)}</b>. Until then, <a href="#setups">Spot the Setup</a> and the <a href="#review">daily review</a> are the best preparation.</p>`}${past}
    <p class="src">You will not see which charts you missed, what they were, or what happened next. If you did, the next test would only measure your memory.</p>`;
  if ($('#go')) $('#go').onclick = () => { S.ui.test ||= { order: R.shuffle(SEALED.map((_, i) => i)), res: [] }; local(); deal(); };

  function deal() {
    const t = S.ui.test, h = SEALED[t.order[t.res.length]]; if (!h) return finish();
    reviewing = true; off.forEach(f => f()); off = [];
    const c = h.k.map(([o, hi, l, cl, v]) => ({ o, h: hi, l, c: cl, v })), p = c.at(-1).c, a = E.atr(c, c.length - 1), plan = { entry: p, stop: E.cents(p - a), target: E.cents(p + a) };
    main.innerHTML = `${head}<p class="crumb">Chart ${t.res.length + 1} of ${SEALED.length}</p><div class="two"><div id="ch"></div><div class="box"><h3>Your plan</h3><div id="pl"></div><p id="rr"></p><div class="row"><button type="button" class="go" id="ck">Lock in this plan</button><button type="button" id="no">No trade here</button></div><p class="src">Put the target below the entry to trade a fall. You cannot come back to a chart.</p></div></div>`;
    const ch = chart($('#ch'), { c, slots: c.length + 30, tools: ['volume'], draw: {}, label: 'Real chart, stopped at a decision point', time: i => clock(i, h.t0), unit: ' units' });
    planner($('#pl'), ch, plan, q => { const s = sketch(q); $('#ck').disabled = !s.ok; $('#rr').innerHTML = s.t; });
    const put = x => {
      const g = E.grade({ ...h, c, post: [] }, x);
      t.res.push({ ok: g.good, trade: !!h.dir, parts: x && h.dir ? g.checks.map(k => k.ok) : null }); local(); deal();
    };
    $('#ck').onclick = () => put({ ...plan }); $('#no').onclick = () => put(null);
    scrollTo(0, 0); $('h1', main).focus({ preventScroll: true });
  }
  function finish() {
    const res = S.ui.test.res, of = a => [a.filter(x => x.ok).length, a.length], planned = res.filter(x => x.parts);
    S.tests.push({ at: Date.now(), n: res.length, score: of(res)[0], trade: of(res.filter(x => x.trade)), skip: of(res.filter(x => !x.trade)), parts: PARTS.map((_, i) => planned.filter(x => x.parts[i]).length), plans: planned.length });
    delete S.ui.test; reviewing = false; save();
    const t = S.tests.at(-1), prev = S.tests.at(-2);
    main.innerHTML = `${head}<div class="box"><div class="big">${t.score} of ${t.n}</div><p>${prev ? `Last time you had ${prev.score}. ${Math.abs(t.score - prev.score) < 4 ? 'A difference this small can be chance.' : t.score > prev.score ? 'That is a clear step up.' : 'That is a clear step down. Look at the parts below, and shorten your practice sessions but do more of them.'}` : 'This is your starting point. Practice, then come back in four weeks.'}</p><h3>By kind of chart</h3>${share([['Charts with a trade', ...t.trade], ['Charts to skip', ...t.skip]])}${t.plans ? `<h3>Parts of your plans that passed</h3>${share(PARTS.map((x, i) => [x, t.parts[i], t.plans]))}<p class="src" style="margin:0">Counted on the ${t.plans} ${t.plans === 1 ? 'plan' : 'plans'} you made on charts with a trade.</p>` : ''}</div><div class="row"><a class="btn go" href="#setups">Practice in Spot the Setup</a><a class="btn" href="#weak">See weak spots</a></div>`;
    scrollTo(0, 0); $('h1', main).focus({ preventScroll: true });
  }
};

const KINDS = { flag: 'Flags', bounce: 'Bounces off support or resistance', breakout: 'Breakouts', pullback: 'Trend pullbacks', sweep: 'Sweeps', wedge: 'Wedges', bos: 'Breaks of structure', mss: 'Market structure shifts', fvg: 'Returns to a fair value gap', fakeout: 'Thin breakouts (skip)', chop: 'Choppy ranges (skip)', late: 'Late chases (skip)' };
const PARTS = ['Trading in the right direction', 'Entry close to the level', 'Stop just past where the idea is wrong', 'Aiming for at least 1.5 times the risk', 'Target within reach'];
V.weak = () => {
  const list = R.weak(S.mem), top = R.topics(S.mem), { by = {}, checks = {} } = S.setups, rows = (o, names) => Object.keys(o).map(k => [names[k], ...o[k]]).sort((a, b) => a[1] / a[2] - b[1] / b[2]);
  const label = x => ({ chart: () => SCENARIOS[x.key].t, pattern: () => `Recognizing: ${PATTERNS[x.key][0]}`, term: () => `Word: ${TERMS[x.key][0]}`, quiz: () => x.q.q, drill: () => `Telling apart: ${DRILLS[D.setOf(x.key)].types[x.key][0]}`, desk: () => `Numbers desk: ${DESK.KINDS[x.key].t}`, shape: () => `Pattern: ${PS.both(x.key)}` })[x.kind]();
  const wait = m => { const d = m.due - today(); return d <= 0 ? 'ready to review now' : d === 1 ? 'back tomorrow' : `back in ${d} days`; };
  main.innerHTML = `<h1 tabindex="-1">Weak spots</h1><p class="lead">What you miss most, worst first. Each one leaves this list after three right daily reviews in a row.</p>
    ${list.length ? `<div class="row"><a class="btn go" href="#review-weak">Practice ${list.length > R.SIZE ? `the worst ${R.SIZE}` : list.length === 1 ? 'this one' : `these ${list.length}`}</a></div><ul class="weak">${list.slice(0, R.SIZE).map(x => { const m = S.mem[x.id]; return `<li>${label(x)}<span>Right ${m.n - m.x} of ${m.n}, ${wait(m)}. <a href="#${x.l ? 'lesson-' + x.l.id : x.kind === 'drill' ? 'drills' : x.kind === 'shape' ? 'patterns-' + x.key : 'glossary'}">${x.l ? `Lesson: ${x.l.t}` : x.kind === 'drill' ? 'Lookalike drills' : x.kind === 'shape' ? 'Pattern school' : 'See it in the glossary'}</a></span></li>`; }).join('')}</ul>${list.length > R.SIZE ? `<p class="src">${list.length - R.SIZE} more will show as these clear.</p>` : ''}`
      : `<p>${top.length ? 'Nothing here right now. Anything you miss in a quiz or review will show up.' : 'Nothing to show yet. Answer some questions first, and anything you miss will show up here.'}</p><div class="row"><a class="btn go" href="#${ready() ? 'review' : 'vocab'}">${ready() ? 'Start the daily review' : 'Take a vocab quiz'}</a></div>`}
    ${top.length ? `<h2>Right answers by topic</h2>${share(top.sort((a, b) => a.right / a.n - b.right / b.n).map(x => [x.t, x.right, x.n]))}<p class="src">Lowest first. A few answers can swing a topic a lot.</p>` : ''}
    <h2>Your plans in Spot the Setup</h2>${Object.keys(by).length ? `<h3>Sound decisions by type of chart</h3>${share(rows(by, KINDS))}${Object.keys(checks).length ? `<h3>Parts of your plans that passed</h3>${share(rows(checks, PARTS))}` : ''}` : '<p>No results by type yet. They are counted from your next chart on.</p>'}<div class="row"><a class="btn" href="#setups">Practice in Spot the Setup</a></div>`;
};

V.today = () => {
  const s = steps(), next = s.find(x => !x.ok), now = E.week(today()), wk = S.weeks[now]?.res.length || 0, all = WEEKLY[0].length, last = S.tests.at(-1);
  const more = [wk < all && `<a href="#week">Weekly challenge</a>: ${wk} of ${all} charts done.`, (S.ui.test || !last || Date.now() >= last.at + GAP) && Object.keys(S.mem).length && `<a href="#test">Sealed test</a>: ${S.ui.test ? 'you are partway through.' : 'open now. Allow about 20 minutes.'}`].filter(Boolean);
  main.innerHTML = `<h1 tabindex="-1">Today</h1><p class="lead">${next ? 'About ten minutes. Short and often beats one long session.' : 'You are done for today. Come back tomorrow.'}</p>
    <ol class="ready">${s.map(x => `<li>${tick(x.ok)}<div><b>${x.t}</b><p style="margin:4px 0 ${x === next ? 12 : 0}px">${x.s}</p>${x === next ? `<a class="btn go" href="${x.go}">Start</a>` : !x.ok ? `<a href="${x.go}">Do this first</a>` : ''}</div></li>`).join('')}</ol>
    ${more.length ? `<h2>When you have more time</h2><ul>${more.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${install()}`;
};

// Three drawings on one made-up chart. Points snap to highs and lows, so one candle of slack is enough.
V.draw = () => {
  const b = backTo('draw'); let g, got = {};
  main.innerHTML = `${b.html}<h1 tabindex="-1">Drawing practice</h1><p class="lead">Three drawings on one made-up chart. Choose a tool under the chart, then tap the points.</p><div class="row"><button type="button" id="new">New chart</button></div><div class="two"><div><div id="ch"></div><div id="fb" aria-live="polite"></div></div><div class="box"><h3>Draw these</h3><ul class="ready" id="ts" style="margin:0"></ul></div></div>`;
  const near = (p, q) => Math.abs(p[0] - q[0]) < 2 && Math.abs(p[1] - q[1]) < .2, set = (p, w) => w.every(q => p.some(x => near(x, q)));
  const words = () => g.up ? ['low', 'high', 'rise'] : ['high', 'low', 'fall'];
  const J = {
    fib: { t: 'A Fibonacci retracement', s: () => `From the start of the big ${words()[2]} to its end.`, ok: p => near(p[0], g.a) && near(p[1], g.b),
      no: p => near(p[0], g.b) && near(p[1], g.a) ? 'You have the right two points in the wrong order. Start where the move began.' : `Start at the ${g.up ? 'lowest low' : 'highest high'} and end at the ${g.up ? 'highest high' : 'lowest low'}.`,
      yes: () => { const x = E.gaveBack(g.a[1], g.b[1], g.d[1]); return `Price gave back ${Math.round(x.r * 100)}% of the ${words()[2]}. The nearest line is ${+(x.near * 100).toFixed(1)}%. The computer chose the size of this pullback at random, so a close match here is only chance.`; } },
    line: { t: 'A trendline', s: () => `Along the two ${words()[0]}s that show the trend.`, ok: p => set(p, [g.a, g.d]), no: () => `Join the ${g.up ? 'lowest low' : 'highest high'} to the ${g.up ? 'low where the pullback ended' : 'high where the bounce ended'}.`, yes: () => 'Two points always fit a line, so this proves little yet. A later touch would tell you more.' },
    fork: { t: 'A pitchfork', s: () => 'From the three main turning points, left to right.', ok: p => set(p, [g.a, g.b, g.d]), no: () => `Use the ${words()[0]} where the ${words()[2]} began, the ${words()[1]} where it ended, and the ${words()[0]} after that.`, yes: () => 'The middle line runs from your first point through the middle of the other two. Drag the first dot and watch every line tilt.' },
  };
  const list = () => { $('#ts').innerHTML = Object.keys(J).map(k => `<li>${tick(got[k])}<div><b>${J[k].t}</b><p style="margin:4px 0 0">${J[k].s()}</p></div></li>`).join(''); };
  const change = (_, d) => {
    if (!d || !J[d.k]) { $('#fb').innerHTML = ''; return; }
    const ok = J[d.k].ok(d.p), text = ok ? J[d.k].yes() : J[d.k].no(d.p); if (ok) { got[d.k] = 1; tried('draw'); }
    $('#fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><b>${ok ? 'Correct' : 'Not yet'}</b>${text}</div>${Object.keys(got).length === 3 ? `<div class="row">${nextBtn(b)}<a class="btn" href="#playground">Draw freely in the playground</a></div>` : ''}`; list();
    if ($('.chart.full')) toast(`${ok ? 'Correct.' : 'Not yet.'} ${text}`); // the feedback box is behind a full-screen chart
  };
  const deal = () => { g = E.swings(1 + Math.floor(Math.random() * 1e6)); got = {}; $('#fb').innerHTML = ''; list(); return { c: g.c, draw: { list: [], open: true, change } }; };
  const ch = chart($('#ch'), { ...deal(), label: 'Made-up chart for drawing practice' });
  $('#new').onclick = () => ch.set(deal());
};

V.backup = () => {
  const file = !self.claude; // claude.ai does not let a page save files
  main.innerHTML = `<h1 tabindex="-1">Back up or move progress</h1><p class="lead">${cloud ? 'Your progress is saved to your Claude account. A copy also lets you take it to the offline app.' : 'Your progress lives only on this device. Nobody else can see it, and nothing brings it back if you delete the app or clear its data. Keep a copy.'}</p>
    <div class="box"><h2>Save a copy</h2><p>It holds your lessons, reviews, test scores, trading rules and journal. An unfinished sealed test stays behind.</p><div class="row">${file ? '<button type="button" class="go" id="fl">Save as a file</button>' : ''}<button type="button" ${file ? '' : 'class="go"'} id="cp">Copy as text</button></div><textarea id="out" rows="4" readonly hidden aria-label="Your progress as text"></textarea></div>
    <div class="box"><h2>Bring in a copy</h2><p>This adds to what is here and removes nothing. Use only your own copy, because a friend’s would mix with yours.</p><label class="f"><span>Choose the file</span><input type="file" id="in" accept=".txt,.json,text/plain,application/json"></label><label class="f" style="margin-top:12px"><span>Or paste the text</span><textarea id="tx" rows="4" autocomplete="off" spellcheck="false"></textarea></label><div class="row"><button type="button" id="ad">Add this progress</button></div><div id="msg" aria-live="polite"></div></div>`;
  if (file) $('#fl').onclick = async () => {
    const f = new File([BK.pack(S)], `chartcraft-${new Date().toLocaleDateString('sv')}.txt`, { type: 'text/plain' });
    // Phones save through the share sheet; a plain download can do nothing inside an installed iPhone app.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1e4); toast('Saved to your downloads.');
  };
  $('#cp').onclick = async () => { const t = BK.pack(S); try { await navigator.clipboard.writeText(t); toast('Copied. Paste it into a note or a message to yourself.'); } catch { const o = $('#out'); o.hidden = false; o.value = t; o.focus(); o.select(); toast('Your browser blocked copying. The text is selected, so copy it yourself.'); } };
  const add = text => {
    const r = BK.read(text), msg = (ok, t) => { $('#msg').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}">${t}</div>`; };
    if (!r) return msg(false, 'That is not a complete ChartCraft copy, so nothing changed. Copy all of the text, or choose the file you saved.');
    r.resetAt = S.resetAt = Math.max(r.resetAt, S.resetAt); absorb(r);
    const fresh = r.journal.filter(e => !S.journal.some(x => x.id === e.id)), ids = new Set(fresh.map(e => e.id));
    S.gone = S.gone.filter(x => !ids.has(x)); S.journal = [...S.journal, ...fresh].sort((x, y) => y.at - x.at); fresh.forEach(saveEntry); save(); nav(); $('#tx').value = '';
    msg(true, `<b>Added</b>You now have ${LESSONS.filter(l => S.done[l.id]).length} finished lessons, ${Object.keys(S.mem).length} review items and ${S.journal.length} journal ${S.journal.length === 1 ? 'entry' : 'entries'}.`);
  };
  $('#ad').onclick = () => add($('#tx').value); $('#in').onchange = async e => { const f = e.target.files[0]; if (f) add(await f.text()); e.target.value = ''; };
};

// ---------- the three of you ----------
const day0 = w => new Date((w * 7 + 4) * 864e5).toLocaleDateString([], { month: 'long', day: 'numeric', timeZone: 'UTC' }); // the Monday of a week
const inWords = p => p ? `${p.target > p.entry ? 'Long' : 'Short'} at ${E.price(p.entry)}, stop ${E.price(p.stop)}, target ${E.price(p.target)}` : 'No trade';
const itemName = x => x.kind === 'term' ? TERMS[x.key][0] : x.kind === 'pattern' ? PATTERNS[x.key][0] : x.kind === 'drill' ? DRILLS[D.setOf(x.key)].types[x.key][0] : x.kind === 'shape' ? PS.both(x.key) : x.l.t;
V.week = () => {
  const now = E.week(today()), n = now % WEEKLY.length, set = WEEKLY[n], res = () => S.weeks[now]?.res || [], head = '<h1 tabindex="-1">Weekly challenge</h1>';
  off.push(() => clearInterval(reel));
  function intro() {
    reviewing = false; const r = res(), full = r.length === set.length;
    const past = Object.keys(S.weeks).filter(k => +k !== now && S.weeks[k].res.length).sort((a, b) => b - a);
    main.innerHTML = `${head}<p class="lead">Set ${n + 1} of ${WEEKLY.length}, for the week of ${day0(now)}. Everyone gets the same ${set.length} real charts, in the same order.</p>
      ${full ? summary(r) : `<div class="box"><ul><li>Plan each chart, or choose no trade. You get one answer per chart.</li><li>Add a short reason if you like. It goes into the text you share.</li><li>Your plan is graded before you see the ending.</li><li>Compare plans and reasons with your friends, not profits.</li></ul><div class="row"><button type="button" class="go" id="go">${r.length ? `Continue at chart ${r.length + 1}` : 'Start the challenge'}</button></div></div>`}
      <h2>Explain one idea</h2><div id="teach"></div>
      ${past.length ? `<h2>Earlier weeks</h2><p class="src">Sound decisions.</p>${share(past.map(k => [`Week of ${day0(+k)}`, S.weeks[k].res.filter(x => x.ok).length, S.weeks[k].res.length]))}` : ''}
      <p class="src">A new set opens every Monday. After ${WEEKLY.length} weeks the sets start again. These charts are not used in Spot the Setup, the drills or the sealed test.</p>`;
    if ($('#go')) $('#go').onclick = deal;
    if ($('#copy')) $('#copy').onclick = async () => {
      const box = $('#text');
      try { await navigator.clipboard.writeText(box.value); toast('Copied. Paste it into your group chat.'); }
      catch { box.focus(); box.select(); toast('Your browser blocked copying. The text is selected, so copy it yourself.'); }
    };
    teach();
  }
  function summary(r) {
    const good = r.filter(x => x.ok).length;
    const text = `ChartCraft weekly challenge, set ${n + 1}, week of ${day0(now)}\nDo your own ten charts before you read on.\n\n${r.map((x, i) => `${i + 1}. ${inWords(x.p)}. ${x.ok ? 'Sound.' : 'Not sound.'}${x.why ? ' Why: ' + x.why : ''}`).join('\n')}\n\nSound decisions: ${good} of ${r.length}`;
    return `<div class="box"><div class="big">${good} of ${r.length}</div><p>sound decisions this week. You are done.</p><ol class="steps">${r.map((x, i) => `<li><b>${E.real(set[i]).name}</b>: ${inWords(x.p)}. ${x.ok ? 'Sound.' : 'Not sound.'}${x.why ? ` <span class="src">${esc(x.why)}</span>` : ''}</li>`).join('')}</ol>
      <h3>Share your plans</h3><p>Wait until all three of you have finished. Then look for the chart where you disagree most, and let each person explain their reason.</p><label class="f"><span>Text for the group chat</span><textarea id="text" rows="8" readonly>${esc(text)}</textarea></label><div class="row"><button type="button" class="go" id="copy">Copy the text</button></div></div>`;
  }
  function deal() {
    const i = res().length; if (i >= set.length) { intro(); scrollTo(0, 0); return $('h1', main).focus({ preventScroll: true }); }
    reviewing = true; clearInterval(reel); off.forEach(f => f()); off = [() => clearInterval(reel)];
    const rd = E.real(set[i]), c = rd.c, p = c.at(-1).c, a = E.atr(c, c.length - 1), plan = { entry: p, stop: E.cents(p - a), target: E.cents(p + a) };
    main.innerHTML = `${head}<p class="crumb">Chart ${i + 1} of ${set.length}</p><div class="two"><div><div id="ch"></div><div id="fb" aria-live="polite"></div></div><div class="box" id="pp"><h3>Your plan</h3><div id="pl"></div><p id="rr"></p><label class="f"><span>Your reason, in one line (optional)</span><input id="why" type="text" maxlength="120" autocomplete="off"></label><div class="row"><button type="button" class="go" id="ck">Lock in this plan</button><button type="button" id="no">No trade here</button></div><p class="src">Put the target below the entry to trade a fall. You get one answer per chart.</p></div></div>`;
    const ch = chart($('#ch'), { c, slots: c.length + rd.post.length, tools: ['volume'], draw: {}, label: 'Real chart, stopped at a decision point', time: k => clock(k, rd.t0), unit: ' coins' });
    planner($('#pl'), ch, plan, q => { const s = sketch(q); $('#ck').disabled = !s.ok; $('#rr').innerHTML = s.t; });
    const put = x => {
      if (res().length !== i) { toast('You already answered this chart on another device. Here is the next one.'); return deal(); }
      const g = E.grade(rd, x), why = $('#why').value.trim().replace(/\s+/g, ' ');
      S.weeks[now] = { res: [...res(), { p: x && { entry: x.entry, stop: x.stop, target: x.target }, ok: g.good, why }] }; did('chart'); save();
      reveal(rd, x, g, ch, true, `<div class="row"><button type="button" class="go" id="nx">${i + 1 < set.length ? 'Next chart' : 'See your summary'}</button></div>`, deal);
    };
    $('#ck').onclick = () => put({ ...plan }); $('#no').onclick = () => put(null);
    scrollTo(0, 0); $('h1', main).focus({ preventScroll: true });
  }
  // Three people take turns. Each topic is fixed a week ahead, because knowing you will explain something helps you learn it.
  function teach() {
    const t = S.teach, el = $('#teach'), keep = () => { t.at = Date.now(); save(); teach(); };
    const seats = `<div class="row" role="group" aria-label="Your place in the order">${['First', 'Second', 'Third'].map((x, i) => `<button type="button" data-seat="${i}" aria-pressed="${t.seat === i}">${x}</button>`).join('')}</div>`;
    let h = `<p>Each week, one of you explains one idea to the other two in about two minutes.</p>`;
    if (t.seat < 0) h += `<p>Agree on an order with your friends. Then choose your place.</p>${seats}`;
    else {
      const next = w => w + (t.seat - w % 3 + 3) % 3, fin = t.topics[now]?.done, turn = next(fin ? now + 1 : now);
      if (turn - now <= 1 && !t.topics[turn]) { const id = R.teach(S.mem, S.done, Object.values(t.topics).map(x => x.id)); if (id) { t.topics = { ...Object.fromEntries(Object.entries(t.topics).filter(([k]) => k > now - 12)), [turn]: { id, done: 0 } }; t.at = Date.now(); save(); } }
      const item = R.ITEMS.find(x => x.id === t.topics[turn]?.id), when = turn === now ? 'this week' : turn === now + 1 ? 'next week' : `in the week of ${day0(turn)}`;
      h += fin ? '<p>You explained your idea this week. Well done.</p>' : '';
      h += turn - now > 1 ? `<p>Your next turn is <b>${when}</b>. Your topic appears here one week earlier, so that you can prepare.</p>` : !item ? `<p>Your turn is <b>${when}</b>. Finish a lesson first, and a topic will appear here.</p>`
        : `<div class="box"><p style="margin-top:0">Your turn is <b>${when}</b>. Your topic:</p><h3>${itemName(item)}</h3><ol class="steps"><li>Say what it is in one sentence, without special words.</li><li>Show it on one chart.</li><li>Say when it fails.</li><li>Ask each friend one question about it.</li></ol><div class="row"><a class="btn" href="#${item.l ? 'lesson-' + item.l.id : item.kind === 'drill' ? 'drills' : 'glossary'}">${item.l ? `Lesson: ${item.l.t}` : item.kind === 'drill' ? 'Lookalike drills' : 'See it in the glossary'}</a>${turn === now ? '<button type="button" class="go" id="told">I explained it</button>' : ''}</div></div>`;
      h += `<p class="src">Your place in the order:</p>${seats}`;
    }
    el.innerHTML = h;
    $$('[data-seat]', el).forEach(b => { b.onclick = () => { t.seat = +b.dataset.seat; keep(); }; });
    if ($('#told')) $('#told').onclick = () => { t.topics[now].done = 1; keep(); };
  }
  intro();
};

V.ready = () => {
  const r = E.readiness(S), ok = Object.values(r).filter(x => x.ok).length, last = S.tests.at(-1);
  const row = (x, t, bar, body, go) => `<li>${tick(x.ok)}<div><b>${t}</b>${share([bar])}<p>${x.ok ? 'Passed.' : body}</p>${x.ok ? '' : go}</div></li>`;
  main.innerHTML = `<h1 tabindex="-1">Readiness check</h1><p class="lead">Three checks to pass before you use real money, even a small amount.</p>
    <div class="box"><div class="big">${ok} of 3</div><p style="margin-bottom:0">${ok === 3 ? '<b>You are ready to start small.</b> That is all this means. It does not mean you are likely to make money.' : '<b>Not yet.</b> Keep to paper trades for now.'}</p></div>
    <ul class="ready">${row(r.test, 'At least 80% on your latest sealed test', ['Latest score', r.test.have, r.test.of], last ? `You need ${Math.ceil(last.n * E.READY.test)} of ${last.n}. The test opens again four weeks after your last one.` : 'You have not taken it yet. A low first score is fine.', '<a class="btn" href="#test">Sealed test</a>')}
    ${row(r.trades, '50 paper trades, each with a finished review', ['Trades', r.trades.have, r.trades.of], 'A trade counts once you have answered the four rule questions after it.', '<a class="btn" href="#simulator">Replay simulator</a>')}
    ${row(r.rules, 'All rules kept on 90% of your last 50 trades', ['Rules kept', r.rules.have, r.rules.of || 50], r.rules.of < 50 ? 'This can pass once you have 50 reviewed trades. It counts the four journal rules and the rules in your own trading plan.' : 'Look in your journal for the rule you break most often, and work on that one.', '<a class="btn" href="#journal">Trading journal</a>')}</ul>
    <h2>What these checks cannot tell you</h2>
    <ul><li>We chose the numbers ourselves. They are not an official standard.</li><li>Paper trades fill easily and cost you nothing if you are wrong. Real money feels different, and people break more rules.</li><li>In a <a href="https://periodicos.fgv.br/ojs/index.php/rbfin/article/view/81949">study of new day traders in Brazil</a>, 97% of those who kept going for more than 300 days lost money.</li><li>If you do start, use only money you can afford to lose completely.</li></ul>
    <p class="src">For learning and simulation only. Not financial advice.</p>`;
};

// ---------- routing ----------
function route(first) {
  off.forEach(f => f()); off = []; reviewing = false; hideTerm(); toggle(false);
  const h = location.hash.slice(1) || 'home', [, v, arg] = h.match(/^([a-z]+)(?:-(.+))?$/) || [];
  (Object.hasOwn(V, v) ? V[v] : V.home)(arg); nav();
  if (first !== true) { scrollTo(0, 0); $('h1', main)?.focus({ preventScroll: true }); }
}
document.addEventListener('app-note', e => toast(e.detail.text, e.detail.act, e.detail.fn));
addEventListener('hashchange', route);
route(true); connect();
}
