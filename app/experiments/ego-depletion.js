import { h } from '../kit.js';
import { mean } from '../stats.js';
import { C } from '../charts.js';
import { stroopTrials, runStroopTrials, summarize } from './stroop.js';
import { nof1, compareConds, clarityText, conditionStrip, NOF1_NOTE } from './power-posing.js';

// ---------- The letter-crossing task ----------

const isV = (c) => 'aeiou'.includes(c);
/** Is the letter at i a target? Easy: every e. Hard: an e with no vowel next to it or one letter away. */
export function isTarget(word, i, hard) {
  if (word[i] !== 'e') return false;
  if (!hard) return true;
  return ![i - 2, i - 1, i + 1, i + 2].some((j) => j >= 0 && j < word.length && isV(word[j]));
}

// Pronounceable letter strings that read like text in an unknown language, rich in e.
const ONSET = ['b', 'c', 'd', 'f', 'g', 'h', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'w', 'br', 'cl', 'dr', 'fr', 'gr', 'pl', 'pr', 'st', 'sp', 'th', 'tr', 'sh', 'ch', 'sl', 'bl', ''];
const NUCLEUS = ['e', 'e', 'e', 'e', 'a', 'a', 'o', 'o', 'i', 'u', 'ea', 'ie', 'ee', 'ou', 'ei'];
const CODA = ['', '', '', 'n', 'r', 's', 't', 'l', 'm', 'nd', 'st', 'rt', 'ck', 'ng', 'ld', 'ns', 'rn'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function pseudoWord() {
  for (;;) {
    const r = Math.random(), n = r < 0.5 ? 1 : r < 0.9 ? 2 : 3;
    let w = '';
    for (let i = 0; i < n; i++) w += pick(ONSET) + pick(NUCLEUS) + pick(CODA);
    if (w.length >= 2 && w.length <= 9) return w;
  }
}
function pageWords(letters = 96) {
  const out = [];
  let n = 0;
  while (n < letters) { const w = pseudoWord(); out.push(w); n += w.length; }
  return out;
}

const tally = () => ({ hits: 0, misses: 0, fa: 0, habit: 0, targets: 0, letters: 0, pages: 0 });

/** One page of letters. Resolves when the person moves on or time runs out, adding to `score`. */
async function letterPage(api, { hard, endsAt, total, eyebrow, score }) {
  const words = pageWords();
  const cells = [];
  const page = h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px 14px;align-content:flex-start;font-size:22px;line-height:1;color:var(--ink);padding:6px 2px' });
  words.forEach((w) => {
    const wEl = h('span', { style: 'display:inline-flex' });
    [...w].forEach((ch, i) => {
      const idx = cells.length;
      const el = h('span', { 'data-i': idx, style: 'position:relative;width:19px;height:40px;display:grid;place-items:center;touch-action:manipulation' }, ch);
      cells.push({ el, word: w, i, ch, target: isTarget(w, i, hard), crossed: false });
      wEl.append(el);
    });
    page.append(wEl);
  });
  const fill = h('span', { style: 'display:block;height:100%;width:100%;background:var(--teal);border-radius:2px' });
  const timeBar = h('div', { style: 'height:4px;border-radius:2px;background:var(--line);overflow:hidden' }, fill);
  const next = h('button', { class: 'btn block', type: 'button' }, 'Next page');
  api.show(h('div', { class: 'screen', style: 'gap:10px;animation:none' },
    h('div', { class: 'eyebrow teal', style: 'text-align:center' }, eyebrow),
    timeBar,
    h('div', { class: 'card', style: 'padding:8px 10px' }, page),
    h('div', { class: 'foot' }, next)));
  page.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-i]');
    if (!el) return;
    e.preventDefault();
    const c = cells[+el.dataset.i];
    c.crossed = !c.crossed;
    if (c.crossed) { el.style.color = 'var(--teal)'; el.append(h('span', { 'aria-hidden': 'true', style: 'position:absolute;left:1px;right:1px;top:50%;height:2.5px;margin-top:-1px;background:var(--teal);border-radius:2px;transform:rotate(-58deg)' })); }
    else { el.style.color = ''; el.lastElementChild?.remove(); }
  });
  let done = null;
  next.onclick = () => { done = 'next'; };
  while (!done) {
    const left = endsAt - performance.now();
    if (left <= 0) { done = 'time'; break; }
    fill.style.width = `${(left / total) * 100}%`;
    await api.wait(Math.min(200, left));
  }
  // Score up to the last crossed letter if time ran out mid-page, or the whole page if they moved on.
  const lastCrossed = cells.reduce((m, c, i) => (c.crossed ? i : m), -1);
  const scope = done === 'next' ? cells.length : lastCrossed + 1;
  for (let i = 0; i < scope; i++) {
    const c = cells[i];
    score.letters++;
    if (c.target) { score.targets++; if (c.crossed) score.hits++; else score.misses++; }
    else if (c.crossed) { score.fa++; if (c.ch === 'e') score.habit++; }
  }
  score.pages++;
  return done;
}

async function letterPhase(api, { seconds, hard, label, p0, p1 }) {
  const score = tally();
  const total = seconds * 1000, t0 = performance.now(), endsAt = t0 + total;
  const tick = setInterval(() => api.progress(p0 + Math.min(1, (performance.now() - t0) / total) * (p1 - p0)), 500);
  try {
    let n = 1;
    while ((await letterPage(api, { hard, endsAt, total, eyebrow: `${label} · page ${n}`, score })) === 'next') n++;
  } finally { clearInterval(tick); }
  api.progress(p1);
  return score;
}

/** A word drawn with its e's marked as to cross or to leave, under the hard rule. */
function example(word) {
  const letters = [...word].map((ch, i) => {
    if (ch !== 'e') return `<span>${ch}</span>`;
    return isTarget(word, i, true)
      ? `<span style="position:relative;color:var(--teal);font-weight:600">e<span style="position:absolute;left:0;right:0;top:52%;height:2.5px;background:var(--teal);transform:rotate(-58deg);border-radius:2px"></span></span>`
      : '<span style="color:var(--bad);font-weight:600;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:4px">e</span>';
  }).join('');
  const t = [...word].filter((ch, i) => isTarget(word, i, true)).length, all = [...word].filter((ch) => ch === 'e').length;
  const why = t === all ? (all > 1 ? 'cross both' : 'cross it: no vowel nearby') : t === 0 ? (/e[aiou]|[aiou]e|ee/.test(word) ? 'leave: a vowel is right next to it' : 'leave: a vowel is one letter away') : 'cross one, leave one';
  return `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0;border-top:1px solid var(--line2)"><span style="font-size:24px;letter-spacing:.06em;font-variant-ligatures:none">${letters}</span><span style="font-size:13px;color:var(--mute);text-align:right">${why}</span></div>`;
}

// ---------- The experiment ----------

const P = nof1({ keys: ['easy', 'hard'], labels: { easy: 'the easy letter rule', hard: 'the hard letter rule' } });
const NAME = { easy: 'Easy rule', hard: 'Hard rule' };
const COLOR = { easy: C.amber, hard: C.teal };
const WARM = 40, MAIN = 120;
const ART = (() => {
  const rows = [['strend', 'bleast'], ['nelte', 'shoven']];
  let out = '<svg viewBox="0 0 320 150" aria-hidden="true"><g font-family="Outfit" font-size="25" fill="currentColor" text-anchor="middle">';
  let marks = '';
  rows.forEach((ws, r) => {
    let x = r ? 52 : 36;
    const y = 66 + r * 48;
    ws.forEach((w) => {
      [...w].forEach((ch, i) => {
        const hit = isTarget(w, i, true);
        out += `<text x="${x}" y="${y}" opacity="${hit ? 1 : 0.5}">${ch}</text>`;
        if (hit) marks += `<path d="M${x - 7} ${y - 2} L${x + 7} ${y - 19}"/>`;
        x += 19;
      });
      x += 26;
    });
  });
  return `${out}</g><g stroke="currentColor" stroke-width="3" stroke-linecap="round">${marks}</g></svg>`;
})();

export default {
  id: 'ego-depletion',
  title: 'Ego depletion',
  category: 'self',
  minutes: 5,
  blind: false,
  oneShot: false,
  hook: 'Does a tiring act of self-control leave you worse at the next one? A trial on yourself, over several days.',
  intro: `<p>This is a trial with one participant: you. Each run has two parts. First, a <b>letter-crossing task</b>: tap the letter e wherever it appears in a page of text-like letters. On some days the rule stays simple; on others it changes to a fussier rule that means overriding a habit you have just built.</p>
    <p>Then a short <b>colour-naming task</b>: tap the colour of the ink, not the word. The question is whether the fussy rule leaves you slower or sloppier at it.</p>
    <p style="font-size:14px;color:var(--mute)">About five minutes. Your first condition is chosen at random; after that they alternate.</p>`,
  finding: {
    summary: `<p>In 1998 Roy Baumeister, Ellen Bratslavsky, Mark Muraven and Dianne Tice seated hungry volunteers in front of freshly baked chocolate cookies and a bowl of radishes. Some were told to eat only the radishes. Afterwards everyone worked on puzzles that, unknown to them, could not be solved. The radish eaters gave up after about 8 minutes, against roughly 20 minutes in the other groups.</p>
      <p>The authors proposed that self-control draws on a <b>limited resource</b> that is used up by exertion, like a tired muscle. They called the state that follows <b>ego depletion</b>. Hundreds of studies followed, swapping in other tasks, such as crossing out letters under awkward rules, suppressing emotions or resisting temptations, and other outcomes, such as persistence, the Stroop task or impulse buying.</p>
      <p>The idea was hugely influential, in psychology and in popular advice about willpower, decision fatigue and when to make important choices.</p>`,
  },
  replication: {
    status: 'failed',
    text: `<p>An early meta-analysis pooling nearly 200 tests reported a medium-to-large effect, but later analyses that allowed for unpublished null results found little left. Then came the direct tests.</p>
      <p>In 2016 a <b>Registered Replication Report</b> led by Martin Hagger ran the same preregistered protocol in 23 labs with 2,141 people. It used a letter-crossing task like yours, with the fussy vowel rule, followed by a demanding attention task. The effect was <b>d = 0.04</b>, practically zero. Baumeister and colleagues objected to the choice of tasks, so in 2021 a team led by Kathleen Vohs, one of the theory's leading researchers, ran tests with protocols chosen by experts in the field, across 36 labs and 3,531 people. The effect was <b>d = 0.06</b> and not statistically significant.</p>
      <p>People certainly feel tired after hard mental work, and that feeling can matter. But the claim that a short act of self-control reliably drains a resource and impairs the next act has not survived large, preregistered tests.</p>`,
  },
  sources: [
    { text: 'Baumeister, R. F., Bratslavsky, E., Muraven, M., & Tice, D. M. (1998). Ego depletion: Is the active self a limited resource? Journal of Personality and Social Psychology, 74(5), 1252–1265.', url: 'https://doi.org/10.1037/0022-3514.74.5.1252' },
    { text: 'Hagger, M. S., Chatzisarantis, N. L. D., Alberts, H., et al. (2016). A multilab preregistered replication of the ego-depletion effect. Perspectives on Psychological Science, 11(4), 546–573.', url: 'https://doi.org/10.1177/1745691616652873' },
    { text: 'Vohs, K. D., Schmeichel, B. J., Lohmann, S., et al. (2021). A multisite preregistered paradigmatic test of the ego-depletion effect. Psychological Science, 32(10), 1566–1581.', url: 'https://doi.org/10.1177/0956797621989733' },
  ],
  extra: {
    title: 'An experiment on one person',
    html: `<p>Most studies compare groups of people. An <b>N-of-1 trial</b> turns that around: one person tries both conditions, several times each, in alternation. It is how a doctor might test whether a treatment helps one particular patient.</p>
      <p>Each run is one data point. Your first condition is chosen at random, then they alternate, so neither one always lands on good days. Running on different days, at roughly the same time, keeps it fair. The plan is five runs of each.</p>
      <p>The colour-naming task also improves with practice, which is one reason alternation matters: both conditions get their share of early and later runs. And after each run you rate how tiring the letter task felt, a check that the hard rule really was harder.</p>`,
  },
  due(runs) { return P.due(runs); },
  art: ART,

  async run(api) {
    const cond = P.next(api.history);
    const hard = cond === 'hard';
    const prior = P.fair(api.history).length;
    if (!prior) {
      await api.screen({ eyebrow: 'How this works', title: 'A trial with one participant', body: '<p>Each run gives one data point. Over several days you will alternate between an easy and a hard version of the letter task, and the comparison grows more trustworthy with every run.</p><p>Try to run at roughly the same time of day, and no more than once a day.</p>', button: 'Got it' });
    }
    // Colour-naming practice first, so the measured block can follow the letter task directly.
    await api.screen({ eyebrow: 'Warm-up', title: 'Colour naming', body: '<p>A word will appear in coloured ink. Tap the button for the <b>ink colour</b>, ignoring what the word says. Fast but accurate.</p>', button: 'Start practice' });
    await runStroopTrials(api, stroopTrials(3, ['congruent', 'incongruent']), { feedback: true, progressFrom: 0.02, progressTo: 0.08 });

    await api.screen({
      eyebrow: 'Part one', title: 'Cross out every e',
      body: `<p>You will see pages of text-like letters. <b>Tap every letter e</b> to cross it out. Tap again to undo. Work through each page from the top, line by line, then press <b>Next page</b>.</p><p>Work steadily. The bar at the top shows the time left: ${WARM} seconds for this page.</p>`,
      button: 'Start',
    });
    const warm = await letterPhase(api, { seconds: WARM, hard: false, label: 'Every e', p0: 0.08, p1: 0.2 });

    if (hard) {
      await api.screen({
        eyebrow: `Run ${prior + 1} · ${prior ? 'alternating' : 'chosen at random'}`,
        title: 'New rule: a fussier one',
        body: `<p>Keep crossing out e, <b>except</b> when the e has another vowel (a, e, i, o, u) <b>right next to it</b>, or <b>one letter away</b> on either side, within the same word. Those e's you leave alone.</p>
          <div>${['letter', 'dream', 'pencil', 'lemon', 'tree', 'spend'].map(example).join('')}</div>
          <p>You have ${MAIN / 60} minutes. Accuracy matters more than getting far.</p>`,
        button: 'Start',
      });
    } else {
      await api.screen({
        eyebrow: `Run ${prior + 1} · ${prior ? 'alternating' : 'chosen at random'}`,
        title: 'Same rule, more pages',
        body: `<p>Carry on exactly as before: <b>tap every letter e</b>, line by line, then press Next page.</p><p>You have ${MAIN / 60} minutes. Accuracy matters more than getting far.</p>`,
        button: 'Start',
      });
    }
    const main = await letterPhase(api, { seconds: MAIN, hard, label: hard ? 'Hard rule' : 'Every e', p0: 0.2, p1: 0.72 });

    await api.screen({ eyebrow: 'Part two', title: 'Colour naming', body: '<p>Straight on to the colours: tap the <b>ink colour</b>, not the word. As fast and accurately as you can.</p>', button: 'Start' });
    const trials = await runStroopTrials(api, stroopTrials(12, ['congruent', 'incongruent']), { progressFrom: 0.72, progressTo: 0.97 });
    const tiring = await api.scale({ eyebrow: 'One last question', title: 'Thinking back to the letter task, how tiring was it?', n: 7, low: 'Not at all', high: 'Very tiring' });
    api.progress(1);

    const s = summarize(trials);
    const errors = trials.filter((t) => !t.ok).length;
    const interference = isFinite(s.inc - s.con) ? s.inc - s.con : null;
    const letterAcc = main.targets ? main.hits / main.targets : null;
    return {
      metrics: { interference, accuracy: (trials.length - errors) / trials.length, letterAcc, tiring },
      data: { con: s.con, inc: s.inc, accCon: s.accCon, accInc: s.accInc, n: trials.length, errors, tiring, letters: main, warm },
      cond,
    };
  },

  report(run, runs) {
    const cond = P.keys.includes(run.cond) ? run.cond : 'easy';
    const d = run.data, m = run.metrics;
    const all = P.fair(runs.includes(run) ? runs : [...runs, run]);
    const of = (k) => all.filter((r) => r.cond === k && r.metrics?.interference != null);
    const vals = (k) => of(k).map((r) => r.metrics.interference);
    const ea = vals('easy'), ha = vals('hard');
    const inter = m.interference;
    const ms = (v) => (Number.isFinite(v) ? `${Math.round(v) < 0 ? '−' : ''}${Math.abs(Math.round(v))} ms` : 'n/a');
    const lo = Math.min(-50, ...ea, ...ha), hi = Math.max(200, ...ea, ...ha);
    const figure = conditionStrip({
      rows: ['hard', 'easy'].map((k) => ({ label: NAME[k], color: COLOR[k], values: vals(k), latest: k === cond ? of(k).indexOf(run) : -1 })),
      fmt: (v) => `${Math.round(v) < 0 ? '−' : ''}${Math.abs(Math.round(v))}`, min: lo, max: hi, zero: 0,
      axisLabel: 'Stroop interference after the letter task (ms)',
      aria: `Stroop interference per run: hard rule ${ha.map((v) => ms(v)).join(', ') || 'none yet'}; easy rule ${ea.map((v) => ms(v)).join(', ') || 'none yet'}`,
    });
    const L = d.letters;
    const tir = (k) => all.filter((r) => r.cond === k && r.metrics?.tiring != null).map((r) => r.metrics.tiring);
    const te = tir('easy'), th = tir('hard');
    let verdict, showed = null, summary;
    if (inter == null) {
      verdict = 'Too few correct colour answers to measure interference this time. Try to answer each one, even when it is tricky.';
      summary = `${NAME[cond]}: no Stroop score`;
    } else if (!ea.length || !ha.length) {
      const other = cond === 'hard' ? 'the easy rule' : 'the hard rule';
      verdict = `After the ${cond} letter rule, clashing colour words slowed you by ${ms(inter)}, with ${d.errors} error${d.errors === 1 ? '' : 's'} in ${d.n}. On its own that cannot say anything about depletion: the comparison starts once you have done ${other} on another day.`;
      summary = `${ms(inter)} Stroop interference after the ${cond} rule`;
    } else {
      const cmp = compareConds(ha, ea);
      const dir = cmp.diff > 20 ? `${ms(cmp.diff)} more interference after the hard rule, the direction ego depletion predicts`
        : cmp.diff < -20 ? `${ms(-cmp.diff)} less interference after the hard rule, the opposite of the prediction`
        : 'about the same interference after either rule, as in the large replications';
      const check = te.length && th.length ? ` You rated the hard rule ${mean(th).toFixed(1)} for tiredness and the easy one ${mean(te).toFixed(1)}${mean(th) > mean(te) + 0.4 ? ', so it did feel more demanding' : ', so it did not feel much more demanding, which weakens the test'}.` : '';
      verdict = `Across your runs you showed ${dir}. ${clarityText(cmp)}${check} The 2016 and 2021 multi-lab tests found effects close to zero.`;
      showed = cmp.diff > 20;
      summary = `Hard rule ${ms(cmp.ma)}, easy rule ${ms(cmp.mb)} (${ea.length + ha.length} runs)`;
    }
    const kv = [
      ['Matching words, today', ms(d.con)],
      ['Clashing words, today', ms(d.inc)],
      ['Colour errors, today', `${d.errors} of ${d.n}`],
      ['Letter task, e\u2019s caught', L.targets ? `${L.hits} of ${L.targets} (${Math.round((L.hits / L.targets) * 100)}%)` : 'none reached'],
      ...(cond === 'hard' ? [['Letter task, e\u2019s wrongly crossed', `${L.habit}`]] : []),
      ['How tiring it felt', `${d.tiring} of 7`],
    ];
    if (te.length && th.length) kv.push(['Tiredness, hard vs easy rule', `${mean(th).toFixed(1)} vs ${mean(te).toFixed(1)}`]);
    return {
      headline: inter == null ? '<div class="headline-num">n/a<small>no Stroop score today</small></div>' : `<div class="headline-num">${Math.round(inter)}<small>ms slower on clashing words, after the ${cond} rule</small></div>`,
      figure: `${figure}<div class="legend"><span>Each dot is one run. The filled dot is today. Higher means more trouble ignoring the word.</span></div>`,
      verdict,
      kv,
      note: `${NOF1_NOTE} With only 12 clashing and 12 matching words per run, each interference score can swing by 50 ms or more from noise alone, and it also shrinks with practice.`,
      showed,
      summary,
    };
  },
};
