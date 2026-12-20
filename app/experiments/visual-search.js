import { h, trialLayout } from '../kit.js';
import { median, cleanRTs, shuffle, fit } from '../stats.js';
import { scatter, legend, C } from '../charts.js';

// Teal and amber differ in lightness as well as hue.
const TEAL = '#1F6F6B', AMBER = '#D9A441';
const SIZES = [4, 12, 24];
const slopeTxt = (v) => (Number.isFinite(v) ? `${v.toFixed(1)} ms per item` : 'n/a');

/** One bar in a 300 x 300 board. */
const bar = (x, y, col, vertical) => `<rect x="${(x - 3.5).toFixed(1)}" y="${(y - 15).toFixed(1)}" width="7" height="30" rx="3.5" fill="${col}"${vertical ? '' : ` transform="rotate(90 ${x.toFixed(1)} ${y.toFixed(1)})"`}/>`;

/**
 * Build a display. The target is always a teal vertical bar.
 * feature: distractors are amber (vertical and horizontal), so the target is the only teal item.
 * conjunction: distractors are teal horizontals and amber verticals, so only the combination finds it.
 */
function board(cond, n, present) {
  const cells = shuffle([...Array(36).keys()]).slice(0, n);
  const items = cells.map((c, i) => {
    const x = (c % 6) * 50 + 25 + (Math.random() * 18 - 9), y = Math.floor(c / 6) * 50 + 25 + (Math.random() * 18 - 9);
    if (present && i === 0) return bar(x, y, TEAL, true);
    const a = i % 2 === 0; // half of each distractor type
    return cond === 'feature' ? bar(x, y, AMBER, a) : a ? bar(x, y, TEAL, false) : bar(x, y, AMBER, true);
  });
  return `<svg viewBox="0 0 300 300" style="width:min(100%,340px);max-height:100%;aspect-ratio:1" role="img" aria-label="Search display">${items.join('')}</svg>`;
}

function makeTrials(cond, reps) {
  const out = [];
  for (const n of SIZES) for (const present of [true, false]) for (let i = 0; i < reps; i++) out.push({ cond, n, present });
  return shuffle(out);
}

async function runBlock(api, trials, { feedback = false, p0 = 0, p1 = 1 } = {}) {
  const layout = trialLayout({ buttons: [{ v: 'absent', label: 'Absent' }, { v: 'present', label: 'Present' }], tall: true });
  layout.resp.style.gap = '14px';
  api.show(layout.root);
  const keys = { f: 'absent', j: 'present', a: 'absent', p: 'present' };
  const out = [];
  for (let i = 0; i < trials.length; i++) {
    const t = trials[i];
    layout.fb.textContent = '';
    layout.arena.replaceChildren(h('div', { class: 'fix' }, '+'));
    await api.wait(450 + Math.random() * 250);
    layout.arena.replaceChildren(h('div', { style: 'width:100%;height:100%;display:grid;place-items:center', html: board(t.cond, t.n, t.present) }));
    const t0 = await api.frame();
    const { v, rt } = await api.respond(layout.resp, { t0, timeout: 6000, keys });
    const ok = v === (t.present ? 'present' : 'absent');
    out.push({ c: t.cond[0], n: t.n, p: t.present ? 1 : 0, rt: Math.round(rt), ok, to: v == null ? 1 : 0 });
    layout.arena.replaceChildren();
    if (!ok) { layout.fb.className = 'feedback bad'; layout.fb.textContent = v == null ? 'Too slow' : t.present ? 'It was there' : 'It was not there'; await api.wait(600); }
    else if (feedback) { layout.fb.className = 'feedback ok'; layout.fb.textContent = 'Yes'; await api.wait(220); }
    api.progress(p0 + ((i + 1) / trials.length) * (p1 - p0));
    await api.wait(200);
  }
  return out;
}

/** Median correct RT at each set size, and the slope across sizes. */
function slopeOf(trials, c, p) {
  const pts = SIZES.map((n) => ({ n, rt: median(cleanRTs(trials.filter((t) => t.c === c && t.p === p && t.n === n && t.ok).map((t) => t.rt), 150, 6000)) }))
    .filter((q) => Number.isFinite(q.rt));
  const f = pts.length >= 2 ? fit(pts.map((q) => q.n), pts.map((q) => q.rt)) : { slope: NaN, intercept: NaN };
  return { pts, slope: f.slope, intercept: f.intercept };
}

export default {
  id: 'visual-search',
  title: 'Feature and conjunction search',
  category: 'attention',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Spot the teal upright bar. Sometimes it leaps out, sometimes you have to hunt.',
  intro: `<p>Each screen shows a scatter of bars. Your target is a <b>teal upright bar</b>. Tap <b>Present</b> if it is there and <b>Absent</b> if it is not, as quickly as you can while staying accurate.</p>
    <p>There are two rounds with different kinds of distractors, and the number of bars changes from screen to screen. The target is there on half the screens.</p>
    <p style="font-size:14px;color:var(--mute)">72 screens in all, with a few practice ones before each round.</p>`,
  finding: {
    summary: `<p>In 1980 Anne Treisman and Garry Gelade timed people looking for a target among distractors. When the target differed by a single feature, such as being the only blue item, it seemed to pop out: finding it took about as long with 30 distractors as with one. When it was defined by a <b>conjunction</b> of features, such as a green T among brown Ts and green Xs, search time rose steadily with every item added, and saying "not there" took roughly twice as long per item as finding it.</p>
      <p>Their <b>feature integration theory</b> proposed that simple features like colour and orientation are registered everywhere at once, in parallel, but that binding them into a single object needs focused attention, moved from item to item. The steepness of the line, in milliseconds per item, became the standard way to describe how hard a search is.</p>
      <p>You did both kinds. In the first kind of round the target is the only teal item. In the other, teal and upright each appear among the distractors, and only the combination marks the target.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The core contrast is one of the sturdiest in perception: single-feature targets are found quickly whatever the crowd, while conjunction targets get slower as displays grow. It has been reproduced countless times and underpins work from airport baggage screening to radiology.</p>
      <p>The interpretation has moved on. Jeremy Wolfe's <b>Guided Search</b> model showed that features are used to steer attention toward likely candidates, so many conjunction searches are much faster than a strict item-by-item scan predicts. Pooling data from over a million trials, Wolfe (1998) found that search slopes form a continuum rather than two neat groups, so "parallel" and "serial" are best read as ends of a scale rather than two separate mechanisms.</p>`,
  },
  sources: [
    { text: 'Treisman, A. M., & Gelade, G. (1980). A feature-integration theory of attention. Cognitive Psychology, 12(1), 97–136.', url: 'https://doi.org/10.1016/0010-0285(80)90005-5' },
    { text: 'Wolfe, J. M. (1994). Guided Search 2.0: A revised model of visual search. Psychonomic Bulletin & Review, 1(2), 202–238.', url: 'https://doi.org/10.3758/BF03200774' },
    { text: 'Wolfe, J. M. (1998). What can 1 million trials tell us about visual search? Psychological Science, 9(1), 33–39.', url: 'https://doi.org/10.1111/1467-9280.00006' },
  ],
  metric: {
    key: 'conjSlope', label: 'Conjunction search slope', short: 'Search', unit: 'ms per extra item, target present', better: 'down',
    fmt: (v) => `${v.toFixed(1)} ms`, axisFmt: (v) => `${Math.round(v)}`,
    note: 'How much longer it took to find the target for every extra bar on screen, in the harder round. Feature search is usually close to 0. Conjunction slopes vary a lot between people and displays, and they drop with practice as you learn to let colour guide your eyes.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g><rect x="60" y="30" width="6" height="26" rx="3" fill="#D9A441"/><rect x="104" y="52" width="6" height="26" rx="3" fill="currentColor" transform="rotate(90 107 65)"/><rect x="150" y="24" width="6" height="26" rx="3" fill="#D9A441"/><rect x="196" y="44" width="6" height="26" rx="3" fill="currentColor" transform="rotate(90 199 57)"/><rect x="244" y="28" width="6" height="26" rx="3" fill="#D9A441"/><rect x="74" y="94" width="6" height="26" rx="3" fill="currentColor" transform="rotate(90 77 107)"/><rect x="122" y="92" width="6" height="26" rx="3" fill="#D9A441"/><rect x="172" y="88" width="6" height="26" rx="3" fill="currentColor"/><rect x="222" y="98" width="6" height="26" rx="3" fill="currentColor" transform="rotate(90 225 111)"/><rect x="262" y="84" width="6" height="26" rx="3" fill="#D9A441"/></g><circle cx="175" cy="101" r="22" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 4" opacity=".55"/></svg>`,

  async run(api) {
    const order = shuffle(['feature', 'conjunction']);
    const all = [];
    const target = `<svg viewBox="0 0 40 40" width="30" height="30" style="display:inline-block;vertical-align:middle" aria-hidden="true">${bar(20, 20, TEAL, true)}</svg>`;
    const sample = (cond) => `<div class="card pad" style="display:grid;place-items:center"><div style="width:180px">${board(cond, 12, true)}</div></div>`;
    for (let b = 0; b < 2; b++) {
      const cond = order[b];
      const p0 = b * 0.5, p1 = p0 + 0.5;
      const body = cond === 'feature'
        ? `<p>${target} Find the teal upright bar. In this round every other bar is <b>amber</b>, so the target is the only teal one.</p>`
        : `<p>${target} Find the teal upright bar. In this round some distractors are <b>teal but lying flat</b> and others are <b>upright but amber</b>. Only the target is both.</p>`;
      await api.screen({ eyebrow: `Round ${b + 1} of 2`, title: cond === 'feature' ? 'The odd colour out' : 'Colour and direction together', body, figure: sample(cond), button: 'Practise four' });
      await runBlock(api, makeTrials(cond, 1).slice(0, 4), { feedback: true, p0, p1: p0 + 0.04 });
      await api.screen({ eyebrow: `Round ${b + 1} of 2`, title: 'Now for real', body: '<p>36 screens. Answer as soon as you know.</p>', button: 'Start' });
      await api.countdown();
      all.push(...await runBlock(api, makeTrials(cond, 6), { p0: p0 + 0.04, p1 }));
    }
    const fp = slopeOf(all, 'f', 1), cp = slopeOf(all, 'c', 1), fa = slopeOf(all, 'f', 0), ca = slopeOf(all, 'c', 0);
    const acc = (c) => { const a = all.filter((t) => t.c === c); return a.filter((t) => t.ok).length / a.length; };
    return {
      metrics: { conjSlope: Number.isFinite(cp.slope) ? cp.slope : null, featSlope: Number.isFinite(fp.slope) ? fp.slope : null },
      data: {
        feat: fp.pts, conj: cp.pts, featAbs: fa.pts, conjAbs: ca.pts,
        fpS: fp.slope, fpI: fp.intercept, cpS: cp.slope, cpI: cp.intercept, faS: fa.slope, caS: ca.slope,
        accF: acc('f'), accC: acc('c'), errors: all.filter((t) => !t.ok).length, n: all.length, order: order.map((o) => o[0]).join(''),
      },
      cond: order[0] === 'feature' ? 'feature round first' : 'conjunction round first',
    };
  },

  report(run) {
    const d = run.data, m = run.metrics;
    const cs = m.conjSlope ?? NaN, fs = m.featSlope ?? NaN;
    const f1 = (v) => (Number.isFinite(v) ? v.toFixed(1) : 'n/a');
    const pts = [
      ...d.feat.map((q) => ({ x: q.n, y: q.rt, color: C.amber, fill: '#fff' })),
      ...d.conj.map((q) => ({ x: q.n, y: q.rt, color: C.teal, fill: C.teal })),
    ];
    const lines = [];
    if (Number.isFinite(d.fpS)) lines.push({ slope: d.fpS, intercept: d.fpI, color: C.amber, from: 4, to: 24 });
    if (Number.isFinite(d.cpS)) lines.push({ slope: d.cpS, intercept: d.cpI, color: C.teal, from: 4, to: 24 });
    const figure = pts.length
      ? scatter({ points: pts, lines, xTicks: SIZES, xMin: 2, xMax: 26, fmtX: (v) => `${v}`, fmtY: (v) => `${Math.round(v)}`, xLabel: 'Bars on screen', yLabel: 'ms', aria: `Time to find the target by number of bars. Feature search slope ${slopeTxt(fs)}, conjunction search slope ${slopeTxt(cs)}` })
        + legend([{ label: 'Odd colour out (feature)', color: C.amber }, { label: 'Colour and direction (conjunction)', color: C.teal }])
      : '';
    const gap = cs - fs;
    const scored = Number.isFinite(cs) && Number.isFinite(fs);
    const showed = scored ? cs >= 5 && gap >= 5 : null;
    const verdict = !scored ? 'There were too few correct answers at each size to work out search slopes. Try again, taking a moment longer on each screen if you need to.'
      : showed
      ? `Finding the teal upright bar got slower by about ${f1(cs)} ms for every extra bar when you needed both colour and direction, against ${f1(fs)} ms when colour alone gave it away. That is Treisman's pattern: the odd colour popped out, while the combination had to be hunted for.`
      : cs >= 5
        ? `Both rounds slowed as the screens filled up (${f1(fs)} ms per bar for the odd colour, ${f1(cs)} ms for the combination), so the usual contrast between them did not come through clearly this time.`
        : `The number of bars barely slowed you in either round (${f1(fs)} and ${f1(cs)} ms per bar). Strong colour guidance can make a conjunction search like this one quite efficient, which is exactly the point Wolfe's Guided Search model makes.`;
    const absNote = Number.isFinite(d.caS) && Number.isFinite(d.cpS) && d.cpS > 3
      ? ` On screens without the target, the conjunction slope was ${d.caS.toFixed(1)} ms per bar${d.caS > d.cpS * 1.4 ? ', steeper than when it was there, as Treisman and Gelade also found: to say "not there" you have to rule more of the display out' : ''}.`
      : '';
    return {
      headline: !scored ? '<div class="headline-num">n/a<small>too few correct answers</small></div>' : `<div class="headline-num">${f1(cs)}<small>ms per extra bar, colour and direction</small></div>`,
      figure,
      verdict: verdict + absNote,
      kv: [
        ['Odd colour out, target there', slopeTxt(d.fpS)],
        ['Colour and direction, target there', slopeTxt(d.cpS)],
        ['Odd colour out, target not there', slopeTxt(d.faS)],
        ['Colour and direction, target not there', slopeTxt(d.caS)],
        ['Correct', `${d.n - d.errors} of ${d.n}`],
      ],
      note: 'Each point is the median of only six answers, so slopes from a single run wobble by several milliseconds per item. The difference between the two rounds is more trustworthy than either number alone.',
      showed,
      summary: scored ? `Conjunction ${f1(cs)} ms per item, feature ${f1(fs)}` : 'Too few correct answers to score',
    };
  },
};
