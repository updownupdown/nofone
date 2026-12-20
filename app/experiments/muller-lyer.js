import { h } from '../kit.js';
import { mean, shuffle } from '../stats.js';
import { C } from '../charts.js';

// Geometry, in viewBox units (the figure is drawn 330 wide, so one unit is about one CSS pixel).
const VB_W = 330, VB_H = 220;
const FIN = 22;                      // fin length
const ANG = (36 * Math.PI) / 180;    // fin angle from the shaft
const REF_Y = 66, TEST_Y = 162;

/**
 * One Müller-Lyer figure as SVG. fins: 'in' (arrowheads, <-->), 'out' (tails, >--<) or 'none'.
 * cx is the centre of the shaft, len its length.
 */
function figure(cx, y, len, fins, color = C.ink, width = 2.6) {
  const x1 = cx - len / 2, x2 = cx + len / 2;
  const dx = FIN * Math.cos(ANG), dy = FIN * Math.sin(ANG);
  let d = `M${x1.toFixed(1)} ${y}H${x2.toFixed(1)}`;
  if (fins !== 'none') {
    const s = fins === 'in' ? 1 : -1; // arrowheads point back toward the centre; tails point away
    d += `M${(x1 + s * dx).toFixed(1)} ${(y - dy).toFixed(1)}L${x1.toFixed(1)} ${y}L${(x1 + s * dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
    d += `M${(x2 - s * dx).toFixed(1)} ${(y - dy).toFixed(1)}L${x2.toFixed(1)} ${y}L${(x2 - s * dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

const label = (x, y, s) => `<text x="${x}" y="${y}" font-size="11" fill="${C.mute}" font-family="Outfit, sans-serif" letter-spacing=".08em">${s}</text>`;

// Configurations. 'A': arrowhead reference, tail test (the test looks too long, so people set it short).
// 'B': tail reference, arrowhead test (people set it long). 'N': no fins, a control for plain error.
const CONFIGS = {
  A: { ref: 'in', test: 'out' },
  B: { ref: 'out', test: 'in' },
  N: { ref: 'none', test: 'none' },
};

function buildTrials() {
  // Four of each illusion configuration, half starting short and half long, alternating A and B.
  const ab = [];
  const startsA = shuffle(['short', 'short', 'long', 'long']), startsB = shuffle(['short', 'long', 'short', 'long']);
  const first = Math.random() < 0.5 ? 'A' : 'B';
  for (let i = 0; i < 4; i++) {
    const pair = first === 'A' ? [['A', startsA[i]], ['B', startsB[i]]] : [['B', startsB[i]], ['A', startsA[i]]];
    for (const [cfg, start] of pair) ab.push({ cfg, start });
  }
  // Two no-fin controls, one starting short and one long, slotted in among them.
  const ctrl = shuffle([{ cfg: 'N', start: 'short' }, { cfg: 'N', start: 'long' }]);
  const out = [...ab];
  out.splice(6, 0, ctrl[1]);
  out.splice(2, 0, ctrl[0]);
  return out.map((t) => {
    const ref = 112 + Math.round(Math.random() * 36);                  // 112 to 148
    const k = t.start === 'short' ? 0.66 + Math.random() * 0.1 : 1.24 + Math.random() * 0.1;
    return { ...t, ref, startLen: Math.round(ref * k), refCx: 165 + Math.round((Math.random() - 0.5) * 40), testCx: 165 + Math.round((Math.random() - 0.5) * 40) };
  });
}

/** One adjustment trial. Resolves the chosen shaft length. */
async function adjust(api, t, { eyebrow, title }) {
  const cfg = CONFIGS[t.cfg];
  const min = Math.round(t.ref * 0.5), max = Math.round(t.ref * 1.6);
  let len = t.startLen;
  const svgWrap = h('div', { class: 'card', style: 'padding:6px 0;overflow:hidden' });
  const draw = () => {
    // Keep the adjustable figure on screen however long it gets.
    const half = len / 2 + FIN + 6;
    const cx = Math.min(VB_W - half, Math.max(half, t.testCx));
    svgWrap.innerHTML = `<svg viewBox="0 0 ${VB_W} ${VB_H}" width="100%" role="img" aria-label="Two lines with fins. Adjust the lower line until its shaft looks as long as the upper one.">
      ${label(14, 24, 'REFERENCE')}${figure(t.refCx, REF_Y, t.ref, cfg.ref)}
      <line x1="14" x2="${VB_W - 14}" y1="${(REF_Y + TEST_Y) / 2}" y2="${(REF_Y + TEST_Y) / 2}" stroke="${C.grid}"/>
      ${label(14, 122, 'ADJUST THIS ONE')}${figure(cx, TEST_Y, len, cfg.test, C.teal)}
    </svg>`;
  };
  const id = `ml${Math.random().toString(36).slice(2, 7)}`;
  const range = h('input', { id, class: 'range', type: 'range', min, max, step: 0.5, value: len, 'aria-label': 'Length of the lower line' });
  const set = (v) => { len = Math.min(max, Math.max(min, v)); range.value = len; draw(); };
  range.oninput = () => set(+range.value);
  const nudge = (d, text, aria) => h('button', { type: 'button', class: 'btn', style: 'flex:1;height:56px;font-size:22px', 'aria-label': aria, onclick: () => set(len + d) }, text);
  const done = h('button', { class: 'btn dark block', type: 'button' }, 'They look equal');
  api.show(h('div', { class: 'screen', style: 'gap:12px' },
    h('div', { class: 'eyebrow teal' }, eyebrow),
    h('h2', { style: 'font-size:21px' }, title),
    svgWrap,
    h('div', { class: 'foot', style: 'gap:12px' },
      range,
      h('div', { class: 'btn-row' }, nudge(-1, '−', 'Shorter by a little'), nudge(1, '+', 'Longer by a little')),
      h('div', { style: 'font-size:13px;color:var(--mute);text-align:center' }, 'Drag for big changes, use − and + to fine-tune. Judge the straight line only, not the fins.'),
      done)));
  draw();
  await api.tap(done);
  return len;
}

const pct1 = (v) => `${(Math.round(v * 10) / 10).toFixed(Math.abs(v) < 10 ? 1 : 0)}%`;

export default {
  id: 'muller-lyer',
  title: 'The Müller-Lyer illusion',
  category: 'perception',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Two lines, one with arrowheads and one with tails. Make them the same length.',
  intro: `<p>You will see two lines, one above the other. Stretch or shrink the <b>lower</b> line until its straight part looks exactly as long as the upper one.</p>
    <p>Most of the lines have little fins on their ends. Ignore them as best you can and judge only the horizontal line. There are ten lines in all, and a first one to try the controls.</p>
    <p style="font-size:14px;color:var(--mute)">Take your time. This is about what you see, not how fast you are, and there are no numbers to go by.</p>`,
  finding: {
    summary: `<p>In 1889 the German psychiatrist Franz Carl Müller-Lyer published a deceptively simple figure. A line ending in outward-splayed tails looks clearly <b>longer</b> than an identical line ending in arrowheads. It became one of the most studied illusions in vision science.</p>
      <p>In the 1960s Marshall Segall, Donald Campbell and Melville Herskovits tested nearly 2,000 people across more than a dozen societies in Africa, the Philippines and the United States. Students in Evanston, Illinois were among the most strongly fooled, while some groups, such as San foragers in the Kalahari, were barely affected. They proposed that growing up among right-angled buildings and rooms, a "carpentered world", teaches the eye to read the fins as corners seen in depth.</p>
      <p>The illusion is also a classic example of perception that knowledge cannot fix. You can measure the lines, know they are equal, and still see one as longer. Philosophers call this being <b>cognitively impenetrable</b>.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The illusion itself is among the most robust effects in perception. It appears with many methods, including adjustment like this, forced choice and pointing, in children as well as adults, and it has even been reported in some birds. Its size depends a lot on the drawing: longer fins and sharper angles make it stronger.</p>
      <p>The cultural part is less settled. Later studies found that the size of the illusion varies between groups, and Joseph Henrich and colleagues used it in 2010 as a leading example of how unusual Western student samples can be. But why groups differ is still debated: the carpentered-world account competes with explanations based on age, eye pigmentation, schooling and familiarity with pictures, and the original samples differed in many ways at once.</p>`,
  },
  sources: [
    { text: 'Müller-Lyer, F. C. (1889). Optische Urteilstäuschungen. Archiv für Physiologie, Supplement, 263–270.' },
    { text: 'Segall, M. H., Campbell, D. T., & Herskovits, M. J. (1963). Cultural differences in the perception of geometric illusions. Science, 139(3556), 769–771.', url: 'https://doi.org/10.1126/science.139.3556.769' },
    { text: 'Henrich, J., Heine, S. J., & Norenzayan, A. (2010). The weirdest people in the world? Behavioral and Brain Sciences, 33(2–3), 61–83.', url: 'https://doi.org/10.1017/S0140525X0999152X' },
  ],
  metric: {
    key: 'illusion', label: 'Müller-Lyer illusion', short: 'Müller-Lyer', unit: '% length misjudged', better: null,
    fmt: (v) => pct1(v), axisFmt: (v) => `${Math.round(v)}%`, ref: 0,
    note: 'How far apart you set the two shafts when they looked equal, averaged over arrowhead and tail references. 0% would mean no illusion. Knowing the trick barely changes it, though some people find it shrinks a little with repeated practice.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M95 50H225M113 37L95 50L113 63M207 37L225 50L207 63"/><path d="M95 104H225M77 91L95 104L77 117M243 91L225 104L243 117"/></g><g stroke="currentColor" stroke-width="1" stroke-dasharray="2 4" opacity=".45"><line x1="95" y1="28" x2="95" y2="128"/><line x1="225" y1="28" x2="225" y2="128"/></g></svg>`,

  async run(api) {
    // A first trial to learn the controls (no fins, not scored).
    await adjust(api, { cfg: 'N', ref: 130, startLen: 96, refCx: 160, testCx: 172 }, { eyebrow: 'Practice', title: 'Make the lower line match the upper one.' });
    await api.screen({ eyebrow: 'Now for real', title: 'Ten lines', body: '<p>From here on, most lines have fins. Keep judging only the straight part. Your settings are not shown to you until the end.</p>', button: 'Start' });
    const trials = buildTrials();
    const out = [];
    for (let i = 0; i < trials.length; i++) {
      api.progress(i / trials.length);
      const t = trials[i];
      const len = await adjust(api, t, { eyebrow: `Line ${i + 1} of ${trials.length}`, title: 'Make the lower shaft look as long as the upper one.' });
      out.push({ cfg: t.cfg, start: t.start, ref: t.ref, set: Math.round(len * 2) / 2, r: +(len / t.ref).toFixed(4) });
      await api.wait(150);
    }
    api.progress(1);
    // Misjudgement in the direction the illusion predicts, as a percentage of the reference.
    const ill = (cfg) => out.filter((t) => t.cfg === cfg).map((t) => (cfg === 'A' ? 1 - t.r : t.r - 1) * 100);
    const a = mean(ill('A')), b = mean(ill('B'));
    const ctrl = out.filter((t) => t.cfg === 'N');
    return {
      metrics: { illusion: (a + b) / 2 },
      data: { trials: out, a, b, ctrlBias: mean(ctrl.map((t) => (t.r - 1) * 100)), ctrlErr: mean(ctrl.map((t) => Math.abs(t.r - 1) * 100)) },
    };
  },

  report(run, runs) {
    const { a, b, ctrlErr, ctrlBias } = run.data;
    const ill = run.metrics.illusion;
    const rA = 1 - a / 100, rB = 1 + b / 100;
    // What looked equal, then the same shafts with the fins removed.
    const L = 128, cx = 165;
    const fig = `<svg viewBox="0 0 330 250" width="330" height="250" role="img" aria-label="Your average settings: with arrowheads on the reference you set the tailed line ${pct1(a)} shorter; with tails on the reference you set the arrowhead line ${pct1(b)} longer.">
      ${label(6, 16, 'WHAT LOOKED EQUAL TO YOU')}
      ${figure(cx, 44, L, 'in', C.ink, 2.2)}${figure(cx, 78, L * rA, 'out', C.teal, 2.2)}
      ${figure(cx, 120, L, 'out', C.ink, 2.2)}${figure(cx, 154, L * rB, 'in', C.teal, 2.2)}
      <line x1="6" x2="324" y1="178" y2="178" stroke="${C.grid}"/>
      ${label(6, 198, 'THE SAME SHAFTS WITHOUT FINS')}
      ${figure(cx, 214, L * rA, 'none', C.teal, 2.2)}${figure(cx, 228, L, 'none', C.ink, 2.2)}${figure(cx, 242, L * rB, 'none', C.teal, 2.2)}
    </svg>`;
    const showed = ill >= 4;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.illusion != null);
    const noise = ctrlErr != null ? ` With no fins your settings were off by ${pct1(ctrlErr)} on average, which is your baseline for plain measuring error.` : '';
    const verdict = ill >= 15 ? `The fins fooled you strongly: you set the lines ${pct1(ill)} apart on average while they looked equal. Like most people raised among straight walls and right angles, you could not see past them.`
      : ill >= 8 ? `The fins shifted your judgement by ${pct1(ill)} on average, a clear illusion in the classic direction: tails made a line look longer and arrowheads shorter.`
      : ill >= 4 ? `A modest illusion: the fins shifted you by ${pct1(ill)} on average, in the classic direction. Fins as short as these give a smaller effect than the bold figures in textbooks.`
      : ill > -2 ? `The fins barely moved you (${pct1(ill)} on average). That is unusual. Some people manage it by focusing hard on the line's ends, and it varies from day to day.`
      : `Your settings went slightly against the usual illusion (${pct1(ill)}). With a single run this is most likely noise, so it is worth trying again.`;
    return {
      headline: `<div class="headline-num">${pct1(ill)}<small>misjudged because of the fins</small></div>`,
      figure: `${fig}<div class="legend"><span><i style="background:${C.ink}"></i>Reference</span><span><i style="background:${C.teal}"></i>Your setting</span></div>`,
      verdict: `${verdict}${noise}`,
      kv: [
        ['Arrowhead reference: your tailed line', a >= 0 ? `${pct1(a)} shorter` : `${pct1(-a)} longer`],
        ['Tailed reference: your arrowhead line', b >= 0 ? `${pct1(b)} longer` : `${pct1(-b)} shorter`],
        ['No fins: average error', pct1(ctrlErr)],
        ...(Math.abs(ctrlBias) >= 2 ? [['No fins: you tended to set it', ctrlBias > 0 ? 'long' : 'short']] : []),
        ...(prev.length ? [['Your average before', pct1(mean(prev.map((r) => r.metrics.illusion)))]] : []),
      ],
      note: 'Averaging the two kinds of reference cancels out any general habit of setting the lower line long or short, so the headline number is the illusion alone.',
      showed,
      summary: `Lines misjudged by ${pct1(ill)}`,
    };
  },
};
