import { h } from '../kit.js';
import { shuffle } from '../stats.js';
import { bars, C } from '../charts.js';

const RED = '#B5483E', BLACK = '#262B2A', YELLOW = '#DDB04A', UNKNOWN = '#AEB7B3';
const PRIZE = 100;

// Fixed ball positions inside a jar, so the picture is stable between screens.
function ballSpots(n, w, hgt, seed = 7) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const cols = 10, rows = Math.ceil(n / cols), dx = w / cols, dy = hgt / rows;
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    out.push([c * dx + dx / 2 + (rnd() - 0.5) * dx * 0.35 + (r % 2 ? dx * 0.18 : 0), r * dy + dy / 2 + (rnd() - 0.5) * dy * 0.3]);
  }
  return out;
}

/** A jar of balls. fills: an array of colours, one per ball (null = hidden mix). */
function jar(x, y, fills, { label, sub, mark } = {}) {
  const W = 128, H = 132, pad = 10;
  const spots = ballSpots(fills.length, W - pad * 2, H - 40, fills.length + 3);
  let s = `<g transform="translate(${x} ${y})">`;
  s += `<path d="M14 18 H${W - 14} Q${W} 22 ${W} 40 V${H - 10} Q${W} ${H} ${W - 12} ${H} H12 Q0 ${H} 0 ${H - 10} V40 Q0 22 14 18 Z" fill="#fff" stroke="${mark ? C.teal : C.ink2}" stroke-width="${mark ? 2.4 : 1.4}"/>`;
  s += `<rect x="20" y="8" width="${W - 40}" height="12" rx="4" fill="${C.line}"/>`;
  const order = shuffleSeeded(fills.map((f, i) => i), fills.length);
  spots.forEach(([bx, by], i) => {
    const f = fills[order[i]];
    s += `<circle cx="${(pad + bx).toFixed(1)}" cy="${(30 + by).toFixed(1)}" r="4.6" fill="${f || UNKNOWN}"/>`;
  });
  if (fills.some((f) => f == null)) s += `<circle cx="${W / 2}" cy="${H / 2 + 12}" r="17" fill="#fff" opacity=".92"/><text x="${W / 2}" y="${H / 2 + 19}" font-size="22" font-family="Outfit, sans-serif" font-weight="600" fill="${C.ink}" text-anchor="middle">?</text>`;
  if (label) s += `<text x="${W / 2}" y="${H + 20}" font-size="13" font-family="Outfit, sans-serif" font-weight="600" fill="${C.ink}" text-anchor="middle">${label}</text>`;
  if (sub) s += `<text x="${W / 2}" y="${H + 36}" font-size="11.5" font-family="Outfit, sans-serif" fill="${C.mute}" text-anchor="middle">${sub}</text>`;
  return s + '</g>';
}
function shuffleSeeded(a, seed) {
  let s = seed * 7919 + 13;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const fillN = (spec) => spec.flatMap(([c, n]) => Array(n).fill(c));

const URN_A = fillN([[RED, 50], [BLACK, 50]]);
const URN_B = fillN([[null, 100]]);
const URN_C = fillN([[RED, 30], [null, 60]]);

function twoUrns(markA, markB) {
  return `<svg viewBox="0 0 330 186" width="330" height="186" role="img" aria-label="Urn A holds 50 red and 50 black balls. Urn B holds 100 red and black balls in an unknown mix.">${jar(18, 4, URN_A, { label: 'Urn A', sub: '50 red, 50 black', mark: markA })}${jar(184, 4, URN_B, { label: 'Urn B', sub: 'red and black, mix unknown', mark: markB })}</svg>`;
}
function threeColour() {
  return `<svg viewBox="0 0 330 186" width="330" height="186" role="img" aria-label="Urn C holds 90 balls: 30 red, and 60 that are black or yellow in an unknown mix.">${jar(101, 4, URN_C, { label: 'Urn C', sub: '30 red, 60 black or yellow in some mix' })}</svg>`;
}
const swatch = (c) => `<span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${c};margin-right:6px;vertical-align:-1px"></span>`;

export default {
  id: 'ellsberg',
  title: 'The Ellsberg paradox',
  cover: 'Two urns',
  category: 'judgement',
  minutes: 2,
  blind: true,
  oneShot: true,
  hook: 'A few bets on coloured balls drawn from urns. Which would you rather bet on?',
  intro: `<p>You'll make a few imaginary bets. Each bet means drawing one ball from an urn without looking. If it is the colour you bet on, you win $100. If not, you get nothing.</p>
    <p>There are no trick questions and no right answers. Choose the way you really would if the money were real.</p>`,
  finding: {
    summary: `<p>In 1961 the economist Daniel Ellsberg, later famous for leaking the Pentagon Papers, described two urns. One holds 50 red and 50 black balls. The other holds 100 red and black balls in an unknown mix. Asked to bet on red, most people prefer the known urn. Asked to bet on black, they again prefer the known urn.</p>
      <p>That pair of choices cannot be explained by any belief about the unknown urn. Preferring the known urn for red implies you think the unknown urn has fewer than 50 red balls. Preferring it for black implies fewer than 50 black. Both cannot be true. What people are avoiding is not a bad probability but an unknown one. Ellsberg called this <b>ambiguity aversion</b>, and it breaks a central axiom of Leonard Savage's theory of rational choice, the sure-thing principle.</p>
      <p>His three-colour version makes the same point with one urn: 30 red balls and 60 black or yellow ones in an unknown mix. Most people prefer betting on red over black, but betting on "black or yellow" over "red or yellow", choosing the known odds both times. Adding yellow to both bets should not reverse a preference, yet it does.</p>
      <p>Ambiguity aversion has been used to explain why investors favour shares from their own country, why people shy away from unfamiliar treatments and new technologies, and why insurance against poorly understood risks commands a premium.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Ellsberg's original argument rested on informal questions to colleagues, but the pattern has since been confirmed in a great many experiments, including ones with real money. Reviews by Colin Camerer and Martin Weber in 1992, and by Stefan Trautmann and Gijs van de Kuilen in 2015, found ambiguity aversion to be the most common attitude for bets on gains of moderate likelihood like these.</p>
      <p>It is not universal. Many people are ambiguity neutral, and when the winning event is unlikely, or the stakes are losses, people are often ambiguity <i>seeking</i>. Context matters too: Craig Fox and Amos Tversky showed in 1995 that the aversion is strongest when the known and unknown urns are compared side by side, as here, and much weaker when people judge the unknown bet on its own.</p>`,
  },
  sources: [
    { text: 'Ellsberg, D. (1961). Risk, ambiguity, and the Savage axioms. Quarterly Journal of Economics, 75(4), 643–669.', url: 'https://doi.org/10.2307/1884324' },
    { text: 'Camerer, C., & Weber, M. (1992). Recent developments in modeling preferences: Uncertainty and ambiguity. Journal of Risk and Uncertainty, 5(4), 325–370.', url: 'https://doi.org/10.1007/BF00122575' },
    { text: 'Fox, C. R., & Tversky, A. (1995). Ambiguity aversion and comparative ignorance. Quarterly Journal of Economics, 110(3), 585–603.', url: 'https://doi.org/10.2307/2946693' },
    { text: 'Trautmann, S. T., & van de Kuilen, G. (2015). Ambiguity attitudes. In G. Keren & G. Wu (Eds.), The Wiley Blackwell handbook of judgment and decision making (pp. 89–116). Wiley-Blackwell.' },
  ],
  extra: {
    title: 'When to trust the feeling',
    html: `<p>Ambiguity aversion is not always a mistake. In real life, an unknown mix can mean someone else knows more than you, and avoiding situations where you might be exploited is sensible. Here, though, you chose the colour or it was set in advance, so no one could have stacked the urn against you.</p>
      <p>A useful question when you feel the pull toward the familiar option: is the unknown one actually worse, or just less known?</p>`,
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="#fff" stroke="currentColor" stroke-width="1.5"><path d="M72 28 H146 Q156 30 156 42 V122 Q156 130 148 130 H70 Q62 130 62 122 V42 Q62 30 72 28 Z"/><path d="M176 28 H250 Q260 30 260 42 V122 Q260 130 252 130 H174 Q166 130 166 122 V42 Q166 30 176 28 Z"/></g><g fill="currentColor">${Array.from({ length: 24 }, (_, i) => `<circle cx="${74 + (i % 6) * 14}" cy="${50 + Math.floor(i / 6) * 18}" r="5" opacity="${i % 2 ? 0.85 : 0.3}"/>`).join('')}${Array.from({ length: 24 }, (_, i) => `<circle cx="${178 + (i % 6) * 14}" cy="${50 + Math.floor(i / 6) * 18}" r="5" opacity=".14"/>`).join('')}</g><circle cx="213" cy="78" r="15" fill="#fff"/><text x="213" y="85" font-family="Outfit" font-size="20" font-weight="600" fill="currentColor" text-anchor="middle">?</text></svg>`,

  async run(api) {
    api.progress(0.02);
    await api.screen({
      eyebrow: 'Two urns', title: 'The urns',
      body: `<p><b>Urn A</b> holds 100 balls: exactly 50 red and 50 black.</p><p><b>Urn B</b> also holds 100 red and black balls, but nobody has told you the mix. It could be anything from all red to all black.</p><p>A bet means drawing one ball without looking. If it is your colour, you win $${PRIZE}.</p>`,
      figure: twoUrns(),
      button: 'Start',
    });
    const urnOpts = [
      { label: 'Urn A', sub: '50 red, 50 black', value: 'A' },
      { label: 'Urn B', sub: 'unknown mix', value: 'B' },
      { label: 'No preference', sub: 'either urn is fine', value: 'either' },
    ];
    const colours = Math.random() < 0.5 ? ['red', 'black'] : ['black', 'red'];
    const bets = {};
    for (let i = 0; i < 2; i++) {
      api.progress(0.1 + i * 0.15);
      const col = colours[i];
      bets[col] = await api.choose({
        eyebrow: `Bet ${i + 1} of 6`,
        title: `You win $${PRIZE} if you draw a ${col} ball`,
        body: `<p>${swatch(col === 'red' ? RED : BLACK)}Which urn would you rather draw from?</p>`,
        figure: twoUrns(),
        options: urnOpts,
      });
    }

    // Prices for each urn, in random order. The person picks the colour, so neither urn can be stacked against them.
    const priceOrder = shuffle(['A', 'B']);
    const ce = {};
    for (let i = 0; i < 2; i++) {
      api.progress(0.4 + i * 0.15);
      const u = priceOrder[i];
      ce[u] = await api.slider({
        eyebrow: `Bet ${i + 3} of 6`,
        title: `A bet on urn ${u}`,
        body: `<p>You own a bet on <b>urn ${u}</b> (${u === 'A' ? '50 red, 50 black' : 'red and black in an unknown mix'}). You choose the colour, then draw one ball. If it matches, you win $${PRIZE}.</p><p>Someone offers to buy the bet from you. What is the <b>smallest</b> sure amount you would accept instead of playing?</p>`,
        min: 0, max: PRIZE, step: 1, value: 50, format: (v) => `$${v}`, label: 'Drag to set your price', button: 'Sell for this or more',
      });
    }

    // The three-colour urn.
    api.progress(0.7);
    await api.screen({
      eyebrow: 'One more urn', title: 'Urn C',
      body: `<p>Urn C holds 90 balls. <b>30 are red.</b> The other 60 are black or yellow, in a mix nobody has told you: anything from 60 black to 60 yellow.</p><p>Two last bets, again for $${PRIZE}.</p>`,
      figure: threeColour(),
      button: 'Continue',
    });
    api.progress(0.78);
    const g1 = await api.choose({
      eyebrow: 'Bet 5 of 6', title: 'Which bet would you rather have?', figure: threeColour(),
      options: [
        { label: 'Win if the ball is red', sub: '30 of the 90 balls', value: 'red' },
        { label: 'Win if the ball is black', sub: 'somewhere between 0 and 60 balls', value: 'black' },
        { label: 'No preference', value: 'either' },
      ],
    });
    api.progress(0.9);
    const g2 = await api.choose({
      eyebrow: 'Bet 6 of 6', title: 'And now?', figure: threeColour(),
      options: [
        { label: 'Win if the ball is red or yellow', sub: 'somewhere between 30 and 90 balls', value: 'ry' },
        { label: 'Win if the ball is black or yellow', sub: 'exactly 60 of the 90 balls', value: 'by' },
        { label: 'No preference', value: 'either' },
      ],
    });
    api.progress(1);

    const known = (bets.red === 'A') + (bets.black === 'A'), unknown = (bets.red === 'B') + (bets.black === 'B');
    return {
      metrics: { premium: ce.A - ce.B, knownChoices: known },
      data: { bets, colours, ce, priceOrder, three: { g1, g2 }, known, unknown },
      cond: 'two urns and three colours',
    };
  },

  report(run) {
    const d = run.data, { bets, ce } = d;
    const premium = ce.A - ce.B;
    const both = bets.red === 'A' && bets.black === 'A';
    const seek = bets.red === 'B' && bets.black === 'B';
    const neutral = bets.red === 'either' && bets.black === 'either';
    const split = (bets.red === 'A' && bets.black === 'B') || (bets.red === 'B' && bets.black === 'A');
    const { g1, g2 } = d.three;
    const classic3 = g1 === 'red' && g2 === 'by';
    const reverse3 = g1 === 'black' && g2 === 'ry';
    const leanA = (bets.red === 'A') + (bets.black === 'A') > (bets.red === 'B') + (bets.black === 'B');
    const consistent3 = (g1 === 'red' && g2 === 'ry') || (g1 === 'black' && g2 === 'by');

    let verdict;
    if (both) verdict = 'You chose urn A, the known 50:50 urn, whether you were betting on red or on black. That is the Ellsberg pattern, and the most common choice. It cannot come from a belief about urn B: if you thought it held fewer than 50 red balls, you should have bet on black from it. You were avoiding not worse odds, but unknown ones.';
    else if (seek) verdict = 'You chose urn B, the unknown one, for both colours. That is ambiguity seeking: the reverse of the classic pattern, and a minority choice for bets like these, though not a rare one.';
    else if (neutral) verdict = 'You had no preference between the urns for either colour. That is what standard decision theory says a reasonable person should feel. Plenty of people answer this way, though fewer than prefer the known urn.';
    else if (split) verdict = `You chose one urn for red and the other for black. That is perfectly consistent: it simply means you guessed urn B leans toward ${bets.red === 'B' ? 'red' : 'black'}. It shows no aversion to the unknown in itself.`;
    else {
      verdict = leanA ? 'You leaned toward the known urn: once by choice, once with no preference. A mild version of the classic pattern.' : 'You leaned toward the unknown urn: once by choice, once with no preference. A mild taste for ambiguity, the reverse of the usual pattern.';
    }
    if (premium > 0) verdict += ` You priced the known urn $${premium} higher than the unknown one, even though you could pick your colour in both.`;
    else if (premium < 0) verdict += ` You priced the unknown urn $${-premium} higher than the known one.`;
    else verdict += ' You priced both urns the same.';
    if (classic3) verdict += ' With the three-colour urn you again took the known odds both times (red, then black or yellow), which breaks the sure-thing principle in the same way.';
    else if (reverse3) verdict += ' With the three-colour urn you took the unknown odds both times (black, then red or yellow), the mirror image of the classic pattern.';
    else if (consistent3) verdict += ' Your two bets on the three-colour urn were consistent with a single belief about the mix.';

    const g1Text = { red: 'Red', black: 'Black', either: 'No preference' }[g1];
    const g2Text = { ry: 'Red or yellow', by: 'Black or yellow', either: 'No preference' }[g2];
    const urnText = (v) => ({ A: 'Urn A (known)', B: 'Urn B (unknown)', either: 'No preference' }[v]);

    const head = premium > 0 ? `$${premium}<small>less for the unknown urn</small>` : premium < 0 ? `$${-premium}<small>more for the unknown urn</small>` : `$0<small>difference between the urns</small>`;
    return {
      headline: `<div class="headline-num">${head}</div>`,
      figure: `${bars({
        items: [{ label: 'Urn A', sub: 'known 50:50', value: ce.A, color: C.teal }, { label: 'Urn B', sub: 'unknown mix', value: ce.B, color: C.tealM }],
        fmt: (v) => `$${Math.round(v)}`, max: 100, ref: 50, h: 200,
        aria: `Your selling price for a $100 bet: urn A $${ce.A}, urn B $${ce.B}`,
      })}<div class="legend"><span>Your selling price for each $100 bet. Dashed line: $50, the bet's average payout in both urns.</span></div>`,
      verdict,
      kv: [
        ['Betting on red', urnText(bets.red)],
        ['Betting on black', urnText(bets.black)],
        ['Urn C, first bet', g1Text],
        ['Urn C, second bet', g2Text],
      ],
      note: 'In both urns, with you choosing the colour, a $100 bet has by symmetry the same 50% chance of paying out. A price below $50 for both reflects ordinary caution about risk; a gap between them reflects ambiguity. These were imaginary stakes and a handful of choices, so take this as a sketch of your attitude rather than a measurement.',
      showed: both,
      summary: both ? `Known urn both times; priced the unknown $${Math.max(0, premium)} lower` : seek ? 'Unknown urn both times' : neutral ? 'No preference between the urns' : split ? 'Different urns for each colour' : leanA ? 'Leaned toward the known urn' : 'Leaned toward the unknown urn',
    };
  },
};
