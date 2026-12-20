import { h } from '../kit.js';
import { mean, shuffle } from '../stats.js';
import { C, bars } from '../charts.js';

const BG = '#E8ECEA';
const COLOURS = ['#E7B9BE', '#B7CDE6', '#BFD9C0', '#E9D6AE', '#CFC2E3', '#B9DCD8'];
const MAX = 40; // seconds

/** Six patches around a fixation cross. soft: blurred, low-contrast blobs; otherwise crisp discs. */
function field(soft, { size = '100%' } = {}) {
  const id = `tx${Math.random().toString(36).slice(2, 7)}`;
  let defs = '', blobs = '';
  COLOURS.forEach((c, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / COLOURS.length + Math.PI / 6;
    const x = 150 + 104 * Math.cos(a), y = 150 + 104 * Math.sin(a);
    if (soft) {
      defs += `<radialGradient id="${id}${i}"><stop offset="0" stop-color="${c}" stop-opacity="1"/><stop offset=".45" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
      blobs += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="42" fill="url(#${id}${i})"/>`;
    } else {
      blobs += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="22" fill="${c}" stroke="#7E8A87" stroke-width="1.5"/>`;
    }
  });
  return `<svg viewBox="0 0 300 300" width="${size}" style="max-width:360px;display:block;margin:0 auto;border-radius:16px" role="img" aria-label="${soft ? 'Soft, blurry coloured patches' : 'Crisp coloured discs'} around a small cross.">
    <defs>${defs}</defs><rect width="300" height="300" rx="16" fill="${BG}"/>${blobs}
    <path d="M150 143V157M143 150H157" stroke="${C.ink2}" stroke-width="2" stroke-linecap="round"/></svg>`;
}

/** One trial: fixate until something fades, or the time runs out. Resolves seconds (null if no fade). */
async function look(api, soft, label) {
  const wrap = h('div', { class: 'screen', style: 'gap:16px;justify-content:center;animation:none' },
    h('div', { class: 'eyebrow teal', style: 'text-align:center' }, label),
    h('div', { html: field(soft) }),
    h('div', { style: 'text-align:center;font-size:15px;color:var(--ink2)' }, 'Keep your eyes on the cross. Tap the moment any patch fades away.'),
    h('div', { class: 'resp tall', style: '--n:1' }, h('button', { type: 'button', 'data-v': 'faded' }, 'One has faded')));
  api.show(wrap);
  const t0 = await api.frame();
  for (;;) {
    const left = MAX * 1000 - (performance.now() - t0);
    const { v, rt } = await api.respond(wrap, { t0, timeout: Math.max(1, left), keys: { ' ': 'faded' } });
    if (v && rt < 1000) continue;   // a tap in the first second is almost certainly by accident
    return v ? rt / 1000 : null;
  }
}

const fmtS = (v) => `${(Math.round(v * 10) / 10).toFixed(1)} s`;
const HOW = [
  { label: 'All or nearly all of them', value: 4 }, { label: 'Most of them', value: 3 },
  { label: 'One or two', value: 2 }, { label: 'None, they stayed', value: 0 },
];

export default {
  id: 'troxler',
  title: 'Troxler fading',
  category: 'illusions',
  minutes: 2,
  blind: false,
  oneShot: false,
  hook: 'Keep your eyes perfectly still, and things you are looking near begin to vanish.',
  intro: `<p>You will see coloured patches around a small cross, twice: once soft and blurry, once crisp. Each time, keep your eyes fixed on the <b>cross</b> without looking at the patches.</p>
    <p>Tap the button the moment any patch fades away. If nothing fades within ${MAX} seconds, the screen moves on by itself.</p>
    <p style="font-size:14px;color:var(--mute)">Hold the phone steady at reading distance. Blinking and glancing away bring the patches back, so try to keep your gaze still and relaxed.</p>`,
  finding: {
    summary: `<p>In 1804 the Swiss physician and philosopher Ignaz Paul Vital Troxler noticed that if you fix your gaze on one point, faint things away from it fade and disappear, as if wiped from the scene, and come back the moment your eyes move.</p>
      <p>The visual system is built to report <b>change</b>. Neurons stop responding to input that does not vary, and soft-edged, low-contrast patches seen out of the corner of the eye hardly vary at all while your eyes are still. Normally tiny involuntary eye movements, made even while you think you are staring, keep refreshing the image. Susana Martinez-Conde and colleagues showed in 2006 that these <b>microsaccades</b> became rarer just before a target faded and more frequent just before it came back, evidence that they are what keeps a steady scene from fading away.</p>
      <p>The same adaptation explains why you do not see the blood vessels lying in front of your own retina: they never move relative to it.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Troxler fading is reliable and easy to show, and it underlies many modern demonstrations in which whole coloured fields or even moving dots seem to disappear. How quickly it happens varies a lot: blurry edges, low contrast, larger distance from where you are looking and steadier fixation all speed it up, and people differ in how still they can hold their eyes.</p>
      <p>The role of microsaccades has been debated. Some researchers argue that slow drifts of the eye matter as much, and that the link between microsaccades and visibility is not unique to them. That fading happens and that eye movements prevent it is not in doubt.</p>`,
  },
  sources: [
    { text: 'Troxler, I. P. V. (1804). Über das Verschwinden gegebener Gegenstände innerhalb unseres Gesichtskreises. In K. Himly & J. A. Schmidt (Eds.), Ophthalmologische Bibliothek, Vol. 2 (pp. 1–53). Jena: Frommann.' },
    { text: 'Martinez-Conde, S., Macknik, S. L., Troncoso, X. G., & Dyar, T. A. (2006). Microsaccades counteract visual fading during fixation. Neuron, 49(2), 297–305.', url: 'https://doi.org/10.1016/j.neuron.2005.11.033' },
    { text: 'Martinez-Conde, S., Macknik, S. L., & Hubel, D. H. (2004). The role of fixational eye movements in visual perception. Nature Reviews Neuroscience, 5(3), 229–240.', url: 'https://doi.org/10.1038/nrn1348' },
  ],
  metric: {
    key: 'fade', label: 'Time until fading', short: 'Troxler', unit: 'seconds, soft patches', better: null,
    fmt: fmtS, axisFmt: (v) => `${Math.round(v)} s`,
    note: 'How long you held your gaze on the cross before the first soft patch faded. It reflects how still your eyes stayed as much as anything, so it can change from day to day.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><defs><radialGradient id="trxa"><stop offset="0" stop-color="currentColor" stop-opacity=".55"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs><circle cx="160" cy="27" r="24" fill="url(#trxa)"/><circle cx="216" cy="50" r="24" fill="url(#trxa)" opacity=".7"/><circle cx="216" cy="100" r="24" fill="url(#trxa)" opacity=".35"/><circle cx="160" cy="123" r="24" fill="url(#trxa)" opacity=".15"/><circle cx="104" cy="100" r="24" fill="url(#trxa)" opacity=".5"/><circle cx="104" cy="50" r="24" fill="url(#trxa)" opacity=".85"/><path d="M160 69V81M154 75H166" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,

  async run(api) {
    const order = shuffle(['soft', 'sharp']);
    const res = {};
    for (let i = 0; i < 2; i++) {
      const soft = order[i] === 'soft';
      await api.screen({
        eyebrow: `Look ${i + 1} of 2`, title: soft ? 'Soft patches' : 'Crisp discs',
        figure: `<div style="max-width:200px;margin:0 auto">${field(soft)}</div>`,
        body: `<p>${i === 0 ? 'Look at the cross and hold your gaze there. Tap the button the moment any patch disappears.' : 'Same again. Blink and look around for a moment first, then fix on the cross.'}</p>`,
        button: 'Start',
      });
      api.progress(i * 0.45 + 0.05);
      const s = await look(api, soft, soft ? 'Soft patches' : 'Crisp discs');
      const many = s == null ? 0 : await api.choose({ title: 'At their faintest, how many had faded?', options: HOW });
      // A tap followed by "none faded" counts as no fading.
      res[order[i]] = { s: many ? s : null, many };
      api.progress((i + 1) * 0.45);
    }
    api.progress(1);
    return {
      metrics: { fade: res.soft.s },
      data: { soft: res.soft.s, sharp: res.sharp.s, softMany: res.soft.many, sharpMany: res.sharp.many, order },
    };
  },

  report(run, runs) {
    const d = run.data;
    const showed = d.soft != null && d.softMany > 0;
    const v = (x) => (x == null ? MAX : x);
    const fig = bars({
      items: [
        { label: 'Soft patches', value: v(d.soft), color: C.teal, sub: d.soft == null ? 'did not fade' : `${['none', '', 'one or two', 'most', 'all'][d.softMany] || 'some'} faded` },
        { label: 'Crisp discs', value: v(d.sharp), color: C.tealM, sub: d.sharp == null ? 'did not fade' : `${['none', '', 'one or two', 'most', 'all'][d.sharpMany] || 'some'} faded` },
      ],
      fmt: (x) => (x >= MAX ? `${MAX}+ s` : `${Math.round(x)} s`), max: MAX * 1.1, aria: `Seconds until the first patch faded: soft ${d.soft == null ? 'none' : fmtS(d.soft)}, crisp ${d.sharp == null ? 'none' : fmtS(d.sharp)}.`,
    });
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.fade != null);
    const verdict = d.soft == null ? `Nothing faded for you within ${MAX} seconds. That usually means small eye movements or blinks kept refreshing the image, which is the very mechanism Troxler fading reveals. Try again holding your gaze softly on the cross.`
      : d.sharp == null ? `The soft patches faded after ${fmtS(d.soft)}, while the crisp discs held on for the whole ${MAX} seconds. That is the classic pattern: blurry, low-contrast edges give the visual system almost nothing that changes, so it stops reporting them.`
      : d.sharp > d.soft ? `The soft patches faded after ${fmtS(d.soft)}, the crisp discs only after ${fmtS(d.sharp)}. Sharp edges resist fading, as the theory predicts.`
      : `The soft patches faded after ${fmtS(d.soft)} and the crisp discs after ${fmtS(d.sharp)}. Usually crisp edges last longer; steady fixation on your second look, as your eyes settled in, can reverse it.`;
    return {
      headline: d.soft != null ? `<div class="headline-num">${(Math.round(d.soft * 10) / 10).toFixed(1)}<small>seconds until a patch vanished</small></div>` : `<div class="headline-num" style="font-size:36px">No fading<small>in ${MAX} seconds</small></div>`,
      figure: `${fig}<div class="legend"><span>Seconds of steady gaze before the first patch faded</span></div>`,
      verdict,
      kv: [
        ['Soft patches', d.soft == null ? 'did not fade' : fmtS(d.soft)],
        ['Crisp discs', d.sharp == null ? 'did not fade' : fmtS(d.sharp)],
        ['Order', d.order.map((o) => (o === 'soft' ? 'soft' : 'crisp')).join(' first, then ')],
        ...(prev.length ? [['Your average before', fmtS(mean(prev.map((r) => r.metrics.fade)))]] : []),
      ],
      showed,
      summary: d.soft != null ? `Soft patches faded after ${fmtS(d.soft)}` : 'No fading in 40 s',
    };
  },
};
