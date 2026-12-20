import { h } from '../kit.js';
import { mean, shuffle, fit, seeded } from '../stats.js';
import { bars, C } from '../charts.js';

// ---------- An invented script, generated from a seed so a run stores numbers, not pictures ----------

const COLS = [22, 50, 78], ROWS = [18, 50, 82];
const pt = (i) => [COLS[i % 3], ROWS[Math.floor(i / 3)]];
function neighbours(i) {
  const c = i % 3, r = Math.floor(i / 3), out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const cc = c + dc, rr = r + dr;
    if (cc >= 0 && cc < 3 && rr >= 0 && rr < 3) out.push(rr * 3 + cc);
  }
  return out;
}

/** Build one glyph: two or three pen strokes along a 3 by 3 grid, some curved, sometimes a dot. */
export function makeGlyph(seed) {
  const rng = seeded(seed);
  for (let i = 0; i < 6; i++) rng();
  const segs = new Set(), touched = new Set();
  let d = '';
  const nStrokes = rng() < 0.45 ? 3 : 2;
  for (let s = 0; s < nStrokes; s++) {
    let cur = Math.floor(rng() * 9);
    const seen = new Set([cur]);
    touched.add(cur);
    let [x, y] = pt(cur);
    d += `M${x} ${y}`;
    const steps = 1 + Math.floor(rng() * 3);
    for (let k = 0; k < steps; k++) {
      const cand = neighbours(cur).filter((n) => !seen.has(n) && !segs.has([cur, n].sort().join('-')));
      if (!cand.length) break;
      const n = cand[Math.floor(rng() * cand.length)];
      const [nx, ny] = pt(n);
      if (rng() < 0.28) {
        const mx = (x + nx) / 2, my = (y + ny) / 2, len = Math.hypot(nx - x, ny - y), side = rng() < 0.5 ? -1 : 1;
        d += `Q${(mx - ((ny - y) / len) * 13 * side).toFixed(1)} ${(my + ((nx - x) / len) * 13 * side).toFixed(1)} ${nx} ${ny}`;
      } else d += `L${nx} ${ny}`;
      segs.add([cur, n].sort().join('-'));
      seen.add(n); touched.add(n);
      cur = n; x = nx; y = ny;
    }
  }
  const free = [...Array(9).keys()].filter((i) => !touched.has(i));
  const dot = free.length && rng() < 0.3 ? pt(free[Math.floor(rng() * free.length)]) : null;
  const cols = new Set([...touched].map((i) => i % 3)).size, rows = new Set([...touched].map((i) => Math.floor(i / 3))).size;
  return { d, dot, sig: [...segs].sort().join('|'), nSeg: segs.size, ok: segs.size >= 3 && segs.size <= 6 && cols >= 2 && rows >= 2 };
}

export function glyphSVG(seed, size = 150, color = 'currentColor', sw = 7) {
  const g = makeGlyph(seed);
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" style="width:${size}px;height:${size}px" aria-hidden="true"><path d="${g.d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>${g.dot ? `<circle cx="${g.dot[0]}" cy="${g.dot[1]}" r="${(sw * 0.8).toFixed(1)}" fill="${color}"/>` : ''}</svg>`;
}

/** n distinct, well-formed glyph seeds. */
function freshSeeds(n, rng = Math.random) {
  const out = [], sigs = new Set();
  for (let guard = 0; out.length < n && guard < 5000; guard++) {
    const seed = 1 + Math.floor(rng() * 2 ** 31);
    const g = makeGlyph(seed);
    if (!g.ok || sigs.has(g.sig)) continue;
    sigs.add(g.sig); out.push(seed);
  }
  return out;
}

const FREQS = [0, 1, 3, 9];
const PER_FREQ = 4;
const FLABEL = { 0: 'Never', 1: 'Once', 3: '3 times', 9: '9 times' };
const ART_SEEDS = (() => { const r = seeded(20261220); return freshSeeds(5, r); })();

/** Order the exposures so the same symbol never appears twice in a row. */
function exposureOrder(items) {
  const base = items.flatMap((it, i) => Array(it.f).fill(i));
  for (let tries = 0; tries < 400; tries++) {
    const list = shuffle(base);
    if (list.every((v, i) => i === 0 || v !== list[i - 1])) return list;
  }
  return shuffle(base);
}

function score(items) {
  const xs = items.map((it) => Math.log2(it.f + 1)), ys = items.map((it) => it.like);
  const f = fit(xs, ys);
  const by = FREQS.map((fr) => ({ f: fr, like: mean(items.filter((it) => it.f === fr).map((it) => it.like)) }));
  return { slope: isFinite(f.slope) ? f.slope : 0, r: isFinite(f.r) ? f.r : 0, by };
}

export default {
  id: 'mere-exposure',
  title: 'The mere exposure effect',
  cover: 'Strange symbols',
  category: 'self',
  minutes: 3,
  blind: true,
  oneShot: true,
  hook: 'Symbols from an invented script flash by. Then you say what you make of them.',
  intro: `<p>Symbols from an invented alphabet will appear one at a time, about a second each. You don't need to do anything with them: just <b>look at each one</b> carefully as it appears.</p>
    <p>Afterwards you will give your impression of some symbols. Go with your gut; there are no right answers.</p>
    <p style="font-size:14px;color:var(--mute)">About a minute of looking, then about a minute of answering.</p>`,
  finding: {
    summary: `<p>In 1968 Robert Zajonc showed volunteers things they had never seen before, such as made-up words that looked Turkish, characters that looked Chinese, and photographs of strangers' faces. Some appeared once, some 2, 5, 10 or 25 times, and some not at all.</p>
      <p>Afterwards people rated how much they liked each one, or, for the characters, guessed whether it meant something good or bad. <b>The more often something had been shown, the more positively it was rated</b>, with liking climbing roughly in step with the logarithm of the number of exposures. Nothing about the items changed; only their familiarity did.</p>
      <p>Zajonc called this the <b>mere exposure effect</b>: simply encountering something repeatedly makes us warm to it. It helps explain why advertising jingles work, why we often prefer our own mirror image, and why new music can take a few listens to grow on you.</p>`,
  },
  replication: {
    status: 'replicated',
    label: 'Replicated, with limits',
    text: `<p>The basic effect is well established. Robert Bornstein's 1989 meta-analysis of about two hundred experiments found it reliably, and found it <b>stronger for brief exposures</b> and when people could not consciously recognise what they had seen. Later studies showed the effect even for images flashed too quickly to be seen at all.</p>
      <p>It has limits. A 2017 meta-analysis by Matt Montoya and colleagues, covering 268 exposure curves from 81 articles, found an <b>inverted U</b>: liking rises over the first exposures, then levels off and eventually falls as repetition turns into boredom. How strong it is also depends on the material and on how the exposures are spaced.</p>
      <p>So it is a real but modest nudge, largest for novel, neutral things seen briefly and not too often, which is what you just saw.</p>`,
  },
  sources: [
    { text: 'Zajonc, R. B. (1968). Attitudinal effects of mere exposure. Journal of Personality and Social Psychology, 9(2, Pt. 2), 1–27.', url: 'https://doi.org/10.1037/h0025848' },
    { text: 'Bornstein, R. F. (1989). Exposure and affect: Overview and meta-analysis of research, 1968–1987. Psychological Bulletin, 106(2), 265–289.', url: 'https://doi.org/10.1037/0033-2909.106.2.265' },
    { text: 'Montoya, R. M., Horton, R. S., Vevea, J. L., Citkowicz, M., & Lauber, E. A. (2017). A re-examination of the mere exposure effect: The influence of repeated exposure on recognition, familiarity, and liking. Psychological Bulletin, 143(5), 459–498.', url: 'https://doi.org/10.1037/bul0000085' },
  ],
  art: `<svg viewBox="0 0 320 150" aria-hidden="true">${ART_SEEDS.map((s, i) => `<g transform="translate(${12 + i * 60} ${38 + (i % 2) * 10}) scale(.58)" opacity="${[0.35, 0.6, 1, 0.6, 0.35][i]}">${glyphSVG(s, 100, 'currentColor', 8).replace(/<svg[^>]*>/, '').replace('</svg>', '')}</g>`).join('')}</svg>`,

  async run(api) {
    const seeds = shuffle(freshSeeds(FREQS.length * PER_FREQ));
    const freqs = shuffle(FREQS.flatMap((f) => Array(PER_FREQ).fill(f)));
    const items = seeds.map((seed, i) => ({ seed, f: freqs[i] }));
    const seq = exposureOrder(items);

    const box = h('div', { style: 'width:190px;height:190px;border-radius:20px;background:var(--card);border:1px solid var(--line);display:grid;place-items:center;color:var(--ink)' });
    const count = h('div', { class: 'eyebrow', style: 'text-align:center' }, 'Look at each symbol');
    api.show(h('div', { class: 'screen', style: 'align-items:center;justify-content:center;gap:18px;animation:none' }, count, box));
    await api.wait(900);
    for (let i = 0; i < seq.length; i++) {
      box.innerHTML = glyphSVG(items[seq[i]].seed, 150);
      await api.frame();
      await api.wait(1000);
      box.innerHTML = '';
      api.progress((i + 1) / seq.length * 0.55);
      await api.wait(260);
    }

    await api.screen({ eyebrow: 'Part two', title: 'Your impressions', body: '<p>You will now see symbols from the same script, one at a time. For each, say <b>how much you like the look of it</b>.</p><p>Go with your first reaction. There are no right answers.</p>', button: 'Start' });
    const order = shuffle(items.map((_, i) => i));
    for (let k = 0; k < order.length; k++) {
      const it = items[order[k]];
      api.progress(0.58 + (k / order.length) * 0.42);
      it.like = await api.scale({
        eyebrow: `${k + 1} of ${order.length}`, title: 'How much do you like this symbol?',
        figure: `<div style="display:grid;place-items:center;padding:8px 0"><div style="width:170px;height:170px;border-radius:20px;background:var(--card);border:1px solid var(--line);display:grid;place-items:center;color:var(--ink)">${glyphSVG(it.seed, 136)}</div></div>`,
        n: 7, low: 'Not at all', high: 'Very much',
      });
    }
    api.progress(1);
    const s = score(items);
    return {
      metrics: { slope: s.slope, r: s.r, gap: s.by[3].like - s.by[0].like },
      data: { items: items.map(({ seed, f, like }) => ({ seed, f, like })) },
    };
  },

  report(run) {
    const items = run.data.items;
    const s = score(items);
    const gap = s.by[3].like - s.by[0].like;
    const shade = ['#CBD3CF', C.tealM, '#6FA8A2', C.teal];
    const figure = bars({
      items: s.by.map((b, i) => ({ label: FLABEL[b.f], value: b.like, color: shade[i], sub: i === 0 ? 'unseen' : 'seen' })),
      fmt: (v) => v.toFixed(1), min: 0, max: 7, ref: 4,
      aria: `Average liking, 1 to 7: ${s.by.map((b) => `${FLABEL[b.f].toLowerCase()} ${b.like.toFixed(1)}`).join(', ')}`,
    });
    const sorted = [...items].sort((a, b) => b.like - a.like || b.f - a.f);
    const top = sorted[0], bottom = sorted[sorted.length - 1];
    const chip = (it, label) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px;border:1px solid var(--line);border-radius:12px;background:#fff"><div style="color:var(--ink)">${glyphSVG(it.seed, 56, 'currentColor')}</div><div style="font-size:12px;color:var(--mute);text-align:center;line-height:1.35">${label}<br>shown ${it.f === 0 ? 'never' : it.f === 1 ? 'once' : `${it.f} times`}, rated ${it.like}</div></div>`;
    const pair = `<div style="display:flex;gap:10px;margin-top:10px">${chip(top, 'Liked most')}${chip(bottom, 'Liked least')}</div>`;
    const showed = s.slope > 0;
    const sgn = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`;
    const verdict = s.slope > 0.25 && gap > 0.5
      ? `The more often a symbol had flashed past, the more you liked it: symbols shown nine times averaged ${s.by[3].like.toFixed(1)} out of 7, against ${s.by[0].like.toFixed(1)} for ones you had never seen. That is Zajonc's pattern, and it happened even though every symbol was meaningless and the repetitions looked like filler.`
      : showed
        ? `Your liking crept up a little with exposure (${s.by[0].like.toFixed(1)} for unseen symbols, ${s.by[3].like.toFixed(1)} for those shown nine times). The direction matches Zajonc's finding, though with four symbols at each level a small difference like this could be chance.`
        : `Repetition did not make you like the symbols more this time (${s.by[0].like.toFixed(1)} for unseen ones, ${s.by[3].like.toFixed(1)} for those shown nine times). That happens: the effect is modest, and with only four symbols per level, one striking shape can swing an average.`;
    return {
      headline: `<div class="headline-num">${sgn(gap)}<small>points of liking, seen nine times versus never</small></div>`,
      figure: `${figure}<div class="legend"><span>Average liking, 1 to 7, by how often each symbol was shown first. Dashed line: the middle of the scale.</span></div>${pair}`,
      verdict,
      kv: [
        ...s.by.map((b) => [`Shown ${FLABEL[b.f].toLowerCase()}`, `${b.like.toFixed(1)} of 7`]),
        ['Correlation of liking with exposure', s.r.toFixed(2)],
      ],
      note: 'The flashing symbols were not filler. Each was assigned at random to appear never, once, three times or nine times, and the question was whether familiarity alone would make you like it more. Every symbol was generated fresh for you, so a repeat run uses new ones, but now that you know the trick your ratings may not be as innocent.',
      showed,
      summary: `Liking ${s.by[0].like.toFixed(1)} unseen, ${s.by[3].like.toFixed(1)} after nine showings`,
    };
  },
};
