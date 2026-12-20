import { h } from '../kit.js';
import { mean } from '../stats.js';
import { C } from '../charts.js';

// The picture: a cyan sky, a yellow sun and a green hill, with a fixation dot in the middle.
const SKY = '#24AFC4', SUN = '#F3C21F', HILL = '#3F9E55';
const STARE = 25;      // seconds
const WAIT_MAX = 40;   // seconds to wait for the afterimage to fade

const shapes = {
  frame: 'M30 12H270A18 18 0 0 1 288 30V270A18 18 0 0 1 270 288H30A18 18 0 0 1 12 270V30A18 18 0 0 1 30 12Z',
  hill: 'M12 206C70 168 128 160 178 178C220 193 252 196 288 186V270A18 18 0 0 1 270 288H30A18 18 0 0 1 12 270Z',
  sun: { cx: 198, cy: 92, r: 40 },
};
const fix = '<circle cx="150" cy="150" r="7" fill="#fff"/><circle cx="150" cy="150" r="3.6" fill="#1C2321"/>';

function picture() {
  const s = shapes.sun;
  return `<svg viewBox="0 0 300 300" width="100%" style="max-width:340px;display:block;margin:0 auto" role="img" aria-label="A picture with a cyan sky, a yellow sun and a green hill, and a small dot in the middle.">
    <path d="${shapes.frame}" fill="${SKY}"/><circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="${SUN}"/><path d="${shapes.hill}" fill="${HILL}"/>${fix}</svg>`;
}
function blank(outline = false) {
  const s = shapes.sun;
  return `<svg viewBox="0 0 300 300" width="100%" style="max-width:340px;display:block;margin:0 auto" role="img" aria-label="A plain white square${outline ? ' with thin outlines of the same shapes' : ''} and the dot in the middle.">
    <path d="${shapes.frame}" fill="#FFFFFF" stroke="#E2E7E4"/>
    ${outline ? `<g fill="none" stroke="#3B4643" stroke-width="1.6"><circle cx="${s.cx}" cy="${s.cy}" r="${s.r}"/><path d="M12 206C70 168 128 160 178 178C220 193 252 196 288 186"/></g>` : ''}${fix}</svg>`;
}

/** One stare-and-look trial. Resolves { seconds, faded: 'gone' | 'none' | null } */
async function trial(api, { outline = false, label }) {
  const ringR = 15, circ = 2 * Math.PI * ringR;
  const ring = h('div', { style: 'display:flex;justify-content:center' });
  ring.innerHTML = `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="${ringR}" fill="none" stroke="#DFE4E1" stroke-width="3"/><circle id="arc" cx="20" cy="20" r="${ringR}" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linecap="round" transform="rotate(-90 20 20)" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="0"/></svg>`;
  const arc = ring.querySelector('#arc');
  const stage = h('div', { html: picture() });
  const msg = h('div', { style: 'text-align:center;font-size:15px;color:var(--ink2)', 'aria-live': 'polite' }, 'Keep your eyes on the dot. Try not to blink much.');
  api.show(h('div', { class: 'screen', style: 'gap:16px;justify-content:center;animation:none' },
    h('div', { class: 'eyebrow teal', style: 'text-align:center' }, label), stage, msg, ring));
  const t0 = performance.now();
  for (;;) {
    const f = Math.min(1, (performance.now() - t0) / (STARE * 1000));
    arc.setAttribute('stroke-dashoffset', (circ * f).toFixed(2));
    if (f >= 1) break;
    await api.wait(100);
  }
  // Swap to the blank field and wait for the person to say when the colours have gone.
  const resp = h('div', { class: 'resp tall', style: '--n:1;width:100%' }, h('button', { type: 'button', 'data-v': 'gone' }, 'The colours have faded'));
  const none = h('button', { type: 'button', class: 'btn ghost sm', 'data-v': 'none', style: 'align-self:center' }, 'I don\u2019t see any colours');
  const tapArea = h('div', { html: blank(outline) });
  const wrap = h('div', { class: 'screen', style: 'gap:16px;justify-content:center;animation:none' },
    h('div', { class: 'eyebrow teal', style: 'text-align:center' }, 'Keep looking at the dot'), tapArea,
    h('div', { style: 'text-align:center;font-size:15px;color:var(--ink2)' }, 'Colours may appear where there are none. Tap the button when they have faded completely.'),
    resp, none);
  api.show(wrap);
  const tStart = await api.frame();
  const { v, rt } = await api.respond(wrap, { t0: tStart, timeout: WAIT_MAX * 1000 });
  return { seconds: v === 'none' ? null : Math.min(WAIT_MAX, rt / 1000), faded: v };
}

const SUN_OPTS = [
  { label: 'Blue or violet', value: 'blue' }, { label: 'Yellow', value: 'yellow' }, { label: 'Red, orange or pink', value: 'red' },
  { label: 'Green', value: 'green' }, { label: 'I couldn\u2019t tell', value: 'unsure' },
];
const SKY_OPTS = [
  { label: 'Red, orange or pink', value: 'red' }, { label: 'Blue or cyan', value: 'blue' }, { label: 'Green', value: 'green' },
  { label: 'Yellow', value: 'yellow' }, { label: 'I couldn\u2019t tell', value: 'unsure' },
];
const fmtS = (v) => `${(Math.round(v * 10) / 10).toFixed(1)} s`;

export default {
  id: 'afterimage',
  title: 'Negative colour afterimages',
  category: 'illusions',
  minutes: 2,
  blind: false,
  oneShot: false,
  hook: 'Stare at a coloured picture for 25 seconds, then look at a white page. Colours appear that were never there.',
  intro: `<p>You will see a small coloured picture with a dot in the middle. Keep your eyes fixed on the dot for <b>25 seconds</b>, until the ring underneath fills. Then the picture turns white.</p>
    <p>Keep looking at the dot. Tap when any colours you see have faded away, then say which colours they were.</p>
    <p style="font-size:14px;color:var(--mute)">Turn off any night mode or blue-light filter and turn the brightness up a little. If you have a colour vision difference, the colours you see may differ from the usual ones, which is interesting in itself.</p>`,
  finding: {
    summary: `<p>Stare at a coloured patch and then look at a white surface, and you see the patch again in roughly the <b>opposite colour</b>: yellow leaves a blue ghost, cyan a reddish one, green a pinkish one. Goethe wrote about these afterimages in his Theory of Colours in 1810, and they are among the oldest phenomena in vision science.</p>
      <p>They were central evidence for Ewald Hering's <b>opponent-process theory</b> of the 1870s. Hering argued that colour is coded in pairs that work against each other, red against green and blue against yellow, plus light against dark. That explains why nobody sees a reddish green or a bluish yellow, and why afterimages come in opposing colours: when one side of a pair is tired out by staring, the other side wins for a while on a neutral surface. Leo Hurvich and Dorothea Jameson gave the theory a quantitative footing in 1957 by measuring how much of one colour cancels its opponent.</p>
      <p>Where the tiring happens is a separate question. Qasim Zaidi and colleagues showed in 2012, by recording from the primate retina, that retinal ganglion cells adapt slowly and rebound when a stimulus ends, which can account for coloured afterimages without needing the cortex. The afterimage is a side effect of the eye constantly recalibrating to its surroundings.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Negative afterimages are seen by almost everyone with typical colour vision, and their colours are predictable from what was stared at. How long they last varies with how long and how still you stared, how bright and saturated the picture was, and from person to person. Blinking and moving your eyes weaken them.</p>
      <p>The details are subtler than the simple opposite-colour rule. Afterimage hues do not line up exactly with Hering's red–green and blue–yellow pairs, and the scene seen afterwards matters: Rob van Lier, Mark Vergeer and Stuart Anstis showed in 2009 that thin outlines drawn on the blank page decide where the afterimage colours spread.</p>`,
  },
  sources: [
    { text: 'Hurvich, L. M., & Jameson, D. (1957). An opponent-process theory of color vision. Psychological Review, 64(6), 384–404.', url: 'https://doi.org/10.1037/h0041403' },
    { text: 'Zaidi, Q., Ennis, R., Cao, D., & Lee, B. (2012). Neural locus of color afterimages. Current Biology, 22(3), 220–224.', url: 'https://doi.org/10.1016/j.cub.2011.12.021' },
    { text: 'van Lier, R., Vergeer, M., & Anstis, S. (2009). Filling-in afterimage colors between the lines. Current Biology, 19(8), R323–R324.', url: 'https://doi.org/10.1016/j.cub.2009.03.010' },
  ],
  metric: {
    key: 'duration', label: 'Afterimage duration', short: 'Afterimage', unit: 'seconds', better: null,
    fmt: fmtS, axisFmt: (v) => `${Math.round(v)} s`,
    note: 'How long the coloured afterimage lasted on the white page after 25 seconds of staring. It depends on how steadily you held your gaze and on the screen\u2019s brightness, so compare runs made in similar conditions.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="34" y="15" width="120" height="120" rx="12" fill="${SKY}"/><circle cx="114" cy="52" r="18" fill="${SUN}"/><path d="M34 98C60 82 84 79 106 86C124 92 140 92 154 88V123A12 12 0 0 1 142 135H46A12 12 0 0 1 34 123Z" fill="${HILL}"/><circle cx="94" cy="75" r="3.4" fill="#fff"/><circle cx="94" cy="75" r="1.8" fill="#1C2321"/><path d="M160 75H172" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".5"/><path d="M167 70L172 75L167 80" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/><rect x="180" y="15" width="120" height="120" rx="12" fill="#E7DDE0"/><circle cx="260" cy="52" r="18" fill="#C9CDEB"/><path d="M180 98C206 82 230 79 252 86C270 92 286 92 300 88V123A12 12 0 0 1 288 135H192A12 12 0 0 1 180 123Z" fill="#EAD7E6"/><circle cx="240" cy="75" r="3.4" fill="#fff"/><circle cx="240" cy="75" r="1.8" fill="#1C2321"/></svg>`,

  async run(api) {
    await api.screen({ eyebrow: 'Get comfortable', title: 'Hold still for 25 seconds', body: '<p>Hold the phone at a comfortable reading distance. When you press Start, look at the dot in the middle of the picture and keep looking at it until the ring fills.</p>', button: 'Start' });
    api.progress(0.05);
    const first = await trial(api, { label: 'Stare at the dot' });
    api.progress(0.45);
    let sun = 'unsure', sky = 'unsure';
    if (first.faded !== 'none') {
      sun = await api.choose({ title: 'What colour was the sun in the afterimage?', body: '<p>The sun was yellow in the picture. Pick the colour you saw in its place on the white page.</p>', options: SUN_OPTS });
      sky = await api.choose({ title: 'And the sky?', body: '<p>The sky was cyan in the picture.</p>', options: SKY_OPTS });
    }
    api.progress(0.6);
    // An optional second look, with outlines on the blank page.
    let second = null;
    const again = await api.screen({
      eyebrow: 'A twist, if you like', title: 'Now with outlines',
      body: '<p>Do it once more, but this time thin outlines of the sun and hill will be drawn on the white page. Notice whether the colours look different or last longer.</p><p style="font-size:14px;color:var(--mute)">Rest your eyes for a few seconds first, looking around the room.</p>',
      button: 'Try with outlines', secondary: 'Skip to my result',
    });
    if (again === 'primary') {
      api.progress(0.65);
      second = await trial(api, { outline: true, label: 'Stare at the dot again' });
      if (second.faded !== 'none') second.vivid = await api.choose({ title: 'Compared with the first time, the colours were', options: [{ label: 'Stronger or longer lasting', value: 'more' }, { label: 'About the same', value: 'same' }, { label: 'Weaker or shorter', value: 'less' }] });
    }
    api.progress(1);
    return {
      metrics: { duration: first.seconds },
      data: { seconds: first.seconds, faded: first.faded, timedOut: first.seconds === WAIT_MAX, sun, sky, outline: second && { seconds: second.seconds, faded: second.faded, vivid: second.vivid } },
    };
  },

  report(run, runs) {
    const d = run.data;
    const right = (d.sun === 'blue' ? 1 : 0) + (d.sky === 'red' ? 1 : 0);
    const saw = d.faded !== 'none';
    const showed = saw && right >= 1;
    const sw = (c, x, label, picked) => `<rect x="${x}" y="28" width="62" height="62" rx="10" fill="${c}"/><text x="${x + 31}" y="106" font-size="11" fill="${C.mute}" font-family="Outfit, sans-serif" text-anchor="middle">${label}</text>${picked ? `<text x="${x + 31}" y="121" font-size="11" fill="${C.ink}" font-weight="600" font-family="Outfit, sans-serif" text-anchor="middle">${picked}</text>` : ''}`;
    const nameOf = { blue: 'blue', yellow: 'yellow', red: 'red/pink', green: 'green', unsure: 'not sure' };
    const fig = `<svg viewBox="0 0 330 128" width="330" height="128" role="img" aria-label="The colours in the picture and their usual afterimage colours.">
      <text x="6" y="16" font-size="11" fill="${C.mute}" font-family="Outfit, sans-serif" letter-spacing=".08em">IN THE PICTURE</text>
      <text x="176" y="16" font-size="11" fill="${C.mute}" font-family="Outfit, sans-serif" letter-spacing=".08em">USUAL AFTERIMAGE</text>
      ${sw(SUN, 6, 'Sun')}${sw(SKY, 82, 'Sky')}
      <path d="M152 59H168M162 53L168 59L162 65" fill="none" stroke="${C.faint}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      ${sw('#8C93D9', 176, 'Sun', `you: ${nameOf[d.sun]}`)}${sw('#E3A08F', 252, 'Sky', `you: ${nameOf[d.sky]}`)}
    </svg>`;
    const dur = d.seconds;
    const durText = dur == null ? '' : d.timedOut ? ` It was still there after ${WAIT_MAX} seconds, which is unusually long.` : ` It lasted about ${fmtS(dur)} on the white page.`;
    const verdict = !saw ? 'You did not see an afterimage this time. That happens when the eyes drift or blink during the stare, on a dim screen, or with a blue-light filter on. Try again with the brightness up, keeping your gaze glued to the dot.'
      : right === 2 ? `Textbook opponent colours: the yellow sun came back blue and the cyan sky reddish, just as Hering's theory predicts.${durText}`
      : right === 1 ? `You saw part of the classic pattern: ${d.sun === 'blue' ? 'the yellow sun came back blue' : 'the cyan sky came back reddish'}. Afterimages are faint and quick, and naming their colours is genuinely hard.${durText}`
      : `You saw an afterimage, but not in the usual colours. Faint afterimages are hard to name, and screens and colour vision vary, so this is worth repeating.${durText}`;
    const o = d.outline;
    return {
      headline: dur != null ? `<div class="headline-num">${fmtS(dur).replace(' s', '')}<small>seconds of colours that were not there</small></div>` : '<div class="headline-num" style="font-size:36px">No afterimage<small>this time</small></div>',
      figure: fig,
      verdict,
      kv: [
        ['Sun in the afterimage', nameOf[d.sun]],
        ['Sky in the afterimage', nameOf[d.sky]],
        ...(o ? [['With outlines, it lasted', o.seconds == null ? 'not seen' : fmtS(o.seconds)], ...(o.vivid ? [['Compared with the first look', o.vivid === 'more' ? 'stronger' : o.vivid === 'less' ? 'weaker' : 'about the same']] : [])] : []),
        ...(runs.filter((r) => r !== run && !r.practice && r.metrics?.duration != null).length ? [['Your average before', fmtS(mean(runs.filter((r) => r !== run && !r.practice && r.metrics?.duration != null).map((r) => r.metrics.duration)))]] : []),
      ],
      note: 'The swatches on the right are the textbook opposites. Real afterimages are paler and shift as they fade, often leaving a faint grey shape at the end.',
      showed,
      summary: dur != null ? `Afterimage lasted ${fmtS(dur)}` : 'No afterimage seen',
    };
  },
};
