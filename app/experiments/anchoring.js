import { h } from '../kit.js';
import { mean, shuffle, clamp } from '../stats.js';
import { numberLine, C } from '../charts.js';

// Facts with stable answers, and a low and high anchor for each.
const POOL = [
  { k: 'africa', q: 'What percentage of the United Nations’ member countries are in Africa?', truth: 28, unit: '%', lo: 10, hi: 65, note: '54 of 193 members' },
  { k: 'everest', q: 'How tall is Mount Everest, in metres?', truth: 8849, unit: 'm', lo: 3000, hi: 14000 },
  { k: 'bones', q: 'How many bones are in an adult human body?', truth: 206, unit: 'bones', lo: 80, hi: 450 },
  { k: 'gandhi', q: 'How old was Mahatma Gandhi when he died?', truth: 78, unit: 'years old', lo: 9, hi: 140 },
  { k: 'eiffel', q: 'In what year was the Eiffel Tower completed?', truth: 1889, unit: '', lo: 1820, hi: 1950, year: true },
  { k: 'piano', q: 'How many keys does a standard piano have?', truth: 88, unit: 'keys', lo: 40, hi: 150 },
  { k: 'moon', q: 'How far away is the Moon on average, in kilometres?', truth: 384400, unit: 'km', lo: 50000, hi: 1500000 },
  { k: 'shakespeare', q: 'In what year did William Shakespeare die?', truth: 1616, unit: '', lo: 1500, hi: 1750, year: true },
  { k: 'burj', q: 'How tall is the Burj Khalifa in Dubai, in metres?', truth: 828, unit: 'm', lo: 300, hi: 1600 },
  { k: 'chromosomes', q: 'How many chromosomes are in a typical human cell?', truth: 46, unit: 'chromosomes', lo: 12, hi: 110 },
  { k: 'elements', q: 'How many chemical elements are on the periodic table?', truth: 118, unit: 'elements', lo: 60, hi: 250 },
  { k: 'sound', q: 'How fast does sound travel through air at room temperature, in metres per second?', truth: 343, unit: 'm/s', lo: 100, hi: 1200 },
];

const fmtN = (v, year) => (year ? String(Math.round(v)) : Math.round(v).toLocaleString());

async function rollTo(api, el, target, year) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) {
    const digits = String(Math.round(target)).length;
    for (let i = 0; i < 16; i++) {
      el.textContent = fmtN(Math.floor(Math.random() * 10 ** digits), year);
      await api.wait(45 + i * 6);
    }
  }
  el.textContent = fmtN(target, year);
  el.animate?.([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
}

export default {
  id: 'anchoring',
  title: 'Anchoring',
  cover: 'A number, then a question',
  category: 'judgement',
  minutes: 3,
  blind: true,
  oneShot: false,
  hook: 'Four quick general-knowledge guesses. No looking things up.',
  intro: `<p>For each question, you'll first get a random number. Say whether the answer is more or less than it, then give your best guess.</p>
    <p>Gut answers are fine. Don't read ahead: you'll see what this was about at the end.</p>`,
  finding: {
    summary: `<p>In 1974 Amos Tversky and Daniel Kahneman spun a wheel of fortune in front of their volunteers. The wheel was rigged to stop at 10 or 65. People first said whether the share of African countries in the UN was higher or lower than that number, then estimated it.</p>
      <p>Those who saw 10 gave a median guess of <b>25%</b>. Those who saw 65 gave <b>45%</b>. A number everyone knew was random pulled their answers toward it. Tversky and Kahneman called this <b>anchoring</b>: we start from whatever number is in front of us and adjust, but not far enough.</p>
      <p>Anchors shape real decisions: asking prices in negotiations, the first offer in a salary talk, the "was" price on a sale tag, even sentences suggested in court.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Classic anchoring replicated strongly in <b>Many Labs 1</b> (Klein and colleagues, 2014), which ran the same procedures in 36 labs with over 6,000 people. Anchoring was among the largest effects in the project.</p>
      <p>A caution: this works best when people explicitly compare the anchor with the answer, as you did. Claims that numbers you merely glimpse in passing, like the last digits of your phone number, sway later judgements have weaker support in recent replications.</p>`,
  },
  sources: [
    { text: 'Tversky, A., & Kahneman, D. (1974). Judgment under uncertainty: Heuristics and biases. Science, 185(4157), 1124–1131.', url: 'https://doi.org/10.1126/science.185.4157.1124' },
    { text: 'Jacowitz, K. E., & Kahneman, D. (1995). Measures of anchoring in estimation tasks. Personality and Social Psychology Bulletin, 21(11), 1161–1166.', url: 'https://doi.org/10.1177/01461672952111004' },
    { text: 'Klein, R. A., et al. (2014). Investigating variation in replicability: A "Many Labs" replication project. Social Psychology, 45(3), 142–152.', url: 'https://doi.org/10.1027/1864-9335/a000178' },
    { text: 'Shanks, D. R., et al. (2020). Do incidental environmental anchors bias consumers’ price estimations? Collabra: Psychology, 6(1), 19.', url: 'https://doi.org/10.1525/collabra.333' },
  ],
  metric: {
    key: 'pull', label: 'Pull toward the anchor', short: 'Anchoring', unit: '% of the way from the truth', better: 'down',
    fmt: (v) => `${Math.round(v * 100)}%`, ref: 0,
    note: '0% means your guesses ignored the random numbers; 100% means you landed on them. Knowing about anchoring helps a little, but most people stay pulled even when warned.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><circle cx="160" cy="80" r="58" fill="#fff" stroke="currentColor" stroke-width="1.5"/><g font-family="Outfit" font-size="12" fill="currentColor" text-anchor="middle"><text x="160" y="40">65</text><text x="200" y="58">10</text><text x="210" y="95">35</text><text x="185" y="125">80</text><text x="135" y="125">20</text><text x="112" y="95">55</text><text x="118" y="58">5</text></g><circle cx="160" cy="80" r="14" fill="currentColor" opacity=".18"/><path d="M160 14 l-7 -10 h14 z" fill="currentColor"/></svg>`,

  async run(api) {
    let unused = POOL.filter((p) => !api.used().includes(p.k));
    if (unused.length < 4) unused = POOL;
    const qs = shuffle(unused).slice(0, 4);
    const sides = shuffle(['hi', 'hi', 'lo', 'lo']);
    const answers = [];
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i], side = sides[i], anchor = q[side];
      api.progress(i / qs.length);
      // The "random" number.
      const num = h('div', { class: 'big-readout', style: 'font-size:56px' }, '0');
      const go = h('button', { class: 'btn dark block', type: 'button', disabled: true }, 'Next');
      api.show(h('div', { class: 'screen' },
        h('div', { class: 'eyebrow teal' }, `Question ${i + 1} of ${qs.length}`),
        h('h2', {}, 'Your random number'),
        h('div', { class: 'card pad', style: 'text-align:center;padding:28px 16px' }, num, h('div', { style: 'font-size:13px;color:var(--mute);margin-top:6px' }, 'drawn at random for this question')),
        h('div', { class: 'foot' }, go)));
      await rollTo(api, num, anchor, q.year);
      go.disabled = false;
      await api.tap(go);
      const unit = q.unit === '%' ? '%' : q.unit ? ` ${q.unit}` : '';
      const dir = await api.choose({
        eyebrow: `Question ${i + 1} of ${qs.length}`, title: q.q,
        body: `<p>Is it more or less than <b>${fmtN(anchor, q.year)}${unit}</b>?</p>`,
        options: [{ label: 'More', value: 'more' }, { label: 'Less', value: 'less' }], columns: 2,
      });
      const est = await api.input({
        eyebrow: `Question ${i + 1} of ${qs.length}`, title: 'Your best estimate?', body: `<p>${q.q}</p>`,
        type: 'number', suffix: q.unit, placeholder: 'A gut number is fine', button: 'Lock it in',
        validate: (v) => (v < 0 ? 'A positive number, please.' : q.year && (v < 1000 || v > 2100) ? 'A year, like 1700.' : null),
      });
      answers.push({ k: q.k, side, anchor, truth: q.truth, est, dir });
    }
    api.markUsed(qs.map((q) => q.k));
    api.progress(1);
    const pulls = answers.map((a) => clamp((a.est - a.truth) / (a.anchor - a.truth), -1, 2));
    const toward = answers.map((a) => Math.sign(a.est - a.truth) === Math.sign(a.anchor - a.truth));
    const sideCount = (s) => answers.filter((a) => a.side === s);
    return {
      metrics: { pull: mean(pulls) },
      data: { answers, toward: toward.filter(Boolean).length },
      cond: `${sideCount('hi').length} high, ${sideCount('lo').length} low anchors`,
    };
  },

  report(run) {
    const ans = run.data.answers;
    const pull = run.metrics.pull;
    const figs = ans.map((a) => {
      const q = POOL.find((p) => p.k === a.k) || { q: a.k, unit: '' };
      const vals = [a.truth, a.anchor, a.est];
      let lo = Math.min(...vals), hi = Math.max(...vals);
      const pad = (hi - lo) * 0.12 || 1; lo = q.year ? Math.floor(lo - pad) : Math.max(0, lo - pad); hi += pad;
      const f = (v) => fmtN(v, q.year);
      return `<div style="border-top:1px solid var(--line2);padding-top:10px"><div style="font-size:14px;color:var(--ink2);line-height:1.4">${q.q}</div>${numberLine({
        min: lo, max: hi, fmt: f, h: 96,
        marks: [
          { v: a.truth, label: `Truth ${f(a.truth)}`, color: C.green },
          { v: a.anchor, label: `${a.side === 'hi' ? 'High' : 'Low'} anchor ${f(a.anchor)}`, color: C.red, shape: 'ring' },
          { v: a.est, label: `You ${f(a.est)}`, color: C.ink, shape: 'tri' },
        ],
        aria: `Truth ${f(a.truth)}, anchor ${f(a.anchor)}, your estimate ${f(a.est)}`,
      })}</div>`;
    }).join('');
    const n = run.data.toward;
    const showed = pull > 0.1 && n >= 3;
    const verdict = pull > 0.35 ? `On average your guesses moved ${Math.round(pull * 100)}% of the way from the truth toward the random number. The anchors pulled you clearly, as they do most people.`
      : pull > 0.1 ? `Your guesses leaned toward the random numbers: on average ${Math.round(pull * 100)}% of the way from the truth. A modest pull, but in the classic direction.`
      : `Your guesses barely moved toward the random numbers (${Math.round(pull * 100)}% on average). Either you knew these well or you resisted the anchors this time.`;
    return {
      headline: `<div class="headline-num">${Math.round(pull * 100)}%<small>pull toward the random number</small></div>`,
      figure: `<div class="stack" style="gap:6px">${figs}</div>`,
      verdict: `${verdict} ${n} of your ${ans.length} answers missed the truth on the side of the anchor.`,
      note: 'The numbers were not random: each was set high or low on purpose, just like the rigged wheel in 1974. Next time you will get new questions, so you can see whether knowing the trick protects you.',
      showed,
      summary: `Guesses pulled ${Math.round(pull * 100)}% toward the anchor`,
    };
  },
};
