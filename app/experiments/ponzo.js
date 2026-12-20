import { mean, shuffle } from '../stats.js';
import { C } from '../charts.js';
import { adjust, explore, svgLabel, pct1, startAway } from './ebbinghaus.js';

// Geometry in viewBox units. Two rails converge towards a vanishing point above the figure.
const W = 330, H = 300, BOTTOM = 300, APEX_Y = -40, SPREAD = 147;
const UP_Y = 96, LOW_Y = 222;
const railX = (y, side) => 165 + side * SPREAD * ((y - APEX_Y) / (BOTTOM - APEX_Y));

function rails({ sleepers = false } = {}) {
  let s = '';
  if (sleepers) {
    // Sleepers spaced as if equally spaced on flat ground, so they bunch up towards the horizon.
    for (let k = 0; k < 16; k++) {
      const y = APEX_Y + (BOTTOM - APEX_Y) / (1 + k * 0.34);
      if (y < 18 || y > 296) continue;
      const w = railX(y, 1) - railX(y, -1), x1 = railX(y, -1) - w * 0.08, x2 = railX(y, 1) + w * 0.08;
      s += `<line x1="${x1.toFixed(1)}" x2="${x2.toFixed(1)}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#CBD3CF" stroke-width="${(1 + 3 * (y / H)).toFixed(1)}"/>`;
    }
  }
  for (const side of [-1, 1]) s += `<line x1="${railX(BOTTOM, side).toFixed(1)}" y1="${BOTTOM}" x2="${railX(14, side).toFixed(1)}" y2="14" stroke="${C.ink2}" stroke-width="2.4" stroke-linecap="round"/>`;
  return s;
}
const bar = (y, len, color) => `<line x1="${(165 - len / 2).toFixed(2)}" x2="${(165 + len / 2).toFixed(2)}" y1="${y}" y2="${y}" stroke="${color}" stroke-width="6"/>`;

// 'U': adjust the upper bar to match the lower (it looks longer, so people set it short).
// 'D': adjust the lower bar to match the upper (people set it long). Controls: the same without rails.
function buildTrials() {
  const s1 = shuffle(['low', 'high', Math.random() < 0.5 ? 'low' : 'high']), s2 = shuffle(['low', 'high', Math.random() < 0.5 ? 'low' : 'high']);
  const first = Math.random() < 0.5 ? 'U' : 'D', second = first === 'U' ? 'D' : 'U';
  const list = [];
  for (let i = 0; i < 3; i++) list.push({ adj: first, ctx: true, start: s1[i] }, { adj: second, ctx: true, start: s2[i] });
  const ctrl = shuffle([{ adj: 'U', ctx: false, start: Math.random() < 0.5 ? 'low' : 'high' }, { adj: 'D', ctx: false, start: Math.random() < 0.5 ? 'low' : 'high' }]);
  list.splice(4, 0, ctrl[1]);
  list.splice(2, 0, ctrl[0]);
  return list.map((t) => { const ref = 60 + Math.random() * 12; return { ...t, ref, startLen: startAway(ref, t.start, 0.14, 0.26) }; });
}

function trialSVG(t, len) {
  const upper = t.adj === 'U' ? len : t.ref, lower = t.adj === 'D' ? len : t.ref;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Two horizontal bars${t.ctx ? ' between converging lines' : ''}. Adjust the ${t.adj === 'U' ? 'upper' : 'lower'} bar until both look the same length.">
    ${t.ctx ? rails() : ''}
    ${bar(UP_Y, upper, t.adj === 'U' ? C.teal : C.ink)}${bar(LOW_Y, lower, t.adj === 'D' ? C.teal : C.ink)}
  </svg>`;
}

export default {
  id: 'ponzo',
  title: 'The Ponzo illusion',
  category: 'illusions',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Two equal bars between railway lines. The one nearer the horizon looks longer.',
  intro: `<p>You will see two horizontal bars, one above the other, usually between two lines that lean in towards each other. One bar is teal: stretch or shrink it until it looks <b>exactly as long</b> as the dark one.</p>
    <p>Judge the bars only. There are eight pairs, and sometimes the teal bar is the upper one, sometimes the lower.</p>
    <p style="font-size:14px;color:var(--mute)">There are no numbers to go by, and your settings stay hidden until the end.</p>`,
  finding: {
    summary: `<p>The Italian psychologist Mario Ponzo described this illusion in 1911. Two identical bars are drawn between a pair of converging lines, like railway tracks running into the distance. The bar nearer the point where the lines meet looks <b>longer</b>.</p>
      <p>The best-known explanation came from Richard Gregory in 1963. Converging lines are one of the strongest cues to depth, so the brain reads the upper bar as farther away. Something farther away that casts the same image on the eye must be bigger, so the brain scales it up, the same size constancy that stops a person walking away from you from seeming to shrink. Gregory called this <b>inappropriate constancy scaling</b>: a rule that serves us well in a three-dimensional world, misapplied to a flat drawing.</p>
      <p>In support, Herschel Leibowitz and colleagues reported in 1969 that the illusion grew stronger when the bars were placed on photographs with rich depth, such as a real receding track, than on the bare line drawing.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The illusion is reliable across methods, ages and cultures, and versions of it have been shown in other animals. Its size depends on how close the bars are to the converging lines and how much depth the scene suggests.</p>
      <p>The explanation is less settled than the effect. Depth scaling fits many findings, but a simpler account also works for the line drawing: the upper bar nearly fills the narrow gap between the lines, and things look bigger when they fill more of their surroundings. Both may contribute. Samuel Schwarzkopf and colleagues reported in 2011 that people with a smaller primary visual cortex tended to show stronger Ponzo and Ebbinghaus illusions, hinting that individual differences in the illusion have a physical basis.</p>`,
  },
  sources: [
    { text: 'Ponzo, M. (1911). Intorno ad alcune illusioni nel campo delle sensazioni tattili, sull\u2019illusione di Aristotele e fenomeni analoghi. Archives Italiennes de Biologie.' },
    { text: 'Gregory, R. L. (1963). Distortion of visual space as inappropriate constancy scaling. Nature, 199(4894), 678–680.', url: 'https://doi.org/10.1038/199678a0' },
    { text: 'Leibowitz, H., Brislin, R., Perlmutter, L., & Hennessy, R. (1969). Ponzo perspective illusion as a manifestation of space perception. Science, 166(3909), 1174–1176.', url: 'https://doi.org/10.1126/science.166.3909.1174' },
    { text: 'Schwarzkopf, D. S., Song, C., & Rees, G. (2011). The surface area of human V1 predicts the subjective experience of object size. Nature Neuroscience, 14(1), 28–30.', url: 'https://doi.org/10.1038/nn.2706' },
  ],
  metric: {
    key: 'illusion', label: 'Ponzo illusion', short: 'Ponzo', unit: '% length misjudged', better: null,
    fmt: (v) => pct1(v), axisFmt: (v) => `${Math.round(v)}%`, ref: 0,
    note: 'How much longer the bar near the vanishing point looked, from your settings with the rails minus your settings without them. 0% would mean the rails had no effect on you.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g stroke="currentColor" stroke-linecap="round"><line x1="70" y1="146" x2="146" y2="6" stroke-width="2.4" opacity=".55"/><line x1="250" y1="146" x2="174" y2="6" stroke-width="2.4" opacity=".55"/><g opacity=".22" stroke-width="2"><line x1="78" x2="242" y1="134" y2="134"/><line x1="96" x2="224" y1="102" y2="102"/><line x1="111" x2="209" y1="75" y2="75"/><line x1="123" x2="197" y1="53" y2="53"/><line x1="132" x2="188" y1="36" y2="36"/></g><line x1="134" x2="186" y1="45" y2="45" stroke-width="6" stroke-linecap="butt"/><line x1="134" x2="186" y1="118" y2="118" stroke-width="6" stroke-linecap="butt"/></g></svg>`,

  async run(api) {
    const practice = { adj: 'D', ctx: false, ref: 70, startLen: 52 };
    await adjust(api, { eyebrow: 'Practice', title: 'Make the teal bar as long as the dark one.', draw: (v) => trialSVG(practice, v), min: 35, max: 105, step: 0.25, fine: 0.5, value: practice.startLen, aria: 'Length of the teal bar', less: ['−', 'Shorter by a little'], more: ['+', 'Longer by a little'] });
    await api.screen({ eyebrow: 'Now for real', title: 'Eight pairs', body: '<p>Most pairs now sit between two leaning lines. Keep judging only the bars. Sometimes the teal bar is on top, sometimes below.</p>', button: 'Start' });
    const trials = buildTrials();
    const out = [];
    for (let i = 0; i < trials.length; i++) {
      api.progress((i / trials.length) * 0.9);
      const t = trials[i];
      const len = await adjust(api, {
        eyebrow: `Pair ${i + 1} of ${trials.length}`, title: `Make the ${t.adj === 'U' ? 'upper' : 'lower'} teal bar as long as the dark one.`,
        draw: (v) => trialSVG(t, v), min: t.ref * 0.6, max: t.ref * 1.45, step: 0.25, fine: 0.5, value: t.startLen,
        aria: 'Length of the teal bar', less: ['−', 'Shorter by a little'], more: ['+', 'Longer by a little'],
        hint: 'Drag for big changes, use − and + to fine-tune. Judge the bars only.',
      });
      out.push({ adj: t.adj, ctx: t.ctx, start: t.start, ref: +t.ref.toFixed(2), set: +len.toFixed(2), r: +(len / t.ref).toFixed(4) });
      await api.wait(150);
    }
    api.progress(0.9);
    // How the upper bar looked relative to the lower, in percent: positive means the upper looked longer.
    const upperBoost = (t) => (t.adj === 'U' ? 1 - t.r : t.r - 1) * 100;
    const withRails = out.filter((t) => t.ctx).map(upperBoost), without = out.filter((t) => !t.ctx).map(upperBoost);
    const raw = mean(withRails), base = mean(without);
    const u = mean(out.filter((t) => t.ctx && t.adj === 'U').map(upperBoost)), d = mean(out.filter((t) => t.ctx && t.adj === 'D').map(upperBoost));
    await explore(api, {
      eyebrow: 'See how it works', title: 'Take the scene apart',
      body: '<p>Here are two identical bars. Add depth with sleepers, take the rails away, or show guides at the true ends of the bars.</p>',
      controls: [
        { key: 'ctx', label: 'Surroundings', options: [{ v: 'rails', label: 'Rails' }, { v: 'sleepers', label: 'With sleepers' }, { v: 'none', label: 'None' }] },
        { key: 'guides', label: 'True length', options: [{ v: false, label: 'Hidden' }, { v: true, label: 'Show guides' }] },
      ],
      state: { ctx: 'sleepers', guides: false },
      draw: (st) => `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Two identical bars between converging rails.">
        ${st.ctx !== 'none' ? rails({ sleepers: st.ctx === 'sleepers' }) : ''}${bar(UP_Y, 66, C.ink)}${bar(LOW_Y, 66, C.ink)}
        ${st.guides ? `<g stroke="${C.red}" stroke-width="1.2" stroke-dasharray="3 3"><line x1="132" x2="132" y1="${UP_Y - 14}" y2="${LOW_Y + 14}"/><line x1="198" x2="198" y1="${UP_Y - 14}" y2="${LOW_Y + 14}"/></g>` : ''}
      </svg>`,
      button: 'See my result',
    });
    api.progress(1);
    return {
      metrics: { illusion: raw - base },
      data: { trials: out, raw, base, u, d, ctrlErr: mean(out.filter((t) => !t.ctx).map((t) => Math.abs(t.r - 1) * 100)) },
    };
  },

  report(run, runs) {
    const { raw, base, u, d, ctrlErr } = run.data;
    const ill = run.metrics.illusion;
    // What looked equal: the upper bar at the reference, the lower at the length that matched it.
    const L = 62, lowEq = L * (1 + raw / 100);
    const panel = (x, ctx, title) => `<g transform="translate(${x} 18) scale(0.48)">${ctx ? rails() : ''}${bar(UP_Y, L, C.ink)}${bar(LOW_Y, lowEq, C.teal)}</g>${svgLabel(x + 79, 176, title, 'middle')}`;
    const fig = `<svg viewBox="0 0 330 186" width="330" height="186" role="img" aria-label="With rails, a lower bar ${pct1(raw)} longer than the upper one looked equal to you.">
      ${svgLabel(6, 12, 'WHAT LOOKED EQUAL TO YOU')}
      ${panel(4, true, 'AS YOU SAW THEM')}${panel(168, false, 'WITHOUT THE RAILS')}
    </svg>`;
    const showed = ill >= 3;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.illusion != null);
    const verdict = ill >= 10 ? `The rails fooled you strongly: the bar near the vanishing point looked ${pct1(ill)} longer than its twin. Your visual system took the drawing as a scene in depth and scaled the far bar up.`
      : ill >= 5 ? `A clear Ponzo illusion: with the rails in place the upper bar looked ${pct1(ill)} longer than the lower one, compared with how you judged the same bars on a blank page.`
      : ill >= 3 ? `A modest illusion of ${pct1(ill)}: the rails made the upper bar look a little longer, in the classic direction.`
      : ill > -2 ? `The rails barely moved you (${pct1(ill)}). Bare line drawings give a weaker Ponzo effect than scenes with real depth, and a single run is noisy.`
      : `Your settings went against the usual illusion (${pct1(ill)}). With one run that is most likely noise, so it is worth trying again.`;
    return {
      headline: `<div class="headline-num">${pct1(Math.abs(ill))}<small>${ill >= 0 ? 'longer' : 'shorter'}, near the vanishing point</small></div>`,
      figure: `${fig}<div class="legend"><span><i style="background:${C.ink}"></i>Reference</span><span><i style="background:${C.teal}"></i>The length that looked equal</span></div>`,
      verdict,
      kv: [
        ['Adjusting the upper bar', u >= 0 ? `set ${pct1(u)} short` : `set ${pct1(-u)} long`],
        ['Adjusting the lower bar', d >= 0 ? `set ${pct1(d)} long` : `set ${pct1(-d)} short`],
        ['Same bars, no rails', base >= 0 ? `upper looked ${pct1(base)} longer` : `upper looked ${pct1(-base)} shorter`],
        ['No rails: average error', pct1(ctrlErr)],
        ...(prev.length ? [['Your average before', pct1(mean(prev.map((r) => r.metrics.illusion)))]] : []),
      ],
      note: 'The headline subtracts your judgements without rails from those with them, so a general habit of seeing higher things as larger, or of setting bars long, does not count as illusion.',
      showed,
      summary: ill >= 0 ? `Upper bar looked ${pct1(ill)} longer` : `Upper bar looked ${pct1(-ill)} shorter`,
    };
  },
};
