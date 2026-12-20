import { h } from '../kit.js';
import { mean, shuffle } from '../stats.js';
import { numberLine, C } from '../charts.js';

// Nine blocks scattered irregularly, in the spirit of Corsi's original board (not exact coordinates).
// Positions are the top-left corners on a 320 x 360 board; blocks are 52 units square.
const BOARD_W = 320, BOARD_H = 360, B = 52;
const BLOCKS = [[30, 258], [140, 290], [236, 244], [76, 176], [186, 166], [258, 112], [20, 66], [118, 92], [196, 24]];
const LIT_MS = 700, GAP_MS = 300;

function makeSeq(n) {
  return shuffle(BLOCKS.map((_, i) => i)).slice(0, n);
}

function board() {
  const wrap = h('div', { style: `position:relative;width:min(100%, 340px);aspect-ratio:${BOARD_W} / ${BOARD_H};margin:0 auto;background:var(--sunk);border-radius:18px` });
  const btns = BLOCKS.map(([x, y], i) => h('button', {
    type: 'button', 'data-v': String(i), 'aria-label': `Block ${i + 1}`,
    style: `position:absolute;left:${(x / BOARD_W) * 100}%;top:${(y / BOARD_H) * 100}%;width:${(B / BOARD_W) * 100}%;height:${(B / BOARD_H) * 100}%;border-radius:10px;border:1px solid #C9D2CE;background:#fff;box-shadow:0 1px 0 #C9D2CE;padding:0;transition:background-color .12s, transform .08s;touch-action:manipulation`,
  }));
  wrap.append(...btns);
  return { wrap, btns };
}

const light = (b, on, tone = 'var(--teal)') => { b.style.background = on ? tone : '#fff'; b.style.borderColor = on ? tone : '#C9D2CE'; };

/** Show the sequence, then collect taps. Resolves the tapped indices. */
async function trial(api, seq, { backward, label }) {
  const { wrap, btns } = board();
  const status = h('div', { style: 'text-align:center;font-size:15px;color:var(--ink2);min-height:24px', 'aria-live': 'polite' }, 'Watch');
  const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  btns.forEach((b) => { b.disabled = true; });
  api.show(h('div', { class: 'screen', style: 'gap:12px;animation:none' },
    h('div', { class: 'eyebrow teal', style: 'text-align:center' }, label), status, h('div', { style: 'flex:1;display:grid;place-items:center' }, wrap), fb));
  await api.wait(700);
  for (const i of seq) {
    light(btns[i], true);
    await api.wait(LIT_MS);
    light(btns[i], false);
    await api.wait(GAP_MS);
  }
  status.textContent = backward ? 'Now tap them in reverse order' : 'Now tap them in the same order';
  btns.forEach((b) => { b.disabled = false; });
  const taps = [];
  // Collect taps with the run API's pointerdown handling, one at a time.
  while (taps.length < seq.length) {
    const { v } = await api.respond(wrap);
    const i = +v;
    taps.push(i);
    light(btns[i], true, 'var(--teal-m)');
    await api.wait(160);
    light(btns[i], false);
  }
  btns.forEach((b) => { b.disabled = true; });
  const target = backward ? [...seq].reverse() : seq;
  const ok = taps.every((t, k) => t === target[k]);
  fb.className = `feedback ${ok ? 'ok' : 'bad'}`;
  fb.textContent = ok ? 'Correct' : 'Not quite';
  await api.wait(700);
  return ok;
}

async function block(api, { backward, p0, p1 }) {
  const tries = [];
  let len = 2, span = 0;
  while (len <= 9) {
    let correct = 0;
    for (let k = 0; k < 2; k++) {
      api.progress(p0 + Math.min(1, (len - 2) / 6) * (p1 - p0));
      const ok = await trial(api, makeSeq(len), { backward, label: `${backward ? 'Backwards' : 'Forwards'} · ${len} blocks` });
      tries.push({ len, ok });
      if (ok) correct++;
    }
    if (!correct) break;
    span = len; len++;
  }
  return { span, tries };
}

export default {
  id: 'corsi',
  title: 'Corsi blocks',
  category: 'memory',
  minutes: 4,
  blind: false,
  oneShot: false,
  hook: 'Watch the blocks light up, then tap the same path. How long a path can you hold?',
  intro: `<p>Nine blocks are scattered on a board. Some of them will light up, one after another. When they stop, tap the same blocks <b>in the same order</b>.</p>
    <p>Each length comes twice, starting with two blocks, and the path grows until you miss both tries at one length. Afterwards you can try the same thing backwards.</p>
    <p style="font-size:14px;color:var(--mute)">Try not to point along with your finger while you watch. Just remember the path.</p>`,
  finding: {
    summary: `<p>In 1972 Philip Corsi, a graduate student in Brenda Milner's lab at McGill University in Montreal, built a board of nine wooden blocks as a spatial counterpart to the digit span test. The examiner tapped a sequence of blocks and the person repeated it. Corsi found that patients with damage to the right temporal lobe had particular difficulty learning spatial sequences, a mirror of the verbal memory problems seen after left-sided damage.</p>
      <p>The task became a standard measure of <b>visuospatial working memory</b>, what Alan Baddeley and Graham Hitch called the "visuospatial sketchpad" in their influential 1974 model, alongside a separate loop for words and numbers. That separation is why people can have a long digit span and a short block span, or the reverse.</p>
      <p>In 2000 Roy Kessels and colleagues standardised the procedure and published norms: healthy adults had a mean block span of about <b>6</b> (6.2, with most people between 5 and 7).</p>`,
  },
  replication: {
    status: 'measure',
    text: `<p>The Corsi test is a measurement rather than a claim. It is used worldwide in neuropsychology, and block span reliably falls with age and after some kinds of brain injury. Typical adult spans are a block or so shorter than digit spans.</p>
      <p>Versions differ in board layout, timing and scoring, and touch-screen versions do not always give the same numbers as tapping real blocks, so compare yourself with yourself over time more than with the published norms. Backward block span is often close to forward span, a smaller gap than for digits.</p>`,
  },
  sources: [
    { text: 'Corsi, P. M. (1972). Human memory and the medial temporal region of the brain (Doctoral dissertation). McGill University.' },
    { text: 'Kessels, R. P. C., van Zandvoort, M. J. E., Postma, A., Kappelle, L. J., & de Haan, E. H. F. (2000). The Corsi Block-Tapping Task: Standardization and normative data. Applied Neuropsychology, 7(4), 252–258.', url: 'https://doi.org/10.1207/S15324826AN0704_8' },
    { text: 'Baddeley, A. D., & Hitch, G. (1974). Working memory. In G. H. Bower (Ed.), The psychology of learning and motivation (Vol. 8, pp. 47–89). Academic Press.', url: 'https://doi.org/10.1016/S0079-7421(08)60452-1' },
  ],
  metric: {
    key: 'forward', label: 'Corsi block span', short: 'Corsi', unit: 'blocks', better: 'up',
    fmt: (v) => `${Math.round(v * 10) / 10}`, axisFmt: (v) => `${Math.round(v)}`, band: [5, 7],
    note: 'The longest path you repeated correctly at least once. Healthy adults average about 6 in published norms, with most between 5 and 7. It varies by a block from day to day with focus and tiredness.',
  },
  art: (() => {
    const P = BLOCKS.map(([x, y]) => [34 + x * 0.78, 8 + y * 0.36]), lit = [6, 3, 4, 5];
    const c = (i) => `${(P[i][0] + 12).toFixed(1)} ${(P[i][1] + 12).toFixed(1)}`;
    return `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.4" opacity=".45">${P.map(([x, y], i) => (lit.includes(i) ? '' : `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="24" height="24" rx="5"/>`)).join('')}</g><path d="M${lit.map(c).join('L')}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 5"/><g fill="currentColor">${lit.map((i, k) => `<rect x="${P[i][0].toFixed(1)}" y="${P[i][1].toFixed(1)}" width="24" height="24" rx="5" opacity="${(1 - k * 0.2).toFixed(2)}"/>`).join('')}</g></svg>`;
  })(),

  async run(api) {
    await api.screen({ eyebrow: 'Forwards', title: 'Watch, then repeat', body: '<p>The first paths are short. Tap the blocks in the order they lit up.</p>', button: 'Start' });
    const fwd = await block(api, { backward: false, p0: 0, p1: 0.5 });
    const go = await api.screen({
      eyebrow: 'Part two', title: 'Backwards too?',
      body: `<p>Forward span: <b>${fwd.span}</b>. Next, the same task in <b>reverse</b>: tap the last block first and work back to the start. It takes about two minutes.</p>`,
      button: 'Do backwards', secondary: 'Finish here',
    });
    let bwd = null;
    if (go === 'primary') bwd = await block(api, { backward: true, p0: 0.5, p1: 1 });
    api.progress(1);
    return {
      metrics: { forward: fwd.span, ...(bwd ? { backward: bwd.span } : {}) },
      data: { fwd: fwd.tries, ...(bwd ? { bwd: bwd.tries } : {}) },
    };
  },

  report(run, runs) {
    const { forward, backward } = run.metrics;
    const hasB = backward != null;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.forward != null);
    const grid = (tries, y, label) => {
      let s = `<text x="0" y="${y + 4}" font-size="12" fill="${C.ink2}" font-family="Outfit">${label}</text>`;
      tries.forEach((t, i) => {
        const x = 86 + Math.floor(i / 2) * 28 + (i % 2) * 10;
        s += t.ok ? `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" rx="2" fill="${C.teal}"/>` : `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" rx="2" fill="none" stroke="${C.red}" stroke-width="1.5"/>`;
      });
      [...new Set(tries.map((t) => t.len))].forEach((L, i) => { s += `<text x="${91 + i * 28}" y="${y + 20}" font-size="10" fill="${C.mute}" text-anchor="middle" font-family="Outfit">${L}</text>`; });
      return s;
    };
    const tries = `<svg viewBox="0 0 330 ${hasB ? 96 : 44}" width="330" height="${hasB ? 96 : 44}" role="img" aria-label="Each try by path length: filled squares are right, outlined are wrong">${grid(run.data.fwd, 18, 'Forwards')}${hasB ? grid(run.data.bwd, 66, 'Backwards') : ''}</svg>`;
    const line = numberLine({
      min: 2, max: 9, fmt: (v) => `${v}`,
      marks: [{ v: 6.2, label: 'Adult average 6.2', color: C.faint, shape: 'ring' }, { v: forward, label: `You ${forward}`, color: C.teal, shape: 'tri' }],
      aria: `Your forward block span ${forward} compared with the adult average of 6.2`,
    });
    const verdict = forward >= 8 ? `A forward block span of ${forward} is well above the published average of about 6. Some people do this by grouping the path into shapes, like a zigzag or a triangle.`
      : forward >= 5 ? `A forward block span of ${forward} sits in the typical adult range of about 5 to 7 (average 6.2 in Kessels and colleagues' norms).`
      : `A forward block span of ${forward} is below the usual 5 to 7 today. Touch screens, tiredness and distraction easily cost a block; try again when fresh.`;
    const bText = hasB ? ` Backwards you managed ${backward}${backward >= forward ? ', as long as forwards, which is not unusual for blocks: reversing a path seems to cost less than reversing digits.' : `, ${forward - backward} shorter.`}` : '';
    return {
      headline: `<div style="display:flex;gap:28px"><div><div class="headline-num">${forward}</div><div style="font-size:13px;color:var(--mute);margin-top:4px">blocks forwards</div></div>${hasB ? `<div><div class="headline-num" style="color:var(--ink2)">${backward}</div><div style="font-size:13px;color:var(--mute);margin-top:4px">backwards</div></div>` : ''}</div>`,
      figure: `${line}${tries}`,
      verdict: `${verdict}${bText}`,
      kv: [
        ['Paths right, forwards', `${run.data.fwd.filter((t) => t.ok).length} of ${run.data.fwd.length}`],
        ...(prev.length ? [['Your best forward span', `${Math.max(forward, ...prev.map((r) => r.metrics.forward))}`], ['Your average before', `${Math.round(mean(prev.map((r) => r.metrics.forward)) * 10) / 10}`]] : []),
      ],
      note: 'Compare this with your digit span: block span taps the visuospatial side of working memory, digits the verbal side. Many people find one noticeably easier than the other.',
      showed: null,
      summary: hasB ? `${forward} forwards, ${backward} backwards` : `Block span ${forward}`,
    };
  },
};
