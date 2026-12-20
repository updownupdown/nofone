import { h } from '../kit.js';
import { shuffle } from '../stats.js';
import { C } from '../charts.js';

// Two sets of items. The classic set is used for the first, fair run; the other keeps practice runs fresh.
// Each probability item: a description, the single statement, and the conjunction that adds a fitting detail.
const SETS = {
  classic: {
    main: {
      k: 'linda', name: 'Linda', title: 'Meet Linda',
      text: 'Linda is 31 years old, single, outspoken and very bright. She majored in philosophy. As a student, she was deeply concerned with issues of discrimination and social justice, and also participated in anti-nuclear demonstrations.',
      single: 'Linda is a bank teller.',
      conj: 'Linda is a bank teller and is active in the feminist movement.',
      big: 'Bank tellers', small: 'Feminist bank tellers', group: 'bank tellers', pick: 'bank teller and feminist',
    },
    more: [
      {
        k: 'tom', name: 'Tom', title: 'Meet Tom',
        text: 'Tom is 34. He is clever but not very imaginative, likes things orderly and keeps to himself. At school he was strong in maths and weak in art and literature.',
        single: 'Tom plays saxophone in a jazz band as a hobby.',
        conj: 'Tom is an accountant who plays saxophone in a jazz band as a hobby.',
      },
      {
        k: 'tennis', name: 'Tennis final', title: 'A tennis final',
        text: 'The world number one in women’s tennis has reached the final of a major tournament. Her opponent is ranked around 50th in the world.',
        single: 'The world number one loses the first set.',
        conj: 'The world number one loses the first set but goes on to win the match.',
      },
    ],
    freq: {
      k: 'daniel', name: 'Daniel',
      text: 'Daniel is 29. He is warm, talkative and loves being the centre of attention. At university he studied drama and spent most evenings rehearsing for plays.',
      lead: 'Picture 100 men who all fit this description.',
      a: 'How many of the 100 are primary school teachers?',
      b: 'How many of the 100 are primary school teachers who also act in an amateur theatre group?',
      aShort: 'teachers', bShort: 'teachers who act',
    },
  },
  fresh: {
    main: {
      k: 'priya', name: 'Priya', title: 'Meet Priya',
      text: 'Priya is 33. She studied biology, cycles everywhere, grows her own vegetables and has strong views about climate change. At university she organised campus clean-ups and wrote for the student paper about pollution.',
      single: 'Priya works for an insurance company.',
      conj: 'Priya works for an insurance company and volunteers for an environmental group.',
      big: 'Insurance workers', small: 'Volunteers among them', group: 'insurance workers', pick: 'insurance and volunteering',
    },
    more: [
      {
        k: 'marco', name: 'Marco', title: 'Meet Marco',
        text: 'Marco is 40. He is fit, fearless and happiest outdoors. He has climbed in the Alps and the Rockies and spends every holiday in the mountains.',
        single: 'Marco writes poetry in his spare time.',
        conj: 'Marco works as a mountain guide and writes poetry in his spare time.',
      },
      {
        k: 'football', name: 'Football cup tie', title: 'A cup tie',
        text: 'The top team in a national football league is playing a cup match against a team from two divisions below.',
        single: 'The top team concedes the first goal.',
        conj: 'The top team concedes the first goal but goes on to win the match.',
      },
    ],
    freq: {
      k: 'grace', name: 'Grace',
      text: 'Grace is 45. She is disciplined and energetic, trains before work every morning and plans her year around long-distance races.',
      lead: 'Picture 100 women who all fit this description.',
      a: 'How many of the 100 are librarians?',
      b: 'How many of the 100 are librarians who also run marathons?',
      aShort: 'librarians', bShort: 'librarians who run marathons',
    },
  },
};

/** Two number fields on one screen. Resolves [a, b]. */
async function numberPair(api, { eyebrow, title, body, labels, suffix = '', button = 'Continue', validate }) {
  const mk = (label) => {
    const id = `np${Math.random().toString(36).slice(2, 7)}`;
    const f = h('input', { id, class: 'field', type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'next' });
    const wrap = h('div', {}, h('label', { class: 'field-label', for: id }, label),
      h('div', { style: 'display:flex;align-items:center;gap:8px' }, f, suffix && h('span', { style: 'color:var(--mute);flex:none' }, suffix)));
    return { f, wrap };
  };
  const A = mk(labels[0]), B = mk(labels[1]);
  const err = h('div', { class: 'feedback bad', 'aria-live': 'polite', style: 'height:auto;min-height:22px' });
  const go = h('button', { class: 'btn dark block', type: 'submit' }, button);
  const form = h('form', { class: 'screen', novalidate: true },
    eyebrow && h('div', { class: 'eyebrow teal' }, eyebrow), title && h('h2', {}, title), body && h('div', { class: 'body', html: body }),
    h('div', { class: 'stack', style: 'gap:12px' }, A.wrap, B.wrap, err), h('div', { class: 'foot' }, go));
  form.onsubmit = (e) => e.preventDefault();
  A.f.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); B.f.focus(); } };
  api.show(form, { cls: 'allow-select' });
  setTimeout(() => A.f.focus(), 60);
  const num = (s) => parseFloat(String(s).replace(/[,\s$%]/g, ''));
  for (;;) {
    await api.tap(go);
    const a = num(A.f.value), b = num(B.f.value);
    if (!isFinite(a) || !isFinite(b)) { err.textContent = 'Please type a number in both boxes.'; continue; }
    const msg = validate?.(a, b);
    if (msg) { err.textContent = msg; continue; }
    return [a, b];
  }
}

/** Nested sets: the conjunction sits inside the single statement. */
function venn(big, small, y0 = 0) {
  return `<g transform="translate(0 ${y0})">
    <ellipse cx="165" cy="70" rx="150" ry="62" fill="${C.tealL}" stroke="${C.teal}" stroke-width="1.5"/>
    <ellipse cx="215" cy="84" rx="62" ry="32" fill="#fff" stroke="${C.red}" stroke-width="1.5"/>
    <text x="40" y="58" font-size="13" font-family="Outfit, sans-serif" fill="${C.teal}" font-weight="600">${big}</text>
    <text x="40" y="76" font-size="11" font-family="Outfit, sans-serif" fill="${C.mute}">all of them</text>
    <text x="215" y="82" font-size="11.5" font-family="Outfit, sans-serif" fill="${C.red}" font-weight="600" text-anchor="middle">${small}</text>
    <text x="215" y="97" font-size="10.5" font-family="Outfit, sans-serif" fill="${C.mute}" text-anchor="middle">only some of them</text>
  </g>`;
}

const fmtN = (v) => String(Math.round(v * 10) / 10);
const OK_MARK = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff" stroke="${C.teal}" stroke-width="2"/>`;
const BAD_MARK = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="${C.red}"/>`;

export default {
  id: 'linda',
  title: 'The conjunction fallacy',
  cover: 'Meet Linda',
  category: 'judgement',
  minutes: 2,
  blind: true,
  oneShot: true,
  hook: 'Read a few short descriptions of people and events, and say what seems more likely.',
  intro: `<p>You'll read four short descriptions. For the first three, pick which of two statements is <b>more probable</b>. For the last, give two quick estimates.</p>
    <p>There is no time limit and nothing to look up. Go with your honest judgement.</p>`,
  finding: {
    summary: `<p>In 1983 Amos Tversky and Daniel Kahneman described Linda to university students: 31, single, outspoken, very bright, a philosophy graduate who had cared deeply about discrimination and social justice and joined anti-nuclear protests. Then they asked which was more probable: that Linda is a bank teller, or that she is a bank teller <b>and</b> active in the feminist movement.</p>
      <p>Asked directly, <b>85%</b> of 142 students at the University of British Columbia picked the second. In a longer version where people ranked eight statements, 89% of students with no training in statistics ranked "feminist bank teller" above "bank teller". Yet the second statement can never be the more probable one: every feminist bank teller is also a bank teller. Adding a detail can only shrink the set of people who fit.</p>
      <p>Tversky and Kahneman called this the <b>conjunction fallacy</b>. They argued we judge by <b>representativeness</b>: how well a story matches a stereotype, not how likely it is. A detailed story that fits feels more probable than a thin one that doesn't, which matters well beyond puzzles, in forecasts, court cases and medical diagnoses, where vivid, specific scenarios tend to be overrated.</p>
      <p>The same paper showed that the error shrinks when the question asks about counts. In a health-survey problem, 65% of people broke the conjunction rule when asked for percentages, but only 25% did when asked "how many of 100 people".</p>`,
  },
  replication: {
    status: 'replicated',
    label: 'Replicated, meaning debated',
    text: `<p>The basic result is one of the most reproduced in judgement research. It appears with different stories, in many countries, and among people with training in statistics, though less often. In one 2010 study, 58% of students working alone fell for a Linda-style problem. Paying for correct answers cut that to 33%, and letting people discuss it in groups of three, with pay, cut it to about 10%.</p>
      <p>What the effect means is still argued over. Ralph Hertwig and Gerd Gigerenzer pointed out that "probable" has everyday meanings like "plausible" or "makes sense", and that people may read "Linda is a bank teller" as "a bank teller who is <i>not</i> a feminist". When the same question is asked as counts ("of 100 people like Linda, how many..."), the error drops sharply, though in an adversarial collaboration with Kahneman they agreed it does not vanish entirely. So it is clear that people break the conjunction rule; how much of that is a reasoning error, and how much a sensible reading of an odd question, is still debated.</p>`,
  },
  sources: [
    { text: 'Tversky, A., & Kahneman, D. (1983). Extensional versus intuitive reasoning: The conjunction fallacy in probability judgment. Psychological Review, 90(4), 293–315.', url: 'https://doi.org/10.1037/0033-295X.90.4.293' },
    { text: 'Hertwig, R., & Gigerenzer, G. (1999). The "conjunction fallacy" revisited: How intelligent inferences look like reasoning errors. Journal of Behavioral Decision Making, 12(4), 275–305.', url: 'https://doi.org/10.1002/(SICI)1099-0771(199912)12:4%3C275::AID-BDM323%3E3.0.CO;2-M' },
    { text: 'Mellers, B., Hertwig, R., & Kahneman, D. (2001). Do frequency representations eliminate conjunction effects? An exercise in adversarial collaboration. Psychological Science, 12(4), 269–275.', url: 'https://doi.org/10.1111/1467-9280.00350' },
    { text: 'Charness, G., Karni, E., & Levin, D. (2010). On the conjunction fallacy in probability judgment: New experimental evidence regarding Linda. Games and Economic Behavior, 68(2), 551–556.', url: 'https://doi.org/10.1016/j.geb.2009.09.003' },
  ],
  extra: {
    title: 'Why it feels so right',
    html: `<p>A useful check: before comparing two stories, ask whether one is a special case of the other. If it is, it cannot be more likely, however well it fits.</p>
      <p>Thinking in counts helps too. Imagine 100 people like Linda. Some are bank tellers. Of those, some are also feminists. The second group can only be the same size or smaller.</p>`,
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="86" y="28" width="148" height="96" rx="10" fill="#fff" stroke="currentColor" stroke-width="1.5"/><circle cx="120" cy="64" r="15" fill="currentColor" opacity=".18"/><path d="M98 104 c4 -14 14 -20 22 -20 s18 6 22 20" fill="currentColor" opacity=".18"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M154 54 H214" opacity=".7"/><path d="M154 68 H204" opacity=".4"/><path d="M154 82 H210" opacity=".4"/><path d="M154 96 H192" opacity=".4"/></g><circle cx="234" cy="28" r="10" fill="currentColor"/><text x="234" y="32.5" font-family="Outfit" font-size="13" font-weight="600" fill="#fff" text-anchor="middle">?</text></svg>`,

  async run(api) {
    const practice = (api.history || []).some((r) => !r.practice);
    const setKey = practice ? 'fresh' : 'classic';
    const S = SETS[setKey];
    const probItems = [S.main, ...S.more];
    const total = probItems.length + 1;
    const items = [];
    for (let i = 0; i < probItems.length; i++) {
      const it = probItems[i];
      api.progress(0.04 + (i / total) * 0.94);
      const conjFirst = Math.random() < 0.5;
      const opts = [{ label: it.single, value: 'single' }, { label: it.conj, value: 'conj' }];
      const t0 = performance.now();
      const v = await api.choose({
        eyebrow: `${i + 1} of ${total}`, title: it.title,
        body: `<p>${it.text}</p><p style="color:var(--ink)">Which of these two statements is <b>more probable</b>?</p>`,
        options: conjFirst ? opts.reverse() : opts,
      });
      items.push({ k: it.k, conj: v === 'conj', conjFirst, secs: Math.round((performance.now() - t0) / 100) / 10 });
    }
    api.progress(0.04 + (probItems.length / total) * 0.94);
    const F = S.freq;
    const [a, b] = await numberPair(api, {
      eyebrow: `${total} of ${total}`, title: `Meet ${F.name}`,
      body: `<p>${F.text}</p><p style="color:var(--ink)">${F.lead}</p>`,
      labels: [F.a, F.b], suffix: 'of 100', button: 'Done',
      validate: (x, y) => (x < 0 || y < 0 || x > 100 || y > 100 ? 'Each answer should be between 0 and 100.' : null),
    });
    api.progress(1);
    const conjCount = items.filter((x) => x.conj).length;
    return {
      metrics: { conj: conjCount, freqViolation: b > a ? 1 : 0 },
      data: { set: setKey, items, freq: { k: F.k, a, b } },
      cond: setKey === 'classic' ? 'classic items' : 'fresh items',
    };
  },

  report(run) {
    const d = run.data;
    const S = SETS[d.set] || SETS.classic;
    const main = d.items[0];
    const fell = !!main?.conj;
    const conjCount = d.items.filter((x) => x.conj).length;
    const fv = d.freq.b > d.freq.a;
    const names = [S.main.name, ...S.more.map((m) => m.name)];

    // Figure: nested sets, then a row per question.
    const rows = d.items.map((it, i) => ({ name: names[i] || it.k, bad: it.conj, text: it.conj ? 'chose the longer story' : 'chose the single statement' }))
      .concat([{ name: `${S.freq.name}, as counts`, bad: fv, text: `${fmtN(d.freq.b)} in the subgroup, ${fmtN(d.freq.a)} in all` }]);
    const rowH = 26, top = 150;
    let svg = `<svg viewBox="0 0 330 ${top + rows.length * rowH + 6}" width="330" height="${top + rows.length * rowH + 6}" role="img" aria-label="The combined statement is a smaller group inside the single one. Your answers: ${rows.map((r) => `${r.name}, ${r.text}`).join('; ')}">`;
    svg += venn(S.main.big, S.main.small, 4);
    rows.forEach((r, i) => {
      const y = top + i * rowH + 12;
      svg += `<line x1="0" x2="330" y1="${y - 13}" y2="${y - 13}" stroke="${C.grid}"/>`;
      svg += r.bad ? BAD_MARK(10, y) : OK_MARK(10, y);
      svg += `<text x="26" y="${y + 4}" font-size="12.5" font-family="Outfit, sans-serif" fill="${C.ink}">${r.name}</text>`;
      svg += `<text x="328" y="${y + 4}" font-size="11.5" font-family="Outfit, sans-serif" fill="${r.bad ? C.red : C.mute}" text-anchor="end">${r.text}</text>`;
    });
    svg += '</svg>';

    const who = S.main.name;
    const others = conjCount - (fell ? 1 : 0);
    let verdict = fell
      ? `You picked "${S.main.conj.replace(/\.$/, '')}" as more probable, as did 85% of the students in the 1983 study. It feels right because the description fits, but it can't be more likely: it describes a smaller group inside all ${S.main.group}.`
      : `You picked the plain statement about ${who}, which is the logically safe answer. Only about 15% of the original students did the same. Whether it felt like a close call or an obvious trap, you resisted the pull of the story.`;
    if (!fell && others > 0) verdict += ` You did choose the longer story ${others === 1 ? 'once' : `${others} times`} on the later questions, though.`;
    if (fell && others === 0) verdict += ' On the next two questions you chose the plain statement, so the pattern may have become clearer as you went.';
    const freqLine = fv
      ? `Asked in counts, you still put more ${S.freq.bShort} (${d.freq.b}) than ${S.freq.aShort} (${d.freq.a}), which is impossible.`
      : `Asked in counts, your answers were consistent: ${d.freq.b} ${S.freq.bShort} out of ${d.freq.a} ${S.freq.aShort}. Counting is exactly the format that makes the error rarer.`;

    return {
      headline: `<div class="headline-num">${conjCount}<small>of ${d.items.length} times you chose the longer story</small></div>`,
      figure: `${svg}<div class="legend"><span><i style="background:${C.red}"></i>chose the combined statement</span><span><i style="background:#fff;box-shadow:inset 0 0 0 1.5px ${C.teal}"></i>logically consistent</span></div>`,
      verdict: `${verdict} ${freqLine}`,
      kv: [
        [`${who}: your pick`, fell ? 'Both together' : 'The single statement'],
        ['Original students choosing both', '85%'],
        ['Counts version', fv ? 'Inconsistent' : 'Consistent'],
      ],
      note: 'One answer from one person says little on its own, and there are reasonable readings of "probable" that make the longer story a fair choice. The counts question is the cleaner test of the rule itself.',
      showed: fell,
      summary: fell ? `Chose "${S.main.pick}" (${conjCount} of ${d.items.length} conjunctions)` : `Chose the single statement (${conjCount} of ${d.items.length} conjunctions)`,
    };
  },
};
