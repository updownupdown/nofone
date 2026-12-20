import { mean, shuffle } from '../stats.js';
import { C } from '../charts.js';
import { adjust, svgLabel, greyHex } from './ebbinghaus.js';

// A light grey ground leaves room above it, so a patch can be set brighter than the background.
const BG_L = 80, BG = greyHex(BG_L), INK = '#1C2321';
const W = 330, H = 300;
const CEN = { x: 165, y: 130 };
const VERTS = [-90, 30, 150].map((a) => ({ a, x: CEN.x + 92 * Math.cos((a * Math.PI) / 180), y: CEN.y + 92 * Math.sin((a * Math.PI) / 180) }));
const R = 32;
const fmtL = (v) => `${(Math.round(v * 10) / 10).toFixed(1)}`;

/** A disc with a 60 degree mouth facing angle f (degrees). */
function pacman(x, y, f) {
  const h = 30, rad = (d) => (d * Math.PI) / 180;
  const p1 = [x + R * Math.cos(rad(f + h)), y + R * Math.sin(rad(f + h))], p2 = [x + R * Math.cos(rad(f - h)), y + R * Math.sin(rad(f - h))];
  return `<path d="M${x.toFixed(2)} ${y.toFixed(2)}L${p1[0].toFixed(2)} ${p1[1].toFixed(2)}A${R} ${R} 0 1 1 ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}Z" fill="${INK}"/>`;
}
/** The Kanizsa figure; rot turns every disc by that many degrees (0: the triangle, 180: mouths facing out). */
function figure(rot = 0, { edges = false } = {}) {
  let s = VERTS.map((v) => pacman(v.x, v.y, v.a + 180 + rot)).join('');
  if (edges) s += `<path d="M${VERTS.map((v) => `${v.x.toFixed(2)} ${v.y.toFixed(2)}`).join('L')}Z" fill="none" stroke="${C.red}" stroke-width="1.2" stroke-dasharray="3 3"/>`;
  return s;
}
const ground = (h = H) => `<rect width="${W}" height="${h}" rx="14" fill="${BG}"/>`;
const patch = (L) => `<rect x="${CEN.x - 18}" y="242" width="36" height="36" fill="${greyHex(L)}"/>`;

function trialSVG(t, L) {
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Three black discs ${t.rot ? 'facing outward' : 'with mouths forming a triangle'}, and a small grey square below. Adjust the square to match the middle of the figure.">
    ${ground()}${figure(t.rot)}${patch(L)}
    <path d="M${CEN.x} 214V232" stroke="${greyHex(70)}" stroke-width="1"/><path d="M${CEN.x - 4} 226L${CEN.x} 232L${CEN.x + 4} 226" fill="none" stroke="${greyHex(70)}" stroke-width="1"/>
  </svg>`;
}

function buildTrials() {
  const k = shuffle(['low', 'high']), c = shuffle(['low', 'high']);
  const first = Math.random() < 0.5;
  const list = first ? [{ rot: 0, start: k[0] }, { rot: 180, start: c[0] }, { rot: 0, start: k[1] }, { rot: 180, start: c[1] }]
    : [{ rot: 180, start: c[0] }, { rot: 0, start: k[0] }, { rot: 180, start: c[1] }, { rot: 0, start: k[1] }];
  return list.map((t) => ({ ...t, startL: t.start === 'low' ? BG_L - 3 - Math.random() * 4 : BG_L + 8 + Math.random() * 5 }));
}

const SAW = [
  { label: 'Yes, a clear bright triangle', value: 'clear' },
  { label: 'Yes, faintly', value: 'faint' },
  { label: 'I see a triangle, but not brighter', value: 'shape' },
  { label: 'No, just three cut discs', value: 'no' },
];

export default {
  id: 'kanizsa',
  title: 'The Kanizsa triangle',
  category: 'illusions',
  minutes: 2,
  blind: false,
  oneShot: false,
  hook: 'Three cut discs, and a bright triangle with edges that are not there.',
  intro: `<p>You will see three black discs, each with a wedge cut out. First, say what you see. Then turn the discs and watch what happens.</p>
    <p>Finally, four times, you will set the grey of a small square to match the <b>middle of the figure</b>, between the discs.</p>
    <p style="font-size:14px;color:var(--mute)">Turn off any night mode and avoid glare on the screen. About two minutes.</p>`,
  finding: {
    summary: `<p>In 1955 the Italian psychologist Gaetano Kanizsa published figures in which the visual system builds shapes out of nothing. Three discs with wedges cut out of them, arranged just so, produce a <b>triangle</b> lying on top of them. Its edges seem to run across blank paper, and its surface usually looks a little brighter than the background, although there is no line and no difference in brightness there at all.</p>
      <p>Kanizsa took these <b>illusory contours</b> as evidence that perception completes what it sees into the most likely objects: three neat bites out of three discs are a coincidence, while a triangle lying over three whole discs is a simple explanation. He popularised the figures in Scientific American in 1976.</p>
      <p>In 1984 Rüdiger von der Heydt, Esther Peterhans and Günter Baumgartner found neurons in the visual cortex of monkeys, in an area called V2, that responded to illusory edges much as they did to real ones. The brain does not just notice that a triangle would explain the scene; early visual areas signal its edges.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Illusory contours are seen by nearly everyone, including young infants, and have been demonstrated in several other animals. The effect weakens or disappears when the discs are turned so their cut-outs no longer line up, as you saw.</p>
      <p>The brightness of the triangle is the subtler part. It is real for most observers but small, and it varies from person to person and with the figure, for instance with the size of the discs and the gaps between them. Whether the brightness creates the edges, or the edges create the brightness, is still discussed.</p>`,
  },
  sources: [
    { text: 'Kanizsa, G. (1955). Margini quasi-percettivi in campi con stimolazione omogenea. Rivista di Psicologia, 49(1), 7–30.' },
    { text: 'Kanizsa, G. (1976). Subjective contours. Scientific American, 234(4), 48–52.', url: 'https://doi.org/10.1038/scientificamerican0476-48' },
    { text: 'von der Heydt, R., Peterhans, E., & Baumgartner, G. (1984). Illusory contours and cortical neuron responses. Science, 224(4654), 1260–1262.', url: 'https://doi.org/10.1126/science.6539501' },
  ],
  metric: {
    key: 'brightness', label: 'Illusory brightness', short: 'Kanizsa', unit: 'lightness units above the background', better: null,
    fmt: (v) => fmtL(v), axisFmt: (v) => `${Math.round(v)}`, ref: 0,
    note: 'How much lighter you set a patch to match the inside of the illusory triangle, compared with the same spot when the discs face outward. 0 would mean the triangle looked no brighter than its surroundings.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="currentColor"><path d="M160.0 32.0L149.0 51.1A22 22 0 1 1 171.0 51.1Z"/><path d="M210.2 119.0L199.2 99.9A22 22 0 1 1 188.2 119.0Z"/><path d="M109.8 119.0L131.8 119.0A22 22 0 1 1 120.8 99.9Z"/></g></svg>`,

  async run(api) {
    const saw = await api.choose({
      title: 'Do you see a triangle that looks brighter than the background?',
      figure: `<div class="card" style="padding:6px 0;overflow:hidden"><svg viewBox="0 0 ${W} 240" width="100%" role="img" aria-label="Three black discs with wedges cut out, facing each other.">${ground(240)}${figure(0)}</svg></div>`,
      options: SAW,
    });
    api.progress(0.15);
    // Let the person turn the discs and see the triangle come and go.
    let turned = 0;
    await adjust(api, {
      eyebrow: 'See how it works', title: 'Turn the discs',
      draw: (r) => { turned = Math.max(turned, Math.abs(r)); return `<svg viewBox="0 0 ${W} 240" width="100%" role="img" aria-label="Three discs with wedges cut out, turned by the slider.">${ground(240)}${figure(r)}</svg>`; },
      min: -180, max: 180, step: 1, fine: 10, value: 0, aria: 'Turn the discs', less: ['↺', 'Turn anticlockwise'], more: ['↻', 'Turn clockwise'],
      done: 'Continue', hint: 'Watch the edges of the triangle as the mouths stop lining up.',
    });
    api.progress(0.3);
    await api.screen({ eyebrow: 'Now measure it', title: 'Match the grey', body: '<p>Set the small square to the same grey as the <b>middle of the figure</b>, the space between the three discs. Sometimes the discs face in, sometimes out.</p>', button: 'Start' });
    const trials = buildTrials();
    const out = [];
    for (let i = 0; i < trials.length; i++) {
      api.progress(0.3 + (i / trials.length) * 0.7);
      const t = trials[i];
      const L = await adjust(api, {
        eyebrow: `Match ${i + 1} of ${trials.length}`, title: 'Make the square the same grey as the middle of the figure.',
        draw: (v) => trialSVG(t, v), min: BG_L - 10, max: BG_L + 16, step: 0.1, fine: 0.5, value: t.startL,
        aria: 'Lightness of the square', less: ['−', 'A little darker'], more: ['+', 'A little lighter'], done: 'They match',
        hint: 'Drag for big changes, use − and + to fine-tune.',
      });
      out.push({ rot: t.rot, start: t.start, set: +L.toFixed(2), d: +(L - BG_L).toFixed(2) });
      await api.wait(150);
    }
    api.progress(1);
    const k = mean(out.filter((t) => t.rot === 0).map((t) => t.d)), c = mean(out.filter((t) => t.rot !== 0).map((t) => t.d));
    return {
      metrics: { brightness: k - c },
      data: { trials: out, saw, k, c, turned: Math.round(turned) },
    };
  },

  report(run, runs) {
    const { saw, k, c } = run.data;
    const b = run.metrics.brightness;
    const seen = saw === 'clear' || saw === 'faint';
    const showed = seen;
    const sq = (x, L, label, outline) => `<rect x="${x}" y="34" width="56" height="56" fill="${greyHex(L)}"${outline ? ` stroke="${greyHex(68)}" stroke-dasharray="3 3"` : ''}/>${svgLabel(x + 28, 122, label, 'middle')}`;
    const fig = `<svg viewBox="0 0 330 128" width="330" height="128" role="img" aria-label="The greys you chose: ${fmtL(k)} units above the background inside the triangle, ${fmtL(c)} with the discs turned out.">
      ${svgLabel(6, 12, 'YOUR MATCHES, ON THE REAL BACKGROUND')}
      <rect x="0" y="22" width="330" height="80" rx="12" fill="${BG}"/>
      ${sq(40, BG_L + k, 'TRIANGLE')}${sq(137, BG_L + c, 'DISCS TURNED')}${sq(234, BG_L, 'BACKGROUND', true)}
    </svg>`;
    const sawText = { clear: 'You saw a clear bright triangle', faint: 'You saw the triangle faintly', shape: 'You saw a triangle but not a brighter one', no: 'You did not see a triangle' }[saw];
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.brightness != null);
    const meas = b >= 2 ? `and your matches agreed: you set the triangle's middle ${fmtL(b)} lightness units brighter than the same spot with the discs turned out.`
      : b > -1 ? `but your matches barely differed between the triangle and the turned discs (${fmtL(b)} units). The brightness is subtle and hard to match against a separate square.`
      : `but you set the triangle's middle slightly darker than the turned-out version (${fmtL(b)} units). With only four matches that is most likely noise.`;
    const verdict = `${sawText}, ${seen ? meas : `and your matches showed ${fmtL(b)} units of difference. Some people see the edges without any brightening, and a few see neither at first.`}`;
    return {
      headline: `<div class="headline-num">${fmtL(b)}<small>units brighter inside the triangle</small></div>`,
      figure: fig,
      verdict,
      kv: [
        ['What you saw', { clear: 'a clear bright triangle', faint: 'a faint triangle', shape: 'a triangle, not brighter', no: 'no triangle' }[saw]],
        ['Triangle: above the background', `${fmtL(k)} units`],
        ['Discs turned out: above the background', `${fmtL(c)} units`],
        ...(prev.length ? [['Your average before', `${fmtL(mean(prev.map((r) => r.metrics.brightness)))} units`]] : []),
      ],
      note: 'Lightness units run from 0 for black to 100 for white. Matching against the turned-out discs cancels any habit of setting the square too light or too dark, so the headline is the brightening alone.',
      showed,
      summary: !seen ? 'Did not see a brighter triangle' : b >= 0.5 ? `Saw the triangle, ${fmtL(b)} units brighter` : 'Saw the triangle, no brightening in the matches',
    };
  },
};
