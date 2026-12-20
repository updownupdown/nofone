import { h } from '../kit.js';
import { mean, shuffle } from '../stats.js';
import { profile, legend, C } from '../charts.js';

// Common concrete nouns, easy to picture, none a close spelling of another.
const POOL = `apple anchor arrow badge banana barrel basket beard bell bench blanket bottle bracelet bridge brush bucket
butter button cabin cactus camera candle canoe carpet carrot castle chain cherry chimney circus cloud collar comb
cottage crown curtain cushion desk diamond dolphin donkey dragon drum eagle engine feather fence finger flag flute
forest fork fountain garden giraffe glove goat hammer helmet honey horse island jacket jelly kettle kitten ladder lamp
lemon letter lizard lobster magnet marble meadow mirror monkey needle nest ocean onion orange owl paddle palace
parrot peach pencil pepper piano pillow pirate planet pocket potato puppet rabbit radio ribbon river robot rocket
saddle sailor salmon sandal scarf shark sheep shell shovel soap spider spoon statue stone sugar sweater table tent
tiger toaster tomato tower tractor trumpet tulip turtle umbrella violin wagon wallet whale window walnut zebra wheel
puddle lantern compass teapot pebble oyster cabbage kite tunnel saucer igloo penguin volcano chimney cupboard pumpkin
lighthouse snail feather mitten harp`.split(/\s+/).filter((w, i, a) => w && a.indexOf(w) === i);

const N = 15, SHOW_MS = 1200, GAP_MS = 300, RECALL_S = 90, DISTRACT_S = 30;

/** Edit distance, counting a swap of neighbouring letters as one slip. */
export function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); // swapped letters
  }
  return d[a.length][b.length];
}
const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');

/** Which list position (0-based) a typed word matches, or -1. Exact, plural, then one-letter slips for words of 5+ letters. */
export function matchWord(typed, list, taken) {
  const w = norm(typed);
  if (!w) return -1;
  const free = (i) => !taken.has(i);
  let i = list.findIndex((x, k) => free(k) && (x === w || x + 's' === w || x + 'es' === w));
  if (i >= 0) return i;
  const near = list.map((x, k) => (free(k) && x.length >= 5 && lev(x, w) <= 1 ? k : -1)).filter((k) => k >= 0);
  return near.length === 1 ? near[0] : -1;
}

function pickList(avoid, n) {
  const out = [];
  for (const w of shuffle(POOL.filter((x) => !avoid.has(x)))) {
    if (out.length >= n) break;
    if (out.every((o) => lev(o, w) > 1 && o[0] + o[1] !== w[0] + w[1])) out.push(w); // distinct spellings and openings
  }
  return out;
}

async function present(api, list, label) {
  const word = h('div', { class: 'stim-word', style: 'font-weight:400;font-size:44px;color:var(--ink)' }, '');
  const count = h('div', { style: 'font-size:13px;color:var(--faint);text-align:center' }, '');
  api.show(h('div', { class: 'screen', style: 'align-items:center;justify-content:center;text-align:center;animation:none' },
    h('div', { class: 'eyebrow' }, label), h('div', { class: 'arena' }, word), count));
  await api.wait(900);
  for (let i = 0; i < list.length; i++) {
    word.textContent = list[i];
    count.textContent = `${i + 1} of ${list.length}`;
    await api.wait(SHOW_MS);
    word.textContent = '';
    await api.wait(GAP_MS);
  }
}

/** Count backwards by threes, choosing each next number. Returns {n, right}. */
async function distractor(api) {
  let cur = 300 + Math.floor(Math.random() * 600);
  if (cur % 10 === 0) cur += 7;
  const big = h('div', { class: 'big-readout', style: 'font-size:60px' }, String(cur));
  const timer = h('div', { style: 'font-size:13px;color:var(--mute);text-align:center' }, `${DISTRACT_S} s`);
  const row = h('div', { class: 'resp', style: '--n:3' });
  const fb = h('div', { class: 'feedback' });
  api.show(h('div', { class: 'screen', style: 'animation:none' },
    h('div', { class: 'eyebrow teal' }, 'Count backwards by threes'), h('h2', { style: 'font-size:20px' }, 'Tap the number that comes next.'),
    h('div', { class: 'card pad', style: 'text-align:center' }, big, timer), fb, h('div', { class: 'foot' }, row)));
  const t0 = performance.now();
  let n = 0, right = 0;
  while (performance.now() - t0 < DISTRACT_S * 1000) {
    const ans = cur - 3;
    const opts = shuffle([ans, ans + (Math.random() < 0.5 ? 1 : -1), ans - 10 + (Math.random() < 0.5 ? 0 : 20)]);
    row.replaceChildren(...opts.map((o) => h('button', { type: 'button', 'data-v': String(o) }, String(o))));
    const left = DISTRACT_S * 1000 - (performance.now() - t0);
    timer.textContent = `${Math.max(0, Math.ceil(left / 1000))} s left`;
    const { v } = await api.respond(row, { timeout: Math.max(50, left) });
    if (v == null) break;
    n++;
    if (+v === ans) { right++; fb.className = 'feedback ok'; fb.textContent = ''; }
    else { fb.className = 'feedback bad'; fb.textContent = `It was ${ans}`; }
    cur = ans;
    big.textContent = String(cur);
  }
  return { n, right };
}

/** Typed free recall with word chips. Resolves the typed words, in the order typed. */
function recall(api, { title, n }) {
  const words = [];
  const field = h('input', { class: 'field', type: 'text', placeholder: 'Type a word, then Enter', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': 'A word you remember' });
  const add = h('button', { class: 'btn', type: 'submit', style: 'flex:none;height:52px' }, 'Add');
  const form = h('form', { style: 'display:flex;gap:8px', novalidate: true }, field, add);
  const chips = h('div', { class: 'word-chips', 'aria-live': 'polite' });
  const counter = h('div', { style: 'font-size:13px;color:var(--mute)' }, '');
  const clock = h('div', { style: 'font-size:13px;color:var(--mute);font-variant-numeric:tabular-nums' }, '');
  const done = h('button', { class: 'btn dark block', type: 'button' }, 'Done');
  const render = () => {
    chips.replaceChildren(...words.map((w, i) => h('span', { role: 'button', tabindex: '0', title: 'Tap to remove', style: 'cursor:pointer', onclick: () => { words.splice(i, 1); render(); field.focus(); } }, w, h('span', { 'aria-hidden': 'true', style: 'margin-left:6px;opacity:.5' }, '×'))));
    counter.textContent = words.length ? `${words.length} word${words.length > 1 ? 's' : ''} · tap one to remove it` : `Any order. There were ${n}.`;
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const parts = field.value.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
    for (const p of parts) if (!words.some((w) => norm(w) === norm(p))) words.push(p);
    field.value = '';
    render();
    field.focus();
  };
  api.show(h('div', { class: 'screen' },
    h('div', { style: 'display:flex;justify-content:space-between;align-items:baseline' }, h('div', { class: 'eyebrow teal' }, 'Write down what you remember'), clock),
    h('h2', { style: 'font-size:22px' }, title), form, counter, chips, h('div', { class: 'foot' }, done)), { cls: 'allow-select' });
  render();
  setTimeout(() => field.focus(), 60);
  const t0 = performance.now();
  const tick = setInterval(() => {
    const left = Math.ceil(RECALL_S - (performance.now() - t0) / 1000);
    clock.textContent = left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Time is up. Tap Done when ready.';
  }, 250);
  return api.tap(done).then(() => {
    clearInterval(tick);
    if (field.value.trim()) form.onsubmit(new Event('submit'));
    return words.slice();
  }, (e) => { clearInterval(tick); throw e; });
}

function score(list, typed, other = []) {
  const taken = new Set(), order = [];
  let intr = 0, prior = 0;
  for (const t of typed) {
    const i = matchWord(t, list, taken);
    if (i >= 0) { taken.add(i); order.push(i); }
    else if (matchWord(t, other, new Set()) >= 0) prior++;
    else intr++;
  }
  return { hits: list.map((_, i) => (taken.has(i) ? 1 : 0)), order, intr, prior };
}

const bins = (hits) => [0, 1, 2, 3, 4].map((b) => mean(hits.slice(b * 3, b * 3 + 3)));

export default {
  id: 'serial-position',
  title: 'The serial position curve',
  category: 'memory',
  minutes: 4,
  blind: false,
  oneShot: false,
  hook: 'Fifteen words, one at a time. Then write down all you can remember.',
  intro: `<p>You will see <b>15 words</b>, one every second and a half. When the list ends, type all the words you can remember, in any order.</p>
    <p>Then a second list. This time there is a short counting task before you write the words down.</p>
    <p style="font-size:14px;color:var(--mute)">No writing anything down while the words are showing. Small spelling slips are fine.</p>`,
  finding: {
    summary: `<p>In 1962 Bennet Murdock read lists of 10 to 40 common words to students and asked them to recall the words in any order. Plotting recall against each word's place in the list gave a U-shaped curve: the first few words were remembered well (the <b>primacy effect</b>), the last few best of all (the <b>recency effect</b>), and the middle sagged.</p>
      <p>Four years later Murray Glanzer and Anita Cunitz pulled the two ends apart. When people counted backwards for 30 seconds before recalling, the recency effect vanished while primacy stayed. Slowing the presentation helped the early words but not the late ones.</p>
      <p>This was a key piece of evidence for two kinds of memory: the last words are still held in a short-term store and spill out first, while the early words had more rehearsal and made it into longer-term memory.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The serial position curve is one of the most reproducible patterns in memory research, found with words, pictures, sounds, and in many species and languages. Glanzer and Cunitz's finding that a filled delay wipes out recency has also held up well.</p>
      <p>The explanation has been refined. Robert Bjork and William Whitten showed in 1974 that recency can come back when every word is followed by a distractor, which suggests that part of the effect comes from how distinct the last items are in time, not only from a separate short-term store. Both accounts are still discussed.</p>`,
  },
  sources: [
    { text: 'Murdock, B. B., Jr. (1962). The serial position effect of free recall. Journal of Experimental Psychology, 64(5), 482–488.', url: 'https://doi.org/10.1037/h0045106' },
    { text: 'Glanzer, M., & Cunitz, A. R. (1966). Two storage mechanisms in free recall. Journal of Verbal Learning and Verbal Behavior, 5(4), 351–360.', url: 'https://doi.org/10.1016/S0022-5371(66)80044-0' },
    { text: 'Bjork, R. A., & Whitten, W. B. (1974). Recency-sensitive retrieval processes in long-term free recall. Cognitive Psychology, 6(2), 173–189.', url: 'https://doi.org/10.1016/0010-0285(74)90009-7' },
  ],
  metric: {
    key: 'recalled', label: 'Words recalled', short: 'Free recall', unit: 'of 15, immediate list', better: 'up',
    fmt: (v) => `${Math.round(v * 10) / 10}`, axisFmt: (v) => `${Math.round(v)}`,
    note: 'Words recalled from the first list, written straight after it ended. Strategies such as linking the words into a story can raise it a lot, though the U-shaped curve usually keeps its shape.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><path d="M40 112H284" stroke="currentColor" stroke-width="1" opacity=".35"/><path d="M48 36C70 58 86 82 112 92S200 100 226 86S262 40 276 26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M48 46C70 66 86 86 112 94S200 102 226 98S262 92 276 94" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 5" opacity=".55"/><g fill="currentColor">${[48, 64, 80, 96, 112, 128, 144, 160, 176, 192, 208, 224, 240, 256, 272].map((x) => `<rect x="${x - 3}" y="120" width="6" height="6" rx="1.5" opacity=".45"/>`).join('')}</g></svg>`,

  async run(api) {
    const used = new Set(api.used());
    let avoid = used;
    if (POOL.filter((w) => !used.has(w)).length < N * 2 + 10) avoid = new Set(); // pool exhausted: start over
    const listA = pickList(avoid, N);
    const listB = pickList(new Set([...avoid, ...listA]), N);
    api.markUsed([...listA, ...listB]);

    api.progress(0.02);
    await present(api, listA, 'List one');
    api.progress(0.22);
    const typedA = await recall(api, { title: 'List one: every word you can remember', n: N });
    api.progress(0.5);
    await api.screen({ eyebrow: 'List two', title: 'Fifteen new words', body: '<p>Same again, but this time you will count backwards for 30 seconds before writing the words down.</p>', button: 'Start' });
    await present(api, listB, 'List two');
    api.progress(0.7);
    const dis = await distractor(api);
    api.progress(0.78);
    const typedB = await recall(api, { title: 'List two: every word you can remember', n: N });
    api.progress(1);

    const a = score(listA, typedA), b = score(listB, typedB, listA);
    const sum = (x) => x.reduce((s, v) => s + v, 0);
    return {
      metrics: { recalled: sum(a.hits), delayed: sum(b.hits) },
      data: { a: a.hits, b: b.hits, firstA: a.order[0] ?? null, firstB: b.order[0] ?? null, intrA: a.intr, intrB: b.intr, priorB: b.prior, dis, listA, listB },
    };
  },

  report(run, runs) {
    const d = run.data, { recalled, delayed } = run.metrics;
    const pos = (hits, from, to) => mean(hits.slice(from - 1, to));
    const prim = pos(d.a, 1, 3), mid = pos(d.a, 6, 10), rec = pos(d.a, 13, 15), recB = pos(d.b, 13, 15), primB = pos(d.b, 1, 3);
    const showed = prim > mid && rec > mid;
    const xs = ['1–3', '4–6', '7–9', '10–12', '13–15'];
    const figure = `${profile({ xs, series: [{ values: bins(d.b), color: C.faint, dash: true }, { values: bins(d.a), color: C.teal }], fmtX: (x) => x, yMax: 1, h: 180, aria: `Recall by position. Immediate list: ${bins(d.a).map((v) => `${Math.round(v * 100)}%`).join(', ')}. After counting: ${bins(d.b).map((v) => `${Math.round(v * 100)}%`).join(', ')}.` })}
      ${legend([{ label: 'Straight after the list', color: C.teal }, { label: 'After 30 s of counting', color: C.faint }])}
      <div class="legend"><span>Share of words recalled, by place in the list</span></div>`;
    const pc = (v) => `${Math.round(v * 100)}%`;
    let verdict = showed
      ? `Your curve has the classic U shape: you recalled ${pc(prim)} of the first three words and ${pc(rec)} of the last three, against ${pc(mid)} of the middle five.`
      : rec > mid ? `You showed a recency effect (${pc(rec)} of the last three words against ${pc(mid)} in the middle) but no clear primacy this time (${pc(prim)} of the first three).`
      : prim > mid ? `You showed a primacy effect (${pc(prim)} of the first three words against ${pc(mid)} in the middle) but the last words did not stand out (${pc(rec)}). That is what usually happens after a delay, not straight away.`
      : `Your recall was fairly even across the list this time. With 15 words, one list is noisy: a single remembered word moves a point by a third.`;
    if (d.firstA != null && d.firstA >= 11) verdict += ` Like most people, you started by writing down words from the end of the list.`;
    verdict += recB < rec ? ` After counting backwards, your memory for the last three words fell to ${pc(recB)}, just as Glanzer and Cunitz found: the delay emptied the short-term store, while the first words (${pc(primB)}) held up better.`
      : ` After counting, the last words still did well (${pc(recB)}). Recency usually vanishes after a delay, though some people keep rehearsing through the counting task.`;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.recalled != null);
    return {
      headline: `<div class="headline-num">${recalled}<small>of 15 words recalled</small></div>`,
      figure,
      verdict,
      kv: [
        ['After counting backwards', `${delayed} of 15`],
        ['Words not on the list', `${d.intrA + d.intrB}`],
        ...(d.priorB ? [['Words from list one in list two', `${d.priorB}`]] : []),
        ['Counting task', `${d.dis.right} of ${d.dis.n} right`],
        ...(prev.length ? [['Your average before', `${Math.round(mean(prev.map((r) => r.metrics.recalled)) * 10) / 10} words`]] : []),
      ],
      note: 'The two lists used different words and always came in the same order, so some of the difference between them could be tiredness or practice. The shape of each curve is what matters.',
      showed,
      summary: `${recalled} of 15 recalled, ${delayed} after a delay`,
    };
  },
};
