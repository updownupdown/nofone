import { h } from '../kit.js';
import { mean, shuffle } from '../stats.js';
import { C } from '../charts.js';

// ---------- Shared helpers for the illusion experiments (also used by ponzo.js, poggendorff.js,
// vertical-horizontal.js, simultaneous-contrast.js, cafe-wall.js and kanizsa.js) ----------

/** Small caps label for figures. */
export const svgLabel = (x, y, s, anchor = 'start') => `<text x="${x}" y="${y}" font-size="11" fill="${C.mute}" font-family="Outfit, sans-serif" letter-spacing=".08em"${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}>${s}</text>`;

/** A percentage with one decimal under 10, none above. Handles negatives and non-integers. */
export const pct1 = (v) => `${(Math.round(v * 10) / 10).toFixed(Math.abs(v) < 10 ? 1 : 0)}%`;
/** Degrees with one decimal. */
export const deg1 = (v) => `${(Math.round(v * 10) / 10).toFixed(1)}°`;

/**
 * A method-of-adjustment screen: a figure redrawn as the person drags a slider or taps the fine
 * − and + buttons. No number is ever shown. Resolves the final value.
 *   draw(v) → SVG string for the current value
 *   fine: the step of the − and + buttons (the slider moves in `step`)
 *   less/more: [button text, aria label]
 */
export async function adjust(api, { eyebrow, title, draw, min, max, step = 0.5, fine = 1, value, done = 'They look equal', hint = 'Drag for big changes, use − and + to fine-tune.', aria = 'Adjust the figure', less = ['−', 'A little less'], more = ['+', 'A little more'], figStyle = '' }) {
  let v = Math.min(max, Math.max(min, value));
  const wrap = h('div', { class: 'card', style: `padding:6px 0;overflow:hidden;${figStyle}` });
  const redraw = () => { wrap.innerHTML = draw(v); };
  const range = h('input', { class: 'range', type: 'range', min, max, step, value: v, 'aria-label': aria });
  const set = (x) => { v = Math.min(max, Math.max(min, x)); range.value = v; redraw(); };
  range.oninput = () => set(+range.value);
  const nudge = (d, [text, label]) => h('button', { type: 'button', class: 'btn', style: 'flex:1;height:56px;font-size:22px', 'aria-label': label, onclick: () => set(v + d) }, text);
  const go = h('button', { class: 'btn dark block', type: 'button' }, done);
  api.show(h('div', { class: 'screen', style: 'gap:12px' },
    eyebrow && h('div', { class: 'eyebrow teal' }, eyebrow),
    title && h('h2', { style: 'font-size:21px' }, title),
    wrap,
    h('div', { class: 'foot', style: 'gap:12px' },
      range,
      h('div', { class: 'btn-row' }, nudge(-fine, less), nudge(fine, more)),
      hint && h('div', { style: 'font-size:13px;color:var(--mute);text-align:center' }, hint),
      go)));
  redraw();
  await api.tap(go);
  return v;
}

/**
 * An interactive demonstration: a figure with segmented controls the person can flip to see how
 * the illusion works. controls: [{ key, label, options: [{ v, label }] }]. Resolves the final state.
 */
export async function explore(api, { eyebrow, title, body, controls, state, draw, button = 'Continue', note }) {
  const st = { ...state };
  const wrap = h('div', { class: 'card', style: 'padding:6px 0;overflow:hidden' });
  const redraw = () => { wrap.innerHTML = draw(st); };
  const rows = controls.map((c) => {
    const btns = c.options.map((o) => h('button', { type: 'button', 'aria-pressed': String(st[c.key] === o.v) }, o.label));
    btns.forEach((b, i) => {
      b.onclick = () => { st[c.key] = c.options[i].v; btns.forEach((x, j) => x.setAttribute('aria-pressed', String(i === j))); redraw(); };
    });
    return h('div', {}, h('div', { style: 'font-size:12px;color:var(--mute);margin:0 0 6px 2px' }, c.label), h('div', { class: 'seg', role: 'group', 'aria-label': c.label }, btns));
  });
  const go = h('button', { class: 'btn dark block', type: 'button' }, button);
  api.show(h('div', { class: 'screen', style: 'gap:12px' },
    eyebrow && h('div', { class: 'eyebrow teal' }, eyebrow),
    title && h('h2', { style: 'font-size:21px' }, title),
    body && h('div', { class: 'body', style: 'font-size:15px', html: body }),
    wrap, ...rows,
    h('div', { class: 'foot' }, note && h('div', { class: 'hint' }, note), go)));
  redraw();
  await api.tap(go);
  return st;
}

/** CIE lightness L* (0 black to 100 white) to an sRGB grey hex, and back. */
export function greyHex(L) {
  const l = Math.min(100, Math.max(0, L));
  const Y = l > 8 ? ((l + 16) / 116) ** 3 : l / 903.3;
  const s = Y <= 0.0031308 ? 12.92 * Y : 1.055 * Y ** (1 / 2.4) - 0.055;
  const n = Math.round(Math.min(1, Math.max(0, s)) * 255).toString(16).padStart(2, '0');
  return `#${n}${n}${n}`;
}

/** A start value away from the correct one: 'low' or 'high', fraction range [a, b] of the reference. */
export const startAway = (ref, side, a = 0.12, b = 0.24) => ref * (side === 'low' ? 1 - (a + Math.random() * (b - a)) : 1 + a + Math.random() * (b - a));

// ---------- The Ebbinghaus figure ----------

const DISC = C.teal, RING = '#A9B8B4';
const CTX = {
  large: { n: 6, r: 21, R: 52 },
  small: { n: 8, r: 6, R: 33 },
  none: null,
};

/** One Ebbinghaus figure: a central disc of radius r with a ring of large, small or no circles. */
function ebb(cx, cy, r, ctx, rot = 0) {
  const c = CTX[ctx];
  let s = '';
  if (c) for (let i = 0; i < c.n; i++) {
    const a = rot + (i * 2 * Math.PI) / c.n;
    s += `<circle cx="${(cx + c.R * Math.cos(a)).toFixed(2)}" cy="${(cy + c.R * Math.sin(a)).toFixed(2)}" r="${c.r}" fill="${RING}"/>`;
  }
  return s + `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(2)}" fill="${DISC}"/>`;
}

// 'L': the reference sits among large circles and the test among small ones (people set the test too small).
// 'S': the reverse (people set the test too large). 'N': no circles at all, a control for plain error.
const CFG = { L: { ref: 'large', test: 'small' }, S: { ref: 'small', test: 'large' }, N: { ref: 'none', test: 'none' } };

function buildTrials() {
  const starts = { L: shuffle(['low', 'high', Math.random() < 0.5 ? 'low' : 'high']), S: shuffle(['low', 'high', Math.random() < 0.5 ? 'low' : 'high']) };
  const first = Math.random() < 0.5 ? 'L' : 'S', second = first === 'L' ? 'S' : 'L';
  const main = [];
  for (let i = 0; i < 3; i++) main.push({ cfg: first, start: starts[first][i] }, { cfg: second, start: starts[second][i] });
  const ctrl = shuffle([{ cfg: 'N', start: 'low' }, { cfg: 'N', start: 'high' }]);
  main.splice(4, 0, ctrl[1]);
  main.splice(2, 0, ctrl[0]);
  return main.map((t) => {
    const ref = 15 + Math.random() * 3;
    return { ...t, ref, startR: startAway(ref, t.start, 0.14, 0.26), testLeft: Math.random() < 0.5, rot: Math.random() < 0.5 ? 0 : Math.PI / 6 };
  });
}

function trialSVG(t, r) {
  const cfg = CFG[t.cfg];
  const xr = t.testLeft ? 246 : 84, xt = t.testLeft ? 84 : 246, cy = 88;
  return `<svg viewBox="0 0 330 186" width="100%" role="img" aria-label="Two discs, each in a ring of circles. Adjust one disc until the two discs look the same size.">
    ${ebb(xr, cy, t.ref, cfg.ref, t.rot)}${ebb(xt, cy, r, cfg.test, t.rot)}
    ${svgLabel(xr, 178, 'REFERENCE', 'middle')}${svgLabel(xt, 178, 'ADJUST THIS ONE', 'middle')}
  </svg>`;
}

export default {
  id: 'ebbinghaus',
  title: 'The Ebbinghaus illusion',
  category: 'illusions',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'A disc ringed by big circles looks smaller than the same disc ringed by small ones. By how much, for you?',
  intro: `<p>You will see two teal discs, each sitting in a ring of grey circles. Grow or shrink the disc marked <b>adjust this one</b> until the two teal discs look exactly the same size.</p>
    <p>Judge only the teal discs and ignore the grey circles as best you can. There are eight pairs, after one to learn the controls.</p>
    <p style="font-size:14px;color:var(--mute)">Take your time. There are no numbers to go by, and your settings stay hidden until the end.</p>`,
  finding: {
    summary: `<p>The German psychologist Hermann Ebbinghaus, better known for his work on memory, devised this figure in the late nineteenth century. Edward Titchener popularised it in his 1901 laboratory manual, which is why it is also called <b>Titchener circles</b>. A disc surrounded by large circles looks smaller than an identical disc surrounded by small ones.</p>
      <p>The usual account is <b>size contrast</b>: the visual system judges size partly relative to what is nearby. But distance matters as much as size. Brian Roberts, Mike Harris and Tim Yates showed in 2005 that the effect depends on two things pulling against each other, how big the surrounding circles are relative to the centre and how far away they sit. Small circles packed close make the centre look larger; large circles at a distance make it look smaller.</p>
      <p>The figure became famous outside vision science in 1995, when Salvatore Aglioti, Joseph DeSouza and Melvyn Goodale reported that people's fingers opened to the true size of a disc when they reached to pick it up, even while their eyes were fooled. It was taken as evidence that vision for action and vision for perception run on separate pathways in the brain.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The illusion itself is robust. It appears with adjustment like this, with forced-choice staircases and with real objects, though its size varies a lot with the drawing: in most studies the difference amounts to several percent of the disc's diameter.</p>
      <p>Two famous claims built on it are shakier. The grasping result has been argued over for decades: later studies, notably by Volker Franz and colleagues, found that when perception and grasping are measured in comparable ways the hand is fooled too, and the debate is not settled. And people differ. Jan de Fockert and colleagues found in 2007 that the Himba of rural Namibia were markedly less fooled than British students, which fits the idea that context sensitivity is partly learned. Samuel Schwarzkopf and colleagues reported in 2011 that people with a smaller primary visual cortex tended to show a stronger illusion. Early claims that autistic people are much less susceptible have not held up consistently.</p>`,
  },
  sources: [
    { text: 'Roberts, B., Harris, M. G., & Yates, T. A. (2005). The roles of inducer size and distance in the Ebbinghaus illusion (Titchener circles). Perception, 34(7), 847–856.', url: 'https://doi.org/10.1068/p5273' },
    { text: 'Aglioti, S., DeSouza, J. F. X., & Goodale, M. A. (1995). Size-contrast illusions deceive the eye but not the hand. Current Biology, 5(6), 679–685.', url: 'https://doi.org/10.1016/S0960-9822(95)00133-3' },
    { text: 'de Fockert, J., Davidoff, J., Fagot, J., Parron, C., & Goldstein, J. (2007). More accurate size contrast judgments in the Ebbinghaus illusion by a remote culture. Journal of Experimental Psychology: Human Perception and Performance, 33(3), 738–742.', url: 'https://doi.org/10.1037/0096-1523.33.3.738' },
    { text: 'Schwarzkopf, D. S., Song, C., & Rees, G. (2011). The surface area of human V1 predicts the subjective experience of object size. Nature Neuroscience, 14(1), 28–30.', url: 'https://doi.org/10.1038/nn.2706' },
  ],
  metric: {
    key: 'illusion', label: 'Ebbinghaus illusion', short: 'Ebbinghaus', unit: '% size misjudged', better: null,
    fmt: (v) => pct1(v), axisFmt: (v) => `${Math.round(v)}%`, ref: 0,
    note: 'How far apart you set the two discs\u2019 diameters when they looked equal, averaged over both arrangements. 0% would mean the surrounding circles had no pull on you at all.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="currentColor"><g opacity=".3"><circle cx="139" cy="75" r="17"/><circle cx="117" cy="113.1" r="17"/><circle cx="73" cy="113.1" r="17"/><circle cx="51" cy="75" r="17"/><circle cx="73" cy="36.9" r="17"/><circle cx="117" cy="36.9" r="17"/></g><circle cx="95" cy="75" r="13"/><g opacity=".3"><circle cx="255" cy="75" r="5"/><circle cx="247.1" cy="94.1" r="5"/><circle cx="228" cy="102" r="5"/><circle cx="208.9" cy="94.1" r="5"/><circle cx="201" cy="75" r="5"/><circle cx="208.9" cy="55.9" r="5"/><circle cx="228" cy="48" r="5"/><circle cx="247.1" cy="55.9" r="5"/></g><circle cx="228" cy="75" r="13"/></g></svg>`,

  async run(api) {
    const practice = { cfg: 'N', ref: 16, startR: 11, testLeft: false, rot: 0 };
    await adjust(api, { eyebrow: 'Practice', title: 'Make the right disc match the left one.', draw: (r) => trialSVG(practice, r), min: 8, max: 25, step: 0.1, fine: 0.25, value: practice.startR, aria: 'Size of the adjustable disc', less: ['−', 'Smaller by a little'], more: ['+', 'Larger by a little'] });
    await api.screen({ eyebrow: 'Now for real', title: 'Eight pairs', body: '<p>From here on, most discs have a ring of grey circles around them, and the one to adjust may be on either side. Keep judging only the teal discs.</p>', button: 'Start' });
    const trials = buildTrials();
    const out = [];
    for (let i = 0; i < trials.length; i++) {
      api.progress(i / trials.length);
      const t = trials[i];
      const r = await adjust(api, {
        eyebrow: `Pair ${i + 1} of ${trials.length}`, title: 'Make the two teal discs look the same size.',
        draw: (v) => trialSVG(t, v), min: t.ref * 0.62, max: t.ref * 1.42, step: 0.05, fine: 0.2, value: t.startR,
        aria: 'Size of the adjustable disc', less: ['−', 'Smaller by a little'], more: ['+', 'Larger by a little'],
        hint: 'Drag for big changes, use − and + to fine-tune. Judge the teal discs only.',
      });
      out.push({ cfg: t.cfg, start: t.start, side: t.testLeft ? 'left' : 'right', ref: +t.ref.toFixed(2), set: +r.toFixed(2), r: +(r / t.ref).toFixed(4) });
      await api.wait(150);
    }
    api.progress(1);
    // Misjudgement in the direction the illusion predicts, as a percentage of the reference diameter.
    const ill = (cfg) => out.filter((t) => t.cfg === cfg).map((t) => (cfg === 'L' ? 1 - t.r : t.r - 1) * 100);
    const l = mean(ill('L')), s = mean(ill('S'));
    const ctrl = out.filter((t) => t.cfg === 'N');
    return {
      metrics: { illusion: (l + s) / 2 },
      data: { trials: out, l, s, ctrlBias: mean(ctrl.map((t) => (t.r - 1) * 100)), ctrlErr: mean(ctrl.map((t) => Math.abs(t.r - 1) * 100)) },
    };
  },

  report(run, runs) {
    const { l, s, ctrlErr, ctrlBias } = run.data;
    const ill = run.metrics.illusion;
    const R = 16, rL = R * (1 - l / 100), rS = R * (1 + s / 100);
    const g = (x, y, k, inner) => `<g transform="translate(${x} ${y}) scale(${k})">${inner}</g>`;
    const fig = `<svg viewBox="0 0 330 236" width="330" height="236" role="img" aria-label="What looked equal to you: with large circles around the reference you set the other disc ${pct1(l)} smaller; with small circles around the reference you set it ${pct1(s)} larger.">
      ${svgLabel(6, 16, 'WHAT LOOKED EQUAL TO YOU')}
      ${g(4, 22, 0.52, `${ebb(78, 88, R, 'large')}${ebb(228, 88, rL, 'small')}`)}
      ${g(169, 22, 0.52, `${ebb(78, 88, R, 'small')}${ebb(228, 88, rS, 'large')}`)}
      <line x1="6" x2="324" y1="122" y2="122" stroke="${C.grid}"/>
      ${svgLabel(6, 142, 'THE SAME DISCS WITHOUT THE RINGS')}
      ${ebb(65, 182, rL, 'none')}${ebb(165, 182, R, 'none')}${ebb(265, 182, rS, 'none')}
      ${svgLabel(65, 226, 'AMONG SMALL', 'middle')}${svgLabel(165, 226, 'REFERENCE', 'middle')}${svgLabel(265, 226, 'AMONG LARGE', 'middle')}
    </svg>`;
    const showed = ill >= 3;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.illusion != null);
    const noise = ctrlErr != null ? ` With no rings at all you were off by ${pct1(ctrlErr)} on average, your baseline for plain measuring error.` : '';
    const verdict = ill >= 10 ? `The rings pulled you strongly: on average you set the discs ${pct1(ill)} apart in diameter while they looked equal. That is at the strong end of what studies report for a figure like this.`
      : ill >= 5 ? `The rings shifted your judgement by ${pct1(ill)} on average, a clear illusion in the classic direction: big neighbours shrank the disc and small ones swelled it.`
      : ill >= 3 ? `A modest illusion: the rings shifted you by ${pct1(ill)} on average, in the classic direction.`
      : ill > -1.5 ? `The rings barely moved you (${pct1(ill)} on average). Some people are much less swayed by context than others, and it is worth repeating to see whether it holds.`
      : `Your settings went against the usual illusion (${pct1(ill)}). With one run this is most likely noise, so it is worth trying again.`;
    return {
      headline: `<div class="headline-num">${pct1(ill)}<small>size misjudged because of the rings</small></div>`,
      figure: fig,
      verdict: `${verdict}${noise}`,
      kv: [
        ['Large rings on the reference: you set the other', l >= 0 ? `${pct1(l)} smaller` : `${pct1(-l)} larger`],
        ['Small rings on the reference: you set the other', s >= 0 ? `${pct1(s)} larger` : `${pct1(-s)} smaller`],
        ['No rings: average error', pct1(ctrlErr)],
        ...(Math.abs(ctrlBias) >= 2 ? [['No rings: you tended to set it', ctrlBias > 0 ? 'large' : 'small']] : []),
        ...(prev.length ? [['Your average before', pct1(mean(prev.map((r) => r.metrics.illusion)))]] : []),
      ],
      note: 'Averaging the two arrangements cancels any general habit of setting discs large or small, so the headline number is the pull of the rings alone. Percentages are of the disc\u2019s diameter; in area the difference is roughly twice as large.',
      showed,
      summary: `Disc size misjudged by ${pct1(ill)}`,
    };
  },
};
