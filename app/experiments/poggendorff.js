import { mean, shuffle } from '../stats.js';
import { C } from '../charts.js';
import { adjust, explore, svgLabel, deg1 } from './ebbinghaus.js';

// Geometry in viewBox units: a vertical band in the middle, an oblique line passing behind it.
const W = 330, H = 330, MID = 165, BW = 56, EX = 56;
const XL = MID - BW / 2, XR = MID + BW / 2;
const rad = (d) => (d * Math.PI) / 180, degOf = (r) => (r * 180) / Math.PI;

/** Positions for a line at angle a (degrees from horizontal), rising (dir 1) or falling (dir -1) to the right. */
function geom(a, dir) {
  const k = Math.tan(rad(a));
  const yL = H / 2 + dir * (BW / 2) * k;          // where the left piece meets the band
  const yTrue = yL - dir * BW * k;                // where the true continuation leaves it
  return { k, yL, yTrue };
}
function pieces(a, dir, offset, { color = C.ink, adjColor = C.teal } = {}) {
  const { k, yL, yTrue } = geom(a, dir);
  const yR = yTrue + offset;
  return `<line x1="${XL - EX}" y1="${(yL + dir * EX * k).toFixed(2)}" x2="${XL}" y2="${yL.toFixed(2)}" stroke="${color}" stroke-width="2.6" stroke-linecap="butt"/>`
    + `<line x1="${XR}" y1="${yR.toFixed(2)}" x2="${XR + EX}" y2="${(yR - dir * EX * k).toFixed(2)}" stroke="${adjColor}" stroke-width="2.6" stroke-linecap="butt"/>`;
}
const band = (kind = 'solid') => kind === 'none' ? ''
  : kind === 'outline' ? `<g stroke="${C.ink2}" stroke-width="2"><line x1="${XL}" x2="${XL}" y1="18" y2="${H - 18}"/><line x1="${XR}" x2="${XR}" y1="18" y2="${H - 18}"/></g>`
  : `<rect x="${XL}" y="18" width="${BW}" height="${H - 36}" fill="#D9E2DF" stroke="#B4C2BE" stroke-width="1.5"/>`;
// The control shows only tiny ticks far from the line to mark the gap.
const ticks = `<g stroke="${C.faint}" stroke-width="1.2"><line x1="${XL}" x2="${XL}" y1="10" y2="18"/><line x1="${XR}" x2="${XR}" y1="10" y2="18"/><line x1="${XL}" x2="${XL}" y1="${H - 18}" y2="${H - 10}"/><line x1="${XR}" x2="${XR}" y1="${H - 18}" y2="${H - 10}"/></g>`;

function trialSVG(t, offset) {
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="A slanted line ${t.band ? 'passing behind a vertical band' : 'with a gap in it'}. Move the teal piece until it looks like the continuation of the dark one.">
    ${t.band ? band('solid') : ticks}${pieces(t.a, t.dir, offset)}
  </svg>`;
}

function buildTrials() {
  // Six with the band (two angles, rising and falling, plus two more), and two without it.
  const banded = shuffle([[60, 1], [60, -1], [50, 1], [50, -1], [Math.random() < 0.5 ? 60 : 50, 1], [Math.random() < 0.5 ? 60 : 50, -1]]).map(([a, dir]) => ({ band: true, a, dir }));
  const ctrl = shuffle([{ band: false, a: 60, dir: 1 }, { band: false, a: 50, dir: -1 }]);
  banded.splice(4, 0, ctrl[1]);
  banded.splice(2, 0, ctrl[0]);
  return banded.map((t) => ({ ...t, start: (Math.random() < 0.5 ? -1 : 1) * (22 + Math.random() * 22) }));
}

/** Score a setting: vertical error in the classic (flatter) direction, and the angle that implies. */
function score(t, offset) {
  const err = offset * t.dir;                                  // positive: the line was set flatter than true
  const perceived = degOf(Math.atan(Math.tan(rad(t.a)) - err / BW));
  return { err, angle: t.a - perceived };
}

export default {
  id: 'poggendorff',
  title: 'The Poggendorff illusion',
  category: 'illusions',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'A straight line disappears behind a band. Where does it come out?',
  intro: `<p>A slanted line runs into a band and comes out the other side. Slide the <b>teal piece</b> up or down until it looks like the exact continuation of the dark piece, as if one straight line ran behind the band.</p>
    <p>There are eight lines, after one to learn the controls. Two of them have no band at all.</p>
    <p style="font-size:14px;color:var(--mute)">Trust your eyes rather than lining things up with your finger. There are no numbers to go by.</p>`,
  finding: {
    summary: `<p>In 1860 the physicist Johann Christian Poggendorff, editor of the journal Annalen der Physik, noticed something odd in a figure sent to him by the astronomer Friedrich Zöllner. Where a slanted line was interrupted by a band, its two pieces no longer seemed to line up. The illusion took his name.</p>
      <p>When people adjust one piece until the two look continuous, they set it <b>off the true line</b>, consistently in one direction: the line behaves as if it crossed the gap at a flatter angle, closer to perpendicular to the band, than it really does. One old idea is that the eye exaggerates the sharp angles where the line meets the band. Michael Morgan argued in 1999 that the error comes from how the brain estimates the direction of the invisible stretch of line inside the band, and found biases of about 2 to 7 degrees across observers with an adjustment task like this one.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The illusion is robust and has been measured many times since the nineteenth century. It persists when the band is reduced to two thin parallel lines, and it grows as the angle between the line and the band gets sharper and as the band gets wider.</p>
      <p>Why it happens is still debated. Accounts based on exaggerated acute angles, on reading the figure in depth, and on the way neurons estimate orientation each explain some findings and struggle with others. Gerald Westheimer's 2008 review of geometric illusions treats the Poggendorff as one of the least settled.</p>`,
  },
  sources: [
    { text: 'Zöllner, F. (1860). Ueber eine neue Art von Pseudoskopie und ihre Beziehungen zu den von Plateau und Oppel beschriebenen Bewegungsphänomenen. Annalen der Physik, 186(7), 500–523.', url: 'https://doi.org/10.1002/andp.18601860712' },
    { text: 'Morgan, M. J. (1999). The Poggendorff illusion: A bias in the estimation of the orientation of virtual lines by second-stage filters. Vision Research, 39(14), 2361–2380.', url: 'https://doi.org/10.1016/S0042-6989(98)00243-0' },
    { text: 'Westheimer, G. (2008). Illusions in the spatial sense of the eye: Geometrical–optical illusions and the neural representation of space. Vision Research, 48(20), 2128–2142.', url: 'https://doi.org/10.1016/j.visres.2008.05.016' },
  ],
  metric: {
    key: 'angle', label: 'Poggendorff illusion', short: 'Poggendorff', unit: 'degrees of misalignment', better: null,
    fmt: (v) => deg1(v), axisFmt: (v) => `${Math.round(v)}°`, ref: 0,
    note: 'How far your settings behind the band bent the line towards a flatter path, minus the same measure with no band. Morgan (1999) found about 2 to 7 degrees across observers.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="136" y="8" width="48" height="134" fill="currentColor" opacity=".18"/><g stroke="currentColor" stroke-width="3" stroke-linecap="butt"><line x1="62" y1="134" x2="136" y2="91"/><line x1="184" y1="63" x2="258" y2="20"/></g><line x1="184" y1="78" x2="258" y2="35" stroke="currentColor" stroke-width="2" stroke-dasharray="3 5" opacity=".45"/></svg>`,

  async run(api) {
    const practice = { band: false, a: 55, dir: 1 };
    await adjust(api, { eyebrow: 'Practice', title: 'Line the teal piece up with the dark one.', draw: (o) => trialSVG(practice, o), min: -60, max: 60, step: 0.25, fine: 0.5, value: 36, aria: 'Height of the teal piece', less: ['−', 'Up a little'], more: ['+', 'Down a little'], done: 'It lines up' });
    await api.screen({ eyebrow: 'Now for real', title: 'Eight lines', body: '<p>Most lines now pass behind a band. Imagine the line running straight on behind it, and move the teal piece to where it should come out.</p>', button: 'Start' });
    const trials = buildTrials();
    const out = [];
    for (let i = 0; i < trials.length; i++) {
      api.progress((i / trials.length) * 0.9);
      const t = trials[i];
      const o = await adjust(api, {
        eyebrow: `Line ${i + 1} of ${trials.length}`, title: 'Make the teal piece continue the dark one.',
        draw: (v) => trialSVG(t, v), min: -60, max: 60, step: 0.25, fine: 0.5, value: t.start,
        aria: 'Height of the teal piece', less: ['−', 'Up a little'], more: ['+', 'Down a little'], done: 'It lines up',
        hint: 'Drag for big changes, use − and + to fine-tune.',
      });
      const s = score(t, o);
      out.push({ band: t.band, a: t.a, dir: t.dir, set: +o.toFixed(2), err: +s.err.toFixed(2), angle: +s.angle.toFixed(3) });
      await api.wait(150);
    }
    api.progress(0.9);
    const bandA = mean(out.filter((t) => t.band).map((t) => t.angle)), ctrlA = mean(out.filter((t) => !t.band).map((t) => t.angle));
    const bandPx = mean(out.filter((t) => t.band).map((t) => t.err)), ctrlPx = mean(out.filter((t) => !t.band).map((t) => t.err));
    const at = (a) => mean(out.filter((t) => t.band && t.a === a).map((t) => t.angle));
    await explore(api, {
      eyebrow: 'See how it works', title: 'This line really is straight',
      body: '<p>Both pieces here lie on one straight line. Try the band as an outline or take it away, and show the hidden stretch of line.</p>',
      controls: [
        { key: 'band', label: 'Band', options: [{ v: 'solid', label: 'Solid' }, { v: 'outline', label: 'Outline' }, { v: 'none', label: 'None' }] },
        { key: 'line', label: 'Hidden stretch', options: [{ v: false, label: 'Hidden' }, { v: true, label: 'Show it' }] },
      ],
      state: { band: 'solid', line: false },
      draw: (st) => {
        const { yL, yTrue } = geom(60, 1);
        return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="A straight line passing behind a band.">
          ${band(st.band)}${pieces(60, 1, 0, { adjColor: C.ink })}
          ${st.line ? `<line x1="${XL}" y1="${yL.toFixed(2)}" x2="${XR}" y2="${yTrue.toFixed(2)}" stroke="${C.red}" stroke-width="1.6" stroke-dasharray="3 3"/>` : ''}
        </svg>`;
      },
      button: 'See my result',
    });
    api.progress(1);
    return {
      metrics: { angle: bandA - ctrlA },
      data: { trials: out, bandA, ctrlA, bandPx, ctrlPx, a60: at(60), a50: at(50) },
    };
  },

  report(run, runs) {
    const { bandA, ctrlA, bandPx, ctrlPx, a60, a50 } = run.data;
    const ill = run.metrics.angle;
    // Draw your average setting on a 60 degree line, next to the true continuation.
    const t = { a: 60, dir: 1 };
    const off = Math.max(-60, Math.min(60, bandPx * t.dir));
    const { yTrue } = geom(60, 1);
    const e1 = yTrue - EX * Math.tan(rad(60)), e2 = e1 + off;
    let ly1 = e1 + 4, ly2 = e2 + 4;
    if (Math.abs(ly1 - ly2) < 13) ly2 = e2 >= e1 ? ly1 + 13 : ly1 - 13;
    const fig = `<svg viewBox="0 0 330 330" width="330" height="330" role="img" aria-label="Your average setting came out ${Math.abs(bandPx).toFixed(1)} units ${bandPx >= 0 ? 'below' : 'above'} the true continuation.">
      ${band('solid')}${pieces(60, 1, off)}
      <line x1="${XR}" y1="${yTrue.toFixed(2)}" x2="${XR + EX}" y2="${(yTrue - EX * Math.tan(rad(60))).toFixed(2)}" stroke="${C.ink}" stroke-width="1.6" stroke-dasharray="4 4"/>
      ${svgLabel(XR + EX + 6, ly1.toFixed(1), 'TRUE')}${svgLabel(XR + EX + 6, ly2.toFixed(1), 'YOURS')}
    </svg>`;
    const flat = (v) => (v >= 0 ? `${deg1(v)} flatter` : `${deg1(-v)} steeper`);
    const showed = ill >= 1;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.angle != null);
    const verdict = ill >= 5 ? `The band bent the line strongly for you: your settings implied a path ${deg1(ill)} flatter than the real one, at the high end of what Morgan found.`
      : ill >= 2 ? `A clear Poggendorff illusion: behind the band you set the line ${deg1(ill)} flatter than true, within the 2 to 7 degree range Morgan reported.`
      : ill >= 1 ? `A small illusion: behind the band your settings bent the line ${deg1(ill)} towards a flatter path, in the classic direction.`
      : ill > -1 ? `The band hardly moved you (${deg1(ill)}). That is less than most people show, though a single run is noisy and it is worth repeating.`
      : `Your settings went against the usual illusion (${deg1(ill)}). With one run that is most likely noise.`;
    return {
      headline: `<div class="headline-num">${deg1(ill)}<small>off the true line</small></div>`,
      figure: `${fig}<div class="legend"><span><i style="background:${C.teal}"></i>Your average setting, drawn to scale</span><span>Dashed: where the line really goes</span></div>`,
      verdict,
      kv: [
        ['With the band', flat(bandA)],
        ['Steeper lines (60°)', flat(a60)],
        ['Shallower lines (50°)', flat(a50)],
        ['No band', flat(ctrlA)],
        ['Vertical miss with the band', `${Math.abs(bandPx).toFixed(1)} px ${bandPx >= 0 ? 'too flat' : 'too steep'}`],
        ...(Math.abs(ctrlPx) >= 3 ? [['Vertical miss without it', `${Math.abs(ctrlPx).toFixed(1)} px`]] : []),
        ...(prev.length ? [['Your average before', deg1(mean(prev.map((r) => r.metrics.angle)))]] : []),
      ],
      note: 'Flatter means closer to a right angle with the band. The headline subtracts your settings without the band, which measure plain alignment error, from those with it.',
      showed,
      summary: `Line bent ${deg1(ill)} behind the band`,
    };
  },
};
