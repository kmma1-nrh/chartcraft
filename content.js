// {{key|text}} becomes a tappable term with a plain-English definition.
const TERMS = {
  absorption: ['Absorption', 'Many shares trade but price barely moves, because someone big takes the other side.'],
  ask: ['Ask', 'The lowest price a seller will accept right now. You buy here.'],
  atr: ['Average range', 'How far price usually moves in one candle.'],
  bid: ['Bid', 'The highest price a buyer will pay right now. You sell here.'],
  body: ['Body', 'The thick part of a candle, between the open and the close.'],
  boll: ['Bollinger Bands', 'An average with a line above and below it. Wide means big moves. Narrow means quiet.'],
  breakout: ['Breakout', 'Price closing beyond a level that had been stopping it.'],
  breakeven: ['Break-even win rate', 'How often you must win just to end up level, before costs.'],
  candle: ['Candle', 'A picture of four prices in one slice of time: open, high, low and close.'],
  chop: ['Chop', 'Messy sideways trading with overlapping candles and no clear direction.'],
  daytrade: ['Day trade', 'Buying and selling the same security on the same day.'],
  divergence: ['Divergence', 'Price makes a new high or low, but a tool like RSI does not. The move may be tiring.'],
  doji: ['Doji', 'A candle that closes almost exactly where it opened.'],
  ema: ['EMA (exponential moving average)', 'An average of recent prices that counts the newest ones more, so it turns sooner.'],
  engulfing: ['Engulfing', 'A candle whose body covers the whole body before it, in the other direction.'],
  excess: ['Intraday margin excess', 'The spare money in a margin account above what your positions need right now.'],
  deficit: ['Intraday margin deficit', 'When a margin account holds less than its positions need.'],
  finra: ['FINRA', 'The group that writes and enforces rules for U.S. brokers.'],
  float: ['Float', 'How many shares the public can trade. A small number can move very fast.'],
  flag: ['Flag', 'A sharp move followed by a small, quiet drift the other way.'],
  fomo: ['FOMO', 'Fear of missing out: jumping in because price is running without you.'],
  gap: ['Gap', 'A jump from one price to another with no trades in between.'],
  hammer: ['Hammer', 'A small body on top of a long lower wick, after a fall.'],
  invalidation: ['Invalidation', 'The price that proves your idea wrong. Put your stop just past it.'],
  level: ['Key level', 'A price where the market turned or paused before.'],
  level2: ['Level 2', 'The list of waiting buy and sell orders at each price. Also called the order book.'],
  limit: ['Limit order', 'An order that trades only at your price or better. It may never fill.'],
  liquidity: ['Liquidity', 'How easily you can trade without moving the price.'],
  macd: ['MACD', 'The gap between a fast and a slow average. A growing gap means a stronger push.'],
  maintenance: ['Maintenance margin', 'The least of your own money you must keep in a margin position. Usually 25% or more.'],
  margin: ['Margin', 'Trading with money borrowed from your broker. Gains and losses both get bigger.'],
  market: ['Market order', 'An order that trades right now. The price is not guaranteed.'],
  momentum: ['Momentum', 'How fast price has been moving lately.'],
  open: ['Open', 'The first traded price in the candle’s time slice.'],
  close: ['Close', 'The last traded price in the candle’s time slice.'],
  pdt: ['Pattern Day Trader (PDT)', 'An old U.S. label for people who day traded often. It required $25,000.'],
  pullback: ['Pullback', 'A temporary move against the trend.'],
  r: ['R-multiple', 'Your result compared with what you risked. Risk $100, make $200: that is +2R.'],
  range: ['Range', 'Price moving sideways between a ceiling and a floor.'],
  rejection: ['Rejection', 'Price tries a level, gets pushed away and closes back where it came from.'],
  resistance: ['Resistance', 'An area where price has stopped rising before. A ceiling.'],
  revenge: ['Revenge trading', 'Jumping back in after a loss to win the money back.'],
  rsi: ['RSI (Relative Strength Index)', 'A 0 to 100 gauge of recent gains against losses. High or low is not a signal by itself.'],
  rvol: ['Relative volume', 'Today’s volume against normal for this time of day. 3 means three times normal.'],
  scanner: ['Scanner', 'A tool that filters thousands of stocks down to a few.'],
  setup: ['Setup', 'A situation you decided in advance to trade, with an entry, a stop and a target.'],
  short: ['Short', 'Selling borrowed shares, hoping to buy them back cheaper. The loss has no limit.'],
  slippage: ['Slippage', 'The difference between the price you expected and the price you got.'],
  sma: ['SMA (simple moving average)', 'The plain average of the last closing prices, all counted equally.'],
  spread: ['Spread', 'The gap between the bid and the ask. You pay it when you trade at market.'],
  stop: ['Stop loss', 'An order that gets you out if price goes against you. The price is not guaranteed.'],
  structure: ['Market structure', 'The pattern of highs and lows that shows the trend.'],
  support: ['Support', 'An area where price has stopped falling before. A floor.'],
  sweep: ['Liquidity sweep', 'A quick push past an obvious level that sets off stops, then snaps back.'],
  tape: ['Time and sales', 'A live list of finished trades: price, size and time.'],
  trend: ['Trend', 'A lasting direction, up or down.'],
  volume: ['Volume', 'The number of shares traded during a candle.'],
  vwap: ['VWAP (Volume Weighted Average Price)', 'The average price paid today. Bigger trades count more.'],
  wedge: ['Wedge', 'Price swinging between two slanted lines that squeeze together.'],
  wick: ['Wick (or shadow)', 'The thin line above or below the body. It marks prices that traded but did not last.'],
};

// [open, high, low, close]
ICT.forEach(x => { TERMS[x.k] ||= [x.n, x.d]; });
const PATTERNS = {
  hammer: ['Hammer', 'After a fall. Sellers pushed hard and lost most of the ground.', [[9, 9.2, 7.8, 8], [8, 8.2, 6.7, 7], [7, 7.2, 5.6, 6], [6, 6.5, 3, 6.4]]],
  star: ['Shooting star', 'After a rise. Buyers pushed hard and lost most of the ground.', [[3, 4.2, 2.8, 4], [4, 5.3, 3.8, 5], [5, 6.4, 4.8, 6], [6, 9, 5.5, 5.6]]],
  doji: ['Doji', 'Open and close match. Nobody won. It marks a pause, not a turn.', [[3, 4.4, 2.8, 4.2], [4.2, 5.7, 4, 5.5], [5.5, 6.9, 4.2, 5.55]]],
  full: ['Strong body', 'Almost no wicks. One side was in charge from start to finish.', [[4, 4.8, 3.6, 4.4], [4.4, 4.9, 3.9, 4.2], [4.2, 8.1, 4.1, 8]]],
  bengulf: ['Bullish engulfing', 'A larger up body covers the whole down body before it.', [[8, 8.2, 6.8, 7], [7, 7.1, 5.6, 5.8], [5.6, 7.8, 5.4, 7.6]]],
  sengulf: ['Bearish engulfing', 'A larger down body covers the whole up body before it.', [[4, 5.2, 3.8, 5], [5, 6.4, 4.9, 6.2], [6.4, 6.6, 4.2, 4.4]]],
  morning: ['Morning star', 'Big fall, small pause, then a strong recovery into the first body.', [[8.5, 8.7, 5.4, 5.6], [5.4, 5.8, 4.6, 5.1], [5.4, 8, 5.3, 7.8]]],
  evening: ['Evening star', 'Big rise, small pause, then a strong fall into the first body.', [[3.5, 6.6, 3.3, 6.4], [6.6, 7.4, 6.2, 6.9], [6.6, 6.7, 4, 4.2]]],
  flag: ['Flag', 'A steep move, then a quiet drift back. Look for a break in the first direction.', [[2, 3.2, 1.9, 3], [3, 4.8, 2.9, 4.6], [4.6, 6.4, 4.5, 6.2], [6.2, 7.6, 6, 7.4], [7.4, 7.5, 6.9, 7.1], [7.1, 7.3, 6.6, 6.8], [6.8, 7, 6.3, 6.6], [6.6, 6.8, 6.1, 6.3], [6.3, 8.2, 6.2, 8.1], [8.1, 9.3, 8, 9.2]]],
  wedge: ['Falling wedge', 'Swings shrink as price squeezes lower. A break upward ends the squeeze.', [[9, 9.1, 7, 7.2], [7.2, 7.3, 5, 5.2], [5.2, 7.2, 5.1, 7], [7, 7.1, 4.6, 4.8], [4.8, 6, 4.6, 5.8], [5.8, 5.9, 4.2, 4.4], [4.4, 5.1, 4.2, 5], [5, 5, 4, 4.2], [4.2, 6.3, 4.1, 6.2], [6.2, 7.5, 6, 7.4]]],
  breakout: ['Breakout', 'Several taps on the same ceiling, then a close above it.', [[3, 5.9, 2.9, 5.7], [5.7, 6, 4, 4.2], [4.2, 6, 4.1, 5.8], [5.8, 6, 4.7, 4.9], [4.9, 6, 4.8, 5.8], [5.8, 6, 5.2, 5.4], [5.4, 7.7, 5.3, 7.6], [7.6, 8.8, 7.4, 8.6]]],
  pullback: ['Pullback', 'A trend rests, returns to a prior level, then carries on.', [[2, 3.6, 1.9, 3.5], [3.5, 5, 3.4, 4.9], [4.9, 6.4, 4.8, 6.2], [6.2, 6.3, 5.4, 5.6], [5.6, 5.8, 4.7, 5], [5, 6.3, 4.8, 6.2], [6.2, 7.8, 6.1, 7.7], [7.7, 8.8, 7.5, 8.6]]],
};
const pats = (...k) => `<div class="pats">${k.map(x => `<figure>${mini(PATTERNS[x][2])}<figcaption><b>${PATTERNS[x][0]}</b>${PATTERNS[x][1]}</figcaption></figure>`).join('')}</div>`;
const w = (name, a = '') => `<div class="widget" data-w="${name}" ${a}></div>`;

const MODULES = [
  { id: 'candles', t: 'Candlestick anatomy and wicks', s: 'What one candle tells you, and what its wicks give away.', lessons: [
    { id: 'anatomy', t: 'Four prices, one candle', lead: 'Every candle squeezes a slice of trading into four prices. Move them yourself and watch the shape change.', body: `
      ${w('builder')}
      <h2>How to read it</h2>
      <p>A {{candle|candle}} covers one slice of time. On the charts here that is five minutes. The {{open|open}} is the first price and the {{close|close}} is the last. The thick {{body|body}} joins them.</p>
      <p>If the close is above the open, the candle is <b>bullish</b>: price rose. If it is below, the candle is <b>bearish</b>: price fell. Thin {{wick|wicks}} reach to the highest and lowest prices that traded.</p>
      <p class="note">Here, blue means up and coral means down, because the pair is easy to tell apart if you are color-blind. Many trading platforms use green and red instead. The meaning is the same.</p>`,
      quiz: [
        { q: 'A candle opens at 20.00, trades up to 20.80 and down to 19.90, and closes at 20.60. What is its body?', a: ['From 19.90 to 20.80', 'From 20.00 to 20.60', 'From 20.60 to 20.80'], c: 1, why: 'The body always joins the open and the close. The rest is wick.' },
        { q: 'A candle has a long body and almost no wicks. What happened?', a: ['One side stayed in charge the whole time', 'Buyers and sellers traded evenly all the way', 'Price is now due to reverse direction soon'], c: 0, why: 'Price moved from open to close without giving much back. It does not say what comes next.' }], go: 'lab-anatomy' },
    { id: 'wicks', t: 'Wicks show who lost', lead: 'A wick marks prices that were tried and refused. That makes it the most useful part of many candles.', body: `
      <h2>Rejection at the high or the low</h2>
      <p>A long upper wick says buyers reached a price and could not hold it. A long lower wick says the same about sellers. Traders call this {{rejection|rejection}}.</p>
      ${pats('star', 'hammer')}
      <h2>Absorption: big effort, small result</h2>
      <p>Sometimes a huge number of shares trade and price hardly moves. One side is pushing hard, and somebody with large orders is taking all of it. This is {{absorption|absorption}}. You need {{volume|volume}} to see it, because the candle alone looks dull.</p>
      <h2>What a wick cannot tell you</h2>
      <p>A wick is evidence of a fight that already ended. It shows who lost that round. It does not promise who wins the next one.</p>`,
      quiz: [
        { q: 'Price climbs to a ceiling and prints a candle with a long upper wick that closes back below it. What does it suggest?', a: ['Buyers tried to break the ceiling and failed', 'Sellers ran out of shares above the ceiling', 'Buyers now control prices above the ceiling'], c: 0, why: 'It records a failed attempt. A fall may follow, but nothing guarantees it.' },
        { q: 'Volume is four times normal, but the candle is tiny. What might be going on?', a: ['Most traders have gone home for the day', 'A large trader is taking the other side', 'Price has no more room left to move'], c: 1, why: 'Lots of trading with little movement means someone is taking the other side of nearly every order.' }], go: 'lab-rejection' },
    { id: 'sweeps', t: 'Liquidity sweeps and stop hunts', lead: 'Obvious levels collect stop orders. Price often visits them, triggers them and turns around.', body: `
      <h2>Why it happens</h2>
      <ol class="steps"><li>Price bounces off the same low twice, so many buyers put their {{stop|stop losses}} just below it.</li><li>Each of those stops is a sell order waiting to go off. Together they are a pool of {{liquidity|liquidity}}.</li><li>Price dips below the low. The stops fire and sell automatically.</li><li>Large buyers can fill their orders from that selling. If it runs out, price snaps back above the level.</li></ol>
      <p>On the chart you see a long wick through the level and a close back on the original side. That is a {{sweep|liquidity sweep}}, or stop hunt.</p>
      <h2>Sweep or real break?</h2>
      <p>Watch the close. A sweep closes back inside. A real break closes beyond the level and stays there. While the candle is still forming, you cannot know which one it is.</p>
      <p class="note">“Stop hunt” sounds like somebody is after you personally. Usually it is simpler: orders cluster at obvious prices, and price is drawn to where orders are.</p>`,
      quiz: [
        { q: 'Which candle looks like a sweep of support at 50?', a: ['Low 49.40, close 49.45', 'Low 50.10, close 50.60', 'Low 49.40, close 50.30'], c: 2, why: 'It went below 50 and closed back above. A close at 49.45 would look like a real break instead.' },
        { q: 'Where do many stop losses sit?', a: ['Just past obvious highs and lows', 'Exactly at the current market price', 'Halfway between the high and the low'], c: 0, why: 'Everyone sees the same obvious levels, so stops cluster just beyond them.' }], go: 'lab-sweep' },
    { id: 'context', t: 'Context beats shape', lead: 'The same candle can mean a lot or nothing. Three questions tell you which.', body: `
      <h2>Ask three questions</h2>
      <ol class="steps"><li><b>What was price doing before?</b> A hammer needs a fall to reverse. Without one, it is only a candle with a wick.</li><li><b>Is it at a {{level|key level}}?</b> A wick at a price that mattered before carries more weight than one in empty space.</li><li><b>How much {{volume|volume}} was there?</b> Heavy volume means many people took part. Thin volume means a few orders could have drawn that shape.</li></ol>
      <h2>Try the difference</h2>
      <p>Pick a shape at the top of the page, then change where it formed and how busy it was. The shape stays the same. The reading does not.</p>
      ${w('builder', 'data-mode="context"')}`,
      quiz: [
        { q: 'Which hammer deserves the most attention?', a: ['One mid-range, with long wicks, on low volume', 'One at tested support, after a fall, on high volume', 'One at resistance, after a long rise, on high volume'], c: 1, why: 'Trend, level and volume all support it. The shape alone would not.' },
        { q: 'You spot a perfect shooting star at lunchtime on almost no volume. Best response?', a: ['Short it, because the shape is perfect', 'Short it, but with half the usual size', 'Treat it as weak evidence and wait'], c: 2, why: 'With few traders active, a small number of orders can draw any shape.' }], go: 'lab-context' },
  ]},
  { id: 'patterns', t: 'Candlestick and chart patterns', s: 'The shapes traders talk about, and why they often fail.', lessons: [
    { id: 'single', t: 'Single-candle patterns', lead: 'Four shapes cover most of what you will hear traders mention.', body: `
      ${pats('doji', 'hammer', 'star', 'full')}
      <h2>Names are shorthand</h2>
      <p>A {{doji|doji}} says “undecided”. A {{hammer|hammer}} says “sellers failed”. A shooting star says “buyers failed”. A strong body says “no contest”. If you remember the story, you do not have to memorize the picture.</p>
      <h2>Wait for the close</h2>
      <p>A candle can look like a hammer with ten seconds left and finish as something else. Read it once it is complete.</p>`,
      quiz: [
        { q: 'What makes a shooting star different from a hammer?', a: ['It has a long upper wick, after a rise', 'It has a long lower wick, after a rise', 'It has a long upper wick, after a fall'], c: 0, why: 'They are mirror images. One shows failed buying and the other failed selling.' },
        { q: 'What does a doji tell you by itself?', a: ['Price is about to change direction', 'Buyers and sellers were evenly matched', 'Far more shares traded than normal'], c: 1, why: 'It marks indecision. What happens next depends on everything around it.' }], go: 'lab-singles' },
    { id: 'multi', t: 'Two- and three-candle patterns', lead: 'Two or three candles together show control changing hands.', body: `
      ${pats('bengulf', 'sengulf', 'morning', 'evening')}
      <h2>What they share</h2>
      <p>In an {{engulfing|engulfing}} pattern, one candle undoes the whole candle before it. A morning star takes three steps: a strong fall, a pause, and a strong recovery. An evening star is the same story upside down.</p>
      <p>Each one shows the losing side stepping back and the other side taking over. They carry more weight at a {{level|key level}} and when the final candle has the most volume.</p>`,
      quiz: [
        { q: 'What must a bullish engulfing candle cover?', a: ['Only the previous lower wick', 'The entire previous body', 'The last three candle bodies'], c: 1, why: 'Its body covers the previous body, so the earlier move was fully undone.' },
        { q: 'In a morning star, what does the small middle candle show?', a: ['Selling pressure pausing', 'Buyers fully in control', 'A new wave of selling'], c: 0, why: 'The fall loses force first. The third candle then shows buyers taking over.' }], go: 'lab-engulf' },
    { id: 'structure', t: 'Structure, support and resistance', lead: 'Before any pattern, work out which way the road is going.', body: `
      ${w('structure')}
      <h2>Highs and lows tell you the trend</h2>
      <p>An uptrend makes <b>higher highs and higher lows</b>. A downtrend makes <b>lower highs and lower lows</b>. If the highs and lows are roughly level, price is in a {{range|range}}. This map is called {{structure|market structure}}.</p>
      <h2>Support and resistance</h2>
      <p>{{support|Support}} is an area where falls have stopped. {{resistance|Resistance}} is an area where rises have stopped. Treat them as zones, not exact lines. When one breaks clearly, it often changes role: an old ceiling can become a floor.</p>
      <h2>When a trend is in doubt</h2>
      <p>An uptrend is no longer intact when price closes below its last higher low. That does not guarantee a downtrend. It means you should stop assuming the uptrend.</p>`,
      quiz: [
        { q: 'Price makes lows at 48, 49 and 50, and highs at 51, 52 and 53. What is it?', a: ['A range', 'An uptrend', 'A downtrend'], c: 1, why: 'Each high and each low is higher than the last.' },
        { q: 'Price closes below the most recent higher low. What should you do?', a: ['Stop assuming the uptrend continues', 'Buy more now that it is cheaper', 'Assume a long downtrend has begun'], c: 0, why: 'The pattern that defined the uptrend has broken.' }], go: 'lab-structure' },
    { id: 'frames', t: 'Reading more than one timeframe', lead: 'A dip on one chart is only a pause on a bigger one. Let the big chart pick the direction and the small chart pick the moment.', body: `
      <h2>The same hours, three ways</h2>
      <p>Each {{timeframe|timeframe}} groups the same trades differently. Switch between them in the chart at the top and watch the small swings.</p>
      ${w('frames')}
      <h2>Give each chart one job</h2>
      <ol class="steps"><li><b>Big chart (30 minutes or more):</b> which way is the trend, and where are the nearest levels?</li><li><b>Small chart (5 minutes):</b> has price reached one of those levels, and is it turning?</li><li><b>They disagree?</b> Pass. A small signal against the big trend has less room to run.</li></ol>
      <p>Four to six times is a common gap between the two charts, such as 5 and 30 minutes. Closer than that, they say the same thing. When both point the same way, that is {{align|timeframe alignment}}.</p>
      <h2>Two traps</h2>
      <ul><li><b>Shopping for agreement.</b> Some timeframe always agrees with you. Choose your two before the day starts and leave them alone.</li><li><b>Reading an unfinished candle.</b> The 30-minute candle can still change completely in its last few minutes. Wait for it to close.</li></ul>`,
      quiz: [
        { q: 'The 30-minute chart is falling. Your 5-minute chart shows a small rise into old resistance. What is it most likely?', a: ['A pause inside a bigger fall', 'The start of a new uptrend', 'A sign to ignore the big chart'], c: 0, why: 'Small rises happen inside every larger fall. The bigger chart gives them their meaning.' },
        { q: 'Your 5-minute buy signal fails on the 30-minute chart, so you check 15, 10 and 3 minutes until one agrees. What went wrong?', a: ['You should have checked the daily chart as well', 'You looked for a yes, not for an answer', 'You waited too long and missed the entry'], c: 1, why: 'With enough timeframes, one will always agree. Pick two in advance.' }], go: 'lab-frames' },
    { id: 'formations', t: 'Breakouts, pullbacks, flags and wedges', lead: 'These formations are all versions of one idea: price rests, then decides.', body: `
      ${pats('breakout', 'pullback', 'flag', 'wedge')}
      <h2>What supports each one</h2>
      <ul><li><b>{{breakout|Breakout}}:</b> price closes past the level, and volume is clearly above normal.</li><li><b>{{pullback|Pullback}}:</b> volume shrinks while price drifts back, and the last higher low holds.</li><li><b>{{flag|Flag}}:</b> the drift gives back less than about half of the first move.</li><li><b>{{wedge|Wedge}}:</b> swings and volume both shrink before the break.</li></ul>
      <h2>Always know what would prove you wrong</h2>
      <p>Each formation has an {{invalidation|invalidation}} point. For a breakout, it is a close back inside the range. For a flag, it is a break of the flag’s far edge. If you cannot name that price, you do not have a setup yet.</p>`,
      quiz: [
        { q: 'During a healthy bull flag, volume usually…', a: ['Rises as price drifts down', 'Shrinks as price drifts down', 'Stays as high as in the rise'], c: 1, why: 'Quiet drifting suggests few holders are rushing to sell.' },
        { q: 'You buy a breakout over 51. Which event says you were wrong?', a: ['Price closes back under 51 and stays there', 'Price pauses at 51.20 for several candles', 'One candle closes a little lower, at 51.40'], c: 0, why: 'The idea was that price had left the range. Going back in cancels it.' }], go: 'lab-flag' },
    { id: 'failure', t: 'Why good-looking setups fail', lead: 'Knowing when not to trade is a skill. Two conditions ruin more setups than any other.', body: `
      ${w('chop')}
      <h2>Chop</h2>
      <p>In {{chop|choppy}} trading, candles overlap and wicks stick out both ways. A sensible {{stop|stop}} ends up inside the normal noise, so you can guess the direction correctly and still get knocked out.</p>
      <h2>Low volume</h2>
      <p>When few people trade, a handful of orders can push price through a level. Nobody follows, and price falls back. Midday and the hours outside the regular session are often thin.</p>
      <h2>And sometimes, nothing was wrong</h2>
      <p>A sound setup can still lose. Even a method that wins 55% of the time will often lose several trades in a row. Judge your decision separately from the result. The mini-game does exactly that.</p>`,
      quiz: [
        { q: 'A breakout happens on a third of normal volume. What is the main worry?', a: ['Too many traders noticed the breakout', 'Few traders are there to support it', 'Volume must double on the next candle'], c: 1, why: 'Low participation is a common reason breakouts fall back.' },
        { q: 'You followed your plan and lost. What did you learn?', a: ['The plan is worthless and needs replacing', 'The stop was too tight and should be wider', 'Very little, since one trade is mostly chance'], c: 2, why: 'One result is mostly chance. A group of results says more.' }], go: 'setups-chop' },
    { id: 'phases', t: 'Accumulation, manipulation and distribution', lead: 'A popular story says every big move has three acts. It helps you describe a chart. It does not tell you the ending.', body: `
      <h2>The three acts</h2>
      <ol class="steps"><li><b>{{accumulation|Accumulation}}:</b> price goes sideways in a quiet range, usually after a fall. The story says large traders are buying little by little, so that they do not push the price up.</li><li><b>{{manipulation|Manipulation}}:</b> price makes a false move out of the range, sets off {{stop|stops}}, and comes back.</li><li><b>{{distribution|Distribution}}:</b> price leaves the other way. Traders who bought low now have a rising market to sell into.</li></ol>
      ${w('phases')}
      <h2>One word, two meanings</h2>
      <p>The idea of ranges where large traders build or unload positions goes back to Richard Wyckoff, about a hundred years ago. In his version, distribution is a sideways range <b>after a rise</b>, where large traders sell. In the newer ICT version, called {{po3|power of three}}, distribution means the real move itself. Ask which one someone means.</p>
      <p>In a Wyckoff range, a false drop below the floor is a {{spring|spring}}. A false push above the ceiling is an {{upthrust|upthrust}}. Both are the {{sweep|liquidity sweep}} you already know, seen inside a range.</p>
      <h2>What you can use</h2>
      <ul><li>Wait for the close back inside the range. Until then, it may be a real break.</li><li>Your {{invalidation|invalidation}} is just past the tip of the false move.</li><li>Aim for the other side of the range first.</li><li>If the range keeps going, or price closes outside again, the story is wrong. Drop it.</li></ul>
      <h2>What you cannot know</h2>
      <p>A chart does not show who is buying or why. The three acts are easy to label afterward and hard to label in time. Not every range has a false move, and there is little solid evidence that the method beats others.</p>
      <h2>Manipulation can also be a crime</h2>
      <p>On a chart, “manipulation” is only a nickname for a false move. {{crimemanip|Market manipulation}} in law is something else: for example, fake trades that make a stock look busy, or false statements made to get people to buy. If a group chat asks you all to buy one small stock at the same moment, stay out.</p>
      <p class="src">Sources, checked December 2026: <a href="https://www.cmcmarkets.com/en-gb/trading-strategy/what-is-wyckoff-method">CMC Markets on the Wyckoff method and its limits</a> and <a href="https://www.law.cornell.edu/uscode/text/15/78i">U.S. law on manipulating security prices, 15 U.S.C. 78i</a>.</p>`,
      quiz: [
        { q: 'Price dips below a quiet range and closes back inside it. What do you know for certain?', a: ['Large traders have finished buying', 'A strong rise is about to begin', 'The break did not hold this time'], c: 2, why: 'That is all the chart shows. Who was buying, and what comes next, is a guess.' },
        { q: 'Which of these is illegal market manipulation?', a: ['Fake trades to make a stock look busy', 'A large fund buying slowly over weeks', 'A dip that sets off many stop orders'], c: 0, why: 'U.S. law bans trades that create a false picture of activity. Patient buying and ordinary dips are not crimes.' }], go: 'lab-phases' },
  ]},
  { id: 'tools', t: 'Trading tools and indicators', s: 'What each tool measures, and how few you need.', lessons: [
    { id: 'volume', t: 'Volume and VWAP', lead: 'Price shows what happened. Volume shows how many people were behind it.', body: `
      <h2>Volume</h2>
      <p>Each bar under the chart counts the shares traded during that candle. Compare it with its neighbors. A move on tall bars had a crowd behind it. A move on short bars may not last.</p>
      <h2>VWAP</h2>
      <p>{{vwap|VWAP}} is the average price paid today, weighted by how many shares traded at each price. It starts fresh every morning.</p>
      ${w('vwap')}
      <p>Above VWAP, the average buyer today is ahead. Below it, the average buyer is behind. Many large traders compare their own fills to this line, so price often reacts near it.</p>
      <p class="note">VWAP describes the current session. It is most useful for trades that open and close on the same day.</p>`,
      quiz: [
        { q: '100 shares trade at $10 and 300 shares trade at $12. What is the VWAP?', a: ['$11.00', '$11.50', '$12.00'], c: 1, why: '(100 × 10 + 300 × 12) ÷ 400 = $11.50. The bigger trade pulls the average toward it.' },
        { q: 'Price rises for five candles while volume shrinks each time. What is that?', a: ['A move losing support', 'A move gaining strength', 'A confirmed sell signal'], c: 0, why: 'Fewer people are joining at each step. It is a reason for care, not a sell signal.' }], go: 'lab-vwap' },
    { id: 'profile', t: 'Volume profile', lead: 'Volume bars show when people traded. A volume profile shows at which prices.', body: `
      <h2>Turn volume on its side</h2>
      <p>A {{vprofile|volume profile}} adds up the volume at each price and draws it as bars along the side of the chart. Long bars mean many shares changed hands there. Short bars mean price hurried through.</p>
      ${w('profile')}
      <h2>The parts</h2>
      <ul><li><b>{{poc|Point of control}}:</b> the longest bar, the price with the most trading.</li><li><b>{{valuearea|Value area}}:</b> the band around it that holds about 70% of the volume. Some platforms use another share.</li><li><b>{{hvn|High-volume node}}:</b> a bulge. Buyers and sellers agreed here, so price often slows down when it returns.</li><li><b>{{lvn|Low-volume node}}:</b> a dent. Few people traded here, so price often passes through quickly.</li></ul>
      <h2>How to use it</h2>
      <p>Treat the edges of the value area and the point of control as {{level|key levels}}: places to watch, not places to buy. You still need a reason to enter, a stop and a target. A dent in the profile can be a sensible gap for price to cross on the way to a target.</p>
      <h2>What it cannot tell you</h2>
      <ul><li>It describes trading that already happened. Every new candle can move the point of control.</li><li>It does not show whether buyers or sellers were in a hurry. Every trade has both.</li><li>It depends on the period you choose. One day and one week give different pictures.</li><li>Ours is an estimate. It spreads each candle’s volume evenly from its low to its high. Trading platforms use smaller candles or single trades, so their numbers differ a little.</li></ul>
      <p class="src">Source, checked December 2026: <a href="https://www.tradingview.com/support/solutions/43000502040/">TradingView on how volume profiles are built</a>.</p>`,
      quiz: [
        { q: 'What does the point of control tell you?', a: ['The price that the market must return to', 'The price where the most shares traded', 'The average price that all buyers paid'], c: 1, why: 'It marks the busiest price in the period you chose. The average price paid is VWAP, and no price has to be visited again.' },
        { q: 'Price leaves a busy area and reaches prices where few shares traded. What do traders often expect?', a: ['Price may cross that area quickly', 'Price will stall there for hours', 'Price has to turn around at once'], c: 0, why: 'Few people did business there before, so there is often little to slow price down. It is a tendency, not a rule.' }], go: 'lab-profile' },
    { id: 'averages', t: 'Moving averages and Bollinger Bands', lead: 'Averages smooth out noise. The cost is that they always arrive late.', body: `
      <h2>SMA and EMA</h2>
      <p>An {{sma|SMA}} adds up the last 20 closing prices and divides by 20. An {{ema|EMA}} gives newer prices more weight, so it turns sooner. Use one or the other. Together they say almost the same thing.</p>
      <h2>Bollinger Bands</h2>
      <p>{{boll|Bollinger Bands}} put a line above and below a 20-candle SMA. They spread when price swings widely and pinch when it goes quiet. A pinch says a bigger move may be coming. It does not say which way.</p>
      <p>Touching the upper band is not a sell signal. In a strong trend, price can ride along the band for a long time.</p>
      <h2>They follow, they do not lead</h2>
      <p>Every average is made from past prices. When price “bounces off” an average, the line did not push it. It showed you where a normal rest in the trend would be.</p>`,
      quiz: [
        { q: 'Why does an EMA turn before an SMA of the same length?', a: ['It ignores the oldest price spikes', 'It gives recent prices more weight', 'It adjusts itself for trading volume'], c: 1, why: 'New prices count for more, so the line reacts sooner.' },
        { q: 'Bollinger Bands squeeze tightly together. What do you know?', a: ['Recent movement has been small', 'Price is about to break upward', 'Price is about to break downward'], c: 0, why: 'The bands measure recent movement, not direction.' }], go: 'lab-average' },
    { id: 'momentum', t: 'RSI and MACD', lead: 'Both measure how hard price has been pushing. You need one of them at most.', body: `
      <h2>RSI</h2>
      <p>{{rsi|RSI}} runs from 0 to 100 and compares recent gains with recent losses. Above 70 is called overbought and below 30 oversold. Those names mislead people. In a strong trend, RSI can stay above 70 while price keeps climbing.</p>
      <h2>MACD</h2>
      <p>{{macd|MACD}} tracks the gap between a fast and a slow EMA. When the gap grows, {{momentum|momentum}} is building. When it shrinks, momentum is fading.</p>
      <h2>Divergence</h2>
      <p>If price makes a new low but RSI does not, the second push was weaker. This {{divergence|divergence}} is a hint to pay attention. Wait for price itself to confirm it.</p>`,
      quiz: [
        { q: 'RSI reaches 75 in a strong uptrend. What does it mean?', a: ['Price has to fall back very soon', 'Recent gains far outweigh losses', 'Trading volume is above average'], c: 1, why: 'It describes strong recent buying. Strong trends can stay “overbought” for a long time.' },
        { q: 'RSI and MACD both look positive. Is that two separate confirmations?', a: ['No, both come from the same closing prices', 'Yes, they measure two different things', 'Yes, if both of them turn on the same candle'], c: 0, why: 'They are two views of the same data, so they usually agree.' }], go: 'lab-divergence' },
    { id: 'orderflow', t: 'Order books, the tape and scanners', lead: 'Look inside the market: who is waiting, what just traded, and which stocks are active.', body: `
      <h2>Level 2: who is waiting</h2>
      <p>{{level2|Level 2}} lists waiting orders. Buyers wait at the {{bid|bid}} and sellers at the {{ask|ask}}. A large market order eats through the list.</p>
      ${w('book')}
      <p>Waiting orders can be canceled at any moment. A huge bid may vanish before price reaches it, so treat the book as a claim, not a promise.</p>
      <h2>Time and sales: what really traded</h2>
      <p>The {{tape|tape}} lists completed trades. Trades at the ask show buyers in a hurry. Trades at the bid show sellers in a hurry. These cannot be taken back.</p>
      <h2>Scanners: where to look</h2>
      <p>A {{scanner|scanner}} filters thousands of stocks. Useful filters are {{rvol|relative volume}}, {{spread|spread}} and price. Tighten them until only a few stocks remain.</p>
      ${w('scanner')}
      <p class="note">A scanner finds activity, not good trades. Everything it shows still needs a setup, a stop and a reason.</p>`,
      quiz: [
        { q: 'Which is harder to fake?', a: ['A large waiting order in the book', 'A completed trade on the tape', 'A big bid just below the price'], c: 1, why: 'Waiting orders can be canceled. Completed trades involved real shares and money.' },
        { q: 'A stock has a spread of $0.40 on a $5 price. Why avoid it?', a: ['A round trip at market costs about 8%', 'A stop-loss order cannot be placed on it', 'Its price can only move in $0.40 steps'], c: 0, why: '0.40 ÷ 5 = 8%. You start each trade that far behind.' }], go: 'lab-absorption' },
    { id: 'drawings', t: 'Drawing tools and their limits', lead: 'Lines help you see a chart. They do not tell you what it will do next.', body: `
      <h2>Five drawings</h2>
      <ul><li><b>{{trendline|Trendline}}:</b> joins rising lows or falling highs, so you can see how steep a trend is.</li><li><b>{{channel|Channel}}:</b> a trendline with a parallel line on the other side of price.</li><li><b>Horizontal line:</b> marks a {{level|key level}} that price has turned at before.</li><li><b>{{fibo|Fibonacci retracement}}:</b> measures how much of a move a {{pullback|pullback}} has given back.</li><li><b>{{pitchfork|Pitchfork}}:</b> three parallel lines built from three {{swing|turning points}}.</li></ul>
      <h2>How to draw a Fibonacci retracement</h2>
      <p>Tap where a strong move started, then where it ended. The tool draws lines at set shares of that move: 23.6%, 38.2%, 50%, 61.8% and 78.6%. If price comes back to the 38.2% line, it has given back 38.2% of the move. Traders watch these lines for a turn.</p>
      <p>Most of these numbers come from the Fibonacci number sequence. The 50% line does not. Traders added it because half is easy to think about.</p>
      <h2>How to draw a pitchfork</h2>
      <p>Tap the turning point where a trend began, then the next two turning points. The {{medianline|median line}} starts at the first point and runs through the middle of the other two. The outer lines run beside it. Some traders expect price to drift back toward the median line.</p>
      <h2>What the evidence says</h2>
      <p>The case for Fibonacci levels is weak. Backtests of thousands of stocks reportedly found 38%, 50% and 62% no more common than other amounts. There is also a simple trap: five lines cover a lot of space. If a pullback could stop anywhere, it would still land within 5 points of a line half the time.</p>
      <p>A pitchfork depends on the three points you choose, and there are no fixed rules for choosing them. We found no solid test that shows it works.</p>
      <h2>How to use them sensibly</h2>
      <ul><li>Draw before you plan the trade, not afterward to defend it.</li><li>Use one drawing at a time. With enough lines, one always fits.</li><li>Treat a line as a place to look. You still need a reason to enter, a stop and a target.</li><li>Two points always fit a straight line. A later touch tells you more.</li></ul>
      <p class="src">Sources, checked December 2026: <a href="https://en.wikipedia.org/wiki/Fibonacci_retracement">Wikipedia on Fibonacci retracement and its critics</a>, and <a href="https://chartschool.stockcharts.com/table-of-contents/chart-analysis/chart-annotation-tools/andrews-pitchfork">StockCharts on the pitchfork</a>. The “half the time” figure is our own sum.</p>`,
      quiz: [
        { q: 'A pullback turned close to the 61.8% line. What does that show?', a: ['The line itself made price turn there', 'Little, since some line is often near', 'Large buyers were watching that line'], c: 1, why: 'Five lines cover so much of a move that many turns land near one by chance. One match proves nothing.' },
        { q: 'Two traders draw a pitchfork on the same chart, and their lines differ. Why?', a: ['They picked different turning points', 'One of them read the chart too early', 'Pitchforks shift with every candle'], c: 0, why: 'The whole drawing depends on three chosen points. Move the first one, and every line tilts.' }], go: 'draw', cta: 'Draw them on a chart' },
    { id: 'overload', t: 'Tool overload', lead: 'More indicators feel like more certainty. Mostly they repeat each other.', body: `
      <h2>Three questions, three tools</h2>
      <div class="trio"><div><b>What is price doing?</b><p>Candles and structure. No indicator needed.</p></div><div><b>How many people are behind it?</b><p>Volume.</p></div><div><b>Where is it happening?</b><p>Key levels or VWAP.</p></div></div>
      <p>Add one more tool if it answers a question those three leave open. A trend average is a common pick.</p>
      <h2>Spot the repeats</h2>
      <p>RSI, MACD, moving averages and Bollinger Bands are all calculated from price. When four of them agree, you have one opinion repeated four times. Worse, a crowded chart makes it easy to find an excuse for a trade you already want.</p>
      <p>The playground’s <b>Tool Overload Check</b> warns you as soon as your tools start to overlap.</p>`,
      quiz: [
        { q: 'Which set gives you the most separate information?', a: ['RSI, MACD and a 20-candle EMA', 'EMA, SMA and Bollinger Bands', 'Structure, volume and key levels'], c: 2, why: 'Each one answers a different question. The other sets repackage closing prices.' },
        { q: 'You want to buy but one of six indicators disagrees. You remove it. What went wrong?', a: ['You are picking evidence to fit a decision', 'Nothing, since five of the six still agree', 'You should have added a seventh to decide'], c: 0, why: 'Pick your tools before the trade. Changing them mid-decision is a warning sign.' }], go: 'lab-overload' },
  ]},
  { id: 'risk', t: 'Risk, execution and rules', s: 'How much to trade, what it costs, whether it pays, and the U.S. rules since June 2026.', lessons: [
    { id: 'sizing', t: 'Position size and R', lead: 'Decide what you can lose first. The number of shares follows from that.', body: `
      <h2>The three steps</h2>
      <ol class="steps"><li><b>Set your risk.</b> Pick a small fixed share of your account, such as 1%. On $10,000 that is $100.</li><li><b>Measure the stop distance.</b> Entry $50.00, stop $49.50: you lose $0.50 per share if wrong.</li><li><b>Divide.</b> $100 ÷ $0.50 = 200 shares.</li></ol>
      <p>A wider stop means fewer shares, so the loss stays the same. Never move the stop closer just to buy more.</p>
      <h2>Think in R</h2>
      <p>{{r|1R}} is what you risk. Make twice that and you earned +2R. Measuring in R lets you compare a $50 trade with a $500 trade. At 2R, your {{breakeven|break-even win rate}} is about 33%, before costs.</p>
      <h2>Why small risk matters</h2>
      ${w('streak')}
      <p>Losses are harder to undo than they look. Lose 50% and you need a 100% gain to get back. Many traders also set a <b>daily loss limit</b>, such as 3R, and stop for the day when they reach it.</p>`,
      quiz: [
        { q: 'Account $20,000, risk 1%, entry $30.00, stop $29.60. How many shares?', a: ['200', '500', '666'], c: 1, why: '1% is $200. The stop distance is $0.40. 200 ÷ 0.40 = 500 shares.' },
        { q: 'You risk $80 and make $200. What is that in R?', a: ['+2.5R', '+1.2R', '+200R'], c: 0, why: '200 ÷ 80 = 2.5.' }], go: 'risk' },
    { id: 'orders', t: 'Order types, spread and slippage', lead: 'Every order type trades certainty of filling against certainty of price.', body: `
      <div class="scroll"><table><thead><tr><th>Order</th><th>What it does</th><th>What can go wrong</th></tr></thead><tbody>
      <tr><td><b>Market</b></td><td>Trades now at the best price available</td><td>In a fast or thin market, that price can be poor</td></tr>
      <tr><td><b>Limit</b></td><td>Trades only at your price or better</td><td>Price may never come to you</td></tr>
      <tr><td><b>Stop</b></td><td>Waits for a price, then becomes a market order</td><td>After a jump, you can fill far past your stop</td></tr>
      <tr><td><b>Stop-limit</b></td><td>Waits for a price, then becomes a limit order</td><td>If price jumps past your limit, you stay in a losing trade</td></tr>
      <tr><td><b>Trailing stop</b></td><td>A stop that follows price at a set distance</td><td>Too close, and normal wiggles take you out</td></tr></tbody></table></div>
      <h2>Spread and slippage</h2>
      <p>The {{spread|spread}} is the gap between the best buyer and the best seller. Buy and sell at market and you pay it. {{slippage|Slippage}} is the difference between the price you expected and the price you got. Both grow when {{liquidity|liquidity}} is thin, around news, and near the open.</p>
      <p class="note">A stop loss limits your loss in normal trading. It cannot guarantee your price through a {{gap|gap}}.</p>`,
      quiz: [
        { q: 'You must get out now, whatever the price. Which order?', a: ['Limit', 'Market', 'Stop-limit'], c: 1, why: 'A market order puts filling first. Limit types can leave you stuck.' },
        { q: 'Stop at $48.50, limit at $48.30. Price jumps from $49 to $47. What happens to your stop-limit sell?', a: ['It fills at about $48.50', 'It fills at about $47.00', 'It triggers but does not fill'], c: 2, why: 'Price is already below your lowest acceptable price, so you still hold the shares.' }], go: 'orders' },
    { id: 'pays', t: 'Does your strategy pay?', lead: 'A high win rate can lose money, and ten good trades can be pure luck. Two numbers and a lot of patience tell you more.', body: `
      <h2>Win rate means nothing alone</h2>
      <p>Your {{expectancy|expectancy}} is what an average trade makes: <b>win rate × average win − loss rate × average loss</b>, minus costs.</p>
      <div class="scroll"><table><thead><tr><th></th><th>Wins</th><th>Average win</th><th>Average loss</th><th>Average trade</th></tr></thead><tbody>
      <tr><td><b>Trader A</b></td><td>70%</td><td>0.4R</td><td>1R</td><td>−0.02R, a slow loss</td></tr>
      <tr><td><b>Trader B</b></td><td>40%</td><td>2R</td><td>1R</td><td>+0.20R, a gain before costs</td></tr></tbody></table></div>
      <h2>Ten trades prove nothing</h2>
      <p>Take a strategy that wins 30% of the time at 2R. It loses 0.1R on average. After 10 trades, about 35% of people using it are still ahead and may think it works. After 500 trades, about 5% are.</p>
      <p>The same luck works against you. A good strategy that wins 45% at 2R still has a 7 in 10 chance of five losses in a row somewhere in 50 trades. That {{streak|losing streak}} is normal, so your size has to survive it.</p>
      <h2>What to do with this</h2>
      <ul><li>Judge a strategy after 100 trades or more, all taken by the same rules.</li><li>Change one thing at a time, or you start counting again from zero.</li><li>Include costs. A thin {{edge|edge}} can disappear inside them.</li></ul>
      <p class="note">Most people never find an edge. A <a href="https://escholarship.org/uc/item/7k75v0qx">study of day traders in Taiwan</a> from 1992 to 2006 found that fewer than 1% could reliably beat the market after costs.</p>`,
      quiz: [
        { q: 'You win 60% of the time. Wins average 0.5R and losses 1R. What does an average trade make?', a: ['+0.30R', '−0.10R', '+0.10R'], c: 1, why: '0.6 × 0.5 − 0.4 × 1 = 0.30 − 0.40 = −0.10R. Most trades win and the account still shrinks.' },
        { q: 'A friend is up after 10 trades with a new strategy. What do you know?', a: ['The strategy works, so use it', 'The strategy will fail soon', 'Very little, since it may be luck'], c: 2, why: 'Even a losing strategy is ahead after 10 trades quite often.' }], cta: 'Test a strategy’s luck', go: 'odds' },
    { id: 'costs', t: 'Costs, taxes and short selling', lead: '“Commission-free” is not free. Know what each trade costs, what the tax office takes, and why shorting carries a different risk.', body: `
      <h2>What one round trip costs</h2>
      <ul><li><b>{{spread|Spread}} and {{slippage|slippage}}:</b> usually the largest part, and no broker lists them on your bill.</li><li><b>{{commission|Commission}}:</b> zero at many U.S. brokers for stocks. Some earn from {{pfof|payment for order flow}} in its place.</li><li><b>Fees on sales:</b> an SEC fee of $20.60 per $1,000,000 sold, plus a FINRA fee of $0.000195 per share, at most $9.79 a trade, from January 1, 2027. On a $10,000 sale that is well under a dollar.</li></ul>
      <p>Costs repeat. Losing 3 cents a share on 200 shares is $6. Four trades a day for 250 days makes that $6,000.</p>
      <h2>U.S. tax in four facts</h2>
      <ul><li>Profit on anything held one year or less is a {{stgain|short-term gain}}, taxed at the same rates as your wages. Every day trade is short-term.</li><li>Losses cancel gains. If losses are larger, up to $3,000 a year can come off other income ($1,500 if married filing separately). The rest carries to later years.</li><li>Sell at a loss and buy the same stock within 30 days before or after, and it is a {{washsale|wash sale}}. The loss is not gone. It is added to the cost of the new shares.</li><li>No one holds tax back for you as an employer does. Set some of each profit aside, and ask a tax professional about paying during the year.</li></ul>
      <h2>Short selling</h2>
      <p>To {{short|short}}, your broker lends you shares, you sell them, and you buy them back later. It needs a {{margin|margin}} account.</p>
      <div class="scroll"><table><thead><tr><th></th><th>Buying first</th><th>Selling short</th></tr></thead><tbody>
      <tr><td><b>Most you can lose</b></td><td>What you paid</td><td>No limit, because price can keep rising</td></tr>
      <tr><td><b>Cost of holding</b></td><td>None in a cash account</td><td>{{borrowfee|Borrow fee}}, plus any dividend paid</td></tr>
      <tr><td><b>Can you start?</b></td><td>Any time the market is open</td><td>Only if your broker can {{locate|locate}} shares</td></tr>
      <tr><td><b>Can you be forced out?</b></td><td>Only if you borrowed money</td><td>Yes, by a margin call or a {{buyin|buy-in}}</td></tr></tbody></table></div>
      <p>When a stock falls 10% or more from the previous close, the {{ssr|short sale restriction}} applies for the rest of that day and the next. You can then short only above the best bid.</p>
      <p class="src">U.S. rules, checked December 2026: <a href="https://www.sec.gov/rules-regulations/fee-rate-advisories/2026-2">SEC fee rate</a> (it can change once the SEC’s 2027 budget passes), <a href="https://www.finra.org/sites/default/files/2026-09/SR-FINRA-2026-021.pdf">FINRA fee</a>, <a href="https://www.irs.gov/taxtopics/tc409">IRS Topic 409</a>, <a href="https://www.irs.gov/publications/p550">IRS Publication 550</a>, <a href="https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-51">Investor.gov on short sales</a>, <a href="https://www.sec.gov/divisions/marketreg/rule201faq.htm">SEC on Rule 201</a>. This is general information, not tax advice.</p>`,
      quiz: [
        { q: 'You sell at a $250 loss and buy the same stock back a week later. What happens to the loss for tax?', a: ['It counts in full this year', 'It is added to the new shares’ cost', 'It is lost for good'], c: 1, why: 'That is a wash sale. The loss waits inside the new shares until you sell them.' },
        { q: 'Why is a short riskier than a normal purchase of the same size?', a: ['The loss has no upper limit', 'It always costs more in fees', 'It cannot have a stop order'], c: 0, why: 'A stock you own can only fall to zero. A stock you shorted can keep rising.' }], cta: 'Add up your costs', go: 'costs' },
    { id: 'news', t: 'News, earnings and halts', lead: 'Most days price walks. Around news it jumps, and a stop cannot protect you from a price that nobody traded.', body: `
      <h2>Know what is scheduled</h2>
      <div class="scroll"><table><thead><tr><th>Event</th><th>Usual time (New York)</th><th>What tends to happen</th></tr></thead><tbody>
      <tr><td><b>Jobs and inflation reports</b></td><td>8:30 AM</td><td>The whole market can jump before the open</td></tr>
      <tr><td><b>{{fomc|Fed decision}}</b></td><td>2:00 PM, press conference 2:30 PM</td><td>Fast moves both ways, then a second move</td></tr>
      <tr><td><b>{{earnings|Company results}}</b></td><td>Before the open or after the close</td><td>One stock jumps, often far past any stop</td></tr>
      <tr><td><b>Surprises</b></td><td>Any time</td><td>Spreads widen and waiting orders vanish</td></tr></tbody></table></div>
      <p>Check the {{calendar|economic calendar}} and the results date of your stock every morning. A simple rule: no new trades in the last 15 minutes before a scheduled report, and never hold a day trade through company results.</p>
      <h2>What a jump does to a stop</h2>
      ${w('jump')}
      <h2>Outside regular hours</h2>
      <p>In {{premarket|premarket}} and {{afterhours|after-hours}} trading, fewer people take part. Spreads are wide, small orders move price, and many brokers accept only limit orders. Your normal stop order may not work at all, so ask your broker.</p>
      <h2>When trading stops</h2>
      <ul><li><b>One stock, moving too fast:</b> {{luld|limit up-limit down}} pauses it for five minutes.</li><li><b>One stock, news coming:</b> a {{halt|halt}} with no fixed end. It often reopens at a very different price.</li><li><b>The whole market:</b> the {{breaker|circuit breaker}} stops everything for 15 minutes when the S&P 500 is down 7% or 13% before 3:25 PM, and for the rest of the day at 20%.</li></ul>
      <p>You cannot sell during any of these. Your protection is a smaller position before it happens.</p>
      <p class="src">Sources, checked December 2026: <a href="https://www.investor.gov/introduction-investing/investing-basics/glossary/stock-market-circuit-breakers">Investor.gov on circuit breakers</a> and <a href="https://www.finra.org/investors/insights/guardrails-market-volatility">FINRA on market guardrails</a>.</p>`,
      quiz: [
        { q: 'You hold 100 shares at $50 with a stop at $49. Results come out and it opens at $42. About what do you lose?', a: ['$100', '$800', '$0 until you sell'], c: 1, why: 'The stop becomes a market order at the next price anyone trades, which is about $42. That is $8 a share.' },
        { q: 'Your stock is halted for news while you hold it. What can you do?', a: ['Wait until trading reopens', 'Sell with a market order', 'Sell after five minutes'], c: 0, why: 'A news halt has no fixed length. Only position size protects you here.' }], go: 'lab-news' },
    { id: 'rules', t: 'U.S. rules after June 2026', lead: 'The $25,000 pattern day trader minimum is gone from FINRA’s rules. A margin test during the day replaced it.', body: `
      <h2>What changed on June 4, 2026</h2>
      <div class="scroll"><table><thead><tr><th></th><th>Old rule</th><th>New rule</th></tr></thead><tbody>
      <tr><td><b>Label</b></td><td>Four or more {{daytrade|day trades}} in five business days could make you a {{pdt|Pattern Day Trader}}</td><td>No label and no trade counting</td></tr>
      <tr><td><b>Minimum</b></td><td>$25,000 to keep day trading on margin</td><td>The standard margin minimum, typically $2,000 at brokers</td></tr>
      <tr><td><b>Limit</b></td><td>Special day-trading requirements</td><td>Your account must cover its positions during the day: {{excess|intraday margin excess}}</td></tr></tbody></table></div>
      <h2>Margin excess in plain terms</h2>
      <p>With {{margin|margin}} you trade partly with borrowed money, so you must keep enough of your own in the account. The amount above that requirement is your excess. If a trade leaves you short, you have an {{deficit|intraday margin deficit}}.</p>
      ${w('margin')}
      <h2>If you run a deficit</h2>
      <p>You are expected to fix it as promptly as possible, by adding money or reducing positions. If you make a habit of being late and leave one unmet past the fifth business day, your broker must stop you from adding margin debt or short positions for up to 90 days. Small deficits, up to the lesser of 5% of equity or $1,000, do not count toward that habit.</p>
      <h2>Your broker may not have switched yet</h2>
      <p>Firms can phase the change in until <b>October 20, 2027</b>. Until yours switches, it may still apply the old $25,000 rule. Brokers can also set stricter limits of their own. Ask before you rely on the new rule.</p>
      <p class="note">These margin rules apply to margin accounts. Cash accounts do not borrow, but you still have to wait for sales to settle before reusing the money freely.</p>
      <p class="src">Sources, checked December 2026: <a href="https://www.finra.org/rules-guidance/notices/26-10">FINRA Regulatory Notice 26-10</a> and <a href="https://us.etrade.com/knowledge/library/margin/pattern-day-trading-rule-change">E*TRADE’s summary of the change</a>. This page simplifies them. Read the originals before acting.</p>`,
      quiz: [
        { q: 'What replaced the PDT label and its $25,000 minimum?', a: ['A limit of three day trades per week', 'Margin rules based on your positions', 'A lower $10,000 minimum for everyone'], c: 1, why: 'The test is now whether your account covers its positions during the day.' },
        { q: 'It is early 2027 and your broker still limits you under the old rule. Is that possible?', a: ['Yes, firms have until October 20, 2027', 'No, all firms switched on June 4, 2026', 'No, unless your account is under $2,000'], c: 0, why: 'FINRA allowed a phase-in period, so check with your own broker.' }], go: 'lab-margin' },
  ]},
  { id: 'mind', t: 'Journal and psychology', s: 'Notice what you do under pressure, and write it down.', lessons: [
    { id: 'emotions', t: 'FOMO, revenge and hesitation', lead: 'Most beginners know their rules. Pressure is what makes them break the rules.', body: `
      <h2>Three habits to catch</h2>
      <div class="trio"><div><b>FOMO</b><p>Price runs without you, so you jump in late, far from any sensible stop.</p><p><i>Counter:</i> if you missed the entry, the trade is over. Wait for a pullback.</p></div><div><b>Revenge trading</b><p>A loss stings, so you trade again at once, often bigger.</p><p><i>Counter:</i> after a loss, wait at least three candles.</p></div><div><b>Hesitation</b><p>Your setup appears, but you freeze. Then you chase it.</p><p><i>Counter:</i> cut your size until pressing the button feels boring.</p></div></div>
      <h2>Name it before you trade it</h2>
      <p>Writing one word about how you feel puts a short pause between the urge and the order. The simulator asks for that word every time. It also warns you when your timing looks like {{fomo|FOMO}} or {{revenge|revenge}}.</p>`,
      quiz: [
        { q: 'You lose a trade and want to re-enter at double size right away. What is this?', a: ['Averaging down', 'Revenge trading', 'Scaling in early'], c: 1, why: 'The trigger is the loss, not a new setup.' },
        { q: 'A stock is up five big candles in a row and you are not in. Best plan?', a: ['Wait for a pullback or let it go', 'Buy now with a much wider stop', 'Short it, since it must fall soon'], c: 0, why: 'Entering late puts your stop far away. There will be other setups.' }], go: 'simulator-spike' },
    { id: 'plan', t: 'Your trading plan and daily routine', lead: 'Decide while you are calm. An if-then rule makes the choice before the pressure arrives.', body: `
      <h2>Why “if-then” works better than “I will be careful”</h2>
      <p>An {{ifthen|if-then rule}} names the exact moment and the exact action. “If I am down 3R, then I stop for the day” leaves nothing to argue about. “I will be disciplined” leaves everything.</p>
      <h2>Choose three to five</h2>
      <p>The simulator checks these on every trade you plan, and tells you at the end how often you kept them.</p>
      ${w('plan')}
      <h2>A routine that fits in 20 minutes</h2>
      <ol class="steps"><li><b>Before the open (10 minutes).</b> Check the news calendar. Mark two or three levels on the bigger chart. Write a {{watchlist|watchlist}} of at most three stocks.</li><li><b>Before each trade (1 minute).</b> Say the setup, the stop, the target and the size out loud. If one is missing, pass.</li><li><b>After each trade (1 minute).</b> Log the rules you kept before you look at the money.</li><li><b>After the close (5 minutes).</b> Write one sentence: what will I do the same tomorrow?</li><li><b>Once a week.</b> Look for the rule you break most. Fix only that one.</li></ol>
      <h2>Rules change on weekends</h2>
      <p>Never change a rule during a session. In the middle of a trade, every rule looks too strict.</p>`,
      quiz: [
        { q: 'Which rule can you actually follow under pressure?', a: ['I will not take bad trades today', 'If I lose twice, then I take a 30-minute break', 'I will stay disciplined after I take any loss'], c: 1, why: 'It names a moment you can see and an action you can do. The others leave the decision for later.' },
        { q: 'You are down 3R and your rule says stop, but a great setup appears. What now?', a: ['Take it at half the usual size', 'Take it, then stop for the day', 'Stop, and review the rule on the weekend'], c: 2, why: 'A rule you can bend in the moment is not a rule. Great setups appear every week.' }], cta: 'Trade with your rules', go: 'simulator-plan' },
    { id: 'journal', t: 'Journal the process, not only the profit', lead: 'Profit on one trade is mostly luck. Following your rules is something you control.', body: `
      ${w('grid')}
      <h2>What to write down</h2>
      <ul><li><b>The {{setup|setup}}:</b> which one, and what would prove it wrong.</li><li><b>How you felt</b> going in and coming out.</li><li><b>Which rules you kept.</b> Yes or no, without excuses.</li><li><b>The result in {{r|R}}.</b> Last, not first.</li></ul>
      <h2>Review in batches</h2>
      <p>Look back after 20 or more trades. Compare trades where you followed every rule with trades where you did not. Then change one thing at a time.</p>`,
      quiz: [
        { q: 'You broke three rules and made money. How should you log it?', a: ['A good trade, because it paid off', 'A poor decision with a lucky result', 'A sign that the rules are too strict'], c: 1, why: 'Rewarding rule-breaking teaches you to repeat it.' },
        { q: 'When is a journal most useful?', a: ['When you review a batch of trades', 'Right after one unusually big win', 'Only on days when you lose money'], c: 0, why: 'Patterns in your behavior show up over many entries.' }], go: 'simulator' },
  ]},
  ICT_MODULE,
  { id: 'nochart', t: 'Trading without a chart', s: 'Pricing, volatility and order flow: reading the numbers that a chart is drawn from.', lessons: [
    { id: 'pricing', t: 'Pricing: what is it worth right now?', lead: 'A chart shows the last trade. A quote shows what you can get now, what it costs, and which way it leans.', body: `
      <h2>There are always two prices</h2>
      <p>Buyers wait at the {{bid|bid}} and sellers at the {{ask|ask}}. The {{mid|midpoint}} between them is a first guess at the {{fair|fair price}}. If you buy at the ask, you start half a spread behind it.</p>
      <h2>Which way does the quote lean?</h2>
      <p>Look at how many shares wait on each side. If 5,000 are wanted at the bid and only 500 offered at the ask, the ask runs out first. The {{wmid|weighted midpoint}} puts a number on that.</p>
      ${w('fair')}
      <p>This is a lean for the next second or two, not a forecast. Waiting orders can be canceled at any moment.</p>
      <h2>What else sets the price?</h2>
      <p>Most stocks move with the market. Subtract that first. If the market is up 1.0% and your stock is up 0.2%, it is weak, even though it is green. This is its {{relstr|strength against the market}}. Some stocks usually move more than the market and some less, so compare with what is normal for yours.</p>
      <h2>Is it worth the cost?</h2>
      <p>Compare the spread with the distance to your stop. A 2-cent spread on a 40-cent stop costs 5% of your risk. On a 5-cent stop it costs 40%.</p>`,
      quiz: [
        { q: 'Bid $30.00 for 400 shares, ask $30.02 for 4,000 shares. Which way does the quote lean?', a: ['Up, toward the ask', 'Down, toward the bid', 'It does not lean at all'], c: 1, why: 'Few buyers and many sellers are waiting. The bid runs out first.' },
        { q: 'The market falls 1.5% and your stock falls 0.2%. What does that say about the stock?', a: ['It is weak today', 'It is only following along', 'It is strong today'], c: 2, why: 'It held up while most stocks fell. Compare with the market before you judge a move.' }], cta: 'Practice pricing', go: 'desk-pricing' },
    { id: 'volatility', t: 'Volatility: how far could it move?', lead: 'You cannot know the direction. You can know what a normal distance looks like, and that sets your stop, target and size.', body: `
      <h2>Past and expected</h2>
      <p>{{hv|Realized volatility}} measures how much price has moved. {{iv|Implied volatility}} is what option prices say about how much it may move. Neither tells you the direction. The best-known example is the {{vix|VIX}}, the market’s 30-day estimate for the S&P 500.</p>
      <h2>The rule of 16</h2>
      <p>Volatility is quoted per year. Divide by 16 to get a normal day. (There are about 252 trading days in a year, and the square root of 252 is about 16.) A stock with 32% volatility has a normal day of about 2%.</p>
      ${w('vol')}
      <p>Shorter holds move less, but not in proportion. A quarter of the time gives about half the move, because distance grows with the square root of time.</p>
      <h2>Use it three ways</h2>
      <ul><li><b>Stop:</b> put it further away than one ordinary swing, or noise will hit it.</li><li><b>Target:</b> check how much of a typical day is already used. After 95%, you need an unusual day.</li><li><b>Size:</b> if the stop has to be twice as wide, trade half the shares.</li></ul>
      <p class="note">“Normal” covers about two days in three if moves follow a bell curve. Real markets have more extreme days than that. Never treat the {{expmove|expected move}} as a limit.</p>
      <p class="src">Source: <a href="https://www.cboe.com/insights/posts/inside-volatility-trading-breaking-down-the-vix-index-and-its-correlation-to-the-s-p-500-index">Cboe on the VIX and the rule of 16</a>.</p>`,
      quiz: [
        { q: 'A $100 stock has 48% yearly volatility. What is a normal day’s move?', a: ['About $3', 'About $0.50', 'About $48'], c: 0, why: '48 ÷ 16 = 3% a day, which is $3 on a $100 stock.' },
        { q: 'Implied volatility jumps before company results. What does that tell you?', a: ['Traders expect good results', 'Traders expect a large move', 'Traders expect weak results'], c: 1, why: 'It is about distance only. The move can go either way.' }], cta: 'Practice volatility', go: 'desk-volatility' },
    { id: 'flow', t: 'Order flow: who is in a hurry?', lead: 'Every trade has a buyer and a seller. What matters is which of them could not wait.', body: `
      <h2>Count the hurry</h2>
      <p>The {{aggressor|aggressor}} is the side that trades at once. A trade at the ask means a buyer was in a hurry. A trade at the bid means a seller was. Shares at the ask minus shares at the bid is the {{delta|delta}}.</p>
      <h2>Then ask: is price listening?</h2>
      ${w('flow')}
      <div class="scroll"><table><thead><tr><th></th><th>Price moves with them</th><th>Price stays put</th></tr></thead><tbody>
      <tr><td><b>Buyers push</b></td><td>A real advance. No large seller is in the way.</td><td>{{absorption|Absorption}}. Someone is selling to every one of them.</td></tr>
      <tr><td><b>Sellers push</b></td><td>A real decline. No large buyer is in the way.</td><td>Absorption. Someone is buying from every one of them.</td></tr></tbody></table></div>
      <h2>The other half: how much is waiting</h2>
      <p>The same push moves price further when the book is thin. Little {{depth|depth}} means a large {{impact|price impact}}. Depth shrinks around news and near the open.</p>
      <p>A <a href="https://arxiv.org/abs/1011.6402">study of 50 U.S. stocks</a> found that over short intervals, price changes were driven mainly by {{imbalance|order imbalance}} at the best bid and ask, and that the effect was smaller when more orders were waiting.</p>
      <p class="note">That study explains moves while they happen. It does not say that order flow predicts the next hour. Professionals also see this data faster than you do, so use it to confirm or reject a plan, not to win a speed race.</p>
      <h2>Do not trust everything you see</h2>
      <p>Some orders show only a small part of their real size: an {{iceberg|iceberg}}. Others are placed to mislead and then canceled: {{spoof|spoofing}}, which is illegal in the U.S. but still happens. Completed trades are better evidence.</p>`,
      quiz: [
        { q: '20,000 shares trade at the ask and 5,000 at the bid, but price does not rise. What is happening?', a: ['Buyers have already stopped buying', 'A large seller is absorbing them', 'The tape is showing old trades'], c: 1, why: 'Buyers are in a hurry and still get nowhere, so someone is selling them all they want.' },
        { q: 'The same amount of buying moves price three times as far as an hour ago. What changed?', a: ['The order book is thinner', 'The buyers are much smarter', 'The spread must be smaller'], c: 0, why: 'Fewer waiting sellers means each buy reaches further up the book. Expect more slippage too.' }], cta: 'Practice order flow', go: 'desk-flow' },
    { id: 'board', t: 'A whole trade from numbers alone', lead: 'Five questions, in order. One “no” means you pass.', body: `
      <h2>The five questions</h2>
      <ol class="steps"><li><b>News: is anything due in the next 30 minutes?</b> If so, pass.</li><li><b>Cost: is the spread under 10% of my stop distance?</b> If not, the trade starts too far behind.</li><li><b>Room: is less than 80% of a typical day’s range used?</b> If not, you are late.</li><li><b>Flow: is one side at least twice as busy, and is price moving its way?</b> If price is stuck, someone large disagrees.</li><li><b>Strength: does the stock also beat the market in that direction?</b> For a short, it should be weaker than the market.</li></ol>
      <p>Five yeses give you a direction. The stop comes from volatility, the size comes from the stop, and the target comes from the room that is left.</p>
      <h2>One worked example</h2>
      ${w('board')}
      <h2>What you give up</h2>
      <p>Without a chart you do not see old highs and lows, where other people’s stops sit. With only a chart you do not see cost, hurry or news. The strongest plan uses both. Learning them apart makes sure that you can read each one.</p>
      <p class="note">The cut-offs (30 minutes, 10%, 80%, twice as busy) are this course’s practice rules. They are sensible starting points, not proven numbers, and they do not promise a profit. Test them on paper first.</p>`,
      quiz: [
        { q: 'Four answers are yes, but the Fed decision is in 15 minutes. What do you do?', a: ['Trade at half of the usual size', 'Trade with a wider stop order', 'Pass and look again afterward'], c: 2, why: 'A jump on the news ignores your stop. Four good answers do not cancel that.' },
        { q: 'You need a $0.40 stop and the spread is $0.10. Why pass?', a: ['The spread is a quarter of your risk', 'The stop is too far from the price', 'The stock has no room left today'], c: 0, why: '0.10 ÷ 0.40 = 25%, well above the 10% limit. You would pay a lot just to get in and out.' }], cta: 'Make the full decision', go: 'desk-board' },
  ]},
];
const LESSONS = MODULES.flatMap(m => m.lessons.map(l => Object.assign(l, { m })));
const LABS = [
  ['today', 'Today', 'About ten minutes: reviews, one real chart, one lesson'],
  ['patterns', 'Pattern school', 'Every common pattern: why it forms, what comes next, and how to spot a messy one'],
  ['review', 'Daily review', 'Twelve quick questions, timed so that you remember'],
  ['weak', 'Weak spots', 'What you miss most, with practice for it'],
  ['vocab', 'Vocab quiz', 'Ten words at a time, from any topic'],
  ['drills', 'Lookalike drills', 'Tell apart patterns that look alike'],
  ['desk', 'Numbers desk', 'Trade from prices, volatility and order flow, with no chart'],
  ['test', 'Sealed test', 'Twenty real charts you never practice on, once every four weeks'],
  ['week', 'Weekly challenge', 'The same ten charts for all three of you, and one idea to explain'],
  ['ready', 'Readiness check', 'Three checks to pass before you use real money'],
  ['builder', 'Candle builder', 'Shape a candle from its four prices'],
  ['playground', 'Chart playground', 'Turn tools on and off, with an overload check'],
  ['draw', 'Drawing practice', 'Trendlines, Fibonacci levels and pitchforks on a fresh chart'],
  ['setups', 'Spot the Setup', 'Real and simulated charts. Mark a plan, get it graded, then see the ending'],
  ['ict', 'ICT concept explorer', 'All 30 smart money terms, each drawn on a chart'],
  ['risk', 'Position size calculator', 'Shares, risk and R for any trade idea'],
  ['odds', 'Luck or edge?', 'How often a strategy ends ahead, and how long it can lose'],
  ['costs', 'Trading costs', 'What one trade costs, and what that adds up to in a year'],
  ['orders', 'Order types', 'Send each order into calm and wild markets'],
  ['simulator', 'Replay simulator', 'Paper-trade a session, candle by candle, with a coach beside you'],
  ['journal', 'Trading journal', 'Setups, emotions and rules you kept'],
  ['glossary', 'Glossary', 'Every term in plain English'],
  ['backup', 'Back up or move progress', 'Keep a copy, or take it to a new phone'],
];
const SETUP_NAMES = ['Flag', 'Breakout', 'Pullback', 'Support or resistance bounce', 'Sweep and reclaim', 'Return to a fair value gap', 'Wedge', 'No clear setup'];
const FEELINGS = ['Calm', 'FOMO', 'Revenge', 'Hesitant', 'Overconfident', 'Bored'];
const RULES = ['I waited for a setup I know', 'I risked no more than I planned', 'I never moved my stop further away', 'I exited by my plan, not a feeling'];
