// The chart coach for the replay simulator. Every function gets only the candles already on screen, so the coach cannot know what comes next.
const COACH = (() => {
  const eng = typeof E !== 'undefined' ? E : require('./engine.js'), pat = typeof P !== 'undefined' ? P : require('./patterns.js').P;
  const { max, min, abs } = Math, f = eng.price, MINR = 1.5, half = p => max(.01, eng.cents(p * .0002));
  const usual = c => eng.atr(c, c.length - 1, 20);

  // Trend from the last two highs and lows, plus the old highs and lows price has not passed since
  function look(c) {
    const a = usual(c), x = c.at(-1), t = pat.turns(c, 2 * a), hs = t.filter(q => q[2]), ls = t.filter(q => !q[2]), step = q => q.length < 2 ? 0 : Math.sign(q.at(-1)[1] - q.at(-2)[1]);
    let trend = step(hs) === step(ls) ? step(hs) : 0;
    if (hs.length < 2 || ls.length < 2) trend = abs(x.c - c[0].o) > 3 * a ? Math.sign(x.c - c[0].o) : 0;
    // A close past the last turn against the trend ends it
    if (trend > 0 && ls.length && x.c < ls.at(-1)[1] || trend < 0 && hs.length && x.c > hs.at(-1)[1]) trend = 0;
    const nearest = q => q.length ? q.reduce((m, v) => abs(v[1] - x.c) < abs(m[1] - x.c) ? v : m) : null;
    return { a, x, trend, hs, ls, top: nearest(hs.filter(q => q[1] > x.c)), low: nearest(ls.filter(q => q[1] < x.c)) };
  }
  // A trade the coach could defend: stop past the last turn, target at the next old high or low, or twice the risk when nothing is in the way
  function plan(c, dir, minR = MINR) {
    const l = look(c), entry = eng.cents(l.x.c + dir * half(l.x.c)), back = dir > 0 ? l.low : l.top, wall = dir > 0 ? l.top : l.low;
    const edge = back && abs(back[1] - l.x.c) <= 4 * l.a ? back[1] : dir > 0 ? min(...c.slice(-5).map(x => x.l)) : max(...c.slice(-5).map(x => x.h));
    const stop = eng.cents(entry - dir * max(abs(entry - edge) + .25 * l.a, l.a)), risk = abs(entry - stop), target = eng.cents(wall && abs(wall[1] - entry) < 2 * risk ? wall[1] - dir * .1 * l.a : entry + dir * max(2, minR) * risk), ratio = (target - entry) * dir / risk;
    return { dir, entry, stop, target, ratio, ok: ratio >= minR - .01 };
  }
  // What just happened. act: 1 look for a buy, -1 look for a short, 0 wait. key is null when the last candle changed nothing.
  function read(c, minR = MINR) {
    const l = look(c), { a, x, trend } = l, p = c.at(-2), n = c.length - 1, vol = c.slice(-11, -1).reduce((s, q) => s + q.v, 0) / 10, loud = x.v >= 1.3 * vol, run = x.c - c[max(0, n - 4)].o, old = q => q[0] <= n - 3;
    const say = (key, act, see, then, at) => {
      if (act) { const pl = plan(c, act, minR); if (pl.ok) return { ...l, key, act, see, then, at, plan: pl }; then = `The next old ${act > 0 ? 'high' : 'low'} is too close to pay for the risk.`; }
      return { ...l, key, act: 0, see, then, at };
    };
    for (const d of [1, -1]) {
      const side = d > 0 ? l.hs : l.ls, w = d > 0 ? ['high', 'above', 'Buyers', 'top'] : ['low', 'below', 'Sellers', 'bottom'];
      const broke = side.filter(q => old(q) && (x.c - q[1]) * d > 0 && (p.c - q[1]) * d <= 0).at(-1), poke = side.filter(q => old(q) && ((d > 0 ? x.h : x.l) - q[1]) * d > .05 * a && (x.c - q[1]) * d < 0 && (p.c - q[1]) * d < 0).at(-1);
      if (broke) {
        const s = `Price closed ${w[1]} the old ${w[0]} at ${f(broke[1])}`;
        if (run * d > 2.8 * a) return say('late', 0, `${s}, after a hard run.`, 'Getting in now is chasing. Wait for a pullback.', broke[1]);
        return loud ? say('break', d, `${s} on heavy volume.`, `${w[2]} are in charge.`, broke[1]) : say('thin', 0, `${s}, but volume is only ordinary.`, 'Few traders are behind it. Wait for more proof.', broke[1]);
      }
      const wick = d > 0 ? x.h - max(x.o, x.c) : min(x.o, x.c) - x.l;
      if (poke && wick >= .4 * (x.h - x.l)) return trend === d ? say('poke', 0, `Price poked ${w[1]} the old ${w[0]} at ${f(poke[1])} and closed back.`, 'The trend still points the other way, so wait.', poke[1]) : say('poke', -d, `Price poked ${w[1]} the old ${w[0]} at ${f(poke[1])} and closed back.`, `The break failed at the ${w[3]}.`, poke[1]);
    }
    if (abs(run) > 2.8 * a) return say('late', 0, `Price ran hard ${run > 0 ? 'up' : 'down'} in five candles.`, 'Getting in now is chasing. Wait for a pullback.');
    for (const d of [1, -1]) {
      const v = d > 0 ? l.low : l.top;
      if (!v || !old(v) || abs((d > 0 ? x.l : x.h) - v[1]) > .35 * a || (x.c - x.o) * d < .25 * a) continue;
      const s = `Price reached the old ${d > 0 ? 'low' : 'high'} at ${f(v[1])} and turned ${d > 0 ? 'up' : 'down'}.`;
      return trend === -d ? say('hold', 0, s, `But the trend is ${d > 0 ? 'down' : 'up'}. One candle does not change that.`, v[1]) : say('hold', d, s, `${d > 0 ? 'Buyers' : 'Sellers'} are defending it.`, v[1]);
    }
    if (trend) {
      const past = c.slice(-12), top = trend > 0 ? max(...past.map(q => q.h)) : min(...past.map(q => q.l)), dip = trend > 0 ? min(...c.slice(-4).map(q => q.l)) : max(...c.slice(-4).map(q => q.h));
      if ((top - dip) * trend > 1.8 * a && (top - x.c) * trend > .5 * a && (x.c - x.o) * trend > .4 * a && (p.c - p.o) * trend <= 0) return say('dip', trend, `The trend is ${trend > 0 ? 'up' : 'down'}. Price pulled back, and this candle turned ${trend > 0 ? 'up' : 'down'} again.`, 'The pullback may be over.');
    }
    return { ...l, key: null, act: 0, see: trend ? `The trend is ${trend > 0 ? 'up' : 'down'}, with nothing new on this candle.` : 'Price is moving sideways, with nothing new on this candle.', then: 'Wait for price to reach an old high or low.' };
  }
  // The plan a learner typed in, checked against the chart. tag goes in the journal when a check fails.
  function check(c, { dir, stop, target }) {
    const l = look(c), { a, x } = l, up = dir > 0, back = up ? l.low : l.top, wall = up ? l.top : l.low, out = [], name = up ? 'low' : 'high', far = up ? 'high' : 'low';
    const at = l.top && l.low ? (x.c - l.low[1]) / (l.top[1] - l.low[1]) : null;
    if (l.trend) out.push(l.trend === dir ? { ok: true, t: `You are trading with the ${up ? 'up' : 'down'}trend.` } : { ok: false, tag: 'Against the trend', t: `The trend is ${up ? 'down' : 'up'}. This ${up ? 'long' : 'short'} goes against it.` });
    else if (at !== null && (up ? at > .6 : at < .4)) out.push({ ok: false, tag: 'Wrong side of the range', t: `Price is sideways and already near the ${up ? 'top' : 'bottom'}. The better place for a ${up ? 'long is near the bottom' : 'short is near the top'}.` });
    else out.push({ ok: true, t: 'There is no trend against you.' });
    const inside = back && (stop - back[1]) * dir >= 0 && abs(back[1] - x.c) <= 4 * a;
    if (inside || abs(x.c + dir * half(x.c) - stop) < .8 * a) out.push({ ok: false, tag: 'Stop too close', t: inside ? `Your stop is inside the last ${name} at ${f(back[1])}. Try ${f(eng.cents(back[1] - dir * .25 * a))}, with fewer shares.` : 'Your stop is closer than one usual candle. Normal moves can hit it.' });
    else out.push({ ok: true, t: 'Your stop has room for normal moves.' });
    if (wall && (target - wall[1]) * dir > .3 * a) out.push({ ok: false, tag: 'Target past a level', t: `There is an old ${far} at ${f(wall[1])} before your target. Price may stall there.` });
    else out.push({ ok: true, t: 'Nothing is in the way of your target.' });
    return out;
  }
  // While a trade is open. Each message comes once; told lists the ones already given.
  function hold(c, pos, told = []) {
    const l = look(c), r = (l.x.c - pos.entry) * pos.dir / pos.unit, up = pos.dir > 0;
    if (r >= 1 && !told.includes('one')) return { key: 'one', t: `You are ahead by as much as you risked. Either leave the plan alone, or move your stop to ${f(pos.entry)}. That caps the loss, but a normal dip can then close you out.` };
    if (l.trend === -pos.dir && !told.includes('turn')) return { key: 'turn', t: `The trend now points ${up ? 'down' : 'up'}, against you. Is your reason for this trade still true? If not, close it.` };
    return { key: null, t: r < 0 ? 'You are behind, but the stop has not been hit. Leave the stop where it is.' : 'Nothing has changed. Let the stop and target do their job.' };
  }
  // What to practice, by journal tag
  const HELP = { 'Against the trend': ['structure', 'Structure, support and resistance'], 'Wrong side of the range': ['structure', 'Structure, support and resistance'], 'Stop too close': ['sizing', 'Position size and R'], 'Target past a level': ['formations', 'Breakouts, pullbacks, flags and wedges'] };
  // After a trade: the plan and the result are judged apart
  function after(e) {
    const bad = e.tags.filter(t => HELP[t]), list = bad.map(t => t.toLowerCase()).join(' and ');
    if (e.r > 0) return bad.length ? `You made money, but the plan had a weak spot: ${list}. Luck can hide that.` : 'The plan was sound and it paid. Do the same next time.';
    return bad.length ? `Fix this first: ${list}. Then look at the loss.` : 'The plan was sound and it still lost. That is normal. Do not change it because of one trade.';
  }
  function habit(journal) {
    const n = {}; journal.filter(e => e.kind === 'trade').slice(0, 10).forEach(e => e.tags.forEach(t => { if (HELP[t]) n[t] = (n[t] || 0) + 1; }));
    const top = Object.entries(n).sort((p, q) => q[1] - p[1])[0]; return top && top[1] > 1 ? { tag: top[0], n: top[1], lesson: HELP[top[0]] } : null;
  }
  return { look, plan, read, check, hold, after, habit, HELP, MINR };
})();
if (typeof module !== 'undefined') module.exports = COACH;
