// Daily review: what can come up, when it is due, and how answers move it. No DOM, so test.js can check it.
const R = (() => {
  const STEPS = [1, 1, 3, 7, 21, 60], SIZE = 12; // days until the next look, by number of right answers in a row
  const SKIP = ['liq', 'lsweep']; // same words as the older glossary entries
  const ITEMS = [], seen = new Set();
  const add = x => { if (!seen.has(x.id)) { seen.add(x.id); ITEMS.push(x); } };
  // Every specialist word a lesson uses, once each
  function words(l) {
    const set = (l.body.match(/data-set="(\w+)"/) || [])[1];
    return [...new Set([...(l.lead + l.body).matchAll(/\{\{(\w+)\|/g)].map(m => m[1]).concat(set ? ICT.filter(x => x.set === set).map(x => x.k) : []))].filter(k => !SKIP.includes(k));
  }
  for (const l of LESSONS) {
    const lab = l.go.replace(/^lab-/, '');
    if (l.go.startsWith('lab-') && CHECK[lab]) add({ id: 'c-' + lab, kind: 'chart', key: lab, l });
    for (const k in PATTERNS) if (l.body.includes(`<b>${PATTERNS[k][0]}</b>`)) add({ id: 'p-' + k, kind: 'pattern', key: k, l });
    l.quiz.forEach((q, i) => add({ id: `q-${l.id}-${i}`, kind: 'quiz', q, l }));
    words(l).forEach(k => add({ id: 't-' + k, kind: 'term', key: k, l }));
  }
  for (const s in DESK.SETS) for (const k of DESK.SETS[s].kinds) add({ id: 'n-' + k, kind: 'desk', key: k, l: LESSONS.find(l => l.go === 'desk-' + s) });
  // Words no lesson uses: they join the review once a vocab quiz has asked about them.
  for (const [t, more] of MORE) for (const k in more) add({ id: 't-' + k, kind: 'term', key: k, topic: MODULES.find(m => m.id === t)?.t || t });
  // Lookalikes join once they have come up in a mixed drill.
  for (const s of D.SETS) for (const type in DRILLS[s].types) add({ id: 'd-' + type, kind: 'drill', key: type, topic: 'Lookalike patterns' });
  // So do the patterns from Pattern school, once their page or a mixed round has asked about them.
  for (const key of P.ids) add({ id: 'g-' + key, kind: 'shape', key, topic: 'Pattern school' });
  for (const x of ITEMS) x.topic ||= x.l.m.t;
  const TOPICS = [...new Set(ITEMS.map(x => x.topic))].map(t => ({ t, keys: ITEMS.filter(x => x.kind === 'term' && x.topic === t).map(x => x.key) })).filter(x => x.keys.length);
  // m = {b: right answers in a row (0 to 5), due: day number, d: day last answered, n: answers, x: misses, at: ms}
  function next(m, ok, day, at = Date.now()) {
    if (ok && m && m.due > day) return { ...m, n: m.n + 1, at }; // extra practice counts as an answer, but does not stretch the gap
    const b = ok ? Math.min(STEPS.length - 1, (m ? m.b : 0) + 1) : 0;
    return { b, due: day + STEPS[b], d: day, n: (m ? m.n : 0) + 1, x: (m ? m.x : 0) + (ok ? 0 : 1), at };
  }
  function pools(mem, done) {
    return { old: ITEMS.filter(x => mem[x.id]).sort((a, b) => mem[a.id].due - mem[b.id].due || mem[a.id].b - mem[b.id].b), fresh: ITEMS.filter(x => !mem[x.id] && x.l && done[x.l.id]) };
  }
  // Today's set: due items first, then new ones until 12 have been answered today.
  function set(mem, done, day) {
    const { old, fresh } = pools(mem, done), due = old.filter(x => mem[x.id].due <= day), today = old.filter(x => mem[x.id].d === day).length;
    const list = due.slice(0, SIZE);
    return { list: list.concat(fresh.slice(0, Math.max(0, SIZE - today - list.length))), more: Math.max(0, due.length - SIZE) };
  }
  // Extra practice: new items, then whatever is due soonest.
  const ahead = (mem, done) => { const { old, fresh } = pools(mem, done); return fresh.concat(old).slice(0, SIZE); };
  // Vocab quiz answers never use up the daily review's twelve. A word known on first sight waits a week.
  const nextWord = (m, ok, day, at = Date.now()) => !m && ok ? { b: 3, due: day + STEPS[3], d: 0, n: 1, x: 0, at } : { ...next(m, ok, day, at), d: m ? m.d : 0 };
  // Weak: missed before, and not yet right three reviews in a row. Worst first.
  const weak = mem => ITEMS.filter(({ id }) => mem[id]?.x && mem[id].b < 3).sort((a, b) => { const p = mem[a.id], q = mem[b.id]; return q.x / q.n - p.x / p.n || p.b - q.b || q.x - p.x; });
  const topics = mem => [...new Set(ITEMS.map(x => x.topic))].map(t => { const own = ITEMS.filter(x => x.topic === t && mem[x.id]), n = own.reduce((s, x) => s + mem[x.id].n, 0); return { t, n, right: n - own.reduce((s, x) => s + mem[x.id].x, 0) }; }).filter(x => x.n);

  // ----- vocab quiz -----
  const ALIKE = [['trendline', 'channel', 'pitchfork', 'medianline', 'swing'], ['fibo', 'ote', 'pullback', 'equilibrium', 'discount'], ['accumulation', 'distribution', 'consolidation', 'range', 'po3'], ['manipulation', 'judas', 'sweep', 'fakeout', 'spring', 'upthrust', 'crimemanip', 'po3', 'rejection'], ['vprofile', 'poc', 'valuearea', 'hvn', 'lvn', 'volume', 'vwap'], ['breakout', 'breakdown', 'bos', 'mss', 'cisd'], ['gap', 'fvg', 'ifvg', 'bpr', 'ndog', 'nwog'], ['sweep', 'judas', 'fakeout', 'rejection'], ['range', 'chop', 'consolidation', 'drange'], ['trend', 'structure', 'swing', 'trendline'], ['flag', 'pullback', 'retest', 'consolidation'], ['level', 'support', 'resistance'], ['margin', 'leverage', 'buypower'], ['maintenance', 'deficit', 'margincall'], ['stop', 'stoplimit', 'trailing', 'invalidation'], ['rr', 'r', 'breakeven'], ['catalyst', 'earnings', 'calendar', 'fomc'], ['reversal', 'mss', 'cisd'], ['halt', 'luld', 'breaker'], ['revenge', 'overtrade', 'fomo'], ['setup', 'plan'], ['tape', 'level2'], ['momentum', 'rsi', 'macd', 'overbought', 'oversold'], ['confluence', 'edge'], ['body', 'wick', 'ohlc', 'candle'], ['killzone', 'macro', 'silver'], ['bias', 'dol', 'htf'], ['winrate', 'expectancy', 'breakeven'], ['daytrade', 'pdt', 'scalp'], ['ob', 'bb', 'mb'], ['float', 'share', 'marketcap'], ['displacement', 'momentum'], ['mid', 'wmid', 'fair', 'eq', 'spread'], ['volat', 'hv', 'iv', 'vix', 'expmove', 'atr'], ['delta', 'imbalance', 'aggressor', 'absorption'], ['depth', 'liquidity', 'level2', 'impact', 'slippage'], ['iceberg', 'spoof'], ['borrowfee', 'locate', 'buyin', 'short', 'ssr', 'margincall'], ['relstr', 'rsi', 'momentum'], ['ifthen', 'plan', 'setup'], ['align', 'confluence', 'htf', 'timeframe'], ['watchlist', 'scanner', 'plan']];
  const alike = (a, b) => ALIKE.some(s => s.includes(a) && s.includes(b));
  const SMALL = /^(and|the|for|new|day|low|high|with|size|real|rate|time|of|in|out|up|down)$/i;
  // The definition with its own word blanked out, so it cannot give itself away
  function blank(k) {
    let d = TERMS[k][1];
    for (const w of TERMS[k][0].match(/[A-Za-z0-9]{3,}/g) || []) if (!SMALL.test(w)) d = d.replace(new RegExp(`\\b${w.length > 5 ? w.slice(0, -2) : w}\\w*`, 'gi'), '_____');
    return d;
  }
  // Least-known words first. Half ask for the word, half for the meaning.
  function vocab(keys, mem, size = 10) {
    const all = TOPICS.flatMap(x => x.keys), known = k => mem['t-' + k]?.b ?? 0;
    return shuffle(keys).sort((a, b) => known(a) - known(b)).slice(0, size).map(k => {
      const [name, def] = TERMS[k], hidden = blank(k), byWord = hidden === def && Math.random() < .5, own = TOPICS.find(x => x.keys.includes(k)).keys;
      const ok = o => o !== k && !alike(o, k) && !(byWord && TERMS[o][1].toLowerCase().includes(name.replace(/ \(.*/, '').toLowerCase()));
      const opts = [k, ...new Set([...shuffle(own.filter(ok)), ...shuffle(all.filter(ok))])].slice(0, 4);
      return { k, id: 't-' + k, q: byWord ? `What does “${name}” mean?` : `Which word means this? “${hidden}”`, a: opts.map(o => TERMS[o][+byWord]), c: 0, why: '',
        note: opts.map(o => byWord ? `You picked the meaning of ${TERMS[o][0]}.` : `${TERMS[o][0]} means: ${TERMS[o][1]}`) };
    });
  }
  // Weekly challenge answers from two devices: the longer list wins. Weeks older than twelve are dropped.
  const weeks = (a = {}, b = {}, now) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k > now - 12) o[k] = (a[k]?.res.length || 0) > (b[k]?.res.length || 0) ? a[k] : b[k]; return o; };
  // What to explain to the others: the worst weak spot not used yet, else the least settled thing from a finished lesson.
  const teach = (mem, done, used = []) => [...weak(mem), ...ITEMS.filter(x => x.l && done[x.l.id]).sort((p, q) => (mem[p.id]?.b || 0) - (mem[q.id]?.b || 0))].find(x => !used.includes(x.id))?.id;
  const merge = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) if (!o[k] || b[k].at > o[k].at) o[k] = b[k]; return o; };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { ITEMS, TOPICS, STEPS, SIZE, SKIP, words, next, nextWord, set, ahead, weak, topics, vocab, blank, alike, merge, weeks, teach, shuffle };
})();
