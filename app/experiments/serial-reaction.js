import { h } from '../kit.js';
import { median, mean, cleanRTs, shuffle } from '../stats.js';
import { C } from '../charts.js';

const PER_BLOCK = 48;                       // four passes through a 12-item sequence
const PLAN = ['S', 'S', 'S', 'T', 'S'];     // S trained sequence, T a different sequence of the same kind
const RSI = 200;
const ms = (v) => (Number.isFinite(v) ? `${Math.round(v)} ms` : 'n/a');

/**
 * A 12-item second-order conditional sequence over four places (Reed & Johnson, 1994):
 * every place follows every other place exactly once, so each place and each pair of places
 * is equally common, and only the previous two places predict the next. Built as a random
 * Eulerian circuit of the complete directed graph on four nodes.
 */
export function socSequence(rng = Math.random) {
  const adj = [0, 1, 2, 3].map((a) => shuffle([0, 1, 2, 3].filter((b) => b !== a), rng));
  const stack = [Math.floor(rng() * 4)], circuit = [];
  while (stack.length) {
    const v = stack[stack.length - 1];
    if (adj[v].length) stack.push(adj[v].pop());
    else circuit.push(stack.pop());
  }
  circuit.reverse();
  return circuit.slice(0, 12);
}
/** The next place after each ordered pair, as a map 'ab' -> c, for a cyclic sequence. */
export function successors(seq) {
  const m = {};
  for (let i = 0; i < seq.length; i++) m[`${seq[i]}${seq[(i + 1) % seq.length]}`] = seq[(i + 2) % seq.length];
  return m;
}
/** One name per cycle, whatever its starting point. */
const canon = (seq) => seq.map((_, i) => [...seq.slice(i), ...seq.slice(0, i)].join('')).sort()[0];
const valid = (seq) => seq.length === 12 && Object.keys(successors(seq)).length === 12;

function chooseSequences(used) {
  let trained;
  for (let k = 0; k < 400; k++) { const s = socSequence(); if (valid(s) && !used.has(canon(s))) { trained = s; break; } }
  if (!trained) do { trained = socSequence(); } while (!valid(trained));
  const m1 = successors(trained);
  let best = null, bestOverlap = 99;
  for (let k = 0; k < 600 && bestOverlap > 0; k++) {
    const s = socSequence();
    if (!valid(s) || canon(s) === canon(trained)) continue;
    const m2 = successors(s);
    const overlap = Object.keys(m1).filter((p) => m1[p] === m2[p]).length;
    if (overlap < bestOverlap) { best = s; bestOverlap = overlap; }
  }
  // Fallback (practically never needed): a reversed SOC sequence is also one.
  if (!best) { best = [...trained].reverse(); const m2 = successors(best); bestOverlap = Object.keys(m1).filter((p) => m1[p] === m2[p]).length; }
  return { trained, transfer: best, overlap: bestOverlap };
}

function buildPads() {
  const pads = [0, 1, 2, 3].map((i) => h('button', { type: 'button', 'data-v': String(i), 'aria-label': `Light ${i + 1}`, style: 'height:132px;border-radius:16px;transition:none' }));
  const resp = h('div', { class: 'resp', style: '--n:4;gap:8px' }, pads);
  const lit = (i, on) => { const p = pads[i]; p.style.background = on ? 'var(--teal)' : ''; p.style.borderColor = on ? 'var(--teal)' : ''; };
  const clear = () => pads.forEach((_, i) => lit(i, false));
  return { pads, resp, lit, clear };
}

async function runBlock(api, places, { feedback = false, p0 = 0, p1 = 1, label = '' } = {}) {
  const pads = buildPads();
  const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  api.show(h('div', { class: 'screen', style: 'gap:10px;animation:none' },
    h('div', { class: 'eyebrow', style: 'text-align:center' }, label),
    h('div', { class: 'arena', style: 'min-height:140px' }, h('div', { style: 'font-size:15px;color:var(--mute);text-align:center;max-width:280px' }, 'Tap the light as soon as it comes on.')),
    fb, h('div', { class: 'foot', style: 'margin-top:0' }, pads.resp)));
  const keys = { d: '0', f: '1', j: '2', k: '3', 1: '0', 2: '1', 3: '2', 4: '3' };
  const out = [];
  await api.wait(500);
  for (let i = 0; i < places.length; i++) {
    const p = places[i];
    pads.lit(p, true);
    const t0 = await api.frame();
    let first = null, rt = 0;
    for (;;) {
      const r = await api.respond(pads.resp, { t0, keys });
      if (first == null) { first = r.v; rt = r.rt; }
      if (+r.v === p) break;
      fb.className = 'feedback bad'; fb.textContent = 'That one is not lit';
    }
    pads.lit(p, false);
    const ok = +first === p;
    out.push({ p, rt: Math.round(rt), ok });
    if (ok) fb.textContent = '';
    else if (feedback) await api.wait(300);
    api.progress(p0 + ((i + 1) / places.length) * (p1 - p0));
    await api.wait(RSI);
  }
  return out;
}

/** Shown two lights in turn, guess the third. */
async function generationTest(api, trained) {
  const m = successors(trained);
  const pairs = shuffle(Object.keys(m));
  const pads = buildPads();
  const title = h('h2', { style: 'font-size:20px;text-align:center' }, 'Watch two lights');
  const sub = h('div', { style: 'font-size:14px;color:var(--mute);text-align:center' }, '');
  api.show(h('div', { class: 'screen', style: 'gap:10px;animation:none' },
    h('div', { class: 'eyebrow teal', style: 'text-align:center' }, 'Guess the next one'),
    h('div', { class: 'arena', style: 'min-height:140px;display:flex;flex-direction:column;justify-content:center;gap:6px' }, title, sub),
    h('div', { class: 'foot', style: 'margin-top:0' }, pads.resp)));
  const out = [];
  for (let i = 0; i < pairs.length; i++) {
    const [a, b] = pairs[i].split('').map(Number);
    title.textContent = 'Watch two lights'; sub.textContent = `${i + 1} of ${pairs.length}`;
    await api.wait(500);
    for (const x of [a, b]) { pads.lit(x, true); await api.wait(450); pads.lit(x, false); await api.wait(180); }
    title.textContent = 'Where would the next light go?';
    const { v } = await api.respond(pads.resp, {});
    out.push({ pair: pairs[i], guess: +v, hit: +v === m[pairs[i]] ? 1 : 0, rep: +v === b ? 1 : 0 });
    api.progress(0.92 + ((i + 1) / pairs.length) * 0.08);
  }
  return out;
}

function blockMedian(trials) {
  // Skip the first two trials of each block, which carry over from the break.
  return median(cleanRTs(trials.slice(2).filter((t) => t.ok).map((t) => t.rt), 150, 2500));
}

export default {
  id: 'serial-reaction',
  title: 'Implicit sequence learning',
  cover: 'Four lights',
  category: 'memory',
  minutes: 4,
  blind: true,
  oneShot: false,
  hook: 'A light jumps between four buttons. Catch it as fast as you can.',
  intro: `<p>Four buttons sit in a row. One at a time, a button lights up. Tap it as quickly and accurately as you can, and the next one lights up straight away.</p>
    <p>There are five short blocks with a pause between each, and a few questions at the end.</p>
    <p style="font-size:14px;color:var(--mute)">Hold the phone in both hands and use two thumbs, or rest it on a table and use two fingers of each hand. On a keyboard, D, F, J and K work too.</p>`,
  finding: {
    summary: `<p>In 1987 Mary Jo Nissen and Peter Bullemer set up four lights and four keys and asked people to press the key under whichever light came on. Unknown to them, the lights followed a 10-step sequence that repeated over and over. People got steadily faster, and when the lights switched to a <b>random order</b>, their times jumped back up. They had learned the sequence.</p>
      <p>The striking part was who learned it. Many volunteers could not say there was a pattern at all, yet their fingers knew it. Patients with Korsakoff's amnesia, who could not remember the task from one session to the next, learned it too. Learning without awareness of what is learned is called <b>implicit learning</b>, and the serial reaction time task became its standard laboratory test.</p>
      <p>Your lights followed a hidden 12-step sequence of a kind designed by Paul Reed and Peter Johnson in 1994, in which every light is equally common and follows every other light equally often, so only the previous two lights predict the next. The fourth block switched to a different sequence of the same kind. The rise in your times there is your learning score. The questions at the end tested how much of it you could report or reproduce.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Sequence learning in this task is very robust: faster responses to a repeating sequence than to a new or random one have been found in hundreds of studies, in children, older adults, and patients with amnesia, and it is used widely in research on sleep, motor skill and the brain. Edwin Robertson's 2007 review describes it as one of the best-studied forms of skill learning.</p>
      <p>What remains contested is how implicit it really is. Sensitive tests of awareness, such as the generation and recognition tests developed by Arnaud Destrebecqz and Axel Cleeremans, often find that people know more than they say, and some researchers argue that a little explicit knowledge accounts for much of the learning. The effect is not in doubt; the claim that it happens entirely without awareness is.</p>`,
  },
  sources: [
    { text: 'Nissen, M. J., & Bullemer, P. (1987). Attentional requirements of learning: Evidence from performance measures. Cognitive Psychology, 19(1), 1–32.', url: 'https://doi.org/10.1016/0010-0285(87)90002-8' },
    { text: 'Reed, J., & Johnson, P. (1994). Assessing implicit learning with indirect tests: Determining what is learned about sequence structure. Journal of Experimental Psychology: Learning, Memory, and Cognition, 20(3), 585–594.', url: 'https://doi.org/10.1037/0278-7393.20.3.585' },
    { text: 'Destrebecqz, A., & Cleeremans, A. (2001). Can sequence learning be implicit? New evidence with the process dissociation procedure. Psychonomic Bulletin & Review, 8(2), 343–350.', url: 'https://doi.org/10.3758/BF03196171' },
    { text: 'Robertson, E. M. (2007). The serial reaction time task: Implicit motor skill learning? Journal of Neuroscience, 27(38), 10073–10075.', url: 'https://doi.org/10.1523/JNEUROSCI.2747-07.2007' },
  ],
  metric: {
    key: 'learning', label: 'Sequence learning', short: 'Sequence', unit: 'ms slower on the new sequence', better: 'up',
    fmt: (v) => `${Math.round(v)} ms`, ref: 0,
    note: 'How much slower you were when the hidden sequence was swapped for a new one. Each run uses a fresh sequence. Knowing there is a pattern can change how you learn it, so later runs measure something a little different from the first.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g stroke="currentColor" stroke-width="1.5"><rect x="34" y="44" width="56" height="62" rx="12" fill="#fff"/><rect x="100" y="44" width="56" height="62" rx="12" fill="#fff"/><rect x="166" y="44" width="56" height="62" rx="12" fill="currentColor"/><rect x="232" y="44" width="56" height="62" rx="12" fill="#fff"/></g><g fill="currentColor" opacity=".45"><circle cx="128" cy="124" r="3"/><circle cx="62" cy="124" r="3"/><circle cx="260" cy="124" r="3"/><circle cx="194" cy="124" r="4" opacity="1"/></g><path d="M128 30 q33 -16 66 0" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 4" opacity=".55"/></svg>`,

  async run(api) {
    const prior = (api.history || []).length > 0;
    const { trained, transfer, overlap } = chooseSequences(new Set(api.used()));
    api.markUsed([canon(trained)]);
    if (prior) {
      await api.screen({ eyebrow: 'Again', title: 'A new hidden sequence', body: '<p>You know now that the lights follow a repeating pattern. This run uses a <b>different</b> one. You can try to spot it or just respond as fast as you can; either way, the switch in block four shows how much you picked up.</p>', button: 'Continue' });
    }
    await api.screen({ eyebrow: 'Practice', title: 'Twelve to warm up', body: '<p>Tap whichever button lights up, as fast as you can. If you tap the wrong one, the light waits for the right one.</p>', button: 'Start practice' });
    const rnd = [];
    while (rnd.length < 12) { const x = Math.floor(Math.random() * 4); if (x !== rnd[rnd.length - 1]) rnd.push(x); }
    await runBlock(api, rnd, { feedback: true, p0: 0, p1: 0.04, label: 'Practice' });

    const blocks = [];
    let phase = Math.floor(Math.random() * 12);
    const span = (0.92 - 0.04) / PLAN.length;
    for (let b = 0; b < PLAN.length; b++) {
      await api.screen({
        eyebrow: `Block ${b + 1} of ${PLAN.length}`,
        title: b === 0 ? 'Now for real' : 'Ready for the next block?',
        body: b === 0 ? '<p>Same again, for longer. Keep both thumbs near the buttons and go as fast as you can without mistakes.</p>'
          : `<p>Your typical time in that block was <b>${ms(blocks[b - 1].med)}</b>. Take a breath, then carry on.</p>`,
        button: 'Start',
      });
      const seq = PLAN[b] === 'S' ? trained : transfer;
      const places = Array.from({ length: PER_BLOCK }, (_, i) => seq[(phase + i) % 12]);
      // Keep the trained sequence running on from where it stopped, so blocks join seamlessly.
      if (PLAN[b] === 'S') phase = (phase + PER_BLOCK) % 12;
      const trials = await runBlock(api, places, { p0: 0.04 + b * span, p1: 0.04 + (b + 1) * span, label: `Block ${b + 1} of ${PLAN.length}` });
      blocks.push({ type: PLAN[b], med: blockMedian(trials), err: trials.filter((t) => !t.ok).length });
    }

    const aware = await api.choose({
      eyebrow: 'A few questions', title: 'Did you notice anything about the order in which the lights came on?',
      options: [
        { label: 'No, it seemed random', value: 0 },
        { label: 'I had a vague sense of a pattern', value: 1 },
        { label: 'Yes, some of it repeated', value: 2 },
        { label: 'Yes, and I could say much of it', value: 3 },
      ],
    });
    await api.screen({
      eyebrow: 'Last part', title: 'In fact, there was a pattern',
      body: '<p>Most of the time, the lights followed a 12-step sequence that repeated over and over.</p><p>You will now see two lights flash in turn. Tap the button you think came <b>next</b> in the sequence. If you have no idea, go with your gut.</p>',
      button: 'Start',
    });
    const gen = await generationTest(api, trained);
    api.progress(1);
    const S = blocks.filter((b) => b.type === 'S');
    const around = [blocks[2].med, blocks[4].med].filter(Number.isFinite);
    const learning = Number.isFinite(blocks[3].med) && around.length ? blocks[3].med - mean(around) : null;
    const hits = gen.reduce((s, g) => s + g.hit, 0), reps = gen.reduce((s, g) => s + g.rep, 0);
    return {
      metrics: {
        learning,
        speedup: Number.isFinite(S[0].med) && Number.isFinite(blocks[2].med) ? S[0].med - blocks[2].med : null,
        generation: hits / gen.length,
      },
      data: { blocks, aware, hits, n: gen.length, reps, trained: trained.join(''), transfer: transfer.join(''), overlap },
    };
  },

  report(run, runs) {
    const d = run.data, m = run.metrics;
    const L = m.learning == null ? null : Math.round(m.learning);
    // Block medians as a line, with the swapped block marked.
    const w = 330, hh = 200, Lx = 44, R = w - 14, Tp = 16, B = hh - 40;
    const vals = d.blocks.map((b) => b.med).filter(Number.isFinite);
    let figure = '';
    if (vals.length >= 2) {
      const lo = Math.floor((Math.min(...vals) - 30) / 25) * 25, hi = Math.ceil((Math.max(...vals) + 30) / 25) * 25;
      const X = (i) => Lx + 10 + (i * (R - Lx - 20)) / (d.blocks.length - 1), Y = (v) => Tp + (1 - (v - lo) / (hi - lo)) * (B - Tp);
      const T = (x, y, s, o = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Outfit, sans-serif" ${o}>${s}</text>`;
      figure = `<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" role="img" aria-label="Typical time per block: ${d.blocks.map((b, i) => `block ${i + 1} ${ms(b.med)}`).join(', ')}">`;
      const ti = d.blocks.findIndex((b) => b.type === 'T');
      if (ti >= 0) figure += `<rect x="${(X(ti) - 22).toFixed(1)}" y="${Tp - 8}" width="44" height="${B - Tp + 8}" rx="8" fill="${C.redL}"/>`;
      for (const t of [lo, (lo + hi) / 2, hi]) figure += `<line x1="${Lx}" x2="${R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="${C.grid}"/>` + T(Lx - 6, Y(t) + 4, Math.round(t), `font-size="11" fill="${C.mute}" text-anchor="end"`);
      const pts = d.blocks.map((b, i) => (Number.isFinite(b.med) ? [X(i), Y(b.med)] : null));
      const path = pts.filter(Boolean).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
      figure += `<path d="${path}" fill="none" stroke="${C.teal}" stroke-width="2.2" stroke-linejoin="round"/>`;
      d.blocks.forEach((b, i) => {
        if (!pts[i]) return;
        const col = b.type === 'T' ? C.red : C.teal;
        figure += `<circle cx="${pts[i][0].toFixed(1)}" cy="${pts[i][1].toFixed(1)}" r="5" fill="${b.type === 'T' ? C.red : '#fff'}" stroke="${col}" stroke-width="1.8"/>`;
        figure += T(pts[i][0], B + 16, i + 1, `font-size="12" fill="${C.ink2}" text-anchor="middle"`);
        figure += T(pts[i][0], B + 31, b.type === 'T' ? 'new' : 'pattern', `font-size="11" fill="${b.type === 'T' ? C.red : C.mute}" text-anchor="middle"`);
      });
      figure += '</svg><div class="legend"><span>Typical time to tap in each block, in milliseconds</span></div>';
    }
    const back = Number.isFinite(d.blocks[4]?.med) && Number.isFinite(d.blocks[3]?.med) && d.blocks[4].med < d.blocks[3].med - 10;
    const verdict = L == null ? 'There were not enough clean trials to compare the blocks.'
      : L >= 40 ? `When the hidden sequence was swapped for a new one, you slowed by ${L} ms${back ? ', then sped up again when it returned' : ''}. Your hands had learned the pattern, just as in Nissen and Bullemer's study.`
      : L >= 15 ? `When the sequence was swapped, you slowed by ${L} ms: a small but real-looking sign that you had picked up some of the pattern.`
      : L > -15 ? `Swapping the sequence made little difference to your speed (${L} ms). The pattern used here is subtle, since only the last two lights predict the next, and this run is much shorter than most lab studies, so some people show little learning by block four.`
      : `You were ${-L} ms faster on the new sequence than on the trained one around it. That is unusual and most likely noise or a dip in concentration in the last block.`;
    const chance = 1 / 3;
    const gp = d.hits / d.n;
    const awareTxt = ['said the order seemed random', 'had a vague sense of a pattern', 'noticed some repetition', 'felt you could describe much of it'][d.aware] ?? '';
    const genTxt = ` Afterwards you ${awareTxt}. When asked to guess the next light, you chose the one from the sequence ${d.hits} times out of ${d.n} (${Math.round(gp * 100)}%), against about ${Math.round(chance * 100)}% by guessing.`;
    const dissoc = L != null && L >= 25 && d.aware <= 1 && gp < 0.5 ? ' Faster responses to the pattern with little ability to report or reproduce it is the classic sign of implicit learning.'
      : L != null && L >= 25 && gp >= 0.6 ? ' You could reproduce a good part of the sequence, so some of your learning was probably explicit, which is common and is the heart of the debate about this task.'
      : '';
    const prev = runs.filter((r) => r !== run && !r.practice && Number.isFinite(r.metrics?.learning));
    return {
      headline: L == null ? '<div class="headline-num">n/a</div>' : L >= 0 ? `<div class="headline-num">${L}<small>ms slower when the pattern changed</small></div>` : `<div class="headline-num">${-L}<small>ms faster when the pattern changed</small></div>`,
      figure,
      verdict: verdict + genTxt + dissoc,
      kv: [
        ['Speed-up from block 1 to block 3', m.speedup == null ? 'n/a' : `${Math.round(m.speedup)} ms`],
        ['Next light guessed from the sequence', `${d.hits} of ${d.n}`],
        ['Guesses that repeated the last light', `${d.reps}`],
        ['Wrong taps', `${d.blocks.reduce((s, b) => s + b.err, 0)} of ${d.blocks.length * PER_BLOCK}`],
        ...(prev.length ? [['Your average learning score before', ms(mean(prev.map((r) => r.metrics.learning)))]] : []),
      ],
      note: 'Some of the drop from block 1 to block 3 is ordinary practice, which is why the swap in block 4 is the real test: the new sequence had the same lights equally often, so only knowledge of the pattern can explain a slowdown there. Each block\'s figure rests on about 46 taps, so differences under about 20 ms could be noise.',
      showed: L == null ? null : L >= 20,
      summary: L == null ? 'Not enough data' : `${L >= 0 ? `${L} ms slower` : `${-L} ms faster`} when the pattern changed`,
    };
  },
};
