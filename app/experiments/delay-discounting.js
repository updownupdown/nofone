import { h } from '../kit.js';
import { shuffle, mean, clamp } from '../stats.js';
import { C } from '../charts.js';

// Three reward sizes, eight choices each, interleaved. Each size runs its own staircase on log10 k.
const SIZES = [
  { k: 'small', label: 'Small', base: 40, jitter: [30, 35, 40, 45, 50], round: 1 },
  { k: 'medium', label: 'Medium', base: 400, jitter: [300, 350, 400, 450, 500], round: 5 },
  { k: 'large', label: 'Large', base: 2000, jitter: [1500, 1750, 2000, 2250, 2500], round: 25 },
];
const PER_SIZE = 8;
const DELAYS = [
  { d: 7, text: 'in 1 week' }, { d: 14, text: 'in 2 weeks' }, { d: 30, text: 'in 1 month' }, { d: 60, text: 'in 2 months' },
  { d: 90, text: 'in 3 months' }, { d: 180, text: 'in 6 months' }, { d: 365, text: 'in 1 year' },
];
const LOGK_MIN = -4.5, LOGK_MAX = 0.5;

const money = (v) => `$${Math.round(v).toLocaleString('en-CA')}`;
/** k to a readable string, keeping two significant figures. */
export function fmtK(k) {
  if (!isFinite(k) || k <= 0) return '–';
  if (k >= 0.1) return k.toFixed(2);
  const digits = Math.max(2, 1 - Math.floor(Math.log10(k)));
  return k.toFixed(digits);
}
const pctToday = (k, D) => 100 / (1 + k * D);

/**
 * Kirby-style consistency fit: the k (on a log scale) that agrees with the most choices.
 * trials: [{kItem, now}] where choosing now means k >= kItem, waiting means k <= kItem.
 */
export function fitK(trials) {
  if (!trials.length) return { k: NaN, consistency: NaN };
  const ks = [...new Set(trials.map((t) => t.kItem))].sort((a, b) => a - b);
  // Candidate intervals: below the smallest, between neighbours, above the largest.
  const edges = [ks[0] / 3, ...ks, ks[ks.length - 1] * 3];
  let best = -1, ties = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const lo = edges[i], hi = edges[i + 1];
    const mid = Math.sqrt(lo * hi);
    let n = 0;
    for (const t of trials) if (t.now ? t.kItem < mid : t.kItem > mid) n++;
    if (n > best) { best = n; ties = [mid]; } else if (n === best) ties.push(mid);
  }
  const logk = mean(ties.map(Math.log10));
  return { k: 10 ** logk, consistency: best / trials.length };
}

/** Choose a delay that makes the next offer informative for the current estimate. */
function chooseDelay(k, usedCounts) {
  const ok = DELAYS.filter((x) => { const r = 1 / (1 + k * x.d); return r >= 0.25 && r <= 0.92; });
  if (!ok.length) return 1 / (1 + k * 365) > 0.92 ? DELAYS[DELAYS.length - 1] : DELAYS[0];
  const least = Math.min(...ok.map((x) => usedCounts[x.d] || 0));
  const pool = ok.filter((x) => (usedCounts[x.d] || 0) === least);
  return pool[Math.floor(Math.random() * pool.length)];
}

function curveFigure(trials, fits) {
  const W = 330, H = 210, L = 38, R = W - 10, T = 12, B = H - 30, DMAX = 365;
  const X = (d) => L + (d / DMAX) * (R - L), Y = (p) => T + (1 - p / 100) * (B - T);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Your discount curves: how much a delayed reward is worth to you today, by delay, with each of your choices marked.">`;
  for (const p of [0, 25, 50, 75, 100]) s += `<line x1="${L}" x2="${R}" y1="${Y(p).toFixed(1)}" y2="${Y(p).toFixed(1)}" stroke="${C.grid}"/><text x="${L - 6}" y="${Y(p).toFixed(1)}" font-size="11" font-family="Outfit, sans-serif" fill="${C.mute}" text-anchor="end" dominant-baseline="central">${p}%</text>`;
  for (const [d, lab] of [[0, 'now'], [90, '3 mo'], [180, '6 mo'], [365, '1 yr']]) s += `<text x="${X(d).toFixed(1)}" y="${B + 15}" font-size="11" font-family="Outfit, sans-serif" fill="${C.mute}" text-anchor="middle">${lab}</text>`;
  s += `<text x="${(L + R) / 2}" y="${H - 2}" font-size="11" font-family="Outfit, sans-serif" fill="${C.mute}" text-anchor="middle">Delay</text>`;
  const cols = { small: C.amber, medium: C.faint, large: C.teal };
  for (const sz of SIZES) {
    const k = fits[sz.k]?.k; if (!isFinite(k)) continue;
    let d = '';
    for (let i = 0; i <= 60; i++) { const day = (i / 60) * DMAX; d += `${i ? 'L' : 'M'}${X(day).toFixed(1)},${Y(pctToday(k, day)).toFixed(1)}`; }
    s += `<path d="${d}" fill="none" stroke="${cols[sz.k]}" stroke-width="${sz.k === 'medium' ? 1.6 : 2.2}" ${sz.k === 'medium' ? 'stroke-dasharray="4 4"' : ''}/>`;
  }
  for (const t of trials) {
    const x = X(t.D), y = Y((100 * t.V) / t.A), col = cols[t.size];
    s += t.now ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${col}"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="#fff" stroke="${col}" stroke-width="1.6"/>`;
  }
  return s + '</svg>';
}

function monthBars(fits) {
  const W = 330, H = 150, L = 8, R = W - 8, top = 22, B = H - 40;
  const items = SIZES.map((sz) => ({ sz, v: isFinite(fits[sz.k]?.k) ? pctToday(fits[sz.k].k, 30) : NaN }));
  const bw = 72, gap = (R - L - 3 * bw) / 2;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="What a reward one month away is worth to you today, for small, medium and large amounts: ${items.map((i) => `${i.sz.label} ${Math.round(i.v)}%`).join(', ')}">`;
  s += `<line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="${C.line}"/>`;
  items.forEach((it, i) => {
    const x = L + i * (bw + gap), v = isFinite(it.v) ? it.v : 0, y = top + (1 - v / 100) * (B - top);
    s += `<rect x="${x}" y="${top}" width="${bw}" height="${B - top}" rx="6" fill="${C.grid}"/>`;
    s += `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${(B - y).toFixed(1)}" rx="6" fill="${[C.amber, C.faint, C.teal][i]}"/>`;
    s += `<text x="${x + bw / 2}" y="${top - 7}" font-size="12" font-family="Outfit, sans-serif" fill="${C.ink}" font-weight="600" text-anchor="middle">${isFinite(it.v) ? `${Math.round(it.v)}%` : '–'}</text>`;
    s += `<text x="${x + bw / 2}" y="${B + 15}" font-size="12" font-family="Outfit, sans-serif" fill="${C.ink2}" text-anchor="middle">${it.sz.label}</text>`;
    s += `<text x="${x + bw / 2}" y="${B + 30}" font-size="11" font-family="Outfit, sans-serif" fill="${C.mute}" text-anchor="middle">about ${money(it.sz.base)}</text>`;
  });
  return s + '</svg>';
}

export default {
  id: 'delay-discounting',
  title: 'Delay discounting',
  category: 'judgement',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Money now or more money later? Your answers measure how steeply you discount the future.',
  intro: `<p>You'll make 24 quick choices between a smaller amount of money <b>today</b> and a larger amount <b>later</b>, like $54 today or $80 in a month.</p>
    <p>The money is imaginary, but answer as if it were real and you would actually receive it. There are no right answers: just pick the one you would prefer.</p>
    <p style="font-size:14px;color:var(--mute)">The amounts adjust to your answers, so take each choice on its own.</p>`,
  finding: {
    summary: `<p>Most people would rather have $100 today than $100 in a year, and many would take $100 today over $150 in a year. Psychologists call the drop in a reward's value with delay <b>delay discounting</b>. How steeply it drops is a stable personal trait, and one of the most studied in behavioural science.</p>
      <p>In 1987 James Mazur, working with pigeons, showed that the value of a delayed reward is described well by a simple <b>hyperbola</b>: V = A / (1 + kD), where A is the amount, D the delay and k the discount rate. A larger k means a steeper fall, more impatience. The hyperbola falls fast at first and then flattens, which explains a familiar inconsistency: many people prefer $50 today to $60 next week, yet prefer $60 in 53 weeks to $50 in 52 weeks.</p>
      <p>In 1999 Kris Kirby, Nancy Petry and Warren Bickel gave a 27-item questionnaire of choices like yours to 56 heroin users and 60 matched controls. On average the heroin users' discount rates were <b>twice</b> those of controls. Steep discounting has since been linked to smoking, problem drinking, gambling and lower savings. A further finding across many studies is the <b>magnitude effect</b>: people discount large rewards less steeply than small ones.</p>`,
  },
  replication: {
    status: 'measure',
    label: 'A reliable measure',
    text: `<p>Delay discounting is a measure rather than a single claim, and it behaves like a stable trait. In a 2009 study Kirby retested students with the same questionnaire: discount rates correlated at about .77 after five weeks and roughly .6 to .7 after about a year, comparable to personality traits.</p>
      <p>The hyperbola fits most people better than the exponential curve used in standard economics, the magnitude effect is consistently found, and choices about imaginary money give similar discount rates to choices about real money. Links with addiction are robust across many studies, though discounting is one factor among many and does not diagnose anything on its own. Your k also shifts with circumstances such as hunger, stress or tiredness.</p>`,
  },
  sources: [
    { text: 'Kirby, K. N., Petry, N. M., & Bickel, W. K. (1999). Heroin addicts have higher discount rates for delayed rewards than non-drug-using controls. Journal of Experimental Psychology: General, 128(1), 78–87.', url: 'https://doi.org/10.1037/0096-3445.128.1.78' },
    { text: 'Mazur, J. E. (1987). An adjusting procedure for studying delayed reinforcement. In M. L. Commons, J. E. Mazur, J. A. Nevin, & H. Rachlin (Eds.), Quantitative analyses of behavior: Vol. 5. The effect of delay and of intervening events on reinforcement value (pp. 55–73). Erlbaum.' },
    { text: 'Green, L., & Myerson, J. (2004). A discounting framework for choice with delayed and probabilistic rewards. Psychological Bulletin, 130(5), 769–792.', url: 'https://doi.org/10.1037/0033-2909.130.5.769' },
    { text: 'Kirby, K. N. (2009). One-year temporal stability of delay-discount rates. Psychonomic Bulletin & Review, 16(3), 457–462.', url: 'https://doi.org/10.3758/PBR.16.3.457' },
  ],
  metric: {
    key: 'logk', label: 'Discount rate (k)', short: 'Discounting', unit: 'per day, log scale; lower is more patient', better: null,
    fmt: (v) => `k ${fmtK(10 ** v)}`,
    note: 'Your hyperbolic discount rate, plotted on a log scale. Lower means a future reward keeps more of its value for you. It is fairly stable over months, but moves with hunger, stress and mood, so look at the trend rather than one run.',
  },
  extra: {
    title: 'Reading your k',
    html: `<p>With V = A / (1 + kD), a reward loses half its value to you after 1/k days. A k of 0.01 means a reward a hundred days away is worth half as much as the same reward now. Over a year, it means you would need about 4.7 times the money to be willing to wait, an implied interest rate far beyond anything a bank offers.</p>
      <p>One practical use: if your k is steep, decisions that pit "a bit now" against "more later" (savings, subscriptions, exercise) are where planning ahead, or removing the choice, helps most.</p>`,
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><path d="M40 122 H284 M40 122 V24" stroke="currentColor" stroke-width="1.5" opacity=".35" fill="none"/><path d="M40 30 C70 72 110 92 160 101 S250 111 284 113" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M40 30 C90 52 150 66 200 72 S260 78 284 80" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 5" opacity=".55" stroke-linecap="round"/><circle cx="40" cy="30" r="6" fill="currentColor"/><g fill="currentColor"><circle cx="120" cy="95" r="4"/><circle cx="196" cy="70" r="4" opacity=".55"/></g></svg>`,

  async run(api) {
    const st = Object.fromEntries(SIZES.map((sz) => [sz.k, { logk: -2 + (Math.random() - 0.5) * 0.6, step: 0.8, n: 0 }]));
    const seq = [];
    for (const sz of SIZES) for (let i = 0; i < PER_SIZE; i++) seq.push(sz.k);
    // Shuffle, avoiding three of the same size in a row.
    let order = shuffle(seq);
    for (let pass = 0; pass < 6; pass++) for (let i = 2; i < order.length; i++) if (order[i] === order[i - 1] && order[i] === order[i - 2]) { const j = (i + 4) % order.length; [order[i], order[j]] = [order[j], order[i]]; }
    const used = {};
    const trials = [];
    for (let i = 0; i < order.length; i++) {
      api.progress(i / order.length);
      const sz = SIZES.find((s) => s.k === order[i]);
      const S = st[sz.k];
      const k = 10 ** S.logk;
      const A = sz.jitter[Math.floor(Math.random() * sz.jitter.length)];
      const del = chooseDelay(k, used);
      used[del.d] = (used[del.d] || 0) + 1;
      let V = Math.round(A / (1 + k * del.d) / sz.round) * sz.round;
      V = clamp(V, sz.round, A - sz.round);
      const kItem = (A / V - 1) / del.d;
      const t0 = performance.now();
      const v = await api.choose({
        eyebrow: `Choice ${i + 1} of ${order.length}`,
        title: 'Which would you rather have?',
        options: [
          { label: money(V), sub: 'today', value: 'now' },
          { label: money(A), sub: del.text, value: 'later' },
        ],
        columns: 2,
      });
      const now = v === 'now';
      trials.push({ size: sz.k, A, V, D: del.d, kItem: +kItem.toPrecision(4), now, secs: Math.round((performance.now() - t0) / 100) / 10 });
      // Taking the money now means your k is above this offer's; waiting means below.
      S.logk = clamp(S.logk + (now ? S.step : -S.step), LOGK_MIN, LOGK_MAX);
      S.step = Math.max(0.2, S.step * 0.6);
      S.n++;
    }
    api.progress(1);
    const fits = Object.fromEntries(SIZES.map((sz) => [sz.k, fitK(trials.filter((t) => t.size === sz.k))]));
    const all = fitK(trials);
    return {
      metrics: { logk: Math.log10(all.k), k: all.k, consistency: all.consistency },
      data: { trials, fits: Object.fromEntries(Object.entries(fits).map(([k, f]) => [k, { k: +f.k.toPrecision(4), consistency: +f.consistency.toFixed(3) }])) },
    };
  },

  report(run, runs) {
    const { trials } = run.data;
    const fits = run.data.fits;
    const k = run.metrics.k, cons = run.metrics.consistency;
    const half = 1 / k;
    const m100 = 100 / (1 + 30 * k);
    const yearX = 1 + 365 * k;
    const nowShare = trials.filter((t) => t.now).length / trials.length;
    const ks = fits.small?.k, kl = fits.large?.k;
    const magRatio = isFinite(ks) && isFinite(kl) && kl > 0 ? ks / kl : NaN;

    let style;
    if (k < 0.002) style = 'very patient: delayed money keeps almost all its value for you';
    else if (k < 0.01) style = 'fairly patient';
    else if (k < 0.04) style = 'moderately impatient';
    else if (k < 0.15) style = 'quite impatient';
    else style = 'very impatient: delayed money loses its value for you fast';

    const halfText = half >= 730 ? `more than two years` : half >= 60 ? `about ${Math.round(half / 30)} months` : `about ${Math.max(1, Math.round(half))} day${Math.round(half) === 1 ? '' : 's'}`;
    let verdict = `Your overall discount rate is k = ${fmtK(k)} per day, which reads as ${style}. To you, $100 a month from now is worth about ${money(m100)} today, and a delayed reward loses half its value after ${halfText}. Waiting a year would take about ${yearX < 10 ? yearX.toFixed(1) : Math.round(yearX)} times the money.`;
    if (isFinite(magRatio)) {
      if (magRatio > 1.5) verdict += ` You discounted small amounts more steeply than large ones (k ${fmtK(ks)} for about $40, ${fmtK(kl)} for about $2,000). That is the magnitude effect, found in most people.`;
      else if (magRatio < 0.67) verdict += ` Unusually, you discounted large amounts more steeply than small ones (k ${fmtK(kl)} for about $2,000, ${fmtK(ks)} for about $40), the reverse of the usual magnitude effect.`;
      else verdict += ` Your discounting was similar for small and large amounts, so the usual magnitude effect, where big rewards are discounted less, did not show clearly in you this time.`;
    }
    const prev = runs.filter((r) => r !== run && !r.practice && isFinite(r.metrics?.logk));
    if (prev.length) {
      const last = prev[prev.length - 1].metrics.logk, dl = run.metrics.logk - last;
      verdict += Math.abs(dl) < 0.25 ? ' That is close to your last measurement.' : dl > 0 ? ` That is steeper than last time (k ${fmtK(10 ** last)}).` : ` That is more patient than last time (k ${fmtK(10 ** last)}).`;
    }

    const kv = [
      ['Overall k', fmtK(k)],
      ['Small amounts (about $40)', isFinite(fits.small?.k) ? fmtK(fits.small.k) : '–'],
      ['Medium amounts (about $400)', isFinite(fits.medium?.k) ? fmtK(fits.medium.k) : '–'],
      ['Large amounts (about $2,000)', isFinite(fits.large?.k) ? fmtK(fits.large.k) : '–'],
      ['Choices that fit one k', `${Math.round(cons * 100)}%`],
      ['Times you took the money today', `${Math.round(nowShare * trials.length)} of ${trials.length}`],
    ];
    const lowCons = cons < 0.75;

    return {
      headline: `<div class="headline-num">${fmtK(k)}<small>discount rate k, per day</small></div>`,
      figure: `${curveFigure(trials, fits)}<div class="legend"><span><i style="background:${C.amber}"></i>small amounts</span><span><i style="background:${C.faint}"></i>medium</span><span><i style="background:${C.teal}"></i>large</span></div><div class="legend" style="margin-top:2px"><span>● took the money today</span><span>○ chose to wait</span><span>Lines: your fitted curves</span></div><div style="margin-top:14px;font-size:13px;color:var(--ink2)">What $100 a month away is worth to you today, by size of reward</div>${monthBars(fits)}`,
      verdict,
      kv,
      note: lowCons
        ? `Only ${Math.round(cons * 100)}% of your choices fit a single discount rate, so this estimate is rough. That often happens when choices are close calls or attention drifts. A repeat on another day will tell you more.`
        : 'Each run takes 24 choices, so k can easily move by a factor of two between runs. The trend across several runs is more telling than any single number.',
      showed: null,
      summary: `k = ${fmtK(k)}: $100 in a month is worth ${money(m100)} today`,
    };
  },
};
