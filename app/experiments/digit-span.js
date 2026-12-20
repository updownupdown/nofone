import { h } from '../kit.js';
import { C } from '../charts.js';

function sequence(n) {
  const out = [];
  while (out.length < n) {
    const d = Math.floor(Math.random() * 10);
    if (out.length && (d === out[out.length - 1] || Math.abs(d - out[out.length - 1]) === 1 && out.length > 1 && Math.abs(out[out.length - 1] - out[out.length - 2]) === 1)) continue; // no repeats, no long runs like 3-4-5
    out.push(d);
  }
  return out;
}

async function present(api, seq, label) {
  const big = h('div', { style: 'font-size:96px;font-weight:300;color:var(--ink);font-variant-numeric:tabular-nums;line-height:1;min-height:100px' }, '');
  api.show(h('div', { class: 'screen', style: 'align-items:center;justify-content:center;text-align:center' }, h('div', { class: 'eyebrow' }, label), h('div', { class: 'arena' }, big)));
  await api.wait(700);
  for (const d of seq) {
    big.textContent = String(d);
    await api.wait(750);
    big.textContent = '';
    await api.wait(250);
  }
}

function keypad(api, { title, n }) {
  const shown = h('div', { style: 'min-height:56px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:34px;font-variant-numeric:tabular-nums;letter-spacing:.06em', 'aria-live': 'polite' });
  const typed = [];
  const render = () => {
    shown.textContent = typed.join(' ') || ' ';
    shown.style.color = typed.length ? 'var(--ink)' : 'var(--faint)';
    done.disabled = typed.length === 0;
  };
  const pad = h('div', { style: 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px' });
  const done = h('button', { class: 'btn dark block', type: 'button' }, 'Done');
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'ok', '0', 'del']) {
    if (k === 'ok') { pad.append(h('div')); continue; }
    const b = h('button', { type: 'button', class: 'btn', style: 'height:58px;font-size:22px', 'aria-label': k === 'del' ? 'Delete' : k }, k === 'del' ? '⌫' : k);
    b.onclick = () => { if (k === 'del') typed.pop(); else if (typed.length < 14) typed.push(+k); render(); };
    pad.append(b);
  }
  api.show(h('div', { class: 'screen' },
    h('div', { class: 'eyebrow teal' }, `${n} digits`), h('h2', {}, title),
    h('div', { class: 'card pad' }, shown), h('div', { class: 'foot' }, pad, done)));
  render();
  const onKey = (e) => { if (/^\d$/.test(e.key)) { typed.push(+e.key); render(); } else if (e.key === 'Backspace') { typed.pop(); render(); } else if (e.key === 'Enter' && typed.length) done.click(); };
  window.addEventListener('keydown', onKey);
  return api.tap(done).then(() => { window.removeEventListener('keydown', onKey); return typed.slice(); }, (e) => { window.removeEventListener('keydown', onKey); throw e; });
}

async function block(api, { backward, start, p0, p1 }) {
  const tries = [];
  let len = start, span = 0;
  while (len <= 12) {
    let correct = 0;
    for (let k = 0; k < 2; k++) {
      api.progress(p0 + Math.min(1, (len - start + 0.5 * k + 0.25) / (9 - start)) * (p1 - p0));
      const seq = sequence(len);
      await present(api, seq, backward ? 'Remember them, then say them backwards' : 'Remember the digits');
      const ans = await keypad(api, { title: backward ? 'Type them in reverse order' : 'Type them in order', n: len });
      const target = backward ? [...seq].reverse() : seq;
      const ok = ans.length === target.length && ans.every((d, i) => d === target[i]);
      tries.push({ len, ok });
      if (ok) correct++;
      await api.wait(150);
    }
    if (!correct) break;
    span = len; len++;
  }
  return { span, tries };
}

export default {
  id: 'digit-span',
  title: 'Digit span',
  category: 'memory',
  minutes: 4,
  blind: false,
  oneShot: false,
  hook: 'How many digits can you hold in mind at once? Forwards, then backwards.',
  intro: `<p>Digits will appear one at a time, one per second. When they stop, type them back in the same order. Each length comes twice, and the list grows until both tries at one length go wrong.</p>
    <p>Then the same again, but typing the digits <b>backwards</b>.</p>
    <p style="font-size:14px;color:var(--mute)">Say them in your head if it helps. Writing them down defeats the point.</p>`,
  finding: {
    summary: `<p>The digit span test is one of the oldest in psychology. Joseph Jacobs, a London schoolteacher, measured it in 1887 and found it grew with age and differed between pupils.</p>
      <p>In 1956 George Miller wrote a famous paper, "The magical number seven, plus or minus two", noting that people can hold about <b>seven</b> items for a moment, whether digits, letters or tones. Later work by Nelson Cowan argued the true limit of focused attention is nearer <b>four chunks</b>; we beat that with digits by grouping them, as with phone numbers, and by rehearsing them silently.</p>
      <p>Saying them backwards is harder, because you must hold and rearrange the list at the same time. It is used as a simple test of <b>working memory</b>, the mental scratchpad behind reasoning and mental arithmetic.</p>`,
  },
  replication: {
    status: 'measure',
    text: `<p>Digit span is a well-normed measurement rather than a claim to replicate. It is part of standard intelligence and memory tests, and large samples give a forward span of about 5 to 8 digits for most adults and a backward span about one or two digits shorter.</p>
      <p>Your score can move by a digit from day to day with sleep, focus and luck, so trends over several runs mean more than one number.</p>`,
  },
  sources: [
    { text: 'Jacobs, J. (1887). Experiments on "prehension". Mind, 12(45), 75–79.', url: 'https://doi.org/10.1093/mind/os-12.45.75' },
    { text: 'Miller, G. A. (1956). The magical number seven, plus or minus two: Some limits on our capacity for processing information. Psychological Review, 63(2), 81–97.', url: 'https://doi.org/10.1037/h0043158' },
    { text: 'Cowan, N. (2001). The magical number 4 in short-term memory: A reconsideration of mental storage capacity. Behavioral and Brain Sciences, 24(1), 87–114.', url: 'https://doi.org/10.1017/S0140525X01003922' },
  ],
  metric: {
    key: 'forward', label: 'Forward digit span', short: 'Digit span', unit: 'digits', better: 'up',
    fmt: (v) => `${v}`, axisFmt: (v) => `${Math.round(v)}`, band: [5, 8],
    note: 'The longest list you got right at least once. Most adults land between 5 and 8. It moves less with practice than reaction speed does, though chunking strategies can stretch it.',
  },

  async run(api) {
    const fwd = await block(api, { backward: false, start: 3, p0: 0, p1: 0.5 });
    await api.screen({ eyebrow: 'Part two', title: 'Now backwards', body: `<p>Forward span: <b>${fwd.span}</b>. Next, type each list in <b>reverse</b>: if you see 3 8 1, type 1 8 3.</p>`, button: 'Start' });
    const bwd = await block(api, { backward: true, start: 2, p0: 0.5, p1: 1 });
    api.progress(1);
    return { metrics: { forward: fwd.span, backward: bwd.span }, data: { fwd: fwd.tries, bwd: bwd.tries } };
  },

  report(run, runs) {
    const { forward, backward } = run.metrics;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.forward != null);
    const best = Math.max(forward, ...prev.map((r) => r.metrics.forward));
    const grid = (tries, y, label) => {
      let s = `<text x="0" y="${y + 4}" font-size="12" fill="${C.ink2}" font-family="Outfit">${label}</text>`;
      tries.forEach((t, i) => {
        const x = 82 + Math.floor(i / 2) * 24 + (i % 2) * 9;
        s += t.ok ? `<circle cx="${x}" cy="${y}" r="4" fill="${C.teal}"/>` : `<circle cx="${x}" cy="${y}" r="3.5" fill="none" stroke="${C.red}" stroke-width="1.5"/>`;
      });
      const lens = [...new Set(tries.map((t) => t.len))];
      lens.forEach((L, i) => { s += `<text x="${86 + i * 24}" y="${y + 20}" font-size="10" fill="${C.mute}" text-anchor="middle" font-family="Outfit">${L}</text>`; });
      return s;
    };
    const figure = `<svg viewBox="0 0 330 96" width="330" height="96" role="img" aria-label="Each try by list length: filled dots are right, rings are wrong">${grid(run.data.fwd, 18, 'Forwards')}${grid(run.data.bwd, 66, 'Backwards')}</svg>`;
    const verdict = forward >= 9 ? `A forward span of ${forward} is well above the usual range. You may be chunking digits into groups, which is exactly how memory athletes stretch it.`
      : forward >= 5 ? `A forward span of ${forward} sits inside the classic "seven, plus or minus two".`
      : `A forward span of ${forward} is on the low side today. Tiredness and distraction knock a digit or two off easily; try again when fresh.`;
    return {
      headline: `<div style="display:flex;gap:28px"><div><div class="headline-num">${forward}</div><div style="font-size:13px;color:var(--mute);margin-top:4px">forwards</div></div><div><div class="headline-num" style="color:var(--ink2)">${backward}</div><div style="font-size:13px;color:var(--mute);margin-top:4px">backwards</div></div></div>`,
      figure,
      verdict: `${verdict} Backwards you managed ${backward}, ${forward - backward >= 0 ? `${forward - backward} shorter` : 'longer, which is unusual'}${forward - backward >= 0 ? ', which is typical' : ''}.`,
      kv: prev.length ? [['Your best forward span', `${best}`], ['Runs', `${prev.length + 1}`]] : [],
      showed: null,
      summary: `${forward} forwards, ${backward} backwards`,
    };
  },
};
