import { h, trialLayout } from '../kit.js';
import { median, mean, cleanRTs, shuffle, fit } from '../stats.js';
import { scatter, C } from '../charts.js';

const SIZES = [1, 2, 4, 6];
const PER_CELL = 5;          // trials per set size and answer (yes or no)
const ON = 450, OFF = 120;   // each memory digit: shown, then a blank
const HOLD = 900;            // blank between the last digit and the warning
const S66 = { slope: 37.9, intercept: 397.2 };  // Sternberg (1966), experiment 1

const ms = (v) => (Number.isFinite(v) ? `${Math.round(v)} ms` : 'n/a');
const perItem = (v) => (Number.isFinite(v) ? `${v.toFixed(Math.abs(v) < 10 ? 1 : 0)} ms` : 'n/a');

/** Balanced trials: for each set size, yes probes cycle through the serial positions. */
function makeTrials(perCell = PER_CELL, sizes = SIZES) {
  const out = [];
  for (const s of sizes) {
    for (let k = 0; k < perCell; k++) {
      for (const yes of [true, false]) {
        const set = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, s);
        const rest = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !set.includes(d));
        const probe = yes ? set[k % s] : rest[Math.floor(Math.random() * rest.length)];
        out.push({ s, yes, set, probe, pos: yes ? k % s : -1 });
      }
    }
  }
  return shuffle(out);
}

async function runTrials(api, trials, { feedback = false, p0 = 0, p1 = 1, label = '' } = {}) {
  const layout = trialLayout({ buttons: [{ v: 'yes', label: 'Yes, it was there' }, { v: 'no', label: 'No' }], tall: true, top: label });
  api.show(layout.root);
  const digit = (txt, color = 'var(--ink)', size = 88) => h('div', { style: `font-size:${size}px;font-weight:300;line-height:1;color:${color};font-variant-numeric:tabular-nums` }, txt);
  const keys = { f: 'yes', j: 'no', y: 'yes', n: 'no', arrowleft: 'yes', arrowright: 'no' };
  const out = [];
  for (let i = 0; i < trials.length; i++) {
    const t = trials[i];
    layout.fb.className = 'feedback'; layout.fb.textContent = '';
    layout.resp.style.visibility = 'hidden';
    layout.arena.replaceChildren(h('div', { style: 'font-size:15px;color:var(--mute)' }, 'Remember these'));
    await api.wait(700);
    for (const d of t.set) {
      layout.arena.replaceChildren(digit(String(d)));
      await api.wait(ON);
      layout.arena.replaceChildren();
      await api.wait(OFF);
    }
    await api.wait(HOLD);
    layout.arena.replaceChildren(h('div', { class: 'fix' }, '+'));
    layout.resp.style.visibility = '';
    await api.wait(450);
    layout.arena.replaceChildren(h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:10px' }, digit(String(t.probe), 'var(--teal)', 96), h('div', { style: 'font-size:14px;color:var(--mute)' }, 'Was it in the list?')));
    const t0 = await api.frame();
    const { v, rt } = await api.respond(layout.resp, { t0, timeout: 3000, keys });
    const ok = (v === 'yes') === t.yes && v != null;
    out.push({ s: t.s, y: t.yes ? 1 : 0, pos: t.pos, rt: Math.round(rt), ok });
    layout.arena.replaceChildren();
    if (!ok) {
      layout.fb.className = 'feedback bad';
      layout.fb.textContent = v == null ? 'Too slow' : `The list was ${t.set.join(' ')}`;
      await api.wait(1100);
    } else if (feedback) {
      layout.fb.className = 'feedback ok'; layout.fb.textContent = 'Right';
      await api.wait(350);
    }
    api.progress(p0 + ((i + 1) / trials.length) * (p1 - p0));
    await api.wait(350);
  }
  return out;
}

function summarize(trials) {
  const med = (f) => median(cleanRTs(trials.filter((t) => t.ok && f(t)).map((t) => t.rt), 200, 3000));
  const bySize = SIZES.map((s) => ({ s, all: med((t) => t.s === s), yes: med((t) => t.s === s && t.y === 1), no: med((t) => t.s === s && t.y === 0) }));
  const line = (key) => {
    const pts = bySize.filter((b) => Number.isFinite(b[key]));
    return pts.length >= 2 ? fit(pts.map((b) => b.s), pts.map((b) => b[key])) : { slope: NaN, intercept: NaN, r: NaN };
  };
  const all = line('all'), yes = line('yes'), no = line('no');
  const acc = (f) => { const a = trials.filter(f); return a.length ? a.filter((t) => t.ok).length / a.length : NaN; };
  return {
    bySize,
    slope: all.slope, intercept: all.intercept, r: all.r,
    yesSlope: yes.slope, yesInt: yes.intercept, noSlope: no.slope, noInt: no.intercept,
    accYes: acc((t) => t.y === 1), accNo: acc((t) => t.y === 0),
    n: trials.length, errors: trials.filter((t) => !t.ok).length,
  };
}

export default {
  id: 'sternberg',
  title: 'Memory scanning',
  category: 'memory',
  minutes: 4,
  blind: false,
  oneShot: false,
  hook: 'Hold a few digits in mind, then say whether a new one was among them. Every extra digit costs a sliver of time.',
  intro: `<p>A short list of digits will flash up one at a time: sometimes just one, sometimes as many as six. Hold them in mind.</p>
    <p>Then a single <b style="color:var(--teal)">teal digit</b> appears. Tap <b>Yes</b> if it was in the list, <b>No</b> if it was not. Answer as fast as you can while staying accurate.</p>
    <p style="font-size:14px;color:var(--mute)">About 40 lists after a short practice. On a keyboard, F and J (or Y and N) work too.</p>`,
  finding: {
    summary: `<p>In 1966 Saul Sternberg, at Bell Labs, showed people a list of one to six digits and then a test digit, and timed how long they took to say whether it had been in the list. Time rose in a straight line with the length of the list: in his first experiment, about <b>38 ms for every extra digit</b>, on top of roughly 400 ms for everything else (seeing the probe, deciding, pressing a lever).</p>
      <p>Two details made the result famous. The line was just as steep for "no" answers as for "yes" answers, and in a yes trial it did not matter where in the list the digit had been. Sternberg concluded that people compare the probe with every item held in memory, one at a time, and finish the whole list before answering, even when a match comes early: a <b>serial, exhaustive search</b> at about 25 to 30 items a second, far too fast to notice.</p>
      <p>The slope became a classic way to measure the speed of a mental operation, used to compare age groups, drugs and clinical conditions.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The data pattern is extremely robust: a roughly linear rise in response time with set size, with similar slopes for yes and no answers, has been found in a great many studies with digits, letters, words and other materials, though the slope varies with the material and with practice.</p>
      <p>The interpretation is what changed. James Townsend and others showed that some <b>parallel</b> models, in which all items are compared at once but the comparisons slow down as more are held in memory, can produce the same straight lines, so the data alone do not prove a one-at-a-time search. Later work also found effects of recency and of how familiar the probe feels. Sternberg defended a revised version of his account in a long 2016 review.</p>`,
  },
  sources: [
    { text: 'Sternberg, S. (1966). High-speed scanning in human memory. Science, 153(3736), 652–654.', url: 'https://doi.org/10.1126/science.153.3736.652' },
    { text: 'Townsend, J. T. (1990). Serial vs. parallel processing: Sometimes they look like Tweedledum and Tweedledee but they can (and should) be distinguished. Psychological Science, 1(1), 46–54.', url: 'https://doi.org/10.1111/j.1467-9280.1990.tb00067.x' },
    { text: 'Sternberg, S. (2016). In defence of high-speed memory scanning. Quarterly Journal of Experimental Psychology, 69(10), 2020–2075.', url: 'https://doi.org/10.1080/17470218.2016.1198820' },
  ],
  metric: {
    key: 'slope', label: 'Scanning time per digit', short: 'Scanning', unit: 'ms per extra digit held', better: 'down',
    fmt: (v) => `${v.toFixed(Math.abs(v) < 10 ? 1 : 0)} ms`, axisFmt: (v) => `${Math.round(v)}`, ref: 38,
    note: 'How much slower you answer for each extra digit you hold in mind. Sternberg found about 38 ms, shown as the dashed line. With only five trials per list length and answer, expect your number to wander by 10 ms or more between runs.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g font-family="Outfit" font-weight="300" font-size="30" fill="currentColor" text-anchor="middle" opacity=".55"><text x="60" y="62">4</text><text x="100" y="62">9</text><text x="140" y="62">2</text><text x="180" y="62">7</text></g><text x="258" y="70" font-family="Outfit" font-weight="400" font-size="48" fill="currentColor" text-anchor="middle">2</text><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M44 80 q78 34 156 0" stroke-dasharray="3 5" opacity=".6"/><line x1="40" y1="128" x2="280" y2="128" opacity=".3"/><polyline points="60,124 120,116 180,108 240,100" stroke-width="2.4"/></g></svg>`,

  async run(api) {
    await api.screen({ eyebrow: 'Practice', title: 'Four to warm up', body: '<p>Watch the digits, then answer whether the teal digit was one of them. You will be told how you did.</p>', button: 'Start practice' });
    const practice = shuffle(makeTrials(1, [2, 4])).slice(0, 4);
    await runTrials(api, practice, { feedback: true, p0: 0, p1: 0.08, label: 'Practice' });
    await api.screen({ eyebrow: 'Now for real', title: 'Fast and accurate', body: '<p>The lists will be one, two, four or six digits long, in a random order. Keep a thumb near each button.</p>', button: 'Start' });
    await api.countdown();
    const trials = await runTrials(api, makeTrials(), { p0: 0.08, p1: 1 });
    const s = summarize(trials);
    const fin = (v) => (Number.isFinite(v) ? v : null);
    return {
      metrics: { slope: fin(s.slope), intercept: fin(s.intercept), accuracy: (s.n - s.errors) / s.n },
      data: { ...s, trials: trials.map((t) => [t.s, t.y, t.rt, t.ok ? 1 : 0]) },
    };
  },

  report(run, runs) {
    const d = run.data;
    const slope = d.slope;
    const pts = [];
    for (const b of d.bySize) {
      if (Number.isFinite(b.yes)) pts.push({ x: b.s - 0.08, y: b.yes, color: C.teal, fill: C.teal });
      if (Number.isFinite(b.no)) pts.push({ x: b.s + 0.08, y: b.no, color: C.amber, fill: '#fff' });
    }
    const one = d.bySize.find((b) => b.s === 1)?.all;
    const lines = [];
    if (Number.isFinite(d.yesSlope)) lines.push({ slope: d.yesSlope, intercept: d.yesInt, color: C.teal, from: 1, to: 6 });
    if (Number.isFinite(d.noSlope)) lines.push({ slope: d.noSlope, intercept: d.noInt, color: C.amber, from: 1, to: 6 });
    const anchor = Number.isFinite(d.intercept) ? d.intercept + (Number.isFinite(slope) ? slope : 0) : one;
    if (Number.isFinite(anchor)) lines.push({ slope: S66.slope, intercept: anchor - S66.slope, color: C.faint, dash: true, from: 1, to: 6 });
    const figure = pts.length ? scatter({
      points: pts, lines, xTicks: SIZES, xMin: 0.6, xMax: 6.4, fmtY: (v) => `${Math.round(v)}`, xLabel: 'Digits held in mind', yLabel: 'ms',
      aria: `Median response time by list length. Slope ${perItem(slope)} per digit.`,
    }) : '';
    const legendHtml = `<div class="legend"><span><i style="background:${C.teal}"></i>Yes answers</span><span><i style="background:${C.amber}"></i>No answers</span><span><i style="background:${C.faint};opacity:.6"></i>Sternberg's slope, 38 ms</span></div>`;
    const sl = Number.isFinite(slope) ? slope : null;
    const verdict = sl == null ? 'There were not enough correct answers to fit a line.'
      : sl >= 25 && sl <= 55 ? `Each extra digit added about ${Math.round(sl)} ms to your answer, very close to the 38 ms Sternberg found in 1966. In his terms, you scanned your memory at roughly ${Math.round(1000 / sl)} digits a second.`
      : sl > 55 ? `Each extra digit added about ${Math.round(sl)} ms, a steeper line than Sternberg's 38 ms. Phones, tapping and short runs all add noise; a steep slope also appears when people rehearse the list or double-check before answering.`
      : sl >= 10 ? `Each extra digit added about ${Math.round(sl)} ms: the classic upward line, if shallower than Sternberg's 38 ms. With five trials per cell, a gap of this size is well within noise.`
      : `Your times barely rose with list length (${perItem(sl)} per digit). That is unusual for this task; it can happen in a short, noisy run, or if a few slow answers on the short lists flattened the line.`;
    let parallel = '';
    if (Number.isFinite(d.yesSlope) && Number.isFinite(d.noSlope) && sl != null && sl >= 10) {
      const gap = Math.abs(d.yesSlope - d.noSlope);
      parallel = gap < 20 ? ` Your yes and no lines ran roughly parallel (${Math.round(d.yesSlope)} and ${Math.round(d.noSlope)} ms per digit), the pattern Sternberg took as a sign of searching the whole list every time.`
        : d.noSlope > d.yesSlope ? ` Your no line (${Math.round(d.noSlope)} ms per digit) was steeper than your yes line (${Math.round(d.yesSlope)}), which a search that stops at the first match would predict, though with this few trials the difference may be chance.`
        : ` Your yes line (${Math.round(d.yesSlope)} ms per digit) was steeper than your no line (${Math.round(d.noSlope)}); with this few trials per point that is probably noise.`;
    }
    const prev = runs.filter((r) => r !== run && !r.practice && Number.isFinite(r.metrics?.slope));
    return {
      headline: sl == null ? '<div class="headline-num">n/a</div>' : `<div class="headline-num">${Math.round(sl)}<small>ms per extra digit</small></div>`,
      figure: figure + legendHtml,
      verdict: verdict + parallel,
      kv: [
        ['Time with one digit held', ms(one)],
        ['Time with six digits held', ms(d.bySize.find((b) => b.s === 6)?.all)],
        ['Base time (line at zero digits)', ms(d.intercept)],
        ['Correct on yes and no trials', `${Math.round((d.accYes || 0) * 100)}% and ${Math.round((d.accNo || 0) * 100)}%`],
        ...(prev.length ? [['Your average slope before', perItem(mean(prev.map((r) => r.metrics.slope)))]] : []),
      ],
      note: 'Your base time will be slower than Sternberg\'s 400 ms, because tapping a screen is slower than pulling a lever and phones add a little delay. The slope is what to compare, since those fixed delays cancel out of it.',
      showed: sl == null ? null : sl >= 15,
      summary: sl == null ? 'Not enough data' : `${Math.round(sl)} ms per extra digit`,
    };
  },
};
