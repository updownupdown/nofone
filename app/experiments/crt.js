import { h } from '../kit.js';
import { numberLine, C } from '../charts.js';

// The three original items (Frederick, 2005). Answers are compared as numbers after `norm`.
const CLASSIC = [
  {
    k: 'bat', short: 'Bat and ball', q: 'A bat and a ball cost $1.10 in total. The bat costs $1.00 more than the ball. How much does the ball cost?',
    suffix: 'cents', correct: 5, lure: 10, unit: (v) => `${fmt(v)} cents`,
    norm: (v) => (v > 0 && v < 1.1 ? v * 100 : v), // 0.05 typed as dollars means 5 cents
  },
  {
    k: 'widgets', short: 'Machines', q: 'If it takes 5 machines 5 minutes to make 5 widgets, how long would it take 100 machines to make 100 widgets?',
    suffix: 'minutes', correct: 5, lure: 100, unit: (v) => `${fmt(v)} minutes`,
  },
  {
    k: 'lily', short: 'Lily pads', q: 'In a lake, there is a patch of lily pads. Every day, the patch doubles in size. If it takes 48 days for the patch to cover the entire lake, how long would it take for the patch to cover half of the lake?',
    suffix: 'days', correct: 47, lure: 24, unit: (v) => `${fmt(v)} days`,
  },
];

// For practice runs. The first four are adapted from the extended test of Toplak, West and Stanovich (2014);
// the rest are puzzles in the same style.
const MORE = [
  { k: 'paint', short: 'Painting a fence', q: 'Ana can paint a fence on her own in 6 hours. Ben can paint the same fence on his own in 12 hours. Working together, how many hours would it take them?', suffix: 'hours', correct: 4, lure: 9 },
  { k: 'rank', short: 'Class rank', q: 'Jo got both the 15th highest and the 15th lowest mark in the class. How many students are in the class?', suffix: 'students', correct: 29, lure: 30 },
  { k: 'pig', short: 'Buying and selling', q: 'A man buys a pig for $60, sells it for $70, buys it back for $80 and sells it again for $90. How much has he made in total?', suffix: 'dollars', correct: 20, lure: 10 },
  { k: 'shares', short: 'Shares', choice: true, q: 'Simon invests $8,000 in shares. Six months later the shares are down 50%. Over the next three months they go up 75%. Compared with where he started, Simon has now:', options: [{ label: 'Broken even', value: 'even' }, { label: 'Made money', value: 'ahead' }, { label: 'Lost money', value: 'behind' }], correct: 'behind', lure: 'ahead' },
  { k: 'pen', short: 'Notebook and pen', q: 'A notebook and a pen cost $2.20 in total. The notebook costs $2.00 more than the pen. How much does the pen cost?', suffix: 'cents', correct: 10, lure: 20, norm: (v) => (v > 0 && v < 2.2 ? v * 100 : v) },
  { k: 'cats', short: 'Cats and mice', q: 'If 3 cats catch 3 mice in 3 minutes, how many minutes would it take 30 cats to catch 30 mice?', suffix: 'minutes', correct: 3, lure: 30 },
  { k: 'culture', short: 'Growing culture', q: 'A culture of bacteria doubles in size every hour. It fills its dish in 20 hours. After how many hours was the dish a quarter full?', suffix: 'hours', correct: 18, lure: 5 },
  { k: 'race', short: 'The race', q: 'You are running a race and you overtake the person in second place. What place are you in now?', suffix: 'place', correct: 2, lure: 1 },
  { k: 'sheep', short: 'Sheep', q: 'A farmer had 15 sheep. All but 8 died. How many sheep are left?', suffix: 'sheep', correct: 8, lure: 7 },
];

const fmt = (v) => (Math.round(v * 100) / 100).toString();
const ALL = [...CLASSIC, ...MORE];

function show(item, v) {
  if (item.choice) return item.options.find((o) => o.value === v)?.label || String(v);
  return item.unit ? item.unit(v) : `${fmt(v)} ${item.suffix}`;
}

export default {
  id: 'crt',
  title: 'The Cognitive Reflection Test',
  cover: 'Three quick puzzles',
  category: 'judgement',
  minutes: 2,
  blind: true,
  oneShot: true,
  hook: 'Three short puzzles. Most people find them easy.',
  intro: `<p>Three short puzzles, each with a number for an answer. There is no time limit, but there's no need to agonise either: answer the way you naturally would.</p>
    <p>Please don't use a calculator, pen or search.</p>`,
  finding: {
    summary: `<p>In 2005 Shane Frederick published three puzzles he called the <b>Cognitive Reflection Test</b>. Each has an answer that springs to mind at once and is wrong: 10 cents for the ball (then the bat would cost $1.10 and the total $1.20), 100 minutes for the machines, and 24 days for the lily pads. The right answers are 5 cents, 5 minutes and 47 days.</p>
      <p>Across 3,428 people, mostly university students, the average score was <b>1.24 out of 3</b>. A third got none right and only 17% got all three. Average scores ranged from 0.57 at one university to 2.18 at MIT. When people got an item wrong, they usually gave exactly the intuitive answer, which shows the puzzles are not hard so much as tempting.</p>
      <p>Frederick argued the test measures a habit: stopping to check a first answer that feels right. Higher scorers were more patient in choices about money over time and behaved differently with risk. The test became one of the most used short measures in judgement research.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The core pattern has replicated in many countries and samples: lots of people give the intuitive wrong answers, and those wrong answers dominate the errors. Scores predict how people do on many other reasoning tasks, such as resisting biases and spotting fake news headlines. Researchers debate how much the test measures reflection rather than plain numeracy, since all three items involve arithmetic.</p>
      <p>Its fame is now a problem. By the mid-2010s, many online research participants had seen these items before, and people who had seen them scored higher (Stieger and Reips, 2016; Haigh, 2016). Still, a 2018 study by Michał Białek and Gordon Pennycook found the test kept its links with other measures even in people who had done it before. Newer items, like those in the extended test by Toplak, West and Stanovich, are used to get round familiarity.</p>`,
  },
  sources: [
    { text: 'Frederick, S. (2005). Cognitive reflection and decision making. Journal of Economic Perspectives, 19(4), 25–42.', url: 'https://doi.org/10.1257/089533005775196732' },
    { text: 'Toplak, M. E., West, R. F., & Stanovich, K. E. (2014). Assessing miserly information processing: An expansion of the Cognitive Reflection Test. Thinking & Reasoning, 20(2), 147–168.', url: 'https://doi.org/10.1080/13546783.2013.844729' },
    { text: 'Stieger, S., & Reips, U.-D. (2016). A limitation of the Cognitive Reflection Test: Familiarity. PeerJ, 4, e2395.', url: 'https://doi.org/10.7717/peerj.2395' },
    { text: 'Bialek, M., & Pennycook, G. (2018). The cognitive reflection test is robust to multiple exposures. Behavior Research Methods, 50(5), 1953–1959.', url: 'https://doi.org/10.3758/s13428-017-0963-x' },
  ],
  extra: {
    title: 'Practice runs',
    html: `<p>Repeat runs use new puzzles in the same style, four adapted from the extended test by Toplak, West and Stanovich and a few classic brain teasers. Each has a tempting first answer. Notice the moment the answer arrives, and check it before you commit.</p>`,
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M44 104 L92 52" stroke-width="7" opacity=".8"/><circle cx="104" cy="100" r="8" fill="currentColor" stroke="none" opacity=".35"/><g transform="translate(160 76)"><circle r="20"/><circle r="6"/><path d="M0 -26 v6 M0 20 v6 M-26 0 h6 M20 0 h6 M-18 -18 l4 4 M14 14 l4 4 M-18 18 l4 -4 M14 -14 l4 -4"/></g><g opacity=".85"><circle cx="236" cy="62" r="10"/><circle cx="262" cy="84" r="14"/><circle cx="230" cy="96" r="7"/></g></g><g fill="currentColor" opacity=".18"><circle cx="236" cy="62" r="10"/><circle cx="262" cy="84" r="14"/><circle cx="230" cy="96" r="7"/></g><path d="M30 126 H290" stroke="currentColor" stroke-width="1.5" opacity=".35"/></svg>`,

  async run(api) {
    const practice = (api.history || []).some((r) => !r.practice);
    let items = CLASSIC;
    if (practice) {
      const used = api.used();
      let pool = MORE.filter((x) => !used.includes(x.k));
      if (pool.length < 3) pool = MORE;
      items = pool.slice(0, 3);
    }
    const answers = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      api.progress(0.04 + (i / (items.length + 1)) * 0.92);
      const t0 = performance.now();
      let v;
      if (it.choice) {
        v = await api.choose({ eyebrow: `Puzzle ${i + 1} of ${items.length}`, title: it.q, options: it.options });
      } else {
        const raw = await api.input({
          eyebrow: `Puzzle ${i + 1} of ${items.length}`, title: it.q, type: 'number', suffix: it.suffix, placeholder: 'Your answer', button: 'Next',
          validate: (x) => (x < 0 ? 'A positive number, please.' : null),
        });
        v = it.norm ? it.norm(raw) : raw;
        v = Math.round(v * 1000) / 1000;
      }
      const secs = Math.round((performance.now() - t0) / 100) / 10;
      answers.push({ k: it.k, v, ok: v === it.correct, lure: v === it.lure, secs });
    }
    api.progress(0.96);
    if (practice) api.markUsed(items.map((x) => x.k));
    const seen = practice ? 'practice' : await api.choose({
      eyebrow: 'One last question', title: 'Had you seen any of these puzzles before?',
      body: '<p>An honest answer helps interpret your score.</p>',
      options: [{ label: 'No, none of them', value: 'none' }, { label: 'Yes, one or two', value: 'some' }, { label: 'Yes, all of them', value: 'all' }, { label: 'Not sure', value: 'unsure' }],
    });
    api.progress(1);
    const score = answers.filter((a) => a.ok).length;
    const lures = answers.filter((a) => a.lure).length;
    return {
      metrics: { score, lures },
      data: { set: practice ? 'more' : 'classic', answers, seen },
      cond: practice ? 'new puzzles' : 'original items',
    };
  },

  report(run) {
    const d = run.data;
    const { score, lures } = run.metrics;
    const n = d.answers.length;
    const items = d.answers.map((a) => ALL.find((x) => x.k === a.k)).filter(Boolean);
    const classic = d.set === 'classic';

    // Figure: one row per puzzle, then (for the original items) where the score sits among Frederick's samples.
    const rowH = 46, H = n * rowH + 6;
    let rows = `<svg viewBox="0 0 330 ${H}" width="330" height="${H}" role="img" aria-label="${d.answers.map((a, i) => `${items[i]?.short}: you said ${show(items[i], a.v)}, ${a.ok ? 'right' : a.lure ? 'the intuitive answer' : 'wrong'}`).join('; ')}">`;
    d.answers.forEach((a, i) => {
      const it = items[i]; if (!it) return;
      const y = i * rowH + 4;
      const col = a.ok ? C.teal : a.lure ? C.red : C.amber;
      rows += `<line x1="0" x2="330" y1="${y}" y2="${y}" stroke="${C.grid}"/>`;
      rows += a.ok ? `<circle cx="9" cy="${y + 21}" r="6.5" fill="${col}"/>` : `<circle cx="9" cy="${y + 21}" r="6" fill="#fff" stroke="${col}" stroke-width="2"/>`;
      rows += `<text x="24" y="${y + 18}" font-size="13" font-family="Outfit, sans-serif" fill="${C.ink}" font-weight="500">${it.short}</text>`;
      rows += `<text x="24" y="${y + 35}" font-size="11.5" font-family="Outfit, sans-serif" fill="${C.mute}">${a.ok ? 'right' : a.lure ? 'the tempting answer' : 'not the tempting answer, but not right'}</text>`;
      rows += `<text x="328" y="${y + 18}" font-size="13" font-family="Outfit, sans-serif" fill="${col}" font-weight="600" text-anchor="end">You: ${show(it, a.v)}</text>`;
      rows += `<text x="328" y="${y + 35}" font-size="11.5" font-family="Outfit, sans-serif" fill="${C.mute}" text-anchor="end">${a.ok ? `tempting: ${show(it, it.lure)}` : `answer: ${show(it, it.correct)}`}</text>`;
    });
    rows += '</svg>';
    const line = classic && n === 3 ? numberLine({
      min: 0, max: 3, fmt: (v) => `${v}`, h: 100,
      marks: [
        { v: 0.57, label: '0.57', color: C.faint, shape: 'ring' },
        { v: 1.24, label: 'Average 1.24', color: C.teal },
        { v: 2.18, label: 'MIT 2.18', color: C.faint, shape: 'ring' },
        { v: score, label: `You ${score}`, color: C.ink, shape: 'tri' },
      ],
      aria: `Your score ${score} out of 3, against an average of 1.24 and university averages from 0.57 to 2.18`,
    }) : '';
    const figure = `${rows}${line ? `<div class="legend" style="margin:10px 0 -4px"><span>Average scores out of 3 in Frederick's samples: the lowest university, everyone, and MIT</span></div>${line}` : ''}`;

    let verdict;
    if (classic) {
      verdict = score === 3 ? 'All three right. Only 17% of Frederick\'s volunteers managed that, and his best-scoring group, MIT students, averaged 2.18.'
        : score === 2 ? `Two out of three, well above the average of 1.24 across Frederick's 3,428 volunteers.`
        : score === 1 ? 'One out of three, close to the average of 1.24 across Frederick\'s 3,428 volunteers.'
        : 'None right this time, like a third of Frederick\'s volunteers. These items are built to trip up quick thinking, not to measure intelligence on their own.';
    } else {
      verdict = `${score} of ${n} right on these newer puzzles.`;
    }
    const wrong = n - score;
    if (lures) verdict += lures === wrong ? ` ${wrong === 1 ? 'Your wrong answer was the tempting one' : wrong === 2 ? 'Both your wrong answers were the tempting ones' : 'All your wrong answers were the tempting ones'}, the classic pattern: the first answer arrived and felt right enough to keep.`
      : ` ${lures} of your ${wrong} wrong answers ${lures === 1 ? 'was the tempting one' : 'were the tempting ones'}, the classic pattern.`;
    else if (score < n) verdict += ` ${n - score === 1 ? 'Your wrong answer was not the tempting one' : 'Your wrong answers were not the tempting ones'}, which is less common: most errors on this test are the intuitive answer exactly.`;
    const seenNote = d.seen === 'some' || d.seen === 'all' ? 'You had seen some of these before, so your score is not a clean measure. Familiar people score higher, which is why researchers now often use newer items. ' : '';
    const slow = d.answers.filter((a) => a.ok).map((a) => a.secs), quick = d.answers.filter((a) => a.lure).map((a) => a.secs);
    const kv = d.answers.map((a, i) => [items[i]?.short || a.k, `${a.secs.toFixed(1)} s`]);

    return {
      headline: `<div class="headline-num">${score}<small>of ${n} right</small></div>`,
      figure,
      verdict,
      kv: [...kv, ...(classic ? [['Seen before', { none: 'No', some: 'Some', all: 'All', unsure: 'Not sure' }[d.seen] || '']] : [])],
      note: `${seenNote}${slow.length && quick.length ? 'Compare your times: tempting answers tend to come faster than worked-out ones. ' : ''}A score on three items is coarse, and it moves a lot with whether you happened to pause on a given puzzle.`,
      showed: lures > 0,
      summary: `${score} of ${n} right${lures ? `, ${lures} tempting answer${lures === 1 ? '' : 's'}` : ''}`,
    };
  },
};
