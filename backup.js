// A copy of one person's progress as text, and a strict reader for it. No DOM, so test.js can check it.
// The reader keeps only fields it knows, with the right types, because pasted text can hold anything.
const BK = (() => {
  const KEYS = ['done', 'tried', 'mem', 'drills', 'setups', 'tests', 'plan', 'weeks', 'teach', 'resetAt'];
  const pack = S => JSON.stringify({ app: 'chartcraft', v: 1, at: Date.now(), ...Object.fromEntries(KEYS.map(k => [k, S[k]])), journal: S.journal.map(({ synced, ...e }) => e) });
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, arr = x => Array.isArray(x) ? x : [], fin = Number.isFinite;
  const name = k => typeof k === 'string' && /^[\w-]{1,60}$/.test(k) && k !== '__proto__', str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
  const map = (x, ok, to = v => v) => Object.fromEntries(Object.entries(obj(x)).filter(([k, v]) => name(k) && ok(v)).map(([k, v]) => [k, to(v)]));
  const nums = (x, keys) => keys.every(k => fin(obj(x)[k])), only = (x, keys) => Object.fromEntries(keys.map(k => [k, x[k]]));
  const pair = x => arr(x).length === 2 && x.every(fin), MEM = ['b', 'due', 'd', 'n', 'x', 'at'], PLAN = ['entry', 'stop', 'target'], TRADE = ['entry', 'stop', 'target', 'exit', 'shares', 'r', 'pnl'];
  function read(text) {
    let r; try { r = JSON.parse(text); } catch { return null; }
    if (obj(r).app !== 'chartcraft' || r.v !== 1) return null;
    const s = obj(r.setups), t = obj(r.teach), flag = v => v === 1 || v === true;
    return {
      done: map(r.done, flag), tried: map(r.tried, flag), drills: map(r.drills, fin), mem: map(r.mem, m => nums(m, MEM) && m.b >= 0 && m.b <= 5, m => only(m, MEM)),
      setups: { n: fin(s.n) ? s.n : 0, good: fin(s.good) ? s.good : 0, seen: Object.fromEntries(Object.entries(obj(s.seen)).filter(([k, v]) => k.length < 60 && k !== '__proto__' && fin(v))), by: map(s.by, pair), checks: map(s.checks, pair) },
      tests: arr(r.tests).filter(x => nums(x, ['at', 'n', 'score', 'plans']) && pair(x.trade) && pair(x.skip) && arr(x.parts).every(fin)).map(x => only(x, ['at', 'n', 'score', 'plans', 'trade', 'skip', 'parts'])),
      plan: { at: fin(obj(r.plan).at) ? r.plan.at : 0, mine: map(obj(r.plan).mine, fin) },
      weeks: map(r.weeks, w => Array.isArray(obj(w).res), w => ({ res: w.res.filter(x => obj(x).p === null || nums(obj(x).p, PLAN)).slice(0, 10).map(x => ({ p: x.p && only(x.p, PLAN), ok: x.ok === true, why: str(x.why, 120) })) })),
      teach: { at: fin(t.at) ? t.at : 0, seat: [0, 1, 2].includes(t.seat) ? t.seat : -1, topics: map(t.topics, x => name(obj(x).id), x => ({ id: x.id, done: +!!x.done })) },
      resetAt: fin(r.resetAt) ? r.resetAt : 0,
      journal: arr(r.journal).filter(e => name(obj(e).id) && fin(e.at) && (e.kind === 'missed' || (e.kind === 'trade' && nums(e, TRADE)))).map(e => ({
        id: e.id, at: e.at, kind: e.kind, dir: e.dir < 0 ? -1 : 1, setup: str(e.setup, 60), feel: str(e.feel, 40), after: str(e.after, 40), how: str(e.how, 60), note: str(e.note, 600), tags: arr(e.tags).map(x => str(x, 80)).filter(Boolean),
        ...(e.kind === 'trade' ? only(e, TRADE) : { r: null, pnl: null }), rules: arr(e.rules).length === 4 ? e.rules.map(Boolean) : null })),
    };
  }
  return { pack, read };
})();
if (typeof module !== 'undefined') module.exports = BK;
