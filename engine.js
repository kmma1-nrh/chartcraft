// ChartCraft engine: pure functions only (no DOM), so test.js can check them in Node.
const E = (() => {
  const cents = x => Math.round(x * 100) / 100;
  const price = x => x.toLocaleString('en-US', { minimumFractionDigits: x >= 1e4 ? 0 : 2, maximumFractionDigits: x >= 1e4 ? 0 : 2 });

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Build candles from a script. A segment is either
     {n, to, v, w, min, max}: n candles drifting to price `to`, volume multiple v, wiggle w, or
     {k: [[open, high, low, close, volumeMultiple], ...], tag}: exact candles; tag names the last one. `flip` mirrors prices around 50. */
  function build(start, segs, seed = 1, flip = false) {
    const r = rng(seed), c = [], tags = {};
    let p = start;
    const vol = v => Math.round(90 * v * (0.75 + r() * 0.5));
    for (const s of segs) {
      if (s.k) {
        for (const [o, h, l, cl, v = 1] of s.k) { c.push({ o, h, l, c: cl, v: vol(v) }); p = cl; }
        if (s.tag) tags[s.tag] = c.length - 1;
        continue;
      }
      const from = p, w = s.w ?? 0.14, lo = s.min ?? -Infinity, hi = s.max ?? Infinity;
      const clamp = x => Math.min(hi, Math.max(lo, x));
      for (let i = 1; i <= s.n; i++) {
        const o = p;
        const drift = from + (s.to - from) * i / s.n;
        const cl = i === s.n ? s.to : clamp(drift + (r() - 0.5) * w * 2.4);
        const h = Math.min(Math.max(o, cl) + r() * w, Math.max(hi, o, cl));
        const l = Math.max(Math.min(o, cl) - r() * w, Math.min(lo, o, cl));
        c.push({ o: cents(o), h: cents(h), l: cents(l), c: cents(cl), v: vol(s.v ?? 1) });
        p = cl;
      }
    }
    const m = x => cents(100 - x);
    return { c: flip ? c.map(x => ({ o: m(x.o), h: m(x.l), l: m(x.h), c: m(x.c), v: x.v })) : c, tags };
  }

  // ---------- indicators (arrays aligned to candles, null until enough data) ----------
  const closes = c => c.map(x => x.c);
  const sma = (x, n) => x.map((_, i) => i < n - 1 ? null : x.slice(i - n + 1, i + 1).reduce((a, b) => a + b, 0) / n);
  function ema(x, n) {
    const out = [], k = 2 / (n + 1);
    let e = 0;
    x.forEach((v, i) => {
      if (i < n) { e += v / n; out.push(i === n - 1 ? e : null); }
      else { e = v * k + e * (1 - k); out.push(e); }
    });
    return out;
  }
  function vwap(c) {
    let pv = 0, v = 0;
    return c.map(x => { pv += (x.h + x.l + x.c) / 3 * x.v; v += x.v; return pv / v; });
  }
  function rsi(x, n = 14) {
    let g = 0, l = 0;
    return x.map((v, i) => {
      if (!i) return null;
      const d = v - x[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
      if (i <= n) { g += up / n; l += dn / n; if (i < n) return null; }
      else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; }
      return g + l === 0 ? 50 : 100 * g / (g + l);
    });
  }
  function macd(x) {
    const a = ema(x, 12), b = ema(x, 26);
    const line = x.map((_, i) => b[i] === null ? null : a[i] - b[i]);
    const first = line.findIndex(v => v !== null);
    if (first < 0) return { line, signal: line, hist: line };
    const signal = [...Array(first).fill(null), ...ema(line.slice(first), 9)];
    return { line, signal, hist: line.map((v, i) => signal[i] === null ? null : v - signal[i]) };
  }
  function bands(x, n = 20, k = 2) {
    const mid = sma(x, n);
    const sd = x.map((_, i) => mid[i] === null ? null :
      Math.sqrt(x.slice(i - n + 1, i + 1).reduce((a, v) => a + (v - mid[i]) ** 2, 0) / n));
    return { mid, up: mid.map((m, i) => m === null ? null : m + k * sd[i]), lo: mid.map((m, i) => m === null ? null : m - k * sd[i]) };
  }
  const atr = (c, i, n = 10) => {
    const s = c.slice(Math.max(0, i - n + 1), i + 1);
    return s.reduce((a, x) => a + x.h - x.l, 0) / s.length;
  };

  // ---------- reading one candle ----------
  function read(c) {
    const range = c.h - c.l, body = Math.abs(c.c - c.o), up = c.h - Math.max(c.o, c.c), lo = Math.min(c.o, c.c) - c.l;
    const dir = c.c > c.o ? 'up' : c.c < c.o ? 'down' : 'flat';
    const f = x => range ? x / range : 0;
    let name = 'Ordinary candle', key = 'plain', words = dir === 'up' ? 'Buyers finished ahead, with some back and forth.' : 'Sellers finished ahead, with some back and forth.';
    if (!range) { key = 'none'; name = 'No movement'; words = 'Every trade happened at one price.'; }
    else if (f(body) <= 0.1) {
      key = 'doji'; name = 'Doji'; words = 'It closed almost where it opened. Neither side won.';
      if (f(lo) >= 0.6) { name = 'Dragonfly doji'; words = 'Sellers pushed it down, then buyers took all of it back.'; }
      if (f(up) >= 0.6) { name = 'Gravestone doji'; words = 'Buyers pushed it up, then sellers took all of it back.'; }
    }
    else if (lo >= 2 * body && f(up) <= 0.15) { key = 'hammer'; name = 'Hammer shape'; words = 'Price fell hard, then buyers pulled it back near the high.'; }
    else if (up >= 2 * body && f(lo) <= 0.15) { key = 'star'; name = 'Shooting star shape'; words = 'Price jumped, then sellers pushed it back near the low.'; }
    else if (f(body) >= 0.85) { key = 'full'; name = dir === 'up' ? 'Strong up candle' : 'Strong down candle'; words = dir === 'up' ? 'Buyers were in charge from open to close.' : 'Sellers were in charge from open to close.'; }
    return { range, body, up, lo, dir, name, key, words, pct: f(body) };
  }

  // ---------- Tool Overload Check ----------
  const PRICE_TOOLS = ['ema', 'sma', 'rsi', 'macd', 'boll'];
  function toolCheck(on) {
    const has = k => on.includes(k), clash = [], missing = [];
    if (has('rsi') && has('macd')) clash.push('RSI and MACD both measure momentum from the same closing prices. Two yeses are really one yes.');
    if (has('ema') && has('sma')) clash.push('EMA and SMA are both averages of recent price. Pick the one you find easier to read.');
    if (has('sma') && has('boll')) clash.push('The middle Bollinger Band already is a 20-candle SMA. You are drawing it twice.');
    if (has('ema') && has('macd')) clash.push('MACD is built from the gap between two EMAs, so it mostly repeats what the EMA shows.');
    const n = PRICE_TOOLS.filter(has).length;
    if (n > 2) clash.push(`${n} of your tools are calculated from price alone. They will tend to agree, and all of them lag.`);
    if (!has('volume')) missing.push('Volume is off, so you cannot see how many shares backed a move.');
    if (!has('vwap') && !has('levels') && !has('profile')) missing.push('No context tool is on. Add key levels, VWAP or the volume profile to see where price is, not only what it is doing.');
    return { status: clash.length ? 'overloaded' : missing.length ? 'incomplete' : 'balanced', clash, missing };
  }

  // ---------- volume by price ----------
  // shortcut: a candle's volume is spread evenly over its high-low range, use trade-by-trade data if exact rows ever matter
  function profile(c, rows = 24) {
    const lo = Math.min(...c.map(x => x.l)), hi = Math.max(...c.map(x => x.h)), step = (hi - lo) / rows || .01, v = Array(rows).fill(0);
    for (const x of c) {
      const a = Math.min(rows - 1, Math.floor((x.l - lo) / step)), b = Math.min(rows - 1, Math.max(a, Math.ceil((x.h - lo) / step - 1e-9) - 1)), span = x.h - x.l;
      for (let i = a; i <= b; i++) v[i] += span ? x.v * Math.max(0, Math.min(x.h, lo + (i + 1) * step) - Math.max(x.l, lo + i * step)) / span : x.v;
    }
    const total = v.reduce((a, b) => a + b, 0), top = v.indexOf(Math.max(...v));
    // The value area grows from the busiest row toward the busier neighbor until it holds 70%.
    let a = top, b = top, sum = v[top];
    while (sum < .7 * total - 1e-9) { const up = b + 1 < rows ? v[b + 1] : -1, dn = a ? v[a - 1] : -1; sum += up >= dn ? v[++b] : v[--a]; }
    return { lo, step, v, total, top, a, b, share: sum / total, poc: lo + (top + .5) * step, val: lo + a * step, vah: lo + (b + 1) * step };
  }

  // ---------- readiness: our own thresholds, not a standard ----------
  const READY = { test: .8, trades: 50, rules: .9 };
  function readiness({ tests, journal }) {
    const last = tests.at(-1), done = journal.filter(e => e.kind === 'trade' && e.rules).sort((a, b) => b.at - a.at), recent = done.slice(0, READY.trades);
    const kept = recent.filter(e => e.rules.every(Boolean) && !(e.tags || []).some(t => t.startsWith('Own rule'))).length;
    return {
      test: { have: last ? last.score : 0, of: last ? last.n : 20, ok: !!last && last.score >= READY.test * last.n - 1e-9 },
      trades: { have: Math.min(done.length, READY.trades), of: READY.trades, ok: done.length >= READY.trades },
      rules: { have: kept, of: recent.length, ok: recent.length >= READY.trades && kept >= READY.rules * recent.length - 1e-9 },
    };
  }
  const week = day => Math.floor((day - 4) / 7); // day number to week number, Monday first

  // ---------- risk ----------
  function size({ acct, pct, entry, stop, target, slip = 0 }) {
    const dist = Math.abs(entry - stop), dir = entry > stop ? 1 : -1;
    if (![acct, pct, entry, stop].every(x => x > 0) || !dist || slip < 0) return null;
    const budget = acct * pct / 100, shares = Math.floor(budget / (dist + slip) + 1e-9);
    const reward = target > 0 ? (target - entry) * dir : NaN;
    const r = reward / dist;
    return { dir, dist, budget, shares, loss: shares * (dist + slip), value: shares * entry, r, gain: shares * reward, breakeven: r > 0 ? 1 / (1 + r) : NaN };
  }
  const afterLosses = (pct, n) => (1 - pct / 100) ** n;
  // Long position on margin: equity left minus the maintenance requirement at this price.
  const marginExcess = ({ equity, shares, entry, price, maint = 25 }) => equity + shares * (price - entry) - shares * price * maint / 100;

  // ---------- orders ----------
  function order({ type, side, stop, limit, trail }, mids, spread) {
    const buy = side === 'buy', half = spread / 2, px = m => cents(buy ? m + half : m - half);
    const better = (a, b) => buy ? a <= b : a >= b;
    let armed = type === 'market' || type === 'limit', best = mids[0], trigger = null;
    for (let i = 0; i < mids.length; i++) {
      const m = mids[i];
      best = buy ? Math.min(best, m) : Math.max(best, m);
      if (!armed) {
        const s = type === 'trailing' ? cents(best + (buy ? trail : -trail)) : stop;
        if (buy ? m >= s : m <= s) { armed = true; trigger = { i, price: s }; }
      }
      if (!armed) continue;
      if (type === 'limit' || type === 'stop-limit') { if (better(px(m), limit)) return { i, price: px(m), trigger }; }
      else return { i, price: px(m), trigger };
    }
    return { i: -1, price: null, trigger };
  }
  function walkBook(levels, qty) {
    let left = qty, cost = 0;
    const used = [];
    for (const [p, s] of levels) {
      const t = Math.min(left, s);
      if (!t) break;
      cost += t * p; left -= t; used.push([p, t]);
    }
    const filled = qty - left;
    return { filled, avg: filled ? cost / filled : null, used };
  }

  // Walk candles for one planned trade. If a candle touches both stop and target, assume the stop came first.
  function runTrade(c, { entry, stop, target, last }) {
    const dir = target > entry ? 1 : -1, risk = Math.abs(entry - stop);
    let at = -1, fill = entry;
    for (let i = 0; i < c.length; i++) {
      const x = c[i];
      if (at < 0) {
        const market = Math.abs(entry - last) < 0.0015 * last;
        if (market) fill = x.o;
        else if (entry > last ? x.h >= entry : x.l <= entry) fill = entry > last ? Math.max(entry, x.o) : Math.min(entry, x.o);
        else continue;
        at = i;
      }
      if (dir > 0 ? x.l <= stop : x.h >= stop) {
        const px = i > at ? (dir > 0 ? Math.min(stop, x.o) : Math.max(stop, x.o)) : stop;
        return { at, out: i, how: 'stop', price: px, r: (px - fill) * dir / risk };
      }
      if (i > at && (dir > 0 ? x.h >= target : x.l <= target)) return { at, out: i, how: 'target', price: target, r: (target - fill) * dir / risk };
    }
    if (at < 0) return { at, out: -1, how: 'nofill', price: null, r: 0 };
    const px = c[c.length - 1].c;
    return { at, out: c.length - 1, how: 'time', price: px, r: (px - fill) * dir / risk };
  }

  // ---------- Spot the Setup ----------
  const SETUPS = [
    { id: 'flag', name: ['Bull flag', 'Bear flag'], dir: 1, start: 48, pre: [{ n: 14, to: 48.5, v: .8, min: 47.7, max: 48.8 }, { n: 7, to: 51, v: 2.2, max: 51.1 }, { n: 10, to: 50.4, v: .5, w: .11, min: 50.1, max: 51 }],
      post: [{ k: [[50.4, 51.3, 50.35, 51.25, 2.5]] }, { n: 14, to: 53.6, v: 1.5 }], entry: [50.2, 51.3], inval: 50.1, target: [52, 53.6],
      why: 'A sharp move on heavy volume, then a small, quiet drift against it. The quiet drift suggests few people wanted to exit.', fail: 'It would have failed if the drift had grown past half of the first move, or if volume had risen during the drift.' },
    { id: 'bounce', name: ['Support bounce', 'Resistance rejection'], dir: 1, start: 50.5, pre: [{ n: 7, to: 49.1, min: 49 }, { n: 9, to: 51.5, max: 51.7 }, { n: 9, to: 49.1, min: 49 }, { n: 8, to: 51.4, max: 51.7 }, { n: 8, to: 49.2, min: 49 }, { k: [[49.2, 49.38, 48.7, 49.33, 2.4]] }],
      post: [{ n: 14, to: 51.6, v: 1.3, min: 49 }, { n: 4, to: 51.3 }], entry: [48.95, 49.65], inval: 48.7, target: [50.6, 51.7],
      why: 'Price returned to a level that had held twice. A long wick poked through it and closed back on the right side, on heavy volume.', fail: 'It would have failed if a later candle had closed beyond that wick. That is why the stop goes there.' },
    { id: 'breakout', name: ['Breakout with volume', 'Breakdown with volume'], dir: 1, start: 49.5, pre: [{ n: 7, to: 50.9, max: 51 }, { n: 7, to: 49.9, min: 49.8 }, { n: 7, to: 50.9, max: 51 }, { n: 7, to: 50.3, min: 50.2, v: .7 }, { n: 5, to: 50.9, max: 51 }, { k: [[50.9, 51.45, 50.85, 51.4, 2.9]] }],
      post: [{ n: 3, to: 51.1, v: .6, min: 51 }, { n: 14, to: 53.7, v: 1.5, min: 51 }], entry: [50.95, 51.65], inval: 50.85, target: [52.4, 53.7],
      why: 'The same ceiling was tested repeatedly with shallower dips, then price closed beyond it with about three times normal volume.', fail: 'It would have failed if price had closed back inside the old range. A breakout that cannot stay out is a trap.' },
    { id: 'fakeout', name: ['Thin breakout', 'Thin breakdown'], dir: 0, start: 49.8, pre: [{ n: 8, to: 50.8, max: 51, v: .8 }, { n: 9, to: 49.6, min: 49.4, v: .7 }, { n: 9, to: 50.8, max: 51, v: .6 }, { n: 5, to: 50.6, v: .4, max: 51 }, { k: [[50.6, 51.5, 50.55, 51.12, .35]] }],
      post: [{ k: [[51.12, 51.2, 50.6, 50.65, 1.2]] }, { n: 12, to: 49.4, v: 1.2 }],
      why: 'Price moved past the level on about a third of normal volume and left a long wick. Few traders took part.', fail: 'With little participation, a handful of orders can push price past a level. There was nobody left to keep it there.' },
    { id: 'chop', name: ['Choppy range', 'Choppy range'], dir: 0, start: 50, pre: [{ n: 6, to: 50.3, v: .5, w: .24 }, { n: 6, to: 49.8, v: .45, w: .26 }, { n: 6, to: 50.25, v: .4, w: .24 }, { n: 6, to: 49.9, v: .4, w: .26 }, { n: 6, to: 50.2, v: .35, w: .24 }, { n: 5, to: 50.02, v: .35, w: .24 }],
      post: [{ n: 6, to: 50.35, v: .4, w: .28 }, { n: 6, to: 49.7, v: .4, w: .28 }, { n: 6, to: 50.1, v: .4, w: .28 }],
      why: 'Candles overlap, wicks stick out both ways, and volume is fading. Price is in the middle, far from any useful level.', fail: 'In chop, any sensible stop sits inside the normal noise. You get stopped out even when you guess the direction.' },
    { id: 'pullback', name: ['Trend pullback', 'Trend pullback'], dir: 1, start: 47.5, pre: [{ n: 8, to: 49.5, v: 1.5, max: 49.6 }, { n: 5, to: 48.8, v: .7, min: 48.7 }, { n: 8, to: 51, v: 1.5, max: 51.1 }, { n: 6, to: 49.75, v: .6, min: 49.5 }, { k: [[49.75, 50, 49.45, 49.95, 1.5]] }],
      post: [{ n: 3, to: 50.3, v: .8, max: 50.5 }, { n: 5, to: 49, v: 2 }, { n: 8, to: 48.3, v: 1.3 }], entry: [49.5, 50.3], inval: 49.45, target: [50.9, 52.4],
      why: 'A healthy trend pulled back quietly to the old breakout area, and buyers answered.', fail: 'This one lost even though the setup was sound. The other side simply arrived with twice the volume. Good setups lose often. The stop is what keeps this ordinary.' },
    { id: 'sweep', name: ['Sweep and reclaim', 'Sweep and reject'], dir: 1, start: 51.6, pre: [{ n: 8, to: 50.1, min: 50 }, { n: 8, to: 51.3, max: 51.5 }, { n: 8, to: 50.1, min: 50 }, { n: 6, to: 50.9 }, { n: 6, to: 50.15, min: 50 }, { k: [[50.15, 50.4, 49.4, 50.33, 2.7]] }],
      post: [{ n: 4, to: 50.6, min: 50, v: 1 }, { n: 13, to: 52.6, v: 1.4, min: 50.1 }], entry: [49.95, 50.7], inval: 49.4, target: [51.3, 52.6],
      why: 'Price dipped past an obvious level where many stops sat, then closed back over it in the same candle on heavy volume.', fail: 'It would have failed if price had closed beyond the wick. Then it was a real break, not a sweep.' },
    { id: 'wedge', name: ['Falling wedge break', 'Rising wedge break'], dir: 1, start: 53, pre: [{ n: 8, to: 50.8, min: 50.7 }, { n: 6, to: 51.8, max: 51.9, v: .9 }, { n: 7, to: 50.4, min: 50.3, v: .8 }, { n: 5, to: 51.05, max: 51.1, v: .7 }, { n: 6, to: 50.2, min: 50.1, v: .5 }, { k: [[50.2, 51, 50.15, 50.95, 2.4]] }],
      post: [{ n: 3, to: 50.85, v: .7, min: 50.6 }, { n: 13, to: 53, v: 1.4, min: 50.6 }], entry: [50.6, 51.2], inval: 50.1, target: [51.9, 53],
      why: 'Each push went less far than the one before while volume dried up. Then a strong candle broke the squeeze.', fail: 'It would have failed if price had slipped back into the wedge and closed past its tip.' },
    { id: 'late', name: ['Late chase after a run', 'Late chase after a drop'], dir: 0, start: 47.8, pre: [{ n: 16, to: 48.2, v: .7, min: 47.5, max: 48.6 }, { n: 5, to: 49.6, v: 1.8 }, { n: 5, to: 51.4, v: 2.4 }, { k: [[51.4, 52.6, 51.35, 52.5, 3.4]] }],
      post: [{ k: [[52.5, 52.9, 51.8, 51.9, 2.6]] }, { n: 10, to: 50.3, v: 1.3 }, { n: 5, to: 50.7 }],
      why: 'Price ran a long way without a pause. The nearest logical stop is several candles away, so the risk is large and the easy part is gone.', fail: 'Late buyers had no nearby level behind them. When early traders took profits, the late ones had to exit too.' },
  ];

  function round(seed, id) {
    const r = rng(seed * 7919 + 13);
    const t = id ? SETUPS.find(s => s.id === id) : SETUPS[Math.floor(r() * SETUPS.length)];
    const flip = r() < 0.5, k = [0.5, 1, 2, 4][Math.floor(r() * 4)];
    const px = p => cents((flip ? 100 - p : p) * k);
    const all = build(t.start, [...t.pre, ...t.post], seed).c.map(x => ({ o: px(x.o), h: px(flip ? x.l : x.h), l: px(flip ? x.h : x.l), c: px(x.c), v: x.v }));
    const cut = t.pre.reduce((a, s) => a + (s.k ? s.k.length : s.n), 0);
    const zone = z => z && z.map(px).sort((a, b) => a - b);
    return { id: t.id, name: t.name[+flip], dir: t.dir * (flip ? -1 : 1), c: all.slice(0, cut), post: all.slice(cut), entry: zone(t.entry), inval: t.inval && px(t.inval), target: zone(t.target), room: k, why: t.why, fail: t.fail };
  }

  // A real chart from history.js in the same form as round(). The texts state only what the selection rule checked.
  const REAL = { // name and why are shown before the ending, so they must not give it away
    sweep: [d => d > 0 ? 'Sweep and reclaim' : 'Sweep and reject', d => `Price traded past the most obvious ${d > 0 ? 'low' : 'high'} on the chart, where stops tend to sit, then closed back inside on heavy volume.`, 'It fails if a later candle closes beyond that wick. Then it was a real break, not a sweep.'],
    breakout: [d => d > 0 ? 'Breakout with volume' : 'Breakdown with volume', d => `The same ${d > 0 ? 'ceiling' : 'floor'} was tested at least three times. Then a candle closed beyond it on more than twice normal volume.`, 'It fails if price closes back inside the old range and stays there.'],
    pullback: [() => 'Trend pullback', d => `A strong ${d > 0 ? 'rise' : 'fall'} gave back between a third and a half on lighter volume. Then a candle turned back with the trend.`, 'It fails if the pullback keeps growing past its own turning point.'],
    fvg: [() => 'Return to a fair value gap', d => `Price swept an old ${d > 0 ? 'low' : 'high'}, then moved away hard enough to leave a fair value gap. Here it has come back into that gap.`, 'It fails if price goes all the way through the gap and past the sweep.'],
    flag: [d => d > 0 ? 'Bull flag' : 'Bear flag', d => `A steep ${d > 0 ? 'rise' : 'drop'}, then a small drift against it on much lighter volume. The last candle turned back out of the drift.`, 'It fails if price slips past the far edge of the drift.'],
    wedge: [d => d > 0 ? 'Falling wedge break' : 'Rising wedge break', d => `Three swings in a row squeezed ${d > 0 ? 'lower' : 'higher'} while volume faded. Then a candle closed outside the squeeze.`, 'It fails if price slips back into the wedge and past its tip.'],
    bos: [() => 'Break of structure', d => `Price was making ${d > 0 ? 'higher highs and higher lows' : 'lower highs and lower lows'}. A strong candle then closed past the last swing ${d > 0 ? 'high' : 'low'}, the same way as the trend.`, 'It fails if price closes back past that level and keeps going.'],
    mss: [() => 'Market structure shift', d => `Price had been making ${d > 0 ? 'lower highs and lower lows' : 'higher highs and higher lows'}. A strong candle then closed past the last swing ${d > 0 ? 'high' : 'low'}, against that trend.`, 'It fails if the old trend picks up again and price passes the point it turned from.'],
    fakeout: [d => d > 0 ? 'Thin breakout' : 'Thin breakdown', d => `Price edged past an earlier ${d > 0 ? 'high' : 'low'} on clearly less volume than normal. Few traders took part.`, 'A thin break can still run. But with so few traders behind it, there is little to hold price past the level.'],
    chop: [() => 'Choppy range', () => 'Three hours of overlapping candles ended almost where they began, and volume faded. Price sits mid-range, away from either edge.', 'In chop, any sensible stop sits inside normal movement. Even a correct guess can be stopped out.'],
    late: [d => d > 0 ? 'Late chase after a run' : 'Late chase after a drop', () => 'Price moved about nine normal candles’ worth in 40 minutes without a pause. The nearest logical stop is far away.', 'The move may well continue. But entering here means a large risk, or a stop with no level behind it.'],
  };
  function real(h) {
    const all = h.k.map(([o, hi, l, c, v]) => ({ o, h: hi, l, c, v })), [name, why, fail] = REAL[h.id];
    return { ...h, name: name(h.side), why: why(h.side), fail, c: all.slice(0, 60), post: all.slice(60) };
  }

  // plan null = "no trade". Grades the plan separately from the result.
  function grade(rd, plan) {
    if (!plan) return { checks: [{ ok: !rd.dir, t: rd.dir ? 'There was a tradable setup here. Skipping costs nothing, so this is a mild miss.' : 'Correct. Standing aside was the best trade.' }], run: null, good: !rd.dir };
    const { entry, stop, target } = plan, dir = target > entry ? 1 : -1;
    const run = runTrade(rd.post, { ...plan, last: rd.c[rd.c.length - 1].c });
    if (!rd.dir) return { checks: [{ ok: false, t: 'This was a chart to skip. Any plan here depends on luck.' }], run, good: false };
    const e = 0.02 * rd.room, in_ = (z, x) => x >= z[0] - e && x <= z[1] + e;
    const beyond = (rd.inval - stop) * rd.dir, rr = Math.abs(target - entry) / Math.abs(entry - stop);
    const checks = [
      { ok: dir === rd.dir, t: dir === rd.dir ? 'You traded in the direction the evidence pointed.' : 'Your direction goes against the evidence on the chart.' },
      { ok: in_(rd.entry, entry), t: in_(rd.entry, entry) ? 'Your entry is close to the level that matters.' : `Your entry is away from the setup. The useful area was ${price(rd.entry[0])} to ${price(rd.entry[1])}.` },
      { ok: beyond >= -e && beyond <= 0.9 * rd.room, t: beyond < -e ? `Your stop sits inside normal movement. The idea is only wrong past ${price(rd.inval)}.` : beyond > 0.9 * rd.room ? `Your stop is much further than needed. The idea is already wrong past ${price(rd.inval)}.` : 'Your stop sits just past the point where the idea is wrong.' },
      { ok: rr >= 1.5, t: rr >= 1.5 ? `You aim to make ${rr.toFixed(1)} times what you risk.` : `You aim to make only ${rr.toFixed(1)} times what you risk. Look for at least 1.5.` },
      { ok: in_(rd.target, target), t: in_(rd.target, target) ? 'Your target is somewhere price could realistically reach.' : `Your target is not at a realistic area. A sensible zone was ${price(rd.target[0])} to ${price(rd.target[1])}.` },
    ];
    return { checks, run, good: checks.every(x => x.ok) };
  }

  // ---------- simulator ----------
  function session(seed, kind) {
    const r = rng(seed * 104729 + 7), segs = [];
    const start = cents(30 + r() * 60), u = start / 50;
    let p = start, left = 78, bias = r() < 0.5 ? 1 : -1;
    const go = (n, d, v, w) => { n = Math.min(n, left); if (n) { p = cents(p + d * u); segs.push({ n, to: p, v, w: w * u }); left -= n; } };
    go(12, bias * 0.7, 1.4, .2);
    go(13, -bias * 0.3, .7, .15);
    if (kind === 'spike') { go(4, bias * 2.4, 3, .2); go(8, -bias * 1.5, 1.4, .2); }
    while (left) {
      const x = r(), n = 8 + Math.floor(r() * 9);
      if (x < 0.35) go(n, bias * (1 + r() * 1.4), 1.4, .17);
      else if (x < 0.6) go(n, (r() - 0.5) * 0.4, .5, .2);
      else if (x < 0.8) go(4, bias * 1.7, 2.6, .2);
      else { bias = -bias; go(n, bias * 1.3, 1.3, .18); }
    }
    return build(start, segs, seed).c;
  }
  // Behaviour warnings before a paper trade. bars = candles since the last losing exit (null if none).
  function flags({ c, i, dir, riskPct, rr, sinceLoss, trades, dayR }) {
    const out = [], move = (c[i].c - c[Math.max(0, i - 4)].o) * dir;
    if (sinceLoss !== null && sinceLoss <= 3) out.push({ k: 'Revenge risk', t: `You closed a loss ${sinceLoss} candle${sinceLoss === 1 ? '' : 's'} ago. Is this a new setup, or an attempt to win it back?` });
    if (move > 2.8 * atr(c, i, 20)) out.push({ k: 'FOMO risk', t: 'Price has already run hard in your direction. You may be chasing.' });
    if (riskPct > 2) out.push({ k: 'Oversized', t: `You are risking ${riskPct}% on one trade. Many traders keep it at 1% or less.` });
    if (rr < 1.5) out.push({ k: 'Thin reward', t: `The target pays ${rr.toFixed(1)} times the risk. You would need to win more than ${Math.round(100 / (1 + rr))}% of the time to profit.` });
    if (trades >= 4) out.push({ k: 'Overtrading', t: `This would be trade ${trades + 1} of the session.` });
    if (dayR <= -3) out.push({ k: 'Daily limit hit', t: `You are down ${Math.abs(dayR).toFixed(1)}R today. A daily loss limit would end the session here.` });
    return out;
  }

  // ---------- bigger candles, odds, costs, volatility ----------
  const agg = (c, n) => Array.from({ length: Math.ceil(c.length / n) }, (_, i) => { const g = c.slice(i * n, i * n + n); return { o: g[0].o, h: Math.max(...g.map(x => x.h)), l: Math.min(...g.map(x => x.l)), c: g[g.length - 1].c, v: g.reduce((a, x) => a + x.v, 0) }; });
  // Average result per trade, in R. win is a share from 0 to 1.
  const expect = ({ win, rr, cost = 0 }) => win * rr - (1 - win) - cost;
  // Chance that n trades end above zero. Exact, not simulated.
  function ahead(n, { win, rr, cost = 0 }) {
    if (win <= 0 || win >= 1) return expect({ win, rr, cost }) > 0 ? 1 : 0;
    let lg = n * Math.log(1 - win), sum = 0;
    for (let k = 0; k <= n; k++) { if (k * rr - (n - k) - n * cost > 1e-9) sum += Math.exp(lg); lg += Math.log((n - k) / (k + 1)) + Math.log(win / (1 - win)); }
    return Math.min(1, sum);
  }
  // Chance of at least one run of k losses somewhere in n trades.
  function streakOdds(n, win, k) {
    let s = Array(k).fill(0), hit = 0; s[0] = 1; // s[i] = chance of being on a run of i losses, with no full run yet
    for (let i = 0; i < n; i++) { const w = s.reduce((a, x) => a + x, 0) * win; hit += s[k - 1] * (1 - win); s = [w, ...s.slice(0, -1).map(x => x * (1 - win))]; }
    return hit;
  }
  // One round trip at market. Rates checked December 2026: SEC fee $20.60 per $1,000,000 sold, FINRA fee from January 1, 2027.
  function costs({ shares, price, spread = 0, slip = 0, comm = 0, short = false, borrow = 0, nights = 0 }) {
    const value = shares * price, fees = value * 20.6 / 1e6 + Math.min(9.79, shares * .000195), loan = short ? value * borrow / 100 / 365 * nights : 0;
    const p = { spread: spread * shares, slip: 2 * slip * shares, comm: 2 * comm, fees, loan }, total = Object.values(p).reduce((a, x) => a + x, 0);
    return { ...p, total, perShare: total / shares };
  }
  // Midpoint pulled toward the side with fewer shares waiting
  const fairPrice = (bid, ask, bidSize, askSize) => (bid * askSize + ask * bidSize) / (bidSize + askSize);
  // Normal move for a holding time, from yearly volatility in percent. A trading day has 390 minutes.
  const usualMove = (px, iv, minutes = 390) => px * iv / 100 / Math.sqrt(252) * Math.sqrt(minutes / 390);

  // ---------- your own if-then rules ----------
  // t = [before the number, after it], broken = true when the trade being planned goes against it
  const RULES = {
    trades: { s: 'trade limit', t: ['If I have taken', 'trades, then I stop for the day.'], n: 3, min: 1, max: 20, step: 1, broken: (x, n) => x.trades >= n },
    loss: { s: 'daily stop', t: ['If I am down', 'R today, then I stop for the day.'], n: 3, min: 1, max: 10, step: .5, broken: (x, n) => x.dayR <= -n },
    wait: { s: 'wait after a loss', t: ['If I take a loss, then I wait', 'candles before the next trade.'], n: 4, min: 1, max: 24, step: 1, broken: (x, n) => x.sinceLoss !== null && x.sinceLoss < n },
    risk: { s: 'risk limit', t: ['If the risk is above', '% of the account, then I cut the size.'], n: 1, min: .25, max: 5, step: .25, broken: (x, n) => x.riskPct > n },
    reward: { s: 'smallest reward', t: ['If the target pays less than', 'times the risk, then I pass.'], n: 2, min: 1, max: 5, step: .5, broken: (x, n) => x.rr < n - .05 },
    late: { s: 'no late trades', t: ['If fewer than', 'candles are left, then I open nothing new.'], n: 6, min: 2, max: 30, step: 1, broken: (x, n) => x.left < n },
    setup: { s: 'name the setup', t: ['If I cannot name the setup, then I pass.'], broken: x => x.setup === 'No clear setup' },
    calm: { s: 'only when calm', t: ['If I do not feel calm, then I pass.'], broken: x => x.feel !== 'Calm' },
  };
  const ruleText = (k, n) => { const [a, b] = RULES[k].t; return b ? `${a} ${n}${/^[R%]/.test(b) ? '' : ' '}${n === 1 ? b.replace(/^(trade|candle)s/, '$1') : b}` : a; };
  const broken = (mine, x) => Object.keys(mine).filter(k => RULES[k]?.broken(x, mine[k]));

  // ---------- drawings ----------
  // The lines of one drawing as [candle, price, candle, price, label?]. p holds its points as [candle, price]; lines run on to candle `end`.
  const FIB = [0, .236, .382, .5, .618, .786, 1];
  function shape(k, p, end) {
    const s = p.slice().sort((a, b) => a[0] - b[0]), slope = (a, b) => (b[1] - a[1]) / (b[0] - a[0]);
    const ray = (a, m) => { const e = Math.max(end, a[0]); return [a[0], a[1], e, a[1] + m * (e - a[0])]; };
    if (k === 'level') return [[-1, p[0][1], end, p[0][1], price(p[0][1])]];
    if (k === 'line') return s[0][0] === s[1][0] ? [[...s[0], ...s[1]]] : [ray(s[0], slope(...s))];
    if (k === 'channel') {
      const [a, b] = p.slice(0, 2).sort((x, y) => x[0] - y[0]); if (a[0] === b[0]) return [[...a, ...b]];
      const m = slope(a, b), gap = p[2][1] - (a[1] + m * (p[2][0] - a[0]));
      return [ray(a, m), ray([a[0], a[1] + gap], m)];
    }
    if (k === 'fib') return FIB.map(r => { const y = p[1][1] + (p[0][1] - p[1][1]) * r; return [s[0][0], y, Math.max(end, s[1][0]), y, `${+(r * 100).toFixed(1)}%  ${price(y)}`]; });
    // Pitchfork: the middle line runs from the first point through the midpoint of the other two, and the outer lines run beside it.
    const mid = [(s[1][0] + s[2][0]) / 2, (s[1][1] + s[2][1]) / 2]; if (mid[0] === s[0][0]) return [];
    const m = slope(s[0], mid); return [ray(s[0], m), ray(s[1], m), ray(s[2], m), [...s[1], ...s[2]]];
  }
  // How much of a move was given back, and the nearest usual level: 0 at the end of the move, 1 back at its start.
  const gaveBack = (from, to, at) => { const r = (to - at) / (to - from); return { r, near: FIB.slice(1, -1).reduce((a, b) => Math.abs(b - r) < Math.abs(a - r) ? b : a) }; };

  // Practice chart for drawing: a move from a to b, a pullback of random size to d, then a rise that stops short of b. Mirrored half the time.
  function swings(seed) {
    const r = rng(seed), up = r() < .5, top = cents(51 + r() * 2), depth = .2 + r() * .6, back = cents(top + .3 - depth * (top + .3 - 47.6)), n = k => k + Math.floor(r() * 5);
    const { c, tags: t } = build(49.6, [{ n: n(7), to: 48.1, min: 48, max: 49.9 }, { k: [[48.1, 48.2, 47.6, 48.1]], tag: 'a' }, { n: n(15), to: top, min: 47.9, max: top, v: 1.4 }, { k: [[top, cents(top + .3), cents(top - .1), cents(top - .05)]], tag: 'b' },
      { n: n(11), to: cents(back + .25), min: back + .15, max: top }, { k: [[cents(back + .25), cents(back + .3), back, cents(back + .27)]], tag: 'd' }, { n: n(12), to: cents(back + (top - back) * .75), min: back + .15, max: top - .05 }], seed, !up);
    const low = i => [i, up ? c[i].l : c[i].h], high = i => [i, up ? c[i].h : c[i].l];
    return { c, up, a: low(t.a), b: high(t.b), d: low(t.d), depth };
  }

  return { swings, FIB, shape, gaveBack, profile, readiness, READY, week, agg, expect, ahead, streakOdds, costs, fairPrice, usualMove, RULES, ruleText, broken, cents, price, rng, build, closes, sma, ema, vwap, rsi, macd, bands, atr, read, toolCheck, size, afterLosses, marginExcess, order, walkBook, runTrade, SETUPS, round, real, grade, session, flags };
})();
if (typeof module !== 'undefined') module.exports = E;
