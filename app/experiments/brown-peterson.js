import { h } from '../kit.js';
import { mean, shuffle } from '../stats.js';
import { profile, C } from '../charts.js';

const CONS = 'BCDFGHJKLMNPQRSTVWXZ'.split('');
// Familiar abbreviations would be remembered as one chunk, so they are never used.
const BANNED = new Set(`BBC CNN CBS NBC NFL NHL NBA MLB FBI CIA NSA DNA RNA PDF JPG PNG GPS TNT KFC BMW VHS DVD MRI CPR STD BLT PBS NPR LCD MTV HBO RSS PHP SQL XML BRB BFF NYC RPM MPH KPH PST GMT CST MST PDT JFK LBJ FDR NRA CDC HMS SNL TLC CVS CBC CTV NDP TSN HST GST SPF PMS DMV VPN NPC FPS RPG MVP PVC KGB BTW WTF TBC TBD JPM GDP BLM LGB HDL LDL MBS MPG DSL RBC TDK PLC NHS`.split(/\s+/));
const DELAYS = [3, 6, 9, 12, 18];
const SHOW_MS = 1500;
const pctTxt = (v) => (Number.isFinite(v) ? `${Math.round(v * 100)}%` : 'n/a');

function trigram(avoid) {
  for (;;) {
    const t = shuffle(CONS).slice(0, 3).join('');
    if (!BANNED.has(t) && !avoid.has(t) && !/[CK][CK]|[SZ][SZ]/.test(t)) return t;
  }
}

/** Trial 1 always waits 18 s (the Keppel and Underwood test), then each delay comes three times in all. */
function delayOrder() {
  return [18, ...shuffle([3, 6, 9, 12]), ...shuffle(DELAYS), ...shuffle(DELAYS)];
}

/** Count backwards by threes for a while, choosing each next number. Returns {n, right}. */
async function countBack(api, seconds, { start, title = 'Count backwards by threes', p } = {}) {
  let cur = start;
  const big = h('div', { class: 'big-readout', style: 'font-size:60px' }, String(cur));
  const row = h('div', { class: 'resp tall', style: '--n:3' });
  const fb = h('div', { class: 'feedback' });
  api.show(h('div', { class: 'screen', style: 'animation:none' },
    h('div', { class: 'eyebrow teal' }, title), h('h2', { style: 'font-size:20px' }, 'Tap the number that comes next.'),
    h('div', { class: 'card pad', style: 'text-align:center' }, big), fb, h('div', { class: 'foot' }, row)));
  const t0 = performance.now();
  let n = 0, right = 0;
  while (performance.now() - t0 < seconds * 1000) {
    const ans = cur - 3;
    const opts = shuffle([ans, ans + (Math.random() < 0.5 ? 1 : -1), ans + (Math.random() < 0.5 ? -10 : 10)]);
    row.replaceChildren(...opts.map((o) => h('button', { type: 'button', 'data-v': String(o), style: 'font-size:22px;font-variant-numeric:tabular-nums' }, String(o))));
    const left = seconds * 1000 - (performance.now() - t0);
    const { v } = await api.respond(row, { timeout: Math.max(30, left) });
    if (v == null) break;
    n++;
    if (+v === ans) { right++; fb.className = 'feedback'; fb.textContent = ''; }
    else { fb.className = 'feedback bad'; fb.textContent = `It was ${ans}`; }
    cur = ans;
    big.textContent = String(cur);
    p?.();
  }
  return { n, right };
}

/** A consonant keypad. Resolves the letters typed, in order (up to three). */
function letterPad(api, { eyebrow }) {
  const typed = [];
  const slots = [0, 1, 2].map(() => h('div', { style: 'width:58px;height:66px;border-radius:12px;border:1px solid var(--line);background:var(--sunk);display:grid;place-items:center;font-size:36px;font-weight:500;color:var(--ink)' }));
  const pad = h('div', { style: 'display:grid;grid-template-columns:repeat(5,1fr);gap:6px' });
  const del = h('button', { type: 'button', class: 'btn', style: 'height:52px', 'aria-label': 'Delete' }, '⌫');
  const done = h('button', { type: 'button', class: 'btn dark', style: 'height:52px;flex:2' }, 'Done');
  const render = () => {
    slots.forEach((s, i) => { s.textContent = typed[i] || ''; s.style.background = typed[i] ? 'var(--card)' : 'var(--sunk)'; });
    done.textContent = typed.length ? 'Done' : 'I don\'t remember';
  };
  const add = (L) => { if (typed.length < 3) { typed.push(L); render(); } };
  for (const L of CONS) {
    const b = h('button', { type: 'button', class: 'btn', style: 'height:50px;padding:0;font-size:19px' }, L);
    b.onclick = () => add(L);
    pad.append(b);
  }
  del.onclick = () => { typed.pop(); render(); };
  api.show(h('div', { class: 'screen', style: 'animation:none' },
    h('div', { class: 'eyebrow teal' }, eyebrow),
    h('h2', { style: 'font-size:22px' }, 'What were the three letters?'),
    h('div', { style: 'display:flex;gap:10px;justify-content:center' }, slots),
    h('div', { style: 'font-size:13px;color:var(--mute);text-align:center' }, 'In order. Guess if you are unsure.'),
    h('div', { class: 'foot' }, pad, h('div', { class: 'btn-row' }, del, done))));
  render();
  const onKey = (e) => {
    const k = e.key.toUpperCase();
    if (CONS.includes(k)) add(k);
    else if (e.key === 'Backspace') { typed.pop(); render(); }
    else if (e.key === 'Enter') done.click();
  };
  window.addEventListener('keydown', onKey);
  return api.tap(done).then(() => { window.removeEventListener('keydown', onKey); return typed.slice(); }, (e) => { window.removeEventListener('keydown', onKey); throw e; });
}

function score(target, typed) {
  const pos = [0, 1, 2].filter((i) => typed[i] === target[i]).length;
  const any = [...new Set(typed)].filter((L) => target.includes(L)).length;
  return { pos, any, whole: pos === 3 ? 1 : 0 };
}

export default {
  id: 'brown-peterson',
  title: 'Short-term forgetting',
  category: 'memory',
  minutes: 5,
  blind: false,
  oneShot: false,
  hook: 'Three letters, a few seconds of counting, then try to recall them. How long can you hold on?',
  intro: `<p>You will see three letters, such as <b>KBF</b>, for a moment. Then a number appears and you count <b>backwards by threes</b> from it, tapping each next number, for anything from 3 to 18 seconds. Then type the three letters back.</p>
    <p>Keep counting the whole time and do not rehearse the letters: the counting is there to stop you repeating them in your head. Recall will get harder, and that is the point.</p>
    <p style="font-size:14px;color:var(--mute)">Fifteen rounds, after a quick try at the counting. Writing anything down would spoil it.</p>`,
  finding: {
    summary: `<p>In 1958 John Brown in Britain, and in 1959 Lloyd and Margaret Peterson in the United States, independently showed how quickly we lose something we are prevented from rehearsing. The Petersons read volunteers three consonants, then a number, and had them count backwards by threes until a light signalled recall. After 3 seconds most trigrams came back; after 18 seconds, only about one in ten.</p>
      <p>Both papers read this as <b>decay</b>: an unrehearsed memory trace simply fades within seconds. The curve became a textbook picture of short-term memory.</p>
      <p>Then in 1962 Geoffrey Keppel and Benton Underwood looked at the very first trials. On a person's first trigram there was almost no forgetting, even after 18 seconds. Forgetting built up over the next few trials, as earlier trigrams started to get in the way of later ones. That is <b>proactive interference</b>, and it suggested the rapid forgetting was mostly confusion between similar items rather than fading. Your first trigram had to survive 18 seconds for exactly this reason.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The basic curve, steep forgetting over the first 10 to 20 seconds when rehearsal is blocked, has been reproduced many times and is a standard classroom demonstration. Keppel and Underwood's first-trial result has also held up, and Delos Wickens and colleagues (1963) added a striking follow-up: when the material switches category, for example from letters to digits, recall jumps back up, a "release" from proactive interference.</p>
      <p>So the effect replicates, but its original explanation did not survive intact. Most researchers now think interference accounts for much of the forgetting in this task, though whether some decay also happens is still argued over, because it is hard to stop people from doing anything during a delay.</p>`,
  },
  sources: [
    { text: 'Brown, J. (1958). Some tests of the decay theory of immediate memory. Quarterly Journal of Experimental Psychology, 10(1), 12–21.', url: 'https://doi.org/10.1080/17470215808416249' },
    { text: 'Peterson, L. R., & Peterson, M. J. (1959). Short-term retention of individual verbal items. Journal of Experimental Psychology, 58(3), 193–198.', url: 'https://doi.org/10.1037/h0049234' },
    { text: 'Keppel, G., & Underwood, B. J. (1962). Proactive inhibition in short-term retention of single items. Journal of Verbal Learning and Verbal Behavior, 1(3), 153–161.', url: 'https://doi.org/10.1016/S0022-5371(62)80023-1' },
    { text: 'Wickens, D. D., Born, D. G., & Allen, C. K. (1963). Proactive inhibition and item similarity in short-term memory. Journal of Verbal Learning and Verbal Behavior, 2(5–6), 440–445.', url: 'https://doi.org/10.1016/S0022-5371(63)80045-6' },
  ],
  metric: {
    key: 'longRecall', label: 'Recall after 12 to 18 seconds', short: 'Short-term recall', unit: 'letters recalled in place', better: 'up',
    fmt: (v) => `${Math.round(v * 100)}%`,
    note: 'The share of letters you got right, in the right place, after the two longest delays. It depends on how hard you count as much as on memory, and it is always higher on the first few rounds of a session.',
  },
  extra: {
    title: 'Try this',
    html: '<p>Proactive interference builds up with similar material. Ask a friend to read you three consonants at a time with counting in between, then after four or five rounds switch to three digits. Most people recall the digits much better than the last few letter sets: the release from interference that Wickens found.</p>',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><text x="78" y="72" font-family="Outfit" font-size="34" font-weight="500" letter-spacing="4" fill="currentColor" text-anchor="middle">KBF</text><g font-family="Outfit" font-size="15" fill="currentColor" text-anchor="middle"><text x="168" y="54" opacity=".8">487</text><text x="198" y="74" opacity=".6">484</text><text x="228" y="94" opacity=".42">481</text><text x="258" y="114" opacity=".26">478</text></g><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M40 112 q38 0 76 -10" opacity=".35" stroke-dasharray="3 5"/></g><text x="78" y="128" font-family="Outfit" font-size="22" letter-spacing="4" fill="currentColor" text-anchor="middle" opacity=".3">K?F</text></svg>`,

  async run(api) {
    await api.screen({ eyebrow: 'Try the counting', title: 'Backwards by threes', body: '<p>First a few seconds of counting on its own, to get the feel. Tap the number that is three less than the one shown, as quickly as you can.</p>', button: 'Start counting' });
    await countBack(api, 8, { start: 401 + Math.floor(Math.random() * 400), title: 'Practice' });
    await api.screen({ eyebrow: 'Fifteen rounds', title: 'Now with letters', body: '<p>Each round: three letters, then counting, then recall. Keep counting until the keypad appears. Do not say the letters to yourself while you count.</p>', button: 'Start' });
    const delays = delayOrder();
    const seen = new Set();
    const trials = [];
    let elapsed = 0;
    const total = delays.reduce((s, d) => s + d + 6, 0);
    for (let i = 0; i < delays.length; i++) {
      const D = delays[i];
      let tri = trigram(seen);
      // Avoid sharing a letter with the trigram just before, so each round is distinct.
      for (let k = 0; k < 30 && trials.length && [...tri].some((L) => trials[trials.length - 1].tri.includes(L)); k++) tri = trigram(seen);
      seen.add(tri);
      const base = elapsed;
      api.progress(base / total);
      api.show(h('div', { class: 'screen', style: 'align-items:center;justify-content:center;text-align:center;animation:none' },
        h('div', { class: 'eyebrow' }, `Round ${i + 1} of ${delays.length}`), h('div', { class: 'arena' }, h('div', { class: 'fix' }, '+'))));
      await api.wait(700);
      api.show(h('div', { class: 'screen', style: 'align-items:center;justify-content:center;text-align:center;animation:none' },
        h('div', { class: 'eyebrow' }, `Round ${i + 1} of ${delays.length}`),
        h('div', { class: 'arena' }, h('div', { style: 'font-size:64px;font-weight:500;letter-spacing:.14em;color:var(--ink)' }, tri))));
      await api.wait(SHOW_MS);
      let start = 301 + Math.floor(Math.random() * 600);
      if (start % 10 === 0) start += 4;
      const t0 = performance.now();
      const c = await countBack(api, D, { start, p: () => api.progress((base + (performance.now() - t0) / 1000) / total) });
      const typed = await letterPad(api, { eyebrow: `Round ${i + 1} of ${delays.length}` });
      const sc = score(tri, typed);
      trials.push({ i: i + 1, d: D, tri, typed: typed.join(''), ...sc, cn: c.n, cr: c.right });
      elapsed += D + 6;
    }
    api.progress(1);
    const pos = (f) => { const a = trials.filter(f); return a.length ? mean(a.map((t) => t.pos / 3)) : NaN; };
    const counted = trials.reduce((s, t) => s + t.cn, 0), countRight = trials.reduce((s, t) => s + t.cr, 0);
    return {
      metrics: {
        longRecall: pos((t) => t.d >= 12),
        shortRecall: pos((t) => t.d === 3),
        firstTrials: pos((t) => t.i <= 3),
        lateTrials: pos((t) => t.i >= 10),
      },
      data: { trials, counted, countRight },
    };
  },

  report(run, runs) {
    const T = run.data.trials, m = run.metrics;
    const byDelay = (key) => DELAYS.map((d) => { const a = T.filter((t) => t.d === d); return a.length ? mean(a.map((t) => (key === 'whole' ? t.whole : t.pos / 3))) : null; });
    const fig1 = profile({
      xs: DELAYS, fmtX: (d) => `${d} s`,
      series: [{ values: byDelay('pos'), color: C.teal }, { values: byDelay('whole'), color: C.amber, dash: true }],
      aria: `Recall by delay: ${DELAYS.map((d, i) => `${d} seconds ${pctTxt(byDelay('pos')[i])}`).join(', ')}`,
    });
    // Round by round, to show interference building up.
    const w = 330, hh = 118, B = 78, Tp = 14, L = 12;
    const cw = (w - 2 * L) / T.length;
    let fig2 = `<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" role="img" aria-label="Letters recalled in each round, in order">`;
    fig2 += `<line x1="${L}" x2="${w - L}" y1="${B}" y2="${B}" stroke="${C.line}"/>`;
    T.forEach((t, k) => {
      const x = L + k * cw + 3, bw = cw - 6, hgt = (t.pos / 3) * (B - Tp);
      fig2 += `<rect x="${x.toFixed(1)}" y="${(B - Math.max(2, hgt)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2, hgt).toFixed(1)}" rx="3" fill="${t.d >= 12 ? C.teal : C.tealM}"/>`;
      fig2 += `<text x="${(x + bw / 2).toFixed(1)}" y="${B + 14}" font-size="10" fill="${C.mute}" text-anchor="middle" font-family="Outfit, sans-serif">${t.d}</text>`;
    });
    fig2 += `<text x="${L}" y="${hh - 6}" font-size="11" fill="${C.mute}" font-family="Outfit, sans-serif">Round 1</text><text x="${w - L}" y="${hh - 6}" font-size="11" fill="${C.mute}" text-anchor="end" font-family="Outfit, sans-serif">Round ${T.length}</text></svg>`;

    const lr = m.longRecall, sr = m.shortRecall;
    const drop = Number.isFinite(sr) && Number.isFinite(lr) ? sr - lr : null;
    const verdict = drop == null ? 'Not enough rounds to compare delays.'
      : drop >= 0.25 ? `After 3 seconds of counting you recalled ${pctTxt(sr)} of the letters in place; after 12 to 18 seconds, ${pctTxt(lr)}. A steep drop over a few seconds, the curve Brown and the Petersons found.`
      : drop >= 0.1 ? `You recalled ${pctTxt(sr)} of the letters after 3 seconds and ${pctTxt(lr)} after 12 to 18 seconds: forgetting in the classic direction, if gentler than in 1959, when only about one trigram in ten survived 18 seconds.`
      : `Your recall barely fell with delay (${pctTxt(sr)} at 3 seconds, ${pctTxt(lr)} at 12 to 18). That usually means some rehearsal slipped in between taps, or the letters formed a memorable chunk. The original volunteers counted aloud, which blocks rehearsal more completely than tapping.`;
    const first = T[0];
    const later18 = T.filter((t) => t.d === 18 && t.i > 1);
    const l18 = later18.length ? mean(later18.map((t) => t.pos / 3)) : NaN;
    const pi = first ? (first.pos === 3 && Number.isFinite(l18) && l18 < 1
      ? ` Your very first trigram, ${first.tri}, survived 18 seconds perfectly, while your later 18-second rounds averaged ${pctTxt(l18)}: proactive interference, just as Keppel and Underwood found.`
      : first.pos === 3 ? ` Your very first trigram, ${first.tri}, survived 18 seconds perfectly, as Keppel and Underwood would predict.`
      : ` Your first trigram, ${first.tri}, did not fully survive its 18 seconds (you typed ${first.typed || 'nothing'}), so the first-trial advantage did not show this time.`) : '';
    const trend = Number.isFinite(m.firstTrials) && Number.isFinite(m.lateTrials) ? ` Across all delays, rounds 1 to 3 averaged ${pctTxt(m.firstTrials)} and rounds 10 to 15 averaged ${pctTxt(m.lateTrials)}.` : '';
    const { counted, countRight } = run.data;
    const totalSec = T.reduce((s, t) => s + t.d, 0);
    const lazy = counted / totalSec < 0.35;
    const prev = runs.filter((r) => r !== run && !r.practice && Number.isFinite(r.metrics?.longRecall));
    return {
      headline: `<div style="display:flex;gap:28px"><div><div class="headline-num">${pctTxt(sr)}</div><div style="font-size:13px;color:var(--mute);margin-top:4px">after 3 seconds</div></div><div><div class="headline-num" style="color:var(--ink2)">${pctTxt(lr)}</div><div style="font-size:13px;color:var(--mute);margin-top:4px">after 12 to 18 seconds</div></div></div>`,
      figure: `${fig1}<div class="legend"><span><i style="background:${C.teal}"></i>Letters in the right place</span><span><i style="background:${C.amber};opacity:.6"></i>Whole trigram right</span></div><div style="margin-top:10px">${fig2}</div><div class="legend"><span>Letters recalled in each round, in order; the number under each bar is its delay in seconds</span></div>`,
      verdict: verdict + pi + trend,
      kv: [
        ['Whole trigrams right', `${T.filter((t) => t.whole).length} of ${T.length}`],
        ['Counting answers', `${countRight} right of ${counted}, about ${(counted / Math.max(1, totalSec)).toFixed(1)} a second`],
        ...(prev.length ? [['Your average long-delay recall before', pctTxt(mean(prev.map((r) => r.metrics.longRecall)))]] : []),
      ],
      note: `Each delay has only three rounds, so one lucky or unlucky trigram moves its point by a third.${lazy ? ' You counted fairly slowly, which leaves room to rehearse, so your forgetting may be understated.' : ''}`,
      showed: drop == null ? null : drop >= 0.15,
      summary: `${pctTxt(sr)} recalled after 3 s, ${pctTxt(lr)} after 12 to 18 s`,
    };
  },
};
