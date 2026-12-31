// Pattern school: every pattern as a rule plus a recipe that draws endless charts of it. No DOM, so test.js can check it.
// Text and recipes are written one way up. [a|b] means a the normal way up and b when the chart is flipped upside down.
// look = what it is, why = the reasoning, next = what to expect, keep = what must still be there in a messy one, x = a near miss and why it fails.
const SHAPE_GROUPS = { one: 'One candle', two: 'Two candles', three: 'Three or more candles', turn: 'Turning shapes', rest: 'Resting shapes', gap: 'Gaps', fib: 'Measured shapes' };
const SHAPES = (() => {
  const { abs, max, min } = Math, near = (a, b, t) => abs(a - b) <= t;
  // ----- candle patterns. k = bars in units from the last close. ok(b, a, t): b = the bars, a = usual candle range, t = trend before (1, -1).
  const B = x => abs(x.c - x.o), G = x => x.h - x.l, U = x => x.h - max(x.o, x.c), L = x => min(x.o, x.c) - x.l, up = x => x.c > x.o, dn = x => x.c < x.o;
  const hammer = ([x], a) => B(x) >= .1 * G(x) && B(x) <= .36 * G(x) && L(x) >= 2 * B(x) && U(x) <= .15 * G(x) && G(x) >= 1.3 * a;
  const engulf = ([p, x]) => dn(p) && up(x) && x.o <= p.c && x.c >= p.o && B(x) > 1.1 * B(p), harami = ([p, x], a) => dn(p) && up(x) && B(p) >= 1.1 * a && x.o > p.c && x.c < p.o && B(x) <= .5 * B(p);
  const star = ([p, m, x], a) => dn(p) && up(x) && B(p) >= 1.1 * a && B(m) <= .35 * B(p) && max(m.o, m.c) < p.c + .15 * B(p) && x.c > (p.o + p.c) / 2;
  const lone = ([p, m, x]) => m.h < p.l && m.h < x.l;
  const C = (g, n, lead, k, ok, look, why, next, keep, x, o = {}) => ({ g, n, lead, k, ok, look, why, next, keep, x, d: 1, ...o });
  // ----- chart shapes. v = [candles, price, price it jumps to first] for each turning point, start = price before them. brk = [i, j, direction]: the line through two turning points that has to break.
  // ok(p, x): p = prices at the turning points (p[0] is the start), x = their positions.
  const S = (g, n, start, v, brk, ok, look, why, next, keep, x, o = {}) => ({ g, n, start, v, brk, ok, look, why, next, keep, x, ...o });
  const slope = (p, x, i, j) => (p[j] - p[i]) / (x[j] - x[i]);
  const xabcd = (n, rb, rd, look, bad) => S('fib', n, 50.2, [[6, 49], [9, 52], [7, 52 - 3 * rb], [7, 52 - 3 * rb * .4], [9, 52 - 3 * rd]], null, p => { const A = p[2] - p[1]; return near((p[2] - p[3]) / A, rb, .05) && near((p[2] - p[5]) / A, rd, .05); },
    look, 'The story: price moves in matching proportions. The evidence for that is weak.', 'Fans expect a turn [up|down] at D. A common target is 62% of the way back to A.', 'Only the measurements count. If B or D is off, it is not this one.',
    { v: [[6, 49], [9, 52], [7, 52 - 3 * rb], [7, 52 - 3 * rb * .4], [9, 52 - 3 * bad]], why: `D stops at ${Math.round(bad * 100)}% of X to A. This one needs about ${Math.round(rd * 100)}%.` }, { turn: 1, d: 1, xa: 1, path: [1, 2, 3, 4, 5], names: 'XABCD', aim: p => p[5] + .62 * (p[2] - p[5]), stop: 5, from: 1 });

  return {
    doji: C('one', 'Doji', 1, [[0, .55, -.5, .03]], ([x], a) => B(x) <= .1 * G(x) && min(U(x), L(x)) >= .25 * G(x) && G(x) >= a && G(x) < 1.8 * a, 'It closes almost exactly where it opened, with a wick on both sides.',
      'Buyers and sellers pushed equally hard, and nobody won.', 'A pause. Wait for the next candles to close past its high or its low.', 'Open and close must nearly touch. Uneven wicks are fine.', { k: [[0, .9, -.35, .42]], why: 'The body is too big. A doji closes almost where it opened.' }, { d: 0, tg: ['After a rise', 'After a fall'] }),
    longleg: C('one', 'Long-legged doji', 1, [[0, 1.15, -1.1, .05]], ([x], a) => B(x) <= .1 * G(x) && min(U(x), L(x)) >= .3 * G(x) && G(x) >= 1.9 * a, 'A doji with very long wicks both ways.',
      'Price swung hard both ways and ended where it began.', 'Bigger swings, with no clear direction. Wait for a close past either end.', 'Tiny body, and a range about twice as tall as its neighbors.', { k: [[0, .4, -.36, .03]], why: 'The wicks are ordinary length, so this is only a plain doji.' }, { d: 0, tg: ['After a rise', 'After a fall'] }),
    dragonfly: C('one', '[Dragonfly|Gravestone] doji', -1, [[0, .04, -1.4, .03]], ([x], a, t) => t < 0 && B(x) <= .1 * G(x) && U(x) <= .1 * G(x) && G(x) >= 1.3 * a, 'After a [fall|rise]: almost no body, and one long wick [below|above].',
      '[Sellers|Buyers] pushed far and lost all of it before the close.', 'A possible turn [up|down]. Look for the next candle to close [higher|lower].', 'The long wick is on one side only, and the body is a sliver.', { k: [[0, .75, -1, .03]], why: 'It has a long wick on both sides, so neither side clearly lost.' }),
    hammer: C('one', '[Hammer|Shooting star]', -1, [[0, .42, -1.1, .36]], (b, a, t) => t < 0 && hammer(b, a), 'After a [fall|rise]: a small body with a long wick [below|above].',
      '[Sellers|Buyers] pushed hard, then lost most of the ground.', 'A possible turn [up|down]. It counts for more at a level that held before.', 'The long wick is at least twice the body. The other wick is tiny.', { k: [[0, .98, -.7, .36]], why: 'There is a long wick on both sides, so neither side clearly lost.' }),
    hanging: C('one', '[Hanging man|Inverted hammer]', 1, [[0, .42, -1.1, .36]], (b, a, t) => t > 0 && hammer(b, a), 'The same candle as a [hammer|shooting star], but after a [rise|fall].',
      'The [rise|fall] met its first hard push from the other side.', 'The name says turn, but the trend often carries on. Trust the next close, not the name.', 'Check the trend before it. That is all that tells it from a [hammer|shooting star].', { k: [[0, .98, -.7, .36]], why: 'There is a long wick on both sides, so this is only a spinning top.' }, { d: 0 }),
    marubozu: C('one', 'Strong [up|down] candle (marubozu)', 0, [[0, 1.9, -.03, 1.86]], ([x], a) => up(x) && B(x) >= .9 * G(x) && B(x) >= 1.6 * a, 'A tall [up|down] body with almost no wicks.',
      '[Buyers|Sellers] were in charge from the first trade to the last.', 'Often more of the same, sometimes after a rest. If it comes late in a long move, it can be the last push.', 'Body much taller than its neighbors. Tiny wicks are allowed.', { k: [[0, 1.75, -.5, 1.1]], why: 'The wicks are too long. The other side fought back.' }),
    spinning: C('one', 'Spinning top', 1, [[0, .8, -.55, .25]], ([x], a) => B(x) > .1 * G(x) && B(x) <= .33 * G(x) && min(U(x), L(x)) >= .25 * G(x) && G(x) >= 1.4 * a, 'A small body in the middle of two long wicks.',
      'Both sides pushed, and both got pushed back.', 'A pause, like a doji. Wait for a close past its high or its low.', 'Small body near the middle. Its color does not matter.', { k: [[0, 1.2, -.06, .33]], why: 'The wick is only on one side, so one side did lose.' }, { d: 0, tg: ['After a rise', 'After a fall'] }),
    belt: C('one', '[Bullish|Bearish] belt hold', -1, [[-.35, 1.15, -.37, .95]], ([x], a, t, p) => t < 0 && up(x) && x.o < p.c && L(x) <= .05 * G(x) && B(x) >= .6 * G(x) && G(x) >= 1.5 * a, 'After a [fall|rise], price opens further [down|up], then turns and runs the other way all candle long.',
      '[Sellers|Buyers] opened with a push, and nobody followed.', 'A possible turn [up|down]. It is a weak signal on its own.', 'It opens at its [low|high], with almost no wick there.', { k: [[-.35, .75, -1.1, .5]], why: 'Price pushed well past the open first, so it did not turn right away.' }),

    engulfing: C('two', '[Bullish|Bearish] engulfing', -1, [[0, .05, -.6, -.5], [-.55, .45, -.65, .35]], (b, a, t) => t < 0 && engulf(b), 'After a [fall|rise]: one [up|down] body covers the whole body before it.',
      'One candle undid everything the other side just did.', 'A possible turn [up|down]. Stronger at a tested level with heavy volume.', 'Compare bodies, not wicks. All of the first body must be covered.', { k: [[0, .05, -.95, -.85], [-.78, -.12, -.88, -.22]], why: 'The second body does not cover the whole first body.' }),
    harami: C('two', '[Bullish|Bearish] harami', -1, [[0, .06, -1.4, -1.3], [-.9, -.4, -1, -.5]], (b, a, t) => t < 0 && harami(b, a), 'After a [fall|rise]: a big body, then a small opposite body inside it.',
      'The push stopped suddenly. That is a pause, not yet a fight back.', 'A weak hint of a turn [up|down]. Wait for a close past the big candle’s open.', 'The small body fits inside the big body. Its wicks may stick out.', { k: [[0, .06, -1, -.9], [-.7, .45, -.8, .35]], why: 'The second body sticks out of the first, so it is not inside.' }),
    piercing: C('two', '[Piercing line|Dark cloud cover]', -1, [[0, .06, -1.3, -1.2], [-1.35, -.3, -1.45, -.4]], ([p, x], a, t) => t < 0 && dn(p) && up(x) && B(p) >= 1.2 * a && x.o < p.c && x.c > (p.o + p.c) / 2 && x.c < p.o, 'After a [fall|rise]: it opens past the last close, then takes back more than half of that body.',
      '[Sellers|Buyers] got a good start and still lost the candle.', 'A possible turn [up|down]. It is close to an engulfing, only weaker.', 'It must close past the middle of the first body.', { k: [[0, .06, -1.3, -1.2], [-1.35, -.8, -1.45, -.9]], why: 'It takes back less than half of the first body.' }),
    tweezer: C('two', 'Tweezer [bottom|top]', -1, [[0, .1, -1, -.7], [-.7, 0, -1, -.1]], ([p, x], a, t) => t < 0 && dn(p) && up(x) && near(p.l, x.l, .1 * a) && B(x) >= .5 * a && B(p) >= .5 * a && min(L(p), L(x)) >= .2 * a && x.c < p.o, 'After a [fall|rise]: two candles in a row stop at the same [low|high].',
      'Price tried the same spot twice and was turned away twice.', 'A possible turn [up|down]. Two touches are a small clue, so look for a level there.', 'The two [lows|highs] match, or nearly do. Sizes can differ.', { k: [[0, .1, -.9, -.65], [-.65, .02, -1.55, -.08]], why: 'The two [lows|highs] do not match.' }),
    inside: C('two', 'Inside bar', 1, [[0, 1, -.15, .9], [.7, .8, .2, .4]], ([p, x], a) => x.h <= p.h && x.l >= p.l && G(x) <= .65 * G(p) && G(p) >= 1.4 * a, 'A small candle that fits completely inside the one before it, wicks and all.',
      'The market is catching its breath after a big candle.', 'A break past either end of the big candle. It can go both ways, and the first break can fail.', 'Highs and lows both stay inside. Color does not matter.', { k: [[0, 1, -.15, .9], [.8, 1.4, .3, .55]], why: 'It sticks out of the big candle.' }, { d: 0, tg: ['After a rise', 'After a fall'] }),
    kicker: C('two', '[Bullish|Bearish] kicker', -1, [[0, .05, -.8, -.75], [.15, 1.3, .1, 1.25]], ([p, x], a, t) => t < 0 && dn(p) && up(x) && x.o >= p.o && B(p) >= .7 * a && B(x) >= 1.2 * a, 'A [down|up] candle, then price jumps past its open and runs the other way.',
      'Something changed between the two candles, often news.', 'Often a sharp move [up|down]. It is rare, and chasing it means a far-away stop.', 'The second candle opens past the first candle’s open.', { k: [[0, .05, -.8, -.75], [-.45, .7, -.5, .6]], why: 'It opens inside the first body. A kicker jumps past the first open.' }),

    star3: C('three', '[Morning|Evening] star', -1, [[0, .05, -1.35, -1.3], [-1.4, -1.2, -1.75, -1.55], [-1.4, -.2, -1.45, -.3]], (b, a, t) => t < 0 && star(b, a) && !lone(b), 'A big [fall|rise], a small pause, then a strong candle back into the first body.',
      'The push ran out of force, and then the other side took over.', 'A possible turn [up|down]. The third candle’s volume helps.', 'Small middle body, and a third candle that closes past the middle of the first.', { k: [[0, .05, -1.35, -1.3], [-1.4, -1.2, -1.75, -1.55], [-1.4, -.8, -1.45, -.92]], why: 'The third candle takes back less than half of the first.' }),
    baby: C('three', '[Bullish|Bearish] abandoned baby', -1, [[0, .05, -1.25, -1.2], [-1.62, -1.47, -1.85, -1.67], [-1.18, -.15, -1.27, -.2]], (b, a, t) => t < 0 && star(b, a) && lone(b), 'A [morning|evening] star whose middle candle sits alone, with empty space on both sides.',
      'The last push left traders stuck at prices the market then skipped.', 'A possible turn [up|down]. It is very rare, so most you see are really stars.', 'The gaps must be clear even with the wicks.', { k: [[0, .05, -1.35, -1.3], [-1.4, -1.2, -1.75, -1.55], [-1.4, -.2, -1.45, -.3]], why: 'The middle candle’s wicks overlap its neighbors, so it is only a [morning|evening] star.' }),
    soldiers: C('three', 'Three [white soldiers|black crows]', -1, [[0, .85, -.05, .8], [.55, 1.55, .5, 1.5], [1.2, 2.3, 1.15, 2.2]], (b, a) => b.every((x, i) => up(x) && B(x) >= .8 * a && U(x) <= .3 * B(x) && (!i || (x.c > b[i - 1].c && x.o > b[i - 1].o && x.o <= b[i - 1].c))), 'Three solid [up|down] candles in a row, each closing [higher|lower].',
      'One side kept control for three candles straight.', 'Often further [up|down], but usually after a pullback. Joining at the third candle is late.', 'All three have real bodies and close near their ends.', { k: [[0, .85, -.05, .8], [.55, 1.55, .5, 1.5], [1.35, 2.5, 1.2, 1.6]], why: 'The third candle hardly gains ground and leaves a long wick. The push is fading.' }),
    in3: C('three', 'Three inside [up|down]', -1, [[0, .06, -1.4, -1.3], [-.9, -.4, -1, -.5], [-.5, .4, -.55, .3]], (b, a, t) => t < 0 && harami(b, a) && up(b[2]) && b[2].c > b[0].o, 'A [bullish|bearish] harami, then a third candle that closes past the first candle’s open.',
      'First the push stopped. Then the other side actually won.', 'A possible turn [up|down], and a better clue than the harami alone.', 'Find the harami first, then check the third close.', { k: [[0, .06, -1.4, -1.3], [-.9, -.4, -1, -.5], [-.5, -.15, -.6, -.25]], why: 'The third candle does not get past the first candle’s open, so it is still only a harami.' }),
    out3: C('three', 'Three outside [up|down]', -1, [[0, .05, -.6, -.5], [-.55, .45, -.65, .35], [.3, 1.1, .2, 1]], (b, a, t) => t < 0 && engulf(b) && up(b[2]) && b[2].c > b[1].c, 'A [bullish|bearish] engulfing, then a third candle that closes even [higher|lower].',
      'The turn got a second vote.', 'A possible turn [up|down]. You pay for the extra proof with a worse price.', 'Find the engulfing first, then check the third close.', { k: [[0, .05, -.6, -.5], [-.55, .45, -.65, .35], [.3, .4, -.35, -.2]], why: 'The third candle goes back the other way, so nothing was confirmed.' }),
    methods: C('three', '[Rising|Falling] three methods', 1, [[0, 1.55, -.05, 1.5], [1.3, 1.4, 1, 1.05], [1.05, 1.1, .7, .75], [.8, .9, .4, .45], [.5, 2, .45, 1.9]], (b, a, t) => t > 0 && up(b[0]) && B(b[0]) >= 1.4 * a && b.slice(1, 4).every(x => x.h <= b[0].h && x.l >= b[0].l && B(x) <= .4 * B(b[0])) && b[3].c < b[1].c && up(b[4]) && b[4].c > b[0].c, 'A big [up|down] candle, three small ones resting inside it, then another big [up|down] candle.',
      'The other side had three tries and could not undo one candle.', 'The trend often carries on [up|down]. It works like a tiny flag.', 'The small candles stay inside the first one. Two or four of them are fine.', { k: [[0, 1.55, -.05, 1.5], [1.3, 1.4, 1, 1.05], [1.05, 1.1, .4, .5], [.5, .55, -.75, -.6], [-.55, 1.9, -.6, 1.8]], why: 'The rest broke out of the first candle, so the other side did undo it.' }),
    tasuki: C('three', '[Upside|Downside] Tasuki gap', 1, [[0, .85, -.05, .8], [1.25, 2, 1.2, 1.9], [1.6, 1.7, .9, 1]], (b, a, t) => t > 0 && up(b[0]) && up(b[1]) && b[1].l > b[0].h && dn(b[2]) && b[2].o < b[1].c && b[2].o > b[1].o && b[2].c < b[1].o && b[2].c > b[0].h, 'Two [up|down] candles with a gap between them, then one that steps back into the gap but does not fill it.',
      'Some traders took profit, and the gap still held.', 'The trend often carries on [up|down] while the gap stays open.', 'Part of the gap must still be empty at the close.', { k: [[0, .85, -.05, .8], [1.25, 2, 1.2, 1.9], [1.6, 1.7, .2, .35]], why: 'The third candle filled the whole gap.' }),
    strike: C('three', '[Bullish|Bearish] three-line strike', 1, [[0, .7, -.05, .65], [.6, 1.3, .55, 1.2], [1.1, 1.85, 1.05, 1.8], [1.95, 2, -.35, -.25]], (b, a, t) => t > 0 && b.slice(0, 3).every((x, i) => up(x) && (!i || x.c > b[i - 1].c)) && dn(b[3]) && b[3].o >= b[2].c && b[3].c < b[0].o, 'Three [up|down] candles, then one huge candle that wipes out all three.',
      'The old story: weak hands were shaken out. The candle itself says otherwise.', 'Books say it carries on [up|down]. In one large count it turned [down 65%|up 84%] of the time.', 'The last candle closes past the open of the first.', { k: [[0, .7, -.05, .65], [.6, 1.3, .55, 1.2], [1.1, 1.85, 1.05, 1.8], [1.95, 2, .75, .85]], why: 'The last candle does not undo all three.' }, { d: 0 }),

    double: S('turn', 'Double [top|bottom]', 48, [[14, 52], [7, 50.2], [8, 51.95]], [2, 2, -1], p => { const H = (p[1] + p[3]) / 2 - p[2]; return H > 1.2 && near(p[1], p[3], .2 * H); }, 'Price stops at the same [high|low] twice, with a clear [dip|bounce] between.',
      '[Buyers|Sellers] tried the same price twice and failed twice.', 'After a close past the [dip|bounce], a [fall|rise] about as tall as the pattern.', 'Two [tops|bottoms] at about the same price. They never match exactly.', { v: [[14, 52], [7, 50.2], [8, 51.05]], none: 1, why: 'The second [top|bottom] stops far short of the first, so the same price was not tried twice.' }, { size: p => p[1] - p[2], stop: 3, path: [1, 2, 3] }),
    triple: S('turn', 'Triple [top|bottom]', 48, [[13, 52], [6, 50.3], [7, 52], [6, 50.3], [7, 52]], [2, 4, -1], p => { const H = p[3] - (p[2] + p[4]) / 2, t = [p[1], p[3], p[5]]; return max(...t) - min(...t) < .2 * H && near(p[2], p[4], .25 * H); }, 'Price stops at the same [high|low] three times.',
      'Three tries, three failures. In the end the pushing side gives up.', 'After a close past the [dips|bounces], a [fall|rise] about as tall as the pattern.', 'Three [tops|bottoms] in one zone. No single one stands out.', { v: [[13, 51.1], [6, 50.1], [7, 52.3], [6, 50.1], [7, 51.1]], why: 'The middle one stands far out, so this is a head and shoulders.' }, { size: p => p[1] - p[2], stop: 5, path: [1, 3, 5] }),
    head: S('turn', '[Head and shoulders|Inverse head and shoulders]', 48, [[11, 51], [5, 50], [8, 52.4], [8, 50], [7, 51.05]], [2, 4, -1], p => { const n = (p[2] + p[4]) / 2, H = p[3] - n; return p[3] - max(p[1], p[5]) > .25 * H && near(p[1], p[5], .22 * H) && near(p[2], p[4], .22 * H) && min(p[1], p[5]) - n > .22 * H; }, 'Three [tops|bottoms]: the middle one, the head, goes furthest.',
      'The third push cannot reach the second. The trend is tiring.', 'After a close past the line under the head, a [fall|rise] about as tall as the head.', 'Middle one furthest, with a lower push on each side. The line can slope.', { v: [[11, 51.9], [5, 50], [8, 52.05], [8, 50], [7, 51.95]], why: 'The middle one does not stand out, so this is a triple [top|bottom].' }, { size: p => p[3] - p[2], stop: 5, path: [1, 2, 3, 4, 5] }),
    rounding: S('turn', 'Rounding [top|bottom]', 49, [[6, 50.4], [6, 51.3], [6, 51.85], [6, 52], [6, 51.85], [6, 51.3], [5, 50.6]], [1, 1, -1], p => p[2] > p[1] && p[3] > p[2] && p[4] > p[2] && p[5] > p[6] && p[6] > p[7] && near(p[3], p[5], .35), 'A slow curve [up and over|down and around], with no sharp turn.',
      'Control changes hands little by little instead of in one fight.', 'After a close past where the curve began, a slow move [down|up]. The first break often comes back once.', 'Squint: it bends like a [hill|bowl]. No single candle did the turning.', { v: [[10, 50.2], [4, 52.4], [4, 50.6]], why: 'The turn is one sharp spike, not a slow curve.' }, { size: p => p[4] - p[1], stop: 6, path: [1, 2, 3, 4, 5, 6, 7], w: .7 }),
    vturn: S('turn', 'V [top|bottom]', 48.6, [[10, 49.2], [6, 52.4], [5, 49.9]], [1, 1, -1], (p, x) => p[2] - p[1] > 2.2 && (p[2] - p[1]) / (x[2] - x[1]) > .3 && (p[2] - p[3]) / (x[3] - x[2]) > .3, 'A steep move [up|down], then an equally steep one back, with no pause.',
      'The move ran too far too fast. When it stopped, everyone left together.', 'It is over quickly. By the time you are sure, most of the move is gone.', 'Both sides steep, with a sharp tip.', { v: [[10, 49.2], [7, 51.6], [6, 52], [6, 51.9], [6, 51.5], [7, 49.9]], why: 'It paused at the [top|bottom], so the turn was slow, not sharp.' }, { size: p => (p[2] - p[1]) * .6, stop: 2, path: [1, 2, 3] }),
    cup: S('turn', '[Cup and handle|Upside-down cup and handle]', 49.5, [[8, 52], [5, 51], [6, 50.3], [7, 50.15], [6, 50.4], [6, 51.2], [5, 51.95], [5, 51.35]], [1, 1, 1], p => { const H = p[1] - p[4]; return near(p[1], p[7], .15 * H) && p[7] - p[8] < .45 * H && p[7] - p[8] > .15 * H && p[2] > p[3] && p[6] > p[5]; }, 'A round [bowl|hill], then a small drift [down|up] from the rim.',
      'Old holders sell at the rim. The small drift shows few are left.', 'After a close past the rim, a [rise|fall] about as tall as the cup. Many never get that far.', 'A round middle, two rims about level, and a handle under half the cup.', { v: [[8, 52], [5, 51], [6, 50.3], [7, 50.15], [6, 50.4], [6, 51.2], [5, 51.95], [6, 50.5]], none: 1, why: 'The handle gives back most of the cup, so there is nothing small and quiet about it.' }, { size: p => p[1] - p[4], stop: 8, path: [1, 2, 3, 4, 5, 6, 7, 8], w: .7 }),
    diamond: S('turn', 'Diamond [top|bottom]', 47.8, [[10, 51], [4, 50.2], [6, 52.2], [8, 49.4], [7, 51.5], [5, 50.2], [3, 50.85]], [4, 6, -1], p => p[3] > p[1] + .5 && p[4] < p[2] - .3 && p[5] < p[3] - .3 && p[6] > p[4] + .3 && p[7] < p[5] - .2, 'Swings get wider, then narrower, near the [end of a rise|end of a fall].',
      'First traders disagree more and more. Then they wait.', 'After a break, a [fall|rise] about as tall as the diamond. Breaks the other way happen too.', 'The widest swing is in the middle.', { v: [[8, 50.8], [4, 50.3], [6, 51.4], [6, 49.8], [7, 52], [7, 49.2]], why: 'The swings only get wider and never narrow again.' }, { size: p => p[3] - p[4], stop: 5, lines: [[1, 3], [2, 4], [3, 5], [4, 6]] }),
    bump: S('turn', 'Bump and run [top|bottom]', 48.4, [[6, 49.3], [4, 48.95], [6, 49.9], [4, 49.5], [8, 52.4], [8, 51]], [2, 4, -1], (p, x) => slope(p, x, 4, 5) > 2.2 * slope(p, x, 1, 3) && slope(p, x, 2, 4) > .02 && p[6] > p[4], 'A calm [rise|fall], then a much steeper one, then back to the calm line.',
      'Late buyers or sellers rush in, and the rush cannot last.', 'After a close past the calm line, price often returns to where the rush began.', 'Two clearly different speeds, slow and then fast.', { v: [[6, 49.3], [4, 48.95], [6, 50.1], [4, 49.75], [7, 50.95], [4, 50.6]], why: 'The move never speeds up, so there is no bump.' }, { size: p => (p[5] - p[4]) * .45, stop: 6, stopOff: -.35, lines: [[2, 4]], path: [4, 5, 6] }),
    drives: S('turn', 'Three drives', 49, [[7, 50.6], [4, 50], [7, 51.4], [4, 50.8], [7, 52.2]], null, p => { const a = p[3] - p[1], b = p[5] - p[3]; return a > .35 && b > .35 && near(a, b, .35 * max(a, b)) && p[2] < p[1] - .2 && p[4] < p[3] - .2; }, 'Three pushes [up|down] with about the same spacing between them.',
      'Each push needs a rest first. After three, few are left to push.', 'A possible turn [down|up], back to where the second push began. The trend can just as well add a fourth.', 'Three steps of similar size.', { v: [[7, 50.2], [4, 49.7], [7, 50.7], [4, 50.2], [7, 52.7]], why: 'The last push is far bigger than the others, so the steps do not match.' }, { turn: 1, d: -1, aim: p => p[2], stop: 5, path: [1, 2, 3, 4, 5], tg: ['Upward', 'Downward'] }),

    flag: S('rest', '[Bull|Bear] flag', 49, [[7, 49.2], [7, 52.4], [4, 51.7], [3, 52.05], [4, 51.35], [3, 51.7]], [2, 4, 1], (p, x) => { const P = p[2] - p[1]; return P > 2.6 && p[4] < p[2] && p[5] < p[3] && p[2] - p[5] < .45 * P && (p[2] - p[1]) / (x[2] - x[1]) > .3; }, 'A steep [rise|fall], then a small, quiet drift the other way.',
      'Some take profit, but few want to fight the move.', 'After a break, another move [up|down]. Fans aim for the first move’s full height, and many fall short.', 'A steep first move, and a drift that gives back less than half of it.', { v: [[7, 49.2], [7, 52.4], [6, 50.7], [3, 51.2], [6, 49.9], [3, 50.3]], none: 1, why: 'The drift gives back most of the first move, so it is not a rest.' }, { size: p => p[2] - p[1], stop: 5, lines: [[2, 4], [3, 5]], path: [1, 2] }),
    pennant: S('rest', '[Bull|Bear] pennant', 49, [[7, 49.2], [7, 52.4], [4, 51.4], [4, 52.15], [4, 51.6], [3, 52], [2, 51.8]], [4, 6, 1], p => { const P = p[2] - p[1]; return P > 2.6 && p[4] < p[2] && p[6] < p[4] && p[5] > p[3] && p[7] > p[5] && p[2] - p[3] < .45 * P; }, 'A steep [rise|fall], then a small triangle that squeezes together.',
      'Both sides wait. The next push often comes from the side that was winning.', 'After a break, another move [up|down]. Many fall short of the first move’s height.', 'A steep first move, then swings that shrink.', { v: [[7, 49.2], [7, 51.9], [4, 51.4], [4, 52.1], [5, 50.9], [5, 52.3]], why: 'The swings grow instead of shrinking.' }, { size: p => p[2] - p[1], stop: 5, lines: [[4, 6], [3, 5]], path: [1, 2] }),
    triangle: S('rest', '[Ascending|Descending] triangle', 49, [[9, 52], [7, 50], [7, 52], [6, 50.8], [5, 52], [4, 51.45]], [1, 5, 1], p => { const H = p[1] - p[2], t = [p[1], p[3], p[5]]; return max(...t) - min(...t) < .18 * H && p[4] > p[2] + .18 * H && p[6] > p[4] + .12 * H; }, 'A flat [ceiling|floor], with [lows that keep rising|highs that keep falling] toward it.',
      '[Buyers pay more each time|Sellers accept less each time], while the other side holds one price.', 'Usually a break [up|down], about as far as the triangle is tall. It can break the wrong way.', 'One side flat, the other side slanting toward it.', { v: [[9, 52], [7, 50.7], [7, 52], [6, 50.2], [5, 52], [4, 51.2]], why: 'The [lows do not keep rising|highs do not keep falling], so nothing is squeezing.' }, { size: p => p[1] - p[2], stop: 6, lines: [[1, 5], [2, 6]] }),
    symmetrical: S('rest', 'Symmetrical triangle', 49, [[8, 52.2], [7, 49.5], [6, 51.7], [6, 50], [5, 51.25], [4, 50.5]], [1, 5, 1], p => p[3] < p[1] - .2 && p[5] < p[3] - .2 && p[4] > p[2] + .2 && p[6] > p[4] + .2, 'Highs fall and lows rise until they nearly meet.',
      'Neither side wants to commit, so each swing gets smaller.', 'A break either way. Many expect it to follow the trend from before.', 'Each swing is smaller than the last, from both sides.', { v: [[8, 52.4], [7, 50.9], [6, 51.9], [6, 50.4], [5, 51.4], [4, 49.9]], why: 'Both sides slope the same way, so this is a channel.' }, { size: p => p[1] - p[2], stop: 6, lines: [[1, 5], [2, 6]], tg: ['Breaks up', 'Breaks down'] }),
    wedge: S('rest', '[Rising|Falling] wedge', 48.6, [[7, 50.6], [5, 49.4], [7, 51.4], [5, 50.5], [6, 52], [5, 51.4]], [2, 6, -1], (p, x) => { const a = slope(p, x, 1, 5), b = slope(p, x, 2, 6); return p[3] > p[1] + .1 && p[5] > p[3] + .1 && p[4] > p[2] + .1 && p[6] > p[4] + .1 && a > .02 && b > 1.35 * a; }, 'Both edges slope [up|down] and squeeze together.',
      'Each push gains less than the one before.', 'By the book, a break [down|up]. In one large count the rising kind was among the weakest patterns.', 'Same slope on both sides, but getting narrower.', { v: [[7, 50.4], [5, 49.6], [7, 51.5], [5, 50.7], [7, 52.6], [5, 51.8]], why: 'The two edges stay the same distance apart, so this is a channel.' }, { size: p => p[1] - p[2] + .6, stop: 5, lines: [[1, 5], [2, 6]] }),
    channel: S('rest', '[Rising|Falling] channel', 49, [[6, 50.5], [5, 49.6], [7, 51.6], [5, 50.7], [7, 52.7], [5, 51.8]], [2, 6, -1], (p, x) => { const a = slope(p, x, 1, 5), b = slope(p, x, 2, 6); return a > .05 && b > .05 && near(a, b, .22 * max(a, b)) && near(p[3], (p[1] + p[5]) / 2, .25) && near(p[4], (p[2] + p[6]) / 2, .25); }, 'Price [climbs|slides] between two parallel slanted lines.',
      'A steady trend: each rest gives back about the same amount.', 'It keeps bouncing between the lines until one breaks. After a break, a move about as wide as the channel.', 'The lines stay about the same distance apart.', { v: [[7, 50.6], [5, 49.2], [7, 51.3], [5, 50.5], [6, 51.8], [4, 51.3]], why: 'The edges squeeze together, so this is a wedge.' }, { size: p => p[1] - p[2] + .4, stop: 5, lines: [[1, 5], [2, 6]] }),
    rectangle: S('rest', 'Rectangle (range)', 48.5, [[9, 52], [7, 50.3], [7, 52], [7, 50.3], [7, 52], [5, 50.95]], [1, 5, 1], p => { const H = p[1] - p[2], t = [p[1], p[3], p[5]]; return max(...t) - min(...t) < .2 * H && near(p[2], p[4], .2 * H) && p[6] > p[4] + .2; }, 'Price bounces between a flat ceiling and a flat floor.',
      'Buyers like one price and sellers like another, so nothing gets decided.', 'A break either way, about as far as the range is tall. False breaks are common.', 'At least two touches on each side, in the same two zones.', { v: [[9, 52], [7, 50.3], [7, 51.2], [7, 50.75], [7, 52.7], [5, 51.5]], none: 1, why: 'Price turns at a different place each time, so there is no ceiling or floor.' }, { size: p => p[1] - p[2], stop: 6, lines: [[1, 5], [2, 4]], tg: ['Breaks up', 'Breaks down'] }),
    broadening: S('rest', 'Megaphone (broadening)', 50.3, [[5, 51.1], [5, 50.2], [6, 51.7], [7, 49.6], [8, 52.3], [9, 49.05]], [4, 6, -1], p => p[3] > p[1] + .25 && p[5] > p[3] + .25 && p[4] < p[2] - .25 && p[6] < p[4] - .2, 'Highs get higher and lows get lower, so it opens like a megaphone.',
      'Traders disagree more with every swing, and stops get hit on both sides.', 'Wild swings and many false breaks. Most beginners do best to leave it alone.', 'Each swing is bigger than the last, both ways.', { v: [[5, 50.9], [5, 49.6], [6, 51.7], [7, 50.4], [8, 52.5], [6, 51.2]], why: 'Highs and lows both rise, so this is a channel.' }, { size: p => (p[5] - p[6]) * .4, stop: 6, stopOff: -1.1, lines: [[1, 5], [2, 6]], tg: ['Breaks down', 'Breaks up'] }),
    deadcat: S('rest', 'Dead cat bounce', 52.4, [[8, 52.5], [5, 49.6], [6, 50.6]], [2, 2, -1], (p, x) => p[1] - p[2] > 2.2 && (p[3] - p[2]) / (p[1] - p[2]) < .45 && (p[3] - p[2]) / (p[1] - p[2]) > .15 && x[2] - x[1] < 9, 'A crash, a weak bounce, then lower again.',
      'Bargain hunters and short sellers buying back lift price for a while. The bad news is still there.', 'After a close below the first low, often more falling. Some bounces do turn into real recoveries.', 'The bounce wins back less than about half of the crash.', { v: [[8, 52.5], [5, 49.6], [9, 52.1]], why: 'The bounce won back almost the whole crash, so it was not weak.' }, { size: p => p[3] - p[2], stop: 3, path: [1, 2, 3], solo: 1 }),

    breakaway: S('gap', 'Breakaway gap', 50, [[5, 50.7], [5, 50], [5, 50.7], [4, 50.05], [5, 50.5]], [1, 3, 1], p => near(p[1], p[3], .22) && near(p[2], p[4], .22), 'Price sits in a quiet range, then jumps out and leaves an empty space.',
      'News or a rush of orders made the old prices useless at once.', 'Often the start of a move [up|down]. If price fills the space soon, the idea is wrong.', 'Quiet range first, heavy volume on the jump.', { v: [[5, 50.7], [5, 50], [5, 50.7], [4, 50.05], [5, 50.5]], why: 'It left the range without jumping, so there is no gap.' }, { gap: 1, size: p => (p[1] - p[2]) * 2.5, stop: 5, lines: [[1, 3], [2, 4]], tg: ['Gap up', 'Gap down'] }),
    runaway: S('gap', 'Runaway gap', 48.6, [[10, 50.3], [3, 49.95], [8, 51.5]], [3, 3, 1], p => p[3] > p[1] + .7 && p[1] - p[0] > 1.1 && p[2] > p[0] + .8, 'A jump in the middle of a strong trend, in the same direction.',
      'People who waited for a cheaper price gave up waiting.', 'Often more of the same trend. Some call it the halfway point, but you only know afterward.', 'A clear trend before it, and space that stays empty after it.', { v: [[10, 50.3], [3, 49.95], [8, 51.5]], up: 1, why: 'The trend goes on, but no price was skipped, so there is no gap.' }, { gap: 1, size: p => (p[3] - p[0]) * .7, stop: 3, stopOff: -.5, path: [0, 1, 2, 3], tg: ['Gap up', 'Gap down'] }),
    exhaustion: S('gap', 'Exhaustion gap', 48.4, [[8, 50.1], [3, 49.75], [8, 51.2], [5, 52.3, 51.7], [3, 52]], [3, 3, -1], p => p[3] > p[1] + .6 && p[4] > p[3] + .6 && p[5] > p[3] + .5, 'A jump late in a long trend that soon gets filled again.',
      'The last people jumped in, and nobody was left behind them.', 'A possible turn [down|up]. You only know it was this kind once the gap is filled.', 'Long trend first, then a close back through the empty space.', { v: [[8, 50.1], [3, 49.75], [8, 51.2], [5, 52.3, 51.7], [3, 52.1]], up: 1, why: 'The space stayed empty and the trend went on, so nothing ran out.' }, { size: p => (p[3] - p[0]) * .5, stop: 4, path: [0, 3], tg: ['After a rise', 'After a fall'] }),
    island: S('gap', 'Island [top|bottom]', 48.5, [[13, 51], [5, 52.1, 51.6], [4, 51.65]], [1, 1, -1], p => p[2] > p[3] && p[3] > p[1] + .3, 'A jump one way, some trading, then a jump back. The candles between sit alone.',
      'Everyone who traded on the island is now stuck with a loss.', 'Often a quick move [down|up]. It is rare on short charts.', 'Two empty spaces at about the same price.', { v: [[13, 51], [5, 52.1, 51.6], [4, 51.65]], back: 1, why: 'Price walked back instead of jumping, so there is only one gap.' }, { gap: 1, size: p => p[2] - p[1] + .4, stop: 3, path: [1] }),

    abcd: S('fib', 'AB = CD', 50.5, [[6, 52.2], [8, 50.6], [6, 51.6], [8, 50]], null, p => { const a = p[1] - p[2], b = p[3] - p[2], c = p[3] - p[4]; return near(c, a, .1 * a) && b > .38 * a && b < .8 * a; }, 'Two [falls|rises] of the same length, with a smaller move between.',
      'The story: moves repeat their size. The evidence for that is weak.', 'Fans expect a turn [up|down] at D, often back to about C.', 'Measure: C to D is as long as A to B.', { v: [[6, 52.2], [8, 50.9], [6, 51.7], [9, 49.4]], why: 'The second move is far longer than the first.' }, { turn: 1, d: 1, path: [1, 2, 3, 4], names: 'ABCD', aim: p => p[3], stop: 4, from: 1, tg: ['Turns up', 'Turns down'] }),
    gartley: xabcd('[Bullish|Bearish] Gartley', .618, .786, 'Five points. B goes back 62% of X to A, and D goes back 79%.', 1.12),
    bat: xabcd('[Bullish|Bearish] bat', .45, .886, 'Five points. B goes back 38 to 50% of X to A, and D goes back 89%.', .68),
    butterfly: xabcd('[Bullish|Bearish] butterfly', .786, 1.27, 'Five points. B goes back 79% of X to A, and D goes past X, to 127%.', 1),
    crab: xabcd('[Bullish|Bearish] crab', .5, 1.618, 'Five points. B goes back 38 to 62% of X to A, and D runs far past X, to 162%.', 1.27),
  };
})();
// Where to take profit. The sizes are common textbook ones, and the uneven shares are this course's practice rules. A candle pattern has no size of its own, so it uses the risk.
const HOLD = {
  head: 'as far as the head is tall', vturn: 'about 60% of the spike’s height', bump: 'about half the height of the fast part', flag: 'as far as the first steep move', pennant: 'as far as the first steep move', wedge: 'about as far as the wedge is tall at its wide end', channel: 'about as far as the channel is wide', broadening: 'a bit under half the last swing', deadcat: 'as far as the bounce was tall',
  breakaway: 'about two and a half times the height of the quiet range', runaway: 'about 70% of the trend before the gap', exhaustion: 'about half of the trend before the gap', island: 'a little further past the gap than the island was on the other side',
};
const HOLD_AT = { drives: 'gets back to where the second push began', abcd: 'gets back to about C', ...Object.fromEntries(['gartley', 'bat', 'butterfly', 'crab'].map(k => [k, 'has come 62% of the way from D back to A'])) };
// Too alike to be a fair wrong answer for each other
const SHAPE_TWINS = [['double', 'triple', 'rectangle', 'triangle'], ['triple', 'head', 'diamond'], ['rounding', 'vturn', 'cup'], ['symmetrical', 'pennant', 'diamond', 'triangle'], ['wedge', 'channel', 'drives', 'flag', 'bump'], ['bump', 'vturn'], ['breakaway', 'runaway', 'rectangle'], ['exhaustion', 'island'], ['broadening', 'diamond'], ['deadcat', 'flag', 'pennant', 'double', 'vturn'],
  ['doji', 'longleg', 'spinning'], ['dragonfly', 'hammer', 'hanging'], ['belt', 'marubozu', 'kicker'], ['harami', 'inside', 'in3'], ['engulfing', 'out3', 'piercing', 'kicker', 'tweezer'], ['star3', 'baby'], ['piercing', 'tweezer', 'harami'], ['abcd', 'drives', 'double']];

const P = (() => {
  const eng = typeof E === 'undefined' ? require('./engine.js') : E, { abs, max, min, round } = Math, U = .4;
  const say = (t, flip) => t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, a, b) => flip ? b : a);
  const name = (id, flip) => say(SHAPES[id].n, flip), twin = (a, b) => a === b || SHAPE_TWINS.some(s => s.includes(a) && s.includes(b)), candle = id => !!SHAPES[id]?.k; // 'none' is not in the list
  const c2 = eng.cents, mirror = c => c.map(x => ({ o: c2(100 - x.o), h: c2(100 - x.l), l: c2(100 - x.h), c: c2(100 - x.c), v: x.v }));
  const JP = [.03, .09, .16], JL = [.2, .5, .8], W = [.12, .19, .28]; // how messy: 0 clear, 1 rough, 2 vague
  // A plain run of candles with real bodies, so that no single one looks like a pattern by accident
  function plain(r, p, n, dir, steady = 0) {
    const a = [];
    for (let i = 0; i < n; i++) { const s = r() < (i >= n - steady ? .86 : .62) ? dir : -dir, b = s * U * (.35 + r() * .4), o = p, c = p + b; a.push({ o, h: max(o, c) + U * (.04 + r() * .13), l: min(o, c) - U * (.04 + r() * .13), c, v: round(90 * (.7 + r() * .6)) }); p = c; }
    return a;
  }
  const range = b => b.reduce((s, x) => s + x.h - x.l, 0) / b.length;
  // Does pattern `id` finish on candle i? Written for the normal way up.
  function fits(id, c, i) {
    const s = SHAPES[id], n = s.k.length, f = i - n + 1; if (f < 8) return false;
    const a = range(c.slice(f - 8, f)), run = c[f - 1].c - c[f - 6].c, t = run > 1.1 * a ? 1 : run < -1.1 * a ? -1 : 0;
    return !!s.ok(c.slice(f, i + 1), a, t, c[f - 1]);
  }
  function candles(id, q, m, flip, miss, tail) {
    const s = SHAPES[id];
    for (let t = 0; t < 900; t++) {
      const r = eng.rng(q + t * 7919), dir = s.lead || (r() < .5 ? 1 : -1), c = plain(r, 50 - dir * 1.6, 14 + Math.floor(r() * 8), dir, 6), p = c.at(-1).c, j = JP[m] * 1.1;
      const k = (miss ? s.x : s).k.map((b, i, all) => { const [o, h, l, cl] = b.map(y => p + U * (y + (r() - .5) * 2 * j * min(1, .35 + abs(y)))); return { o, h: max(o, h, cl), l: min(o, l, cl), c: cl, v: round(90 * (i === all.length - 1 ? 1.7 : 1.1) * (.85 + r() * .3)) }; });
      const from = c.length, hit = from + k.length - 1; c.push(...k); c.push(...plain(r, c[hit].c, tail, r() < .5 ? 1 : -1));
      c.forEach(x => { x.o = c2(x.o); x.h = c2(x.h); x.l = c2(x.l); x.c = c2(x.c); }); // before the check, so rounding cannot tip a close call
      if (fits(id, c, hit) === !!miss || c.some((_, i) => i !== hit && fits(id, c, i))) continue;
      // the trend before must be as clear in a near miss as in the real thing
      if (s.lead && s.lead * (c[from - 1].c - c[from - 6].c) < 1.1 * range(c.slice(from - 8, from))) continue;
      const lo = min(...k.map(x => x.l)), hi = max(...k.map(x => x.h));
      return { c, from, hit, d: s.d, stop: s.d > 0 ? lo : s.d < 0 ? hi : 0, target: 0, lines: [], dots: [], tries: t + 1, lo, hi };
    }
    return null;
  }
  function shape(id, q, m, flip, miss, tail, raw) {
    const s = raw || SHAPES[id], src = miss ? s.x.v : s.v;
    for (let t = 0; t < 900; t++) {
      const r = eng.rng(q + t * 7919), all = src.map(y => y[1]).concat(s.start), H = max(...all) - min(...all), fib = s.g === 'fib', pj = JP[m] * H * (fib ? .18 : .5), w = W[m] * (s.w || 1) * (s.g === 'gap' ? .6 : 1);
      const p = [s.start], x = [0], segs = []; let prev = s.start, n = 1, jumps = [];
      src.forEach(([len, price, jump]) => {
        const l = max(2, round(len * (1 + (r() - .5) * JL[m]))), to = price + (r() - .5) * 2 * pj;
        if (jump) { const j = jump + (to - price); segs.push({ k: [[j, j + .1, j - .03, j + .07, 1.8]] }); jumps.push(x.at(-1)); prev = j + .07; }
        segs.push({ n: l, to, w, min: min(prev, to) - w * .5, max: max(prev, to) + w * .5, v: 1 }); p.push(to); x.push(x.at(-1) + l + (jump ? 1 : 0)); prev = to;
      });
      x[0] = 0; for (let i = 1; i < x.length; i++) x[i]--; // the position of a turning point is the candle that ends there
      const last = p.length - 1, peak = i => (p[i] > (p[i - 1] ?? p[i + 1])) ? 1 : -1, edge = i => p[i] + (i ? peak(i) : 0) * w * .3;
      if (!!s.ok(p, x) === !!miss && !raw) { if (!(miss && (s.gap || s.x.up))) continue; } // these near misses differ in the candles, not in the turning points
      let d, L = 0, hit; const at = (i, j, z) => i === j ? edge(i) : edge(i) + (edge(j) - edge(i)) * (z - x[i]) / (x[j] - x[i]);
      if (s.turn && !miss) { d = s.d; segs.push({ k: [[p[last], p[last] + (d > 0 ? .4 : .06), p[last] - (d > 0 ? .06 : .4), p[last] + d * .34, 1.8]] }); hit = x[last] + 1; }
      else {
        const own = (!miss || s.x.back) && s.brk, i = own ? s.brk[0] : last - 1, j = own ? s.brk[1] : last - 1; d = own ? s.brk[2] : Math.sign(p[last - 1] - p[last]); if (miss && s.x.up) d = 1; // near misses end with a push too, so the last candle gives nothing away
        if (miss && s.turn) d = s.d;
        const gap = !miss && s.gap, step = gap ? 0 : 3; hit = x[last] + step + 1; L = miss && (s.turn || s.x.up) ? p[last] + d * .1 : at(i, j, hit);
        const a = gap ? p[last] : L - d * .1 * min(2, H); if (step) segs.push({ n: step, to: a, w: w * .6 });
        const o = gap ? L + d * (.22 + r() * .1) : a, cl = gap ? o + d * (.35 + r() * .15) : L + d * (.2 + r() * .12); segs.push({ k: [[o, max(o, cl) + .05, min(o, cl) - .05, cl, 2.6 + r() * .6]] });
        // nothing may close past the line before the break does
        const c = eng.build(s.start, segs, q + t).c, first = x[own ? min(...s.brk.slice(0, 2)) : last - 1];
        if (own && c.some((y, z) => z > first && z < hit && d * (y.c - at(i, j, z)) > .06 * min(2, H))) continue;
        if (gap && (d > 0 ? c[hit].l <= max(...c.slice(x[last], hit).map(y => y.h)) + .04 : c[hit].h >= min(...c.slice(x[last], hit).map(y => y.l)) - .04)) continue;
      }
      const far = segs.slice(); if (tail) far.push({ n: tail, to: L ? L + d * .5 : p[last] + d * .7, w: .16 });
      const { c } = eng.build(s.start, far, q + t);
      if (jumps.some(z => min(...c.slice(z, x[last]).map(y => y.l)) <= max(...c.slice(max(0, z - 3), z).map(y => y.h)) + .02)) continue;
      const size = s.size?.(p) || 0, stop = s.stop == null ? 0 : p[s.stop] + (s.stopOff || 0) * d + (s.turn ? -d * .15 : peak(s.stop) * w * .4);
      const seg = (s.lines || []).filter(([a, b]) => b <= last).map(([a, b]) => [x[a], edge(a), x[b] + 3, at(a, b, x[b] + 3)]);
      if (s.brk && !s.lines) seg.push([x[min(s.brk[0], last)], at(s.brk[0], s.brk[1], x[s.brk[0]]), hit + 1, at(s.brk[0], s.brk[1], hit + 1)]);
      (s.path || []).slice(1).forEach((b, i) => { const a = s.path[i]; if (b <= last) seg.push([x[a], edge(a), x[b], edge(b)]); });
      const dots = s.names ? [...s.names].map((n, i) => [x[s.path[i]], edge(s.path[i]), n]) : [], A = p[2] - p[1];
      return { c, from: x[s.from || 1], hit, d, stop, target: miss || raw ? 0 : s.aim ? s.aim(p) : L + d * size, lines: miss ? [] : seg, dots, tries: t + 1, lo: min(...p), hi: max(...p), xa: s.xa ? [(p[2] - p[3]) / A, (p[2] - p[5]) / A] : null };
    }
    return null;
  }
  // o: m = 0 to 2 (how messy), flip, miss = a near miss, tail = candles drawn after it
  function make(id, q, { m = 0, flip = false, miss = false, tail = 0 } = {}) {
    if (SHAPES[id]?.solo) flip = false;
    const g = id === 'none' ? shape('none', q, m, flip, false, tail, NONE(eng.rng(q * 3 + 1))) : (candle(id) ? candles : shape)(id, q, m, flip, miss, tail);
    if (!g) return null;
    const y = p => p && (flip ? c2(100 - p) : c2(p)), tidy = x => ({ o: c2(x.o), h: c2(x.h), l: c2(x.l), c: c2(x.c), v: x.v });
    return { ...g, id, m, flip, miss, c: flip ? mirror(g.c) : g.c.map(tidy), d: flip ? -g.d || 0 : g.d, stop: y(g.stop), target: y(g.target), lo: flip ? y(g.hi) : y(g.lo), hi: flip ? y(g.lo) : y(g.hi), lines: g.lines.map(([a, b, c, d]) => [a, y(b), c, y(d)]), dots: g.dots.map(([a, b, n]) => [a, y(b), n]) };
  }
  // Swings that agree on nothing: the highs go down and up, the lows go up and down
  const NONE = r => ({ g: 'turn', start: 49.5 + r() * 2, v: [[6 + r() * 5, 52.1 + r() * .3], [5 + r() * 5, 50 + r() * .4], [4 + r() * 5, 51.2 + r() * .3], [4 + r() * 4, 50.7 + r() * .2], [6 + r() * 4, 51.7 + r() * .3], [5 + r() * 4, 49.6 + r() * .2]].map(([n, p]) => [round(n), p]), ok: () => true });
  const NONE_WHY = 'The highs and lows turn at a new place each time, and no two lines hold them.';
  // The trade: where to get in, where to get out if wrong, and where to take profit. up picks a side for a pattern with no direction of its own.
  // Shapes: in at the close that completes them. Candles: in when price leaves the pattern, and out at twice the risk.
  const MINR = 1.5;
  function plan(g, up = true) {
    const s = g.d || (up ? 1 : -1), own = candle(g.id), entry = own ? c2(s > 0 ? g.hi + .02 : g.lo - .02) : g.c[g.hit].c, stop = own ? c2(s > 0 ? g.lo - .04 : g.hi + .04) : g.stop, risk = abs(entry - stop), target = own ? c2(entry + s * 2 * risk) : g.target;
    return { s, entry, stop, target, ratio: abs(target - entry) / risk, better: c2((target + MINR * stop) / (1 + MINR)) }; // better = the price at which it pays 1.5 times the risk
  }
  // What came next, up to the moment the trade ends: at the target or at the stop. Without a direction of its own, works means up.
  function after(g, works, q) {
    const pl = plan(g, works), { s, entry, stop, target } = pl, p = g.c.at(-1).c, R = eng.rng(q), w = .14, good = works || !g.d, go = target - p, poke = candle(g.id) ? entry + s * .06 : p + s * min(.2, abs(go) * .4);
    const lim = (a, b) => ({ min: min(a, b), max: max(a, b) }), n = 7 + Math.floor(R() * 4), back = candle(g.id) ? p : p - s * min(.1, abs(p - stop) * .3);
    const seg = good ? [{ n: 4, to: p + go * .45, w, ...lim(back, target) }, { n: 3, to: p + go * .25, w, v: .7, ...lim(back, target) }, { n, to: target, w, ...lim(back, target) }] : [{ n: 3, to: poke, w, v: .6, ...lim(poke, back) }, { n: n + 2, to: stop - s * .3, w, v: 1.3, ...lim(poke, stop - s * .3) }];
    const c = eng.build(p, seg, q).c; let inside = !candle(g.id);
    const end = c.findIndex(x => { inside ||= s > 0 ? x.h >= entry : x.l <= entry; return inside && (s > 0 ? x.h >= target || x.l <= stop : x.l <= target || x.h >= stop); });
    return { c: c.slice(0, end + 1), plan: pl, won: end >= 0 && (s > 0 ? c[end].h >= target : c[end].l <= target) };
  }
  // The main turning points, found from the closes: a turn counts once price has come back by a fifth of the chart's height, or by the amount given
  function turns(c, by) {
    const y = c.map(x => x.c), t = by || .2 * (max(...y) - min(...y)), out = []; let hi = 0, lo = 0, dir = 0;
    y.forEach((v, i) => {
      if (v > y[hi]) hi = i; if (v < y[lo]) lo = i;
      if (dir >= 0 && y[hi] - v > t) { out.push([hi, c[hi].h, 1]); dir = -1; lo = i; }
      else if (dir <= 0 && v - y[lo] > t) { out.push([lo, c[lo].l, 0]); dir = 1; hi = i; }
    });
    return out;
  }
  // "level, up, down" for each side
  function steps(c) {
    const t = turns(c), tol = .1 * (max(...c.map(x => x.h)) - min(...c.map(x => x.l))), of = k => t.filter(x => x[2] === k).map(x => x[1]), w = a => a.slice(1).map((v, i) => near(v, a[i], tol) ? 'level' : v > a[i] ? 'up' : 'down');
    return { highs: w(of(1)), lows: w(of(0)) };
  }
  const near = (a, b, t) => abs(a - b) <= t;
  const ids = Object.keys(SHAPES), VAGUE = ids.filter(k => !candle(k) && SHAPES[k].g !== 'fib' && SHAPES[k].g !== 'gap'), NEAR = VAGUE.filter(k => SHAPES[k].x.none);
  const pick = a => a[Math.floor(Math.random() * a.length)], some = () => 1 + Math.floor(Math.random() * 1e6), half = () => Math.random() < .5;
  const other = (id, flip, pool) => R.shuffle(pool.filter(k => !twin(k, id) && candle(k) === candle(id))).slice(0, 3).map(k => name(k, SHAPES[k].solo ? false : half()));
  // Name it. The wrong answers are never close relatives, because a messy chart can honestly be read as either.
  function naming(id, m = 0) { const g = make(id, some(), { m, flip: half() }), n = name(id, g.flip); return { g, q: candle(id) ? 'What do the marked candles make?' : 'Which pattern is this?', a: [n, ...other(id, g.flip, ids)], c: 0, why: say(SHAPES[id].look, g.flip) }; }
  // Is it one? Real ones run from clear to vague. The others are near misses, or a different pattern.
  function isIt(id, flip, yes, m) {
    if (yes) { const g = make(id, some(), { m, flip }); return { g, c: 0, why: say(SHAPES[id].keep, flip) }; }
    const rest = ids.filter(k => !twin(k, id) && SHAPES[k].g === SHAPES[id].g && !SHAPES[k].solo), k = half() && rest.length && pick(rest);
    if (k) { const f = half(), g = make(k, some(), { m: min(m, 1), flip: f }); return { g, c: 1, why: `This one is called ${name(k, f)}. ${say(SHAPES[k].look, f)}` }; }
    return { g: make(id, some(), { m: min(m, 1), flip, miss: true }), c: 1, why: say(SHAPES[id].x.why, flip) };
  }
  // A messy chart that may hold nothing at all. About four in ten do not.
  function vague() {
    const roll = Math.random(), none = 'No clear pattern';
    if (roll < .2) { const g = make('none', some(), { m: 1, flip: half() }); return { g, id: 'none', a: [none, ...R.shuffle(VAGUE.filter(k => !['broadening', 'diamond', 'rounding', 'vturn', 'deadcat'].includes(k))).slice(0, 3).map(k => name(k, half()))], c: 0, why: NONE_WHY }; }
    if (roll < .4) { const id = pick(NEAR), flip = half(), g = make(id, some(), { m: 1, flip, miss: true }); return { g, id: 'none', a: [none, name(id, flip), ...other(id, flip, VAGUE).slice(0, 2)], c: 0, why: `It hints at one: ${name(id, flip)}. ${say(SHAPES[id].x.why, flip)}` }; }
    const id = pick(VAGUE), g = make(id, some(), { m: 2, flip: half() }); return { g, id, a: [name(id, g.flip), none, ...other(id, g.flip, VAGUE).slice(0, 2)], c: 0, why: say(SHAPES[id].keep, g.flip) };
  }
  return { ids, VAGUE, NEAR, say, name, twin, candle, make, after, turns, steps, naming, isIt, vague, fits, plan, MINR };
})();
if (typeof module !== 'undefined') module.exports = { P, SHAPES };
