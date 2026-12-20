import { h, Aborted } from '../kit.js';
import { median, mean, shuffle, pick } from '../stats.js';
import { profile, legend, C } from '../charts.js';

const LETTERS = 'ACDEFHJKLMNPRTUVWXY'.split(''); // no I, O, Q, S, Z, B, G: too easily mistaken for digits
const DIGITS = ['2', '3', '4', '5', '6', '7', '8', '9'];
const LAGS = [1, 2, 3, 5, 7, 8];
const TARGET_MS = 100;

/** Median time between animation frames, to lock each item to a whole number of refreshes. */
function framePeriod(signal) {
  return new Promise((res, rej) => {
    const ts = []; let id;
    const onAbort = () => { cancelAnimationFrame(id); rej(new Aborted()); };
    if (signal.aborted) return onAbort();
    signal.addEventListener('abort', onAbort, { once: true });
    const step = (t) => {
      ts.push(t);
      if (ts.length < 31) { id = requestAnimationFrame(step); return; }
      signal.removeEventListener('abort', onAbort);
      const d = ts.slice(1).map((x, i) => x - ts[i]).filter((x) => x > 2 && x < 60);
      res(d.length ? median(d) : 1000 / 60);
    };
    id = requestAnimationFrame(step);
  });
}

/**
 * Show items one after another in el, each for one SOA, timed off the display refresh.
 * Resolves with the measured onset of every item (ms). Dropped frames are caught up rather than
 * stretching the rest of the stream, so lags stay close to their nominal times.
 */
function playStream(signal, el, items, soa, period) {
  return new Promise((res, rej) => {
    let id, start = null, shown = -1;
    const on = new Array(items.length).fill(null);
    const onAbort = () => { cancelAnimationFrame(id); el.textContent = ''; rej(new Aborted()); };
    if (signal.aborted) return onAbort();
    signal.addEventListener('abort', onAbort, { once: true });
    const step = (t) => {
      if (start == null) start = t;
      const k = Math.floor((t - start + period / 2) / soa);
      if (k !== shown) {
        shown = k;
        if (k >= items.length) {
          el.textContent = '';
          signal.removeEventListener('abort', onAbort);
          return res(on);
        }
        el.textContent = items[k].ch;
        el.style.color = items[k].col;
        on[k] = t;
      }
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
  });
}

/** One stream: letters with a teal digit (T1) and, lag items later, a black digit (T2). */
function makeStream(lag) {
  const pre = 6 + Math.floor(Math.random() * 5); // T1 at position 7 to 11
  const post = 3 + Math.floor(Math.random() * 2); // at least three letters after T2, to mask it
  const len = pre + 1 + lag + post;
  const t1 = pick(DIGITS), t2 = pick(DIGITS.filter((d) => d !== t1));
  const items = [];
  let last = '';
  for (let i = 0; i < len; i++) {
    let ch; do { ch = pick(LETTERS); } while (ch === last);
    last = ch;
    items.push({ ch, col: C.ink });
  }
  items[pre] = { ch: t1, col: C.teal };
  items[pre + lag] = { ch: t2, col: C.ink };
  return { lag, items, p1: pre, p2: pre + lag, t1, t2 };
}

async function runStream(api, s, soa, period, label) {
  const ch = h('div', { style: 'font-size:72px;font-weight:500;line-height:1;height:80px;min-width:80px;display:grid;place-items:center;font-variant-numeric:tabular-nums' }, '+');
  ch.style.color = 'var(--ink2)';
  api.show(h('div', { class: 'screen', style: 'gap:8px;animation:none' }, h('div', { class: 'eyebrow', style: 'text-align:center' }, label), h('div', { class: 'arena' }, ch)));
  await api.wait(700);
  ch.textContent = '';
  await api.wait(150);
  const on = await playStream(api.signal, ch, s.items, soa, period);
  const ask = (title, body) => api.choose({ eyebrow: label, title, body, options: DIGITS.map((d) => ({ label: d, value: d })), columns: 4 });
  const a1 = await ask('Which digit was teal?', '<p>If you are not sure, guess.</p>');
  const a2 = await ask('And the black digit?', '<p>It came after the teal one. If you missed it, guess.</p>');
  const gap = on[s.p2] != null && on[s.p1] != null ? on[s.p2] - on[s.p1] : null;
  const diffs = on.slice(1).map((t, i) => (t != null && on[i] != null ? t - on[i] : null)).filter((x) => x != null);
  // If a dropped frame skipped either digit entirely, the stream cannot be scored.
  const valid = on[s.p1] != null && on[s.p2] != null;
  return { valid, lag: s.lag, t1: a1 === s.t1 ? 1 : 0, t2: a2 === s.t2 ? 1 : 0, gap: gap == null ? null : Math.round(gap), soa: diffs.length ? median(diffs) : null, a1, a2, s1: s.t1, s2: s.t2 };
}

/** T2 accuracy given T1 correct, for a set of lags pooled. */
function condAcc(trials, lags) {
  const a = trials.filter((t) => t.valid && lags.includes(t.lag) && t.t1);
  return a.length ? a.filter((t) => t.t2).length / a.length : null;
}

export default {
  id: 'attentional-blink',
  title: 'The attentional blink',
  category: 'attention',
  minutes: 4,
  blind: false,
  oneShot: false,
  hook: 'Letters flash past ten a second. Catch the two digits hidden among them.',
  intro: `<p>A rapid stream of black letters will flash in the middle of the screen, about ten a second. Somewhere in it is a <b>teal digit</b>, and a little later a <b>black digit</b>.</p>
    <p>After each stream, say which two digits you saw. Guess if you are not sure. Keep your eyes on the centre the whole time.</p>
    <p style="font-size:14px;color:var(--mute)">30 streams after three practice ones, each about two seconds long. Turn your screen brightness up and avoid low-power mode, which can make the stream stutter.</p>`,
  finding: {
    summary: `<p>In 1992 Jane Raymond, Kimron Shapiro and Karen Arnell showed people a stream of letters at about eleven per second. Observers had to name a white letter in the stream and then say whether a black X appeared somewhere after it. If the X came within roughly half a second of the white letter, people often missed it entirely, even though they caught it easily when they had not been asked to look for the first target.</p>
      <p>They called this gap the <b>attentional blink</b>: for a few hundred milliseconds after attention latches onto one thing, a second thing struggles to reach awareness. The dip usually spans about 200 to 500 ms after the first target. Curiously, a second target that arrives <b>immediately</b> after the first is often caught, a pattern known as lag-1 sparing, as if the two slip through the same attentional window together.</p>
      <p>The blink became a key tool for studying the limits of conscious perception: how the brain turns a fleeting image into something you can report, and why it can only do so for one thing at a time.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The blink has been reproduced in hundreds of studies, with letters, digits, words, pictures and even sounds, and Dux and Marois's 2009 review treats it as a firmly established phenomenon. What remains debated is why it happens, with theories ranging from a bottleneck in consolidating items into memory to an overzealous control system that shuts the gate after the first target.</p>
      <p>Two nuances matter for you. Lag-1 sparing is common but not universal, and it depends on how similar the two targets are. And people differ: a minority of so-called non-blinkers show little or no dip at all, and the blink tends to be smaller when people are relaxed or distracted rather than straining to concentrate.</p>`,
  },
  sources: [
    { text: 'Raymond, J. E., Shapiro, K. L., & Arnell, K. M. (1992). Temporary suppression of visual processing in an RSVP task: An attentional blink? Journal of Experimental Psychology: Human Perception and Performance, 18(3), 849–860.', url: 'https://doi.org/10.1037/0096-1523.18.3.849' },
    { text: 'Dux, P. E., & Marois, R. (2009). The attentional blink: A review of data and theory. Attention, Perception, & Psychophysics, 71(8), 1683–1700.', url: 'https://doi.org/10.3758/APP.71.8.1683' },
    { text: 'Martens, S., & Wyble, B. (2010). The attentional blink: Past, present, and future of a blind spot in perceptual awareness. Neuroscience & Biobehavioral Reviews, 34(6), 947–957.', url: 'https://doi.org/10.1016/j.neubiorev.2009.12.005' },
  ],
  metric: {
    key: 'depth', label: 'Blink depth', short: 'Blink', unit: 'percentage points lost at lags 2 to 3', better: null,
    fmt: (v) => `${Math.round(v)} pts`, ref: 0,
    note: 'How much worse you caught the second digit 200 to 300 ms after the first, compared with 700 to 800 ms after. Zero means no blink. With only ten streams on each side, a run can swing by 20 points, so watch the trend.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g font-family="Outfit" font-weight="500" font-size="26" text-anchor="middle" fill="currentColor"><text x="30" y="84" opacity=".22">K</text><text x="62" y="84" opacity=".3">R</text><text x="94" y="84" opacity=".4">D</text><text x="128" y="84">7</text><text x="160" y="84" opacity=".4">M</text><text x="192" y="84" opacity=".14">3</text><text x="224" y="84" opacity=".4">T</text><text x="256" y="84" opacity=".3">H</text><text x="288" y="84" opacity=".22">V</text></g><path d="M100 114 Q160 134 252 114" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".4"/><path d="M146 114 Q192 140 238 114" fill="currentColor" opacity=".1"/><line x1="128" y1="96" x2="128" y2="108" stroke="currentColor" stroke-width="1.4"/></svg>`,

  async run(api) {
    api.show(h('div', { class: 'screen', style: 'align-items:center;justify-content:center' }, h('div', { class: 'eyebrow' }, 'Checking your screen')));
    const period = await framePeriod(api.signal);
    const per = Math.max(1, Math.round(TARGET_MS / period));
    const soa = per * period;
    const hz = Math.round(1000 / period);

    await api.screen({
      eyebrow: 'Practice', title: 'Three to get the feel',
      body: `<p>Your screen refreshes about ${hz} times a second, so each letter will stay up for ${per} refresh${per === 1 ? '' : 'es'}, about ${Math.round(soa)} ms.</p><p>Watch for the teal digit, then the black one. You will see the answers after each practice stream.</p>`,
      button: 'Start practice',
    });
    for (const [i, lag] of [7, 3, 1].entries()) {
      const r = await runStream(api, makeStream(lag), soa, period, `Practice ${i + 1} of 3`);
      await api.screen({
        eyebrow: `Practice ${i + 1} of 3`, title: r.t1 && r.t2 ? 'Both right' : r.t1 || r.t2 ? 'One of two' : 'Not this time',
        body: `<p>The teal digit was <b>${r.s1}</b> and the black digit was <b>${r.s2}</b>. You said ${r.a1} and ${r.a2}.</p>${i === 2 ? '<p>Some streams will feel impossible. That is normal: just guess and move on.</p>' : ''}`,
        button: i === 2 ? 'On to the real thing' : 'Next',
      });
      api.progress(0.02 + (i + 1) * 0.03);
    }

    const plan = shuffle(LAGS.flatMap((lag) => Array(5).fill(lag)));
    const trials = [];
    for (let i = 0; i < plan.length; i++) {
      const r = await runStream(api, makeStream(plan[i]), soa, period, `Stream ${i + 1} of ${plan.length}`);
      trials.push({ valid: r.valid, lag: r.lag, t1: r.t1, t2: r.t2, gap: r.gap, soa: r.soa });
      api.progress(0.11 + ((i + 1) / plan.length) * 0.89);
      if (i === 14) await api.screen({ eyebrow: 'Halfway', title: 'Take a breath', body: '<p>Fifteen streams to go. Blink, look away for a moment, then carry on.</p>', button: 'Continue' });
    }

    const byLag = LAGS.map((lag) => condAcc(trials, [lag]));
    const early = condAcc(trials, [2, 3]), late = condAcc(trials, [7, 8]);
    const depth = early != null && late != null ? (late - early) * 100 : null;
    const soas = trials.map((t) => t.soa).filter((x) => x != null);
    const lagMs = LAGS.map((lag) => { const g = trials.filter((t) => t.lag === lag && t.gap != null).map((t) => t.gap); return g.length ? Math.round(mean(g)) : null; });
    return {
      metrics: { depth, t1: mean(trials.map((t) => t.t1)) },
      data: {
        lags: LAGS, byLag, lagMs, early, late,
        t1ByLag: LAGS.map((lag) => { const a = trials.filter((t) => t.valid && t.lag === lag); return a.length ? mean(a.map((t) => t.t1)) : null; }),
        n1: LAGS.map((lag) => trials.filter((t) => t.valid && t.lag === lag && t.t1).length),
        skipped: trials.filter((t) => !t.valid).length,
        t1Acc: mean(trials.map((t) => t.t1)), n: trials.length,
        hz, per, soaTarget: Math.round(soa), soaMeasured: soas.length ? Math.round(median(soas) * 10) / 10 : null,
      },
      cond: `${Math.round(soa)} ms per item`,
    };
  },

  report(run, runs) {
    const d = run.data, m = run.metrics;
    const depth = Math.round(m.depth ?? 0);
    const xs = [1, 2, 3, 4, 5, 6, 7, 8];
    const at = (arr) => xs.map((x) => { const i = d.lags.indexOf(x); return i >= 0 ? arr[i] ?? null : null; });
    const soa = d.soaMeasured || d.soaTarget || 100;
    const figure = profile({
      xs, series: [{ values: at(d.byLag), color: C.teal }, { values: at(d.t1ByLag), color: C.faint, dash: true }],
      fmtX: (x) => (d.lags.includes(x) ? `${x}` : ''), yLabel: '',
      aria: `Second digit caught, given the first was right, by lag: ${d.lags.map((l, i) => `lag ${l} ${d.byLag[i] == null ? 'no data' : `${Math.round(d.byLag[i] * 100)}%`}`).join(', ')}`,
    }) + `<div style="font-size:12px;color:var(--mute);text-align:center;margin-top:-2px">Items between the digits (lag). One item is about ${Math.round(soa)} ms.</div>`
      + legend([{ label: 'Black digit caught, when teal was right', color: C.teal }, { label: 'Teal digit caught', color: C.faint, dash: true }]);
    const pc = (v) => (v == null ? 'n/a' : `${Math.round(v * 100)}%`);
    const lag1 = d.byLag[0];
    const sparing = lag1 != null && d.early != null && lag1 > d.early + 0.15;
    const showed = d.early == null || d.late == null ? null : depth >= 15;
    let verdict;
    if (d.early == null || d.late == null) verdict = 'You rarely caught the teal digit, so there was too little data to trace the second digit across lags. Try again with the brightness up, keeping your eyes fixed on the centre.';
    else if (depth >= 30) verdict = `A deep blink. You caught the black digit ${pc(d.late)} of the time when it came 700 to 800 ms after the teal one, but only ${pc(d.early)} at 200 to 300 ms. Your attention was still busy with the first digit when the second arrived, just as in Raymond's volunteers.`;
    else if (depth >= 15) verdict = `A clear blink: ${pc(d.early)} of black digits caught at 200 to 300 ms after the teal one, against ${pc(d.late)} at 700 to 800 ms. That dip is the classic attentional blink.`;
    else if (depth > 5) verdict = `A shallow dip, if any: ${pc(d.early)} caught at 200 to 300 ms against ${pc(d.late)} later on. With only ten streams on each side, this could be a small blink or noise.`;
    else if (depth <= -15) verdict = `No blink this time: you actually caught more black digits at 200 to 300 ms (${pc(d.early)}) than at 700 to 800 ms (${pc(d.late)}). With only ten streams on each side, a reversal like this is almost certainly chance.`;
    else verdict = `No blink showed this time: you caught the black digit about as often at 200 to 300 ms (${pc(d.early)}) as at 700 to 800 ms (${pc(d.late)}). Some people are genuine non-blinkers, but with so few streams this may just be a lucky run.`;
    if (d.early != null && lag1 != null) verdict += sparing ? ` You also showed lag-1 sparing: a digit right after the teal one was caught ${pc(lag1)} of the time.` : '';
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.depth != null);
    const skip = d.skipped ? ` ${d.skipped} stream${d.skipped === 1 ? ' was' : 's were'} left out because the phone skipped a frame showing a digit.` : '';
    const timing = d.soaMeasured ? `Each item was set to ${d.per} refresh${d.per === 1 ? '' : 'es'} of your ${d.hz} Hz screen (${d.soaTarget} ms); measured, the median was ${d.soaMeasured} ms.` : '';
    return {
      headline: `<div class="headline-num">${depth}<small>points lost at 200 to 300 ms</small></div>`,
      figure,
      verdict,
      kv: [
        ...d.lags.map((l, i) => [`Lag ${l}${d.lagMs?.[i] ? ` (${d.lagMs[i]} ms)` : ''}`, d.byLag[i] == null ? 'n/a' : d.n1?.[i] ? `${Math.round(d.byLag[i] * d.n1[i])} of ${d.n1[i]}` : pc(d.byLag[i])]),
        ['Teal digit right', pc(d.t1Acc)],
        ...(prev.length ? [['Your average depth before', `${Math.round(mean(prev.map((r) => r.metrics.depth)))} pts`]] : []),
      ],
      note: `${timing}${skip} Phones cannot match a lab display: an item can only last a whole number of refreshes, and an occasional dropped frame stretches one. The original used about 90 ms per item, close to this. Chance on the digit questions is one in eight, so even a total miss scores about 12%.`,
      showed,
      summary: d.early == null || d.late == null ? 'Too few teal digits caught to score' : `${pc(d.early)} at lags 2 to 3, ${pc(d.late)} at lags 7 to 8`,
    };
  },
};
