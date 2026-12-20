import { h } from '../kit.js';
import { median, mean, cleanRTs, shuffle, fit } from '../stats.js';
import { scatter, C } from '../charts.js';

const SETS = [1, 2, 4, 8];
const TRIALS = { 1: 12, 2: 16, 4: 20, 8: 24 };
const ms = (v) => (Number.isFinite(v) ? `${Math.round(v)} ms` : 'n/a');

/** A block of N lamps with a key under each. Lamps and keys share one grid, so each key sits under its lamp. */
function board(n) {
  const cols = Math.min(4, n);
  const grid = (extra) => `display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:10px;width:100%;${extra}`;
  const lamps = [...Array(n)].map((_, i) => h('div', {
    'aria-hidden': 'true',
    style: 'justify-self:center;width:min(16vw,58px);aspect-ratio:1;border-radius:50%;background:#E3E8E5;border:1.5px solid #CBD3CF;transition:none',
    'data-lamp': i,
  }));
  const keys = [...Array(n)].map((_, i) => h('button', { type: 'button', 'data-v': String(i), 'aria-label': `Key ${i + 1}`, style: 'height:64px' }, ''));
  const lampBox = h('div', { style: grid('align-content:center;row-gap:22px') }, lamps);
  const resp = h('div', { class: 'resp', style: grid(''), }, keys);
  const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  return { lamps, resp, fb, lampBox };
}

async function runBlock(api, n, count, { label, feedback = false, p0 = 0, p1 = 1 }) {
  const { lamps, resp, fb, lampBox } = board(n);
  api.show(h('div', { class: 'screen', style: 'gap:8px;animation:none' },
    h('div', { class: 'eyebrow', style: 'text-align:center' }, label),
    h('div', { class: 'arena', style: 'min-height:200px' }, lampBox), fb, resp));
  const keyMap = n <= 4 ? Object.fromEntries(['f', 'g', 'h', 'j'].slice(0, n).map((k, i) => [k, String(i)])) : Object.fromEntries('asdfjkl;'.split('').map((k, i) => [k, String(i)]));
  // Each lamp equally often, shuffled, with no lamp three times in a row.
  let order = shuffle([...Array(count)].map((_, i) => i % n));
  if (n > 1) for (let pass = 0; pass < 5; pass++) for (let i = 2; i < order.length; i++) if (order[i] === order[i - 1] && order[i] === order[i - 2]) { const j = (i + 1 + Math.floor(Math.random() * (order.length - 1))) % order.length; [order[i], order[j]] = [order[j], order[i]]; }
  const out = [];
  let early = 0;
  for (let i = 0; i < order.length; i++) {
    const target = order[i];
    fb.textContent = '';
    const fp = 500 + Math.random() * 700;
    const pre = await api.respond(resp, { timeout: fp, keys: keyMap });
    if (pre.v != null) {
      early++;
      fb.className = 'feedback bad'; fb.textContent = 'Too soon. Wait for a lamp to light.';
      await api.wait(900);
      i--; continue;
    }
    const lamp = lamps[target];
    lamp.style.background = C.teal; lamp.style.borderColor = C.teal;
    const t0 = await api.frame();
    const { v, rt } = await api.respond(resp, { t0, timeout: 2500, keys: keyMap });
    lamp.style.background = '#E3E8E5'; lamp.style.borderColor = '#CBD3CF';
    const ok = v === String(target);
    out.push({ n, rt: Math.round(rt), ok });
    if (!ok) { fb.className = 'feedback bad'; fb.textContent = v == null ? 'Too slow' : 'Use the key under the lit lamp'; await api.wait(600); }
    else if (feedback) { fb.className = 'feedback ok'; fb.textContent = 'Yes'; await api.wait(200); }
    api.progress(p0 + ((i + 1) / order.length) * (p1 - p0));
  }
  return { out, early };
}

export default {
  id: 'hick',
  title: 'The Hick–Hyman law',
  category: 'attention',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'One lamp, then two, four and eight. How much does each extra choice cost?',
  intro: `<p>A row of lamps sits above a row of keys. When a lamp lights up, tap the <b>key directly under it</b> as fast as you can.</p>
    <p>There are four rounds, with one, two, four and eight lamps, in a random order. Each round starts with a few practice taps.</p>
    <p style="font-size:14px;color:var(--mute)">About 70 taps in all. Use whichever fingers or thumbs feel fastest, and keep them hovering near the keys.</p>`,
  finding: {
    summary: `<p>In 1952 the British psychologist William Hick gave people up to ten lamps, each with its own key under a finger, and timed how long they took to press the right key when one lamp lit. Choice time did not grow in proportion to the number of lamps. It grew with the <b>logarithm</b> of that number: each doubling of the choices added roughly the same amount of time.</p>
      <p>In 1953 Ray Hyman went further. By making some lamps more likely than others, he showed that reaction time tracks the amount of <b>information</b> in the signal, measured in bits, rather than the raw count of options. One bit is the information in a choice between two equally likely options; four options carry two bits, eight carry three.</p>
      <p>The result, now called the <b>Hick–Hyman law</b>, was one of the first places where the new mathematics of information met the mind. It is still used in interface design: menus with more items take longer to choose from, but less than you might fear.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The law has held across a wide range of tasks for seventy years, and Proctor and Schneider's 2018 review calls it one of the few quantitative laws in psychology. The straight line on a log scale is reliable; its steepness is not fixed.</p>
      <p>The slope shrinks with practice and with how natural the link between signal and response is. In a famous exception, Leonard (1959) buzzed a fingertip and asked people to press with the finger that was buzzed: response times barely rose from two choices to eight. Your task, a key right under each lamp, is fairly natural too, so expect a shallower slope than in tasks with arbitrary codes.</p>`,
  },
  sources: [
    { text: 'Hick, W. E. (1952). On the rate of gain of information. Quarterly Journal of Experimental Psychology, 4(1), 11–26.', url: 'https://doi.org/10.1080/17470215208416600' },
    { text: 'Hyman, R. (1953). Stimulus information as a determinant of reaction time. Journal of Experimental Psychology, 45(3), 188–196.', url: 'https://doi.org/10.1037/h0056940' },
    { text: 'Leonard, J. A. (1959). Tactual choice reactions: I. Quarterly Journal of Experimental Psychology, 11(2), 76–83.', url: 'https://doi.org/10.1080/17470215908416294' },
    { text: 'Proctor, R. W., & Schneider, D. W. (2018). Hick’s law for choice reaction time: A review. Quarterly Journal of Experimental Psychology, 71(6), 1281–1299.', url: 'https://doi.org/10.1080/17470218.2017.1322622' },
  ],
  metric: {
    key: 'slope', label: 'Cost per bit of choice', short: 'Hick', unit: 'ms for each doubling of the choices', better: 'down',
    fmt: (v) => `${Math.round(v)} ms`,
    note: 'How much slower you get each time the number of lamps doubles. It falls with practice and depends heavily on the task, so there is no single typical value; your own trend is what counts.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g stroke="currentColor" stroke-width="1.3"><circle cx="76" cy="52" r="13" fill="none" opacity=".45"/><circle cx="132" cy="52" r="13" fill="currentColor"/><circle cx="188" cy="52" r="13" fill="none" opacity=".45"/><circle cx="244" cy="52" r="13" fill="none" opacity=".45"/></g><g fill="#fff" stroke="currentColor" stroke-width="1.2"><rect x="54" y="92" width="44" height="30" rx="8"/><rect x="110" y="92" width="44" height="30" rx="8"/><rect x="166" y="92" width="44" height="30" rx="8"/><rect x="222" y="92" width="44" height="30" rx="8"/></g><line x1="132" y1="70" x2="132" y2="86" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 3"/></svg>`,

  async run(api) {
    const order = shuffle(SETS);
    const all = [];
    let early = 0;
    const span = 0.98 / order.length;
    for (let b = 0; b < order.length; b++) {
      const n = order[b];
      const p0 = 0.02 + b * span;
      await api.screen({
        eyebrow: `Round ${b + 1} of 4`,
        title: n === 1 ? 'One lamp' : `${n} lamps`,
        body: n === 1 ? '<p>Only one lamp and one key: tap the moment it lights. There is no choice to make, just a signal to react to.</p>'
          : `<p>${n} lamps, each with a key underneath. Tap the key under whichever lamp lights up.</p>`,
        button: 'Practise four',
      });
      await runBlock(api, n, 4, { label: 'Practice', feedback: true, p0, p1: p0 + span * 0.15 });
      await api.screen({ eyebrow: `Round ${b + 1} of 4`, title: 'Now for real', body: `<p>${TRIALS[n]} lamps. Fast but accurate.</p>`, button: 'Start' });
      const r = await runBlock(api, n, TRIALS[n], { label: n === 1 ? 'One lamp' : `${n} lamps`, p0: p0 + span * 0.15, p1: p0 + span });
      all.push(...r.out); early += r.early;
    }
    const rows = SETS.map((n) => {
      const a = all.filter((t) => t.n === n);
      const rts = cleanRTs(a.filter((t) => t.ok).map((t) => t.rt), 100, 2500);
      return { n, bits: Math.log2(n), rt: rts.length ? median(rts) : null, acc: a.length ? a.filter((t) => t.ok).length / a.length : null };
    });
    const ok = rows.filter((r) => r.rt != null);
    const f = fit(ok.map((r) => r.bits), ok.map((r) => r.rt));
    const f1 = fit(ok.map((r) => Math.log2(r.n + 1)), ok.map((r) => r.rt));
    return {
      metrics: { slope: Number.isFinite(f.slope) ? f.slope : null },
      data: { rows, slope: f.slope, intercept: f.intercept, r: f.r, slope1: f1.slope, early, errors: all.filter((t) => !t.ok).length, n: all.length, order: order.join('-') },
      cond: `rounds ${order.join(', ')}`,
    };
  },

  report(run, runs) {
    const d = run.data, m = run.metrics;
    const slope = Math.round(m.slope ?? 0);
    const ok = d.rows.filter((r) => r.rt != null);
    const figure = ok.length ? scatter({
      points: ok.map((r) => ({ x: r.bits, y: r.rt, color: C.teal, fill: C.teal, r: 4.5 })),
      line: Number.isFinite(d.slope) ? { slope: d.slope, intercept: d.intercept, from: 0, to: 3 } : null,
      xTicks: [0, 1, 2, 3], xMin: 0, xMax: 3, fmtX: (v) => `${2 ** v}`, fmtY: (v) => `${Math.round(v)}`,
      xLabel: 'Lamps (0, 1, 2 and 3 bits)', yLabel: 'ms',
      aria: `Median time by number of lamps: ${ok.map((r) => `${r.n} lamps ${Math.round(r.rt)} ms`).join(', ')}`,
    }) : '';
    const r2 = Number.isFinite(d.r) ? d.r * d.r : NaN;
    const linear = Number.isFinite(r2) && r2 >= 0.8;
    const showed = slope >= 15 && Number.isFinite(d.r) && d.r > 0.7;
    let verdict;
    if (slope >= 15 && !showed) verdict = `On average each doubling of the lamps cost you about ${slope} ms, but your times did not climb steadily from round to round, so the pattern is unclear this time.`;
    else if (slope >= 60) verdict = `Each doubling of the lamps cost you about ${slope} ms. That is a steep slope: each extra bit of choice clearly took you time to resolve.`;
    else if (slope >= 15) verdict = `Each doubling of the lamps cost you about ${slope} ms, a clear Hick–Hyman effect. With a key right under each lamp, a moderate slope like this is about what you would expect.`;
    else if (slope >= 5) verdict = `Each doubling cost you only about ${slope} ms. When the right key sits directly under the lamp, the choice becomes almost automatic, which is exactly the kind of exception Leonard found.`;
    else verdict = `More lamps barely slowed you at all (${slope} ms per doubling). Highly natural mappings can flatten the law, and so can uneven effort across rounds. Errors also matter: check whether you made more mistakes with eight lamps.`;
    if (ok.length >= 3) verdict += linear ? ` The points sit close to a straight line on the log scale (r² = ${r2.toFixed(2)}), as the law predicts.` : ` The points do not line up neatly (r² = ${Number.isFinite(r2) ? r2.toFixed(2) : 'n/a'}), which is common with this few trials per round.`;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.slope != null);
    return {
      headline: `<div class="headline-num">${slope}<small>ms per doubling of choices</small></div>`,
      figure,
      verdict,
      kv: [
        ...d.rows.map((r) => [`${r.n} lamp${r.n > 1 ? 's' : ''}`, `${ms(r.rt)}${r.acc != null && r.n > 1 ? `, ${Math.round(r.acc * 100)}% right` : ''}`]),
        ...(Number.isFinite(d.slope1) ? [['Slope using Hick’s log₂(n + 1)', `${Math.round(d.slope1)} ms per bit`]] : []),
        ['Taps too early', `${d.early}`],
        ...(prev.length ? [['Your average before', `${Math.round(mean(prev.map((r) => r.metrics.slope)))} ms`]] : []),
      ],
      note: 'Hick himself counted the possibility of no signal at all as an extra option, using log₂(n + 1). Both versions are shown. Each round had only 12 to 24 taps, so the slope from a single run is rough.',
      showed,
      summary: `${slope} ms per doubling of choices`,
    };
  },
};
