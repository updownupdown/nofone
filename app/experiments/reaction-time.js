import { h } from '../kit.js';
import { median, mean, sd, cleanRTs } from '../stats.js';
import { C } from '../charts.js';

const N_TRIALS = 20;
const WAIT_BG = '#DCE2DF';

/** Foreperiod: 1 to 4 s, mostly short, with a long tail, so the moment of change is hard to predict. */
const foreperiod = () => 1000 + Math.min(3000, -Math.log(1 - Math.random()) * 1100);

const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * p, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };

async function block(api, n, { label, p0 = 0, p1 = 1 }) {
  const msg = h('div', { style: 'font-size:22px;font-weight:500;color:var(--ink2);pointer-events:none;text-align:center;line-height:1.3' }, 'Wait for teal');
  const sub = h('div', { style: 'font-size:13px;color:var(--mute);pointer-events:none;margin-top:6px' }, '');
  const panel = h('button', {
    type: 'button', 'data-v': 'tap', 'aria-label': 'Tap when the circle turns teal',
    style: `width:min(80vw,320px);aspect-ratio:1;border-radius:50%;border:none;background:${WAIT_BG};display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:manipulation;transition:none`,
  }, msg, sub);
  const top = h('div', { class: 'eyebrow', style: 'text-align:center' }, label);
  api.show(h('div', { class: 'screen', style: 'gap:8px;animation:none' }, top, h('div', { class: 'arena' }, panel), h('div', { class: 'feedback' }, 'Tap anywhere on the circle')));
  const setWait = (text = 'Wait for teal', s = '') => { panel.style.background = WAIT_BG; msg.style.color = 'var(--ink2)'; msg.textContent = text; sub.textContent = s; };
  const keys = { ' ': 'tap', enter: 'tap' };
  const out = [];
  let early = 0;
  while (out.length < n) {
    setWait('Wait for teal', `${out.length + 1} of ${n}`);
    await api.wait(500);
    const fp = foreperiod();
    const pre = await api.respond(panel, { timeout: fp, keys });
    if (pre.v != null) {
      early++;
      setWait('Too soon', 'Wait for the colour to change');
      panel.animate?.([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 220 });
      await api.wait(1100);
      continue;
    }
    panel.style.background = C.teal; msg.style.color = '#fff'; msg.textContent = 'Tap'; sub.textContent = '';
    const t0 = await api.frame();
    const { v, rt } = await api.respond(panel, { t0, timeout: 2000, keys });
    if (v == null) {
      out.push({ rt: null, fp: Math.round(fp) });
      setWait('Missed', 'Tap as soon as it turns teal');
      await api.wait(1000);
    } else if (rt < 100) {
      // Faster than a human can react to the change: a lucky anticipation, so redo it.
      early++;
      setWait('Too soon', 'That was a guess, not a reaction');
      await api.wait(1100);
      continue;
    } else {
      out.push({ rt: Math.round(rt), fp: Math.round(fp) });
      panel.style.background = '#fff'; msg.style.color = 'var(--teal)'; msg.textContent = `${Math.round(rt)} ms`;
      await api.wait(700);
    }
    api.progress(p0 + (out.length / n) * (p1 - p0));
  }
  return { trials: out, early };
}

export default {
  id: 'reaction-time',
  title: 'Simple reaction time',
  category: 'attention',
  minutes: 2,
  blind: false,
  oneShot: false,
  hook: 'Tap the moment the circle turns teal. How fast are you, really?',
  intro: `<p>A grey circle will fill the screen. After a random wait, it turns <b>teal</b>. Tap it as fast as you can.</p>
    <p>Tap too early and that try is thrown out and repeated, so there is no point guessing. Hold the phone the way you normally do, with your thumb ready.</p>
    <p style="font-size:14px;color:var(--mute)">20 taps after three practice ones. A keyboard space bar works too.</p>`,
  finding: {
    summary: `<p>Reaction time is one of psychology's oldest measurements. In the 1860s the Dutch physiologist Franciscus Donders used it to estimate how long mental steps take. In 1884 Francis Galton set up his Anthropometric Laboratory in London, where thousands of visitors paid to have their height, grip, eyesight and reaction time recorded. He reported visual reaction times below 190 ms in young people.</p>
      <p>Modern estimates are a little slower. In a careful 2015 study, David Woods and colleagues measured adults aged 18 to 65 on a computer whose own delays they had calibrated. The average simple reaction time was <b>231 ms</b>, or about 213 ms once the screen and mouse delays were subtracted, and the youngest group averaged about 218 ms. Reaction time slowed by about half a millisecond for each year of age.</p>
      <p>Most of that time is not your muscles. Light takes a few tens of milliseconds to become a signal in the visual brain, deciding to act takes more, and the command to the thumb takes the rest.</p>`,
  },
  replication: {
    status: 'measure',
    text: `<p>This is a measurement, not a claim, and it is a well-studied one. Simple reaction time to a light is typically around 200 to 250 ms in young adults on good laboratory equipment, slows gradually with age, and is slower when you are tired, distracted or unwell.</p>
      <p>Comparisons across eras are tricky. A claim that Victorians were faster than us, based on Galton's figures, has been disputed: Woods and colleagues argued that equipment delays and Galton's way of scoring explain much of the gap, while others defend the slowing. The lesson for you is the same: hardware matters. A phone's touch screen and display add delays of their own, often tens of milliseconds, so results here commonly land between about 250 and 350 ms. Compare yourself with yourself on the same phone.</p>`,
  },
  sources: [
    { text: 'Woods, D. L., Wyma, J. M., Yund, E. W., Herron, T. J., & Reed, B. (2015). Factors influencing the latency of simple reaction time. Frontiers in Human Neuroscience, 9, 131.', url: 'https://doi.org/10.3389/fnhum.2015.00131' },
    { text: 'Woodley of Menie, M. A., te Nijenhuis, J., & Murphy, R. (2015). The Victorians were still faster than us. Commentary: Factors influencing the latency of simple reaction time. Frontiers in Human Neuroscience, 9, 452.', url: 'https://doi.org/10.3389/fnhum.2015.00452' },
  ],
  metric: {
    key: 'median', label: 'Simple reaction time', short: 'Reaction', unit: 'median ms, lower is faster', better: 'down',
    fmt: (v) => `${Math.round(v)} ms`,
    note: 'Your median time from the colour change to your tap. On phones this usually lands somewhere around 250 to 350 ms, because the screen and touch sensor add their own delays. Sleep, caffeine, time of day and which phone you use all move it, so compare runs on the same device.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><circle cx="118" cy="75" r="46" fill="currentColor"/><circle cx="118" cy="75" r="56" fill="none" stroke="currentColor" stroke-width="1" opacity=".3"/><g stroke="currentColor" stroke-linecap="round"><line x1="196" y1="75" x2="292" y2="75" stroke-width="1.2" opacity=".4"/><line x1="214" y1="68" x2="214" y2="82" stroke-width="2" opacity=".35"/><line x1="226" y1="66" x2="226" y2="84" stroke-width="2" opacity=".55"/><line x1="232" y1="64" x2="232" y2="86" stroke-width="2.4"/><line x1="241" y1="66" x2="241" y2="84" stroke-width="2" opacity=".55"/><line x1="262" y1="68" x2="262" y2="82" stroke-width="2" opacity=".35"/></g><text x="232" y="108" font-family="Outfit" font-size="12" fill="currentColor" text-anchor="middle" opacity=".8">ms</text></svg>`,

  async run(api) {
    await api.screen({ eyebrow: 'Practice', title: 'Three to warm up', body: '<p>Wait for the circle to turn teal, then tap it as fast as you can.</p>', button: 'Start practice' });
    await block(api, 3, { label: 'Practice', p0: 0.02, p1: 0.12 });
    await api.screen({ eyebrow: 'Now for real', title: 'Twenty taps', body: '<p>Stay relaxed and keep your thumb close to the screen. Each tap is shown to you, but only the middle of the spread really counts.</p>', button: 'Start' });
    const { trials, early } = await block(api, N_TRIALS, { label: 'Reaction time', p0: 0.12, p1: 1 });
    const valid = trials.map((t) => t.rt).filter((x) => x != null);
    const clean = cleanRTs(valid, 100, 2000);
    const med = clean.length ? median(clean) : NaN;
    return {
      metrics: { median: Number.isFinite(med) ? med : null, sd: sd(clean) },
      data: {
        rts: trials.map((t) => t.rt), clean: clean.length, early, lapses: trials.filter((t) => t.rt == null).length,
        mean: clean.length ? mean(clean) : null, q1: q(clean, 0.25), q3: q(clean, 0.75), min: clean.length ? Math.min(...clean) : null, max: clean.length ? Math.max(...clean) : null,
      },
    };
  },

  report(run, runs) {
    const d = run.data, m = run.metrics;
    const med = Math.round(m.median ?? 0);
    const rts = d.rts.filter((x) => x != null);
    // Dot strip of every tap, with the median and middle half marked.
    const lo = Math.min(150, ...rts), hi = Math.max(500, ...rts.map((x) => Math.min(x, 900)));
    const w = 330, ht = 120, L = 16, R = w - 16, Y0 = 62;
    const X = (v) => L + ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (R - L);
    let fig = `<svg viewBox="0 0 ${w} ${ht}" width="${w}" height="${ht}" role="img" aria-label="Each of your taps, from ${Math.round(d.min)} to ${Math.round(d.max)} ms, median ${med} ms">`;
    if (Number.isFinite(d.q1) && Number.isFinite(d.q3)) fig += `<rect x="${X(d.q1).toFixed(1)}" y="${Y0 - 26}" width="${Math.max(2, X(d.q3) - X(d.q1)).toFixed(1)}" height="52" rx="6" fill="${C.tealL}"/>`;
    fig += `<line x1="${L}" x2="${R}" y1="${Y0 + 34}" y2="${Y0 + 34}" stroke="${C.line}"/>`;
    const step = hi - lo > 600 ? 200 : 100;
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) fig += `<line x1="${X(v).toFixed(1)}" x2="${X(v).toFixed(1)}" y1="${Y0 + 31}" y2="${Y0 + 37}" stroke="${C.faint}"/><text x="${X(v).toFixed(1)}" y="${Y0 + 52}" font-size="11" fill="${C.mute}" text-anchor="middle" font-family="Outfit, sans-serif">${v}</text>`;
    // Spread overlapping dots into rows.
    const placed = [];
    for (const v of [...rts].sort((a, b) => a - b)) {
      const x = X(v);
      let row = 0;
      while (placed.some((p) => p.row === row && Math.abs(p.x - x) < 8)) row++;
      placed.push({ x, row });
      const y = Y0 - 4 + (row % 2 ? 1 : -1) * Math.ceil(row / 2) * 9;
      fig += `<circle cx="${x.toFixed(1)}" cy="${Math.max(12, Math.min(Y0 + 24, y)).toFixed(1)}" r="3.6" fill="${v > hi ? '#fff' : C.teal}" stroke="${C.teal}" stroke-width="1.2" opacity=".85"/>`;
    }
    if (Number.isFinite(m.median) && m.median > 0) fig += `<line x1="${X(m.median).toFixed(1)}" x2="${X(m.median).toFixed(1)}" y1="${Y0 - 34}" y2="${Y0 + 30}" stroke="${C.ink}" stroke-width="1.5"/><text x="${X(m.median).toFixed(1)}" y="${Y0 - 40}" font-size="11" fill="${C.ink}" text-anchor="middle" font-weight="600" font-family="Outfit, sans-serif">median ${med}</text>`;
    fig += '</svg>';

    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.median > 0);
    const spread = Number.isFinite(d.q1) && Number.isFinite(d.q3) ? Math.round(d.q3 - d.q1) : null;
    let verdict;
    if (!rts.length) verdict = 'No taps were recorded in time, so there is nothing to score. Try again when you can give it your full attention.';
    else if (med < 230) verdict = `A median of ${med} ms is very quick for a phone, close to laboratory figures measured with calibrated equipment (about 218 ms for young adults in Woods's study). Your phone's screen and touch sensor must be fast too.`;
    else if (med <= 300) verdict = `A median of ${med} ms is typical for a phone. Laboratory studies put young adults around 200 to 250 ms; a touch screen and display usually add a few tens of milliseconds on top.`;
    else if (med <= 380) verdict = `A median of ${med} ms is a little on the slow side, even allowing for phone delays. Tiredness, a slow screen or a cautious thumb can each add tens of milliseconds.`;
    else verdict = `A median of ${med} ms is slow for simple reaction time. Some phones add a lot of delay, but drowsiness and distraction are the usual culprits. Try again at a different time of day and compare.`;
    if (spread != null && rts.length >= 6) verdict += spread <= 40 ? ` You were also consistent: the middle half of your taps fell within ${spread} ms of each other.` : spread >= 90 ? ` Your taps were quite spread out (the middle half spanned ${spread} ms), which usually signals wandering attention more than slow reflexes.` : '';
    return {
      headline: rts.length ? `<div class="headline-num">${med}<small>ms median</small></div>` : '<div class="headline-num">No data<small>no taps in time</small></div>',
      figure: `${fig}<div class="legend"><span>Every tap, in ms. The shaded band holds the middle half.</span></div>`,
      verdict,
      kv: [
        ['Fastest', d.min != null ? `${Math.round(d.min)} ms` : 'n/a'],
        ['Slowest', d.max != null ? `${Math.round(d.max)} ms` : 'n/a'],
        ['Middle half', Number.isFinite(d.q1) && Number.isFinite(d.q3) ? `${Math.round(d.q1)} to ${Math.round(d.q3)} ms` : 'n/a'],
        ['Taps too early', `${d.early}`],
        ...(d.lapses ? [['Missed', `${d.lapses}`]] : []),
        ...(prev.length ? [['Your best median before', `${Math.round(Math.min(...prev.map((r) => r.metrics.median)))} ms`]] : []),
      ],
      note: 'Your phone adds its own delay between the colour change and the moment it registers your tap, and that delay differs between models. Compare runs on the same phone rather than with other people.',
      showed: null,
      summary: rts.length ? `${med} ms median reaction time` : 'No taps recorded in time',
    };
  },
};
