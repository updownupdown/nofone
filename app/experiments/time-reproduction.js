import { h, Aborted } from '../kit.js';
import { mean, shuffle, fit } from '../stats.js';
import { scatter, C } from '../charts.js';

const DURS = [0.8, 1.5, 2.5, 4, 6]; // seconds
const REPS = 3;
const CAP = 20000; // a hold longer than this ends by itself

/** Shuffle so the same duration never comes twice in a row. */
function order() {
  for (let tries = 0; tries < 200; tries++) {
    const list = shuffle(DURS.flatMap((d) => Array(REPS).fill(d)));
    if (list.every((d, i) => i === 0 || d !== list[i - 1])) return list;
  }
  return shuffle(DURS.flatMap((d) => Array(REPS).fill(d)));
}

/** Resolves with how long the button (or the space bar) was held, in ms. Cleans up on abort. */
function measureHold(api, btn, onStart) {
  return new Promise((resolve, reject) => {
    let down = null, pid = null, viaKey = false, capTimer = null;
    const start = () => { down = performance.now(); onStart?.(); capTimer = setTimeout(() => finish(), CAP); };
    const finish = () => { if (down == null) return; const ms = Math.min(CAP, performance.now() - down); cleanup(); resolve(ms); };
    const onDown = (e) => {
      if (down != null) return;
      e.preventDefault(); pid = e.pointerId;
      try { btn.setPointerCapture(pid); } catch (err) { /* ignore */ }
      start();
    };
    const onUp = (e) => { if (down != null && !viaKey && (pid == null || e.pointerId === pid)) finish(); };
    const onKeyDown = (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (e.repeat || down != null) return; viaKey = true; start(); };
    const onKeyUp = (e) => { if ((e.key === ' ' || e.key === 'Enter') && viaKey) { e.preventDefault(); finish(); } };
    const noMenu = (e) => e.preventDefault();
    const onAbort = () => { cleanup(); reject(new Aborted()); };
    function cleanup() {
      clearTimeout(capTimer);
      btn.removeEventListener('pointerdown', onDown);
      btn.removeEventListener('pointerup', onUp);
      btn.removeEventListener('pointercancel', onUp);
      btn.removeEventListener('contextmenu', noMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      api.signal.removeEventListener('abort', onAbort);
    }
    if (api.signal.aborted) return reject(new Aborted());
    btn.addEventListener('pointerdown', onDown);
    btn.addEventListener('pointerup', onUp);
    btn.addEventListener('pointercancel', onUp);
    btn.addEventListener('contextmenu', noMenu);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    api.signal.addEventListener('abort', onAbort, { once: true });
  });
}

function trialScreen(api, eyebrow) {
  const label = h('div', { style: 'font-size:15px;color:var(--mute);text-align:center;min-height:22px', 'aria-live': 'polite' });
  const disc = h('div', { style: 'width:136px;height:136px;border-radius:50%;background:var(--teal);visibility:hidden' });
  const btn = h('button', {
    type: 'button', 'aria-label': 'Press and hold',
    style: 'width:176px;height:176px;border-radius:50%;margin:0 auto;border:2px solid var(--teal-m);background:var(--card);font-size:18px;font-weight:500;color:var(--ink2);touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;transition:background-color .12s,transform .12s,opacity .2s',
  }, 'Hold');
  const root = h('div', { class: 'screen', style: 'gap:8px;animation:none' },
    h('div', { class: 'eyebrow', style: 'text-align:center' }, eyebrow),
    h('div', { class: 'arena', style: 'min-height:200px' }, disc),
    label,
    h('div', { style: 'display:flex;justify-content:center;padding:8px 0 12px' }, btn));
  api.show(root);
  const setBtn = (state) => {
    btn.disabled = state === 'off';
    btn.style.opacity = state === 'off' ? '.35' : '1';
    btn.style.pointerEvents = state === 'off' ? 'none' : 'auto';
    btn.style.background = state === 'held' ? 'var(--teal-l)' : 'var(--card)';
    btn.style.borderColor = state === 'held' ? 'var(--teal)' : 'var(--teal-m)';
    btn.style.transform = state === 'held' ? 'scale(.96)' : 'none';
    btn.textContent = state === 'held' ? 'Let go when it feels the same' : state === 'off' ? 'Wait' : 'Hold';
    btn.style.fontSize = state === 'held' ? '14px' : '18px';
  };
  return { label, disc, btn, setBtn, eyebrow: root.firstElementChild };
}

/** One trial: show the disc for `dur` seconds, then measure the hold. Returns {d, s, r} in s, ms, ms. */
async function trial(api, ui, dur) {
  for (let attempt = 0; ; attempt++) {
    ui.setBtn('off');
    ui.label.textContent = 'Watch';
    await api.wait(700 + Math.random() * 500);
    ui.disc.style.visibility = 'visible';
    const t0 = await api.frame();
    await api.wait(Math.max(0, dur * 1000 - 12));
    ui.disc.style.visibility = 'hidden';
    const t1 = await api.frame();
    await api.wait(550);
    ui.label.textContent = 'Now press and hold for the same length of time';
    ui.setBtn('on');
    const r = await measureHold(api, ui.btn, () => ui.setBtn('held'));
    ui.setBtn('off');
    if (r < 120 && attempt < 2) {
      ui.label.textContent = 'That was just a tap. Here is the same one again.';
      await api.wait(1300);
      continue;
    }
    ui.label.textContent = '';
    await api.wait(450);
    return { d: dur, s: Math.round(t1 - t0), r: Math.round(r) };
  }
}

export function scoreTrials(trials) {
  const x = trials.map((t) => t.s / 1000), y = trials.map((t) => t.r / 1000);
  const f = fit(x, y);
  const by = DURS.map((d) => {
    const ts = trials.filter((t) => t.d === d);
    const s = mean(ts.map((t) => t.s)) / 1000, r = mean(ts.map((t) => t.r)) / 1000;
    return { d, s, r, ratio: r / s, n: ts.length };
  }).filter((b) => b.n);
  const mae = mean(trials.map((t) => Math.abs(t.r - t.s) / t.s));
  let ip = null;
  if (f.slope < 0.97 && f.slope > -0.5) { const v = f.intercept / (1 - f.slope); if (v > 0.3 && v < 10) ip = v; }
  return { slope: f.slope, intercept: f.intercept, r: f.r, by, mae, ip };
}

const pctTxt = (ratio) => { const p = Math.round((ratio - 1) * 100); return `${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p)}%`; };
const sec = (v) => `${v < 10 ? v.toFixed(1) : Math.round(v)} s`;

export default {
  id: 'time-reproduction',
  title: 'Vierordt’s law',
  category: 'self',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Watch a disc for a moment, then hold a button for just as long. Simple, until you look at the pattern.',
  intro: `<p>A teal disc will appear for a little while, anywhere from under a second to several seconds. When it disappears, <b>press and hold</b> the big button for <b>the same length of time</b>, then let go.</p>
    <p>Please <b>don't count</b>, tap or hum along. Just get a feel for how long it lasted. If you notice yourself counting, try silently repeating a word like "the" instead.</p>
    <p style="font-size:14px;color:var(--mute)">Two practice trials, then 15 for real. On a keyboard you can hold the space bar.</p>`,
  finding: {
    summary: `<p>In 1868 the German physiologist Karl von Vierordt published <i>Der Zeitsinn nach Versuchen</i>, one of the first experimental studies of how we sense time. He measured how accurately people could reproduce intervals of different lengths.</p>
      <p>The striking pattern: <b>short intervals were reproduced too long and long ones too short</b>, as if every judgement were pulled toward the middle of the range. Somewhere in between lies an <b>indifference point</b> where reproductions are about right. This is now called <b>Vierordt's law</b>, or the central tendency effect.</p>
      <p>The pull toward the middle is not special to time. It turns up when people judge distances, weights, angles and loudness, and it is one of the clearest windows on how the brain mixes what it senses with what it has come to expect.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The central tendency effect is one of the most reliable patterns in timing research, reviewed in depth by Hélène Lejeune and John Wearden in 2009 and found in reproduction tasks again and again since.</p>
      <p>What has changed is the explanation. The indifference point is not a fixed constant: it moves with the range of durations being tested. In 2010 Mehrdad Jazayeri and Michael Shadlen showed that the same interval is reproduced differently depending on whether it sits among shorter or longer ones, and that a <b>Bayesian observer</b>, one that blends a noisy measurement with the average of recently experienced durations, explains the pattern well. The noisier your sense of an interval, the more you lean on that average.</p>
      <p>Stefan Glasauer and Zhuanghua Shi have argued that the protocol matters too: the effect is strongest when short and long durations are randomly mixed, as they are here, and that much of it may come from each judgement being pulled toward the one before.</p>`,
  },
  sources: [
    { text: 'Lejeune, H., & Wearden, J. H. (2009). Vierordt’s The Experimental Study of the Time Sense (1868) and its legacy. European Journal of Cognitive Psychology, 21(6), 941–960.', url: 'https://doi.org/10.1080/09541440802453006' },
    { text: 'Jazayeri, M., & Shadlen, M. N. (2010). Temporal context calibrates interval timing. Nature Neuroscience, 13(8), 1020–1026.', url: 'https://doi.org/10.1038/nn.2590' },
    { text: 'Glasauer, S., & Shi, Z. (2021). The origin of Vierordt’s law: The experimental protocol matters. PsyCh Journal, 10(5), 732–741.', url: 'https://doi.org/10.1002/pchj.464' },
  ],
  metric: {
    key: 'slope', label: 'Timing slope', short: 'Time', unit: '1.00 means no pull toward the middle', better: 'up',
    fmt: (v) => v.toFixed(2), ref: 1,
    note: 'The slope of the line through your reproductions. 1.00 would mean long and short intervals were stretched equally; most people land below 1 because judgements drift toward the middle of the range. In Bayesian accounts, anything that makes your sense of time noisier, such as distraction, should flatten it further.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><circle cx="86" cy="75" r="30" fill="currentColor"/><circle cx="86" cy="75" r="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 7" opacity=".45"/><g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M170 30 V122 H284" stroke-width="1.5" opacity=".4"/><path d="M174 118 L280 34" stroke-width="1.5" stroke-dasharray="4 5" opacity=".55"/><path d="M174 100 L280 52" stroke-width="2.5"/></g><g fill="currentColor">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${186 + i * 22}" cy="${(94.6 - i * 22 * 0.453 + (i % 2 ? 3 : -2)).toFixed(1)}" r="3.6"/>`).join('')}</g></svg>`,

  async run(api) {
    await api.screen({ eyebrow: 'Practice', title: 'Two to get the feel', body: '<p>Watch the disc, then press and hold the button for as long as it was showing. There is no score for these.</p>', button: 'Start practice' });
    let ui = trialScreen(api, 'Practice');
    for (const d of [1.2, 3.2]) await trial(api, ui, d);
    api.progress(0.12);
    await api.screen({ eyebrow: 'Now for real', title: '15 intervals, mixed up', body: '<p>Same again. Some will be short and some long, in random order. Remember: no counting, just a feel for the length.</p>', button: 'Start' });
    const list = order();
    ui = trialScreen(api, '');
    const trials = [];
    for (let i = 0; i < list.length; i++) {
      ui.eyebrow.textContent = `${i + 1} of ${list.length}`;
      trials.push(await trial(api, ui, list[i]));
      api.progress(0.12 + ((i + 1) / list.length) * 0.88);
    }
    const s = scoreTrials(trials);
    const ratioAt = (d) => s.by.find((b) => b.d === d)?.ratio ?? NaN;
    return {
      metrics: { slope: s.slope, mae: s.mae, indifference: s.ip, shortRatio: ratioAt(0.8), longRatio: ratioAt(6) },
      data: { trials },
    };
  },

  report(run) {
    const trials = run.data.trials;
    const s = scoreTrials(trials);
    const short = s.by[0], long = s.by[s.by.length - 1];
    const slope = s.slope;
    const maxY = Math.max(7, ...trials.map((t) => t.r / 1000)) * 1.02;
    const figure = scatter({
      points: [
        ...trials.map((t) => ({ x: t.s / 1000, y: t.r / 1000, r: 3, color: C.tealM })),
        ...s.by.map((b) => ({ x: b.s, y: b.r, r: 5, fill: C.ink, color: C.ink })),
      ],
      line: isFinite(slope) ? { slope, intercept: s.intercept, color: C.teal, from: 0.5, to: 6.5 } : null,
      lines: [{ slope: 1, intercept: 0, color: C.faint, dash: true, from: 0.3, to: 6.5 }],
      xTicks: DURS, fmtX: (v) => `${v}`, fmtY: (v) => `${v}`, xMin: 0.3, xMax: 6.5, yMin: 0, yMax: maxY,
      xLabel: 'Shown (seconds)', yLabel: 'You held (s)', h: 220,
      aria: `Reproduced against shown duration. ${s.by.map((b) => `${b.d} s shown, ${b.r.toFixed(2)} s held`).join('; ')}. Slope ${slope.toFixed(2)}.`,
    });
    const pulled = short.ratio - long.ratio;
    const showed = slope < 0.95 && pulled > 0.1;
    let verdict;
    if (showed && short.ratio > 1.03 && long.ratio < 0.97) {
      verdict = `A textbook Vierordt pattern. You stretched the shortest interval (${sec(short.s)} became ${sec(short.r)}, ${pctTxt(short.ratio)}) and shrank the longest (${sec(long.s)} became ${sec(long.r)}, ${pctTxt(long.ratio)}).${s.ip ? ` Your judgements crossed the true line at about ${sec(s.ip)}, your indifference point.` : ''}`;
    } else if (showed) {
      verdict = `Your timing was pulled toward the middle: relative to the true length, the short intervals came out ${Math.round(pulled * 100)} percentage points longer than the long ones (${pctTxt(short.ratio)} at ${sec(short.s)}, ${pctTxt(long.ratio)} at ${sec(long.s)}). On top of that pull you ${short.ratio > 1 && long.ratio > 1 ? 'held everything a little too long' : 'held everything a little too briefly'}, which is common too.`;
    } else if (Math.abs(slope - 1) < 0.08 && s.mae < 0.2) {
      verdict = `Your reproductions tracked the true durations closely, with little pull toward the middle (slope ${slope.toFixed(2)}). That is less common: most people flatten the line, especially when short and long intervals are mixed at random.`;
    } else {
      verdict = `Your timing line has a slope of ${slope.toFixed(2)}, without the classic pattern of stretched short intervals and shrunken long ones (${pctTxt(short.ratio)} at ${sec(short.s)}, ${pctTxt(long.ratio)} at ${sec(long.s)}). Fifteen trials leave room for a few lapses to tilt the line, so a repeat is worth it.`;
    }
    return {
      headline: `<div class="headline-num">${slope.toFixed(2)}<small>slope of your timing line, where 1 is perfect</small></div>`,
      figure: `${figure}<div class="legend"><span><i style="background:${C.faint}"></i>perfect timing</span><span><i style="background:${C.teal}"></i>your line</span><span><i style="background:${C.ink}"></i>your average</span></div>`,
      verdict: `${verdict} A pull toward the middle is what Vierordt saw, and what most people show.`,
      kv: [
        ...s.by.map((b) => [`${b.d} s shown`, `${b.r.toFixed(2)} s held (${pctTxt(b.ratio)})`]),
        ...(s.ip ? [['Indifference point', sec(s.ip)]] : []),
        ['Average error', `${Math.round(s.mae * 100)}%`],
      ],
      note: 'The disc times are measured from the screen itself, so small delays in your phone are accounted for. Fifteen trials is a small sample: a single lapse of attention can tilt the line, so the pattern across a few runs tells you more than one.',
      showed,
      summary: `Slope ${slope.toFixed(2)}: ${pctTxt(short.ratio)} at ${short.d} s, ${pctTxt(long.ratio)} at ${long.d} s`,
    };
  },
};
