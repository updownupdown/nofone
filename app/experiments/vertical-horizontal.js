import { mean, shuffle } from '../stats.js';
import { C } from '../charts.js';
import { adjust, explore, svgLabel, pct1, startAway } from './ebbinghaus.js';

// Figures, in viewBox units. 'T': an inverted T, the vertical rising from the middle of the horizontal.
// 'L': the vertical at one end. 'S': a T on its side, the horizontal running from the middle of the vertical.
// '+': a cross (demonstration only). The person always adjusts the vertical.
const W = 330, H = 300, BASE = 262, SW = 3;

function shape(kind, h, v, { vColor = C.teal, hColor = C.ink, x0 = 165, base = BASE, mid = 157, flip = false } = {}) {
  const line = (x1, y1, x2, y2, c) => `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="${c}" stroke-width="${SW}" stroke-linecap="butt"/>`;
  if (kind === 'T') return line(x0 - h / 2, base, x0 + h / 2, base, hColor) + line(x0, base - SW / 2, x0, base - v, vColor);
  if (kind === 'L') {
    const xv = flip ? x0 + h / 2 : x0 - h / 2;
    return line(x0 - h / 2 - (flip ? 0 : SW / 2), base, x0 + h / 2 + (flip ? SW / 2 : 0), base, hColor) + line(xv, base + SW / 2, xv, base - v, vColor);
  }
  if (kind === 'S') {
    const xv = x0 - h / 2;
    return line(xv, mid - v / 2, xv, mid + v / 2, vColor) + line(xv + SW / 2, mid, xv + h, mid, hColor);
  }
  // Cross: both lines bisect each other.
  return line(x0 - h / 2, mid, x0 + h / 2, mid, hColor) + line(x0, mid - v / 2, x0, mid + v / 2, vColor);
}

function buildTrials() {
  const kinds = [...shuffle(['T', 'L', 'S']), ...shuffle(['T', 'L', 'S']), ...shuffle(['T', 'L'])];
  const starts = { T: shuffle(['low', 'high', Math.random() < 0.5 ? 'low' : 'high']), L: shuffle(['low', 'high', Math.random() < 0.5 ? 'low' : 'high']), S: shuffle(['low', 'high']) };
  const used = { T: 0, L: 0, S: 0 };
  return kinds.map((kind) => {
    const h = 110 + Math.random() * 30;
    const start = starts[kind][used[kind]++];
    return { kind, h, start, startV: startAway(h, start, 0.16, 0.28), flip: Math.random() < 0.5 };
  });
}

const trialSVG = (t, v) => `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="A horizontal and a vertical line. Adjust the vertical until both look the same length.">${shape(t.kind, t.h, v, { flip: t.flip })}</svg>`;

export default {
  id: 'vertical-horizontal',
  title: 'The vertical–horizontal illusion',
  category: 'illusions',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'An upside-down T. Make the upright as long as the crossbar.',
  intro: `<p>Each figure has a dark horizontal line and a teal vertical one. Stretch or shrink the <b>vertical</b> until the two lines look exactly the same length.</p>
    <p>The figures come in three shapes: an upside-down T, an L, and a T lying on its side. There are eight in all, after one to learn the controls.</p>
    <p style="font-size:14px;color:var(--mute)">Hold your phone upright and straight in front of you. There are no numbers to go by.</p>`,
  finding: {
    summary: `<p>A vertical line looks longer than a horizontal line of the same length. The physiologist Adolf Fick described this in 1851, and it is sometimes called the Fick illusion. The upside-down T is the classic version, and the strongest: most people make the upright noticeably shorter than the crossbar before the two look equal.</p>
      <p>Two things are going on at once. One is a genuine bias for orientation: verticals simply look longer. Teodor Künnapas suggested in 1955 that this comes from the shape of the visual field, which is wider than it is tall, so a vertical line fills more of it. The other is <b>bisection</b>: a line that is cut in half by another looks shorter than one that is not. In the upside-down T the crossbar is cut in half, so both effects push the same way.</p>
      <p>Pascal Mamassian and Marie de Montalembert pulled the two apart in 2010 by testing the T, the L and the cross in different orientations. A simple model fitted their data well: an orientation bias of about <b>6%</b> and a bisection bias of about <b>16%</b>. The L has only the first, and the T on its side sets them against each other. That is why this run uses all three shapes.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The illusion is long established and easy to reproduce, with drawings, with real objects, and even with distances on the ground. Its size varies with the shape of the figure, as the two-factor account predicts, and somewhat between people and groups.</p>
      <p>The explanations are less settled than the effect. The shape of the visual field, perspective (a vertical line on a page is like a line receding along the ground) and the way attention scans a line have all been proposed, and studies comparing ages, cultures and the two halves of the brain have not given a single clear answer.</p>`,
  },
  sources: [
    { text: 'Künnapas, T. M. (1955). An analysis of the "vertical-horizontal illusion." Journal of Experimental Psychology, 49(2), 134–140.', url: 'https://doi.org/10.1037/h0045229' },
    { text: 'Mamassian, P., & de Montalembert, M. (2010). A simple model of the vertical–horizontal illusion. Vision Research, 50(10), 956–962.', url: 'https://doi.org/10.1016/j.visres.2010.03.005' },
    { text: 'Westheimer, G. (2008). Illusions in the spatial sense of the eye: Geometrical–optical illusions and the neural representation of space. Vision Research, 48(20), 2128–2142.', url: 'https://doi.org/10.1016/j.visres.2008.05.016' },
  ],
  metric: {
    key: 'illusion', label: 'Vertical–horizontal illusion', short: 'Upside-down T', unit: '% shorter vertical in the upside-down T', better: null,
    fmt: (v) => pct1(v), axisFmt: (v) => `${Math.round(v)}%`, ref: 0,
    note: 'How much shorter you made the upright of the upside-down T than its crossbar when they looked equal. Orientation and bisection both push this way, so it is usually the largest of the three shapes.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g stroke="currentColor" stroke-width="4"><line x1="52" x2="152" y1="126" y2="126"/><line x1="102" x2="102" y1="124" y2="26"/><line x1="206" x2="206" y1="25" y2="125"/><line x1="208" x2="306" y1="75" y2="75" opacity=".5"/></g></svg>`,

  async run(api) {
    const practice = { kind: 'L', h: 120, flip: false };
    await adjust(api, { eyebrow: 'Practice', title: 'Make the teal line as long as the dark one.', draw: (v) => trialSVG(practice, v), min: 70, max: 180, step: 0.25, fine: 0.5, value: 88, aria: 'Length of the vertical line', less: ['−', 'Shorter by a little'], more: ['+', 'Longer by a little'] });
    await api.screen({ eyebrow: 'Now for real', title: 'Eight figures', body: '<p>The shapes now vary. Each time, make the teal vertical look exactly as long as the dark horizontal.</p>', button: 'Start' });
    const trials = buildTrials();
    const out = [];
    for (let i = 0; i < trials.length; i++) {
      api.progress((i / trials.length) * 0.9);
      const t = trials[i];
      const v = await adjust(api, {
        eyebrow: `Figure ${i + 1} of ${trials.length}`, title: 'Make the teal line as long as the dark one.',
        draw: (x) => trialSVG(t, x), min: t.h * 0.6, max: t.h * 1.45, step: 0.25, fine: 0.5, value: t.startV,
        aria: 'Length of the vertical line', less: ['−', 'Shorter by a little'], more: ['+', 'Longer by a little'],
      });
      out.push({ kind: t.kind, start: t.start, h: +t.h.toFixed(2), v: +v.toFixed(2), r: +(v / t.h).toFixed(4) });
      await api.wait(150);
    }
    api.progress(0.9);
    const r = (k) => mean(out.filter((t) => t.kind === k).map((t) => t.r));
    const rT = r('T'), rL = r('L'), rS = r('S');
    // Two-factor model: T: rT = (1-b)/(1+a); S: rS = 1/((1+a)(1-b)); L: rL = 1/(1+a).
    const orientTS = 1 / Math.sqrt(rT * rS) - 1, bisect = 1 - Math.sqrt(rT / rS), orientL = 1 / rL - 1;
    await explore(api, {
      eyebrow: 'See how it works', title: 'Two equal lines',
      body: '<p>In each shape below the two lines are exactly the same length. Switch shapes to feel the two forces, and lay the vertical flat to check.</p>',
      controls: [
        { key: 'kind', label: 'Shape', options: [{ v: 'T', label: 'Upside-down T' }, { v: 'L', label: 'L' }, { v: 'S', label: 'Side T' }, { v: '+', label: 'Cross' }] },
        { key: 'flat', label: 'Check', options: [{ v: false, label: 'As drawn' }, { v: true, label: 'Lay the vertical flat' }] },
      ],
      state: { kind: 'T', flat: false },
      draw: (st) => {
        const L = 130;
        const pos = st.kind === 'S' || st.kind === '+' ? { mid: 140 } : { base: 226 };
        const fig = shape(st.kind, L, L, { vColor: C.ink, ...pos });
        const flat = st.flat ? `<line x1="${165 - L / 2}" x2="${165 + L / 2}" y1="266" y2="266" stroke="${C.teal}" stroke-width="${SW}"/>${svgLabel(165, 288, 'THE VERTICAL, LAID FLAT', 'middle')}` : '';
        return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="A figure made of two lines of equal length.">${fig}${flat}</svg>`;
      },
      button: 'See my result',
    });
    api.progress(1);
    return {
      metrics: { illusion: (1 - rT) * 100 },
      data: { trials: out, rT, rL, rS, orientL: orientL * 100, orientTS: orientTS * 100, bisect: bisect * 100 },
    };
  },

  report(run, runs) {
    const { rT, rL, rS, orientL, bisect } = run.data;
    const ill = run.metrics.illusion;
    const h = 78;
    const panel = (cx, kind, ratio, title) => `${shape(kind, h, h * ratio, { x0: cx, base: 150, mid: 92 })}${svgLabel(cx, 182, title, 'middle')}`;
    const fig = `<svg viewBox="0 0 330 190" width="330" height="190" role="img" aria-label="The vertical lengths that looked equal to a horizontal line: upside-down T ${pct1((rT - 1) * 100)}, L ${pct1((rL - 1) * 100)}, side T ${pct1((rS - 1) * 100)}.">
      ${svgLabel(6, 14, 'WHAT LOOKED EQUAL TO YOU, TO SCALE')}
      ${panel(58, 'T', rT, 'UPSIDE-DOWN T')}${panel(170, 'L', rL, 'L')}${panel(282, 'S', rS, 'SIDE T')}
    </svg>`;
    const showed = ill >= 4;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.illusion != null);
    const verdict = ill >= 15 ? `A strong illusion: in the upside-down T you made the upright ${pct1(ill)} shorter than the crossbar before they looked equal. Both orientation and bisection were working on you.`
      : ill >= 8 ? `A clear illusion: in the upside-down T you made the upright ${pct1(ill)} shorter than the crossbar, the classic result.`
      : ill >= 4 ? `A modest illusion: in the upside-down T your upright came out ${pct1(ill)} short. Most people show a little more than this, but the direction is the classic one.`
      : ill > -3 ? `The upside-down T barely fooled you (${pct1(ill)}). That is unusual for this figure, so it is worth repeating another day.`
      : `You made the upright longer than the crossbar (${pct1(-ill)} longer), against the usual direction. With one run that is most likely noise.`;
    const fmtSet = (ratio) => { const p = (ratio - 1) * 100; return p <= 0 ? `${pct1(-p)} shorter` : `${pct1(p)} longer`; };
    return {
      headline: `<div class="headline-num">${pct1(ill)}<small>shorter upright looked equal</small></div>`,
      figure: `${fig}<div class="legend"><span><i style="background:${C.ink}"></i>Horizontal</span><span><i style="background:${C.teal}"></i>Your vertical</span></div>`,
      verdict,
      kv: [
        ['Upside-down T: your vertical', fmtSet(rT)],
        ['L: your vertical', fmtSet(rL)],
        ['Side T: your vertical', fmtSet(rS)],
        ['Orientation bias, from the L', `${pct1(orientL)} (model: about 6%)`],
        ['Bisection bias, from the two Ts', `${pct1(bisect)} (model: about 16%)`],
        ...(prev.length ? [['Your average before', pct1(mean(prev.map((r) => r.metrics.illusion)))]] : []),
      ],
      note: 'The L carries only the orientation bias. In the upside-down T bisection adds to it; in the side T, where the vertical is the line cut in half, bisection works against it. The two biases are estimated with Mamassian and de Montalembert\u2019s model from just a few settings, so treat them as rough.',
      showed,
      summary: `Upright set ${pct1(ill)} short in the T`,
    };
  },
};
