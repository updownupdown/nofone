import { mean, shuffle } from '../stats.js';
import { C } from '../charts.js';
import { adjust, explore, svgLabel, greyHex } from './ebbinghaus.js';

// Lightness in CIE L* units: 0 is black, 100 is white. A step of 1 is about the smallest difference
// most people can see between two large patches side by side.
const DARK = 18, LIGHT = 92, MIDS = 56;
const W = 330, H = 200, X0 = 15, X1 = 315, TOP = 22, BOT = 172, PATCH = 46;
const PX = { left: 90, right: 240 };   // patch centres
const fmtL = (v) => `${(Math.round(v * 10) / 10).toFixed(1)}`;

function scene({ bg, refSide, refL, testL, bridge = false }) {
  let s = '';
  if (bg === 'halves' || bg === 'halves-rev') {
    const leftDark = bg === 'halves';
    s += `<rect x="${X0}" y="${TOP}" width="150" height="${BOT - TOP}" fill="${greyHex(leftDark ? DARK : LIGHT)}"/><rect x="165" y="${TOP}" width="150" height="${BOT - TOP}" fill="${greyHex(leftDark ? LIGHT : DARK)}"/>`;
  } else if (bg === 'gradient' || bg === 'gradient-rev') {
    const id = `g${Math.random().toString(36).slice(2, 7)}`;
    const [a, b] = bg === 'gradient' ? [DARK, LIGHT] : [LIGHT, DARK];
    // Several stops so the ramp is even in lightness rather than in screen values.
    const stops = Array.from({ length: 9 }, (_, i) => `<stop offset="${i / 8}" stop-color="${greyHex(a + ((b - a) * i) / 8)}"/>`).join('');
    s += `<defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0">${stops}</linearGradient></defs><rect x="${X0}" y="${TOP}" width="${X1 - X0}" height="${BOT - TOP}" fill="url(#${id})"/>`;
  } else {
    s += `<rect x="${X0}" y="${TOP}" width="${X1 - X0}" height="${BOT - TOP}" fill="${greyHex(MIDS)}"/>`;
  }
  const cy = (TOP + BOT) / 2;
  const patch = (side, L) => `<rect x="${PX[side] - PATCH / 2}" y="${cy - PATCH / 2}" width="${PATCH}" height="${PATCH}" fill="${greyHex(L)}"/>`;
  const testSide = refSide === 'left' ? 'right' : 'left';
  if (bridge) s += `<rect x="${PX.left}" y="${cy - 8}" width="${PX.right - PX.left}" height="16" fill="${greyHex(refL)}"/>`;
  s += patch(refSide, refL) + patch(testSide, testL);
  return s;
}
const labels = (refSide) => `${svgLabel(PX[refSide], 190, 'REFERENCE', 'middle')}${svgLabel(PX[refSide === 'left' ? 'right' : 'left'], 190, 'ADJUST THIS ONE', 'middle')}`;

// kinds: 'DL' reference on dark, test on light (people set the test lighter); 'LD' the reverse;
// 'GD'/'GL' the same on a smooth gradient; 'N' both on the same mid grey, a control.
function buildTrials() {
  const list = shuffle([
    { kind: 'DL' }, { kind: 'DL' }, { kind: 'LD' }, { kind: 'LD' }, { kind: 'GD' }, { kind: 'GL' }, { kind: 'N' }, { kind: 'N' },
  ]);
  // Keep the two controls apart.
  for (let i = 1; i < list.length; i++) if (list[i].kind === 'N' && list[i - 1].kind === 'N') { const j = (i + 3) % list.length; [list[i], list[j]] = [list[j], list[i]]; }
  const firstSign = {};
  return list.map((t) => {
    const refSide = Math.random() < 0.5 ? 'left' : 'right';
    const refOnDark = t.kind === 'DL' || t.kind === 'GD';
    let bg = 'mid';
    if (t.kind === 'DL' || t.kind === 'LD') bg = (refSide === 'left') === refOnDark ? 'halves' : 'halves-rev';
    if (t.kind === 'GD' || t.kind === 'GL') bg = (refSide === 'left') === refOnDark ? 'gradient' : 'gradient-rev';
    const refL = 48 + Math.random() * 8;
    // Each kind starts once too dark and once too light (the single gradient trials at random).
    const sign = firstSign[t.kind] == null ? (Math.random() < 0.5 ? -1 : 1) : -firstSign[t.kind];
    if (firstSign[t.kind] == null) firstSign[t.kind] = sign;
    const start = refL + sign * (8 + Math.random() * 8);
    return { ...t, refSide, bg, refL, start };
  });
}

export default {
  id: 'simultaneous-contrast',
  title: 'Simultaneous brightness contrast',
  category: 'illusions',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Two greys, one on black and one on white. Make them match.',
  intro: `<p>You will see two grey squares on different backgrounds. Make the square marked <b>adjust this one</b> lighter or darker until the two squares look <b>exactly the same grey</b>.</p>
    <p>Judge the squares, not the backgrounds. There are eight pairs, after one to learn the controls.</p>
    <p style="font-size:14px;color:var(--mute)">Turn off any night mode or blue-light filter, set the brightness to a comfortable level, and avoid glare on the screen. There are no numbers to go by.</p>`,
  finding: {
    summary: `<p>A grey patch looks lighter on a dark background and darker on a light one. Painters knew it for centuries, and the chemist Michel Eugène Chevreul described it in detail in 1839 while working out why dyed fabrics at the Gobelins tapestry works looked dull next to certain colours. He called it <b>simultaneous contrast</b>.</p>
      <p>Eric Heinemann measured it carefully in 1955 by having people match a test patch while he varied the light around it. A surround brighter than the patch darkened it strongly, while a dimmer surround did much less. The effect matters because it shows that we do not see the light coming from a surface directly. The brain judges how light a surface is against its surroundings, which usually helps: a white page looks white in sunlight and in shade.</p>
      <p>A lateral inhibition story, in which neighbouring cells in the retina dampen each other, was the textbook explanation for decades. Later work, such as Alan Gilchrist's anchoring theory, showed that how a scene is organised, what seems to belong with what and what seems to be in shadow, can shrink or swell the effect far beyond what retinal wiring alone predicts.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The basic effect is among the most reliable in perception and appears with every method that has been tried. Its size varies a lot with the display: bigger lightness differences and smaller patches make it stronger, and on a phone it also depends on the screen and the light in the room.</p>
      <p>What is debated is the mechanism. Low-level filtering models and higher-level accounts based on how the scene is interpreted each explain parts of the evidence, and many researchers now think both levels contribute.</p>`,
  },
  sources: [
    { text: 'Chevreul, M. E. (1839). De la loi du contraste simultané des couleurs. Paris: Pitois-Levrault.' },
    { text: 'Heinemann, E. G. (1955). Simultaneous brightness induction as a function of inducing- and test-field luminances. Journal of Experimental Psychology, 50(2), 89–96.', url: 'https://doi.org/10.1037/h0040919' },
    { text: 'Gilchrist, A., Kossyfidis, C., Bonato, F., Agostini, T., Cataliotti, J., Li, X., Spehar, B., Annan, V., & Economou, E. (1999). An anchoring theory of lightness perception. Psychological Review, 106(4), 795–834.', url: 'https://doi.org/10.1037/0033-295X.106.4.795' },
  ],
  metric: {
    key: 'contrast', label: 'Brightness contrast', short: 'Brightness', unit: 'lightness units', better: null,
    fmt: (v) => fmtL(v), axisFmt: (v) => `${Math.round(v)}`, ref: 0,
    note: 'How far apart, in lightness units from 0 (black) to 100 (white), you set two greys on black and white backgrounds when they looked equal. 0 would mean no illusion. It depends on your screen and room light, so compare runs on the same phone.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="40" y="15" width="120" height="120" fill="#2A2E2D"/><rect x="160" y="15" width="120" height="120" fill="#E9EEEC"/><rect x="78" y="53" width="44" height="44" fill="#7C8381"/><rect x="198" y="53" width="44" height="44" fill="#7C8381"/></svg>`,

  async run(api) {
    const practice = { bg: 'mid', refSide: 'left', refL: 52 };
    await adjust(api, { eyebrow: 'Practice', title: 'Make the right square the same grey as the left.', draw: (L) => `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Two grey squares on a grey background.">${scene({ ...practice, testL: L })}${labels('left')}</svg>`, min: 26, max: 78, step: 0.1, fine: 0.5, value: 40, aria: 'Lightness of the adjustable square', less: ['−', 'A little darker'], more: ['+', 'A little lighter'], done: 'They look the same' });
    await api.screen({ eyebrow: 'Now for real', title: 'Eight pairs', body: '<p>From now on the backgrounds change. Keep your eyes on the two squares and match their grey.</p>', button: 'Start' });
    const trials = buildTrials();
    const out = [];
    for (let i = 0; i < trials.length; i++) {
      api.progress((i / trials.length) * 0.9);
      const t = trials[i];
      const L = await adjust(api, {
        eyebrow: `Pair ${i + 1} of ${trials.length}`, title: 'Make the two squares the same grey.',
        draw: (x) => `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Two grey squares on different backgrounds. Adjust one until they look the same.">${scene({ ...t, testL: x })}${labels(t.refSide)}</svg>`,
        min: t.refL - 26, max: t.refL + 26, step: 0.1, fine: 0.5, value: t.start,
        aria: 'Lightness of the adjustable square', less: ['−', 'A little darker'], more: ['+', 'A little lighter'], done: 'They look the same',
        hint: 'Drag for big changes, use − and + to fine-tune. Judge the squares only.',
      });
      out.push({ kind: t.kind, side: t.refSide, ref: +t.refL.toFixed(2), set: +L.toFixed(2), d: +(L - t.refL).toFixed(2) });
      await api.wait(150);
    }
    api.progress(0.9);
    const by = (k) => mean(out.filter((t) => t.kind === k).map((t) => t.d));
    // In the predicted direction: a test on the lighter side is set lighter, on the darker side darker.
    const dl = by('DL'), ld = -by('LD'), gd = by('GD'), gl = -by('GL');
    const ctrl = out.filter((t) => t.kind === 'N');
    await explore(api, {
      eyebrow: 'See how it works', title: 'These two squares are identical',
      body: '<p>Join them with a strip of the same grey, or put them on the same background.</p>',
      controls: [
        { key: 'bg', label: 'Background', options: [{ v: 'halves', label: 'Dark and light' }, { v: 'gradient', label: 'Gradient' }, { v: 'mid', label: 'Even grey' }] },
        { key: 'bridge', label: 'Join them', options: [{ v: false, label: 'Apart' }, { v: true, label: 'Join with a strip' }] },
      ],
      state: { bg: 'halves', bridge: false },
      draw: (st) => `<svg viewBox="0 0 ${W} ${H - 18}" width="100%" role="img" aria-label="Two identical grey squares.">${scene({ bg: st.bg, refSide: 'left', refL: 52, testL: 52, bridge: st.bridge })}</svg>`,
      button: 'See my result',
    });
    api.progress(1);
    return {
      metrics: { contrast: (dl + ld) / 2 },
      data: { trials: out, dl, ld, gd, gl, gradient: (gd + gl) / 2, ctrlBias: mean(ctrl.map((t) => t.d)), ctrlErr: mean(ctrl.map((t) => Math.abs(t.d))) },
    };
  },

  report(run, runs) {
    const { dl, ld, gradient, ctrlErr } = run.data;
    const ill = run.metrics.contrast;
    const ref = 52, eq = ref + (dl + ld) / 2;
    const fig = `<svg viewBox="0 0 330 260" width="330" height="260" role="img" aria-label="A grey on black looked the same to you as a grey ${fmtL(ill)} lightness units lighter on white.">
      ${svgLabel(6, 14, 'WHAT LOOKED THE SAME TO YOU')}
      <g transform="translate(0 -4)">${scene({ bg: 'halves', refSide: 'left', refL: ref, testL: eq })}</g>
      ${svgLabel(6, 196, 'THE SAME TWO GREYS SIDE BY SIDE')}
      <rect x="117" y="206" width="48" height="48" fill="${greyHex(ref)}"/><rect x="165" y="206" width="48" height="48" fill="${greyHex(eq)}"/>
    </svg>`;
    const showed = ill >= 2.5;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.contrast != null);
    const verdict = ill >= 10 ? `A strong effect: to look the same as a grey on black, a grey on white had to be ${fmtL(ill)} lightness units lighter. The backgrounds changed what you saw a great deal.`
      : ill >= 5 ? `A clear effect of ${fmtL(ill)} lightness units: you made the square on the light background lighter, and the one on the dark background darker, to make them look the same.`
      : ill >= 2.5 ? `A modest effect of ${fmtL(ill)} lightness units, in the classic direction. Bright screens and small patches can make it look bigger than this, glare and dim screens smaller.`
      : ill > -1.5 ? `The backgrounds barely moved you (${fmtL(ill)} lightness units). That is less than most people show, though the screen and the room light make a big difference to this one.`
      : `Your settings went against the usual effect (${fmtL(ill)} units). With one run on a phone screen that is most likely noise or glare.`;
    return {
      headline: `<div class="headline-num">${fmtL(ill)}<small>lightness units apart looked the same</small></div>`,
      figure: fig,
      verdict: `${verdict}${ctrlErr != null ? ` On an even background your matches were off by ${fmtL(ctrlErr)} units on average, your baseline for plain error.` : ''}`,
      kv: [
        ['Reference on dark: you set the other', dl >= 0 ? `${fmtL(dl)} lighter` : `${fmtL(-dl)} darker`],
        ['Reference on light: you set the other', ld >= 0 ? `${fmtL(ld)} darker` : `${fmtL(-ld)} lighter`],
        ['On a smooth gradient', `${fmtL(gradient)} units`],
        ['Even background: average error', `${fmtL(ctrlErr)} units`],
        ...(prev.length ? [['Your average before', `${fmtL(mean(prev.map((r) => r.metrics.contrast)))} units`]] : []),
      ],
      note: 'Lightness units run from 0 for black to 100 for white, spaced so that equal steps look roughly equal. Heinemann found a lighter surround darkens a patch more than a darker one lightens it; compare your two rows above.',
      showed,
      summary: `${fmtL(ill)} lightness units of contrast`,
    };
  },
};
