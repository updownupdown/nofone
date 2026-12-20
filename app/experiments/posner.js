import { h, trialLayout, Aborted } from '../kit.js';
import { median, mean, cleanRTs, shuffle } from '../stats.js';
import { C } from '../charts.js';

const ms = (v) => (Number.isFinite(v) ? `${Math.round(v)} ms` : 'n/a');
const signed = (v) => (Number.isFinite(v) ? `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v))} ms` : 'n/a');

// Timings, in milliseconds.
const ENDO_SOA = 600;          // arrow onset to dot onset
const EXO_SOAS = [100, 700];   // flash onset to dot onset
const FLASH = 50;              // how long the box flash lasts
const CUE_BACK = 350;          // long SOA only: the centre flashes here to pull attention back
const WINDOW = 1200;           // time allowed to respond, and length of a catch trial

const raf = () => new Promise((r) => requestAnimationFrame(r));
/** Wait until a moment in time, frame by frame, so short intervals stay close to the screen's refresh. */
async function until(api, t) {
  while (performance.now() < t - 4) {
    if (api.signal.aborted) throw new Aborted();
    await raf();
  }
  if (api.signal.aborted) throw new Aborted();
}

/** The display: a fixation cross between two boxes, with an arrow, flashes and the dot drawn on demand. */
function display() {
  const box = (x) => `<rect x="${x - 34}" y="36" width="68" height="68" rx="10" fill="#fff" stroke="${C.faint}" stroke-width="2"/>`;
  const wrap = h('div', {
    style: 'width:100%;display:grid;place-items:center',
    html: `<svg viewBox="0 0 320 140" style="width:min(100%,380px);height:auto" role="img" aria-label="A cross between two boxes">
      <g data-k="L">${box(50)}</g><g data-k="R">${box(270)}</g>
      <g data-k="fix" stroke="${C.ink2}" stroke-width="3" stroke-linecap="round"><line x1="150" y1="70" x2="170" y2="70"/><line x1="160" y1="60" x2="160" y2="80"/></g>
      <g data-k="arrow" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="display:none"><line x1="144" y1="70" x2="176" y2="70"/><polyline points="164,60 176,70 164,80"/></g>
      <circle data-k="dot" cx="50" cy="70" r="13" fill="${C.ink}" style="display:none"/>
    </svg>`,
  });
  const q = (k) => wrap.querySelector(`[data-k="${k}"]`);
  const rect = { L: q('L').firstElementChild, R: q('R').firstElementChild };
  const fix = q('fix'), arrow = q('arrow'), dot = q('dot');
  return {
    el: wrap,
    reset() {
      for (const r of Object.values(rect)) { r.setAttribute('stroke', C.faint); r.setAttribute('stroke-width', '2'); r.setAttribute('fill', '#fff'); }
      fix.style.display = ''; fix.setAttribute('stroke', C.ink2); fix.setAttribute('stroke-width', '3');
      arrow.style.display = 'none'; dot.style.display = 'none';
    },
    arrow(side) { fix.style.display = 'none'; arrow.style.display = ''; arrow.setAttribute('transform', side === 'L' ? 'rotate(180 160 70)' : ''); },
    flash(side, on) { const r = rect[side]; r.setAttribute('stroke', on ? C.ink : C.faint); r.setAttribute('stroke-width', on ? '6' : '2'); r.setAttribute('fill', on ? C.tealL : '#fff'); },
    centre(on) { fix.setAttribute('stroke', on ? C.teal : C.ink2); fix.setAttribute('stroke-width', on ? '6' : '3'); },
    dot(side) { dot.setAttribute('cx', side === 'L' ? '50' : '270'); dot.style.display = ''; },
  };
}

/** Trial lists. c: v valid, i invalid, x catch (no dot). */
function endoTrials(nValid = 40, nInvalid = 10, nCatch = 6) {
  const out = [];
  for (let i = 0; i < nValid; i++) out.push({ b: 'endo', s: ENDO_SOA, c: 'v', cue: i % 2 ? 'L' : 'R' });
  for (let i = 0; i < nInvalid; i++) out.push({ b: 'endo', s: ENDO_SOA, c: 'i', cue: i % 2 ? 'L' : 'R' });
  for (let i = 0; i < nCatch; i++) out.push({ b: 'endo', s: ENDO_SOA, c: 'x', cue: i % 2 ? 'L' : 'R' });
  return shuffle(out);
}
function exoTrials(perCell = 10, catchPerSoa = 2) {
  const out = [];
  for (const s of EXO_SOAS) {
    for (const c of ['v', 'i']) for (let i = 0; i < perCell; i++) out.push({ b: 'exo', s, c, cue: i % 2 ? 'L' : 'R' });
    for (let i = 0; i < catchPerSoa; i++) out.push({ b: 'exo', s, c: 'x', cue: i % 2 ? 'L' : 'R' });
  }
  return shuffle(out);
}
const other = (s) => (s === 'L' ? 'R' : 'L');

async function runTrials(api, trials, { feedback = false, p0 = 0, p1 = 1, label = '' } = {}) {
  const layout = trialLayout({ buttons: [{ v: 'go', label: 'Tap when the dot appears' }], tall: true, top: label });
  layout.resp.querySelector('button').style.height = '120px';
  const disp = display();
  layout.arena.append(disp.el);
  api.show(layout.root);
  const keys = { ' ': 'go', enter: 'go' };
  const out = [];
  let early = false;
  const onEarly = (e) => { if (e.target.closest('[data-v]')) early = true; };
  const onEarlyKey = (e) => { if (e.key === ' ' || e.key === 'Enter') early = true; };
  try {
    for (let i = 0; i < trials.length; i++) {
      const t = trials[i];
      disp.reset();
      layout.fb.className = 'feedback'; layout.fb.textContent = '';
      await api.wait(550 + Math.random() * 350);
      early = false;
      layout.resp.addEventListener('pointerdown', onEarly);
      window.addEventListener('keydown', onEarlyKey);
      const start = performance.now();
      if (t.b === 'endo') {
        disp.arrow(t.cue);
      } else {
        disp.flash(t.cue, true);
        await until(api, start + FLASH);
        disp.flash(t.cue, false);
        if (t.s > CUE_BACK) {
          await until(api, start + CUE_BACK);
          disp.centre(true);
          await until(api, start + CUE_BACK + FLASH);
          disp.centre(false);
        }
      }
      await until(api, start + t.s);
      layout.resp.removeEventListener('pointerdown', onEarly);
      window.removeEventListener('keydown', onEarlyKey);
      const side = t.c === 'v' ? t.cue : t.c === 'i' ? other(t.cue) : null;
      let rec;
      if (early) {
        rec = { ...t, side, rt: null, e: 'early' };
      } else {
        if (side) disp.dot(side);
        const t0 = await api.frame();
        const { v, rt } = await api.respond(layout.resp, { t0, timeout: WINDOW, keys });
        if (!side) rec = { ...t, side, rt: v ? Math.round(rt) : null, e: v ? 'fa' : 'ok' };
        else if (v == null) rec = { ...t, side, rt: null, e: 'miss' };
        else if (rt < 100) rec = { ...t, side, rt: Math.round(rt), e: 'early' };
        else rec = { ...t, side, rt: Math.round(rt), e: 'ok' };
      }
      out.push({ b: rec.b, s: rec.s, c: rec.c, rt: rec.rt, e: rec.e });
      disp.reset();
      const msg = { early: 'Too soon: wait for the dot', fa: 'No dot that time, so no tap', miss: 'Missed it' }[rec.e];
      if (msg) { layout.fb.className = 'feedback bad'; layout.fb.textContent = msg; await api.wait(700); }
      else if (feedback) { layout.fb.className = 'feedback ok'; layout.fb.textContent = side ? 'Good' : 'Right, no dot'; await api.wait(300); }
      api.progress(p0 + ((i + 1) / trials.length) * (p1 - p0));
    }
  } finally {
    layout.resp.removeEventListener('pointerdown', onEarly);
    window.removeEventListener('keydown', onEarlyKey);
  }
  return out;
}

function cell(trials, b, c, s) {
  return median(cleanRTs(trials.filter((t) => t.b === b && t.c === c && (s == null || t.s === s) && t.e === 'ok').map((t) => t.rt), 100, WINDOW));
}
function summarize(trials) {
  const d = {
    endoV: cell(trials, 'endo', 'v'), endoI: cell(trials, 'endo', 'i'),
    shortV: cell(trials, 'exo', 'v', EXO_SOAS[0]), shortI: cell(trials, 'exo', 'i', EXO_SOAS[0]),
    longV: cell(trials, 'exo', 'v', EXO_SOAS[1]), longI: cell(trials, 'exo', 'i', EXO_SOAS[1]),
  };
  const targets = trials.filter((t) => t.c !== 'x'), catches = trials.filter((t) => t.c === 'x');
  d.n = trials.length;
  d.misses = targets.filter((t) => t.e === 'miss').length;
  d.early = trials.filter((t) => t.e === 'early').length;
  d.fa = catches.filter((t) => t.e === 'fa').length;
  d.catches = catches.length;
  return d;
}
const diff = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? a - b : null);

/** Pairs of bars, cued box against the other box, for each kind of cue. */
function pairedBars(groups) {
  const w = 330, hgt = 210, B = 150, Tp = 26;
  const vals = groups.flatMap((g) => [g.v, g.i]).filter(Number.isFinite);
  const lo = Math.max(0, Math.floor((Math.min(...vals, 300) - 80) / 50) * 50), hi = Math.max(...vals, lo + 100) + 20;
  const Y = (v) => B - ((v - lo) / (hi - lo)) * (B - Tp);
  const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" font-family="Outfit, sans-serif" text-anchor="middle" ${o}>${s}</text>`;
  let s = `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" role="img" aria-label="${groups.map((g) => `${g.label}: cued ${ms(g.v)}, other side ${ms(g.i)}`).join('; ')}">`;
  s += `<line x1="8" x2="${w - 8}" y1="${B}" y2="${B}" stroke="${C.line}"/>`;
  const gw = (w - 16) / groups.length, bw = 34;
  groups.forEach((g, k) => {
    const cx = 8 + gw * k + gw / 2;
    [[g.v, C.tealM, -1], [g.i, C.teal, 1]].forEach(([v, col, sgn]) => {
      const x = cx + (sgn < 0 ? -bw - 3 : 3);
      if (!Number.isFinite(v)) { s += T(x + bw / 2, B - 8, 'n/a', `font-size="11" fill="${C.faint}"`); return; }
      const y = Y(v);
      s += `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${(B - y).toFixed(1)}" rx="5" fill="${col}"/>`;
      s += T(x + bw / 2, (y - 6).toFixed(1), Math.round(v), `font-size="12" font-weight="600" fill="${C.ink}"`);
    });
    s += T(cx, B + 17, g.label, `font-size="12" fill="${C.ink2}"`);
    const dd = diff(g.i, g.v);
    s += T(cx, B + 33, dd == null ? '' : `${signed(dd)} uncued`, `font-size="11" fill="${dd != null && dd < 0 ? C.red : C.mute}"`);
  });
  return s + '</svg>';
}

export default {
  id: 'posner',
  title: 'Posner cueing',
  category: 'attention',
  minutes: 4,
  blind: false,
  oneShot: false,
  hook: 'Keep your eyes on the cross and catch a dot in one of two boxes. Hints will tell you where to look, or try to.',
  intro: `<p>Keep your eyes on the cross in the middle the whole time. A dot will appear in one of the two boxes. Tap the big button the moment you see it.</p>
    <p>In the first part an <b>arrow</b> replaces the cross just before the dot. It points to the right box most of the time, but not always. In the second part one of the boxes <b>flashes</b> instead, and the flash tells you nothing about where the dot will be.</p>
    <p>Now and then no dot comes at all. Then do not tap.</p>
    <p style="font-size:14px;color:var(--mute)">About 100 trials in two parts, after a short practice. On a keyboard, the space bar works too.</p>`,
  finding: {
    summary: `<p>In the late 1970s Michael Posner and his colleagues asked a simple question: can you shift your attention without moving your eyes? Volunteers kept their gaze fixed on a central point and pressed a key as soon as a light appeared to the left or right. Just before it, a cue hinted at the location.</p>
      <p>When the cue was right, people detected the light faster than with no useful cue; when it was wrong, they were slower. The gap, the <b>validity effect</b>, showed that attention can move to a place on its own, ahead of the eyes, like a spotlight. Posner described it in his 1980 Bartlett lecture, "Orienting of attention", and with Charles Snyder and Brian Davidson in the same year.</p>
      <p>Two kinds of cue behave differently. A central arrow is <b>endogenous</b>: you move attention on purpose because the arrow is usually right, and the effect needs a few hundred milliseconds to build. A flash in the periphery is <b>exogenous</b>: it grabs attention automatically, even when it predicts nothing, but only briefly. In 1984 Posner and Yoav Cohen found that a few hundred milliseconds after such a flash, detection at the flashed place becomes <b>slower</b> than elsewhere. They called this <b>inhibition of return</b>, a bias that may help us search by not going back to places we have just checked. Your second part tested both the quick capture and the later reversal.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Cueing effects are among the best established findings in attention research, reproduced in thousands of studies and built into standard tools such as the Attention Network Test. Both the arrow effect and the brief capture by a peripheral flash are dependable with simple detection.</p>
      <p>Inhibition of return is also robust in detection tasks, as Raymond Klein's 2000 review describes, though its timing and size depend on the details: it is usually seen from about 300 ms after a flash, is stronger when something draws attention back to the centre (as the brief centre flash did here), and is weaker or later in harder discrimination tasks. Effects of a few tens of milliseconds are typical, so a single short run can miss them by chance.</p>`,
  },
  sources: [
    { text: 'Posner, M. I. (1980). Orienting of attention. Quarterly Journal of Experimental Psychology, 32(1), 3–25.', url: 'https://doi.org/10.1080/00335558008248231' },
    { text: 'Posner, M. I., Snyder, C. R., & Davidson, B. J. (1980). Attention and the detection of signals. Journal of Experimental Psychology: General, 109(2), 160–174.', url: 'https://doi.org/10.1037/0096-3445.109.2.160' },
    { text: 'Posner, M. I., & Cohen, Y. (1984). Components of visual orienting. In H. Bouma & D. G. Bouwhuis (Eds.), Attention and performance X (pp. 531–556). Erlbaum.' },
    { text: 'Klein, R. M. (2000). Inhibition of return. Trends in Cognitive Sciences, 4(4), 138–147.', url: 'https://doi.org/10.1016/S1364-6613(00)01452-2' },
  ],
  metric: {
    key: 'validity', label: 'Arrow cueing effect', short: 'Cueing', unit: 'ms faster at the box the arrow pointed to', better: null,
    fmt: (v) => `${Math.round(v)} ms`, ref: 0,
    note: 'How much faster you caught the dot where the arrow pointed than on the other side. Bigger means you moved your attention more fully with the arrow; it is a measure of style as much as skill.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="40" y="43" width="64" height="64" rx="10" fill="#fff" stroke="currentColor" stroke-width="1.5" opacity=".6"/><rect x="216" y="43" width="64" height="64" rx="10" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="4"/><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><line x1="144" y1="75" x2="176" y2="75"/><polyline points="164,65 176,75 164,85"/></g><circle cx="248" cy="75" r="12" fill="currentColor"/></svg>`,

  async run(api) {
    await api.screen({ eyebrow: 'Practice', title: 'Eight to warm up', body: '<p>Keep your eyes on the centre. Tap the big button as soon as a dot appears in either box. If no dot comes, wait.</p>', button: 'Start practice' });
    const prac = shuffle([...endoTrials(3, 1, 1).slice(0, 5), ...exoTrials(1, 0).slice(0, 3)]);
    await runTrials(api, prac, { feedback: true, p0: 0, p1: 0.08, label: 'Practice' });

    await api.screen({ eyebrow: 'Part one of two', title: 'Follow the arrow', body: '<p>An arrow will point to one box. Four times in five the dot appears there, so it pays to shift your attention that way, but <b>keep your eyes on the centre</b>.</p><p>Tap only when you see the dot.</p>', button: 'Start' });
    await api.countdown();
    const endo = await runTrials(api, endoTrials(), { p0: 0.08, p1: 0.54, label: 'Arrow' });

    await api.screen({ eyebrow: 'Part two of two', title: 'Ignore the flash', body: '<p>Now one box will briefly flash before the dot. The flash is <b>no help</b>: the dot is just as likely to appear in the other box. Try to ignore it, keep your eyes on the centre, and tap when you see the dot.</p>', button: 'Start' });
    await api.countdown();
    const exo = await runTrials(api, exoTrials(), { p0: 0.54, p1: 1, label: 'Flash' });

    const trials = [...endo, ...exo];
    const d = summarize(trials);
    return {
      metrics: {
        validity: diff(d.endoI, d.endoV),
        capture: diff(d.shortI, d.shortV),
        ior: diff(d.longI, d.longV),
      },
      data: { ...d, trials: trials.map((t) => [t.b[1], t.s, t.c, t.rt, t.e[0]]) },
    };
  },

  report(run, runs) {
    const d = run.data, m = run.metrics;
    const val = m.validity, cap = m.capture, ior = m.ior;
    const figure = pairedBars([
      { label: 'Arrow', v: d.endoV, i: d.endoI },
      { label: 'Flash, 0.1 s', v: d.shortV, i: d.shortI },
      { label: 'Flash, 0.7 s', v: d.longV, i: d.longI },
    ]);
    const legendHtml = `<div class="legend"><span><i style="background:${C.tealM}"></i>Dot in the cued box</span><span><i style="background:${C.teal}"></i>Dot in the other box</span></div><div class="legend"><span>Median time to tap, in milliseconds. The line under each pair shows how much slower the uncued side was.</span></div>`;
    const v = Math.round(val ?? 0);
    let verdict = val == null ? 'There were not enough clean trials to compare the two sides of the arrow.'
      : v >= 50 ? `With the arrow, you caught the dot ${v} ms faster where it pointed than on the other side, a strong cueing effect. You shifted your attention with the arrow, just as Posner's volunteers did.`
      : v >= 15 ? `With the arrow, you caught the dot ${v} ms faster where it pointed, the classic validity effect: your attention moved ahead of your eyes.`
      : v > -15 ? `The arrow made little difference to your speed (${v} ms). Some people keep their attention spread evenly, and with only ten trials on the unexpected side, chance can hide a small effect.`
      : `You were ${-v} ms faster on the side the arrow did not point to. That reversal is unusual and most likely chance, since only ten trials went against the arrow.`;
    const parts = [];
    if (cap != null) parts.push(cap >= 10 ? `Straight after a flash you were ${Math.round(cap)} ms faster at the flashed box, even though it predicted nothing: automatic capture.` : `Straight after a flash, the flashed box gave you no clear head start (${signed(cap)}).`);
    if (ior != null) parts.push(ior <= -10 ? `By 0.7 seconds this had reversed: you were ${Math.round(-ior)} ms slower at the box that had flashed. That is inhibition of return, as Posner and Cohen found.` : ior < 10 ? `By 0.7 seconds the flashed box made little difference (${signed(ior)}), so no clear inhibition of return showed this time.` : `Even at 0.7 seconds you were still ${Math.round(ior)} ms faster at the flashed box, rather than slower as inhibition of return predicts. This happens, especially when attention lingers on the flash.`);
    const prev = runs.filter((r) => r !== run && !r.practice && Number.isFinite(r.metrics?.validity));
    return {
      headline: val == null ? '<div class="headline-num">n/a</div>' : v >= 0 ? `<div class="headline-num">${v}<small>ms faster where the arrow pointed</small></div>` : `<div class="headline-num">${-v}<small>ms slower where the arrow pointed</small></div>`,
      figure: figure + legendHtml,
      verdict: [verdict, ...parts].join(' '),
      kv: [
        ['Arrow cueing effect', signed(val)],
        ['Flash effect after 0.1 s', signed(cap)],
        ['Flash effect after 0.7 s', signed(ior)],
        ['Taps with no dot', `${d.fa} of ${d.catches}`],
        ['Missed or early', `${d.misses + d.early}`],
        ...(prev.length ? [['Your average arrow effect before', ms(mean(prev.map((r) => r.metrics.validity)))]] : []),
      ],
      note: `Positive numbers mean faster at the cued box. Each comparison rests on 10 to 40 taps, so a difference under about 20 ms could easily be noise. A phone screen can only change once per refresh, so the 0.05 s flashes and the timings are close to, not exactly, the stated values.${d.fa > 2 ? ' You tapped on several trials with no dot, which suggests you were sometimes responding to the cue rather than the dot.' : ''}`,
      showed: val == null ? null : v >= 15,
      summary: val == null ? 'Not enough clean trials' : `${v >= 0 ? `${v} ms faster` : `${-v} ms slower`} where the arrow pointed${ior != null && ior <= -10 ? ', inhibition of return' : ''}`,
    };
  },
};
