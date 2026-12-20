import { h } from '../kit.js';
import { mean } from '../stats.js';
import { C } from '../charts.js';

const ADAPT = 30;     // seconds of watching
const TEST_MAX = 30;  // seconds to wait for the aftereffect to end
const SPACING = 24, RMAX = 138, SPEED = 26; // px, px, px per second

/** The rings alone at a given phase (0..SPACING). */
function rings(phase) {
  let s = '';
  for (let r = phase % SPACING; r < RMAX + SPACING; r += SPACING) {
    if (r < 2) continue;
    const f = Math.min(1, r / RMAX);
    const op = Math.max(0, Math.sin(Math.PI * f)) ** 0.5;
    s += `<circle cx="150" cy="150" r="${r.toFixed(2)}" fill="none" stroke="${C.ink2}" stroke-width="${SPACING / 2}" opacity="${op.toFixed(3)}"/>`;
  }
  return s;
}
/** Concentric rings in a round window, with the fixation dot, as SVG. */
function ringsSVG(phase, id = 'mae') {
  return `<svg viewBox="0 0 300 300" width="100%" style="max-width:340px;display:block;margin:0 auto" role="img" aria-label="Concentric rings around a dot." id="${id}">
    <defs><clipPath id="${id}c"><circle cx="150" cy="150" r="${RMAX}"/></clipPath></defs>
    <g clip-path="url(#${id}c)">${rings(phase)}</g>
    <circle cx="150" cy="150" r="6.5" fill="#fff"/><circle cx="150" cy="150" r="3.4" fill="${C.red}"/></svg>`;
}

const fmtS = (v) => `${(Math.round(v * 10) / 10).toFixed(1)} s`;
const DIRS = [
  { label: 'Shrinking inward, towards the dot', value: 'in' },
  { label: 'Swelling outward, away from the dot', value: 'out' },
  { label: 'Turning or swirling', value: 'turn' },
  { label: 'No movement', value: 'none' },
];
const fairRuns = (runs) => (runs || []).filter((r) => !r.practice && r.cond);

export default {
  id: 'motion-aftereffect',
  title: 'The motion aftereffect',
  category: 'illusions',
  minutes: 2,
  blind: false,
  oneShot: false,
  hook: 'Watch moving rings for 30 seconds. When they stop, they start moving the other way.',
  intro: `<p>You will watch a pattern of rings that slowly moves for <b>30 seconds</b>, with a small red dot in the middle. Keep your eyes on the dot the whole time.</p>
    <p>Then the rings stop. Keep looking at the dot, watch the still rings, and tap when any movement you see has ended. Then say which way it seemed to go.</p>
    <p style="font-size:14px;color:var(--mute)">Hold the phone steady at reading distance. If moving patterns make you feel unwell, skip this one.</p>`,
  finding: {
    summary: `<p>In 1834 Robert Addams stared at the Falls of Foyers in the Scottish Highlands, then looked at the rocks beside the water and saw them drifting <b>upward</b>. Aristotle had noticed something similar about rivers more than two thousand years earlier. It is now called the motion aftereffect, or the waterfall illusion.</p>
      <p>The leading explanation is that motion is coded by neurons tuned to different directions, and that what you see depends on the balance between them. Watching motion in one direction for a while tires the neurons that prefer it. When the motion stops, the neurons for the opposite direction briefly win, and a still scene seems to move backwards. Horace Barlow and Richard Hill found in 1963 that direction-selective cells in the rabbit's retina fired below their resting rate after long stimulation in their preferred direction, the kind of imbalance the theory needs.</p>
      <p>The illusion is paradoxical when you watch closely: the rings seem to move, yet nothing ever gets anywhere. It shows that the brain computes motion separately from position.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The motion aftereffect is one of the most reliable phenomena in vision and has been studied for nearly two centuries. It appears for straight, rotating and expanding motion, and brain imaging shows activity in motion areas of the cortex while people see it.</p>
      <p>How long it lasts varies with how long and how steadily you watched, the pattern you look at afterwards, and the person. Longer watching gives a longer aftereffect. Stuart Anstis, Frans Verstraten and George Mather's 1998 review describes how it arises at more than one stage of the visual system, which is why the details are still studied.</p>`,
  },
  sources: [
    { text: 'Addams, R. (1834). An account of a peculiar optical phænomenon seen after having looked at a moving body. The London and Edinburgh Philosophical Magazine and Journal of Science, 5(29), 373–374.', url: 'https://doi.org/10.1080/14786443408648481' },
    { text: 'Barlow, H. B., & Hill, R. M. (1963). Evidence for a physiological explanation of the waterfall phenomenon and figural after-effects. Nature, 200(4913), 1345–1347.', url: 'https://doi.org/10.1038/2001345a0' },
    { text: 'Anstis, S., Verstraten, F. A. J., & Mather, G. (1998). The motion aftereffect. Trends in Cognitive Sciences, 2(3), 111–117.', url: 'https://doi.org/10.1016/S1364-6613(98)01142-5' },
  ],
  metric: {
    key: 'duration', label: 'Motion aftereffect', short: 'Waterfall', unit: 'seconds after 30 s of watching', better: null,
    fmt: fmtS, axisFmt: (v) => `${Math.round(v)} s`,
    note: 'How long the still rings seemed to move after 30 seconds of watching. Steadier fixation and a brighter screen tend to give a longer aftereffect.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><defs><clipPath id="maeart"><circle cx="160" cy="75" r="66"/></clipPath></defs><g clip-path="url(#maeart)" fill="none" stroke="currentColor" stroke-width="7"><circle cx="160" cy="75" r="10" opacity=".4"/><circle cx="160" cy="75" r="24" opacity=".75"/><circle cx="160" cy="75" r="38" opacity=".9"/><circle cx="160" cy="75" r="52" opacity=".75"/><circle cx="160" cy="75" r="66" opacity=".35"/></g><circle cx="160" cy="75" r="3" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".55"><path d="M246 75H272M265 68L272 75L265 82"/><path d="M74 75H48M55 68L48 75L55 82"/></g></svg>`,
  due(runs) {
    const f = fairRuns(runs);
    if (!f.length) return null;
    const last = f[f.length - 1];
    if (f.filter((r) => r.cond !== last.cond).length) return null;
    return `Try it with the rings ${last.cond === 'expanding' ? 'contracting' : 'expanding'}`;
  },

  async run(api) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const go = await api.screen({
        eyebrow: 'Before you start', title: 'This one needs motion',
        body: '<p>Your device is set to reduce motion. This experiment works by showing 30 seconds of slowly moving rings, so the motion is the whole point.</p><p>Would you like to see it anyway?</p>',
        button: 'Show the motion', secondary: 'Not now',
      });
      if (go !== 'primary') return null;
    }
    // Alternate the direction between runs; the first is random.
    const prev = fairRuns(api.history);
    const dir = prev.length ? (prev[prev.length - 1].cond === 'expanding' ? 'contracting' : 'expanding') : (Math.random() < 0.5 ? 'expanding' : 'contracting');
    const sign = dir === 'expanding' ? 1 : -1;

    await api.screen({ eyebrow: 'Get ready', title: 'Thirty seconds of watching', body: '<p>Look at the red dot and keep your eyes on it until the rings stop. Let the motion wash over you rather than following it.</p>', button: 'Start' });
    const holder = h('div', { html: ringsSVG(0) });
    const ringR = 15, circ = 2 * Math.PI * ringR;
    const timer = h('div', { style: 'display:flex;justify-content:center', html: `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="${ringR}" fill="none" stroke="#DFE4E1" stroke-width="3"/><circle cx="20" cy="20" r="${ringR}" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linecap="round" transform="rotate(-90 20 20)" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="0"/></svg>` });
    const arc = timer.querySelectorAll('circle')[1];
    api.show(h('div', { class: 'screen', style: 'gap:16px;justify-content:center;animation:none' },
      h('div', { class: 'eyebrow teal', style: 'text-align:center' }, 'Keep your eyes on the red dot'), holder, timer));
    let phase = 0, raf = 0, running = true;
    const t0 = performance.now();
    const g = holder.querySelector('g');
    const tick = () => {
      if (!running) return;
      phase = (((sign * SPEED * (performance.now() - t0)) / 1000) % SPACING + SPACING) % SPACING;
      g.innerHTML = rings(phase);   // a dozen circles: cheap enough for every frame
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    try {
      for (;;) {
        const f = Math.min(1, (performance.now() - t0) / (ADAPT * 1000));
        arc.setAttribute('stroke-dashoffset', (circ * f).toFixed(2));
        api.progress(f * 0.6);
        if (f >= 1) break;
        await api.wait(100);
      }
    } finally {
      running = false;
      cancelAnimationFrame(raf);
    }
    // The test: the same rings, frozen.
    const wrap = h('div', { class: 'screen', style: 'gap:16px;justify-content:center;animation:none' },
      h('div', { class: 'eyebrow teal', style: 'text-align:center' }, 'The rings have stopped. Keep looking at the dot'),
      h('div', { html: ringsSVG(phase, 'maet') }),
      h('div', { style: 'text-align:center;font-size:15px;color:var(--ink2)' }, 'Tap when any movement has ended.'),
      h('div', { class: 'resp tall', style: '--n:1' }, h('button', { type: 'button', 'data-v': 'stopped' }, 'The movement has stopped')),
      h('button', { type: 'button', class: 'btn ghost sm', 'data-v': 'none', style: 'align-self:center' }, 'They are not moving at all'));
    api.show(wrap);
    const ts = await api.frame();
    const { v, rt } = await api.respond(wrap, { t0: ts, timeout: TEST_MAX * 1000, keys: { ' ': 'stopped' } });
    api.progress(0.8);
    let seen = 'none';
    if (v !== 'none') seen = await api.choose({ title: 'Which way did the still rings seem to move?', options: DIRS });
    api.progress(1);
    const expected = dir === 'expanding' ? 'in' : 'out';
    const seconds = v === 'none' || seen === 'none' ? null : Math.min(TEST_MAX, rt / 1000);
    return {
      metrics: { duration: seconds },
      data: { dir, seen, expected, seconds, timedOut: v == null },
      cond: dir,
    };
  },

  report(run, runs) {
    const d = run.data;
    const right = d.seen === d.expected;
    const showed = right && d.seconds != null;
    const arrow = (x, inward, color, label) => {
      const a = inward ? `M${x + 72} 70H${x + 50}M${x + 57} 63L${x + 50} 70L${x + 57} 77` : `M${x + 50} 70H${x + 72}M${x + 65} 63L${x + 72} 70L${x + 65} 77`;
      return `<g fill="none" stroke="${C.ink2}" stroke-width="5"><circle cx="${x}" cy="70" r="12" opacity=".5"/><circle cx="${x}" cy="70" r="26" opacity=".8"/><circle cx="${x}" cy="70" r="40" opacity=".5"/></g><path d="${a}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><text x="${x}" y="134" font-size="11" fill="${C.mute}" font-family="Outfit, sans-serif" letter-spacing=".08em" text-anchor="middle">${label}</text>`;
    };
    const seenWord = { in: 'shrinking inward', out: 'swelling outward', turn: 'turning', none: 'no movement' }[d.seen];
    const fig = `<svg viewBox="0 0 330 146" width="330" height="146" role="img" aria-label="You watched rings ${d.dir}; afterwards the still rings seemed to be ${seenWord}.">
      ${arrow(80, d.dir === 'contracting', C.ink, 'WHAT YOU WATCHED')}
      ${d.seen === 'in' || d.seen === 'out' ? arrow(240, d.seen === 'in', right ? C.teal : C.red, 'WHAT YOU SAW AFTER') : `<g fill="none" stroke="${C.ink2}" stroke-width="5"><circle cx="240" cy="70" r="12" opacity=".5"/><circle cx="240" cy="70" r="26" opacity=".8"/><circle cx="240" cy="70" r="40" opacity=".5"/></g><text x="240" y="134" font-size="11" fill="${C.mute}" font-family="Outfit, sans-serif" letter-spacing=".08em" text-anchor="middle">${d.seen === 'turn' ? 'TURNING' : 'NO MOVEMENT'}</text>`}
    </svg>`;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.duration != null);
    const verdict = showed
      ? `After 30 seconds of ${d.dir} rings, the still rings seemed to ${d.expected === 'in' ? 'shrink inward' : 'swell outward'} for ${fmtS(d.seconds)}${d.timedOut ? ' or more' : ''}: the classic waterfall illusion, running opposite to what you watched.`
      : d.seen === 'none' ? 'You did not see the still rings move this time. It is a robust effect, but it needs steady fixation during the 30 seconds; following the rings with your eyes weakens it a lot.'
      : d.seen === 'turn' ? `You saw the still rings turn rather than ${d.expected === 'in' ? 'shrink' : 'swell'}. Aftereffects of expanding motion can look like a swirl, but the classic report is the opposite of the motion you watched.`
      : `You saw the still rings move the same way as before, ${seenWord}. That is unusual; the aftereffect normally runs the opposite way. Fatigue, eye movements or a lingering impression of the motion itself can produce this.`;
    return {
      headline: d.seconds != null ? `<div class="headline-num">${(Math.round(d.seconds * 10) / 10).toFixed(1)}<small>seconds of motion that was not there</small></div>` : '<div class="headline-num" style="font-size:36px">No aftereffect<small>this time</small></div>',
      figure: fig,
      verdict,
      kv: [
        ['You watched rings', d.dir],
        ['Afterwards they seemed to be', seenWord],
        ['The classic aftereffect', d.expected === 'in' ? 'shrinking inward' : 'swelling outward'],
        ...(prev.length ? [['Your average before', fmtS(mean(prev.map((r) => r.metrics.duration)))]] : []),
      ],
      note: 'Each run alternates between expanding and contracting rings, so over time you can compare the two.',
      showed,
      summary: showed ? `Aftereffect lasted ${fmtS(d.seconds)}` : `Saw ${seenWord} after ${d.dir} rings`,
    };
  },
};
