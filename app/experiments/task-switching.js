import { h } from '../kit.js';
import { median, mean, cleanRTs, shuffle } from '../stats.js';
import { bars, C } from '../charts.js';

const ms = (v) => (Number.isFinite(v) ? `${Math.round(v)} ms` : 'n/a');
const pctTxt = (v) => (Number.isFinite(v) ? `${Math.round(v * 100)}%` : 'n/a');

// The characters of Rogers and Monsell (1995): even and odd digits, vowels and consonants.
const ODD = ['3', '5', '7', '9'], EVEN = ['2', '4', '6', '8'];
const VOWELS = ['A', 'E', 'I', 'U'], CONS = ['G', 'K', 'M', 'R'];
// Clockwise around the grid: top left, top right, bottom right, bottom left. Top row is the number task.
const TASK_AT = ['num', 'num', 'let', 'let'];
const GAPS = { short: 200, long: 1000 };
const PER_BLOCK = 48;

const answerFor = (task, digit, letter) => (task === 'num' ? (ODD.includes(digit) ? 'L' : 'R') : (VOWELS.includes(letter) ? 'L' : 'R'));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** A sequence of trials moving clockwise, half congruent (both characters call for the same button). */
function makeBlock(n) {
  const start = Math.floor(Math.random() * 4);
  const cong = shuffle(Array.from({ length: n }, (_, i) => i % 2 === 0));
  const out = [];
  let prevStim = '';
  for (let i = 0; i < n; i++) {
    const pos = (start + i) % 4, task = TASK_AT[pos];
    let digit, letter, stim;
    do {
      const relLeft = Math.random() < 0.5;
      if (task === 'num') {
        digit = pick(relLeft ? ODD : EVEN);
        letter = pick((cong[i] ? relLeft : !relLeft) ? VOWELS : CONS);
      } else {
        letter = pick(relLeft ? VOWELS : CONS);
        digit = pick((cong[i] ? relLeft : !relLeft) ? ODD : EVEN);
      }
      stim = Math.random() < 0.5 ? digit + letter : letter + digit;
    } while (stim === prevStim);
    prevStim = stim;
    const prevTask = i ? TASK_AT[(start + i - 1) % 4] : null;
    out.push({ pos, task, stim, ans: answerFor(task, digit, letter), cong: cong[i], kind: i === 0 ? 'first' : prevTask === task ? 'repeat' : 'switch' });
  }
  return out;
}

function buildScreen(label) {
  const cells = [0, 1, 2, 3].map(() => h('div', { style: 'display:grid;place-items:center;font-size:44px;font-weight:500;letter-spacing:.06em;color:var(--ink);font-variant-numeric:tabular-nums' }));
  // Grid order on screen: TL TR / BL BR, while positions run clockwise TL TR BR BL.
  const order = [0, 1, 3, 2];
  const grid = h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;width:min(100%,340px);aspect-ratio:1.15;border-radius:16px;overflow:hidden;border:1px solid var(--line)' },
    order.map((p, k) => {
      const top = k < 2;
      const c = cells[p];
      c.style.background = top ? 'var(--teal-l)' : '#F4EFE6';
      c.style.borderRight = k % 2 === 0 ? '1px solid var(--line)' : '';
      c.style.borderBottom = top ? '2px solid #CBD3CF' : '';
      return c;
    }));
  const tag = (t, sub, color) => h('div', { style: `font-size:14px;color:${color};text-align:center;font-weight:500` }, t, h('span', { style: 'color:var(--mute);font-weight:400' }, ` · ${sub}`));
  const arena = h('div', { class: 'arena', style: 'min-height:300px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px' },
    tag('Top row: the number', 'odd or even?', 'var(--teal-d)'), grid, tag('Bottom row: the letter', 'vowel or consonant?', '#7A5310'));
  const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const btn = (v, a, b) => h('button', { type: 'button', 'data-v': v, 'aria-label': `${a} or ${b}`, style: 'height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px' },
    h('span', { style: 'font-size:19px;font-weight:600;color:var(--teal-d)' }, a), h('span', { style: 'font-size:15px;color:#7A5310' }, b));
  const resp = h('div', { class: 'resp', style: '--n:2' }, btn('L', 'Odd', 'Vowel'), btn('R', 'Even', 'Consonant'));
  const root = h('div', { class: 'screen', style: 'gap:8px;animation:none' }, label && h('div', { class: 'eyebrow', style: 'text-align:center' }, label), arena, fb, resp);
  return { root, cells, fb, resp };
}

async function runBlock(api, trials, { gap, feedback = false, p0 = 0, p1 = 1, label = '' }) {
  const ui = buildScreen(label);
  api.show(ui.root);
  const keys = { f: 'L', j: 'R', arrowleft: 'L', arrowright: 'R' };
  const out = [];
  await api.wait(600);
  for (let i = 0; i < trials.length; i++) {
    const t = trials[i];
    ui.cells.forEach((c) => { c.textContent = ''; });
    ui.cells[t.pos].textContent = t.stim;
    const t0 = await api.frame();
    const { v, rt } = await api.respond(ui.resp, { t0, timeout: 5000, keys });
    const ok = v === t.ans;
    out.push({ k: t.kind[0], task: t.task[0], c: t.cong ? 1 : 0, gap, rt: Math.round(rt), ok });
    ui.cells[t.pos].textContent = '';
    if (!ok) {
      ui.fb.className = 'feedback bad';
      ui.fb.textContent = v == null ? 'Too slow' : t.task === 'num' ? `Top row: ${ODD.some((d) => t.stim.includes(d)) ? 'odd' : 'even'} number` : `Bottom row: ${VOWELS.some((d) => t.stim.includes(d)) ? 'vowel' : 'consonant'}`;
      await api.wait(900);
      ui.fb.textContent = '';
    } else if (feedback) {
      ui.fb.className = 'feedback ok'; ui.fb.textContent = 'Yes';
      await api.wait(250);
      ui.fb.textContent = '';
    }
    api.progress(p0 + ((i + 1) / trials.length) * (p1 - p0));
    await api.wait(gap);
  }
  return out;
}

/** Switch and repeat trials, leaving out each block's first trial, errors and trials straight after an error. */
function summarize(trials, gap) {
  const rows = trials.filter((t) => gap == null || t.gap === gap);
  // A block's first trial has kind 'f', so rows[i - 1] is always from the same block when used.
  const usable = rows.filter((t, i) => t.k !== 'f' && t.ok && rows[i - 1]?.ok);
  const rt = (k) => median(cleanRTs(usable.filter((t) => t.k === k).map((t) => t.rt), 200, 5000));
  const err = (k) => { const a = rows.filter((t) => t.k === k); return a.length ? a.filter((t) => !t.ok).length / a.length : NaN; };
  const crt = (c) => median(cleanRTs(usable.filter((t) => t.c === c).map((t) => t.rt), 200, 5000));
  return { rep: rt('r'), sw: rt('s'), errRep: err('r'), errSw: err('s'), con: crt(1), inc: crt(0) };
}
const diff = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? a - b : null);

export default {
  id: 'task-switching',
  title: 'Task switching',
  category: 'attention',
  minutes: 4,
  blind: false,
  oneShot: false,
  hook: 'A number and a letter, and two questions that take turns. Switching between them has a price.',
  intro: `<p>A pair like <b>7G</b> appears in one square of a grid. Where it appears tells you what to judge:</p>
    <p><b style="color:var(--teal-d)">Top row:</b> is the <b>number</b> odd or even?<br><b style="color:#7A5310">Bottom row:</b> is the <b>letter</b> a vowel or a consonant?</p>
    <p>The left button means odd or vowel, the right button means even or consonant. The pair moves clockwise around the grid, so you do two number judgements, then two letter judgements, and so on. Go as fast as you can without mistakes.</p>
    <p style="font-size:14px;color:var(--mute)">Two blocks of 48 after a short practice: one with almost no pause between pairs, one with a one-second pause. On a keyboard, F and J work too.</p>`,
  finding: {
    summary: `<p>In 1927 Arthur Jersild timed students working down lists of numbers, either doing the same sum throughout (adding 6 to every number) or alternating between two (add 6, subtract 3). Alternating was markedly slower, even though each step was just as easy. That extra time became known as the <b>switch cost</b>.</p>
      <p>In 1995 Robert Rogers and Stephen Monsell refined the method with the grid you just used. Pairs like 7G moved clockwise around a 2 by 2 grid, and the row told people which task to do, so tasks changed predictably every second trial. Comparing the first trial of each pair of trials (a switch) with the second (a repeat) gave a clean switch cost. Giving people more time to prepare between trials shrank the cost, but only up to a point: even with over a second of warning, a <b>residual switch cost</b> remained, as if part of reconfiguring for a new task can only finish once the new stimulus arrives.</p>
      <p>They also found that the character you were meant to ignore still mattered: when it called for the other button, people were slower. Your two blocks repeated both comparisons.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Switch costs are among the most robust findings in cognitive psychology, reproduced with almost every pair of tasks, in children, older adults and many clinical groups. Stephen Monsell's 2003 review and later reviews by Andrea Kiesel and colleagues (2010) summarise hundreds of studies: costs shrink with preparation time and practice but are rarely abolished.</p>
      <p>What is still argued over is why. Some researchers see the cost as the time to reconfigure the mind for a new task; others attribute much of it to lingering interference from the task just done, and to cue and memory effects. Both kinds of process probably contribute.</p>`,
  },
  sources: [
    { text: 'Jersild, A. T. (1927). Mental set and shift. Archives of Psychology, 89.' },
    { text: 'Rogers, R. D., & Monsell, S. (1995). Costs of a predictable switch between simple cognitive tasks. Journal of Experimental Psychology: General, 124(2), 207–231.', url: 'https://doi.org/10.1037/0096-3445.124.2.207' },
    { text: 'Monsell, S. (2003). Task switching. Trends in Cognitive Sciences, 7(3), 134–140.', url: 'https://doi.org/10.1016/S1364-6613(03)00028-7' },
    { text: 'Kiesel, A., Steinhauser, M., Wendt, M., Falkenstein, M., Jost, K., Philipp, A. M., & Koch, I. (2010). Control and interference in task switching: A review. Psychological Bulletin, 136(5), 849–874.', url: 'https://doi.org/10.1037/a0019842' },
  ],
  metric: {
    key: 'switchCost', label: 'Switch cost', short: 'Switching', unit: 'ms slower on switch trials', better: 'down',
    fmt: (v) => `${Math.round(v)} ms`, ref: 0,
    note: 'How much longer the first judgement after a change of task takes than the second. It shrinks with practice and with a moment to prepare, and grows when you are tired.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="96" y="14" width="128" height="122" rx="12" fill="#fff" stroke="currentColor" stroke-width="1.5"/><line x1="160" y1="14" x2="160" y2="136" stroke="currentColor" stroke-width="1.2" opacity=".5"/><line x1="96" y1="75" x2="224" y2="75" stroke="currentColor" stroke-width="2.5" opacity=".7"/><text x="192" y="55" font-family="Outfit" font-size="26" font-weight="500" fill="currentColor" text-anchor="middle">7G</text><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".55"><path d="M232 40 q18 35 0 70"/><path d="M226 104 l6 7 l6 -8"/><path d="M88 110 q-18 -35 0 -70"/><path d="M94 46 l-6 -7 l-6 8"/></g></svg>`,

  async run(api) {
    const firstShort = (api.history || []).filter((r) => !r.practice).length % 2 === 0;
    await api.screen({
      eyebrow: 'Practice', title: 'Sixteen to warm up',
      body: '<p>Top row: judge the number. Bottom row: judge the letter. Left is odd or vowel, right is even or consonant. You will be told when you get one wrong.</p>',
      button: 'Start practice',
    });
    await runBlock(api, makeBlock(16), { gap: 600, feedback: true, p0: 0, p1: 0.14, label: 'Practice' });
    const order = firstShort ? ['short', 'long'] : ['long', 'short'];
    const all = [];
    for (let b = 0; b < 2; b++) {
      const g = order[b];
      await api.screen({
        eyebrow: `Block ${b + 1} of 2`,
        title: g === 'short' ? 'Barely a pause' : 'A second to prepare',
        body: g === 'short' ? '<p>The next pair appears almost as soon as you answer. Keep going round the grid.</p>' : '<p>Now there is a one-second pause between pairs. Use it: glance at where the next pair will appear and get ready for that question.</p>',
        button: 'Start',
      });
      await api.countdown();
      all.push(...await runBlock(api, makeBlock(PER_BLOCK), { gap: GAPS[g], p0: 0.14 + b * 0.43, p1: 0.14 + (b + 1) * 0.43, label: g === 'short' ? 'Short pause' : 'Long pause' }));
    }
    const s = summarize(all), sh = summarize(all, GAPS.short), lg = summarize(all, GAPS.long);
    return {
      metrics: {
        switchCost: diff(s.sw, s.rep),
        errorCost: Number.isFinite(s.errSw - s.errRep) ? s.errSw - s.errRep : null,
        shortCost: diff(sh.sw, sh.rep), longCost: diff(lg.sw, lg.rep),
        crosstalk: diff(s.inc, s.con),
      },
      data: { s, sh, lg, n: all.length, errors: all.filter((t) => !t.ok).length, order },
    };
  },

  report(run, runs) {
    const { s, sh, lg } = run.data, m = run.metrics;
    const cost = Math.round(m.switchCost ?? 0);
    const items = [
      { label: 'Repeat', value: sh.rep || 0, color: C.tealM, sub: 'short pause' },
      { label: 'Switch', value: sh.sw || 0, color: C.teal, sub: 'short pause' },
      { label: 'Repeat', value: lg.rep || 0, color: C.tealM, sub: 'long pause' },
      { label: 'Switch', value: lg.sw || 0, color: C.teal, sub: 'long pause' },
    ];
    const lo = Math.min(...items.map((d) => d.value).filter((v) => v > 0), 600);
    const figure = bars({ items, fmt: (v) => `${Math.round(v)}`, min: Math.max(0, lo - 200), aria: `Median times: short pause repeat ${ms(sh.rep)}, switch ${ms(sh.sw)}; long pause repeat ${ms(lg.rep)}, switch ${ms(lg.sw)}` });
    const verdict = m.switchCost == null ? 'There were not enough clean trials to work out a switch cost.'
      : cost >= 150 ? `Changing task cost you ${cost} ms on average: the first judgement after each change was much slower than the second. A large switch cost, just as Jersild and later Rogers and Monsell found.`
      : cost >= 40 ? `Changing task cost you ${cost} ms on average, a clear switch cost of the kind found in almost everyone.`
      : cost > 0 ? `Changing task cost you only ${cost} ms, a small switch cost. A smooth rhythm around the grid helps, and so does practice.`
      : `Your switch trials were no slower than repeats this time (${cost} ms). That is unusual; a short run is noisy, and it can happen if the repeat trials were slowed by something else, such as checking the grid.`;
    let prep = '';
    if (m.shortCost != null && m.longCost != null) {
      const a = Math.round(m.shortCost), b = Math.round(m.longCost);
      prep = b < a - 20 && b > 20 ? ` With a second to prepare it fell from ${a} to ${b} ms but did not vanish: the residual cost Rogers and Monsell described.`
        : b < a - 20 ? ` With a second to prepare it fell from ${a} to ${b} ms.`
        : b > 20 ? ` Preparing for a second did not shrink it much (${a} ms with a short pause, ${b} ms with a long one).`
        : ` It was ${a} ms with a short pause and ${b} ms with a long one.`;
    }
    const errTxt = m.errorCost != null && m.errorCost > 0.03 ? ` You also made more mistakes on switch trials (${pctTxt(s.errSw)} against ${pctTxt(s.errRep)}).` : '';
    const prev = runs.filter((r) => r !== run && !r.practice && Number.isFinite(r.metrics?.switchCost));
    return {
      headline: cost >= 0 ? `<div class="headline-num">${cost}<small>ms slower after a change of task</small></div>` : `<div class="headline-num">${-cost}<small>ms faster after a change of task</small></div>`,
      figure: `${figure}<div class="legend"><span>Median time to answer, in milliseconds</span></div>`,
      verdict: verdict + prep + errTxt,
      kv: [
        ['Switch cost, short pause', ms(m.shortCost ?? NaN)],
        ['Switch cost, long pause', ms(m.longCost ?? NaN)],
        ['Errors on switch and repeat trials', `${pctTxt(s.errSw)} and ${pctTxt(s.errRep)}`],
        ['Slowing when the other character pointed to the other button', ms(m.crosstalk ?? NaN)],
        ['Errors', `${run.data.errors} of ${run.data.n}`],
        ...(prev.length ? [['Your average switch cost before', ms(mean(prev.map((r) => r.metrics.switchCost)))]] : []),
      ],
      note: 'Each block gives about 23 switch and 23 repeat trials, and errors and the trials just after them are left out, so expect a few tens of milliseconds of noise from run to run.',
      showed: m.switchCost == null ? null : cost >= 40,
      summary: cost >= 0 ? `${cost} ms switch cost` : `No switch cost (${cost} ms)`,
    };
  },
};
