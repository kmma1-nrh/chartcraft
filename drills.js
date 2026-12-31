// Lookalike drills: patterns that are easy to mix up, drawn fresh or taken from DRILL_REAL. No DOM, so test.js can check them.
const DRILLS = {
  sweep: { t: 'Sweep or breakout?', s: 'Price pokes past an old high or low. Did it get through, or get thrown back?', q: 'What did the marked candle do at the old high or low?', level: 'Old', types: {
    sweep: ['Sweep', 'It traded past the old extreme but closed back on the side it came from.'],
    breakout: ['Breakout', 'It closed clearly past the old extreme, on much heavier volume than usual.'],
    thin: ['Thin breakout', 'It closed only just past the old extreme, on light volume. Few traders took part.'] } },
  breaks: { t: 'BOS, MSS or CISD?', s: 'Three ways a candle can close through something important.', q: 'Which one is the marked candle?', level: 'Last swing', types: {
    bos: ['Break of structure (BOS)', 'It closed past the last swing point in the same direction as the trend.'],
    mss: ['Market structure shift (MSS)', 'It closed past the last swing point against the trend.'],
    cisd: ['Change in state of delivery (CISD)', 'It closed back past the open where the last run started, but it has not reached the last swing point yet.'] } },
  blocks: { t: 'Order, breaker or mitigation block?', s: 'The same kind of candle gets a different name, depending on what happened next.', q: 'What is the marked candle?', level: 'Old', types: {
    ob: ['Order block (OB)', 'It is the last opposite candle before a strong move, and price never closed back through it.'],
    bb: ['Breaker block (BB)', 'Price closed through this block, so it failed. The old extreme was swept before that.'],
    mb: ['Mitigation block (MB)', 'Price closed through this block, so it failed. The old extreme was never swept.'] } },
  turn: { t: 'Pullback or reversal?', s: 'A trend stops and comes back. Is it resting, or has it broken?', q: 'The trend has turned back. What is it so far?', level: 'Last swing', learn: ['pullback'], types: {
    pullback: ['Pullback', 'Price gave back part of the move but never closed past the last swing point, so the trend is intact.'],
    reversal: ['Possible reversal', 'Price closed past the last swing point, so the trend has broken. It can still turn out to be a false signal.'] } },
};
const D = (() => {
  const SETS = Object.keys(DRILLS), setOf = type => SETS.find(s => DRILLS[s].types[type]), learn = s => DRILLS[s].learn || Object.keys(DRILLS[s].types);
  const REAL_ID = { sweep: 'sweep', breakout: 'breakout', thin: 'fakeout', bos: 'bos', mss: 'mss', reversal: 'mss', pullback: 'pullback' };
  // Everything is written for a rising market and mirrored half the time. top = the level is a high.
  const J = (r, n) => n + Math.floor(r() * 5) - 2;
  const ceiling = r => [{ n: J(r, 8), to: 51.85, max: 52 }, { n: J(r, 8), to: 50.4, min: 50.2 }, { n: J(r, 8), to: 51.85, max: 52 }, { n: J(r, 7), to: 50.9, min: 50.6 }, { n: J(r, 6), to: 51.75, max: 51.95 }];
  const trend = r => [{ n: J(r, 7), to: 50.4 }, { n: J(r, 6), to: 49.9, min: 49.7 }, { n: J(r, 8), to: 51.7, max: 51.9 }, { n: J(r, 6), to: 50.9, min: 50.6 }, { k: [[50.9, 50.95, 50.35, 50.85]], tag: 'low' }];
  const block = (ch, tag) => r => ({ start: ICT_CH[ch].start, segs: ICT_CH[ch].segs.map(s => ({ ...(s.n > 3 ? { ...s, n: J(r, s.n) } : s), ...(s.tag === tag && { tag: 'hit' }) })) });
  const MAKE = {
    sweep: r => ({ top: 1, start: 50.6, segs: [...ceiling(r), { k: [[51.75, 52.35 + r() * .4, 51.44, 51.5 + r() * .35, 2.4 + r()]], tag: 'hit' }] }),
    breakout: r => { const c = 52.4 + r() * .4; return { top: 1, start: 50.6, segs: [...ceiling(r), { k: [[51.75, c + .08, 51.68, c, 2.6 + r()]], tag: 'hit' }] }; },
    thin: r => { const c = 52.1 + r() * .12; return { top: 1, start: 50.6, segs: [...ceiling(r), { k: [[51.75, c + .05 + r() * .25, 51.68, c, .35]], tag: 'hit' }] }; },
    bos: r => { const c = 52.2 + r() * .4; return { top: 1, start: 49.3, segs: [...trend(r), { n: J(r, 6), to: 51.5, max: 51.8, min: 50.6 }, { k: [[51.5, c + .1, 51.45, c, 2.2]], tag: 'hit' }] }; },
    mss: r => { const c = 49.8 + r() * .3; return { start: 49.3, segs: [...trend(r), { n: J(r, 8), to: 52.3, max: 52.6, min: 50.6 }, { n: J(r, 7), to: 51.1, min: 50.7, max: 52.4 }, { k: [[51.1, 51.15, c - .1, c, 2.4]], tag: 'hit' }] }; },
    cisd: r => {
      let p = 50.85; const k = [];
      for (let i = 0, n = 3 + Math.floor(r() * 3); i < n; i++) { const q = p + .3 + r() * .25; k.push([p, q + .05 + r() * .1, p - .05, q]); p = q; }
      for (let i = 0, n = 1 + Math.floor(r() * 3), d = (p - 51.25) / n; i < n; i++) { k.push([p, p + .05, p - d - .05, p - d]); p -= d; }
      return { start: 49.3, open: 50.85, segs: [...trend(r), { k }, { k: [[p, p + .05, 50.6, 50.66 + r() * .1, 2]], tag: 'hit' }] };
    },
    pullback: r => { const a = 51.1 + r() * .4, up = r() < .5; return { start: 49.3, segs: [...trend(r), { n: J(r, 8), to: 52.3, max: 52.6, min: 50.6 }, { n: J(r, 8), to: a, min: 50.7, max: 52.4, v: .8 }, { k: [up ? [a, a + .35, a - .1, a + .3] : [a, a + .05, a - .45, a - .4, 1.4]], tag: 'hit' }] }; },
    reversal: r => { const fast = r() < .5, a = fast ? 51.1 : 50.6, c = 49.85 + r() * .3; return { start: 49.3, segs: [...trend(r), { n: J(r, 8), to: 52.3, max: 52.6, min: 50.6 }, { n: J(r, 8), to: a, min: 50.42, max: 52.4 }, { k: [[a, a + .05, c - .1, c, 1.6]], tag: 'hit' }] }; },
    ob: block('story', 'sweep'), bb: block('bb', 'block'), mb: block('mb', 'block'),
  };
  // Does the chart fit its own rule? c[hit] is the marked candle.
  function valid(type, { c, hit, level, top, open }) {
    const s = top ? 1 : -1, past = x => s * (x - level) > 0, far = x => top ? x.h : x.l, x = c[hit], before = c.slice(0, hit), calm = before.every(y => !past(far(y))), av = before.slice(-29).reduce((a, y) => a + y.v, 0) / Math.min(29, hit), after = c.slice(hit + 1);
    // for blocks the level is the old low (or high, when mirrored)
    const swept = () => after.some(y => past(far(y))), through = y => s * (y.c - (top ? x.l : x.h)) < 0;
    return !!{
      sweep: () => calm && past(far(x)) && !past(x.c), breakout: () => calm && past(x.c) && x.v > 1.9 * av, thin: () => calm && past(x.c) && x.v < .76 * av,
      bos: () => past(x.c) && before.every(y => !past(y.c)), mss: () => past(x.c) && !past(c[hit - 1].c), reversal: () => past(x.c) && !past(c[hit - 1].c),
      cisd: () => !past(far(x)) && s * (x.c - open) > 0 && s * (c[hit - 1].c - open) < 0, pullback: () => !past(x.c) && !past(far(x)),
      ob: () => s * (x.c - x.o) > 0 && after.every(y => s * (y.c - far(x)) <= 0) && after.slice(0, 3).some(through),
      bb: () => s * (x.c - x.o) < 0 && swept() && after.some(through), mb: () => s * (x.c - x.o) < 0 && !swept() && after.some(through),
    }[type]();
  }
  function make(type, seed) {
    for (let i = 0; i < 300; i++) {
      const q = seed + i * 7919, r = eng.rng(q), flip = r() < .5, m = MAKE[type](r), { c, tags } = eng.build(m.start, m.segs, q, flip), before = c.slice(0, tags.hit), top = !!m.top !== flip;
      const level = m.top ? (top ? Math.max(...before.map(y => y.h)) : Math.min(...before.map(y => y.l))) : top ? c[tags.low].h : c[tags.low].l;
      const d = { type, c, hit: tags.hit, level, top, open: m.open && eng.cents(flip ? 100 - m.open : m.open), tries: i + 1 };
      if (valid(type, d)) return d;
    }
    return null;
  }
  const reals = type => DRILL_REAL.filter(h => h.id === REAL_ID[type]);
  function real(type, h) {
    const against = type === 'sweep' || type === 'pullback';
    return { type, c: h.k.map(([o, hi, l, c, v]) => ({ o, h: hi, l, c, v })), hit: 59, level: h.lvl, top: h.side > 0 !== against, h };
  }
  // About four in ten are real charts where there are any. `used` keeps a session from repeating one.
  function draw(type, used = new Set()) {
    const left = reals(type).filter(h => !used.has(h));
    if (left.length && Math.random() < .4) { const h = left[Math.floor(Math.random() * left.length)]; used.add(h); return real(type, h); }
    return make(type, Math.floor(Math.random() * 1e6));
  }
  // One type at a time: a mix of yes and no. Mixed: every type, evenly, in random order.
  function round(set, step) {
    const types = Object.keys(DRILLS[set].types);
    if (step == null) return R.shuffle(Array.from({ length: 10 }, (_, i) => types[i % types.length]));
    const me = learn(set)[step], others = R.shuffle(types.filter(t => t !== me)), yes = 2 + Math.floor(Math.random() * 3);
    return R.shuffle(Array.from({ length: 6 }, (_, i) => i < yes ? me : others[i % others.length]));
  }
  const line = d => [d.level, `${DRILLS[setOf(d.type)].level} ${d.top ? 'high' : 'low'}`];
  return { SETS, setOf, learn, make, real, reals, draw, round, valid, line, PASS: 5 };
})();
