import { h } from '../kit.js';
import { mean, sd } from '../stats.js';
import { C } from '../charts.js';

// ---------- Shared helpers for the N-of-1 trials (also used by facial-feedback.js and ego-depletion.js) ----------

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (x, y, s, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.size || 11}" fill="${o.fill || C.mute}" font-family="Outfit, sans-serif"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.weight ? ` font-weight="${o.weight}"` : ''}${o.base ? ` dominant-baseline="${o.base}"` : ''}>${esc(s)}</text>`;
const sameDay = (a, b) => { const x = new Date(a), y = new Date(b); return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate(); };

/** Signed number with a true minus sign, e.g. +0.5, −1.0, 0.0 */
export const signed = (v, d = 1) => { const r = +v.toFixed(d); return `${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r).toFixed(d)}`; };

/**
 * Bookkeeping for a two-condition N-of-1 trial. keys: the two condition keys; groupOf maps a saved
 * run to its key (or null when it does not belong); target: runs of each condition in the plan.
 * labels: { key: 'the expansive pose' } or a function (key, fairRuns) returning that phrase.
 */
export function nof1({ keys, labels, groupOf = (r) => r.cond, target = 5 }) {
  const label = (k, f) => (typeof labels === 'function' ? labels(k, f) : labels[k]);
  const fair = (runs) => (runs || []).filter((r) => !r.practice && keys.includes(groupOf(r)));
  const counts = (runs) => { const f = fair(runs); return keys.map((k) => f.filter((r) => groupOf(r) === k).length); };
  /** Which condition comes next: the first is random, then they alternate (the rarer one first if unbalanced). */
  const next = (runs) => {
    const f = fair(runs);
    if (!f.length) return keys[Math.random() < 0.5 ? 0 : 1];
    const n = counts(runs);
    if (n[0] !== n[1]) return n[0] < n[1] ? keys[0] : keys[1];
    return groupOf(f[f.length - 1]) === keys[0] ? keys[1] : keys[0];
  };
  /** A reason to come back, for the Today page: never on the day of the last run, and only until the plan is complete. */
  const due = (runs) => {
    const f = fair(runs);
    if (!f.length || sameDay(f[f.length - 1].t, Date.now())) return null;
    const n = counts(runs);
    if (n[0] >= target && n[1] >= target) return null;
    const k = next(runs);
    return `Next: ${label(k, f)} (run ${f.length + 1} of ${2 * target} planned)`;
  };
  return { keys, label, target, fair, counts, next, due, groupOf };
}

/** Compare two sets of per-run scores. clear is null when either side has fewer than three runs. */
export function compareConds(a, b) {
  const ma = mean(a), mb = mean(b), diff = ma - mb;
  let se = NaN, clear = null;
  if (a.length >= 3 && b.length >= 3) {
    se = Math.sqrt(sd(a) ** 2 / a.length + sd(b) ** 2 / b.length);
    clear = se > 0 ? Math.abs(diff) > 2 * se : Math.abs(diff) > 0.05;
  }
  return { ma, mb, diff, se, clear, na: a.length, nb: b.length };
}

/** One plain sentence on whether a gap between conditions stands out from run-to-run noise. */
export function clarityText(cmp) {
  if (cmp.clear == null) return 'With fewer than three runs of at least one condition, a gap of any size could easily be chance.';
  if (cmp.clear) return 'The gap is more than twice its rough margin of error, so it is unlikely to be day-to-day wobble alone, though it can still reflect what you expected.';
  return 'The gap is smaller than the day-to-day wobble in your runs, so it could easily be chance.';
}

export const NOF1_NOTE = 'Treat this as a sketch rather than a verdict. A handful of runs is noisy: sleep, coffee, the weather and the time of day all shift how you feel. And because you know which condition is supposed to work, your ratings can drift toward what you expect, which is the same problem that complicates the published research. Five or more runs of each condition, on different days, make the comparison steadier.';

/**
 * One row per condition: each run as a dot on a shared axis, the mean as a bold tick.
 * rows: [{ label, color, values, latest }]  latest: index of this run's value in values, or -1.
 */
export function conditionStrip({ rows, fmt = (v) => v.toFixed(1), min, max, zero = 0, w = 330, aria = '', axisLabel = '' }) {
  const all = rows.flatMap((r) => r.values).concat(zero != null ? [zero] : []);
  let lo = min ?? Math.min(...all), hi = max ?? Math.max(...all);
  if (!(hi - lo > 1e-9)) { lo -= 1; hi += 1; }
  if (min == null || max == null) { const p = (hi - lo) * 0.1; if (min == null) lo -= p; if (max == null) hi += p; }
  const L = 104, R = w - 16, Tp = 10, rowH = 48, B = Tp + rows.length * rowH, H = B + (axisLabel ? 38 : 26);
  const X = (v) => L + ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (R - L);
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw) || raw;
  const ticks = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(+v.toFixed(8));
  let s = `<svg viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" role="img" aria-label="${esc(aria)}">`;
  for (const t of ticks) s += `<line x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="${Tp}" y2="${B}" stroke="${C.grid}"/>` + T(X(t), B + 15, fmt(t), { anchor: 'middle' });
  if (zero != null && zero >= lo && zero <= hi) s += `<line x1="${X(zero).toFixed(1)}" x2="${X(zero).toFixed(1)}" y1="${Tp - 2}" y2="${B}" stroke="${C.faint}" stroke-dasharray="3 4"/>`;
  if (axisLabel) s += T((L + R) / 2, H - 4, axisLabel, { anchor: 'middle', size: 11 });
  rows.forEach((r, i) => {
    const cy = Tp + i * rowH + rowH / 2;
    s += T(L - 12, cy - 7, r.label, { anchor: 'end', fill: C.ink, weight: 500, size: 12, base: 'central' });
    s += T(L - 12, cy + 9, r.values.length ? `${r.values.length} run${r.values.length > 1 ? 's' : ''}` : 'no runs yet', { anchor: 'end', size: 11, base: 'central' });
    s += `<line x1="${L}" x2="${R}" y1="${cy}" y2="${cy}" stroke="${C.line}"/>`;
    // Dots, nudged up and down when they would overlap.
    const placed = [];
    r.values.forEach((v, j) => {
      const x = X(v);
      const k = placed.filter((p) => Math.abs(p - x) < 7).length; placed.push(x);
      const dy = k ? (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 6 : 0;
      const last = j === r.latest;
      s += `<circle cx="${x.toFixed(1)}" cy="${(cy + dy).toFixed(1)}" r="${last ? 5.5 : 4.5}" fill="${last ? r.color : '#fff'}" stroke="${r.color}" stroke-width="1.6"${last ? '' : ' opacity=".85"'}/>`;
    });
    if (r.values.length) {
      const m = mean(r.values), x = X(m);
      s += `<rect x="${(x - 1.75).toFixed(1)}" y="${cy - 14}" width="3.5" height="28" rx="1.75" fill="${r.color}"/>`;
      s += T(x, cy - 19, `avg ${fmt(m)}`, { anchor: x < L + 24 ? 'start' : x > R - 24 ? 'end' : 'middle', fill: r.color, weight: 600, size: 11 });
    }
  });
  return s + '</svg>';
}

/** A ring timer that counts down `seconds` while showing a figure. Resolves when time is up. */
export async function ringTimer(api, { seconds, eyebrow, title, figure, hint }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = 70, circ = 2 * Math.PI * r;
  const arc = h('div', { style: 'position:relative;width:180px;height:180px;margin:0 auto', html: `<svg viewBox="0 0 180 180" width="180" height="180" aria-hidden="true"><circle cx="90" cy="90" r="${r}" fill="none" stroke="${C.tealL}" stroke-width="10"/><circle class="ring-fg" cx="90" cy="90" r="${r}" fill="none" stroke="${C.teal}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="0" transform="rotate(-90 90 90)" style="${reduce ? '' : 'transition:stroke-dashoffset .3s linear'}"/></svg>` });
  const time = h('div', { style: 'position:absolute;inset:0;display:grid;place-items:center;font-size:40px;font-weight:300;color:var(--ink);font-variant-numeric:tabular-nums', 'aria-live': 'off' });
  arc.append(time);
  const fg = arc.querySelector('.ring-fg');
  api.show(h('div', { class: 'screen', style: 'text-align:center' },
    eyebrow && h('div', { class: 'eyebrow teal' }, eyebrow),
    title && h('h2', {}, title),
    figure && h('div', { style: 'display:flex;justify-content:center;color:var(--ink2)', html: figure }),
    arc,
    hint && h('div', { class: 'hint', style: 'font-size:14px;color:var(--mute)' }, hint)));
  const t0 = performance.now(), total = seconds * 1000;
  for (;;) {
    const el = performance.now() - t0, left = Math.max(0, total - el);
    const secs = Math.ceil(left / 1000);
    time.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    fg.setAttribute('stroke-dashoffset', (circ * (el / total)).toFixed(1));
    if (left <= 0) break;
    await api.wait(Math.min(250, left));
  }
  try { navigator.vibrate?.([120, 80, 120]); } catch (e) { /* not available */ }
}

// ---------- Power posing ----------

const fig = (inner, w = 120) => `<svg viewBox="0 0 120 160" width="${w}" height="${Math.round(w * 4 / 3)}" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
const EXPANSIVE = `<circle cx="60" cy="21" r="11.5" fill="currentColor" stroke="none"/><path d="M60 40 V90" stroke-width="13"/><path d="M56 93 L45 149 M64 93 L75 149" stroke-width="9"/><path d="M53 45 L33 65 L52 84 M67 45 L87 65 L68 84" stroke-width="7"/>`;
const CONTRACTED = `<path d="M28 116 H90 M35 118 V152 M83 118 V152" stroke-width="3" opacity=".35"/><circle cx="77" cy="53" r="11.5" fill="currentColor" stroke="none"/><path d="M55 111 C47 92 50 75 66 65" stroke-width="13"/><path d="M57 111 L86 109 L84 149" stroke-width="9"/><path d="M63 73 L80 86 L61 95" stroke-width="7"/>`;
export const POSE_SVG = { expansive: fig(EXPANSIVE), contracted: fig(CONTRACTED) };

const P = nof1({ keys: ['expansive', 'contracted'], labels: { expansive: 'the expansive pose', contracted: 'the contracted pose' } });
const NAME = { expansive: 'Expansive pose', contracted: 'Contracted pose' };
const COLOR = { expansive: C.teal, contracted: C.amber };

const POSE_HOW = {
  expansive: '<p><b>Stand up tall</b>, feet about shoulder-width apart, chest open, chin level. Put your <b>hands on your hips</b> with your elbows pointing out. If that is awkward, hold your arms out wide and a little up instead.</p><p>Take up space. Rest the phone where you can see the timer.</p>',
  contracted: '<p><b>Sit down</b> with your feet together and your <b>shoulders rounded forward</b>. Fold your arms in close to your body, or hold your elbows, and let your head drop a little.</p><p>Make yourself small. Rest the phone where you can see the timer.</p>',
};

export default {
  id: 'power-posing',
  title: 'Power posing',
  category: 'self',
  minutes: 4,
  blind: false,
  oneShot: false,
  hook: 'Does two minutes in a confident pose change how you feel? Test it on yourself, over several days.',
  intro: `<p>This is a trial with one participant: you. On each run you rate how powerful and confident you feel, hold a pose for <b>two minutes</b>, then rate again.</p>
    <p>Runs alternate between an <b>expansive</b> pose (standing tall, hands on hips) and a <b>contracted</b> one (sitting hunched, arms folded). Your first pose is chosen at random. After a few runs of each, the app compares them.</p>
    <p style="font-size:14px;color:var(--mute)">You will need a little space to stand. You will see today's pose after your first ratings.</p>`,
  finding: {
    summary: `<p>In 2010 Dana Carney, Amy Cuddy and Andy Yap had 42 volunteers hold either two expansive, "high-power" poses or two contracted, "low-power" poses for a minute each. The expansive posers reported feeling more powerful, were more willing to take a gamble, and, according to saliva samples, showed a rise in testosterone and a drop in the stress hormone cortisol.</p>
      <p>The idea that a body posture could change your hormones and your behaviour in two minutes spread quickly. Cuddy's 2012 TED talk on it became one of the most watched ever, and "power posing before a job interview" became popular advice.</p>
      <p>Underneath sits an older and more modest idea: that the body feeds back into feelings, so that how you hold yourself can colour how you feel.</p>`,
  },
  replication: {
    status: 'failed',
    label: 'Failed to replicate',
    text: `<p>In 2015 Eva Ranehill and colleagues repeated the study with 200 people and found <b>no effect on hormones or on risk-taking</b>, only a small increase in how powerful people said they felt. In 2016 Dana Carney, the original first author, posted a statement saying she no longer believed that power pose effects are real.</p>
      <p>A 2017 special issue of <i>Comprehensive Results in Social Psychology</i> ran seven preregistered studies. They found essentially nothing on behaviour or hormones, though a pooled analysis did show a small effect on felt power. Cuddy and colleagues argued in 2018 that the wider literature on posture and feelings does contain real evidence, and a 2022 meta-analysis by Robert Körner and colleagues of 128 experiments agreed that upright or expansive postures make people <b>feel</b> somewhat more confident, while finding no reliable effect on hormones.</p>
      <p>So the striking claims failed, and what remains is a small effect on self-reported feelings. That effect is hard to separate from expectations: people usually know, or can guess, which pose is meant to help, just as you do here.</p>`,
  },
  sources: [
    { text: 'Carney, D. R., Cuddy, A. J. C., & Yap, A. J. (2010). Power posing: Brief nonverbal displays affect neuroendocrine levels and risk tolerance. Psychological Science, 21(10), 1363–1368.', url: 'https://doi.org/10.1177/0956797610383437' },
    { text: 'Ranehill, E., Dreber, A., Johannesson, M., Leiberg, S., Sul, S., & Weber, R. A. (2015). Assessing the robustness of power posing: No effect on hormones and risk tolerance in a large sample of men and women. Psychological Science, 26(5), 653–656.', url: 'https://doi.org/10.1177/0956797614553946' },
    { text: 'Jonas, K. J., Cesario, J., Alger, M., et al. (2017). Power poses: Where do we stand? Comprehensive Results in Social Psychology, 2(1), 139–141.', url: 'https://doi.org/10.1080/23743603.2017.1342447' },
    { text: 'Körner, R., Röseler, L., Schütz, A., & Bushman, B. J. (2022). Dominance and prestige: Meta-analytic review of experimentally induced body position effects on behavioral, self-report, and physiological dependent variables. Psychological Bulletin, 148(1–2), 67–85.', url: 'https://doi.org/10.1037/bul0000356' },
  ],
  extra: {
    title: 'An experiment on one person',
    html: `<p>Most studies compare groups of people. An <b>N-of-1 trial</b> turns that around: one person tries both conditions, several times each, in alternation. Doctors use the design to test whether a treatment helps a particular patient, and it suits questions about your own body and mood.</p>
      <p>Each run is one data point. Your first pose is chosen at random, then the poses alternate, so neither one always lands on good days or bad ones. Running on different days, at roughly the same time, keeps the comparison fair. The plan is five runs of each.</p>
      <p>What this design cannot do is hide the hypothesis from you. You know which pose is "supposed" to work, and that knowledge can nudge your ratings. That is worth keeping in mind, because the same weakness applies to the published studies of felt power.</p>`,
  },
  due(runs) { return P.due(runs); },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(58 8) scale(.84)">${EXPANSIVE}</g><g transform="translate(168 8) scale(.84)" opacity=".45">${CONTRACTED}</g></g><path d="M150 30 V128" stroke="currentColor" stroke-width="1" opacity=".25"/></svg>`,

  async run(api) {
    const cond = P.next(api.history);
    const first = !P.fair(api.history).length;
    if (first) {
      await api.screen({ eyebrow: 'How this works', title: 'A trial with one participant', body: '<p>Each run gives one data point. Over several days you will alternate between the two poses, and the comparison grows more trustworthy with every run.</p><p>Try to run at roughly the same time of day, and no more than once a day.</p>', button: 'Got it' });
    }
    api.progress(0.08);
    const pre = [
      await api.scale({ eyebrow: 'Before', title: 'Right now, how powerful and in charge do you feel?', n: 7, low: 'Not at all', high: 'Very' }),
    ];
    api.progress(0.14);
    pre.push(await api.scale({ eyebrow: 'Before', title: 'And how confident do you feel?', n: 7, low: 'Not at all', high: 'Very' }));
    api.progress(0.2);
    const runNo = P.fair(api.history).length + 1;
    await api.screen({
      eyebrow: `Run ${runNo} · ${first ? 'chosen at random' : 'alternating'}`,
      title: `Today: the ${cond} pose`,
      body: POSE_HOW[cond],
      figure: `<div style="display:flex;justify-content:center;color:var(--teal);padding:4px 0">${POSE_SVG[cond]}</div>`,
      button: 'Get into position',
      hint: 'The two minutes start on the next screen.',
    });
    await api.screen({ eyebrow: NAME[cond], title: 'In position?', body: '<p>When you are holding the pose, start the timer. Stay in it until the ring closes. Breathe normally.</p>', button: 'Start two minutes' });
    api.progress(0.28);
    await ringTimer(api, { seconds: 120, eyebrow: NAME[cond], title: cond === 'expansive' ? 'Stand tall' : 'Stay small', figure: fig(cond === 'expansive' ? EXPANSIVE : CONTRACTED, 66), hint: 'Hold the pose until the ring closes.' });
    api.progress(0.82);
    const post = [await api.scale({ eyebrow: 'After', title: 'Time is up. Right now, how powerful and in charge do you feel?', body: '<p>You can relax the pose.</p>', n: 7, low: 'Not at all', high: 'Very' })];
    api.progress(0.9);
    post.push(await api.scale({ eyebrow: 'After', title: 'And how confident do you feel?', n: 7, low: 'Not at all', high: 'Very' }));
    api.progress(1);
    const change = mean(post) - mean(pre);
    return {
      metrics: { change, powerChange: post[0] - pre[0], confChange: post[1] - pre[1] },
      data: { pre, post, seconds: 120 },
      cond,
    };
  },

  report(run, runs) {
    const cond = P.keys.includes(run.cond) ? run.cond : 'expansive';
    const ch = run.metrics.change;
    const all = P.fair(runs.includes(run) ? runs : [...runs, run]);
    const vals = (k) => all.filter((r) => r.cond === k).map((r) => r.metrics.change);
    const ex = vals('expansive'), co = vals('contracted');
    const latestIdx = (k) => (k === cond ? all.filter((r) => r.cond === k).indexOf(run) : -1);
    const figure = conditionStrip({
      rows: P.keys.map((k) => ({ label: NAME[k], color: COLOR[k], values: vals(k), latest: latestIdx(k) })),
      fmt: (v) => signed(v), min: Math.min(-2, ...ex, ...co), max: Math.max(2, ...ex, ...co), zero: 0,
      axisLabel: 'Change in rating after the pose (points)',
      aria: `Change in felt power and confidence after each pose: expansive ${ex.map((v) => signed(v)).join(', ') || 'none yet'}; contracted ${co.map((v) => signed(v)).join(', ') || 'none yet'}`,
    });
    const d = run.data;
    const moved = ch > 0.24 ? `${ch.toFixed(1)} points higher` : ch < -0.24 ? `${Math.abs(ch).toFixed(1)} points lower` : 'about the same';
    let verdict, showed = null, summary;
    if (!ex.length || !co.length) {
      const other = cond === 'expansive' ? 'contracted' : 'expansive';
      verdict = `After the ${cond} pose you rated yourself ${moved === 'about the same' ? 'about the same as before' : `${moved} than before`}, averaging your power and confidence ratings. On its own that says little: moods drift, and you knew what the pose was meant to do. The real comparison starts once you have tried the ${other} pose on another day.`;
      summary = `${signed(ch)} after the ${cond} pose`;
    } else {
      const cmp = compareConds(ex, co);
      const gap = cmp.diff;
      const dir = gap > 0.24 ? `a gap of ${Math.abs(gap).toFixed(1)} points in favour of the expansive pose, the direction the original study predicts` : gap < -0.24 ? `a gap of ${Math.abs(gap).toFixed(1)} points in favour of the contracted pose, the opposite of the original prediction` : 'essentially no difference between them';
      verdict = `Across your runs, your ratings changed by ${signed(cmp.ma)} on average after the expansive pose and by ${signed(cmp.mb)} after the contracted one: ${dir}. ${clarityText(cmp)} Large replications found a small effect on felt power at most, and none on hormones or behaviour.`;
      showed = gap > 0.24;
      summary = `Expansive ${signed(cmp.ma)}, contracted ${signed(cmp.mb)} (${ex.length + co.length} runs)`;
    }
    return {
      headline: `<div class="headline-num">${signed(ch)}<small>points after the ${cond} pose</small></div>`,
      figure: `${figure}<div class="legend"><span>Each dot is one run: the average change in your two ratings. The filled dot is today.</span></div>`,
      verdict,
      kv: [
        ['Feeling powerful, today', `${d.pre[0]} → ${d.post[0]}`],
        ['Feeling confident, today', `${d.pre[1]} → ${d.post[1]}`],
        ['Expansive pose, average', ex.length ? `${signed(mean(ex))} over ${ex.length} run${ex.length > 1 ? 's' : ''}` : 'not yet'],
        ['Contracted pose, average', co.length ? `${signed(mean(co))} over ${co.length} run${co.length > 1 ? 's' : ''}` : 'not yet'],
      ],
      note: NOF1_NOTE,
      showed,
      summary,
    };
  },
};
