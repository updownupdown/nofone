import { h, trialLayout } from '../kit.js';
import { median, mean, cleanRTs, shuffle } from '../stats.js';
import { bars, C } from '../charts.js';

// Two colours that differ in lightness as well as hue, so they stay distinct for everyone.
const COLS = {
  teal: { name: 'Teal', fill: '#1F6F6B' },
  amber: { name: 'Amber', fill: '#D9A441' },
};

const ms = (v) => (Number.isFinite(v) ? `${Math.round(v)} ms` : 'n/a');
const swatch = (fill) => `<span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:${fill};margin-right:8px;vertical-align:-2px"></span>`;

/** 2 colours x 2 sides, balanced and shuffled, avoiding long runs of the same side. */
function makeTrials(perCell) {
  const out = [];
  for (const colour of ['teal', 'amber']) for (const side of ['left', 'right']) for (let i = 0; i < perCell; i++) out.push({ colour, side });
  let list = shuffle(out);
  // Break up runs of four or more on the same side so position stays unpredictable.
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 3; i < list.length; i++) {
      if (list[i].side === list[i - 1].side && list[i].side === list[i - 2].side && list[i].side === list[i - 3].side) {
        const j = list.findIndex((t, k) => k > i && t.side !== list[i].side);
        const k = j >= 0 ? j : list.findIndex((t, k2) => k2 < i - 3 && t.side !== list[i].side);
        if (k >= 0) [list[i], list[k]] = [list[k], list[i]];
      }
    }
  }
  return list;
}

async function runTrials(api, trials, map, { feedback = false, p0 = 0, p1 = 1 } = {}) {
  // map: { left: 'teal', right: 'amber' }
  const layout = trialLayout({
    buttons: [
      { v: 'left', label: '', aria: `${COLS[map.left].name}, left` },
      { v: 'right', label: '', aria: `${COLS[map.right].name}, right` },
    ],
    tall: true,
  });
  const [bl, br] = layout.resp.querySelectorAll('button');
  bl.innerHTML = `${swatch(COLS[map.left].fill)}${COLS[map.left].name}`;
  br.innerHTML = `${swatch(COLS[map.right].fill)}${COLS[map.right].name}`;
  layout.resp.style.gap = '14px';
  api.show(layout.root);
  const keys = { f: 'left', j: 'right', arrowleft: 'left', arrowright: 'right' };
  const out = [];
  for (let i = 0; i < trials.length; i++) {
    const t = trials[i];
    const correct = map.left === t.colour ? 'left' : 'right';
    layout.fb.textContent = '';
    layout.arena.replaceChildren(h('div', { class: 'fix' }, '+'));
    await api.wait(400 + Math.random() * 250);
    const sq = h('div', {
      style: `position:absolute;top:50%;${t.side}:6%;width:min(26vw,104px);aspect-ratio:1;border-radius:14px;transform:translateY(-50%);background:${COLS[t.colour].fill}`,
    });
    layout.arena.replaceChildren(h('div', { class: 'fix', style: 'opacity:.35' }, '+'), sq);
    const t0 = await api.frame();
    const { v, rt } = await api.respond(layout.resp, { t0, timeout: 1500, keys });
    const ok = v === correct;
    out.push({ s: t.side, c: t.colour, con: t.side === correct, v, rt: Math.round(rt), ok });
    layout.arena.replaceChildren();
    if (!ok) { layout.fb.className = 'feedback bad'; layout.fb.textContent = v == null ? 'Too slow' : 'Other colour'; await api.wait(500); }
    else if (feedback) { layout.fb.className = 'feedback ok'; layout.fb.textContent = 'Yes'; await api.wait(220); }
    api.progress(p0 + ((i + 1) / trials.length) * (p1 - p0));
    await api.wait(250);
  }
  return out;
}

function summarize(trials) {
  const rts = (f) => cleanRTs(trials.filter((t) => t.ok && f(t)).map((t) => t.rt));
  const acc = (f) => { const a = trials.filter(f); return a.length ? a.filter((t) => t.ok).length / a.length : NaN; };
  const con = median(rts((t) => t.con)), inc = median(rts((t) => !t.con));
  // Sequence effect (Gratton-style): the Simon effect after a matching trial versus after a clashing one.
  // Uses only trials that follow a correct answer.
  const seq = (prevCon) => {
    const pick = (cur) => cleanRTs(trials.filter((t, i) => i > 0 && trials[i - 1].ok && trials[i - 1].con === prevCon && t.ok && t.con === cur).map((t) => t.rt));
    const a = pick(true), b = pick(false);
    return a.length >= 3 && b.length >= 3 ? median(b) - median(a) : null;
  };
  return {
    con, inc,
    accCon: acc((t) => t.con), accInc: acc((t) => !t.con),
    afterCon: seq(true), afterInc: seq(false),
    n: trials.length, errors: trials.filter((t) => !t.ok).length,
  };
}

export default {
  id: 'simon',
  title: 'The Simon effect',
  category: 'attention',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Answer by colour. Where the square appears is not supposed to matter.',
  intro: `<p>A square will flash up on the left or the right of the screen. Answer by its <b>colour</b> only, using the two big buttons at the bottom.</p>
    <p>The side it appears on tells you nothing, so try to ignore it. Go as fast as you can while staying accurate.</p>
    <p style="font-size:14px;color:var(--mute)">About 64 squares after a short practice. Rest a thumb on each button. On a keyboard, F and J work too.</p>`,
  finding: {
    summary: `<p>In 1967 J. Richard Simon and Alan Rudell played the words "left" and "right" into one ear or the other through headphones, and asked people to press a left or right key according to the <b>word</b>. Which ear heard it was irrelevant, yet people answered faster when the ear matched the key they had to press.</p>
      <p>The same thing happens with sight. A stimulus on the right speeds right-hand answers and slows left-hand ones, even when its position is meaningless. Location seems to be coded automatically and to prime the response on the same side. The gap between matching and clashing trials is the <b>Simon effect</b>, usually around 20 to 30 ms with a visual task like this one.</p>
      <p>It is smaller than the Stroop effect, but it is cleaner in one way: the conflict is purely spatial, with no reading involved. That has made it a favourite tool for studying how perception and action are linked, and how the brain resolves competing response tendencies.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Very reliable. Hundreds of studies have found it with sounds, lights, arrows and words, with hands, feet and eye movements, and even when the hands are crossed, where it follows the side of the response rather than the hand. Reviews by Lu and Proctor (1995) and Hommel (2011) treat it as one of the most robust effects in the field.</p>
      <p>Two well-known wrinkles. The effect shrinks for slower responses, as if the automatic pull of location fades within a few hundred milliseconds. And it is much smaller, sometimes absent, on a trial that follows a clashing trial, which is taken as a sign that the brain briefly tightens its control after a conflict. As with other conflict tasks, the average effect is far more dependable than any single person's score.</p>`,
  },
  sources: [
    { text: 'Simon, J. R., & Rudell, A. P. (1967). Auditory S-R compatibility: The effect of an irrelevant cue on information processing. Journal of Applied Psychology, 51(3), 300–304.', url: 'https://doi.org/10.1037/h0020586' },
    { text: 'Lu, C.-H., & Proctor, R. W. (1995). The influence of irrelevant location information on performance: A review of the Simon and spatial Stroop effects. Psychonomic Bulletin & Review, 2(2), 174–207.', url: 'https://doi.org/10.3758/BF03210959' },
    { text: 'Hommel, B. (2011). The Simon effect as tool and heuristic. Acta Psychologica, 136(2), 189–202.', url: 'https://doi.org/10.1016/j.actpsy.2010.04.011' },
  ],
  metric: {
    key: 'simon', label: 'Simon effect', short: 'Simon', unit: 'ms slower when side and answer clash', better: 'down',
    fmt: (v) => `${Math.round(v)} ms`, band: [15, 40],
    note: 'How much longer you take when the square appears on the side opposite the button you need. Visual versions usually land between about 15 and 40 ms. With so few trials, a run can easily swing by 15 ms either way.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><line x1="160" y1="58" x2="160" y2="70" stroke="currentColor" stroke-width="1.5" opacity=".5"/><line x1="154" y1="64" x2="166" y2="64" stroke="currentColor" stroke-width="1.5" opacity=".5"/><rect x="226" y="40" width="48" height="48" rx="9" fill="#D9A441"/><rect x="46" y="40" width="48" height="48" rx="9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 4" opacity=".45"/><rect x="40" y="110" width="104" height="26" rx="8" fill="#fff" stroke="currentColor" stroke-width="1.2"/><rect x="176" y="110" width="104" height="26" rx="8" fill="#fff" stroke="currentColor" stroke-width="1.2"/><rect x="74" y="118" width="10" height="10" rx="2.5" fill="currentColor"/><rect x="210" y="118" width="10" height="10" rx="2.5" fill="#D9A441"/><path d="M250 96 L228 106" stroke="currentColor" stroke-width="1.2" opacity=".35"/></svg>`,

  async run(api) {
    // Keep one colour-to-side mapping per person, chosen at random the first time.
    let left = api.prefs.get('left', null);
    if (left !== 'teal' && left !== 'amber') { left = Math.random() < 0.5 ? 'teal' : 'amber'; api.prefs.set('left', left); }
    const map = { left, right: left === 'teal' ? 'amber' : 'teal' };
    const legend = `<div class="card pad" style="display:flex;justify-content:space-around;font-size:15px"><span>${swatch(COLS[map.left].fill)}${COLS[map.left].name}: left button</span><span>${swatch(COLS[map.right].fill)}${COLS[map.right].name}: right button</span></div>`;
    await api.screen({ eyebrow: 'Practice', title: 'Colour decides, not place', body: `<p>${COLS[map.left].name} means the <b>left</b> button, ${COLS[map.right].name.toLowerCase()} means the <b>right</b> button, wherever the square appears.</p>`, figure: legend, button: 'Start practice' });
    await runTrials(api, makeTrials(2), map, { feedback: true, p0: 0.02, p1: 0.12 });
    await api.screen({ eyebrow: 'Now for real', title: 'Fast and accurate', body: '<p>No more feedback for right answers. Keep looking at the centre and let the square come to you.</p>', figure: legend, button: 'Start' });
    await api.countdown();
    const trials = await runTrials(api, makeTrials(16), map, { p0: 0.12, p1: 1 });
    const s = summarize(trials);
    return {
      metrics: { simon: Number.isFinite(s.con) && Number.isFinite(s.inc) ? s.inc - s.con : null, accuracy: (s.n - s.errors) / s.n },
      data: s,
      cond: `${COLS[map.left].name.toLowerCase()} on the left`,
    };
  },

  report(run, runs) {
    const d = run.data, m = run.metrics;
    const eff = Math.round(m.simon ?? 0);
    const figure = bars({
      items: [
        { label: 'Same side', value: d.con || 0, color: C.tealM, sub: `${Math.round((d.accCon || 0) * 100)}% right` },
        { label: 'Opposite side', value: d.inc || 0, color: C.teal, sub: `${Math.round((d.accInc || 0) * 100)}% right` },
      ],
      fmt: (v) => `${Math.round(v)}`, min: Math.max(0, Math.min(d.con || 0, d.inc || 0) - 120),
      aria: `Median response time: square on the same side as the answer ${Math.round(d.con)} ms, opposite side ${Math.round(d.inc)} ms`,
    });
    const verdict = eff > 40 ? `When the square sat on the opposite side, you took ${eff} ms longer. That is a strong Simon effect, at the top of the usual range: the square's position tugged hard at your hands.`
      : eff >= 15 ? `When the square sat on the opposite side, you took ${eff} ms longer, right in the range that visual versions of the task usually find. Position pulled at your response even though you knew it meant nothing.`
      : eff >= 5 ? `You were ${eff} ms slower when the square was on the opposite side: a small effect in the classic direction, a little below the usual 15 to 40 ms. With 64 trials that is within normal day-to-day noise.`
      : eff > -5 ? `Position made almost no difference to you this time (${eff} ms). The average effect is robust, but single runs this short often miss it; very slow, careful answers also tend to wash it out.`
      : `You were actually ${Math.abs(eff)} ms faster on opposite-side trials. That reversal is almost certainly noise from a short run rather than a real reversal.`;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.simon != null);
    const kv = [
      ['Same side', ms(d.con)],
      ['Opposite side', ms(d.inc)],
      ['Errors', `${d.errors} of ${d.n}`],
    ];
    if (d.afterCon != null && d.afterInc != null) kv.push(['Effect after a same-side trial', `${Math.round(d.afterCon)} ms`], ['Effect after an opposite-side trial', `${Math.round(d.afterInc)} ms`]);
    if (prev.length) kv.push(['Your average before', `${Math.round(mean(prev.map((r) => r.metrics.simon)))} ms`]);
    const errNote = d.accInc < d.accCon - 0.05 ? ' You also made more mistakes when the side clashed, the same conflict showing up as errors instead of time.' : '';
    return {
      headline: eff >= 0 ? `<div class="headline-num">${eff}<small>ms slower when the side clashed</small></div>` : `<div class="headline-num">${Math.abs(eff)}<small>ms faster when the side clashed</small></div>`,
      figure: `${figure}<div class="legend"><span>Median time to answer, in milliseconds</span></div>`,
      verdict: verdict + errNote,
      kv,
      note: d.afterCon != null && d.afterInc != null ? 'The last two rows split your effect by what came just before. In most people it is bigger after a same-side trial and shrinks or vanishes after an opposite-side one, as if a clash makes you briefly more careful. With this few trials each, treat them as a curiosity.' : '',
      showed: eff >= 10,
      summary: eff >= 0 ? `${eff} ms slower when side and colour clashed` : `${Math.abs(eff)} ms faster when side and colour clashed`,
    };
  },
};
