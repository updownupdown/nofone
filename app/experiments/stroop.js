import { h, trialLayout } from '../kit.js';
import { median, mean, cleanRTs, shuffle } from '../stats.js';
import { bars, C } from '../charts.js';

export const INKS = [
  { name: 'RED', ink: '#C62828' },
  { name: 'GREEN', ink: '#2E7D32' },
  { name: 'BLUE', ink: '#1565C0' },
  { name: 'PURPLE', ink: '#6A1B9A' },
];

const swatch = (ink) => `<span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${ink};margin-right:8px;vertical-align:-1px"></span>`;

/** Build a balanced, shuffled list of trials. kinds: congruent | neutral | incongruent */
export function stroopTrials(perKind = 16, kinds = ['congruent', 'neutral', 'incongruent']) {
  const out = [];
  for (const kind of kinds) for (let i = 0; i < perKind; i++) {
    const ink = INKS[i % 4];
    let word;
    if (kind === 'congruent') word = ink.name;
    else if (kind === 'neutral') word = 'XXXX';
    else { const others = INKS.filter((k) => k !== ink); word = others[(i >> 2) % 3].name; }
    out.push({ kind, word, ink: ink.name, color: ink.ink });
  }
  // Avoid the same ink twice in a row where possible.
  let list = shuffle(out);
  for (let pass = 0; pass < 4; pass++) for (let i = 1; i < list.length; i++) if (list[i].ink === list[i - 1].ink) { const j = (i + 3) % list.length; [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

/** Run a block of Stroop trials. Returns [{kind, word, ink, v, rt, ok}]. */
export async function runStroopTrials(api, trials, { feedback = false, progressFrom = 0, progressTo = 1 } = {}) {
  const layout = trialLayout({ buttons: INKS.map((k) => ({ v: k.name, label: '' })), tall: false });
  layout.resp.style.setProperty('--n', 2);
  layout.resp.querySelectorAll('button').forEach((b, i) => { b.innerHTML = `${swatch(INKS[i].ink)}${INKS[i].name[0]}${INKS[i].name.slice(1).toLowerCase()}`; });
  api.show(layout.root);
  const keys = { r: 'RED', g: 'GREEN', b: 'BLUE', p: 'PURPLE', 1: 'RED', 2: 'GREEN', 3: 'BLUE', 4: 'PURPLE' };
  const out = [];
  for (let i = 0; i < trials.length; i++) {
    const t = trials[i];
    layout.fb.textContent = '';
    layout.arena.replaceChildren(h('div', { class: 'fix' }, '+'));
    await api.wait(350 + Math.random() * 200);
    layout.arena.replaceChildren(h('div', { class: 'stim-word', style: `color:${t.color}` }, t.word));
    const t0 = await api.frame();
    const { v, rt } = await api.respond(layout.resp, { t0, timeout: 3000, keys });
    const ok = v === t.ink;
    out.push({ kind: t.kind, word: t.word, ink: t.ink, v, rt: Math.round(rt), ok });
    layout.arena.replaceChildren();
    if (!ok) { layout.fb.className = 'feedback bad'; layout.fb.textContent = v == null ? 'Too slow' : 'Not that one'; await api.wait(450); }
    else if (feedback) { layout.fb.className = 'feedback ok'; layout.fb.textContent = 'Yes'; await api.wait(200); }
    api.progress(progressFrom + ((i + 1) / trials.length) * (progressTo - progressFrom));
    await api.wait(200);
  }
  return out;
}

export function summarize(trials) {
  const by = (k) => cleanRTs(trials.filter((t) => t.kind === k && t.ok).map((t) => t.rt));
  const acc = (k) => { const a = trials.filter((t) => t.kind === k); return a.length ? a.filter((t) => t.ok).length / a.length : NaN; };
  return {
    con: median(by('congruent')), neu: median(by('neutral')), inc: median(by('incongruent')),
    accCon: acc('congruent'), accNeu: acc('neutral'), accInc: acc('incongruent'),
  };
}

export default {
  id: 'stroop',
  title: 'The Stroop effect',
  category: 'attention',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Name the colour of the ink, not the word. It is harder than it sounds.',
  intro: `<p>A word will appear in coloured ink. Tap the button for the <b>ink colour</b>, ignoring what the word says.</p>
    <p>Sometimes the word and ink match, sometimes they clash, and sometimes there is no word at all, just XXXX. Go as fast as you can without making mistakes.</p>
    <p style="font-size:14px;color:var(--mute)">About 50 words, after a short practice. On a keyboard you can use R, G, B and P.</p>`,
  finding: {
    summary: `<p>In 1935 John Ridley Stroop asked students to name the ink colours of printed words. When the words were colour names that clashed with the ink (RED printed in green), naming took <b>about 74% longer</b> than naming the colours of plain patches.</p>
      <p>Reading is so practised that it happens whether you want it or not. When the word and the ink disagree, your brain has to hold back the automatic answer, and that costs time. The task became one of the most used tools in psychology for measuring this kind of control, often called inhibition.</p>
      <p>The gap between clashing and matching words is the <b>Stroop interference</b>. Comparing with the XXXX trials splits it into two parts: how much a clashing word slows you, and how much a matching word helps.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>One of the most reliable effects in all of psychology. Colin MacLeod's 1991 review covered more than 700 studies, and the effect appears in nearly everyone who can read fluently, in many languages and with keys, voices or touch screens.</p>
      <p>What is debated is the explanation, not the effect, and whether a person's interference score is stable enough to compare people with each other: individual differences in Stroop scores are less reliable than the average effect is robust.</p>`,
  },
  sources: [
    { text: 'Stroop, J. R. (1935). Studies of interference in serial verbal reactions. Journal of Experimental Psychology, 18(6), 643–662.', url: 'https://doi.org/10.1037/h0054651' },
    { text: 'MacLeod, C. M. (1991). Half a century of research on the Stroop effect: An integrative review. Psychological Bulletin, 109(2), 163–203.', url: 'https://doi.org/10.1037/0033-2909.109.2.163' },
    { text: 'Hedge, C., Powell, G., & Sumner, P. (2018). The reliability paradox: Why robust cognitive tasks do not produce reliable individual differences. Behavior Research Methods, 50, 1166–1186.', url: 'https://doi.org/10.3758/s13428-017-0935-1' },
  ],
  metric: {
    key: 'interference', label: 'Stroop interference', short: 'Stroop', unit: 'ms slower on clashing words', better: 'down',
    fmt: (v) => `${Math.round(v)} ms`, band: [50, 150],
    note: 'How much longer clashing words take than matching ones. Button-press versions usually land between about 50 and 150 ms. It shrinks a little with practice and grows when you are tired or distracted.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g font-family="Outfit" font-weight="600" font-size="30" text-anchor="middle"><text x="90" y="62" fill="#1565C0">RED</text><text x="225" y="62" fill="#C62828">GREEN</text><text x="100" y="118" fill="#2E7D32">BLUE</text><text x="228" y="118" fill="#6A1B9A">PURPLE</text></g></svg>`,

  async run(api) {
    await api.screen({ eyebrow: 'Practice', title: 'Eight to warm up', body: '<p>Tap the ink colour. You will be told when you get one wrong.</p>', button: 'Start practice' });
    const practice = stroopTrials(3).slice(0, 8);
    await runStroopTrials(api, practice, { feedback: true, progressTo: 0.12 });
    await api.screen({ eyebrow: 'Now for real', title: 'Fast and accurate', body: '<p>No more feedback for right answers. Keep your thumbs near the buttons.</p>', button: 'Start' });
    await api.countdown();
    const trials = await runStroopTrials(api, stroopTrials(16), { progressFrom: 0.12, progressTo: 1 });
    const s = summarize(trials);
    return {
      metrics: { interference: s.inc - s.con, facilitation: s.neu - s.con, cost: s.inc - s.neu, accuracy: trials.filter((t) => t.ok).length / trials.length },
      data: { ...s, n: trials.length, errors: trials.filter((t) => !t.ok).length },
    };
  },

  report(run, runs) {
    const d = run.data, m = run.metrics;
    const inter = Math.round(m.interference);
    const shows = inter > 20;
    const figure = bars({
      items: [
        { label: 'Matching', value: d.con, color: C.tealM, sub: `${Math.round(d.accCon * 100)}% right` },
        { label: 'XXXX', value: d.neu, color: '#CBD3CF', sub: `${Math.round(d.accNeu * 100)}% right` },
        { label: 'Clashing', value: d.inc, color: C.teal, sub: `${Math.round(d.accInc * 100)}% right` },
      ],
      fmt: (v) => `${Math.round(v)}`, min: Math.max(0, Math.min(d.con, d.neu, d.inc) - 150), aria: `Median response times: matching ${Math.round(d.con)} ms, neutral ${Math.round(d.neu)} ms, clashing ${Math.round(d.inc)} ms`,
    });
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.interference != null);
    const verdict = inter > 150 ? `Clashing words cost you ${inter} ms, more than most people show with buttons. Reading had a strong grip on you today.`
      : inter > 50 ? `Clashing words slowed you by ${inter} ms, right in the typical range. Your reading kicked in automatically, just as Stroop found.`
      : inter > 20 ? `Clashing words slowed you by ${inter} ms, a small but clear effect. Some people get good at blurring their focus so the word registers less.`
      : inter >= 0 ? `You showed almost no slowdown (${inter} ms). That's unusual; it can happen when you focus on a corner of the letters, or after lots of practice.`
      : `You were actually ${-inter} ms faster on clashing words. That is rare and usually down to chance in a short run, a few slow matching trials, or a strategy like blurring your focus. Try again another day.`;
    return {
      headline: inter >= 0 ? `<div class="headline-num">${inter}<small>ms slower when the word clashed</small></div>` : `<div class="headline-num">${-inter}<small>ms faster when the word clashed</small></div>`,
      figure: `${figure}<div class="legend"><span>Median time to answer, in milliseconds</span></div>`,
      verdict,
      kv: [
        ['Help from a matching word', `${Math.round(m.facilitation)} ms`],
        ['Cost of a clashing word', `${Math.round(m.cost)} ms`],
        ['Errors', `${d.errors} of ${d.n}`],
        ...(prev.length ? [['Your average before', `${Math.round(mean(prev.map((r) => r.metrics.interference)))} ms`]] : []),
      ],
      note: m.accuracy < 0.8 ? `You got ${Math.round((1 - m.accuracy) * 100)}% of the words wrong, so these times rest on fewer trials than usual. Slowing down a little next time will give a cleaner number.` : undefined,
      showed: shows,
      summary: inter >= 0 ? `${inter} ms slower on clashing words` : `${-inter} ms faster on clashing words`,
    };
  },
};
