import { h, Aborted } from '../kit.js';
import { shuffle } from '../stats.js';
import { C } from '../charts.js';

const W = 300, H = 340;
const BG = '#9AA3A0', WHITE = '#FFFFFF', BLACK = '#1C2321', CROSS = '#B23A33';
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

/** Four white and four black shapes (circles and squares), with random speeds and directions. */
function makeItems() {
  const items = [];
  const kinds = shuffle(['c', 'c', 's', 's']);
  for (const col of ['w', 'b']) for (let i = 0; i < 4; i++) {
    const r = 10, speed = 42 + Math.random() * 26, a = Math.random() * Math.PI * 2;
    items.push({ col, kind: kinds[i], r, x: r + Math.random() * (W - 2 * r), y: r + Math.random() * (H - 2 * r), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed });
  }
  // Avoid shapes that move almost straight along one axis, which bounce dully back and forth.
  for (const it of items) {
    const s = Math.hypot(it.vx, it.vy);
    if (Math.abs(it.vx) < s * 0.3) it.vx = Math.sign(it.vx || 1) * s * 0.3;
    if (Math.abs(it.vy) < s * 0.3) it.vy = Math.sign(it.vy || 1) * s * 0.3;
  }
  return items;
}

/**
 * Animate one round. cross: { start, dur } in seconds, or null. Resolves with the number of times a
 * white shape touched an edge. The simulation and the drawing use the same clock, so the count is exact.
 */
function animate(signal, host, seconds, cross, hold = 0) {
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Moving black and white shapes', style: 'width:min(100%,360px);max-height:100%;aspect-ratio:300/340;border-radius:14px;display:block' });
  svg.append(svgEl('rect', { x: 0, y: 0, width: W, height: H, rx: 12, fill: BG }));
  const items = makeItems();
  const nodes = items.map((it) => {
    const fill = it.col === 'w' ? WHITE : BLACK;
    const n = it.kind === 'c' ? svgEl('circle', { cx: 0, cy: 0, r: it.r, fill }) : svgEl('rect', { x: -it.r, y: -it.r, width: it.r * 2, height: it.r * 2, rx: 2, fill });
    svg.append(n); return n;
  });
  let crossNode = null;
  if (cross) {
    crossNode = svgEl('g', { fill: CROSS, visibility: 'hidden' });
    crossNode.append(svgEl('rect', { x: -15, y: -4, width: 30, height: 8, rx: 1.5 }), svgEl('rect', { x: -4, y: -15, width: 8, height: 30, rx: 1.5 }));
    svg.append(crossNode);
  }
  host.replaceChildren(svg);
  return new Promise((res, rej) => {
    let id, last = null, t = 0, bounces = 0, t0 = null;
    const onAbort = () => { cancelAnimationFrame(id); rej(new Aborted()); };
    if (signal.aborted) return onAbort();
    signal.addEventListener('abort', onAbort, { once: true });
    const draw = () => {
      items.forEach((it, i) => nodes[i].setAttribute('transform', `translate(${it.x.toFixed(1)} ${it.y.toFixed(1)})`));
      if (crossNode) {
        const u = (t - cross.start) / cross.dur;
        if (u >= 0 && u <= 1) {
          const x = W + 18 - u * (W + 36);
          crossNode.setAttribute('transform', `translate(${x.toFixed(1)} ${H / 2})`);
          crossNode.setAttribute('visibility', 'visible');
        } else crossNode.setAttribute('visibility', 'hidden');
      }
    };
    draw();
    const step = (now) => {
      if (t0 == null) t0 = now;
      if (now - t0 < hold * 1000) { id = requestAnimationFrame(step); return; } // shapes shown still first
      if (last == null) last = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; t += dt;
      for (const it of items) {
        it.x += it.vx * dt; it.y += it.vy * dt;
        if (it.x < it.r) { it.x = 2 * it.r - it.x; it.vx = Math.abs(it.vx); if (it.col === 'w') bounces++; }
        else if (it.x > W - it.r) { it.x = 2 * (W - it.r) - it.x; it.vx = -Math.abs(it.vx); if (it.col === 'w') bounces++; }
        if (it.y < it.r) { it.y = 2 * it.r - it.y; it.vy = Math.abs(it.vy); if (it.col === 'w') bounces++; }
        else if (it.y > H - it.r) { it.y = 2 * (H - it.r) - it.y; it.vy = -Math.abs(it.vy); if (it.col === 'w') bounces++; }
      }
      draw();
      if (t >= seconds) { signal.removeEventListener('abort', onAbort); return res(bounces); }
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
  });
}

async function round(api, { label, seconds, cross, task }) {
  const host = h('div', { style: 'width:100%;height:100%;display:grid;place-items:center' });
  api.show(h('div', { class: 'screen', style: 'gap:8px;animation:none' },
    h('div', { class: 'eyebrow', style: 'text-align:center' }, label),
    h('div', { class: 'arena', style: 'min-height:300px' }, host),
    h('div', { class: 'feedback', style: 'height:auto;min-height:22px' }, task)));
  // The shapes sit still for a moment before they start moving.
  return animate(api.signal, host, seconds, cross, 1);
}

const askCount = (api, n) => api.input({
  eyebrow: `Round ${n}`, title: 'How many bounces?', body: '<p>How many times did the <b>white</b> shapes touch the edges? Your best count is fine.</p>',
  type: 'number', placeholder: 'For example, 18', button: 'Continue',
  validate: (v) => (v < 0 || v > 300 || !Number.isInteger(v) ? 'A whole number, please.' : null),
});

const SHAPES = ['A cross', 'A circle', 'A triangle', 'A star', 'A letter', 'A square'];
const COLOURS = ['Red', 'White', 'Black', 'Grey', 'Teal', 'Yellow'];

async function askWhat(api, eyebrow) {
  const shape = await api.choose({ eyebrow, title: 'What shape was it?', body: '<p>Pick the closest. Guess if you are not sure.</p>', options: SHAPES.map((s) => ({ label: s, value: s })), columns: 2 });
  const colour = await api.choose({ eyebrow, title: 'What colour was it?', body: '<p>Pick the closest. Guess if you are not sure.</p>', options: COLOURS.map((c) => ({ label: c, value: c })), columns: 2 });
  return { shape, colour };
}

export default {
  id: 'inattentional-blindness',
  title: 'Inattentional blindness',
  cover: 'Count the bounces',
  category: 'attention',
  minutes: 2,
  blind: true,
  oneShot: true,
  hook: 'Keep count while shapes bounce around a box. Concentration test.',
  intro: `<p>Black and white shapes will bounce around inside a box. Your job is to count how many times the <b>white</b> shapes touch the edges. Ignore the black ones.</p>
    <p>Each round lasts about fifteen seconds. Count silently and carefully: accuracy is what matters.</p>
    <p style="font-size:14px;color:var(--mute)">Two rounds of counting, then a few questions. Hold the phone steady and keep your eyes on the box.</p>`,
  finding: {
    summary: `<p>You can look straight at something and not see it. In the 1990s Arien Mack and Irvin Rock flashed an unexpected shape while people judged which arm of a cross was longer. Many never noticed it, and they called this <b>inattentional blindness</b>.</p>
      <p>In 1999 Daniel Simons and Christopher Chabris made it famous. People counted basketball passes in a short video, and partway through someone in a gorilla suit walked through the game, stopped, thumped their chest and walked off. About <b>half</b> the counters never saw the gorilla.</p>
      <p>Steven Most and colleagues (2001) built the version you just did: count the bounces of the white shapes and ignore the black ones. On a later round a cross slid across the display for about five seconds. Whether people saw it depended on how much it resembled what they were attending to: a cross the colour of the tracked shapes was usually noticed, one like the ignored shapes was usually missed, and even a <b>red</b> cross, unlike anything else on screen, was missed by roughly a third of observers. Attention does not just sharpen what you look for; it actively filters out what you have decided to ignore.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Inattentional blindness has been reproduced many times, with videos, moving shapes, real-world walks and expert observers. In one well-known study, most radiologists searching lung scans for nodules missed a small gorilla image inserted into the scans. The basic effect is not in doubt.</p>
      <p>What is less clear is who misses things. Kreitz and colleagues (2015) found that noticing was poorly predicted by working memory or other cognitive abilities, so missing the unexpected says little about how capable or attentive a person is. And knowing about the effect does not protect you much: Simons (2010) found that people who knew the gorilla video and spotted the gorilla were no better at catching other unexpected changes in a new version.</p>`,
  },
  sources: [
    { text: 'Mack, A., & Rock, I. (1998). Inattentional blindness. MIT Press.' },
    { text: 'Simons, D. J., & Chabris, C. F. (1999). Gorillas in our midst: Sustained inattentional blindness for dynamic events. Perception, 28(9), 1059–1074.', url: 'https://doi.org/10.1068/p281059' },
    { text: 'Most, S. B., Simons, D. J., Scholl, B. J., Jimenez, R., Clifford, E., & Chabris, C. F. (2001). How not to be seen: The contribution of similarity and selective ignoring to sustained inattentional blindness. Psychological Science, 12(1), 9–17.', url: 'https://doi.org/10.1111/1467-9280.00303' },
    { text: 'Kreitz, C., Furley, P., Memmert, D., & Simons, D. J. (2015). Inattentional blindness and individual differences in cognitive abilities. PLoS ONE, 10(8), e0134675.', url: 'https://doi.org/10.1371/journal.pone.0134675' },
  ],
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="70" y="14" width="180" height="122" rx="10" fill="currentColor" opacity=".16"/><path d="M96 112 L70 74 L104 44" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 4"/><circle cx="104" cy="44" r="7" fill="#fff"/><path d="M186 40 L214 14 L238 34" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 4"/><rect x="180" y="34" width="13" height="13" rx="2" fill="#fff"/><circle cx="218" cy="104" r="7" fill="#fff"/><rect x="124" y="98" width="13" height="13" rx="2" fill="#fff"/><circle cx="150" cy="40" r="7" fill="currentColor"/><rect x="88" y="90" width="13" height="13" rx="2" fill="currentColor"/><circle cx="200" cy="70" r="7" fill="currentColor"/><rect x="226" y="52" width="13" height="13" rx="2" fill="currentColor"/><circle cx="70" cy="74" r="2.5" fill="#fff"/><circle cx="214" cy="14" r="2.5" fill="#fff"/></svg>`,

  async run(api) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await api.screen({ eyebrow: 'Before you start', title: 'This one needs movement', body: '<p>Your device asks for reduced motion, but this task only works with moving shapes. They move slowly and smoothly, with no flashing. You can stop at any time with the close button.</p>', button: 'Continue' });
    }
    // Round 1: counting only.
    api.progress(0.05);
    const actual1 = await round(api, { label: 'Round 1 of 2', seconds: 15, cross: null, task: 'Count the white bounces' });
    const count1 = await askCount(api, 1);
    api.progress(0.3);
    await api.screen({ eyebrow: 'Round 1', title: count1 === actual1 ? 'Exactly right' : 'Thanks', body: `<p>The white shapes touched the edges <b>${actual1}</b> times. You counted ${count1}. One more round, just the same.</p>`, button: 'Start round 2' });

    // Round 2: the critical round.
    const actual2 = await round(api, { label: 'Round 2 of 2', seconds: 15, cross: { start: 4.5, dur: 5.5 }, task: 'Count the white bounces' });
    const count2 = await askCount(api, 2);
    api.progress(0.55);
    const saw = await api.choose({
      eyebrow: 'One more question', title: 'Did you notice anything unusual?',
      body: '<p>On that last round, did you see anything other than the black and white shapes?</p>',
      options: [{ label: 'Yes', value: 'yes' }, { label: 'No', value: 'no' }], columns: 2,
    });
    let what = null;
    if (saw === 'yes') what = await askWhat(api, 'What you saw');
    const noticed = saw === 'yes' && (what.shape === 'A cross' || what.colour === 'Red');
    api.progress(0.7);

    // Round 3: full attention, so you can see what was there.
    await api.screen({ eyebrow: 'Last round', title: 'Now just watch', body: '<p>One short round more. This time there is nothing to count. Just watch the box and notice whatever you can.</p>', button: 'Start' });
    await round(api, { label: 'Just watch', seconds: 9, cross: { start: 2, dur: 5.5 }, task: 'No counting this time' });
    const sawCtrl = await api.choose({
      eyebrow: 'Just watch', title: 'Did anything new appear this time?', body: '<p>Anything other than the black and white shapes?</p>',
      options: [{ label: 'Yes', value: 'yes' }, { label: 'No', value: 'no' }], columns: 2,
    });
    let ctrl = null;
    if (sawCtrl === 'yes') ctrl = await askWhat(api, 'What you saw');
    const ctrlSeen = sawCtrl === 'yes' && (ctrl.shape === 'A cross' || ctrl.colour === 'Red');
    api.progress(1);
    return {
      metrics: { noticed: noticed ? 1 : 0 },
      data: { noticed, saidYes: saw === 'yes', shape: what?.shape ?? null, colour: what?.colour ?? null, count1, actual1, count2, actual2, ctrlSeen, ctrlSaidYes: sawCtrl === 'yes' },
      cond: noticed ? 'noticed' : 'missed',
    };
  },

  report(run) {
    const d = run.data;
    const err = d.actual2 ? Math.abs(d.count2 - d.actual2) / d.actual2 : 0;
    // A sketch of the critical round: the box, the shapes and the cross's path.
    const fig = `<svg viewBox="0 0 330 170" width="330" height="170" role="img" aria-label="The box you watched, with the path of a red cross that slid across the middle">
      <rect x="85" y="8" width="160" height="150" rx="10" fill="${BG}"/>
      <circle cx="115" cy="36" r="6" fill="#fff"/><rect x="190" y="30" width="12" height="12" rx="2" fill="#fff"/><circle cx="214" cy="128" r="6" fill="#fff"/><rect x="128" y="118" width="12" height="12" rx="2" fill="#fff"/>
      <circle cx="160" cy="34" r="6" fill="${BLACK}"/><rect x="100" y="104" width="12" height="12" rx="2" fill="${BLACK}"/><circle cx="196" cy="98" r="6" fill="${BLACK}"/><rect x="226" y="52" width="12" height="12" rx="2" fill="${BLACK}"/>
      <path d="M262 83 H74" stroke="${CROSS}" stroke-width="1.4" stroke-dasharray="3 4"/><path d="M80 78 l-7 5 l7 5" fill="none" stroke="${CROSS}" stroke-width="1.4"/>
      <g fill="${CROSS}"><rect x="186" y="79" width="22" height="7" rx="1.5"/><rect x="193.5" y="71.5" width="7" height="22" rx="1.5"/></g>
      <text x="165" y="168" font-size="11" fill="${C.mute}" text-anchor="middle" font-family="Outfit, sans-serif">A red cross slid right to left across the middle for about five seconds</text>
    </svg>`;
    const verdict = d.noticed
      ? `You noticed the red cross while counting, like roughly two thirds of observers in a similar condition of Most's study. Its colour set it apart from both the shapes you tracked and the ones you ignored, which helps.`
      : d.saidYes
        ? `You sensed something, but did not pick out a red cross. That counts as a miss in the original studies, which asked people to describe what they saw. The cross crossed the middle of the box for about five seconds while your attention was locked on the white shapes.`
        : `You missed it. While you were counting, a red cross slid across the middle of the box for about five seconds, in plain view. You are in good company: roughly a third of Most's observers missed a red cross like this, and about half of Simons and Chabris's missed a gorilla.`;
    const ctrlLine = d.noticed ? '' : d.ctrlSeen ? ' When you were simply watching in the last round, you saw it, which shows it was easy to see once attention was free.' : d.ctrlSaidYes ? '' : ' Even in the last round you did not report it, so it may have been hard to see on your screen; try with the brightness up.';
    const countNote = err > 0.35 ? 'Your count on the critical round was well off the true number. Some people miss less when they are not really concentrating on the counting task, so this result may say less than usual.' : '';
    return {
      headline: d.noticed ? '<div class="headline-num">Saw it<small>the red cross</small></div>' : '<div class="headline-num">Missed it<small>the red cross</small></div>',
      figure: fig,
      verdict: verdict + ctrlLine,
      kv: [
        ['Round 1 count', `${d.count1} (actual ${d.actual1})`],
        ['Round 2 count', `${d.count2} (actual ${d.actual2})`],
        ['Said they saw something', d.saidYes ? `Yes${d.shape ? `: ${d.shape.toLowerCase()}, ${d.colour.toLowerCase()}` : ''}` : 'No'],
        ['Saw it when just watching', d.ctrlSeen ? 'Yes' : 'No'],
      ],
      note: [countNote, 'Now that you know, a repeat run is no longer a fair test, so later runs are saved as practice. One person either sees it or not on the day; the percentages only appear across many people.'].filter(Boolean).join(' '),
      showed: !d.noticed,
      summary: d.noticed ? 'Noticed the unexpected red cross' : 'Missed the unexpected red cross',
    };
  },
};
