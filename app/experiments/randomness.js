import { h, trialLayout } from '../kit.js';
import { seeded } from '../stats.js';
import { C } from '../charts.js';

const N = 100;

/** Alternations, longest run, and switching after streaks, for a string like "HTTH...". */
export function analyse(seq) {
  let alt = 0, longest = seq.length ? 1 : 0, run = 1;
  const sw = { 1: [0, 0], 2: [0, 0], 3: [0, 0] }; // streak length so far (3 means 3+): [switches, chances]
  for (let i = 1; i < seq.length; i++) {
    const k = Math.min(3, run);
    sw[k][1]++;
    if (seq[i] !== seq[i - 1]) { alt++; sw[k][0]++; run = 1; } else { run++; if (run > longest) longest = run; }
  }
  const heads = [...seq].filter((c) => c === 'H').length;
  return { alt, altRate: seq.length > 1 ? (100 * alt) / (seq.length - 1) : NaN, longest, runs: seq.length ? alt + 1 : 0, heads, sw };
}

// What real coins do: 10,000 simulated sequences of 100 fair flips, computed once and kept.
let SIM = null;
function sims() {
  if (SIM) return SIM;
  const rng = seeded(20251220);
  const longest = new Array(N + 1).fill(0), alts = new Array(N).fill(0), K = 10000;
  for (let s = 0; s < K; s++) {
    let prev = -1, run = 0, max = 0, alt = 0;
    for (let i = 0; i < N; i++) {
      const c = rng() < 0.5 ? 1 : 0;
      if (c === prev) run++; else { if (prev !== -1) alt++; run = 1; }
      if (run > max) max = run;
      prev = c;
    }
    longest[max]++; alts[alt]++;
  }
  SIM = { longest, alts, K };
  return SIM;
}
const fracAltAtLeast = (a) => { const { alts, K } = sims(); let c = 0; for (let i = a; i < alts.length; i++) c += alts[i]; return c / K; };
const fracAltAtMost = (a) => { const { alts, K } = sims(); let c = 0; for (let i = 0; i <= a && i < alts.length; i++) c += alts[i]; return c / K; };
const fracLongestAtMost = (l) => { const { longest, K } = sims(); let c = 0; for (let i = 0; i <= l && i < longest.length; i++) c += longest[i]; return c / K; };

/** A simulated coin sequence for display, chosen to be typical (switching 45 to 55%, longest run 6 to 8). */
function coinSeq(seed) {
  for (let k = 0; k < 200; k++) {
    const rng = seeded(((seed >>> 0) + k * 7919) >>> 0 || 7);
    let s = ''; for (let i = 0; i < N; i++) s += rng() < 0.5 ? 'H' : 'T';
    const a = analyse(s);
    if (a.longest >= 6 && a.longest <= 8 && a.altRate >= 45 && a.altRate <= 55) return s;
  }
  return 'HTTHHHTHTTTHHTHTTTTHHTHHHHHHTTHTHTTHHTHTTTHTHHTTHHHTHTHTTTHHHTTHTHHTHHTTTTTTHTHHTHTTHHHTHTTHTHHTHHT';
}

/** Where the longest run starts. */
function longestAt(seq) {
  let best = 0, bestAt = 0, run = 1, at = 0;
  for (let i = 1; i <= seq.length; i++) {
    if (i < seq.length && seq[i] === seq[i - 1]) run++;
    else { if (run > best) { best = run; bestAt = at; } run = 1; at = i; }
  }
  return { at: bestAt, len: best };
}

function strip(seq, y, title, sub) {
  const per = 50, cw = 330 / per, gap = 1.2, rowH = 15;
  let s = `<text x="0" y="${y}" font-size="12.5" font-family="Outfit, sans-serif" fill="${C.ink}" font-weight="600">${title}</text>`;
  s += `<text x="330" y="${y}" font-size="11" font-family="Outfit, sans-serif" fill="${C.mute}" text-anchor="end">${sub}</text>`;
  const L = longestAt(seq);
  for (let i = 0; i < seq.length; i++) {
    const r = Math.floor(i / per), c = i % per;
    const x = c * cw, yy = y + 8 + r * (rowH + 8);
    s += `<rect x="${(x + gap / 2).toFixed(2)}" y="${yy}" width="${(cw - gap).toFixed(2)}" height="${rowH}" rx="1.5" fill="${seq[i] === 'H' ? C.teal : C.tealM}"/>`;
  }
  // Underline the longest run (it may wrap onto the second row).
  for (let i = L.at; i < L.at + L.len; i++) {
    const r = Math.floor(i / per), c = i % per;
    s += `<rect x="${(c * cw).toFixed(2)}" y="${y + 8 + r * (rowH + 8) + rowH + 2}" width="${cw.toFixed(2)}" height="2.5" fill="${C.ink}"/>`;
  }
  return s;
}

function histogram(yours, y0) {
  const { longest, K } = sims();
  const lo = 3, hi = 14, W = 330, Hh = 96;
  const bins = [];
  for (let v = lo; v <= hi; v++) bins.push({ v, n: v === hi ? longest.slice(hi).reduce((a, b) => a + b, 0) : longest[v] });
  const max = Math.max(...bins.map((b) => b.n));
  const bw = W / bins.length;
  let s = `<text x="0" y="${y0}" font-size="12.5" font-family="Outfit, sans-serif" fill="${C.ink}" font-weight="600">Longest run in 10,000 sets of 100 real flips</text>`;
  const base = y0 + 14 + Hh;
  bins.forEach((b, i) => {
    const hgt = (b.n / max) * Hh, x = i * bw;
    const me = yours >= hi ? b.v === hi : b.v === yours;
    s += `<rect x="${(x + 3).toFixed(1)}" y="${(base - hgt).toFixed(1)}" width="${(bw - 6).toFixed(1)}" height="${Math.max(1, hgt).toFixed(1)}" rx="3" fill="${me ? C.ink : C.tealM}"/>`;
    s += `<text x="${(x + bw / 2).toFixed(1)}" y="${base + 14}" font-size="11" font-family="Outfit, sans-serif" fill="${me ? C.ink : C.mute}" text-anchor="middle"${me ? ' font-weight="600"' : ''}>${b.v === hi ? `${hi}+` : b.v}</text>`;
    if (me) s += `<path d="M${(x + bw / 2 - 6).toFixed(1)} ${(base - hgt - 20).toFixed(1)} h12 l-6 9 z" fill="${C.ink}"/><text x="${(x + bw / 2).toFixed(1)}" y="${(base - hgt - 25).toFixed(1)}" font-size="11" font-family="Outfit, sans-serif" fill="${C.ink}" font-weight="600" text-anchor="middle">You</text>`;
    else if (b.n / K >= 0.005) s += `<text x="${(x + bw / 2).toFixed(1)}" y="${(base - hgt - 4).toFixed(1)}" font-size="9.5" font-family="Outfit, sans-serif" fill="${C.mute}" text-anchor="middle">${Math.round((100 * b.n) / K)}%</text>`;
  });
  if (yours < lo) s += `<text x="0" y="${base + 30}" font-size="11" font-family="Outfit, sans-serif" fill="${C.ink}">Yours: ${yours}, shorter than any shown here</text>`;
  return s;
}

const share = (x) => (x < 0.001 ? 'Fewer than 1 in 1,000' : x < 0.01 ? 'Under 1% of' : `Only ${Math.round(x * 100)}% of`);

export default {
  id: 'randomness',
  title: 'Producing randomness',
  cover: 'A hundred coin flips',
  category: 'judgement',
  minutes: 2,
  blind: true,
  oneShot: false,
  hook: 'Tap Heads or Tails 100 times, as if you were flipping a fair coin.',
  intro: `<p>Imagine tossing a fair coin 100 times. Tap <b>Heads</b> or <b>Tails</b> for each toss, so that the whole sequence looks just like one a real coin would produce.</p>
    <p>Don't use a real coin or any other aid. It takes about a minute.</p>
    <p style="font-size:14px;color:var(--mute)">On a keyboard you can use H and T.</p>`,
  finding: {
    summary: `<p>Psychologists have asked people to produce random sequences since the 1950s. In 1972 Willem Wagenaar reviewed this work and found the same pattern almost everywhere: people <b>switch too often</b> and avoid long runs. A real coin changes side about 50% of the time. People asked to act like one typically switch around 60% of the time, and rarely let the same side come up more than three or four times in a row.</p>
      <p>Real randomness is streakier than it feels. In 100 fair flips the longest run of the same side averages about <b>7</b>, and four times in five there is a run of 6 or more. A sequence without one looks random to us but is actually too tidy.</p>
      <p>This is the producing side of the <b>gambler's fallacy</b>: the sense that after a few heads, tails is "due". The coin has no memory, but we expect small stretches of a sequence to look balanced. Gamblers act on the same intuition: studies of casino roulette find players betting against streaks. In a related line of work, Ruma Falk and Clifford Konold found that people judge sequences that switch about 60% of the time as the most random-looking of all.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The over-alternation bias has been found in many studies over several decades and is easy to reproduce, as you may just have done. Raymond Nickerson's 2002 review in <i>Psychological Review</i> confirmed the pattern but questioned what it means: the instructions are often vague, people may be trying to make every short stretch look representative, and sequences can be "random" in more than one sense.</p>
      <p>The bias is not fixed. Allen Neuringer showed in 1986 that with feedback on statistical tests, people can learn to produce sequences that pass them. And in competitive games, where predictability is punished, people behave somewhat more randomly. Without feedback, though, nearly everyone over-alternates.</p>`,
  },
  sources: [
    { text: 'Wagenaar, W. A. (1972). Generation of random sequences by human subjects: A critical survey of literature. Psychological Bulletin, 77(1), 65–72.', url: 'https://doi.org/10.1037/h0032060' },
    { text: 'Falk, R., & Konold, C. (1997). Making sense of randomness: Implicit encoding as a basis for judgment. Psychological Review, 104(2), 301–318.', url: 'https://doi.org/10.1037/0033-295X.104.2.301' },
    { text: 'Nickerson, R. S. (2002). The production and perception of randomness. Psychological Review, 109(2), 330–357.', url: 'https://doi.org/10.1037/0033-295X.109.2.330' },
    { text: 'Neuringer, A. (1986). Can people behave "randomly?": The role of feedback. Journal of Experimental Psychology: General, 115(1), 62–75.', url: 'https://doi.org/10.1037/0096-3445.115.1.62' },
  ],
  metric: {
    key: 'alternation', label: 'Switching rate', short: 'Randomness', unit: '% of flips that switched side', better: null,
    fmt: (v) => `${Math.round(v)}%`, ref: 50,
    note: 'How often your next flip was the other side. A real coin switches 50% of the time, give or take about 10 points over 100 flips. Most people land around 60%. Getting closer to 50% means letting streaks happen.',
  },
  extra: {
    title: 'Try this',
    html: `<p>Next time, let yourself repeat a side four, five or six times in a row now and then. It will feel wrong, and that feeling is the bias.</p>`,
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true">${'HTTHHHTHTTHTHHHHTTHT'.split('').map((c, i) => { const x = 26 + (i % 10) * 30, y = 52 + Math.floor(i / 10) * 44; return c === 'H' ? `<circle cx="${x}" cy="${y}" r="11" fill="currentColor"/>` : `<circle cx="${x}" cy="${y}" r="10.25" fill="#fff" stroke="currentColor" stroke-width="1.5" opacity=".75"/>`; }).join('')}</svg>`,

  async run(api) {
    const layout = trialLayout({ buttons: [{ v: 'H', label: 'Heads' }, { v: 'T', label: 'Tails' }], tall: true });
    const count = h('div', { class: 'big-readout', 'aria-live': 'off' }, '0');
    const sub = h('div', { style: 'font-size:14px;color:var(--mute);text-align:center;margin-top:4px' }, `of ${N} flips`);
    layout.arena.replaceChildren(h('div', {}, count, sub));
    layout.resp.querySelectorAll('button').forEach((b) => { b.style.height = '108px'; b.style.fontSize = '19px'; });
    api.show(layout.root);
    const keys = { h: 'H', t: 'T' };
    let seq = '';
    const t0 = performance.now();
    while (seq.length < N) {
      const { v } = await api.respond(layout.resp, { keys });
      if (v !== 'H' && v !== 'T') continue;
      seq += v;
      count.textContent = String(seq.length);
      api.progress(0.02 + (seq.length / N) * 0.98);
    }
    const secs = Math.round((performance.now() - t0) / 1000);
    await api.wait(250);
    const a = analyse(seq);
    return {
      metrics: { alternation: a.altRate, longest: a.longest },
      data: { seq, secs },
    };
  },

  report(run, runs) {
    const seq = run.data.seq;
    const a = analyse(seq);
    const pAlt = fracAltAtLeast(a.alt), pAltLow = fracAltAtMost(a.alt), pShort = fracLongestAtMost(a.longest);
    const tooTidy = a.altRate > 50 && (pAlt < 0.05 || pShort < 0.05);
    const coin = coinSeq(run.t || 1);
    const c = analyse(coin);
    const H = 84 + 84 + 168;
    const figure = `<svg viewBox="0 0 330 ${H}" width="330" height="${H}" role="img" aria-label="Your sequence switched ${Math.round(a.altRate)}% of the time with a longest run of ${a.longest}. A real coin's sequence switched ${Math.round(c.altRate)}% with a longest run of ${c.longest}.">
      ${strip(seq, 14, 'Yours', `switched ${Math.round(a.altRate)}% · longest run ${a.longest}`)}
      ${strip(coin, 98, 'A real coin, simulated', `switched ${Math.round(c.altRate)}% · longest run ${c.longest}`)}
      ${histogram(a.longest, 184)}</svg>
      <div class="legend"><span><i style="background:${C.teal}"></i>heads</span><span><i style="background:${C.tealM}"></i>tails</span><span><i style="background:${C.ink};height:3px"></i>longest run</span></div>`;

    const sw = (k) => (a.sw[k][1] ? (100 * a.sw[k][0]) / a.sw[k][1] : NaN);
    const s1 = sw(1), s2 = (a.sw[2][0] + a.sw[3][0]) / Math.max(1, a.sw[2][1] + a.sw[3][1]) * 100;
    let verdict;
    if (a.heads === 0 || a.heads === N) verdict = 'You tapped the same side every time, so there is not much to analyse. Try again and aim for a sequence that looks like a real coin.';
    else if (tooTidy) verdict = `Your sequence switched sides ${Math.round(a.altRate)}% of the time, where a fair coin switches about 50%. ${pAlt < 0.05 ? `${share(pAlt)} real coin sequences switch that often.` : ''} Your longest run was ${a.longest}${pShort < 0.05 ? `. ${share(pShort)} real sequences have a longest run that short.` : ', against a typical 7 for a real coin.'} This is the classic pattern: too tidy to be random.`;
    else if (a.altRate < 50 && pAltLow < 0.05) verdict = `You switched sides only ${Math.round(a.altRate)}% of the time, less often than a real coin, with a longest run of ${a.longest}. That is the opposite of the usual bias: your sequence was streakier than chance.`;
    else verdict = `Your sequence switched sides ${Math.round(a.altRate)}% of the time with a longest run of ${a.longest}. That is within what real coins produce, which most people find surprisingly hard. ${a.altRate > 53 ? 'You still leaned slightly toward switching, in the usual direction.' : ''}`;
    verdict = verdict.replace(/\s+/g, ' ').trim();

    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.alternation != null);
    return {
      headline: `<div class="headline-num">${Math.round(a.altRate)}%<small>switches; a coin makes about 50%</small></div>`,
      figure,
      verdict,
      kv: [
        ['Switched after a single flip', isFinite(s1) ? `${Math.round(s1)}%` : 'n/a'],
        ['Switched after two or more in a row', a.sw[2][1] + a.sw[3][1] ? `${Math.round(s2)}%` : 'n/a'],
        ['A real coin, either way', '50%'],
        ['Runs of the same side', `${a.runs} (a coin: about 50)`],
        ['Heads', `${a.heads} of ${N}`],
        ...(prev.length ? [['Your switching rate before', `${Math.round(prev.reduce((s, r) => s + r.metrics.alternation, 0) / prev.length)}%`]] : []),
      ],
      note: 'If you switched more after a streak than after a single flip, that is the gambler\'s fallacy at work: a sense that the other side is "due". One sequence of 100 is a modest sample: a real coin\'s switching rate itself wanders between about 40% and 60%.',
      showed: a.heads === 0 || a.heads === N ? null : tooTidy,
      summary: `Switched ${Math.round(a.altRate)}%, longest run ${a.longest}`,
    };
  },
};
