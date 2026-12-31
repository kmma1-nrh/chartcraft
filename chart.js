// SVG candle chart. Chart(host, options) -> { set(patch), stop() }
const TOOLS = {
  levels: { n: 'Key levels', g: 'Where price is', t: 'level' }, vwap: { n: 'VWAP', g: 'Where price is', t: 'vwap', line: ['#9887ef', ''] },
  volume: { n: 'Volume bars', g: 'Who took part', t: 'volume' }, profile: { n: 'Volume profile', g: 'Who took part', t: 'vprofile' },
  ema: { n: 'EMA 20', g: 'Trend', t: 'ema', line: ['#d28e05', ''] }, sma: { n: 'SMA 20', g: 'Trend', t: 'sma', line: ['#e24d8b', '9 4'] },
  rsi: { n: 'RSI 14', g: 'Momentum', t: 'rsi' }, macd: { n: 'MACD', g: 'Momentum', t: 'macd' },
  boll: { n: 'Bollinger Bands', g: 'Stretch', t: 'boll', line: ['#00a888', '3 3'] },
};
const clock = (i, t0 = 570, step = 5) => { const m = (t0 + i * step) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const f2 = x => x.toFixed(2), fp = E.price;

// Drawing tools: name, and what to tap for each point
const DRAWS = {
  line: ['Trendline', ['the first low or high', 'a later one on the same side']], channel: ['Channel', ['the first low or high', 'a later one on the same side', 'a point on the other side']],
  level: ['Horizontal', ['a price']],
  fib: ['Fibonacci', ['where the move started', 'where the move ended']],
  fork: ['Pitchfork', ['the turning point where the trend began', 'the next turning point', 'the one after that']],
};
let clips = 0;

function Chart(host, opt) {
  let o = { tools: [], levels: [], marks: [], zones: [], lines: [], dots: [], closes: false, time: i => clock(i), unit: 'k', h: innerWidth < 600 ? 250 : 330, ...opt }, cur = opt.cursor ?? -1, geo, frozen = null, dragging = false, W = 0;
  let view = null; // {a, n}: first candle slot and how many are shown. null shows them all.
  let full = false, inerted = [], grab = null, hold = null, pinch = null, moved = false, skipClick = false;
  let tool = null, pts = [], shapes = [...(opt.draw?.list || [])], sel = -1, cy = null, touch = false, open = !!opt.draw?.open;
  const fingers = new Map(), clip = 'clip' + ++clips;
  const ZMIN = 12, total = () => Math.max(o.slots || 0, o.c.length);
  host.classList.add('chart');
  host.innerHTML = '<div class="legend"></div><div class="plot"><svg tabindex="0" role="application"></svg><div class="ctip" hidden></div></div><div class="ctl" role="group" aria-label="Chart view"></div><div class="dt" hidden></div><p class="sr" aria-live="polite"></p>';
  const [leg, plot, ctl, dt, live] = host.children, [svg, tip] = plot.children;
  svg.setAttribute('aria-label', (o.label || 'Candlestick chart') + '. Use left and right arrow keys to read each candle' + (o.onPick ? ', Enter to choose one,' : '') + ' and plus and minus to zoom.');
  ctl.hidden = !!o.plain;
  ctl.innerHTML = `<button type="button" class="zo" aria-label="Zoom out">−</button><button type="button" class="zi" aria-label="Zoom in">+</button><button type="button" class="za" aria-label="Show all candles">All</button>${o.draw ? '<button type="button" class="dr">Draw</button>' : ''}<button type="button" class="fs">Full screen</button>`;
  const btn = c => ctl.querySelector('.' + c);

  function draw() {
    W = plot.clientWidth;
    if (!W || !o.c.length) return;
    const c = o.c, has = k => o.tools.includes(k), slots = total(), R = fp(Math.max(...c.map(x => x.h))).length > 7 ? 66 : 56, cl = E.closes(c);
    const v0 = view ? view.a : 0, vn = view ? view.n : slots, seen = view ? c.filter((_, i) => i > v0 - 1 && i < v0 + vn) : c, inView = z => !view || ((z.b ?? slots) > v0 && (z.a ?? 0) < v0 + vn);
    const lines = {}, subs = [];
    if (has('ema')) lines.ema = [E.ema(cl, 20)];
    if (has('sma')) lines.sma = [E.sma(cl, 20)];
    if (has('vwap')) lines.vwap = [E.vwap(c)];
    if (has('boll')) { const b = E.bands(cl); lines.boll = [b.up, b.mid, b.lo]; }
    if (has('volume')) subs.push(['volume', 62]);
    if (has('rsi')) subs.push(['rsi', 84]);
    if (has('macd')) subs.push(['macd', 84]);
    const under = subs.reduce((a, s) => a + s[1] + 10, 0) + 22, beside = matchMedia('(orientation:landscape) and (max-height:520px)').matches, ph = full ? Math.max(130, host.clientHeight - leg.offsetHeight - (beside ? 0 : ctl.offsetHeight + dt.offsetHeight) - under - 14) : o.h, H = ph + under;
    const fit = seen.length ? seen : c; let lo = Math.min(...fit.map(x => x.l)), hi = Math.max(...fit.map(x => x.h));
    const stretch = v => { if (v > 0) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
    if (has('levels') && !view) o.levels.forEach(l => stretch(l[0]));
    if (o.plan) Object.values(o.plan).forEach(stretch);
    o.zones.filter(inView).forEach(z => { stretch(z.lo); stretch(z.hi); });
    const pad = (hi - lo || 1) * (o.dots.some(d => d[2]) ? 0.13 : 0.07); lo -= pad; hi += pad;
    if (frozen) [lo, hi] = frozen;
    const step = (W - R - 6) / vn, X = i => 6 + step * (i - v0 + 0.5), Y = p => 6 + (hi - p) / (hi - lo) * (ph - 12), bw = Math.max(1.5, Math.min(16, step * 0.68));
    geo = { step, lo, hi, X, Y, R, ph, v0, vn, inv: y => hi - (y - 6) / (ph - 12) * (hi - lo) };
    // s is clipped to the plot so that a zoomed chart does not run under the prices; axis and pills are not.
    let s = '', axis = '', pills = '', late = '';
    const raw = (hi - lo) / 5, mag = 10 ** Math.floor(Math.log10(raw)), tick = [1, 2, 5, 10].map(m => m * mag).find(t => t >= raw);
    for (let p = Math.ceil(lo / tick) * tick; p < hi; p += tick) if (Y(p) > 10 && Y(p) < ph - 4) axis += `<line class="grid" x1="0" x2="${W - R}" y1="${Y(p)}" y2="${Y(p)}"/>` + (o.plan && Object.values(o.plan).some(q => Math.abs(Y(q) - Y(p)) < 16) ? '' : `<text class="ax" x="${W - R + 8}" y="${Y(p) + 4}">${fp(p)}</text>`);
    const every = Math.ceil(70 / step / 6) * 6;
    for (let i = Math.max(0, Math.ceil(v0 / every) * every); i < Math.min(slots, v0 + vn); i += every) axis += `<text class="ax" x="${X(i)}" y="${H - 5}" ${X(i) > 26 ? 'text-anchor="middle"' : ''}>${o.time(i)}</text>`;
    // A zone spans prices lo..hi and, if given, candle slots a..b. Without prices it is a full-height time window.
    o.zones.forEach(z => {
      const a = z.hi ? Math.max(6, Y(z.hi)) : 0, b = z.lo ? Math.min(ph - 6, Y(z.lo)) : ph, x0 = z.a == null ? 0 : 6 + step * (z.a - v0), x1 = z.b == null ? W - R : Math.min(W - R, 6 + step * (z.b - v0));
      if (!inView(z)) return;
      s += `<rect class="zone ${z.cls || ''}" x="${x0}" width="${x1 - x0}" y="${a}" height="${Math.max(2, b - a)}"/>`;
      late += `<text class="lab halo" x="${z.hi && z.a != null ? x1 - 6 : Math.max(0, x0) + (z.a == null ? 8 : 4)}" ${z.hi && z.a != null ? 'text-anchor="end"' : ''} y="${a + 15 + (z.row || 0) * 18}">${z.t}</text>`;
    });
    if (has('levels')) o.levels.forEach(([p, t]) => { s += `<line class="level" x1="0" x2="${W - R}" y1="${Y(p)}" y2="${Y(p)}"/><text class="lab halo" x="${o.levelEnd ? W - R - 8 : 8}"${o.levelEnd ? ' text-anchor="end"' : ''} y="${Y(p) + (o.levelBelow?.includes(p) || /support|low|zero/i.test(t) ? 16 : -7)}">${t} ${fp(p)}</text>`; });
    const vp = has('profile') && E.profile(c);
    if (vp) {
      const m = Math.max(...vp.v), full = (W - R) * .24, rh = Y(vp.lo) - Y(vp.lo + vp.step);
      vp.v.forEach((v, i) => { const w = v / m * full; s += `<rect class="vp ${i === vp.top ? 'poc' : i >= vp.a && i <= vp.b ? 'va' : ''}" x="${W - R - w}" width="${w}" y="${Y(vp.lo + (i + 1) * vp.step)}" height="${Math.max(1, rh - 1)}"/>`; });
      s += `<line class="pocl" x1="0" x2="${W - R}" y1="${Y(vp.poc)}" y2="${Y(vp.poc)}"/>`;
    }
    const path = (a, y) => { let d = '', on = false; a.forEach((v, i) => { if (v === null) { on = false; return; } d += `${on ? 'L' : 'M'}${X(i).toFixed(1)} ${y(v).toFixed(1)}`; on = true; }); return d; };
    if (o.closes) s += `<path class="ov ink" d="${path(cl, Y)}"/>`;
    else c.forEach((x, i) => {
      if (i < v0 - 1 || i > v0 + vn) return;
      const k = x.c >= x.o ? 'up' : 'dn', t = Y(Math.max(x.o, x.c)), b = Y(Math.min(x.o, x.c));
      s += `<g class="${k}"><line x1="${X(i)}" x2="${X(i)}" y1="${Y(x.h)}" y2="${Y(x.l)}"/><rect x="${X(i) - bw / 2}" width="${bw}" y="${t}" height="${Math.max(1.5, b - t)}"/></g>`;
    });
    for (const [k, arr] of Object.entries(lines)) arr.forEach(a => { s += `<path class="ov" d="${path(a, Y)}" stroke="${TOOLS[k].line[0]}" stroke-dasharray="${TOOLS[k].line[1]}"/>`; });
    let top = ph + 10;
    for (const [k, h] of subs) {
      s += `<line class="sep" x1="0" x2="${W}" y1="${top - 5}" y2="${top - 5}"/>`; const sub = t => { axis += `<text class="ax" x="${W - R + 8}" y="${top + 12}">${t}</text>`; };
      if (k === 'volume') { const m = Math.max(...fit.map(x => x.v)); c.forEach((x, i) => { const bh = x.v / m * (h - 4); s += `<rect class="vol ${x.c >= x.o ? 'up' : 'dn'}" x="${X(i) - bw / 2}" width="${bw}" y="${top + h - bh}" height="${bh}"/>`; }); sub('Volume'); }
      if (k === 'rsi') { const y = v => top + (100 - v) / 100 * h; [30, 70].forEach(v => { s += `<line class="level" x1="0" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>`; axis += `<text class="ax" x="${W - R + 8}" y="${y(v) + 4}">${v}</text>`; }); s += `<path class="ov ink" d="${path(E.rsi(cl), y)}"/><text class="lab halo" x="8" y="${top + 12}">RSI</text>`; }
      if (k === 'macd') {
        const m = E.macd(cl), mx = Math.max(1e-6, ...m.line.concat(m.hist).map(v => Math.abs(v || 0))), y = v => top + h / 2 - v / mx * (h / 2 - 3);
        m.hist.forEach((v, i) => { if (v !== null) s += `<rect class="vol ${v >= 0 ? 'up' : 'dn'}" x="${X(i) - bw / 2}" width="${bw}" y="${Math.min(y(0), y(v))}" height="${Math.max(1, Math.abs(y(v) - y(0)))}"/>`; });
        s += `<path class="ov ink" d="${path(m.line, y)}"/><path class="ov mute" stroke-dasharray="4 3" d="${path(m.signal, y)}"/><text class="lab halo" x="8" y="${top + 12}">MACD (solid) and signal (dashed)</text>`;
      }
      top += h + 10;
    }
    if (o.plan) {
      const { entry, stop, target } = o.plan;
      const box = (a, b, k) => a > 0 && b > 0 ? `<rect class="zone ${k}" x="${X(Math.max(0, c.length - 1))}" width="${Math.max(0, W - R - X(c.length - 1))}" y="${Math.min(Y(a), Y(b))}" height="${Math.abs(Y(a) - Y(b))}"/>` : '';
      s += box(entry, target, 'good') + box(entry, stop, 'bad');
      const rows = [['Entry', entry, 'pe'], ['Stop', stop, 'ps'], ['Target', target, 'pt']].filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]);
      let last = -99; geo.pills = [];
      rows.forEach(([n, p, k]) => { const y = Y(p), ty = Math.max(y, last + 19); last = ty; geo.pills.push([n.toLowerCase(), y, ty]); pills += `<line class="pl ${k}" x1="0" x2="${W - R}" y1="${y}" y2="${y}"/><rect class="pill ${k}" x="${W - R - 50}" width="${R + 50}" y="${ty - 9}" height="18" rx="3"/><text class="pillt" x="${W - 6}" y="${ty + 4}" text-anchor="end">${n} ${fp(p)}</text>`; });
    }
    // Lines and lettered points a page adds itself: [from candle, price, to candle, price] and [candle, price, letter]
    s += `<g clip-path="url(#${clip}p)">${o.lines.map(l => `<line class="dl on" x1="${X(l[0])}" y1="${Y(l[1])}" x2="${X(l[2])}" y2="${Y(l[3])}"/>`).join('')}${o.dots.map(([i, p, t]) => `<circle class="dh on" cx="${X(i)}" cy="${Y(p)}" r="4.5"/>${t ? `<text class="lab halo" x="${X(i)}" y="${Math.max(14, Y(p) + (p > (c[Math.max(0, i - 3)] || c[0]).c ? -9 : 20))}" text-anchor="middle">${t}</text>` : ''}`).join('')}${drawn(X, Y)}</g>${late}`;
    o.marks.forEach(m => { const x = c[m.i]; if (!x || m.i < v0 - 1 || m.i > v0 + vn) return; const y = Y(x.l) + 13, anchor = X(m.i) > W - R - 90 ? 'end' : X(m.i) < 90 ? 'start' : 'middle'; s += `<rect class="mark ${m.cls || ''}" x="${X(m.i) - bw / 2 - 4}" width="${bw + 8}" y="${Y(x.h) - 5}" height="${Y(x.l) - Y(x.h) + 10}" rx="4"/>${m.t ? `<text class="lab halo" x="${X(m.i)}" y="${Math.min(y + 8, ph - 2)}" text-anchor="${anchor}">${m.t}</text>` : ''}`; });
    if (cur >= 0 && cur < c.length) s += `<line class="cross" x1="${X(cur)}" x2="${X(cur)}" y1="0" y2="${H - 20}"/>`;
    if (cy !== null) s += `<line class="cross" x1="0" x2="${W - R}" y1="${Y(cy)}" y2="${Y(cy)}"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
    svg.innerHTML = `<clipPath id="${clip}"><rect width="${W - R}" height="${H}"/></clipPath><clipPath id="${clip}p"><rect width="${W - R}" height="${ph}"/></clipPath>${axis}<g clip-path="url(#${clip})">${s}</g>${pills}`;
    plot.style.touchAction = full ? 'none' : 'pan-y'; svg.style.cursor = o.onPick && !tool ? 'pointer' : 'crosshair';
    btn('zo').disabled = btn('za').disabled = !view; btn('zi').disabled = vn <= ZMIN;

    const at = cur >= 0 && cur < c.length ? cur : c.length - 1;
    leg.innerHTML = Object.entries(lines).map(([k, a]) => `<span><svg width="22" height="8" aria-hidden="true"><line x1="0" x2="22" y1="4" y2="4" stroke="${TOOLS[k].line[0]}" stroke-width="2.5" stroke-dasharray="${TOOLS[k].line[1]}"/></svg>${TOOLS[k].n} ${a.map(v => v[at] == null ? '' : fp(v[at])).filter(Boolean).join(' / ') || 'needs 20 candles'}</span>`).join('') + (vp ? `<span>Busiest price ${fp(vp.poc)}. Value area ${fp(vp.val)} to ${fp(vp.vah)}</span>` : '');
    if (cur >= 0 && cur < c.length && !dragging) {
      const x = c[cur], r = E.read(x);
      tip.innerHTML = `<b>${r.name}</b><span>${o.time(cur)}, ${r.dir === 'up' ? 'closed higher' : r.dir === 'down' ? 'closed lower' : 'closed flat'}</span><p>${r.words}</p><dl><dt>Open</dt><dd>${fp(x.o)}</dd><dt>High</dt><dd>${fp(x.h)}</dd><dt>Low</dt><dd>${fp(x.l)}</dd><dt>Close</dt><dd>${fp(x.c)}</dd>${has('volume') ? `<dt>Volume</dt><dd>${x.v.toLocaleString('en-US')}${o.unit}</dd>` : ''}${o.extra ? o.extra(x) : ''}</dl>`;
      tip.hidden = false;
      const tw = tip.offsetWidth, left = X(cur) + 16 + tw > W ? X(cur) - tw - 16 : X(cur) + 16;
      tip.style.left = Math.max(0, Math.min(W - tw, left)) + 'px';
    } else tip.hidden = true;
  }
  // ----- drawings -----
  const cls = i => i === sel ? ' on' : '';
  function drawn(X, Y) {
    const end = total(), dot = (p, i) => `<circle class="dh${cls(i)}" cx="${X(p[0])}" cy="${Y(p[1])}" r="${i === sel ? 7 : 4.5}"/>`;
    let t = shapes.map((d, i) => {
      let last = -99;
      const lines = E.shape(d.k, d.p, end), text = lines.filter(l => l[4]).sort((p, q) => q[1] - p[1]).map(l => { const y = Y(l[1]); if (y - last < 13) return ''; last = y; return `<text class="lab halo" x="${Math.max(0, X(l[0])) + 8}" y="${y - 4}">${l[4]}</text>`; }).join('');
      return lines.map(l => `<line class="dl${cls(i)}" x1="${X(l[0])}" y1="${Y(l[1])}" x2="${X(l[2])}" y2="${Y(l[3])}"/>`).join('') + text + d.p.map(p => dot(p, i)).join('');
    }).join('');
    if (pts.length > 1) t += `<polyline class="dl on" fill="none" points="${pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>`;
    t += pts.map(p => dot(p, sel)).join('');
    if (grab?.pt) { const p = shapes[grab.s].p[grab.j]; t += `<text class="lab halo" x="${X(p[0])}" y="${Math.max(14, Y(p[1]) - 34)}" text-anchor="middle">${fp(p[1])}</text>`; } // above the finger
    return t;
  }
  const changed = () => { o.draw?.change?.(shapes, shapes[sel]); tools(); draw(); };
  function place(p) {
    pts.push(p); const need = DRAWS[tool][1].length;
    live.textContent = `Point ${pts.length} of ${need} at ${fp(p[1])}.`;
    if (pts.length < need) { tools(); return draw(); }
    shapes.push({ k: tool, p: pts }); sel = shapes.length - 1; tool = cy = null; pts = []; changed();
  }
  function tools() {
    dt.hidden = !open; if (!open) return;
    const say = tool ? `Tap ${DRAWS[tool][1][pts.length]} (${pts.length + 1} of ${DRAWS[tool][1].length}). It snaps to the nearest high or low.` : shapes.length ? 'Drag a dot to move it. Tap a drawing to select it.' : 'Choose a drawing, then tap the chart.';
    const had = dt.contains(document.activeElement) && document.activeElement.dataset.a;
    dt.innerHTML = `<p>${say}</p><div class="row">${Object.keys(DRAWS).map(k => `<button type="button" data-a="${k}" aria-pressed="${tool === k}">${DRAWS[k][0]}</button>`).join('')}</div><div class="row">${tool ? '<button type="button" data-a="cancel">Cancel</button>' : ''}${shapes[sel] ? '<button type="button" data-a="del">Delete selected</button>' : ''}${shapes.length ? '<button type="button" data-a="clear">Clear all</button>' : ''}</div>`;
    dt.querySelectorAll('button').forEach(b => { b.onclick = () => {
      const a = b.dataset.a;
      if (DRAWS[a]) { tool = tool === a ? null : a; pts = []; sel = -1; cy = null; }
      if (a === 'cancel') { tool = cy = null; pts = []; }
      if (a === 'del') { shapes.splice(sel, 1); sel = -1; return changed(); }
      if (a === 'clear') { shapes = []; sel = -1; tool = null; pts = []; return changed(); }
      tools(); draw();
    }; });
    if (had) (dt.querySelector(`[data-a=${had}]`) || dt.querySelector('button')).focus({ preventScroll: true });
  }

  // ----- zoom and full screen -----
  function show(a, n) { const all = total(); n = Math.max(ZMIN, n); view = n >= all ? null : { n, a: Math.max(0, Math.min(all - n, a)) }; draw(); }
  const zoom = (f, at) => { if (geo) show(at - (at - geo.v0) * f, geo.vn * f); };
  const centre = () => cur >= 0 ? cur : Math.min(o.c.length - 1, view ? view.a + view.n / 2 : Infinity);
  function screen(on) {
    if (on === full) return;
    full = on; host.classList.toggle('full', on); document.documentElement.style.overflow = on ? 'hidden' : '';
    btn('fs').textContent = on ? 'Close' : 'Full screen';
    // Everything behind the chart is out of reach while it covers the page.
    if (on) for (let n = host; n !== document.body; n = n.parentElement) for (const x of n.parentElement.children) { if (x !== n && !x.inert && !/^(toast|tip)$/.test(x.id)) { x.inert = true; inerted.push(x); } }
    else { inerted.forEach(x => { x.inert = false; }); inerted = []; }
    draw(); draw(); // the legend above the plot takes its size from the first pass
  }
  btn('zi').onclick = () => zoom(.6, centre()); btn('zo').onclick = () => zoom(1 / .6, centre()); btn('za').onclick = () => { view = null; draw(); };
  btn('fs').onclick = () => { screen(!full); btn('fs').scrollIntoView({ block: 'nearest' }); };
  if (o.draw) btn('dr').onclick = () => { open = !open; tool = cy = null; pts = []; btn('dr').setAttribute('aria-pressed', open); tools(); draw(); };
  if (o.draw) btn('dr').setAttribute('aria-pressed', open);
  (o.acts || []).forEach(([t, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'act'; b.textContent = t; b.onclick = fn; ctl.append(b); });

  // ----- mouse, touch and keys -----
  // These listen on the frame, not the SVG: every redraw replaces what a finger is resting on, and a touch follows its first target.
  const spot = e => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const slot = x => geo.v0 + (x - 6) / geo.step;
  const idx = e => Math.max(0, Math.min(o.c.length - 1, Math.floor(slot(spot(e)[0]))));
  const priceAt = y => E.cents(Math.max(0.01, geo.inv(Math.max(4, Math.min(geo.ph - 4, y)))));
  // The nearest high or low under the finger, or else the exact place. Turning points count as closer, because they are what people aim for.
  function snap(x, y) {
    const i = Math.max(0, Math.min(total() - 1, Math.floor(slot(x)))), reach = touch ? 26 : 10, k = Math.ceil(reach / geo.step); let best = [i, priceAt(y)], d = reach;
    for (let j = Math.max(0, i - k); j <= Math.min(o.c.length - 1, i + k); j++) for (const [p, up] of [[o.c[j].h, 1], [o.c[j].l, 0]]) {
      const turn = o.c.slice(Math.max(0, j - 3), j + 4).every(z => up ? z.h <= p : z.l >= p), far = Math.hypot(geo.X(j) - x, geo.Y(p) - y), q = far - (turn ? reach / 2 : 0);
      if (far < reach && q < d) { d = q; best = [j, p]; }
    }
    return best;
  }
  function hit([x, y]) {
    if (tool) return null;
    let best = null, d = touch ? 26 : 10;
    shapes.forEach((q, s) => q.p.forEach((p, j) => { const r = Math.hypot(geo.X(p[0]) - x, geo.Y(p[1]) - y); if (r < d) { d = r; best = { pt: true, s, j, dx: geo.X(p[0]) - x, dy: geo.Y(p[1]) - y }; } }));
    if (best || !o.onPrice || !geo.pills) return best;
    // On a phone a line is easy to grab by its label. Elsewhere on the line the reach is small, so the page can still scroll.
    const onPill = x > W - geo.R - 56; d = !touch ? 8 : onPill || full ? 22 : 10;
    geo.pills.forEach(([k, ly, py]) => { const r = Math.abs((onPill ? py : ly) - y); if (r < d) { d = r; best = { k, dy: ly - y }; } });
    return best;
  }
  function select([x, y]) { // the drawing whose line is nearest to a tap
    let d = touch ? 18 : 8; sel = -1;
    shapes.forEach((q, i) => E.shape(q.k, q.p, total()).forEach(l => {
      const ax = geo.X(l[0]), ay = geo.Y(l[1]), bx = geo.X(l[2]) - ax, by = geo.Y(l[3]) - ay, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))), r = Math.hypot(ax + t * bx - x, ay + t * by - y);
      if (r < d) { d = r; sel = i; }
    }));
  }
  plot.addEventListener('pointerdown', e => {
    if (!geo || e.button) return;
    touch = e.pointerType !== 'mouse'; const at = spot(e); fingers.set(e.pointerId, at);
    if (fingers.size === 2) {
      const [p, q] = [...fingers.values()]; if (grab) release();
      hold = null; pinch = { d: Math.max(20, Math.hypot(p[0] - q[0], p[1] - q[1])), n: geo.vn, at: slot((p[0] + q[0]) / 2) }; skipClick = true; return;
    }
    skipClick = moved = false; grab = hit(at);
    if (grab) { dragging = true; frozen = [geo.lo, geo.hi]; if (grab.pt) { sel = grab.s; tools(); } plot.setPointerCapture(e.pointerId); draw(); }
    else if (view) { hold = { x: at[0], a: view.a }; }
  });
  // Touches that belong to the chart must not also scroll or zoom the page.
  const own = e => { if ((grab || e.touches.length > 1) && e.cancelable) e.preventDefault(); };
  plot.addEventListener('touchstart', own, { passive: false }); plot.addEventListener('touchmove', own, { passive: false });
  plot.addEventListener('pointermove', e => {
    if (!geo) return;
    const at = spot(e); if (fingers.has(e.pointerId)) fingers.set(e.pointerId, at);
    if (pinch) { const [p, q] = [...fingers.values()], n = Math.max(ZMIN, pinch.n * pinch.d / Math.max(20, Math.hypot(p[0] - q[0], p[1] - q[1]))); return show(pinch.at - ((p[0] + q[0]) / 2 - 6) / ((W - geo.R - 6) / Math.min(n, total())), n); }
    if (grab?.pt) { shapes[grab.s].p[grab.j] = snap(at[0] + grab.dx, at[1] + grab.dy); return draw(); }
    if (grab) return o.onPrice(priceAt(at[1] + grab.dy), grab.k);
    if (hold && (moved || Math.abs(at[0] - hold.x) > 6)) { if (!moved) plot.setPointerCapture(e.pointerId); moved = true; cur = -1; return show(hold.a - (at[0] - hold.x) / geo.step, view.n); }
    if (skipClick && fingers.size) return; // a finger left over from a pinch
    const i = idx(e); if (i !== cur) { cur = i; draw(); }
    if (e.pointerType === 'mouse') { const h = hit(at); svg.style.cursor = h ? h.pt ? 'move' : 'ns-resize' : o.onPick && !tool ? 'pointer' : 'crosshair'; }
  });
  function release() { const pt = grab?.pt; grab = null; dragging = false; frozen = null; if (pt) changed(); else draw(); }
  const end = e => { fingers.delete(e.pointerId); hold = null; if (fingers.size < 2) pinch = null; if (grab) { skipClick = true; release(); } };
  plot.addEventListener('pointerup', end); plot.addEventListener('pointercancel', end);
  plot.addEventListener('pointerleave', e => { if (!dragging) { fingers.delete(e.pointerId); if (cur !== -1) { cur = -1; draw(); } } });
  plot.addEventListener('click', e => {
    if (!geo || moved || skipClick) return;
    const at = spot(e); if (tool) { cur = -1; return place(snap(...at)); }
    if (shapes.length) { select(at); tools(); }
    cur = idx(e); draw(); o.onPick?.(cur);
  });
  plot.addEventListener('wheel', e => { if (geo && (e.ctrlKey || full)) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, slot(spot(e)[0])); } }, { passive: false });
  svg.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], up = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (d) {
      e.preventDefault(); cur = Math.max(0, Math.min((tool ? total() : o.c.length) - 1, (cur < 0 ? o.c.length : cur) + d));
      if (view && (cur < view.a || cur > view.a + view.n - 1)) show(cur - (d > 0 ? view.n - 1 : 0), view.n); else draw();
      const x = o.c[cur], r = x && E.read(x); if (x) live.textContent = `${o.time(cur)}. ${r.name}. Open ${fp(x.o)}, high ${fp(x.h)}, low ${fp(x.l)}, close ${fp(x.c)}, volume ${x.v}${o.unit === 'k' ? ' thousand' : o.unit}.`;
    }
    const i = cur < 0 ? o.c.length - 1 : cur, here = () => cy ?? (o.c[i] || o.c.at(-1)).c;
    if (tool && up) { e.preventDefault(); cy = E.cents(here() + up * (geo.hi - geo.lo) / 60); draw(); live.textContent = `Price ${fp(cy)}.`; }
    if (e.key === 'Enter') { if (tool) place([i, here()]); else if (cur >= 0) o.onPick?.(cur); }
    if (e.key === '+' || e.key === '=') zoom(.6, centre());
    if (e.key === '-') zoom(1 / .6, centre());
  });
  host.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (tool) { tool = cy = null; pts = []; tools(); } else if (full) { screen(false); btn('fs').focus(); }
    cur = -1; draw();
  });
  const ro = new ResizeObserver(() => { if (plot.clientWidth !== W || full) draw(); });
  ro.observe(host); tools(); draw();
  return {
    set(p) {
      const was = o.c.length; o = { ...o, ...p };
      if (cur >= o.c.length) cur = -1;
      if (p.draw) { shapes = [...(p.draw.list || [])]; sel = -1; pts = []; tool = null; tools(); }
      // While zoomed in, follow a chart that grows by a candle at a time.
      if (view && total() <= view.n) view = null;
      if (view && o.c.length > was && was <= view.a + view.n + 1 && o.c.length > view.a + view.n - 1) view.a = Math.min(total() - view.n, o.c.length + 1 - view.n);
      draw();
    },
    stop() { ro.disconnect(); screen(false); },
  };
}

// Small static candle drawing for the pattern cards. bars = [open, high, low, close] on any scale.
function mini(bars, h = 110, st = bars.length > 8 ? 11 : 20) {
  const hi = Math.max(...bars.map(b => b[1])), lo = Math.min(...bars.map(b => b[2])), Y = p => 6 + (hi - p) / (hi - lo) * (h - 12), w = st * 0.66;
  return `<svg class="mini" viewBox="0 0 ${bars.length * st + 8} ${h}" height="${h}" width="${bars.length * st + 8}" aria-hidden="true">${bars.map(([o, a, b, c], i) => { const x = 4 + st * (i + .5); return `<g class="${c >= o ? 'up' : 'dn'}"><line x1="${x}" x2="${x}" y1="${Y(a)}" y2="${Y(b)}"/><rect x="${x - w / 2}" width="${w}" y="${Y(Math.max(o, c))}" height="${Math.max(2, Math.abs(Y(o) - Y(c)))}"/></g>`; }).join('')}</svg>`;
}
