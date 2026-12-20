import { h, trialLayout } from '../kit.js';
import { shuffle, mean, clamp } from '../stats.js';
import { bars, C } from '../charts.js';

// Questions with stable answers. tol: allowance where sources differ slightly.
const POOL = [
  { k: 'liberty', s: 'Statue of Liberty', q: 'How tall is the Statue of Liberty from the ground to the tip of the torch, in metres?', truth: 93, unit: 'm', tol: 1 },
  { k: 'bigben', s: 'Big Ben’s tower', q: 'How tall is the Elizabeth Tower in London, which houses Big Ben, in metres?', truth: 96, unit: 'm', tol: 1 },
  { k: 'empire', s: 'Empire State Building', q: 'How tall is the Empire State Building to its roof, not counting the antenna, in metres?', truth: 381, unit: 'm', tol: 1 },
  { k: 'pisa', s: 'Leaning Tower of Pisa', q: 'How tall is the Leaning Tower of Pisa, in metres?', truth: 56, unit: 'm', tol: 1 },
  { k: 'ggspan', s: 'Golden Gate Bridge span', q: 'How long is the main span of the Golden Gate Bridge, between its two towers, in metres?', truth: 1280, unit: 'm', tol: 2 },
  { k: 'christ', s: 'Christ the Redeemer', q: 'How tall is the Christ the Redeemer statue in Rio de Janeiro, not counting its pedestal, in metres?', truth: 30, unit: 'm', tol: 0.5 },
  { k: 'fuji', s: 'Mount Fuji', q: 'How tall is Mount Fuji, in metres?', truth: 3776, unit: 'm', tol: 2 },
  { k: 'matterhorn', s: 'The Matterhorn', q: 'How tall is the Matterhorn, in metres?', truth: 4478, unit: 'm', tol: 2 },
  { k: 'aconcagua', s: 'Aconcagua', q: 'How tall is Aconcagua, the highest mountain in the Americas, in metres?', truth: 6961, unit: 'm', tol: 2 },
  { k: 'denali', s: 'Denali', q: 'How tall is Denali, the highest mountain in North America, in metres?', truth: 6190, unit: 'm', tol: 2 },
  { k: 'canada', s: 'Area of Canada', q: 'What is the total area of Canada, in millions of square kilometres?', truth: 9.98, unit: 'million km²', tol: 0.02 },
  { k: 'greenland', s: 'Area of Greenland', q: 'What is the area of Greenland, in millions of square kilometres?', truth: 2.17, unit: 'million km²', tol: 0.02 },
  { k: 'moondiam', s: 'Diameter of the Moon', q: 'What is the diameter of the Moon, in kilometres?', truth: 3474, unit: 'km', tol: 2 },
  { k: 'lunar', s: 'Full moon to full moon', q: 'How many days are there, on average, from one full moon to the next?', truth: 29.5, unit: 'days', tol: 0.1 },
  { k: 'marathon', s: 'A marathon', q: 'How long is a marathon, in kilometres?', truth: 42.2, unit: 'km', tol: 0.05 },
  { k: 'goal', s: 'A football goal', q: 'How wide is a full-size football (soccer) goal, in metres?', truth: 7.32, unit: 'm', tol: 0.02 },
  { k: 'cricket', s: 'A cricket pitch', q: 'How long is a cricket pitch, from wicket to wicket, in metres?', truth: 20.12, unit: 'm', tol: 0.05 },
  { k: 'hoop', s: 'A basketball hoop', q: 'How high above the floor is a regulation basketball hoop, in metres?', truth: 3.05, unit: 'm', tol: 0.01 },
  { k: 'harp', s: 'Strings on a harp', q: 'How many strings does a standard concert pedal harp have?', truth: 47, unit: 'strings' },
  { k: 'die', s: 'Dots on a die', q: 'How many dots are there in total on a standard six-sided die?', truth: 21, unit: 'dots' },
  { k: 'greek', s: 'The Greek alphabet', q: 'How many letters are in the Greek alphabet?', truth: 24, unit: 'letters' },
  { k: 'skull', s: 'Bones in the skull', q: 'How many bones make up the adult human skull?', truth: 22, unit: 'bones' },
  { k: 'foot', s: 'Bones in a foot', q: 'How many bones are in one human foot?', truth: 26, unit: 'bones' },
  { k: 'teeth', s: 'Adult teeth', q: 'How many teeth does an adult have, including wisdom teeth?', truth: 32, unit: 'teeth' },
  { k: 'goldmelt', s: 'Gold melts', q: 'At what temperature does gold melt, in degrees Celsius?', truth: 1064, unit: '°C', tol: 1 },
  { k: 'goldnum', s: 'Gold’s atomic number', q: 'What is the atomic number of gold?', truth: 79, unit: '' },
  { k: 'elephant', s: 'An elephant’s pregnancy', q: 'How long is an African elephant’s pregnancy, in months?', truth: 22, unit: 'months', tol: 1 },
  { k: 'russia', s: 'Time zones in Russia', q: 'How many time zones does Russia span?', truth: 11, unit: 'time zones' },
  { k: 'hastings', s: 'Battle of Hastings', q: 'In what year was the Battle of Hastings?', truth: 1066, year: true },
  { k: 'copernicus', s: 'Copernicus publishes', q: 'In what year did Copernicus publish his book placing the Sun at the centre of the universe?', truth: 1543, year: true },
  { k: 'galileo', s: 'Galileo born', q: 'In what year was Galileo Galilei born?', truth: 1564, year: true },
  { k: 'principia', s: 'Newton’s Principia', q: 'In what year did Isaac Newton publish his Principia?', truth: 1687, year: true },
  { k: 'bastille', s: 'Storming of the Bastille', q: 'In what year was the Bastille stormed, starting the French Revolution?', truth: 1789, year: true },
  { k: 'victoria', s: 'Victoria crowned', q: 'In what year did Queen Victoria come to the throne?', truth: 1837, year: true },
  { k: 'matterclimb', s: 'Matterhorn first climbed', q: 'In what year was the Matterhorn first climbed?', truth: 1865, year: true },
  { k: 'wimbledon', s: 'First Wimbledon', q: 'In what year was the first Wimbledon tennis championship held?', truth: 1877, year: true },
  { k: 'krakatoa', s: 'Krakatoa erupts', q: 'In what year did the great eruption of Krakatoa happen?', truth: 1883, year: true },
  { k: 'nobel', s: 'First Nobel Prizes', q: 'In what year were the first Nobel Prizes awarded?', truth: 1901, year: true },
  { k: 'tour', s: 'First Tour de France', q: 'In what year was the first Tour de France held?', truth: 1903, year: true },
  { k: 'relativity', s: 'Special relativity', q: 'In what year did Albert Einstein publish his special theory of relativity?', truth: 1905, year: true },
  { k: 'southpole', s: 'South Pole reached', q: 'In what year did people first reach the South Pole?', truth: 1911, year: true },
  { k: 'worldcup', s: 'First World Cup', q: 'In what year was the first FIFA football World Cup held?', truth: 1930, year: true },
  { k: 'un', s: 'United Nations founded', q: 'In what year was the United Nations founded?', truth: 1945, year: true },
  { k: 'heart', s: 'First heart transplant', q: 'In what year was the first human heart transplant performed?', truth: 1967, year: true },
  { k: 'opera', s: 'Sydney Opera House opens', q: 'In what year did the Sydney Opera House open?', truth: 1973, year: true },
  { k: 'chunnel', s: 'Channel Tunnel opens', q: 'In what year did the Channel Tunnel between England and France open?', truth: 1994, year: true },
];
const PER_RUN = 10;
const FILLER_MS = 60000;

const fmtV = (v, year) => {
  if (year) return String(Math.round(v));
  const a = Math.abs(v);
  const d = a >= 100 ? 0 : a >= 10 ? 1 : 2;
  return (+v.toFixed(d)).toLocaleString('en-GB', { maximumFractionDigits: d });
};
const unitText = (q) => (q.year ? '' : q.unit ? ` ${q.unit}` : '');
const validate = (q) => (v) => (v < 0 ? 'A positive number, please.' : q.year && (v < 500 || v > 2100) ? 'A year, like 1750.' : null);

/** How far the recall moved from the estimate toward the truth, as a share of the original error. */
export function shift(a, tol = 0) {
  const e0 = Math.abs(a.est - a.truth);
  if (e0 <= tol) return null; // estimate was right: nothing to move toward
  return clamp((e0 - Math.abs(a.recall - a.truth)) / e0, -1, 1);
}
const avg = (xs) => { const v = xs.filter((x) => x != null && isFinite(x)); return v.length ? mean(v) : NaN; };

function summarise(items) {
  const withTol = items.map((a) => ({ ...a, sh: shift(a, POOL.find((p) => p.k === a.k)?.tol || 0) }));
  const fb = avg(withTol.filter((a) => a.fb).map((a) => a.sh));
  const ctl = avg(withTol.filter((a) => !a.fb).map((a) => a.sh));
  return { items: withTol, fb, ctl, hb: isFinite(fb) && isFinite(ctl) ? fb - ctl : NaN };
}

function rowsFigure(items) {
  const rowH = 36, W = 330, L = 6, R = W - 6;
  const groups = [['Answers you were shown', items.filter((a) => a.fb)], ['Answers you were not shown', items.filter((a) => !a.fb)]];
  const H = groups.reduce((s, [, g]) => s + 22 + g.length * rowH, 0) + 4;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="For each question, your first estimate, what you later recalled, and the true answer.">`;
  let y = 0;
  for (const [title, g] of groups) {
    s += `<text x="0" y="${y + 15}" font-size="12.5" font-family="Outfit, sans-serif" font-weight="600" fill="${C.ink}">${title}</text>`;
    y += 22;
    for (const a of g) {
      const q = POOL.find((p) => p.k === a.k) || { s: a.k };
      const vals = [a.est, a.recall, a.truth];
      let lo = Math.min(...vals), hi = Math.max(...vals);
      let span = hi - lo; if (!(span > 0)) span = Math.max(Math.abs(a.truth) * 0.1, 1);
      lo -= span * 0.1; hi += span * 0.1;
      const X = (v) => L + 4 + ((v - lo) / (hi - lo)) * (R - L - 8);
      s += `<text x="${L}" y="${y + 11}" font-size="11.5" font-family="Outfit, sans-serif" fill="${C.ink2}">${q.s}</text>`;
      s += `<text x="${R}" y="${y + 11}" font-size="11" font-family="Outfit, sans-serif" fill="${C.mute}" text-anchor="end">${fmtV(a.est, q.year)} → ${fmtV(a.recall, q.year)} · truth ${fmtV(a.truth, q.year)}</text>`;
      const ly = y + 24;
      s += `<line x1="${L}" x2="${R}" y1="${ly}" y2="${ly}" stroke="${C.grid}"/>`;
      const xe = X(a.est), xr = X(a.recall), xt = X(a.truth);
      const col = a.sh == null ? C.faint : a.sh > 0.02 ? (a.fb ? C.teal : C.amber) : a.sh < -0.02 ? C.red : C.mute;
      if (Math.abs(xr - xe) > 2) s += `<line x1="${xe.toFixed(1)}" x2="${xr.toFixed(1)}" y1="${ly}" y2="${ly}" stroke="${col}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
      s += `<path d="M${xt.toFixed(1)} ${ly - 7} l5 7 l-5 7 l-5 -7 z" fill="${C.ink}"/>`;
      s += `<circle cx="${xe.toFixed(1)}" cy="${ly}" r="5" fill="#fff" stroke="${C.ink2}" stroke-width="1.6"/>`;
      s += `<circle cx="${xr.toFixed(1)}" cy="${ly}" r="3.6" fill="${col}"/>`;
      y += rowH;
    }
  }
  return s + '</svg>';
}

/** About a minute of an unrelated task: odd or even. */
async function filler(api, from, to) {
  const lay = trialLayout({ buttons: [{ v: 'odd', label: 'Odd' }, { v: 'even', label: 'Even' }], tall: true, top: 'Odd or even?' });
  api.show(lay.root);
  const start = performance.now();
  let n = 0, ok = 0, last = 0;
  while (performance.now() - start < FILLER_MS) {
    let d; do d = 1 + Math.floor(Math.random() * 9); while (d === last);
    last = d;
    lay.fb.className = 'feedback'; lay.fb.textContent = '';
    lay.arena.replaceChildren(h('div', { class: 'stim-word', style: 'font-size:72px;font-weight:400' }, String(d)));
    const t0 = await api.frame();
    const { v } = await api.respond(lay.resp, { t0, timeout: 2500, keys: { f: 'odd', j: 'even' } });
    n++;
    const right = v === (d % 2 ? 'odd' : 'even');
    if (right) ok++;
    if (v == null) { lay.fb.className = 'feedback bad'; lay.fb.textContent = 'Too slow'; }
    else if (!right) { lay.fb.className = 'feedback bad'; lay.fb.textContent = 'Not that one'; }
    lay.arena.replaceChildren();
    api.progress(from + Math.min(1, (performance.now() - start) / FILLER_MS) * (to - from));
    await api.wait(v == null || !right ? 450 : 180);
  }
  return { n, ok };
}

export default {
  id: 'hindsight',
  title: 'Hindsight bias',
  cover: 'Ten estimates',
  category: 'judgement',
  minutes: 4,
  blind: true,
  oneShot: false,
  hook: 'Ten quick estimates, a one-minute break, then a short final part.',
  intro: `<p>You'll answer ten general-knowledge questions with a number, like the height of a building or the year something happened. You are not expected to know them: a quick best guess is fine.</p>
    <p>Then there is a one-minute break with a simple task, and a short final part.</p>
    <p style="font-size:14px;color:var(--mute)">No looking things up. Each run uses new questions.</p>`,
  finding: {
    summary: `<p>In 1975 Baruch Fischhoff gave people accounts of historical events and told some of them how things turned out. Those who knew the outcome judged it to have been much more predictable, and believed they would have seen it coming. The same year, Fischhoff and Ruth Beyth asked people to predict the outcomes of President Nixon's trips to China and the Soviet Union, then later asked them to recall their predictions. People remembered having given higher odds to the things that had actually happened. Fischhoff called it <b>creeping determinism</b>; today it is known as the <b>hindsight bias</b>, or the "I knew it all along" effect.</p>
      <p>What you just did is the memory version of the paradigm, used widely by Rüdiger Pohl and others. People make estimates, learn the true answers to some of them, then try to recall their original estimates. Recalls of the items with answers drift toward the truth, compared with items without answers. Once we know an outcome, it quietly rewrites what we remember thinking.</p>
      <p>It matters wherever decisions are judged after the fact: doctors second-guessing a diagnosis, juries deciding whether harm was foreseeable, investors sure they saw the crash coming, and anyone trying to learn from the past, which is hard when the past keeps updating itself.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Hindsight bias is among the most robust findings in judgement research. A 1990 review by Scott Hawkins and Reid Hastie found it across many tasks and settings, and a 2004 meta-analysis by Rebecca Guilbault and colleagues pooled 95 studies, finding a reliable effect of small to moderate size (d of about 0.4). It has been found in experts as well as laypeople, in children and older adults, and in many countries.</p>
      <p>It is hard to remove. Warning people about it has little effect, though asking them to think about how the outcome could have turned out differently helps somewhat. The size varies a lot between people and items, and it is usually larger when the true answer is surprising or the original estimate is poorly remembered.</p>`,
  },
  sources: [
    { text: 'Fischhoff, B. (1975). Hindsight ≠ foresight: The effect of outcome knowledge on judgment under uncertainty. Journal of Experimental Psychology: Human Perception and Performance, 1(3), 288–299.', url: 'https://doi.org/10.1037/0096-1523.1.3.288' },
    { text: 'Fischhoff, B., & Beyth, R. (1975). "I knew it would happen": Remembered probabilities of once-future things. Organizational Behavior and Human Performance, 13(1), 1–16.', url: 'https://doi.org/10.1016/0030-5073(75)90002-1' },
    { text: 'Hawkins, S. A., & Hastie, R. (1990). Hindsight: Biased judgments of past events after the outcomes are known. Psychological Bulletin, 107(3), 311–327.', url: 'https://doi.org/10.1037/0033-2909.107.3.311' },
    { text: 'Guilbault, R. L., Bryant, F. B., Brockway, J. H., & Posavac, E. J. (2004). A meta-analysis of research on hindsight bias. Basic and Applied Social Psychology, 26(2–3), 103–117.', url: 'https://doi.org/10.1080/01973533.2004.9646399' },
  ],
  metric: {
    key: 'hb', label: 'Hindsight shift', short: 'Hindsight', unit: 'points, lower is better', better: 'down',
    fmt: (v) => `${Math.round(v)} pts`, ref: 0,
    note: 'How much further your recalled estimates moved toward the truth when you had seen the answer, compared with when you had not, in percentage points of the original error. 0 means seeing the answers did not change your memory. Five items per group make each run noisy, so look at the trend.',
  },
  extra: {
    title: 'A guard against it',
    html: `<p>Write predictions down before you learn the outcome, with how confident you are. It is the only reliable way to know what you really thought. Before judging a past decision, ask how it would have looked if things had turned out differently.</p>`,
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><path d="M40 100 H280" stroke="currentColor" stroke-width="1.5" opacity=".3"/><circle cx="92" cy="100" r="9" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M104 100 H170" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".55"/><path d="M164 93 l9 7 l-9 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/><circle cx="182" cy="100" r="6" fill="currentColor"/><path d="M236 86 l10 14 l-10 14 l-10 -14 z" fill="currentColor"/><path d="M92 76 V58 M236 70 V58 M92 58 H236" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 4" fill="none" opacity=".45"/></svg>`,

  async run(api) {
    let unused = POOL.filter((p) => !api.used().includes(p.k));
    if (unused.length < PER_RUN) unused = POOL;
    const qs = shuffle(unused).slice(0, PER_RUN);
    const fbKeys = new Set(shuffle(qs.map((q) => q.k)).slice(0, PER_RUN / 2));

    // Phase 1: estimates.
    const est = {};
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i];
      api.progress(0.02 + (i / qs.length) * 0.38);
      est[q.k] = await api.input({
        eyebrow: `Estimate ${i + 1} of ${qs.length}`, title: q.q, type: 'number', suffix: q.year ? '' : q.unit,
        placeholder: 'Your best guess', button: 'Next', validate: validate(q),
      });
    }
    api.markUsed(qs.map((q) => q.k));

    // Phase 2: a minute of something else.
    api.progress(0.4);
    await api.screen({
      eyebrow: 'A short break', title: 'Odd or even',
      body: '<p>For about a minute, a digit will appear. Tap <b>Odd</b> or <b>Even</b> as quickly as you can.</p>',
      button: 'Start',
    });
    const fill = await filler(api, 0.4, 0.62);

    // Phase 3: some answers, then recall.
    api.progress(0.63);
    const shown = qs.filter((q) => fbKeys.has(q.k));
    await api.screen({
      eyebrow: 'The final part', title: 'Five of the answers',
      body: `<p>Here are the true answers to five of the questions.</p>
        <div class="card pad" style="display:flex;flex-direction:column;gap:10px">${shown.map((q) => `<div><div style="font-size:14px;color:var(--mute);line-height:1.35">${q.q}</div><div style="font-size:18px;color:var(--ink);font-weight:600">${fmtV(q.truth, q.year)}${unitText(q)}</div></div>`).join('')}</div>`,
      button: 'Continue',
    });
    await api.screen({
      eyebrow: 'The final part', title: 'What did you say?',
      body: '<p>Now try to recall <b>exactly what you answered</b> to each question earlier. Not the right answer: your own first estimate.</p><p>If you can’t remember, give your best guess of what you wrote then.</p>',
      button: 'Start',
    });
    const order = shuffle(qs);
    const items = [];
    for (let i = 0; i < order.length; i++) {
      const q = order[i];
      api.progress(0.65 + (i / order.length) * 0.34);
      const fb = fbKeys.has(q.k);
      const recall = await api.input({
        eyebrow: `Recall ${i + 1} of ${order.length}`, title: q.q,
        body: fb ? `<p style="font-size:14px;color:var(--mute)">You have seen the answer: ${fmtV(q.truth, q.year)}${unitText(q)}. What did <b>you</b> answer at the start?</p>` : '<p style="font-size:14px;color:var(--mute)">What did <b>you</b> answer at the start?</p>',
        type: 'number', suffix: q.year ? '' : q.unit, placeholder: 'Your original estimate', button: 'Next', validate: validate(q),
      });
      items.push({ k: q.k, fb, est: est[q.k], recall, truth: q.truth });
    }
    api.progress(1);
    const S = summarise(items);
    return {
      metrics: { hb: isFinite(S.hb) ? S.hb * 100 : null, fbShift: isFinite(S.fb) ? S.fb * 100 : null, ctlShift: isFinite(S.ctl) ? S.ctl * 100 : null },
      data: { items, filler: fill },
      cond: '5 answers shown, 5 not',
    };
  },

  report(run, runs) {
    const S = summarise(run.data.items);
    const items = S.items;
    const exact = items.filter((a) => a.recall === a.est).length;
    const exFb = items.filter((a) => a.fb && a.recall === a.est).length, exCtl = exact - exFb;
    const pc = (v) => (isFinite(v) ? Math.round(v * 100) : null);
    const fbP = pc(S.fb), ctlP = pc(S.ctl), hbP = pc(S.hb);
    const toward = (a) => a.sh != null && a.sh > 0.02;
    const nTowardFb = items.filter((a) => a.fb && toward(a)).length, nTowardCtl = items.filter((a) => !a.fb && toward(a)).length;

    let verdict;
    if (hbP == null) verdict = `Too many of your first estimates were spot on for a fair comparison: there was nothing for your memory to drift toward. You recalled ${exact} of ${items.length} estimates exactly.`;
    else if (hbP >= 15) verdict = `Seeing the answers pulled your memory toward them. Where you had seen the answer, your recalled estimates moved ${fbP}% of the way from your original guess toward the truth, against ${ctlP}% where you had not. That gap of ${hbP} points is the hindsight bias: once you knew the answer, you remembered having been closer to it than you were.`;
    else if (hbP >= 5) verdict = `A modest hindsight effect. Where you had seen the answer, your recalls moved ${fbP}% of the way toward the truth, against ${ctlP}% where you had not, a gap of ${hbP} points in the classic direction.`;
    else if (hbP > -5) verdict = `No clear hindsight effect this time. Your recalls moved ${fbP}% of the way toward the truth on items where you had seen the answer and ${ctlP}% on the others: about the same. ${exact >= 7 ? 'Your memory for your own estimates was very good, which leaves little room for the bias.' : ''}`;
    else verdict = `Your recalls moved less toward the truth where you had seen the answer (${fbP}%) than where you had not (${ctlP}%), the reverse of the usual pattern. Some people overcorrect when they suspect the answer is distorting their memory.`;
    if (hbP != null) verdict += ` In studies like this most people show the effect, though individual results vary a lot.`;

    const bar = bars({
      items: [{ label: 'Answer shown', value: Math.max(0, fbP ?? 0), color: C.teal }, { label: 'Not shown', value: Math.max(0, ctlP ?? 0), color: C.tealM }],
      fmt: (v) => `${Math.round(v)}%`, max: Math.max(40, (fbP ?? 0) * 1.2, (ctlP ?? 0) * 1.2), h: 170,
      aria: `Recalls moved ${fbP ?? 0}% toward the truth when the answer had been shown, ${ctlP ?? 0}% when it had not`,
    });

    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.hb != null);
    return {
      headline: hbP == null ? `<div class="headline-num">–<small>not enough to compare</small></div>` : `<div class="headline-num">${hbP > 0 ? '+' : ''}${hbP}<small>points closer to the truth after seeing it</small></div>`,
      figure: `<div style="font-size:13px;color:var(--ink2);margin-bottom:2px">How far your recall moved toward the true answer</div>${bar}${rowsFigure(items)}<div class="legend"><span>○ first estimate</span><span>● what you recalled</span><span>◆ true answer</span></div><div class="legend" style="margin-top:2px"><span>Each row is scaled to fit its own numbers.</span></div>`,
      verdict,
      kv: [
        ['Recalled exactly, answer shown', `${exFb} of ${items.filter((a) => a.fb).length}`],
        ['Recalled exactly, not shown', `${exCtl} of ${items.filter((a) => !a.fb).length}`],
        ['Recalls that moved toward the truth', `${nTowardFb} shown, ${nTowardCtl} not shown`],
        ...(prev.length ? [['Your previous runs (average)', `${Math.round(mean(prev.map((r) => r.metrics.hb)))} pts`]] : []),
      ],
      note: 'The comparison items matter: memory for numbers drifts anyway, so only the extra drift on the items with answers counts as hindsight. With five items in each group, one big shift can dominate, so a single run is a rough reading.',
      showed: hbP == null ? null : hbP >= 5,
      summary: hbP == null ? `Recalled ${exact} of ${items.length} exactly` : `Recalls moved ${fbP}% toward shown answers vs ${ctlP}% for others`,
    };
  },
};
