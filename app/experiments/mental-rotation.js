import { h, trialLayout } from '../kit.js';
import { median, mean, cleanRTs, shuffle, fit } from '../stats.js';
import { scatter, C } from '../charts.js';

const LETTERS = ['F', 'R', 'G', 'J'];
const ANGLES = [0, 60, 120, 180, 240, 300];
const DISTS = [0, 60, 120, 180];
const dist = (a) => Math.min(a, 360 - a);

/** A letter, rotated clockwise by angle and optionally mirrored, as an SVG string. */
function glyph(letter, angle, mirror, { size = 230, color = C.ink, font = 150 } = {}) {
  const c = size / 2;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="${c}" cy="${c}" r="${c - 4}" fill="none" stroke="${C.line}" stroke-width="1.2"/>
    <g transform="translate(${c} ${c}) rotate(${angle}) scale(${mirror ? -1 : 1} 1)">
      <text x="0" y="0" font-size="${font}" font-weight="600" font-family="Outfit, sans-serif" fill="${color}" text-anchor="middle" dominant-baseline="central">${letter}</text>
    </g></svg>`;
}

function makeTrials() {
  const out = [];
  for (const letter of LETTERS) for (const angle of ANGLES) for (const mirror of [false, true]) out.push({ letter, angle, mirror });
  let list = shuffle(out);
  // Avoid the same letter twice running where possible.
  for (let pass = 0; pass < 4; pass++) for (let i = 1; i < list.length; i++) if (list[i].letter === list[i - 1].letter) { const j = (i + 5) % list.length; [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

async function block(api, trials, { feedback = false, p0 = 0, p1 = 1 } = {}) {
  const layout = trialLayout({ buttons: [{ v: 'n', label: 'Normal' }, { v: 'm', label: 'Mirror' }], tall: true });
  api.show(layout.root);
  const keys = { f: 'n', j: 'm', n: 'n', m: 'm' };
  const out = [];
  for (let i = 0; i < trials.length; i++) {
    const t = trials[i];
    layout.fb.textContent = '';
    layout.arena.replaceChildren(h('div', { class: 'fix' }, '+'));
    await api.wait(450 + Math.random() * 250);
    layout.arena.innerHTML = glyph(t.letter, t.angle, t.mirror);
    const t0 = await api.frame();
    const { v, rt } = await api.respond(layout.resp, { t0, timeout: 6000, keys });
    const ok = v === (t.mirror ? 'm' : 'n');
    out.push({ l: t.letter, a: t.angle, m: t.mirror ? 1 : 0, v, rt: Math.round(rt), ok });
    layout.arena.replaceChildren();
    if (!ok) { layout.fb.className = 'feedback bad'; layout.fb.textContent = v == null ? 'Too slow' : t.mirror ? 'That one was mirrored' : 'That one was normal'; await api.wait(feedback ? 900 : 500); }
    else if (feedback) { layout.fb.className = 'feedback ok'; layout.fb.textContent = 'Yes'; await api.wait(250); }
    api.progress(p0 + ((i + 1) / trials.length) * (p1 - p0));
    await api.wait(150);
  }
  return out;
}

/** Median correct RT at each angular distance, for normal or mirrored letters. */
function byDistance(trials, mirror) {
  return DISTS.map((d) => {
    const rts = cleanRTs(trials.filter((t) => t.m === mirror && t.ok && dist(t.a) === d).map((t) => t.rt), 200, 6000);
    return rts.length ? median(rts) : null;
  });
}

const fmtSlope = (v) => (Number.isFinite(v) ? `${(Math.round(v * 10) / 10).toFixed(1)} ms/°` : '–');

export default {
  id: 'mental-rotation',
  title: 'Mental rotation',
  category: 'perception',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Is the letter normal or mirror-reversed? Easy, until it is upside down.',
  intro: `<p>A letter will appear, turned to some angle. Decide whether it is the <b>normal</b> letter or a <b>mirror image</b> of it, however it is rotated.</p>
    <div style="display:flex;justify-content:center;gap:18px;align-items:center;margin:4px 0">
      <div style="text-align:center">${glyph('R', 0, false, { size: 96, font: 62 })}<div style="font-size:13px;color:var(--mute)">Normal</div></div>
      <div style="text-align:center">${glyph('R', 0, true, { size: 96, font: 62 })}<div style="font-size:13px;color:var(--mute)">Mirror</div></div>
      <div style="text-align:center">${glyph('R', 120, false, { size: 96, font: 62 })}<div style="font-size:13px;color:var(--mute)">Normal, turned</div></div>
    </div>
    <p>Answer as fast as you can while staying accurate. There are 48 letters, after eight to practise.</p>
    <p style="font-size:14px;color:var(--mute)">On a keyboard, F is normal and J is mirror.</p>`,
  finding: {
    summary: `<p>In 1971 Roger Shepard and Jacqueline Metzler showed eight volunteers pairs of drawings of three-dimensional block shapes and asked whether the two were the same object, one turned relative to the other, or mirror images. The time to answer rose in a strikingly straight line with the angle between them, at roughly <b>60 degrees per second</b>, whether the turn was flat on the page or in depth.</p>
      <p>Lynn Cooper and Shepard then did the same with single letters and digits, asking only "normal or mirrored?" Again the further a letter was turned from upright, the longer people took, with the slowest answers for letters upside down.</p>
      <p>The result suggested that people solve these problems by turning a mental image, step by step, much as they would turn the object in their hands. It became a landmark in the study of mental imagery, and the slope of the line is now a standard measure of spatial ability.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The rise in time with angle has been found again in hundreds of studies, with letters, hands, bodies and abstract shapes, and in children and older adults. With letters the curve is often a little bent rather than perfectly straight, flattening near upright.</p>
      <p>What is debated is the interpretation, whether people really rotate picture-like images or use other spatial codes, not the effect. Rotation speed differs a lot between people and improves clearly with practice: a large meta-analysis of spatial training by David Uttal and colleagues found that such skills are trainable and that the gains last. Average differences between men and women on 3D rotation tests are well documented, but they shrink with training and depend on the test.</p>`,
  },
  sources: [
    { text: 'Shepard, R. N., & Metzler, J. (1971). Mental rotation of three-dimensional objects. Science, 171(3972), 701–703.', url: 'https://doi.org/10.1126/science.171.3972.701' },
    { text: 'Cooper, L. A., & Shepard, R. N. (1973). Chronometric studies of the rotation of mental images. In W. G. Chase (Ed.), Visual information processing (pp. 75–176). Academic Press.' },
    { text: 'Uttal, D. H., Meadow, N. G., Tipton, E., Hand, L. L., Alden, A. R., Warren, C., & Newcombe, N. S. (2013). The malleability of spatial skills: A meta-analysis of training studies. Psychological Bulletin, 139(2), 352–402.', url: 'https://doi.org/10.1037/a0028446' },
  ],
  metric: {
    key: 'slope', label: 'Rotation slope', short: 'Rotation', unit: 'ms per degree, lower is faster', better: 'down',
    fmt: fmtSlope, axisFmt: (v) => `${(Math.round(v * 10) / 10)}`,
    note: 'How many extra milliseconds each degree of turn costs you. 2 ms per degree is a rate of 500 degrees a second. It falls noticeably with practice, which is one of the best documented training effects in spatial thinking.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g font-family="Outfit" font-weight="600" font-size="64" fill="currentColor" text-anchor="middle" dominant-baseline="central"><text x="0" y="0" transform="translate(70 76)">R</text><text x="0" y="0" transform="translate(135 76) rotate(60)" opacity=".75">R</text><text x="0" y="0" transform="translate(200 76) rotate(120)" opacity=".55">R</text><text x="0" y="0" transform="translate(262 76) rotate(180) scale(-1 1)" opacity=".35">R</text></g></svg>`,

  async run(api) {
    await api.screen({ eyebrow: 'Practice', title: 'Eight to warm up', body: '<p>Normal or mirror? You will be told when you get one wrong. Try to picture the letter turning upright.</p>', button: 'Start practice' });
    const practice = shuffle(makeTrials()).slice(0, 8);
    await block(api, practice, { feedback: true, p0: 0, p1: 0.12 });
    await api.screen({ eyebrow: 'Now for real', title: '48 letters', body: '<p>No feedback for right answers from here on. Fast, but accurate.</p>', button: 'Start' });
    await api.countdown();
    const trials = await block(api, makeTrials(), { p0: 0.12, p1: 1 });
    const norm = byDistance(trials, 0), mir = byDistance(trials, 1);
    const xs = [], ys = [];
    norm.forEach((v, i) => { if (v != null) { xs.push(DISTS[i]); ys.push(v); } });
    const f = fit(xs, ys);
    return {
      metrics: { slope: Number.isFinite(f.slope) ? f.slope : null, accuracy: trials.filter((t) => t.ok).length / trials.length },
      data: { norm, mir, intercept: Number.isFinite(f.intercept) ? f.intercept : null, r: Number.isFinite(f.r) ? f.r : null, n: trials.length, errors: trials.filter((t) => !t.ok).length, acc: DISTS.map((d) => { const a = trials.filter((t) => dist(t.a) === d); return a.filter((t) => t.ok).length / a.length; }) },
    };
  },

  report(run, runs) {
    const { slope } = run.metrics;
    const d = run.data;
    const ok = Number.isFinite(slope);
    const pts = [];
    d.norm.forEach((v, i) => { if (v != null) pts.push({ x: DISTS[i], y: v, fill: C.teal, color: C.teal, r: 5 }); });
    d.mir.forEach((v, i) => { if (v != null) pts.push({ x: DISTS[i], y: v, color: C.faint, r: 3.5 }); });
    const figure = pts.length ? scatter({
      points: pts, line: ok ? { slope, intercept: d.intercept, from: 0, to: 180 } : null,
      xTicks: DISTS, fmtX: (v) => `${v}°`, fmtY: (v) => `${Math.round(v)}`, xMin: 0, xMax: 180, xLabel: 'How far the letter was turned from upright',
      aria: `Median response time by angle: ${d.norm.map((v, i) => `${DISTS[i]} degrees ${v == null ? 'no data' : `${Math.round(v)} ms`}`).join(', ')}`,
    }) : '';
    const total = ok ? slope * 180 : NaN;
    const rate = ok && slope > 0 ? 1000 / slope : NaN;
    const showed = ok && total >= 100;
    const prev = runs.filter((r) => r !== run && !r.practice && Number.isFinite(r.metrics?.slope));
    const verdict = !ok ? 'Too few correct answers to fit a line this time. Try again, going a little slower to stay accurate.'
      : showed ? `Each extra degree of turn cost you about ${fmtSlope(slope).replace(' ms/°', ' ms')}, so an upside-down letter took ${Math.round(total)} ms longer than an upright one. That is the signature Shepard and his colleagues found: your mind seems to turn the letter before judging it.${rate < 1000 ? ` Your rate works out to about ${Math.round(rate / 10) * 10} degrees per second, far quicker than the 60 per second for Shepard and Metzler's 3D blocks, as is usual with familiar flat letters.` : ''}`
      : total > 0 ? `Your times rose only a little with angle (${Math.round(total)} ms from upright to upside down). Some people treat upside-down letters as a flip rather than a turn, which flattens the line, and lots of practice does the same.`
      : `Your times did not rise with angle this time. With 48 trials one run is noisy; it can also happen when answers are rushed. Most people show a clear rise.`;
    return {
      headline: ok ? `<div class="headline-num">${(Math.round(slope * 10) / 10).toFixed(1)}<small>ms per degree</small></div>` : '<div class="headline-num">–</div>',
      figure: `${figure}<div class="legend"><span>Median time in ms</span><span><i style="background:${C.teal}"></i>Normal letters, with fitted line</span><span><i style="background:${C.faint}"></i>Mirrored letters</span></div>`,
      verdict,
      kv: [
        ...(Number.isFinite(rate) ? [['Rotation rate', `${Math.round(rate)} degrees per second`]] : []),
        ...(Number.isFinite(d.intercept) ? [['Upright letters (fitted)', `${Math.round(d.intercept)} ms`]] : []),
        ['Accuracy, upright to upside down', d.acc.map((a) => `${Math.round(a * 100)}%`).join(' · ')],
        ['Errors', `${d.errors} of ${d.n}`],
        ...(prev.length ? [['Your average slope before', fmtSlope(mean(prev.map((r) => r.metrics.slope)))]] : []),
      ],
      note: 'The slope comes from correct answers to normal letters, as in the original studies. Mirrored letters usually take longer overall, and often show a less tidy pattern.',
      showed,
      summary: ok ? `${fmtSlope(slope)}, ${Math.round(total)} ms more upside down` : 'Not enough correct answers to fit',
    };
  },
};
