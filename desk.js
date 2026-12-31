// The numbers desk: practice questions built from quotes, volatility and order flow, with no chart. No DOM, so test.js can check them.
// The cut-offs in `call` are this course's practice rules, not a proven system.
const DESK = (() => {
  const n0 = x => Math.round(x).toLocaleString('en-US'), usd2 = x => `$${x.toFixed(2)}`, c2 = x => Math.round(x * 100) / 100;
  const sgn = (x, f) => (x > 0 ? '+' : x < 0 ? '−' : '') + f(Math.abs(x)), pct = x => sgn(x, y => y.toFixed(1) + '%'), cash = x => sgn(x, usd2);
  const pick = (r, a) => a[Math.floor(r() * a.length)], between = (r, a, b) => a + r() * (b - a), hund = x => Math.round(x / 100) * 100;
  // Each make(r) returns board rows [label, value], the question, its answers, the right one, a reason, and `raw` for the tests.
  const KINDS = {
    cost: { t: 'What the spread costs', rule: 'Buying and then selling at market costs the whole spread on every share.', make(r) {
      const bid = c2(between(r, 8, 90)), sp = pick(r, [.02, .03, .04, .05, .08, .1]), q = pick(r, [100, 200, 300, 400, 500]), k = sp * q;
      return { board: [['Bid', usd2(bid)], ['Ask', usd2(bid + sp)], ['Your size', `${q} shares`]], q: 'You buy at market, then sell at market. The quotes never move. What did that cost you?', a: [usd2(k), usd2(k / 2), usd2(k * 2)], c: 0, why: `The spread is ${usd2(sp)}. You buy at the ask and sell at the bid, so you lose it on all ${q} shares: ${usd2(k)}.`, raw: { sp, q } };
    } },
    lean: { t: 'Which way the quote leans', rule: 'Many more shares waiting on one side makes the next small move more likely to go the other way: toward the thin side.', make(r) {
      const bid = c2(between(r, 15, 90)), c = Math.floor(r() * 3), small = hund(between(r, 200, 600)), big = hund(small * between(r, 5, 9)), bs = c === 0 ? big : small, as = c === 1 ? big : c === 2 ? small : small, w = E.fairPrice(bid, bid + .02, bs, as);
      return { board: [['Bid', usd2(bid)], ['Shares wanted at the bid', n0(bs)], ['Ask', usd2(bid + .02)], ['Shares offered at the ask', n0(as)]], q: 'Going only by these quotes, where is the next one-cent move more likely to go?', a: ['Up', 'Down', 'No clear lean'], keep: true, c, why: c === 2 ? 'Both sides show the same size, so the fair price sits in the middle.' : `The weighted midpoint is ${w.toFixed(3)}, close to the ${c ? 'bid' : 'ask'}. The ${c ? 'bid' : 'ask'} is thin, so it runs out first. It is only a lean, because waiting orders can be canceled.`, raw: { bs, as } };
    } },
    own: { t: 'The stock against the market', rule: 'Take away what the market did. What is left is the stock’s own move.', make(r) {
      const c = Math.floor(r() * 3), m = Math.round(between(r, 5, 16)) / 10 * (r() < .5 ? 1 : -1), s = Math.round((m + (c === 2 ? 0 : (c ? -1 : 1) * between(r, .8, 1.8))) * 10) / 10;
      return { board: [['The market today', pct(m)], ['This stock today', pct(s)]], q: 'This stock usually moves about as much as the market. What is it doing on its own?', a: ['It is stronger than the market', 'It is weaker than the market', 'It is only following the market'], c, why: c === 2 ? 'Both moved the same amount, so nothing here is special to this stock.' : `${pct(s)} against ${pct(m)} leaves ${pct(Math.round((s - m) * 10) / 10)} that the market does not explain.${s > 0 && c ? ' It is up today and still weak.' : s < 0 && !c ? ' It is down today and still strong.' : ''}`, raw: { m, s } };
    } },
    day: { t: 'Turning yearly volatility into a day', rule: 'Divide yearly volatility by 16 to get a normal day.', make(r) {
      const iv = pick(r, [16, 24, 32, 40, 48, 64]), p = pick(r, [20, 25, 40, 50, 80, 100, 200]), d = p * iv / 1600;
      return { board: [['Price', usd2(p)], ['Implied volatility', `${iv}% a year`]], q: 'About how far is a normal day’s move?', a: [usd2(d), usd2(d * 2.5), usd2(d * 6)], c: 0, why: `${iv} ÷ 16 = ${iv / 16}% a day, and ${iv / 16}% of ${usd2(p)} is ${usd2(d)}. Roughly one day in three goes further than that, and real markets have more extreme days than the formula expects.`, raw: { iv, p } };
    } },
    used: { t: 'How much of the day is used up', rule: 'Compare today’s range so far with a typical full day.', make(r) {
      const c = Math.floor(r() * 3), T = c2(between(r, 1.5, 5)), u = [between(r, .2, .3), between(r, .46, .54), between(r, .92, .99)][c], lo = c2(between(r, 40, 150)), hi = c2(lo + T * u);
      return { board: [['Typical day’s range', usd2(T)], ['Low so far', usd2(lo)], ['High so far', usd2(hi)]], q: 'How much of a typical day’s range has been used?', a: ['About a quarter', 'About half', 'Nearly all of it'], keep: true, c, why: `${usd2(hi)} − ${usd2(lo)} = ${usd2(hi - lo)}, out of a typical ${usd2(T)}. ${c === 2 ? 'Price can go further, but chasing it now needs an unusual day.' : 'There is still room in a normal day, in either direction.'}`, raw: { u: (hi - lo) / T } };
    } },
    stop: { t: 'Is the stop outside the noise?', rule: 'A stop closer than one normal swing gets hit by noise. One many swings away risks more than the idea needs.', make(r) {
      const c = Math.floor(r() * 3), m = c2(between(r, .1, .6)), d = c2(m * [between(r, .3, .6), between(r, 1.4, 2), between(r, 6, 9)][c]);
      return { board: [['Normal five-minute range', usd2(m)], ['Your stop distance', usd2(d)], ['Planned hold', 'About 30 minutes']], q: 'How does this stop fit the volatility?', a: ['It sits inside normal noise', 'It sits just outside normal noise', 'It is much further than needed'], c, why: `The stop is ${(d / m).toFixed(1)} normal five-minute ranges away. ${['One ordinary candle can hit it, even if your idea is right.', 'It takes more than an ordinary wiggle to reach it.', 'The idea would be wrong long before price got there.'][c]}`, raw: { x: d / m } };
    } },
    size: { t: 'Size when volatility changes', rule: 'If the stop has to be twice as wide, trade half the shares. The money at risk stays the same.', make(r) {
      const up = r() < .5, s = pick(r, [.2, .25, .4, .5]), q = pick(r, [100, 200, 400]), s2 = up ? s * 2 : s / 2, q2 = up ? q / 2 : q * 2;
      return { board: [['Yesterday’s stop distance', usd2(s)], ['Yesterday’s size', `${q} shares`], ['Today’s stop distance', usd2(s2)]], q: `Price now moves ${up ? 'twice' : 'half'} as much, so your stop changed. How many shares keep the same risk?`, a: [`${q2} shares`, `${q} shares`, `${up ? q * 2 : q / 2} shares`], c: 0, why: `Yesterday you risked ${usd2(s * q)}. Today ${usd2(s * q)} ÷ ${usd2(s2)} = ${q2} shares.`, raw: { s, q, s2 } };
    } },
    flow: { t: 'Who is pushing, and does it work?', rule: 'Trades at the ask are buyers in a hurry. Trades at the bid are sellers in a hurry. Then check whether price moved with them.', make(r) {
      const c = Math.floor(r() * 4), buy = c < 2, moves = c % 2 === 0, big = hund(between(r, 9000, 30000)), small = hund(big / between(r, 2.6, 5)), d = moves ? (buy ? 1 : -1) * c2(between(r, .12, .4)) : pick(r, [0, .01, -.01]);
      return { board: [['Traded at the ask', `${n0(buy ? big : small)} shares`], ['Traded at the bid', `${n0(buy ? small : big)} shares`], ['Normal ten-minute move', '$0.15'], ['Price change, last ten minutes', d ? cash(d) : '$0.00']], q: 'What do the last ten minutes show?', a: ['Buyers push and price rises', 'Buyers push but price is stuck', 'Sellers push and price falls', 'Sellers push but price is stuck'], c, why: `Delta is ${sgn(buy ? big - small : small - big, n0)} shares, so ${buy ? 'buyers' : 'sellers'} were in more of a hurry. ${moves ? 'Price went their way, so nobody large is standing against them.' : `Price barely moved, so someone is ${buy ? 'selling to them' : 'buying from them'} with waiting orders. That is absorption.`}`, raw: { ask: buy ? big : small, bid: buy ? small : big, d } };
    } },
    thin: { t: 'Same push, different move', rule: 'The same order flow moves price further when fewer orders are waiting.', make(r) {
      const c = Math.floor(r() * 3), q = hund(between(r, 4000, 9000)), a = c2(between(r, .04, .07)), b = c2(a * between(r, 3.6, 5)), [m1, m2] = c === 0 ? [a, b] : c === 1 ? [b, a] : [a, b], q2 = c === 2 ? hund(q * b / a) : q;
      return { board: [['Net buying, first ten minutes', `${n0(q)} shares`], ['Price change', cash(m1)], ['Net buying, next ten minutes', `${n0(q2)} shares`], ['Price change ', cash(m2)]], q: 'Why was the second move a different size?', a: ['The order book got thinner', 'The order book got deeper', 'The buying itself got bigger'], c, why: ['The same buying moved price much further, so fewer sellers were waiting. Expect more slippage.', 'The same buying moved price much less, so more sellers were waiting.', 'Buying grew by about as much as the move did, so the book itself looks unchanged.'][c], raw: { q, q2, m1, m2 } };
    } },
    vanish: { t: 'Was the big order real?', rule: 'Compare how much the order shrank with how much traded there. If it shrank by far more, it was canceled.', make(r) {
      const c = Math.floor(r() * 3), size = hund(between(r, 20000, 60000)), left = hund(c === 2 ? size * between(r, .85, .95) : between(r, 500, 2000)), tr = c ? hund((size - left) * between(r, .96, 1.04)) : hund(between(r, 200, 900)), p = c2(between(r, 20, 90));
      return { board: [[`Waiting to buy at ${usd2(p)}`, `${n0(size)} shares`], ['One minute later', `${n0(left)} shares`], ['Traded at that price in between', `${n0(tr)} shares`]], q: 'What happened to the big buy order?', a: ['Most of it was canceled', 'Most of it was filled', 'Most of it is still waiting'], c, why: c === 2 ? `${n0(left)} of ${n0(size)} shares are still there after ${n0(tr)} traded. The buyer has not moved, but could still cancel.` : c ? `About ${n0(tr)} shares really traded there, so sellers used it up. That buyer was real, and is now mostly done.` : `About ${n0(size - left)} shares vanished but only ${n0(tr)} traded. Support like that is not something to lean on.`, raw: { size, left, tr } };
    } },
    call: { t: 'A full decision with no chart', rule: 'Trade only if all five answers are yes: no news close, small spread, room left, flow that works, and strength against the market.', make(r) {
      const fail = r() < .36 ? pick(r, ['news', 'spread', 'room', 'flow', 'own']) : '', dir = r() < .5 ? 1 : -1, bid = c2(between(r, 60, 200)), T = c2(bid * between(r, .025, .04)), stop = c2(T * .15);
      const sp = fail === 'spread' ? Math.max(.06, c2(stop * between(r, .25, .4))) : .01, used = fail === 'room' ? between(r, .9, .98) : between(r, .3, .55), range = c2(T * used), px = bid + sp / 2;
      const hi = c2(dir > 0 ? px + range * .08 : px + range * .92), lo = c2(hi - range), big = hund(between(r, 12000, 40000)), small = hund(big / between(r, 2.6, 4)), d = fail === 'flow' ? pick(r, [0, .01, -.01]) : dir * c2(T * between(r, .06, .1));
      const m = Math.round(between(r, 1, 5)) / 10 * (r() < .5 ? 1 : -1), s = Math.round((m + (fail === 'own' ? -1 : 1) * dir * between(r, .7, 1.6)) * 10) / 10;
      const news = fail === 'news' ? pick(r, ['Inflation report in 10 minutes', 'Fed decision in 15 minutes', 'Company results in 20 minutes']) : pick(r, ['None today', 'Company results next week', 'Fed decision was yesterday']);
      const side = dir > 0 ? 'buyers' : 'sellers', no = { news: `News is minutes away (${low(news)}), and it can jump past any stop.`, spread: `The spread of ${usd2(sp)} is ${Math.round(sp / stop * 100)}% of your ${usd2(stop)} stop. The limit here is 10%.`, room: `Today has already used ${Math.round(range / T * 100)}% of a typical range. The limit here is 80%.`, flow: `The ${side} are pushing hard, but price is stuck. Someone large is taking the other side.`, own: `The ${side} are pushing, but the stock is ${dir > 0 ? 'weaker' : 'stronger'} than the market (${pct(s)} against ${pct(m)}).` };
      return { board: [['Next news', news], ['Bid', usd2(bid)], ['Ask', usd2(bid + sp)], ['Stop distance you need', usd2(stop)], ['Typical day’s range', usd2(T)], ['Low so far', usd2(lo)], ['High so far', usd2(hi)], ['Traded at the ask, last ten minutes', `${n0(dir > 0 ? big : small)}`], ['Traded at the bid, last ten minutes', `${n0(dir > 0 ? small : big)}`], ['Price change, last ten minutes', d ? cash(d) : '$0.00'], ['The market today', pct(m)], ['This stock today', pct(s)]],
        q: 'By the five questions, what is your call?', a: ['Buy', 'Sell short', 'Pass'], keep: true, c: fail ? 2 : dir > 0 ? 0 : 1,
        why: fail ? no[fail] + ' One “no” is enough to pass.' : `All five are yes. No news is close, the spread is ${Math.round(sp / stop * 100)}% of the stop, ${Math.round(range / T * 100)}% of the range is used, ${side} push and price follows, and the stock is ${dir > 0 ? 'stronger' : 'weaker'} than the market. That makes it a sound plan, not a sure win.`,
        raw: { near: /in \d+ minutes/.test(news), spread: sp / stop, used: range / T, ask: dir > 0 ? big : small, bid: dir > 0 ? small : big, d, T, own: s - m } };
    } },
  };
  const low = s => s[0].toLowerCase() + s.slice(1);
  const SETS = {
    pricing: { t: 'Pricing', s: 'Read a quote: its cost, its lean, and what the market explains.', kinds: ['cost', 'lean', 'own'] },
    volatility: { t: 'Volatility', s: 'How far price normally moves, and what that does to stops and size.', kinds: ['day', 'used', 'stop', 'size'] },
    flow: { t: 'Order flow', s: 'Who is in a hurry, and whether price is listening.', kinds: ['flow', 'thin', 'vanish'] },
    board: { t: 'Full decision', s: 'Twelve numbers and one call: buy, sell short or pass.', kinds: ['call'] },
  };
  const make = (k, seed = Math.floor(Math.random() * 1e6)) => KINDS[k].make(E.rng(seed * 7919 + 13));
  const round = (set, n = 8) => R.shuffle(Array.from({ length: n }, (_, i) => SETS[set].kinds[i % SETS[set].kinds.length]));
  return { KINDS, SETS, make, round };
})();
