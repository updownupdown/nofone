import { h } from '../kit.js';
import { shuffle, mean } from '../stats.js';
import { C } from '../charts.js';

// Questions with stable answers. tol: allowance where sources differ slightly.
const POOL = [
  { k: 'moonwalk', s: 'First Moon landing', q: 'In what year did people first walk on the Moon?', truth: 1969, year: true },
  { k: 'nile', s: 'Length of the Nile', q: 'How long is the River Nile, in kilometres?', truth: 6650, unit: 'km', tol: 50 },
  { k: 'berlin', s: 'Fall of the Berlin Wall', q: 'In what year did the Berlin Wall fall?', truth: 1989, year: true },
  { k: 'earthdiam', s: 'Diameter of the Earth', q: 'What is the diameter of the Earth, in kilometres?', truth: 12742, unit: 'km', tol: 30 },
  { k: 'origin', s: 'On the Origin of Species', q: 'In what year did Charles Darwin publish On the Origin of Species?', truth: 1859, year: true },
  { k: 'titanic', s: 'Titanic sinks', q: 'In what year did the Titanic sink?', truth: 1912, year: true },
  { k: 'sundist', s: 'Earth to the Sun', q: 'How far is the Earth from the Sun on average, in millions of kilometres?', truth: 149.6, unit: 'million km', tol: 0.5 },
  { k: 'mozart', s: 'Mozart born', q: 'In what year was Wolfgang Amadeus Mozart born?', truth: 1756, year: true },
  { k: 'kili', s: 'Height of Kilimanjaro', q: 'How tall is Mount Kilimanjaro, in metres?', truth: 5895, unit: 'm', tol: 10 },
  { k: 'light', s: 'Speed of light', q: 'How fast does light travel in a vacuum, in kilometres per second?', truth: 299792, unit: 'km/s' },
  { k: 'iphone', s: 'First iPhone', q: 'In what year was the first iPhone released?', truth: 2007, year: true },
  { k: 'wright', s: 'First powered flight', q: 'In what year did the Wright brothers make the first powered aeroplane flight?', truth: 1903, year: true },
  { k: 'challenger', s: 'Deepest point in the ocean', q: 'How deep is the deepest known point in the ocean, the Challenger Deep, in metres?', truth: 10935, unit: 'm', tol: 60 },
  { k: 'iron', s: 'Melting point of iron', q: 'At what temperature does pure iron melt, in degrees Celsius?', truth: 1538, unit: '°C', tol: 2 },
  { k: 'theses', s: 'Luther’s Ninety-five Theses', q: 'In what year did Martin Luther publish his Ninety-five Theses?', truth: 1517, year: true },
  { k: 'marsyear', s: 'A year on Mars', q: 'How many Earth days does Mars take to orbit the Sun?', truth: 687, unit: 'days' },
  { k: 'magna', s: 'Magna Carta', q: 'In what year was Magna Carta sealed by King John?', truth: 1215, year: true },
  { k: 'lonny', s: 'London to New York', q: 'What is the straight-line distance between London and New York, in kilometres?', truth: 5570, unit: 'km', tol: 30 },
  { k: 'beethoven', s: 'Beethoven dies', q: 'In what year did Ludwig van Beethoven die?', truth: 1827, year: true },
  { k: 'napoleon', s: 'Napoleon dies', q: 'In what year did Napoleon Bonaparte die?', truth: 1821, year: true },
  { k: 'australia', s: 'Area of Australia', q: 'What is the land area of Australia, in millions of square kilometres?', truth: 7.69, unit: 'million km²', tol: 0.05 },
  { k: 'telephone', s: 'Telephone patent', q: 'In what year was Alexander Graham Bell granted his patent for the telephone?', truth: 1876, year: true },
  { k: 'tree', s: 'Tallest living tree', q: 'How tall is the tallest known living tree, a coast redwood in California, in metres?', truth: 116, unit: 'm', tol: 1 },
  { k: 'leonardo', s: 'Leonardo da Vinci born', q: 'In what year was Leonardo da Vinci born?', truth: 1452, year: true },
  { k: 'panama', s: 'Panama Canal opens', q: 'In what year did the Panama Canal open?', truth: 1914, year: true },
  { k: 'angel', s: 'Height of Angel Falls', q: 'How tall is Angel Falls in Venezuela, the world’s highest waterfall, in metres?', truth: 979, unit: 'm' },
  { k: 'suez', s: 'Suez Canal opens', q: 'In what year did the Suez Canal open?', truth: 1869, year: true },
  { k: 'pluto', s: 'Pluto discovered', q: 'In what year was Pluto discovered?', truth: 1930, year: true },
  { k: 'danube', s: 'Length of the Danube', q: 'How long is the River Danube, in kilometres?', truth: 2850, unit: 'km', tol: 10 },
  { k: 'baikal', s: 'Depth of Lake Baikal', q: 'How deep is Lake Baikal at its deepest point, in metres?', truth: 1642, unit: 'm' },
  { k: 'olympics', s: 'First modern Olympics', q: 'In what year were the first modern Olympic Games held?', truth: 1896, year: true },
  { k: 'fire', s: 'Great Fire of London', q: 'In what year was the Great Fire of London?', truth: 1666, year: true },
  { k: 'k2', s: 'Height of K2', q: 'How tall is K2, the world’s second-highest mountain, in metres?', truth: 8611, unit: 'm', tol: 5 },
  { k: 'hubble', s: 'Hubble launched', q: 'In what year was the Hubble Space Telescope launched?', truth: 1990, year: true },
  { k: 'handbones', s: 'Bones in a hand', q: 'How many bones are in one human hand, including the wrist?', truth: 27, unit: 'bones' },
  { k: 'penicillin', s: 'Penicillin discovered', q: 'In what year did Alexander Fleming discover penicillin?', truth: 1928, year: true },
  { k: 'mercury', s: 'A year on Mercury', q: 'How many Earth days does Mercury take to orbit the Sun?', truth: 88, unit: 'days' },
  { k: 'everest53', s: 'Everest first climbed', q: 'In what year was Mount Everest first climbed to the summit?', truth: 1953, year: true },
  { k: 'sputnik', s: 'Sputnik launched', q: 'In what year was Sputnik 1, the first artificial satellite, launched?', truth: 1957, year: true },
  { k: 'sunlight', s: 'Sunlight’s journey', q: 'How many seconds does light from the Sun take to reach the Earth?', truth: 499, unit: 'seconds', tol: 2 },
  { k: 'pyramid', s: 'Great Pyramid', q: 'How tall was the Great Pyramid of Giza when it was built, in metres?', truth: 146.6, unit: 'm', tol: 1 },
  { k: 'cntower', s: 'Height of the CN Tower', q: 'How tall is the CN Tower in Toronto, in metres?', truth: 553, unit: 'm', tol: 1 },
  { k: 'superior', s: 'Area of Lake Superior', q: 'What is the surface area of Lake Superior, in square kilometres?', truth: 82100, unit: 'km²', tol: 200 },
  { k: 'confed', s: 'Canadian Confederation', q: 'In what year did Canada become a country through Confederation?', truth: 1867, year: true },
  { k: 'rosetta', s: 'Rosetta Stone found', q: 'In what year was the Rosetta Stone found?', truth: 1799, year: true },
  { k: 'lincoln', s: 'Lincoln assassinated', q: 'In what year was Abraham Lincoln assassinated?', truth: 1865, year: true },
];
const PER_RUN = 10;

const fmtV = (v, year) => {
  if (year) return String(Math.round(v));
  const a = Math.abs(v);
  const d = a >= 100 ? 0 : a >= 10 ? 1 : 2;
  return (+v.toFixed(d)).toLocaleString('en-GB', { maximumFractionDigits: d });
};
const hit = (a, q) => a.lo <= a.truth + (q?.tol || 0) && a.hi >= a.truth - (q?.tol || 0);

/** Low and high bounds on one screen. Resolves [lo, hi]. */
async function bounds(api, { eyebrow, title, unit, year }) {
  const mk = (label, ph) => {
    const id = `b${Math.random().toString(36).slice(2, 7)}`;
    const f = h('input', { id, class: 'field', type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'next', placeholder: ph });
    return { f, wrap: h('div', { style: 'flex:1;min-width:0' }, h('label', { class: 'field-label', for: id }, label), f) };
  };
  const A = mk('Low', year ? 'e.g. 1700' : 'at least'), B = mk('High', year ? 'e.g. 1800' : 'at most');
  const err = h('div', { class: 'feedback bad', 'aria-live': 'polite', style: 'height:auto;min-height:22px' });
  const go = h('button', { class: 'btn dark block', type: 'submit' }, 'Lock it in');
  const form = h('form', { class: 'screen', novalidate: true },
    h('div', { class: 'eyebrow teal' }, eyebrow), h('h2', {}, title),
    h('div', { class: 'body' }, h('p', {}, 'Give a range you are ', h('b', {}, '90% sure'), ' contains the true answer.')),
    h('div', {}, h('div', { style: 'display:flex;gap:10px;align-items:flex-end' }, A.wrap, h('span', { style: 'padding-bottom:14px;color:var(--mute)' }, 'to'), B.wrap),
      unit ? h('div', { style: 'font-size:13px;color:var(--mute);margin-top:6px' }, `In ${unit}`) : null, err),
    h('div', { class: 'foot' }, go, h('div', { class: 'hint' }, 'Wide enough that you would be surprised to be wrong, but no wider.')));
  form.onsubmit = (e) => e.preventDefault();
  A.f.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); B.f.focus(); } };
  api.show(form, { cls: 'allow-select' });
  setTimeout(() => A.f.focus(), 60);
  const num = (s) => parseFloat(String(s).replace(/[,\s]/g, ''));
  for (;;) {
    await api.tap(go);
    const lo = num(A.f.value), hi = num(B.f.value);
    if (!isFinite(lo) || !isFinite(hi)) { err.textContent = 'Please type a number in both boxes.'; continue; }
    if (lo < 0 || hi < 0) { err.textContent = 'These answers are all positive numbers.'; continue; }
    if (lo > hi) { err.textContent = 'The low number should not be above the high one.'; continue; }
    if (year && (lo < 500 || hi > 2100)) { err.textContent = 'Please give years, like 1750.'; continue; }
    return [lo, hi];
  }
}

/** How much wider (around their middles) the ranges would need to be to catch 90% of answers. */
function widenFactor(answers) {
  const need = answers.map((a) => {
    const q = POOL.find((p) => p.k === a.k);
    if (hit(a, q)) return 0;
    const mid = (a.lo + a.hi) / 2, half = (a.hi - a.lo) / 2;
    const gap = Math.abs(a.truth - mid) - (q?.tol || 0);
    return half > 0 ? gap / half : Infinity;
  }).sort((x, y) => x - y);
  const k = Math.ceil(0.9 * need.length) - 1;
  return need[k];
}

function intervalsFigure(answers) {
  const rowH = 40, W = 330, L = 6, R = W - 6, H = answers.length * rowH + 4;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Your ranges and the true answers: ${answers.filter((a) => a.hit).length} of ${answers.length} contained the truth">`;
  answers.forEach((a, i) => {
    const q = POOL.find((p) => p.k === a.k) || { s: a.k };
    const y = i * rowH + 4;
    let lo = Math.min(a.lo, a.truth), hi = Math.max(a.hi, a.truth);
    let span = hi - lo; if (!(span > 0)) span = Math.max(Math.abs(a.truth) * 0.1, 1);
    lo -= span * 0.12; hi += span * 0.12;
    const X = (v) => L + ((v - lo) / (hi - lo)) * (R - L);
    s += `<text x="${L}" y="${y + 12}" font-size="12" font-family="Outfit, sans-serif" fill="${C.ink}">${q.s}</text>`;
    const col = a.hit ? C.teal : C.red;
    const tStr = fmtV(a.truth, q.year), tw = tStr.length * 6.4 + 10;
    s += `<text x="${R}" y="${y + 12}" font-size="11" font-family="Outfit, sans-serif" fill="${C.ink}" font-weight="600" text-anchor="end">${tStr}</text>`;
    s += `<text x="${(R - tw).toFixed(1)}" y="${y + 12}" font-size="11" font-family="Outfit, sans-serif" fill="${col}" text-anchor="end">${fmtV(a.lo, q.year)} to ${fmtV(a.hi, q.year)}</text>`;
    s += `<line x1="${L}" x2="${R}" y1="${y + 26}" y2="${y + 26}" stroke="${C.grid}" stroke-width="1"/>`;
    const x1 = X(a.lo), x2 = X(a.hi);
    s += `<rect x="${x1.toFixed(1)}" y="${y + 21}" width="${Math.max(3, x2 - x1).toFixed(1)}" height="10" rx="5" fill="${col}" opacity="${a.hit ? 0.85 : 0.7}"/>`;
    const xt = X(a.truth);
    s += `<path d="M${xt.toFixed(1)} ${y + 18} l4.5 8 l-4.5 8 l-4.5 -8 z" fill="${C.ink}" stroke="#fff" stroke-width="1"/>`;
  });
  return s + '</svg>';
}

export default {
  id: 'overconfidence',
  title: 'Overconfidence in estimates',
  category: 'judgement',
  minutes: 4,
  blind: false,
  oneShot: false,
  hook: 'Ten questions. For each, give a range you are 90% sure contains the answer.',
  intro: `<p>You'll see ten general-knowledge questions with numerical answers. You don't need to know the answers. For each one, give a <b>low</b> and a <b>high</b> number so that you are <b>90% sure</b> the true answer lies between them.</p>
    <p>If you do this well, about nine of your ten ranges will contain the truth and one will miss. A range that is too wide is as wrong as one that is too narrow.</p>
    <p style="font-size:14px;color:var(--mute)">No looking things up. Each run uses new questions.</p>`,
  finding: {
    summary: `<p>In the late 1960s Marc Alpert and Howard Raiffa asked Harvard business students for ranges they were 98% sure contained the answers to questions like these. The true answer should have fallen outside only 2% of the time. Instead it fell outside roughly <b>40%</b> of the time.</p>
      <p>Since then many studies have asked for 90% ranges and found that they contain the truth far less often than 90%, frequently only about half the time. Jack Soll and Joshua Klayman showed in 2004 that the problem is mostly <b>overprecision</b>: our ranges are too narrow for what we actually know. Don Moore and Paul Healy later separated three forms of overconfidence: overestimating how well we do, placing ourselves above others, and overprecision, which has turned out to be the most persistent of the three.</p>
      <p>It matters for any forecast given as a range: project budgets and deadlines, sales targets, medical prognoses. Narrow ranges feel informative, but they leave no room for the things we haven't thought of.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Overprecision in interval estimates is among the most reliable findings in judgement research. It appears across general-knowledge questions, forecasts and professional estimates, in students and in experts, and has been found in many countries. Hit rates for 90% ranges commonly land between about 40% and 70%.</p>
      <p>The size depends on how the question is asked. Asking for the low and high ends separately, or asking how likely a given range is, produces less overprecision than asking for a single 90% range. Feedback and practice, as you can get here by repeating, help, but rarely remove it.</p>`,
  },
  sources: [
    { text: 'Alpert, M., & Raiffa, H. (1982). A progress report on the training of probability assessors. In D. Kahneman, P. Slovic, & A. Tversky (Eds.), Judgment under uncertainty: Heuristics and biases (pp. 294–305). Cambridge University Press.' },
    { text: 'Soll, J. B., & Klayman, J. (2004). Overconfidence in interval estimates. Journal of Experimental Psychology: Learning, Memory, and Cognition, 30(2), 299–314.', url: 'https://doi.org/10.1037/0278-7393.30.2.299' },
    { text: 'Moore, D. A., & Healy, P. J. (2008). The trouble with overconfidence. Psychological Review, 115(2), 502–517.', url: 'https://doi.org/10.1037/0033-295X.115.2.502' },
    { text: 'Teigen, K. H., & Jørgensen, M. (2005). When 90% confidence intervals are 50% certain: On the credibility of credible intervals. Applied Cognitive Psychology, 19(4), 455–475.', url: 'https://doi.org/10.1002/acp.1085' },
  ],
  metric: {
    key: 'hitRate', label: 'Ranges that caught the truth', short: 'Calibration', unit: '% of 90% ranges', better: null,
    fmt: (v) => `${Math.round(v)}%`, band: [80, 100], ref: 90,
    note: 'The share of your 90% ranges that contained the true answer. Well calibrated is around 90%. Most people land far lower, often near 50%, because their ranges are too narrow. With only ten questions a run, a calibrated person still scores 70% now and then, so look at the trend.',
  },
  extra: {
    title: 'A trick that helps',
    html: `<p>Set each end on its own. For the low end, ask: "what number am I almost certain the answer is above?" Then do the same for the high end. Then ask: "if I learned I was wrong, would I be shocked?" If not, widen it.</p>`,
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g stroke-linecap="round">${[[60, 190, 150, 34], [100, 160, 210, 58], [80, 250, 120, 82], [130, 200, 182, 106]].map(([a, b, t, y], i) => `<path d="M${a} ${y} H${b}" stroke="currentColor" stroke-width="8" opacity="${i === 1 ? 0.3 : 0.75}"/><path d="M${t} ${y - 9} v18" stroke="currentColor" stroke-width="2" opacity=".9"/>`).join('')}</g><path d="M40 126 H280" stroke="currentColor" stroke-width="1.5" opacity=".35"/></svg>`,

  async run(api) {
    let unused = POOL.filter((p) => !api.used().includes(p.k));
    if (unused.length < PER_RUN) unused = POOL;
    const qs = shuffle(unused).slice(0, PER_RUN);
    const answers = [];
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i];
      api.progress(0.03 + (i / qs.length) * 0.95);
      const t0 = performance.now();
      const [lo, hi] = await bounds(api, { eyebrow: `Question ${i + 1} of ${qs.length}`, title: q.q, unit: q.unit, year: q.year });
      const a = { k: q.k, lo, hi, truth: q.truth, secs: Math.round((performance.now() - t0) / 100) / 10 };
      a.hit = hit(a, q);
      answers.push(a);
    }
    api.markUsed(qs.map((q) => q.k));
    api.progress(1);
    const hits = answers.filter((a) => a.hit).length;
    return {
      metrics: { hitRate: (100 * hits) / answers.length, widen: widenFactor(answers) },
      data: { answers, hits },
    };
  },

  report(run, runs) {
    const ans = run.data.answers;
    const n = ans.length, hits = ans.filter((a) => a.hit).length;
    const rate = (100 * hits) / n;
    const above = ans.filter((a) => !a.hit && a.truth > a.hi).length, below = ans.filter((a) => !a.hit && a.truth < a.lo).length;
    const k = widenFactor(ans);
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.hitRate != null);

    let verdict;
    if (hits >= 9) verdict = `${hits} of your ${n} ranges caught the truth. That is what 90% confidence should look like, and much better than most people manage: typical hit rates for 90% ranges are closer to half.`;
    else if (hits >= 7) verdict = `${hits} of your ${n} ranges caught the truth, a little under the 9 you were aiming for. Better than most people, whose 90% ranges often catch only about half, but still slightly too narrow.`;
    else if (hits >= 4) verdict = `${hits} of your ${n} ranges caught the truth, where 90% confidence should catch about 9. That is the classic result: ranges that feel generous turn out too narrow. You are in good company; most people land around here.`;
    else verdict = `Only ${hits} of your ${n} ranges caught the truth. Your ranges were much narrower than your knowledge justified, a strong version of the classic result. Try deliberately widening each range next time.`;
    const kText = !isFinite(k) ? 'some ranges were single numbers, so no amount of widening around them would help' : k <= 1 ? 'no wider than they were' : `about ${k < 10 ? k.toFixed(1) : Math.round(k)} times as wide`;

    return {
      headline: `<div class="headline-num">${hits}<small>of ${n} ranges contained the answer</small></div>`,
      figure: `${intervalsFigure(ans)}<div class="legend"><span><i style="background:${C.teal}"></i>range caught it</span><span><i style="background:${C.red};opacity:.7"></i>missed</span><span>◆ true answer, also in bold on the right</span></div><div class="legend" style="margin-top:2px"><span>Each row is scaled to fit its own range and answer.</span></div>`,
      verdict,
      kv: [
        ['Truth above your range', `${above}`],
        ['Truth below your range', `${below}`],
        ['To catch 9 of 10, ranges would need to be', kText],
        ...(prev.length ? [['Your average before', `${Math.round(mean(prev.map((r) => r.metrics.hitRate)))}%`]] : []),
      ],
      note: 'With ten questions, chance plays a part: even a perfectly calibrated person catches 8 or fewer about a quarter of the time. Over several runs, your average says much more than one score.',
      showed: hits <= 7,
      summary: `${hits} of ${n} ranges caught the truth`,
    };
  },
};
