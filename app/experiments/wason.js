import { h } from '../kit.js';
import { shuffle, pick } from '../stats.js';
import { C } from '../charts.js';

// Each puzzle has four cards in the roles of the rule "if P then Q": P, not-P, Q, not-Q.
// The cards you must turn are P (it might hide not-Q) and not-Q (it might hide P).
const ROLES = ['P', 'notP', 'Q', 'notQ'];
const CORRECT = ['P', 'notQ'];

const VOWELS = ['A', 'E', 'I', 'O', 'U'];
const CONSONANTS = ['K', 'D', 'M', 'R', 'T', 'S', 'N'];
const EVENS = ['2', '4', '6', '8'];
const ODDS = ['3', '5', '7', '9'];

const CLASSIC_ABSTRACT = {
  k: 'classic',
  rule: 'If a card has a vowel on one side, then it has an even number on the other side.',
  setup: 'Each card has a letter on one side and a number on the other. You can see one side of each card.',
  faces: { P: 'A', notP: 'K', Q: '4', notQ: '7' },
  order: ['P', 'notP', 'Q', 'notQ'],
  pLabel: 'a vowel', qLabel: 'an even number',
};

function freshAbstract() {
  const flip = Math.random() < 0.5;
  // Half the time the rule runs from consonants to odd numbers, so repeats don't feel identical.
  const faces = flip
    ? { P: pick(CONSONANTS), notP: pick(VOWELS), Q: pick(ODDS), notQ: pick(EVENS) }
    : { P: pick(VOWELS), notP: pick(CONSONANTS), Q: pick(EVENS), notQ: pick(ODDS) };
  return {
    k: 'fresh',
    rule: flip ? 'If a card has a consonant on one side, then it has an odd number on the other side.' : 'If a card has a vowel on one side, then it has an even number on the other side.',
    setup: 'Each card has a letter on one side and a number on the other. You can see one side of each card.',
    faces, order: shuffle(ROLES),
    pLabel: flip ? 'a consonant' : 'a vowel', qLabel: flip ? 'an odd number' : 'an even number',
  };
}

// Rules about permission and obligation, with the same logical form.
const SOCIAL = [
  {
    k: 'bar', title: 'At the bar',
    setup: 'You are checking a bar for the licensing board. Each card is one customer: on one side is what they are drinking, on the other their age.',
    rule: 'If a person is drinking beer, they must be at least 19 years old.',
    faces: { P: 'Beer', notP: 'Cola', Q: '25 years old', notQ: '16 years old' },
    ask: 'Which cards must you turn over to find out whether anyone is breaking the rule?',
    why: 'the beer drinker (they might be under 19) and the 16-year-old (they might be drinking beer)',
  },
  {
    k: 'car', title: 'The shared car',
    setup: 'Four housemates share a car. Each card is one housemate: on one side, whether they borrowed the car this week; on the other, whether they filled the tank.',
    rule: 'If you borrow the car, you must fill up the tank.',
    faces: { P: 'Borrowed the car', notP: 'Did not borrow it', Q: 'Filled the tank', notQ: 'Did not fill the tank' },
    ask: 'Which cards must you turn over to find out whether anyone broke the rule?',
    why: 'the housemate who borrowed it (did they fill up?) and the one who did not fill the tank (did they borrow it?)',
  },
  {
    k: 'pool', title: 'The hotel pool',
    setup: 'You are the lifeguard at a hotel. Each card is one guest: on one side, where they are; on the other, whether they are wearing a guest wristband.',
    rule: 'If a guest is in the pool, they must be wearing a wristband.',
    faces: { P: 'In the pool', notP: 'In the café', Q: 'Wristband', notQ: 'No wristband' },
    ask: 'Which cards must you turn over to find out whether anyone is breaking the rule?',
    why: 'the guest in the pool (do they have a wristband?) and the guest with no wristband (are they in the pool?)',
  },
  {
    k: 'train', title: 'On the train',
    setup: 'You are a ticket inspector. Each card is one passenger: on one side, the carriage they are sitting in; on the other, the ticket they hold.',
    rule: 'If a passenger is sitting in first class, they must hold a first-class ticket.',
    faces: { P: 'First class', notP: 'Standard class', Q: 'First-class ticket', notQ: 'Standard ticket' },
    ask: 'Which cards must you turn over to find out whether anyone is breaking the rule?',
    why: 'the first-class passenger (what ticket?) and the standard ticket holder (where are they sitting?)',
  },
];

function classify(picked) {
  const s = new Set(picked);
  const has = (r) => s.has(r);
  if (s.size === 2 && has('P') && has('notQ')) return 'correct';
  if (s.size === 2 && has('P') && has('Q')) return 'pq';
  if (s.size === 1 && has('P')) return 'p';
  if (s.size === 3 && has('P') && has('Q') && has('notQ')) return 'pqnq';
  if (s.size === 4) return 'all';
  return 'other';
}
const PATTERN = {
  correct: 'the right pair',
  pq: 'the two cards named in the rule',
  p: 'only the first card in the rule',
  pqnq: 'three cards, one too many',
  all: 'all four cards',
  other: 'another combination',
};

/** Four tappable cards. Resolves the roles picked. */
async function pickCards(api, { eyebrow, title, setup, rule, ask, faces, order, small }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chosen = new Set();
  const done = h('button', { class: 'btn dark block', type: 'button', disabled: true }, 'Done');
  const count = h('div', { class: 'hint', 'aria-live': 'polite' }, 'Tap the cards you would turn over.');
  const style = (on) => [
    'aspect-ratio:5/7', 'border-radius:12px', 'display:grid', 'place-items:center', 'padding:6px', 'text-align:center',
    `font-size:${small ? '14px' : '34px'}`, `font-weight:${small ? 500 : 600}`, 'line-height:1.2',
    `border:1.5px solid ${on ? C.teal : '#CBD3CF'}`, `background:${on ? C.tealL : '#fff'}`, `color:${C.ink}`,
    `box-shadow:${on ? `inset 0 0 0 1.5px ${C.teal}, 0 6px 14px rgba(28,35,33,.10)` : '0 1px 2px rgba(28,35,33,.06)'}`,
    `transform:${on && !reduce ? 'translateY(-5px)' : 'none'}`, reduce ? '' : 'transition:transform .15s ease, background-color .15s ease',
  ].join(';');
  const cards = order.map((role) => {
    const b = h('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': `Card showing ${faces[role]}`, style: style(false) }, faces[role]);
    b.onclick = () => {
      if (chosen.has(role)) chosen.delete(role); else chosen.add(role);
      const on = chosen.has(role);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('style', style(on));
      done.disabled = chosen.size === 0;
      count.textContent = chosen.size ? `${chosen.size} card${chosen.size > 1 ? 's' : ''} selected. Tap again to deselect.` : 'Tap the cards you would turn over.';
    };
    return b;
  });
  api.show(h('div', { class: 'screen' },
    h('div', { class: 'eyebrow teal' }, eyebrow),
    h('h2', {}, title),
    h('div', { class: 'body' }, h('p', {}, setup)),
    h('div', { class: 'card pad', style: 'font-size:16px;line-height:1.45;color:var(--ink)' },
      h('div', { class: 'eyebrow', style: 'margin-bottom:4px' }, 'The rule'), rule),
    h('div', { class: 'body' }, h('p', { style: 'color:var(--ink)' }, ask)),
    h('div', { style: 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding-top:6px' }, cards),
    h('div', { class: 'foot' }, done, count)));
  await api.tap(done);
  return ROLES.filter((r) => chosen.has(r));
}

/** A row of four mini cards for the report. */
function cardRow(y, title, faces, order, picked, small) {
  const W = 330, cw = 68, gap = (W - 4 - 4 * cw) / 3, ch = 84;
  let s = `<text x="0" y="${y}" font-size="12.5" font-family="Outfit, sans-serif" fill="${C.ink}" font-weight="600">${title}</text>`;
  order.forEach((role, i) => {
    const x = 2 + i * (cw + gap), yy = y + 12;
    const mine = picked.includes(role), need = CORRECT.includes(role);
    const stroke = need ? C.teal : mine ? C.red : '#CBD3CF';
    s += `<rect x="${x.toFixed(1)}" y="${yy}" width="${cw}" height="${ch}" rx="9" fill="${mine ? (need ? C.tealL : C.redL) : '#fff'}" stroke="${stroke}" stroke-width="${need ? 2 : 1.4}"/>`;
    const text = faces[role];
    if (small) {
      const words = text.split(' ');
      const lines = [];
      for (const w of words) { const last = lines[lines.length - 1]; if (last && (last + ' ' + w).length <= 9) lines[lines.length - 1] = `${last} ${w}`; else lines.push(w); }
      const y0 = yy + ch / 2 - ((lines.length - 1) * 13) / 2 + 4;
      lines.forEach((ln, j) => { s += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y0 + j * 13).toFixed(1)}" font-size="11.5" font-family="Outfit, sans-serif" fill="${C.ink}" text-anchor="middle">${ln}</text>`; });
    } else {
      s += `<text x="${(x + cw / 2).toFixed(1)}" y="${yy + ch / 2 + 10}" font-size="28" font-family="Outfit, sans-serif" font-weight="600" fill="${C.ink}" text-anchor="middle">${text}</text>`;
    }
    const tag = mine && need ? 'needed' : mine ? 'not needed' : need ? 'missed' : '';
    if (tag) s += `<text x="${(x + cw / 2).toFixed(1)}" y="${yy + ch + 14}" font-size="10.5" font-family="Outfit, sans-serif" fill="${need ? C.teal : C.red}" text-anchor="middle">${tag}</text>`;
  });
  return s;
}

export default {
  id: 'wason',
  title: 'The Wason selection task',
  cover: 'Four cards',
  category: 'judgement',
  minutes: 2,
  blind: true,
  oneShot: true,
  hook: 'Two short puzzles about checking a rule with four cards.',
  intro: `<p>You'll see two puzzles. Each shows four cards and a rule. Your job is to pick which cards you would need to turn over to check whether the rule is being followed.</p>
    <p>Take as long as you like. Pick only the cards you really need, then tap Done.</p>`,
  finding: {
    summary: `<p>In the 1960s the British psychologist Peter Wason gave people four cards showing A, K, 4 and 7, and a rule: if a card has a vowel on one side, it has an even number on the other. Which cards must you turn over to test the rule? Most people chose <b>A and 4</b>, or <b>A alone</b>. Very few chose the right answer, <b>A and 7</b>.</p>
      <p>The A must be turned: an odd number on its back would break the rule. So must the 7: a vowel on its back would break it too. The 4 cannot break the rule whatever is on the back, because the rule says nothing about what consonants have. In most studies of this abstract version, fewer than one person in ten picks exactly the right pair, including students of logic and science.</p>
      <p>Wason saw this as a <b>confirmation bias</b>: we look for cases that would agree with a rule rather than cases that could prove it wrong. Jonathan Evans later showed much of it is <b>matching bias</b>: people tend to pick whichever cards are named in the rule, whatever the logic.</p>
      <p>The striking twist is the <b>content effect</b>. In 1982 Richard Griggs and James Cox gave students the same logic as a drinking-age rule: if a person is drinking beer, they must be over 19. Roughly three in four chose correctly (the beer drinker and the 16-year-old), against almost none on the abstract version. Leda Cosmides argued in 1989 that we have reasoning specialised for <b>social contracts</b>, a kind of cheater detection. Others explain it by familiar permission rules or by how relevant each card feels. Why content helps so much is still debated.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The poor performance on the abstract task is one of the most reproduced results in the psychology of reasoning, found in hundreds of experiments over more than fifty years. A 2018 review by Marco Ragni, Ilir Kola and Philip Johnson-Laird pooled 228 experiments and confirmed that correct answers are rare in the abstract version and much more common with deontic rules, those about what people must or may do.</p>
      <p>What the errors mean is less settled. Mike Oaksford and Nick Chater argued in 1994 that, in everyday life, picking A and 4 is a sensible way to gather information, so the "error" may come from applying a good everyday strategy to an odd logic puzzle. And whether the social-rule advantage reflects an evolved cheater detector, as Cosmides proposed, or more general reasoning about permissions, remains a live argument.</p>`,
  },
  sources: [
    { text: 'Wason, P. C. (1968). Reasoning about a rule. Quarterly Journal of Experimental Psychology, 20(3), 273–281.', url: 'https://doi.org/10.1080/14640746808400161' },
    { text: 'Griggs, R. A., & Cox, J. R. (1982). The elusive thematic-materials effect in Wason’s selection task. British Journal of Psychology, 73(3), 407–420.', url: 'https://doi.org/10.1111/j.2044-8295.1982.tb01823.x' },
    { text: 'Cosmides, L. (1989). The logic of social exchange: Has natural selection shaped how humans reason? Studies with the Wason selection task. Cognition, 31(3), 187–276.', url: 'https://doi.org/10.1016/0010-0277(89)90023-1' },
    { text: 'Ragni, M., Kola, I., & Johnson-Laird, P. N. (2018). On selecting evidence to test hypotheses: A theory of selection tasks. Psychological Bulletin, 144(8), 779–796.', url: 'https://doi.org/10.1037/bul0000146' },
  ],
  extra: {
    title: 'A habit worth borrowing',
    html: `<p>When you want to test a belief, ask "what would I expect to see if I were wrong?" and go looking for that. Cases that fit a rule feel like evidence, but they rarely test it. The card that could break the rule is the one worth turning.</p>`,
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g font-family="Outfit" font-weight="600" font-size="24" text-anchor="middle">${['A', 'K', '4', '7'].map((t, i) => {
    const x = 52 + i * 58, up = i === 0 || i === 3;
    return `<rect x="${x}" y="${up ? 30 : 40}" width="46" height="66" rx="7" fill="${up ? 'currentColor' : '#fff'}" fill-opacity="${up ? 0.16 : 1}" stroke="currentColor" stroke-width="1.5"/><text x="${x + 23}" y="${up ? 72 : 82}" fill="currentColor">${t}</text>`;
  }).join('')}</g></svg>`,

  async run(api) {
    const practice = (api.history || []).some((r) => !r.practice);
    const A = practice ? freshAbstract() : CLASSIC_ABSTRACT;
    const usedSocial = (api.history || []).map((r) => r.data?.social?.k);
    const S = practice ? (SOCIAL.slice(1).find((s) => !usedSocial.includes(s.k)) || pick(SOCIAL.slice(1))) : SOCIAL[0];
    const sOrder = practice ? shuffle(ROLES) : ['P', 'notP', 'Q', 'notQ'];

    api.progress(0.05);
    let t0 = performance.now();
    const aPicked = await pickCards(api, {
      eyebrow: 'Puzzle 1 of 2', title: 'Four cards', setup: A.setup, rule: A.rule,
      ask: 'Which cards must you turn over to find out whether the rule is true for these four cards?',
      faces: A.faces, order: A.order,
    });
    const aSecs = Math.round((performance.now() - t0) / 100) / 10;
    api.progress(0.35);
    const conf = await api.scale({ eyebrow: 'Puzzle 1 of 2', title: 'How sure are you that you picked the right cards?', n: 5, low: 'Guessing', high: 'Certain' });
    api.progress(0.5);

    t0 = performance.now();
    const sPicked = await pickCards(api, {
      eyebrow: 'Puzzle 2 of 2', title: S.title, setup: S.setup, rule: S.rule, ask: S.ask,
      faces: S.faces, order: sOrder, small: true,
    });
    const sSecs = Math.round((performance.now() - t0) / 100) / 10;
    api.progress(1);

    const aType = classify(aPicked), sType = classify(sPicked);
    return {
      metrics: { abstract: aType === 'correct' ? 1 : 0, social: sType === 'correct' ? 1 : 0 },
      data: {
        abstract: { k: A.k, rule: A.rule, faces: A.faces, order: A.order, picked: aPicked, type: aType, secs: aSecs, pLabel: A.pLabel, qLabel: A.qLabel },
        social: { k: S.k, faces: S.faces, order: sOrder, picked: sPicked, type: sType, secs: sSecs },
        conf,
      },
      cond: practice ? 'fresh cards' : 'classic cards',
    };
  },

  report(run) {
    const d = run.data, a = d.abstract, s = d.social;
    const S = SOCIAL.find((x) => x.k === s.k) || SOCIAL[0];
    const aOk = a.type === 'correct', sOk = s.type === 'correct';
    const solved = (aOk ? 1 : 0) + (sOk ? 1 : 0);
    const fp = a.faces.P, fnq = a.faces.notQ, fq = a.faces.Q, fnp = a.faces.notP;

    const H = 262;
    const figure = `<svg viewBox="0 0 330 ${H}" width="330" height="${H}" role="img" aria-label="Puzzle 1: you turned ${a.picked.map((r) => a.faces[r]).join(' and ')}; the right cards were ${fp} and ${fnq}. Puzzle 2: you turned ${s.picked.map((r) => s.faces[r]).join(' and ')}; the right cards were ${s.faces.P} and ${s.faces.notQ}.">
      ${cardRow(14, 'Puzzle 1: letters and numbers', a.faces, a.order, a.picked, false)}${cardRow(146, `Puzzle 2: ${S.title.toLowerCase()}`, s.faces, s.order, s.picked, true)}</svg>
      <div class="legend"><span><i style="background:#fff;box-shadow:inset 0 0 0 2px ${C.teal}"></i>cards that had to be turned</span><span><i style="background:${C.tealL}"></i>you turned it</span><span><i style="background:${C.redL};box-shadow:inset 0 0 0 1.5px ${C.red}"></i>turned but not needed</span></div>`;

    const explainA = `The ${fp} had to be turned, because ${a.qLabel === 'an even number' ? 'an odd number' : 'an even number'} on its back would break the rule. So did the ${fnq}, because ${a.pLabel} on its back would break it. The ${fq} could not break the rule whatever was behind it: the rule says what must be behind ${a.pLabel}, not what must be behind ${a.qLabel}.`;
    let verdict;
    if (!aOk && sOk) verdict = `You chose ${PATTERN[a.type]} in the letters puzzle, but solved the social version, which has exactly the same logic. That is the classic pattern. In the abstract version fewer than one person in ten gets it right; with a familiar rule about what people may do, most do. ${explainA}`;
    else if (!aOk && !sOk) verdict = `You chose ${PATTERN[a.type]} in the letters puzzle and ${PATTERN[s.type]} in the social one. Most people miss the abstract version, and about a quarter still miss the social version in studies like Griggs and Cox's. ${explainA} In the social puzzle the cards to check were ${S.why}.`;
    else if (aOk && sOk) verdict = `You solved both. On the abstract letters puzzle that puts you among a small minority: in most studies fewer than one person in ten picks exactly the right pair. You looked for the cards that could break the rule, not the ones that would agree with it.`;
    else verdict = `You solved the letters puzzle, which few people do, but not the social version, which most people find easier. That is an unusual pattern. In the social puzzle the cards to check were ${S.why}.`;

    const pqNote = a.type === 'pq' ? ' Picking the two cards named in the rule is the single most common answer, which is why matching bias is thought to drive much of the error.' : '';
    const confText = ['guessing', 'unsure', 'fairly sure', 'quite sure', 'certain'][Math.max(0, Math.min(4, (d.conf || 3) - 1))];

    return {
      headline: `<div class="headline-num">${solved}<small>of 2 puzzles solved</small></div>`,
      figure,
      verdict: verdict + pqNote,
      kv: [
        ['Letters puzzle', aOk ? 'Solved' : `Not solved (${PATTERN[a.type]})`],
        ['Social puzzle', sOk ? 'Solved' : `Not solved (${PATTERN[s.type]})`],
        ['Your confidence on the letters puzzle', `${d.conf} of 5, ${confText}`],
        ['Time on each', `${Math.round(a.secs)} s and ${Math.round(s.secs)} s`],
      ],
      note: d.conf >= 4 && !aOk
        ? 'You felt sure of your answer to the first puzzle. Wason noticed the same thing: people often stay confident in the wrong cards even after it is explained. One person on one puzzle says little, but it is a very common pattern.'
        : 'One person on two puzzles is a small sample. Across hundreds of experiments the gap between the abstract and social versions is large and reliable.',
      showed: !aOk,
      summary: aOk && sOk ? 'Solved both puzzles' : !aOk && sOk ? 'Missed the letters puzzle, solved the social one' : !aOk ? 'Missed both puzzles' : 'Solved letters, missed social',
    };
  },
};
