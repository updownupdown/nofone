import { h, trialLayout } from '../kit.js';
import { mean, median, shuffle } from '../stats.js';
import { profile, legend, C } from '../charts.js';

const TEAL = '#3A9C93', DARK = '#1C2321';
const RATIOS = [1.1, 1.2, 1.33, 1.5, 2];
const PER_RATIO = 12, FLASH = 300, R0 = 6.6, FIELD = 300, RAD = 136;
const TYPICAL_W = 0.22; // mean for young adults across 47 samples (Guillaume & Van Rinsveld, 2018)

/** erfc via Abramowitz and Stegun 7.1.26 (max error about 1.5e-7). */
function erfc(x) {
  const z = Math.abs(x), t = 1 / (1 + 0.3275911 * z);
  const y = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-z * z);
  return x >= 0 ? y : 2 - y;
}
/** Probability of a correct choice for counts a and b with Weber fraction w (Halberda et al. 2008 model). */
export const pCorrect = (a, b, w) => 1 - 0.5 * erfc(Math.abs(a - b) / (Math.SQRT2 * w * Math.sqrt(a * a + b * b)));

/** Grid-search maximum-likelihood Weber fraction. trials: [{a, b, ok}] */
function fitW(trials) {
  let best = { w: NaN, ll: -Infinity };
  for (let w = 0.04; w <= 1.5 + 1e-9; w += 0.005) {
    let ll = 0;
    for (const t of trials) {
      const p = Math.min(0.985, Math.max(0.5, pCorrect(t.a, t.b, w))); // small ceiling for lapses
      ll += Math.log(t.ok ? p : 1 - p);
    }
    if (ll > best.ll) best = { w: Math.round(w * 1000) / 1000, ll };
  }
  return best.w;
}

/** Pairs (small, large) whose integer ratio is close to the target, larger at most 22. */
function pairsFor(r) {
  const out = [];
  for (let s = 5; s <= 20; s++) {
    const l = Math.round(s * r);
    if (l <= 22 && l > s && Math.abs(l / s - r) < 0.035) out.push([s, l]);
  }
  return out;
}

function makeTrials() {
  const out = [];
  for (const r of RATIOS) {
    const pairs = shuffle(pairsFor(r));
    for (let i = 0; i < PER_RATIO; i++) {
      const [s, l] = pairs[i % pairs.length];
      const tealMore = i % 2 === 0;
      out.push({ r, teal: tealMore ? l : s, dark: tealMore ? s : l, ctl: i % 4 < 2 ? 'size' : 'area' });
    }
  }
  return shuffle(out);
}

/** Lay out the dots without overlap. Returns an SVG string. */
function cloud({ teal, dark, ctl }) {
  // 'size': same average dot size in each colour (the bigger set covers more ink).
  // 'area': same total area in each colour (the bigger set has smaller dots).
  const k = Math.sqrt(Math.max(teal, dark) / Math.min(teal, dark));
  const big = teal > dark ? 'teal' : 'dark';
  const base = (col) => (ctl === 'area' ? (col === big ? R0 / Math.sqrt(k) : R0 * Math.sqrt(k)) : R0);
  const radii = (n, col) => {
    const f = Array.from({ length: n }, () => 0.72 + Math.random() * 0.56);
    const norm = Math.sqrt(mean(f.map((x) => x * x)));
    return f.map((x) => (x / norm) * base(col));
  };
  const dots = shuffle([...radii(teal, 'teal').map((r) => ({ r, c: TEAL })), ...radii(dark, 'dark').map((r) => ({ r, c: DARK }))]).sort((a, b) => b.r - a.r);
  const placed = [];
  for (const d of dots) {
    for (let tries = 0; tries < 3000; tries++) {
      const ang = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * (RAD - d.r);
      const x = FIELD / 2 + rr * Math.cos(ang), y = FIELD / 2 + rr * Math.sin(ang);
      const gap = tries < 2000 ? 3 : 0.5;
      if (placed.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 >= (p.r + d.r + gap) ** 2)) { placed.push({ ...d, x, y }); break; }
    }
  }
  return `<svg viewBox="0 0 ${FIELD} ${FIELD}" width="${FIELD}" height="${FIELD}" style="max-width:100%;height:auto" aria-hidden="true"><circle cx="${FIELD / 2}" cy="${FIELD / 2}" r="${RAD + 6}" fill="#E9EEEC"/>${placed.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.r.toFixed(2)}" fill="${p.c}"/>`).join('')}</svg>`;
}

const sw = (c) => `<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${c};margin-right:8px;vertical-align:-2px"></span>`;

async function block(api, trials, { feedback = true, p0 = 0, p1 = 1 } = {}) {
  const layout = trialLayout({ buttons: [{ v: 'teal', label: '' }, { v: 'dark', label: '' }], tall: true });
  const [bt, bd] = layout.resp.querySelectorAll('button');
  bt.innerHTML = `${sw(TEAL)}More teal`; bd.innerHTML = `${sw(DARK)}More dark`;
  api.show(layout.root);
  const keys = { f: 'teal', j: 'dark', t: 'teal', d: 'dark' };
  const out = [];
  for (let i = 0; i < trials.length; i++) {
    const t = trials[i];
    layout.fb.textContent = '';
    const svg = cloud(t);
    layout.arena.replaceChildren(h('div', { class: 'fix' }, '+'));
    await api.wait(500 + Math.random() * 200);
    layout.arena.innerHTML = svg;
    const t0 = await api.frame();
    const answer = api.respond(layout.resp, { t0, keys });
    let answered = false;
    const hide = api.wait(FLASH).then(() => { if (!answered) layout.arena.innerHTML = '<div class="fix" style="color:var(--faint)">?</div>'; }, () => {});
    const { v, rt } = await answer;
    answered = true;
    layout.arena.replaceChildren();
    await hide; // never let the timer touch the next trial
    const ok = v === (t.teal > t.dark ? 'teal' : 'dark');
    out.push({ r: t.r, a: t.teal, b: t.dark, ctl: t.ctl, ok, rt: Math.round(rt) });
    if (feedback) { layout.fb.className = `feedback ${ok ? 'ok' : 'bad'}`; layout.fb.textContent = ok ? 'Right' : 'Not this time'; }
    api.progress(p0 + ((i + 1) / trials.length) * (p1 - p0));
    await api.wait(feedback ? 450 : 250);
  }
  return out;
}

const fmtW = (v) => (Number.isFinite(v) ? (Math.round(v * 100) / 100).toFixed(2) : '–');

export default {
  id: 'numerosity',
  title: 'The number sense',
  category: 'perception',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Teal dots or dark dots: which are there more of? Too fast to count.',
  intro: `<p>A cloud of teal and dark dots will flash for less than a third of a second. Tap the colour you think had <b>more</b> dots.</p>
    <p>It is far too quick to count, so go with your impression. Some are easy, some are close to a coin toss. Dot sizes vary, so judge the number of dots, not how much ink there is.</p>
    <p style="font-size:14px;color:var(--mute)">60 clouds after four to practise, with a quick right or wrong after each. On a keyboard, F is teal and J is dark.</p>`,
  finding: {
    summary: `<p>Humans, infants and many animals share an <b>approximate number system</b>: a gut sense of "how many" that works without counting. Its signature is Weber's law. What matters is the ratio between two amounts, not their difference, so 10 against 20 is as easy as 50 against 100, and 10 against 11 is very hard.</p>
      <p>In 2008 Justin Halberda, Michèle Mazzocco and Lisa Feigenson flashed clouds of blue and yellow dots to 14-year-olds and measured the sharpness of each child's number sense as a <b>Weber fraction</b>, the smallest difference in proportion they could reliably detect. Teenagers with sharper number sense had done better in school maths, going back to kindergarten.</p>
      <p>In 2012 Halberda and colleagues ran the same test online with more than 10,000 people aged 11 to 85. Number sense kept sharpening through the school years, peaked at around age 30, then slowly declined.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The core finding, that accuracy depends on the ratio and follows Weber's law, is extremely robust across ages, cultures and species.</p>
      <p>The link to maths is smaller and more debated. Meta-analyses by Chen and Li (2014) and Schneider and colleagues (2017) found a real but modest correlation, roughly 0.2, weaker than the link between maths and handling written numerals, and it may partly reflect general attention or the ability to ignore dot size and area. Weber fractions also depend a lot on how the dots are drawn: a 2018 meta-analysis put the young-adult average at about 0.22 but found values from under 0.1 to over 0.6 depending on the method.</p>`,
  },
  sources: [
    { text: 'Halberda, J., Mazzocco, M. M. M., & Feigenson, L. (2008). Individual differences in non-verbal number acuity correlate with maths achievement. Nature, 455(7213), 665–668.', url: 'https://doi.org/10.1038/nature07246' },
    { text: 'Halberda, J., Ly, R., Wilmer, J. B., Naiman, D. Q., & Germine, L. (2012). Number sense across the lifespan as revealed by a massive Internet-based sample. Proceedings of the National Academy of Sciences, 109(28), 11116–11120.', url: 'https://doi.org/10.1073/pnas.1200196109' },
    { text: 'Schneider, M., Beeres, K., Coban, L., Merz, S., Schmidt, S. S., Stricker, J., & De Smedt, B. (2017). Associations of non-symbolic and symbolic numerical magnitude processing with mathematical competence: A meta-analysis. Developmental Science, 20(3), e12372.', url: 'https://doi.org/10.1111/desc.12372' },
    { text: 'Guillaume, M., & Van Rinsveld, A. (2018). Comparing numerical comparison tasks: A meta-analysis of the variability of the Weber fraction relative to the generation algorithm. Frontiers in Psychology, 9, 1694.', url: 'https://doi.org/10.3389/fpsyg.2018.01694' },
  ],
  metric: {
    key: 'w', label: 'Weber fraction for number', short: 'Number sense', unit: 'lower is sharper', better: 'down',
    fmt: fmtW, axisFmt: (v) => (Math.round(v * 100) / 100).toFixed(2), band: [0.15, 0.3],
    note: 'How fuzzy your sense of quantity is. At 0.2, telling 10 from 12 dots is hard but 10 from 15 is easy. Across many studies young adults average about 0.22, though the number depends on how the dots are drawn. It sharpens a little with practice.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="currentColor">${[[92, 48, 7], [118, 70, 5], [140, 42, 6], [76, 86, 5], [108, 104, 8], [152, 92, 5], [182, 58, 4], [200, 100, 6], [226, 70, 7], [170, 120, 5], [248, 108, 5], [132, 132, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><g fill="currentColor" opacity=".35">${[[100, 22, 6], [62, 60, 5], [160, 70, 7], [190, 30, 5], [214, 128, 6], [240, 40, 5], [86, 124, 6], [270, 82, 6], [126, 100, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g></svg>`,

  async run(api) {
    const practice = shuffle([
      { r: 3, teal: 15, dark: 5, ctl: 'size' }, { r: 2.5, teal: 6, dark: 15, ctl: 'area' },
      { r: 2.5, teal: 16, dark: 6, ctl: 'area' }, { r: 3, teal: 6, dark: 18, ctl: 'size' },
    ]);
    await block(api, practice, { p0: 0, p1: 0.07 });
    await api.screen({ eyebrow: 'Now for real', title: 'Sixty clouds', body: '<p>Some differences will be tiny. Guessing is expected: answer on your first impression, without dwelling.</p>', button: 'Start' });
    await api.countdown();
    const trials = await block(api, makeTrials(), { p0: 0.07, p1: 1 });
    const w = fitW(trials);
    const acc = RATIOS.map((r) => { const a = trials.filter((t) => t.r === r); return a.filter((t) => t.ok).length / a.length; });
    const accCtl = (c) => { const a = trials.filter((t) => t.ctl === c); return a.filter((t) => t.ok).length / a.length; };
    return {
      metrics: { w, accuracy: trials.filter((t) => t.ok).length / trials.length },
      data: {
        acc, accSize: accCtl('size'), accArea: accCtl('area'), rt: median(trials.map((t) => t.rt)),
        meanN: RATIOS.map((r) => { const a = trials.filter((t) => t.r === r); return [mean(a.map((t) => Math.min(t.a, t.b))), mean(a.map((t) => Math.max(t.a, t.b)))]; }),
      },
    };
  },

  report(run, runs) {
    const { w, accuracy } = run.metrics;
    const d = run.data;
    const model = (ww) => d.meanN.map(([s, l]) => pCorrect(s, l, ww));
    const series = [
      { values: model(TYPICAL_W), color: C.faint, dash: true },
      ...(Number.isFinite(w) ? [{ values: model(w), color: C.tealM, dash: true }] : []),
      { values: d.acc, color: C.teal },
    ];
    const figure = `${profile({
      xs: RATIOS, series, fmtX: (r) => (r === 2 ? '2 : 1' : `${r} : 1`), yMax: 1, h: 190,
      aria: `Percent correct by ratio: ${RATIOS.map((r, i) => `${r} to 1, ${Math.round(d.acc[i] * 100)}%`).join('; ')}`,
    })}${legend([{ label: 'You', color: C.teal }, { label: `Model with your w`, color: C.tealM }, { label: `Typical young adult (w ${TYPICAL_W})`, color: C.faint }])}`;
    const easy = mean([d.acc[3], d.acc[4]]), hard = mean([d.acc[0], d.acc[1]]);
    const showed = easy - hard >= 0.1;
    const prev = runs.filter((r) => r !== run && !r.practice && Number.isFinite(r.metrics?.w));
    const atFloor = Number.isFinite(w) && w <= 0.05, atCeil = Number.isFinite(w) && w >= 1.2;
    const verdict = atCeil ? 'Your answers were close to chance even on the easy ratios, so your Weber fraction could not be pinned down. A lapse in attention or answering on the wrong colour can do this; try again.'
      : atFloor ? `You were nearly perfect, even on 10 against 11. Your Weber fraction is below what this short test can measure, sharper than almost anyone in published samples.`
      : `Your Weber fraction is ${fmtW(w)}. ${w < 0.15 ? 'That is sharper than the young-adult average of about 0.22.' : w <= 0.3 ? 'That is close to the young-adult average of about 0.22.' : 'That is a little fuzzier than the young-adult average of about 0.22, which is common on a phone and on a first try.'} ${showed ? `As Weber's law predicts, you were much better on easy ratios (${Math.round(easy * 100)}% at 1.5 and 2 to 1) than on close ones (${Math.round(hard * 100)}% at 1.1 and 1.2 to 1).` : 'Unusually, your accuracy did not fall much on the close ratios this time.'}`;
    const areaGap = d.accSize - d.accArea;
    return {
      headline: `<div class="headline-num">${fmtW(w)}<small>Weber fraction</small></div>`,
      figure,
      verdict,
      kv: [
        ['Overall accuracy', `${Math.round(accuracy * 100)}%`],
        ['Same-sized dots', `${Math.round(d.accSize * 100)}% right`],
        ['Same total ink', `${Math.round(d.accArea * 100)}% right`],
        ['Median answer time', `${Math.round(d.rt)} ms`],
        ...(prev.length ? [['Your average before', fmtW(mean(prev.map((r) => r.metrics.w)))]] : []),
      ],
      note: Math.abs(areaGap) >= 0.12
        ? `You did ${areaGap > 0 ? 'better' : 'worse'} when the dots were the same size than when each colour had the same total ink. ${areaGap > 0 ? 'That hints you were partly judging how much colour you saw, which is common.' : 'That is the less usual direction, and may just be noise.'} With 60 trials, differences of 10 points come and go.`
        : 'With 60 trials, your Weber fraction carries real uncertainty: repeat runs often differ by 0.05 or more.',
      showed,
      summary: `Weber fraction ${fmtW(w)}, ${Math.round(accuracy * 100)}% right`,
    };
  },
};
