const eng = typeof E === 'undefined' ? require('./engine.js') : E;
const ICT_CH = typeof CH === 'undefined' ? require('./ict.js').CH : CH;
// The ICT labs reuse the example charts upside down with new noise, so the lesson does not give the answer away.
const mirror = (ch, seed, tags) => ({ ...ICT_CH[ch], seed, flip: true, segs: ICT_CH[ch].segs.map(s => s.tag ? { ...s, tag: tags[s.tag] || s.tag } : s) });
// Chart-lab scenarios opened by "Try It on the Chart". `hit` names the tagged candle that answers the task.
const SCENARIOS = {
  anatomy: { t: 'Find the biggest seller win', tools: [], start: 50, seed: 4,
    segs: [{ n: 14, to: 51 }, { n: 8, to: 50.6 }, { k: [[50.6, 50.68, 49.3, 49.4, 2]], tag: 'hit' }, { n: 9, to: 49.9 }, { n: 12, to: 51 }],
    task: 'Tap the candle with the longest body that closed lower than it opened.', ok: 'Yes. It opened near its high and closed near its low, so sellers controlled nearly the whole five minutes.', no: 'Not that one. Ignore the thin wicks and compare only the thick bodies. You want a coral one.' },
  rejection: { t: 'Find the rejection', tools: ['volume', 'levels'], start: 48.4, seed: 9, levels: [[51, 'Resistance']],
    segs: [{ n: 14, to: 50.8, max: 50.95 }, { n: 9, to: 49.7 }, { n: 8, to: 50.7, max: 50.9 }, { k: [[50.7, 51.45, 50.55, 50.6, 2.6]], tag: 'hit' }, { n: 13, to: 49, v: 1.2, max: 50.8 }],
    task: 'Tap the candle where buyers tried to break the ceiling and failed.', ok: 'Yes. It traded well above 51 and closed back below it on heavy volume. That long upper wick is the record of buyers failing.', no: 'Look at the resistance line. Which candle traded above it but closed below it?' },
  sweep: { t: 'Find the liquidity sweep', tools: ['volume', 'levels'], start: 52, seed: 12, levels: [[50, 'Support']],
    segs: [{ n: 9, to: 50.15, min: 50.05 }, { n: 8, to: 51.3 }, { n: 8, to: 50.15, min: 50.05 }, { n: 5, to: 50.8 }, { n: 5, to: 50.2, min: 50.05 }, { k: [[50.2, 50.42, 49.35, 50.36, 2.8]], tag: 'hit' }, { n: 13, to: 52, v: 1.3, min: 50.1 }],
    task: 'Tap the candle that ran the stops below support and came straight back.', ok: 'Yes. Price dropped through 50, where many stop orders sat, and closed back above it in the same candle.', no: 'You want one candle that goes below the support line and still closes above it.' },
  context: { t: 'Same shape, different meaning', tools: ['volume', 'levels'], start: 50, seed: 21, levels: [[49, 'Support']],
    segs: [{ n: 6, to: 49.15, min: 49.05 }, { n: 10, to: 51.3, max: 51.6 }, { k: [[51.3, 51.45, 50.6, 51.42, .4]], tag: 'decoy' }, { n: 9, to: 51.1, v: .5, min: 50.8, max: 51.6 }, { n: 10, to: 49.2, min: 49.05 }, { k: [[49.2, 49.37, 48.5, 49.34, 2.8]], tag: 'hit' }, { n: 11, to: 51.2, v: 1.4, min: 49.1 }],
    task: 'Two candles here share the hammer shape. Tap the one that deserves attention.', ok: 'Yes. This one came after a fall, at a level that had held before, on heavy volume. The other appeared mid-air on thin volume.', no: 'Compare the volume bars, and check which candle is sitting at a level.', decoy: 'That is the hammer shape, but it formed in the middle of nowhere on very low volume. Find its twin.' },
  singles: { t: 'Find the shooting star', tools: ['volume'], start: 48, seed: 31,
    segs: [{ n: 9, to: 49.2 }, { k: [[49.2, 49.45, 48.95, 49.21, .7]], tag: 'decoy' }, { n: 13, to: 51.4, max: 51.5 }, { k: [[51.4, 52.3, 51.2, 51.22, 2.3]], tag: 'hit' }, { n: 13, to: 49.9, v: 1.2, max: 51.4 }],
    task: 'Tap the shooting star at the end of the rise.', ok: 'Yes. A small body near the low with a long upper wick, right after a climb.', no: 'Look near the peak for a small body with one long wick pointing up.', decoy: 'That is a doji: the open and close nearly match. A shooting star has one long upper wick and comes after a rise.' },
  engulf: { t: 'Find the engulfing candle', tools: ['volume', 'levels'], start: 50.6, seed: 1, levels: [[48, 'Support']],
    segs: [{ n: 7, to: 48.15, min: 48.05 }, { n: 8, to: 50, max: 50.3 }, { n: 9, to: 48.5, min: 48.2 }, { k: [[48.5, 48.56, 48.12, 48.2, .8], [48.18, 49.05, 48.05, 49, 2.5]], tag: 'hit' }, { n: 12, to: 50.7, v: 1.3, min: 48.7 }],
    task: 'Tap the candle whose body swallows the body before it at support.', ok: 'Yes. Buyers reversed the whole previous candle in one go, at support, on more than twice the volume.', no: 'Find a small coral body near support followed at once by a larger blue one. Tap the blue one.' },
  structure: { t: 'Find the break in structure', tools: ['levels'], start: 48, seed: 52, levels: [[51, 'Last higher low']],
    segs: [{ n: 7, to: 50 }, { n: 5, to: 49.2 }, { n: 7, to: 51.2 }, { n: 5, to: 50.2 }, { n: 7, to: 52.3 }, { n: 5, to: 51.15, min: 51.05 }, { n: 4, to: 51.75, min: 51.05, max: 51.9 }, { n: 3, to: 51.2, min: 51.05 }, { k: [[51.2, 51.25, 50.45, 50.5, 2]], tag: 'hit' }, { n: 8, to: 49.8, max: 50.9 }],
    task: 'The trend made higher highs and higher lows. Tap the first candle that closed below the last higher low.', ok: 'Yes. Price had already made a lower high. Closing below 51 broke the pattern of higher lows, so the uptrend was no longer intact.', no: 'Follow the dashed line to the right. Which candle is the first to close underneath it after the trend?' },
  flag: { t: 'Find the flag breakout', tools: ['volume'], start: 48, seed: 63,
    segs: [{ n: 13, to: 48.4, v: .7, min: 47.7, max: 48.7 }, { n: 6, to: 51, v: 2.2, max: 51.05 }, { n: 10, to: 50.35, v: .45, w: .1, min: 50.1, max: 50.95 }, { k: [[50.35, 51.35, 50.3, 51.3, 2.7]], tag: 'hit' }, { n: 11, to: 53, v: 1.4, min: 51 }],
    task: 'Tap the candle that broke out of the quiet drift.', ok: 'Yes. Volume dried up during the drift, then returned as price closed beyond the flag.', no: 'Find the steep climb, then the quiet downward drift. The answer is the first big candle after it.' },
  vwap: { t: 'Find the VWAP reclaim', tools: ['volume', 'vwap'], start: 51, seed: 71,
    segs: [{ n: 10, to: 49, v: 1.6 }, { n: 16, to: 49.2, v: .6, min: 48.7, max: 49.45 }, { k: [[49.2, 50.35, 49.15, 50.3, 3]], tag: 'hit' }, { n: 14, to: 51.6, v: 1.2, min: 50 }],
    task: 'Price spent the morning below VWAP. Tap the candle that took it back.', ok: 'Yes. It crossed from below to above the average price paid today, with the heaviest volume in a while.', no: 'Follow the violet VWAP line. Which candle starts below it and closes above it on a tall volume bar?' },
  average: { t: 'Find the pullback to the average', tools: ['volume', 'ema'], start: 47, seed: 83,
    segs: [{ n: 28, to: 51.4, v: 1.1 }, { n: 5, to: 50.62, v: .6, w: .08, min: 50.55 }, { k: [[50.62, 50.95, 50.28, 50.9, 1.8]], tag: 'hit' }, { n: 13, to: 52.6, v: 1.2, min: 50.8 }],
    task: 'In this uptrend, tap the candle that dipped to the EMA line and was bought.', ok: 'Yes. The dip touched the 20-candle average and closed back above it. The average did not cause the bounce. It showed that the trend was still in place.', no: 'Follow the yellow EMA line. Which candle’s lower wick reaches it after the first long climb?' },
  divergence: { t: 'Price fell, momentum did not', tools: ['rsi'], start: 52, seed: 97,
    segs: [{ n: 16, to: 51.8 }, { n: 7, to: 49.2, v: 1.8, w: .08 }, { k: [[49.2, 49.25, 48.9, 49, 2]], tag: 'decoy' }, { n: 7, to: 50.1 }, { n: 11, to: 48.95, v: .8, w: .12, min: 48.9 }, { k: [[48.95, 49, 48.55, 48.75, 1]], tag: 'hit' }, { n: 9, to: 50.2 }],
    task: 'Tap the candle that set a new low in price while RSI stayed higher than at the first low.', ok: 'Yes. This is called divergence. The second push down had less force. It is a hint that selling is tiring, not a signal to buy.', no: 'There are two dips. Find the lowest price on the chart, then compare RSI below each dip.', decoy: 'That is the first low, where RSI was at its weakest. Find the later, lower low.' },
  absorption: { t: 'Find the absorption', tools: ['volume', 'levels'], start: 51, seed: 105, levels: [[49, 'Support']],
    segs: [{ n: 7, to: 49.2, min: 49.05 }, { n: 8, to: 50.6 }, { n: 10, to: 49.2, v: 1.1, min: 49.1 }, { k: [[49.2, 49.34, 49, 49.22, 4.6]], tag: 'hit' }, { n: 14, to: 51, v: 1.2, min: 49.1 }],
    task: 'Tap the candle where a very large number of shares traded but price barely moved.', ok: 'Yes. Someone kept buying everything sellers offered. On the order book this looks like a bid that keeps refilling.', no: 'Start from the volume bars this time. Find the tallest, then look at the candle above it.' },
  frames: { t: 'Trade the small chart with the big one', tools: ['volume', 'levels'], start: 52.6, seed: 40, levels: [[51, 'Last small high'], [50, 'Support on the 30-minute chart']],
    segs: [{ n: 9, to: 51.6 }, { n: 5, to: 52, max: 52.2 }, { n: 10, to: 50.15, min: 50.05 }, { k: [[50.15, 50.3, 49.9, 50.25, 1.6]], tag: 'touch' }, { n: 5, to: 50.8, max: 50.95, min: 50.1 }, { n: 4, to: 50.45, min: 50.2, max: 50.9 }, { k: [[50.45, 51.35, 50.4, 51.25, 2.4]], tag: 'hit' }, { n: 16, to: 53.2, min: 51.05 }],
    task: 'The 30-minute trend is up, and its support is at 50. On this 5-minute chart, tap the first candle that closed back above the small high after price touched that support.', ok: 'Yes. The big chart said where to look and which way. The small chart said when: the first close above the last small high.', no: 'First find where price touched 50. Then look for the first close above the line at 51 after that.' },
  news: { t: 'Find the jump past the stop', tools: ['volume', 'levels'], start: 51, seed: 52, levels: [[49.5, 'Your stop']],
    segs: [{ n: 12, to: 50.4, min: 49.9 }, { n: 12, to: 50.9, min: 49.9 }, { n: 8, to: 50.2, min: 49.8, v: .6 }, { k: [[47.9, 48.2, 47.1, 47.4, 4]], tag: 'hit' }, { n: 8, to: 48.3, v: 1.8, max: 49 }, { n: 12, to: 47.6, max: 49 }],
    task: 'You own this stock with a stop at 49.50. News comes out. Tap the candle where your stop finally filled.', ok: 'Yes. Price opened at 47.90, so the stop sold there. You planned to lose about $0.70 a share and lost about $2.30. A stop cannot fill at a price nobody traded.', no: 'Look for the first candle that trades below 49.50, and see where it opened.' },
  overload: { t: 'Clear the clutter', tools: ['ema', 'sma', 'boll', 'rsi', 'macd'], start: 48, seed: 118, levels: [[50, 'Old ceiling, now support']], goal: 'balanced',
    segs: [{ n: 12, to: 49.8, max: 50 }, { n: 8, to: 49, min: 48.8 }, { n: 8, to: 49.9, max: 50 }, { n: 6, to: 51.4, v: 2.4 }, { n: 9, to: 50.1, v: .6, min: 50 }, { n: 12, to: 52, v: 1.3, min: 50 }],
    task: 'Turn tools off and on until the Tool Overload Check says your chart is balanced.', ok: 'Balanced. You can now see price, how many people took part, and where it is happening. That covers most decisions.' },
  margin: { t: 'Watch the cushion disappear', tools: ['levels'], start: 40, seed: 126, levels: [[36.67, 'Cushion reaches zero']], margin: { equity: 5000, shares: 400, entry: 40 },
    segs: [{ n: 9, to: 40.7 }, { n: 12, to: 38.6, min: 37.6 }, { n: 7, to: 39.2 }, { n: 10, to: 37.3, min: 37 }, { k: [[37.3, 37.4, 36.2, 36.35, 2.2]], tag: 'hit' }, { n: 8, to: 35.9, max: 36.6 }],
    task: 'You have $5,000 and hold 400 shares bought at $40. Move across the chart to see your margin excess. Tap the first candle that closes with none left.', ok: 'Yes. At $36.35 the account no longer covers the 25% requirement. Price fell about 9%, and the account lost about 29%.', no: 'Read “Margin excess” in the tooltip. Find the first candle where it is negative.' },
  pools: { t: 'Which side was swept?', tools: ['volume', 'levels'], start: 50.5, seed: 151, levels: [[52, 'Equal highs'], [50, 'Equal lows']],
    segs: [{ n: 6, to: 51.85, max: 52 }, { n: 6, to: 50.15, min: 50 }, { n: 6, to: 51.85, max: 52 }, { n: 6, to: 50.15, min: 50 }, { n: 3, to: 50.2, min: 50.05 }, { k: [[50.2, 50.4, 49.45, 50.3, 2.4]], tag: 'decoy' }, { n: 10, to: 51.85, min: 50.15, max: 52 }, { k: [[51.85, 52.6, 51.7, 51.75, 2.6]], tag: 'hit' }, { n: 12, to: 50.6, max: 51.95 }],
    task: 'Both sides get swept on this chart. Tap the candle that swept the buy-side liquidity.', ok: 'Yes. Buy-side liquidity sits above the equal highs. This candle traded through 52, set off those orders and closed back below.', no: 'Buy-side liquidity is above highs. Which candle pokes over the upper line and closes back under it?', decoy: 'That one swept the sell-side, below the equal lows. Buy-side is the other pool.' },
  shift: { ...mirror('story', 162, { disp: 'hit', cisd: 'decoy' }), t: 'Find the market structure shift', tools: ['volume', 'levels'], levels: [[48.8, 'Last swing low']],
    task: 'Price swept the highs and turned. Tap the first candle after that sweep to close below the last swing low.', ok: 'Yes. A large, fast candle closed below 48.80. That is a market structure shift, with displacement.', no: 'Find the wick that pokes above everything on the left. After it, which candle closes under the dashed line first?', decoy: 'Close. That is the change in state of delivery, one step earlier. It has not closed below the swing low yet.' },
  profile: { t: 'Find the return to the busiest price', tools: ['volume', 'profile'], start: 49.8, seed: 7,
    segs: [{ n: 26, to: 50.1, v: 1.5, w: .22, min: 49.4, max: 50.7 }, { n: 5, to: 52.3, v: .7, w: .1 }, { n: 12, to: 52.6, v: .5, min: 52.1, max: 53 }, { k: [[52.6, 52.65, 51.35, 51.45, .8]], tag: 'decoy' }, { n: 4, to: 50.8, v: .6, w: .08, min: 50.7 }, { k: [[50.8, 50.85, 49.75, 50.3, 1.4]], tag: 'hit' }, { n: 9, to: 51.2, v: .6, min: 50.25 }],
    task: 'Price left the busy area, rose, and later fell back. Tap the first candle that came back and touched the point of control, the dotted line.', ok: 'Yes. More shares changed hands around this price than anywhere else on the chart, so traders watch how price behaves when it returns. It bounced this time. It can also go straight through.', no: 'Follow the dotted line to the right, past the high. Which candle reaches down to it first?', decoy: 'That candle starts the fall, but it is still far above the dotted line.' },
  phases: { t: 'Find the false move', tools: ['volume', 'levels'], start: 47.6, seed: 23, levels: [[51, 'Range high'], [49.6, 'Range low']],
    segs: [{ n: 12, to: 50.7, v: 1.2, max: 50.9 }, { n: 7, to: 49.85, v: .7, min: 49.7 }, { n: 7, to: 50.75, v: .6, max: 50.9, min: 49.7 }, { n: 7, to: 49.9, v: .6, min: 49.7, max: 50.9 }, { n: 5, to: 50.7, v: .6, max: 50.9, min: 49.7 }, { k: [[50.7, 51.6, 50.55, 50.65, 2.4]], tag: 'hit' }, { n: 5, to: 49.85, v: 1, max: 50.8, min: 49.7 }, { k: [[49.85, 49.9, 49.05, 49.1, 2.2]], tag: 'decoy' }, { n: 9, to: 47.8, v: 1.3, max: 49.5 }],
    task: 'Price rose, then moved sideways between 49.60 and 51. Tap the candle that made the false move out of the range.', ok: 'Yes. It pushed above the range, could not stay there, and closed back inside. The real move then went down. Traders who tell this story call it an upthrust, and the whole range distribution.', no: 'Look at the edges of the range. Which candle went outside and still closed inside?', decoy: 'That is the real move. It closed outside the range and price kept going. The false one came earlier, on the other side.' },
  gap: { t: 'Find the fair value gap', tools: ['volume'], start: 48.3, seed: 353,
    segs: [{ n: 7, to: 48.4, max: 48.7, min: 48 }, { k: [[48.4, 48.75, 48.35, 48.5]] }, { k: [[48.5, 49.6, 48.45, 49.5, 2.4]], tag: 'decoy' }, { k: [[49.5, 49.55, 48.7, 48.9, 1.4]] }, { n: 8, to: 49.2, min: 48.7, max: 49.45 }, { k: [[49.2, 49.45, 49.1, 49.4]] }, { k: [[49.4, 50.7, 49.38, 50.6, 2.8]], tag: 'hit' }, { k: [[50.6, 50.9, 49.95, 50.8]] }, { n: 5, to: 51.2, min: 50.4 }, { n: 5, to: 50.1, min: 49.85 }, { n: 10, to: 52, min: 49.9 }],
    task: 'Two candles here are large. Only one leaves a gap between the wicks on either side of it. Tap that large candle.', ok: 'Yes. The candle before it reached 49.45 and the candle after it only dipped to 49.95. The space between is the fair value gap.', no: 'Start with the two biggest blue candles. Then compare the high of the candle before with the low of the candle after.', decoy: 'It is large, but the next candle fell back over the same prices. The wicks overlap, so there is no gap.' },
  block: { ...mirror('story', 184, { sweep: 'hit', disp: 'decoy' }), t: 'Find the order block', tools: ['volume'],
    task: 'Price swept the highs and then fell hard. Tap the order block: the last up candle before the fall.', ok: 'Yes. It is the last candle against the move before the strong fall. ICT traders mark its whole range and watch for price to return.', no: 'Find the big coral candle that starts the fall. Step back until you reach the last blue candle.', decoy: 'That is the displacement, the strong move itself. The order block comes just before it.' },
  ote: { ...mirror('range', 195, { ote: 'hit', shallow: 'decoy' }), t: 'Find the optimal trade entry', tools: ['levels'], levels: [[51, 'Range high'], [49, 'Equilibrium'], [47, 'Range low']],
    task: 'Price fell from 51 to 47, then pulled back up. The OTE area is 62% to 79% of that fall: 49.48 to 50.16. Tap the candle whose wick reached it.', ok: 'Yes. It rallied into the upper half, called premium, and gave back about 72% of the fall before sellers returned.', no: 'You want the highest point reached after the low at 47. It should be above the equilibrium line.', decoy: 'That bounce stopped below equilibrium. It gave back only about a third of the fall, so it was still in discount.' },
  judas: { ...mirror('day', 206, { judas: 'hit', drive: 'decoy' }), t: 'Find the Judas swing', tools: ['volume', 'levels'], levels: [[49.9, 'High of the quiet range']],
    task: 'This is one full day in 15-minute candles, from 6 PM to 5 PM New York time. Tap the candle at the peak of the Judas swing.', ok: 'Yes. Around 3 AM, price pushed above the quiet range and trapped early buyers. The day then fell. While it was happening, nobody could be sure it was false.', no: 'Look at the London hours, 2 to 5 AM. Which candle makes the highest point above the dashed line?', decoy: 'That is the real move, during the 10 AM Silver Bullet hour. The Judas swing is the false move before it.' },
};
// Is there exactly one defensible answer? Used by test.js, and live when the daily review draws a fresh version.
const only = (c, h, f) => c.every((y, i) => (i === h) === !!f(y, i));
const CHECK = {
  anatomy: (c, t) => c.every((y, i) => i === t.hit || y.o - y.c < c[t.hit].o - c[t.hit].c),
  rejection: (c, t, L) => only(c, t.hit, y => y.h > L) && c[t.hit].c < L,
  sweep: (c, t, L) => only(c, t.hit, y => y.l < L) && c[t.hit].c > L,
  context: (c, t) => eng.read(c[t.hit]).key === 'hammer' && eng.read(c[t.decoy]).key === 'hammer' && c.every((y, i) => i === t.hit || i === t.decoy || eng.read(y).key !== 'hammer' || y.v < c[t.hit].v / 1.5),
  singles: (c, t) => eng.read(c[t.hit]).key === 'star' && eng.read(c[t.decoy]).key === 'doji' && Math.max(...c.map(y => y.h)) === c[t.hit].h,
  engulf: (c, t) => only(c, t.hit, (y, i) => i && y.l < 48.6 && c[i - 1].c < c[i - 1].o && y.o <= c[i - 1].c && y.c > c[i - 1].o),
  structure: (c, t, L) => { const top = c.reduce((m, y, i) => y.h > c[m].h ? i : m, 0); return top < t.hit && c[t.hit].c < L && c.slice(top, t.hit).every(y => y.c > L); },
  flag: (c, t) => c.slice(0, t.hit).every(y => y.h < c[t.hit].c) && c[t.hit].v > 1.5 * Math.max(...c.slice(t.hit - 6, t.hit).map(y => y.v)),
  vwap: (c, t) => { const v = eng.vwap(c); return only(c, t.hit, (y, i) => i > 2 && c[i - 1].c < v[i - 1] && y.c > v[i]) && c.slice(t.hit).every((y, i) => y.c > v[i + t.hit]); },
  average: (c, t) => { const e = eng.ema(eng.closes(c), 20); return c.every((y, i) => i === t.hit ? y.l <= e[i] && y.c > e[i] : e[i] === null || y.l > e[i]); },
  divergence: (c, t) => { const r = eng.rsi(eng.closes(c)); return c[t.hit].l === Math.min(...c.map(y => y.l)) && r[t.hit] > r[t.decoy] + 5 && r[t.decoy] < 35; },
  frames: (c, t, L) => { const touch = c.findIndex(y => y.l <= 50); return touch === t.touch && t.hit === c.findIndex((y, i) => i > touch && y.c > L); },
  news: (c, t, L) => c.findIndex(y => y.l < L) === t.hit && c[t.hit].o < L - 1 && c[t.hit - 1].c > L,
  profile: (c, t) => { const { poc } = eng.profile(c), top = c.reduce((m, y, i) => y.h > c[m].h ? i : m, 0); return poc < 50.7 && top < t.decoy && c[t.decoy].l > poc + .5 && c.findIndex((y, i) => i > top && y.l <= poc) === t.hit && c[t.hit].c > poc; },
  phases: (c, t, L) => only(c, t.hit, y => y.h > L) && c[t.hit].c < L && c.findIndex((y, i) => i > 11 && y.c < 49.6) === t.decoy && t.decoy > t.hit && c.slice(t.decoy).every(y => y.c < 49.6),
  absorption: (c, t) => c.every((y, i) => i === t.hit || y.v < c[t.hit].v / 2) && eng.read(c[t.hit]).pct < .15,
  // The ICT labs are mirrored, so "up" in the lesson is "down" here.
  pools: (c, t) => only(c, t.hit, y => y.h > 52) && only(c, t.decoy, y => y.l < 50) && c[t.hit].c < 52 && c[t.decoy].c > 50,
  shift: (c, t, L) => { const top = c.reduce((m, y, i) => y.h > c[m].h ? i : m, 0); return c.findIndex((y, i) => i > top && y.c < L) === t.hit && c[t.decoy].c > L && top < t.decoy && t.decoy < t.hit; },
  gap: (c, t) => { const g = i => c[i + 1].l - c[i - 1].h; return g(t.hit) > .4 && g(t.decoy) <= 0 && c.slice(1, -1).every((y, i) => i + 1 === t.hit || g(i + 1) < .2); },
  block: (c, t) => c[t.hit].c > c[t.hit].o && t.decoy > t.hit && c.slice(t.hit + 1, t.decoy + 1).every(y => y.c < y.o),
  ote: (c, t) => { const lo = c.findIndex(y => y.l === 47), x = c[t.hit]; return c.every((y, i) => i <= lo || i === t.hit || y.h < 49.48) && x.h >= 49.48 && x.h <= 50.16 && c[t.decoy].h < 49 && Math.max(...c.map(y => y.h)) === 51; },
  judas: (c, t, L) => c.length === 92 && t.hit === 36 && c[36].h === Math.max(...c.map(y => y.h)) && c[36].h > L && c.slice(0, 34).every(y => y.h <= L),
};
// A new version of a lab: different noise and different spacing, so the answer moves. Clock-based days keep their spacing.
function fresh(k, seed) {
  const s = SCENARIOS[k];
  for (let i = 0; i < 500; i++) {
    const q = seed + i * 7919, r = eng.rng(q), segs = s.t0 ? s.segs : s.segs.map(g => g.n > 3 ? { ...g, n: g.n + Math.floor(r() * 5) - 2 } : g), d = eng.build(s.start, segs, q, s.flip);
    if (CHECK[k](d.c, d.tags, s.levels?.[0][0])) return { ...d, tries: i + 1 };
  }
  return { ...eng.build(s.start, s.segs, s.seed, s.flip), tries: 0 };
}
if (typeof module !== 'undefined') module.exports = { SCENARIOS, CHECK, fresh };
