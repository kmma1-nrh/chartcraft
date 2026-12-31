// ICT ("Inner Circle Trader") vocabulary: example charts, one drawing per term, and the module 6 lessons.
// Chart definitions are written for a rising market. `flip` mirrors them for the practice labs.
const CH = {
  map: { start: 51, seed: 5, segs: [{ n: 6, to: 51.9, max: 52 }, { n: 7, to: 50.1, min: 50, max: 52 }, { n: 7, to: 51.9, max: 52 }, { n: 7, to: 50.1, min: 50, max: 52 }, { n: 4, to: 50.6, min: 50.05 }, { n: 3, to: 50.2, min: 50.05 }, { k: [[50.2, 50.4, 49.45, 50.3, 2.6]], tag: 'sweep' }, { n: 13, to: 51.9, v: 1.3, min: 50.15, max: 52 }, { k: [[51.9, 52.6, 51.85, 52.5, 2]], tag: 'draw' }, { n: 5, to: 52.8, min: 52.2 }] },
  story: { start: 51.7, seed: 8, segs: [{ n: 7, to: 50.2, min: 50.05 }, { k: [[50.2, 50.35, 50.02, 50.25]], tag: 'low' }, { n: 7, to: 51, max: 51.1, min: 50.1 }, { k: [[51, 51.2, 50.9, 50.95]], tag: 'high' }, { n: 5, to: 50.55, min: 50.4, max: 51 },
    { k: [[50.55, 50.72, 50.5, 50.65]] }, { k: [[50.65, 50.68, 50.35, 50.4]], tag: 'run' }, { k: [[50.4, 50.42, 50.1, 50.15], [50.15, 50.2, 49.4, 50.1, 2.6]], tag: 'sweep' }, { k: [[50.1, 50.85, 50.08, 50.8, 1.8]], tag: 'cisd' }, { k: [[50.8, 51.75, 50.78, 51.7, 3.4]], tag: 'disp' }, { k: [[51.7, 52, 51.2, 51.9, 1.9]] },
    { n: 4, to: 52.3, max: 52.38, min: 51.6 }, { k: [[52.3, 52.4, 52.1, 52.15]], tag: 'top' }, { n: 5, to: 51.35, min: 51.25, max: 52.35, v: .6, w: .08 }, { k: [[51.35, 51.42, 50.95, 51.38, 1.2]], tag: 'fill' }, { n: 7, to: 52.2, min: 51.25, max: 52.35 }, { k: [[52.2, 52.9, 52.15, 52.85, 2.2]], tag: 'bos' }, { n: 5, to: 53.1, min: 52.5 }] },
  range: { start: 49.6, seed: 3, segs: [{ n: 5, to: 49.2, min: 49.1 }, { k: [[49.2, 49.3, 49, 49.25]], tag: 'lo' }, { n: 15, to: 52.8, max: 52.9, min: 49.1, v: 1.3 }, { k: [[52.8, 53, 52.6, 52.7]], tag: 'hi' }, { n: 4, to: 51.9, min: 51.7, max: 52.9 }, { k: [[51.9, 52.05, 51.65, 52, .9]], tag: 'shallow' }, { n: 4, to: 52.3, max: 52.8, min: 51.7 }, { n: 9, to: 50.75, min: 50.6, max: 52.6, v: .7 }, { k: [[50.75, 50.8, 50.1, 50.7, 1.6]], tag: 'ote' }, { n: 15, to: 53.2, min: 50.6, v: 1.3 }] },
  ifvg: { start: 49.4, seed: 4, segs: [{ n: 7, to: 49.7, max: 49.85 }, { k: [[49.7, 49.9, 49.65, 49.85]] }, { k: [[49.85, 50.9, 49.82, 50.85, 2.6]], tag: 'gap' }, { k: [[50.85, 51.1, 50.3, 51]] }, { n: 6, to: 51.4, max: 51.5, min: 50.6 }, { n: 5, to: 50.6, min: 50.45 }, { k: [[50.6, 50.62, 49.6, 49.65, 2.8]], tag: 'inv' }, { n: 3, to: 49.4, max: 49.8 }, { k: [[49.4, 50.1, 49.35, 49.5, 1.3]], tag: 'retest' }, { n: 12, to: 48.2, max: 49.75 }] },
  bpr: { start: 51.6, seed: 6, segs: [{ n: 7, to: 51.4, min: 51.2 }, { k: [[51.4, 51.45, 51.1, 51.15]] }, { k: [[51.15, 51.17, 50, 50.05, 2.6]], tag: 'down' }, { k: [[50.05, 50.4, 49.7, 49.8]] }, { n: 4, to: 49.6, min: 49.3, max: 50.1 }, { k: [[49.6, 50.2, 49.55, 50.1]] }, { k: [[50.1, 51.4, 50.05, 51.3, 3]], tag: 'up' }, { k: [[51.3, 51.6, 50.8, 51.5]] }, { n: 4, to: 51.8, min: 51.3 }, { n: 4, to: 51, min: 50.9 }, { k: [[51, 51.05, 50.6, 51.02, 1.1]], tag: 'retest' }, { n: 11, to: 52.6, min: 50.9 }] },
  bb: { start: 51, seed: 7, segs: [{ n: 5, to: 50.2, min: 50.1 }, { k: [[50.2, 50.3, 50, 50.25]], tag: 'low' }, { n: 4, to: 50.7, max: 50.9, min: 50.1 }, { k: [[50.7, 51.1, 50.68, 51.05, 1.2]], tag: 'block' }, { n: 6, to: 50.1, min: 50.05, max: 51.08 }, { k: [[50.1, 50.2, 49.5, 50.15, 2.4]], tag: 'turn' }, { n: 4, to: 50.8, max: 51, min: 50.05 }, { k: [[50.8, 51.8, 50.78, 51.7, 2.8]], tag: 'break' }, { n: 3, to: 52 }, { n: 4, to: 51.2, min: 51.15 }, { k: [[51.2, 51.25, 50.9, 51.22, 1]], tag: 'retest' }, { n: 11, to: 52.9, min: 51.12 }] },
  mb: { start: 51, seed: 7, segs: [{ n: 5, to: 50.2, min: 50.1 }, { k: [[50.2, 50.3, 50, 50.25]], tag: 'low' }, { n: 4, to: 50.7, max: 50.9, min: 50.1 }, { k: [[50.7, 51.1, 50.68, 51.05, 1.2]], tag: 'block' }, { n: 6, to: 50.45, min: 50.35, max: 51.08 }, { k: [[50.45, 50.5, 50.25, 50.48, 1]], tag: 'turn' }, { n: 4, to: 50.8, max: 51, min: 50.35 }, { k: [[50.8, 51.8, 50.78, 51.7, 2.8]], tag: 'break' }, { n: 3, to: 52 }, { n: 4, to: 51.2, min: 51.15 }, { k: [[51.2, 51.25, 50.9, 51.22, 1]], tag: 'retest' }, { n: 11, to: 52.9, min: 51.12 }] },
  // One full day in 15-minute candles from 18:00 New York time, so slot 32 is 2:00 and slot 64 is 10:00.
  day: { start: 50.4, seed: 9, t0: 1080, step: 15, segs: [{ n: 8, to: 50.3, w: .06, v: .5, min: 50.12, max: 50.68 }, { n: 16, to: 50.4, min: 50.1, max: 50.7, w: .1, v: .5 }, { n: 8, to: 50.3, min: 50.1, max: 50.7, w: .1, v: .5 }, { n: 3, to: 50.2, min: 50.12, max: 50.68 }, { k: [[50.2, 50.22, 49.6, 49.7, 1.8]] }, { k: [[49.7, 49.75, 49.2, 49.65, 2.2]], tag: 'judas' }, { n: 7, to: 50.6, min: 49.5, v: 1.2 }, { n: 8, to: 50.9, max: 51.1, min: 50.4, v: .6 }, { n: 12, to: 51.1, max: 51.3, min: 50.7, v: .9 },
    { k: [[51.1, 51.3, 51.05, 51.25, 1.4]] }, { k: [[51.25, 52.1, 51.22, 52.05, 2.8]], tag: 'drive' }, { k: [[52.05, 52.3, 51.6, 52.25, 2], [52.25, 52.3, 51.45, 52.2, 1.6]], tag: 'entry' }, { n: 8, to: 53, v: 1.3, min: 51.9 }, { n: 10, to: 52.8, v: .6 }, { n: 6, to: 53, v: .9 }] },
  ndog: { start: 50, seed: 11, gap: 18, days: ['', ''], segs: [{ n: 18, to: 50.6, max: 50.7 }, { k: [[51, 51.15, 50.9, 51.05]], tag: 'open' }, { n: 9, to: 51.5, min: 50.85 }, { n: 7, to: 50.85, min: 50.75 }, { n: 11, to: 51.9, min: 50.7 }] },
  nwog: { start: 50, seed: 13, gap: 18, days: ['Fri ', 'Sun '], segs: [{ n: 18, to: 50.4, max: 50.5 }, { k: [[51.5, 51.6, 51.35, 51.4]], tag: 'open' }, { n: 9, to: 51.9, min: 51.3 }, { n: 9, to: 50.9, min: 50.8 }, { n: 11, to: 52, min: 50.7 }] },
  smtA: { start: 51, seed: 14, segs: [{ n: 8, to: 50.1, min: 50.05 }, { k: [[50.1, 50.2, 50, 50.15]], tag: 'one' }, { n: 7, to: 51, min: 50.1 }, { n: 7, to: 49.8, min: 49.7 }, { k: [[49.8, 49.88, 49.5, 49.85, 1.6]], tag: 'two' }, { n: 11, to: 51.5, min: 49.7 }] },
  smtB: { start: 51, seed: 14, segs: [{ n: 8, to: 50.1, min: 50.05 }, { k: [[50.1, 50.2, 50, 50.15]], tag: 'one' }, { n: 7, to: 51, min: 50.1 }, { n: 7, to: 50.5, min: 50.4 }, { k: [[50.5, 50.58, 50.3, 50.55, 1.6]], tag: 'two' }, { n: 11, to: 51.8, min: 50.4 }] },
};
const HI = [52, 'Equal highs'], LO = [50, 'Equal lows'], GAP = t => ({ a: t.disp - 1, lo: 50.85, hi: 51.2, t: 'Fair value gap' });
const band = (from, to, t, row = 0) => ({ a: ((from * 60 + 360) % 1440) / 15, b: ((to * 60 + 360) % 1440) / 15, t, row });

// k: glossary key, n: name, set: lesson, ch: chart, a: what to draw on it
const ICT = [
  { k: 'liq', n: 'Liquidity', set: 'pools', ch: 'map', d: 'In ICT, the orders that collect just past obvious highs and lows.', a: () => ({ zones: [{ lo: 52, hi: 52.35, t: 'Orders waiting here' }, { lo: 49.65, hi: 50, t: 'And here' }] }) },
  { k: 'bsl', n: 'Buy-side liquidity (BSL)', set: 'pools', ch: 'map', d: 'Buy orders waiting above a high, mostly stops of short sellers.', a: () => ({ zones: [{ lo: 52, hi: 52.35, t: 'Buy-side liquidity' }] }) },
  { k: 'ssl', n: 'Sell-side liquidity (SSL)', set: 'pools', ch: 'map', d: 'Sell orders waiting below a low, mostly stops of buyers.', a: () => ({ zones: [{ lo: 49.65, hi: 50, t: 'Sell-side liquidity' }] }) },
  { k: 'eqhl', n: 'Equal highs and lows (EQH/EQL)', set: 'pools', ch: 'map', d: 'Two or more highs, or lows, at nearly the same price. Many stops gather there.', a: () => ({ levels: [HI, LO] }) },
  { k: 'lsweep', n: 'Liquidity sweep', set: 'pools', ch: 'map', d: 'Price trades through a pool of stops, then closes back where it came from.', a: t => ({ levels: [LO], marks: [{ i: t.sweep, t: 'Sweep of the lows' }] }) },
  { k: 'dol', n: 'Draw on liquidity (DOL)', set: 'pools', ch: 'map', d: 'The place price seems most likely to head for next.', a: t => ({ levels: [HI], marks: [{ i: t.sweep, t: 'From here' }, { i: t.draw, t: 'Draw reached' }] }) },

  { k: 'displacement', n: 'Displacement', set: 'shift', ch: 'story', d: 'A sudden, strong move with large bodies and small wicks.', a: t => ({ marks: [{ i: t.disp, t: 'Displacement' }] }) },
  { k: 'cisd', n: 'Change in state of delivery (CISD)', set: 'shift', ch: 'story', d: 'The first close back past the open where the last run began. An early sign of a turn.', a: t => ({ levels: [[50.65, 'Open of the last run down']], marks: [{ i: t.run }, { i: t.cisd, t: 'Closes above it' }] }) },
  { k: 'mss', n: 'Market structure shift (MSS)', set: 'shift', ch: 'story', d: 'A strong close past the last swing point, against the old trend.', a: t => ({ levels: [[51.2, 'Last swing high']], marks: [{ i: t.disp, t: 'MSS' }] }) },
  { k: 'bos', n: 'Break of structure (BOS)', set: 'shift', ch: 'story', d: 'A close past the last swing point, in the direction of the trend.', a: t => ({ levels: [[52.4, 'High of the new trend']], marks: [{ i: t.bos, t: 'BOS' }] }) },

  { k: 'fvg', n: 'Fair value gap (FVG)', set: 'gaps', ch: 'story', d: 'The space between the wicks of candle 1 and candle 3, left by a fast candle 2.', a: t => ({ zones: [GAP(t)], marks: [{ i: t.disp }, { i: t.fill, t: 'Price returns' }] }) },
  { k: 'ifvg', n: 'Inversion fair value gap (iFVG)', set: 'gaps', ch: 'ifvg', d: 'A fair value gap that failed because price closed right through it.', a: t => ({ zones: [{ a: t.gap - 1, lo: 49.9, hi: 50.3, t: 'Gap' }], marks: [{ i: t.inv, t: 'Closes through' }, { i: t.retest, t: 'Now a ceiling' }] }) },
  { k: 'bpr', n: 'Balanced price range (BPR)', set: 'gaps', ch: 'bpr', d: 'The area where a falling gap and a rising gap overlap.', a: t => ({ zones: [{ a: t.down - 1, b: t.up + 1, lo: 50.4, hi: 51.1, t: '' }, { a: t.up - 1, lo: 50.2, hi: 50.8, t: '', cls: 'good' }], levels: [[50.8, 'Overlap top'], [50.4, 'Overlap low']], marks: [{ i: t.retest }] }) },
  { k: 'ndog', n: 'New day opening gap (NDOG)', set: 'gaps', ch: 'ndog', d: 'In futures, the space between the 5 PM close and the 6 PM reopening, New York time.', a: t => ({ zones: [{ a: t.open, lo: 50.6, hi: 51, t: 'Opening gap' }], marks: [{ i: t.open, t: '6 PM open' }] }) },
  { k: 'nwog', n: 'New week opening gap (NWOG)', set: 'gaps', ch: 'nwog', d: 'In futures, the space between Friday’s close and Sunday’s reopening.', a: t => ({ zones: [{ a: t.open, lo: 50.4, hi: 51.5, t: 'Weekend gap' }], marks: [{ i: t.open, t: 'Sunday open' }] }) },

  { k: 'ob', n: 'Order block (OB)', set: 'blocks', ch: 'story', d: 'The last candle in the opposite direction before a strong move.', a: t => ({ zones: [{ a: t.sweep, lo: 49.4, hi: 50.2, t: 'Order block' }], marks: [{ i: t.sweep, t: 'Last down candle' }] }) },
  { k: 'bb', n: 'Breaker block (BB)', set: 'blocks', ch: 'bb', d: 'A failed order block, where price swept the old high or low first.', a: t => ({ zones: [{ a: t.block, lo: 50.68, hi: 51.1, t: 'Breaker' }], levels: [[50, 'Old low']], marks: [{ i: t.turn, t: 'Low swept first' }, { i: t.retest, t: 'Holds' }] }) },
  { k: 'mb', n: 'Mitigation block (MB)', set: 'blocks', ch: 'mb', d: 'A failed order block, where the old high or low was never swept.', a: t => ({ zones: [{ a: t.block, lo: 50.68, hi: 51.1, t: 'Mitigation block' }], levels: [[50, 'Old low']], marks: [{ i: t.turn, t: 'Low not reached' }, { i: t.retest, t: 'Holds' }] }) },

  { k: 'drange', n: 'Dealing range', set: 'range', ch: 'range', d: 'The swing low and swing high you measure from.', a: t => ({ levels: [[53, 'Range high'], [49, 'Range low']], marks: [{ i: t.lo }, { i: t.hi }] }) },
  { k: 'eq', n: 'Equilibrium (EQ)', set: 'range', ch: 'range', d: 'The exact middle of the dealing range, the 50% line.', a: () => ({ levels: [[53, 'Range high'], [51, 'Equilibrium'], [49, 'Range low']] }) },
  { k: 'premium', n: 'Premium', set: 'range', ch: 'range', d: 'The upper half of the range. ICT traders look to sell here.', a: () => ({ zones: [{ lo: 51, hi: 53, t: 'Premium', cls: 'bad' }], levels: [[51, 'Equilibrium']] }) },
  { k: 'discount', n: 'Discount', set: 'range', ch: 'range', d: 'The lower half of the range. ICT traders look to buy here.', a: () => ({ zones: [{ lo: 49, hi: 51, t: 'Discount', cls: 'good' }], levels: [[51, 'Equilibrium']] }) },
  { k: 'ote', n: 'Optimal trade entry (OTE)', set: 'range', ch: 'range', d: 'A pullback that gives back 62% to 79% of the last strong move.', a: t => ({ zones: [{ a: t.hi, lo: 49.84, hi: 50.52, t: '62% to 79% pullback' }], levels: [[53, 'Range high'], [49, 'Range low']], marks: [{ i: t.ote }] }) },
  { k: 'bias', n: 'Bias', set: 'range', ch: 'range', d: 'Which way you expect price to go today.', a: t => ({ levels: [[53, 'Buyers aim here'], [49, 'Wrong if it closes under this low']], marks: [{ i: t.ote, t: 'Look for buys' }] }) },

  { k: 'killzone', n: 'Killzones', set: 'time', ch: 'day', d: 'The busiest hours, such as the London and New York openings.', a: () => ({ zones: [band(20, 24, 'Asia'), band(2, 5, 'London', 1), band(7, 10, 'New York'), band(10, 12, 'London close', 1)] }) },
  { k: 'silver', n: 'Silver Bullet', set: 'time', ch: 'day', d: 'Looking for a fair value gap in one set hour, such as 10 to 11 AM New York time.', a: t => ({ zones: [band(3, 4, '3 AM'), band(10, 11, '10 AM', 1), band(14, 15, '2 PM')], marks: [{ i: t.entry, t: 'Returns to the gap' }] }) },
  { k: 'macro', n: 'Macros', set: 'time', ch: 'day', d: 'Short time windows, often 20 minutes, such as 9:50 to 10:10 AM New York time.', a: () => ({ zones: [band(9 + 50 / 60, 10 + 10 / 60, '9:50'), band(10 + 50 / 60, 11 + 10 / 60, '10:50', 1)] }) },
  { k: 'po3', n: 'Power of three (PO3)', set: 'time', ch: 'day', d: 'A day in three acts: quiet range, false move, real move.', a: () => ({ zones: [band(20, 2, '1. Range'), { ...band(2, 4, '2. False move', 1), cls: 'bad' }, { ...band(4, 13, '3. Real move'), cls: 'good' }] }) },
  { k: 'judas', n: 'Judas swing', set: 'time', ch: 'day', d: 'An early push the wrong way that traps traders before the day turns.', a: t => ({ levels: [[50.1, 'Low of the quiet range']], marks: [{ i: t.judas, t: 'Judas swing' }] }) },
  { k: 'smt', n: 'SMT divergence', set: 'time', ch: 'smtA', d: 'Two markets that usually move together disagree: only one makes a new high or low.', a: t => ({ marks: [{ i: t.one, t: 'Low' }, { i: t.two, t: 'Lower low' }] }), ch2: 'smtB', a2: t => ({ marks: [{ i: t.one, t: 'Low' }, { i: t.two, t: 'Higher low' }] }) },
];

const ictWidget = set => `<div class="widget" data-w="ict" data-set="${set}"></div>`;
const ICT_MODULE = { id: 'ict', t: 'ICT and smart money concepts', s: 'Thirty popular terms, drawn on charts and explained without the mystery.', lessons: [
  { id: 'ict-pools', t: 'Liquidity pools: BSL, SSL and equal highs', lead: 'ICT traders read a chart as a map of where other people’s orders are waiting.', body: `
    <p>ICT stands for Inner Circle Trader, the name used by the teacher Michael Huddleston. Many online traders use this vocabulary, also called smart money concepts.</p>
    ${ictWidget('pools')}
    <h2>How the pieces fit</h2>
    <p>Stops from short sellers sit above highs. That is {{bsl|buy-side liquidity}}. Stops from buyers sit below lows. That is {{ssl|sell-side liquidity}}. {{eqhl|Equal highs or lows}} make the pool easier to spot. The pool you expect price to visit next is the {{dol|draw on liquidity}}.</p>
    <p class="note"><b>Keep a clear head.</b> These terms describe what a chart did. They do not prove that a bank or an algorithm planned it. Patterns look obvious afterward, and teachers define them differently. Being popular is not proof that they work, so test them like any other idea.</p>`,
    quiz: [
      { q: 'Where is buy-side liquidity?', a: ['Just below equal lows', 'Just above equal highs', 'At the middle of the range'], c: 1, why: 'Short sellers’ stop losses are buy orders, and they sit above highs.' },
      { q: 'What does “draw on liquidity” mean?', a: ['A likely destination for price', 'A level where price must reverse', 'A gap that has already been filled'], c: 0, why: 'It is the pool or gap you think price is heading for. It can be wrong.' }], go: 'lab-pools' },
  { id: 'ict-shift', t: 'Displacement, MSS, BOS and CISD', lead: 'Four names for one question: has control changed hands, or is the trend carrying on?', body: `
    ${ictWidget('shift')}
    <h2>From earliest to latest</h2>
    <ol class="steps"><li>{{cisd|CISD}} comes first. Price closes back past the open of the last run.</li><li>{{mss|MSS}} is stronger. Price closes beyond the last swing point <i>against</i> the old trend.</li><li>{{bos|BOS}} comes later. Price closes beyond a swing point <i>with</i> the new trend.</li></ol>
    <p>{{displacement|Displacement}} is about how price got there. A slow drift through a level means less than one large, decisive candle.</p>
    <p class="note">Earlier signals give better prices and more false alarms. Later ones are the reverse. Teachers draw swing points differently, so decide your own rule and keep it.</p>`,
    quiz: [
      { q: 'An uptrend closes above its previous high. What is that?', a: ['Market structure shift', 'Break of structure', 'Change in state of delivery'], c: 1, why: 'It broke structure in the same direction as the trend, so the trend continues.' },
      { q: 'What makes a move “displacement”?', a: ['It is fast, with large bodies', 'It is slow, with tiny bodies', 'It has long wicks both ways'], c: 0, why: 'Large bodies and small wicks show that one side was in a hurry.' }], go: 'lab-shift' },
  { id: 'ict-gaps', t: 'Gaps: FVG, iFVG, BPR, NDOG and NWOG', lead: 'When price moves too fast, it skips over prices. ICT traders expect it to come back and visit.', body: `
    ${ictWidget('gaps')}
    <h2>How to mark a fair value gap</h2>
    <ol class="steps"><li>Find a large candle.</li><li>Look at the candle before it and the candle after it.</li><li>If their wicks do not overlap, the empty space between them is the {{fvg|FVG}}.</li></ol>
    <p>If price later closes right through the gap, it becomes an {{ifvg|inversion gap}}. {{ndog|NDOG}} and {{nwog|NWOG}} are different: they come from the market being closed, not from fast trading.</p>
    <p class="note">Many gaps never fill, and small ones appear all the time. A gap matters more after a {{lsweep|sweep}} and {{displacement|displacement}}. <a href="#setups">Spot the Setup</a> includes real charts where price returned to one.</p>`,
    quiz: [
      { q: 'Candle 1 has a high of 50.20. Candle 3 has a low of 50.60. Where is the fair value gap?', a: ['From 50.20 to 50.60', 'From 50.60 to 51.00', 'Anywhere below 50.20'], c: 0, why: 'The wicks of candles 1 and 3 leave 50.20 to 50.60 uncovered.' },
      { q: 'Price closes all the way through a rising gap. What do ICT traders call it now?', a: ['A balanced price range', 'An inversion fair value gap', 'A breaker or mitigation block'], c: 1, why: 'The gap failed as support, so they watch it as possible resistance.' }], go: 'lab-gap' },
  { id: 'ict-blocks', t: 'Order, breaker and mitigation blocks', lead: 'A block is one candle treated as a zone, because a strong move started there.', body: `
    ${ictWidget('blocks')}
    <h2>Telling the three apart</h2>
    <div class="trio"><div><b>Order block</b><p>It has not failed. It is the last opposite candle before a strong move.</p></div><div><b>Breaker block</b><p>It failed, and price <i>swept</i> the old high or low before turning.</p></div><div><b>Mitigation block</b><p>It failed, but the last push <i>fell short</i> of the old high or low.</p></div></div>
    <p class="note">BB can also mean {{boll|Bollinger Bands}} elsewhere. You cannot see who placed an order from a candle, so treat “large orders were here” as a theory.</p>`,
    quiz: [
      { q: 'What separates a breaker from a mitigation block?', a: ['Whether the block was an up or down candle', 'Whether the old high or low was swept first', 'Whether the move began in a killzone hour'], c: 1, why: 'A sweep first makes it a breaker. No sweep makes it a mitigation block.' },
      { q: 'Before a strong rally, which candle is the order block?', a: ['The last down candle', 'The biggest up candle', 'The first up candle'], c: 0, why: 'It is the last candle in the opposite direction before the move.' }], go: 'lab-block' },
  { id: 'ict-range', t: 'Dealing range, premium, discount and OTE', lead: 'The same price can be cheap or expensive. It depends on the range you measure it against.', body: `
    ${ictWidget('range')}
    <h2>Measure a pullback</h2>
    <p>Price rises from 49 to 53. That $4 move is the {{drange|dealing range}}. The middle, 51, is {{eq|equilibrium}}. Giving back 62% means a fall of $2.48, to 50.52. Giving back 79% means 49.84. Between those two is the {{ote|OTE}} area.</p>
    <p>If your {{bias|bias}} is up, you wait for {{discount|discount}}. If it is down, you wait for {{premium|premium}}. This stops you from buying at the top of a move.</p>
    <p class="note">Strong trends often turn before reaching OTE, so you will miss some. The percentages come from Fibonacci ratios. Nothing forces price to respect them.</p>`,
    quiz: [
      { q: 'The range is 100 to 110 and price is 108. Where is it?', a: ['Discount', 'Equilibrium', 'Premium'], c: 2, why: 'The middle is 105. Anything above it is premium.' },
      { q: 'Your bias is up. Where would an ICT trader wait to buy?', a: ['In discount, after a pullback', 'In premium, after a breakout', 'At equilibrium, in any case'], c: 0, why: 'Buying in the lower half gives a closer stop and more room to the target.' }], go: 'lab-ote' },
  { id: 'ict-time', t: 'Time: killzones, Silver Bullet, PO3 and SMT', lead: 'ICT cares about when a move happens as much as where. All times here are New York time.', body: `
    ${ictWidget('time')}
    <h2>Common windows</h2>
    <div class="scroll"><table><thead><tr><th>Window</th><th>New York time</th></tr></thead><tbody><tr><td>Asia killzone</td><td>From 8 PM</td></tr><tr><td>London killzone</td><td>2 to 5 AM</td></tr><tr><td>New York killzone</td><td>7 to 9 or 10 AM</td></tr><tr><td>London close</td><td>10 AM to 12 PM</td></tr><tr><td>Silver Bullet hours</td><td>3 to 4 AM, 10 to 11 AM, 2 to 3 PM</td></tr><tr><td>Two common macros</td><td>9:50 to 10:10 AM, 10:50 to 11:10 AM</td></tr></tbody></table></div>
    <p class="note">Sources disagree on some of these hours. Markets really are busier around openings, but a clock time alone is not a setup. {{po3|PO3}} is also easy to see afterward and hard to call live.</p>
    <p class="src">Times and definitions were compared across trader-made indicators and guides, including <a href="https://www.tradingview.com/script/9kY5NlHJ/">LuxAlgo’s Killzones Toolkit</a>, <a href="https://in.tradingview.com/script/xTkOZgdK-ICT-Macros/">ICT Macros</a> and <a href="https://www.luxalgo.com/library/concept/mitigation-block/">LuxAlgo’s mitigation block page</a>. They are conventions, not official rules.</p>`,
    quiz: [
      { q: 'Price drops below the quiet overnight range at 3 AM, then rallies all day. What was the drop?', a: ['A Judas swing', 'A daily gap', 'An order block'], c: 0, why: 'It was an early false move against the direction of the day. You only know that for sure later.' },
      { q: 'Two related index futures fall. One makes a new low, the other does not. What is this?', a: ['An opening gap', 'SMT divergence', 'Displacement'], c: 1, why: 'Related markets disagreed at the low. It hints at weak selling and proves nothing.' }], go: 'lab-judas' },
] };
if (typeof module !== 'undefined') module.exports = { CH, ICT, ICT_MODULE };
