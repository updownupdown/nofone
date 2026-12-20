import { h, trialLayout } from '../kit.js';
import { median, mean, cleanRTs, shuffle } from '../stats.js';
import { bars, C } from '../charts.js';

const ms = (v) => (Number.isFinite(v) ? `${Math.round(v)} ms` : 'n/a');

/** One arrow (or a plain dash for neutral flankers), drawn in a 50 x 40 cell. */
function glyph(x, dir, color) {
  const y = 20;
  if (dir === 'none') return `<line x1="${x + 9}" y1="${y}" x2="${x + 41}" y2="${y}" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`;
  const tip = dir === 'right' ? x + 43 : x + 7, tail = dir === 'right' ? x + 7 : x + 43, back = dir === 'right' ? -13 : 13;
  return `<g fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><line x1="${tail}" y1="${y}" x2="${tip}" y2="${y}"/><polyline points="${tip + back},${y - 12} ${tip},${y} ${tip + back},${y + 12}"/></g>`;
}

/** A row of five: two flankers each side of the central target. */
function row(target, flank, { w = 'min(88%, 330px)' } = {}) {
  const dirs = [flank, flank, target, flank, flank];
  return `<svg viewBox="0 0 270 40" style="width:${w};height:auto" role="img" aria-label="Centre arrow points ${target}">${dirs.map((d, i) => glyph(i * 55, d, C.ink)).join('')}</svg>`;
}

const flankFor = (kind, target) => (kind === 'congruent' ? target : kind === 'incongruent' ? (target === 'left' ? 'right' : 'left') : 'none');

function makeTrials(perCell) {
  const out = [];
  for (const kind of ['congruent', 'neutral', 'incongruent']) for (const target of ['left', 'right']) for (let i = 0; i < perCell; i++) out.push({ kind, target });
  return shuffle(out);
}

async function runTrials(api, trials, { feedback = false, p0 = 0, p1 = 1 } = {}) {
  const arrowBtn = (dir) => `<svg viewBox="0 0 50 40" width="40" height="32" style="display:inline-block;vertical-align:middle" aria-hidden="true">${glyph(0, dir, C.ink)}</svg>`;
  const layout = trialLayout({ buttons: [{ v: 'left', label: '', aria: 'Left' }, { v: 'right', label: '', aria: 'Right' }], tall: true });
  const [bl, br] = layout.resp.querySelectorAll('button');
  bl.innerHTML = arrowBtn('left'); br.innerHTML = arrowBtn('right');
  layout.resp.style.gap = '14px';
  api.show(layout.root);
  const keys = { f: 'left', j: 'right', arrowleft: 'left', arrowright: 'right' };
  const out = [];
  for (let i = 0; i < trials.length; i++) {
    const t = trials[i];
    layout.fb.textContent = '';
    layout.arena.replaceChildren(h('div', { class: 'fix' }, '+'));
    await api.wait(400 + Math.random() * 300);
    layout.arena.replaceChildren(h('div', { style: 'width:100%;display:grid;place-items:center', html: row(t.target, flankFor(t.kind, t.target)) }));
    const t0 = await api.frame();
    const { v, rt } = await api.respond(layout.resp, { t0, timeout: 1700, keys });
    const ok = v === t.target;
    out.push({ k: t.kind[0], d: t.target[0], v: v ? v[0] : null, rt: Math.round(rt), ok });
    layout.arena.replaceChildren();
    if (!ok) { layout.fb.className = 'feedback bad'; layout.fb.textContent = v == null ? 'Too slow' : 'The middle one pointed the other way'; await api.wait(550); }
    else if (feedback) { layout.fb.className = 'feedback ok'; layout.fb.textContent = 'Yes'; await api.wait(220); }
    api.progress(p0 + ((i + 1) / trials.length) * (p1 - p0));
    await api.wait(250);
  }
  return out;
}

function summarize(trials) {
  const by = (k) => median(cleanRTs(trials.filter((t) => t.k === k && t.ok).map((t) => t.rt)));
  const acc = (k) => { const a = trials.filter((t) => t.k === k); return a.length ? a.filter((t) => t.ok).length / a.length : NaN; };
  return {
    con: by('c'), neu: by('n'), inc: by('i'),
    accCon: acc('c'), accNeu: acc('n'), accInc: acc('i'),
    n: trials.length, errors: trials.filter((t) => !t.ok).length,
  };
}

export default {
  id: 'flanker',
  title: 'The flanker task',
  category: 'attention',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Which way does the middle arrow point? Its neighbours will try to tell you.',
  intro: `<p>A row of five symbols will appear. Tap the button for the direction of the <b>middle arrow</b> only.</p>
    <p>The arrows around it sometimes point the same way, sometimes the opposite way, and sometimes are plain dashes. Ignore them. Go as fast as you can without making mistakes.</p>
    <p style="font-size:14px;color:var(--mute)">About 60 rows after a short practice. On a keyboard, F and J or the arrow keys work too.</p>`,
  finding: {
    summary: `<p>In 1974 Barbara and Charles Eriksen asked people to identify a target letter in the middle of a short row, pressing one lever for H or K and the other for S or C. When the letters around it called for the opposite lever (an H surrounded by S's), people were reliably slower than when the neighbours matched the target, and the slowdown was largest when the flankers sat right next to it.</p>
      <p>The result showed that we cannot simply shut out things close to where we are looking. Attention behaves something like a spotlight with a minimum width, and anything inside it is processed far enough to start activating a response. Answering correctly means overriding that pull.</p>
      <p>The arrow version you just did comes from the Attention Network Test of Jin Fan, Michael Posner and colleagues (2002). The gap between clashing and matching rows, the <b>flanker effect</b>, is one of the standard measures of how well a person filters out distraction.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>One of the most reliable effects in cognitive psychology. It appears with letters, arrows, colours and faces, in children and older adults, and it is used in thousands of studies, from brain imaging to clinical research. With arrows and button presses, the effect is commonly somewhere around 50 to 120 ms.</p>
      <p>The caveat is the same as for the Stroop task: the average effect is rock solid, but one person's score bounces around from session to session. Hedge and colleagues (2018) showed that robust tasks like this one can make poor tools for ranking individuals, precisely because almost everyone shows the effect to a similar degree.</p>`,
  },
  sources: [
    { text: 'Eriksen, B. A., & Eriksen, C. W. (1974). Effects of noise letters upon the identification of a target letter in a nonsearch task. Perception & Psychophysics, 16(1), 143–149.', url: 'https://doi.org/10.3758/BF03203267' },
    { text: 'Fan, J., McCandliss, B. D., Sommer, T., Raz, A., & Posner, M. I. (2002). Testing the efficiency and independence of attentional networks. Journal of Cognitive Neuroscience, 14(3), 340–347.', url: 'https://doi.org/10.1162/089892902317361886' },
    { text: 'Hedge, C., Powell, G., & Sumner, P. (2018). The reliability paradox: Why robust cognitive tasks do not produce reliable individual differences. Behavior Research Methods, 50, 1166–1186.', url: 'https://doi.org/10.3758/s13428-017-0935-1' },
  ],
  metric: {
    key: 'flanker', label: 'Flanker effect', short: 'Flanker', unit: 'ms slower with clashing arrows', better: 'down',
    fmt: (v) => `${Math.round(v)} ms`, band: [50, 120],
    note: 'How much longer you take when the outer arrows point the opposite way. Arrow versions usually land somewhere between about 50 and 120 ms. Tiredness widens it; practice narrows it a little.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".35"><line x1="34" y1="75" x2="70" y2="75"/><polyline points="57,63 70,75 57,87"/><line x1="90" y1="75" x2="126" y2="75"/><polyline points="113,63 126,75 113,87"/><line x1="194" y1="75" x2="230" y2="75"/><polyline points="217,63 230,75 217,87"/><line x1="250" y1="75" x2="286" y2="75"/><polyline points="273,63 286,75 273,87"/></g><g fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"><line x1="142" y1="75" x2="178" y2="75"/><polyline points="155,63 142,75 155,87"/></g><rect x="128" y="46" width="64" height="58" rx="12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 4" opacity=".5"/></svg>`,

  async run(api) {
    await api.screen({ eyebrow: 'Practice', title: 'Eight to warm up', body: '<p>Tap the direction of the middle arrow. You will be told when you get one wrong.</p>', figure: `<div class="card pad" style="display:grid;place-items:center;gap:10px">${row('left', 'right', { w: '220px' })}<div style="font-size:13px;color:var(--mute)">Here the answer is left</div></div>`, button: 'Start practice' });
    await runTrials(api, shuffle(makeTrials(2)).slice(0, 8), { feedback: true, p0: 0.02, p1: 0.12 });
    await api.screen({ eyebrow: 'Now for real', title: 'Fast and accurate', body: '<p>No more feedback for right answers. Keep your eyes on the centre and a thumb on each button.</p>', button: 'Start' });
    await api.countdown();
    const trials = await runTrials(api, makeTrials(10), { p0: 0.12, p1: 1 });
    const s = summarize(trials);
    const diff = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? a - b : null);
    return {
      metrics: { flanker: diff(s.inc, s.con), cost: diff(s.inc, s.neu), facilitation: diff(s.neu, s.con), accuracy: (s.n - s.errors) / s.n },
      data: s,
    };
  },

  report(run, runs) {
    const d = run.data, m = run.metrics;
    const eff = Math.round(m.flanker ?? 0);
    const lo = Math.min(...[d.con, d.neu, d.inc].filter(Number.isFinite), 400);
    const figure = bars({
      items: [
        { label: 'Matching', value: d.con || 0, color: C.tealM, sub: `${Math.round((d.accCon || 0) * 100)}% right` },
        { label: 'Dashes', value: d.neu || 0, color: '#CBD3CF', sub: `${Math.round((d.accNeu || 0) * 100)}% right` },
        { label: 'Clashing', value: d.inc || 0, color: C.teal, sub: `${Math.round((d.accInc || 0) * 100)}% right` },
      ],
      fmt: (v) => `${Math.round(v)}`, min: Math.max(0, lo - 120),
      aria: `Median response times: matching ${ms(d.con)}, dashes ${ms(d.neu)}, clashing ${ms(d.inc)}`,
    });
    const verdict = eff > 120 ? `Clashing neighbours cost you ${eff} ms, more than most people show. The outer arrows had a firm grip on your attention today.`
      : eff >= 50 ? `Clashing neighbours slowed you by ${eff} ms, squarely in the usual range for the arrow task. Like Eriksen's volunteers, you could not keep the flankers out of your spotlight.`
      : eff >= 20 ? `Clashing neighbours slowed you by ${eff} ms: a clear effect, on the small side of typical. Some people narrow their focus well, and practice helps.`
      : eff <= -20 ? `You were actually ${Math.abs(eff)} ms faster when the outer arrows clashed. That reversal almost never holds up on a repeat; with about 20 rows of each kind, it is most likely noise, or a sign of rushing on the clashing rows.`
      : `The neighbours made little difference to your speed this time (${eff} ms). That is unusual for this task; check whether you made more errors on clashing rows, since some people trade accuracy for speed.`;
    const errNote = d.accInc < d.accCon - 0.05 ? ` You also made more mistakes on clashing rows (${Math.round(d.accInc * 100)}% right against ${Math.round(d.accCon * 100)}%), the same pull showing up as errors.` : '';
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.flanker != null);
    return {
      headline: eff >= 0 ? `<div class="headline-num">${eff}<small>ms slower with clashing arrows</small></div>` : `<div class="headline-num">${Math.abs(eff)}<small>ms faster with clashing arrows</small></div>`,
      figure: `${figure}<div class="legend"><span>Median time to answer, in milliseconds</span></div>`,
      verdict: verdict + errNote,
      kv: [
        ['Slowing from clashing arrows, against dashes', ms(m.cost ?? NaN)],
        ['Help from matching arrows, against dashes', ms(m.facilitation ?? NaN)],
        ['Errors', `${d.errors} of ${d.n}`],
        ...(prev.length ? [['Your average before', `${Math.round(mean(prev.map((r) => r.metrics.flanker)))} ms`]] : []),
      ],
      note: 'One short run is noisy: the same person can score 30 ms apart on two days. Several runs give a truer picture than any one of them.',
      showed: eff >= 20,
      summary: eff >= 0 ? `${eff} ms slower with clashing arrows` : `${Math.abs(eff)} ms faster with clashing arrows`,
    };
  },
};
