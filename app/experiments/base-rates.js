import { h } from '../kit.js';
import { numberLine, C } from '../charts.js';

// Witness problems. base: % of vehicles of the common colour. hit: witness accuracy (%).
// Counts per 100 are whole numbers so the picture is exact.
const WITNESS = [
  {
    k: 'cab', title: 'A hit-and-run',
    text: `<p>A cab was involved in a hit-and-run accident at night. Two cab companies operate in the city, the Green company and the Blue company.</p>
      <p><b>85%</b> of the cabs in the city are Green and <b>15%</b> are Blue.</p>
      <p>A witness identified the cab as <b>Blue</b>. The court tested the witness under the same conditions as on the night of the accident, and found that the witness correctly identified each of the two colours <b>80%</b> of the time and got it wrong 20% of the time.</p>`,
    q: 'What is the probability that the cab involved was Blue rather than Green?',
    common: 'Green', rare: 'Blue', base: 85, hit: 80, vehicle: 'cabs', cRare: C.blue, cCommon: C.green,
  },
  {
    k: 'van', title: 'A scraped car',
    text: `<p>A delivery van scraped a parked car and drove off. Two courier firms run vans in the area, one with grey vans and one with orange vans.</p>
      <p><b>90%</b> of the vans in the area are grey and <b>10%</b> are orange.</p>
      <p>A neighbour says the van was <b>orange</b>. Tested in the same evening light, the neighbour named each colour correctly <b>80%</b> of the time and got it wrong 20% of the time.</p>`,
    q: 'What is the probability that the van was orange rather than grey?',
    common: 'grey', rare: 'orange', base: 90, hit: 80, vehicle: 'vans', cRare: '#C2410C', cCommon: C.faint,
  },
  {
    k: 'boat', title: 'A damaged jetty',
    text: `<p>A motorboat hit a jetty at dusk and sped away. Two rental companies hire out boats on the lake, one with white boats and one with yellow boats.</p>
      <p><b>80%</b> of the boats on the lake are white and <b>20%</b> are yellow.</p>
      <p>A fisherman says the boat was <b>yellow</b>. Tested at the same time of evening, the fisherman named each colour correctly <b>70%</b> of the time and got it wrong 30% of the time.</p>`,
    q: 'What is the probability that the boat was yellow rather than white?',
    common: 'white', rare: 'yellow', base: 80, hit: 70, vehicle: 'boats', cRare: C.amber, cCommon: C.faint,
  },
];

// Screening problems told in natural frequencies.
const SCREEN = [
  { k: 'scr10', n: 1000, sick: 10, tp: 9, fp: 89, cond: 'a rare condition' },
  { k: 'scr20', n: 1000, sick: 20, tp: 16, fp: 98, cond: 'an uncommon infection' },
  { k: 'scr50', n: 1000, sick: 50, tp: 45, fp: 95, cond: 'a common vitamin deficiency' },
];

const posterior = (w) => { const r = (100 - w.base) / 100, hr = w.hit / 100; return (100 * r * hr) / (r * hr + (1 - r) * (1 - hr)); };
const counts = (w) => {
  const rare = 100 - w.base;
  const rareSaid = Math.round((rare * w.hit) / 100), commonSaid = Math.round((w.base * (100 - w.hit)) / 100);
  return { rare, common: w.base, rareSaid, commonSaid };
};
const pct = (v) => `${Math.round(v)}%`;

/** Two number fields on one screen. Resolves [a, b]. */
async function numberPair(api, { eyebrow, title, body, labels, button = 'Continue', validate }) {
  const mk = (label) => {
    const id = `np${Math.random().toString(36).slice(2, 7)}`;
    const f = h('input', { id, class: 'field', type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'next' });
    return { f, wrap: h('div', {}, h('label', { class: 'field-label', for: id }, label), f) };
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
  const num = (s) => parseFloat(String(s).replace(/[,\s%]/g, ''));
  for (;;) {
    await api.tap(go);
    const a = num(A.f.value), b = num(B.f.value);
    if (!isFinite(a) || !isFinite(b)) { err.textContent = 'Please type a number in both boxes.'; continue; }
    const msg = validate?.(a, b);
    if (msg) { err.textContent = msg; continue; }
    return [a, b];
  }
}

/** 100 vehicles; the ones the witness would call the rare colour are drawn solid and outlined. */
function iconArray(w) {
  const c = counts(w);
  const cols = 20, cell = 16, W = 330, x0 = (W - cols * cell) / 2 + 1, y0 = 6;
  const cells = [];
  for (let i = 0; i < c.rare; i++) cells.push({ rare: true, said: i < c.rareSaid });
  for (let i = 0; i < c.common; i++) cells.push({ rare: false, said: i < c.commonSaid });
  // Every vehicle the witness would call the rare colour comes first, filling columns, so the group reads as one block.
  const said = cells.filter((x) => x.said), rest = cells.filter((x) => !x.said);
  const order = [...said, ...rest];
  const rows = 5;
  const H = y0 + rows * cell + 64;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="100 ${w.vehicle}: ${c.rare} ${w.rare} and ${c.common} ${w.common}. The witness would call ${said.length} of them ${w.rare}, and only ${c.rareSaid} of those really are ${w.rare}.">`;
  order.forEach((v, i) => {
    const col = Math.floor(i / rows), row = i % rows;
    const x = x0 + col * cell, y = y0 + row * cell;
    s += `<rect x="${x + 2}" y="${y + 2}" width="${cell - 4}" height="${cell - 4}" rx="3" fill="${v.rare ? w.cRare : w.cCommon}" opacity="${v.said ? 1 : 0.22}"/>`;
  });
  // A dashed outline around exactly the cells in that group.
  const full = Math.floor(said.length / rows), rem = said.length % rows, bx = x0 - 1;
  const xr = x0 + full * cell + 1, top = y0 - 1, bot = y0 + rows * cell + 1;
  const pts = rem ? [[bx, top], [xr + cell, top], [xr + cell, y0 + rem * cell + 1], [xr, y0 + rem * cell + 1], [xr, bot], [bx, bot]] : [[bx, top], [xr, top], [xr, bot], [bx, bot]];
  s += `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${C.ink}" stroke-width="1.4" stroke-dasharray="3 3" stroke-linejoin="round"/>`;
  const ty = y0 + rows * cell + 18;
  s += `<text x="${bx}" y="${ty}" font-size="12" font-family="Outfit, sans-serif" fill="${C.ink}" font-weight="600">Witness says ${w.rare}: ${said.length} ${w.vehicle}</text>`;
  s += `<rect x="${bx}" y="${ty + 10}" width="10" height="10" rx="2" fill="${w.cRare}"/><text x="${bx + 15}" y="${ty + 19}" font-size="11.5" font-family="Outfit, sans-serif" fill="${C.ink2}">${c.rareSaid} really ${w.rare}</text>`;
  s += `<rect x="${bx + 120}" y="${ty + 10}" width="10" height="10" rx="2" fill="${w.cCommon}"/><text x="${bx + 135}" y="${ty + 19}" font-size="11.5" font-family="Outfit, sans-serif" fill="${C.ink2}">${c.commonSaid} really ${w.common}, misnamed</text>`;
  s += `<text x="${bx}" y="${ty + 40}" font-size="11.5" font-family="Outfit, sans-serif" fill="${C.mute}">Faded: ${w.vehicle} the witness would not call ${w.rare}</text>`;
  return s + '</svg>';
}

export default {
  id: 'base-rates',
  title: 'Base-rate neglect',
  cover: 'A hit-and-run',
  category: 'judgement',
  minutes: 3,
  blind: true,
  oneShot: true,
  hook: 'A witness, an accident at night, and a question for the court.',
  intro: `<p>You'll get two short reasoning problems. Read each carefully and give your best answer. There is no time limit.</p>
    <p>Work it out in your head if you like, but please don't use a calculator or look anything up.</p>`,
  finding: {
    summary: `<p>The cab problem comes from Amos Tversky and Daniel Kahneman, and was studied closely by Maya Bar-Hillel in 1980. The city's cabs are 85% Green and 15% Blue. A witness who is right 80% of the time says the cab was Blue. How likely is it that it really was Blue?</p>
      <p>The most common answer was <b>80%</b>, the witness's accuracy, as if the mix of cabs did not matter. The right answer is about <b>41%</b>. Picture 100 cabs: 15 are Blue, and the witness calls 12 of them Blue. But 85 are Green, and the witness wrongly calls 17 of those Blue. Of the 29 cabs the witness would call Blue, only 12 are. The overall share, the <b>base rate</b>, matters as much as the evidence.</p>
      <p>Ignoring it is called <b>base-rate neglect</b>, and it shows up in medicine, law and security screening: a positive result from a good test can still be more likely wrong than right when the thing tested for is rare.</p>
      <p>In 1995 Gerd Gigerenzer and Ulrich Hoffrage showed that the format matters. Given problems as probabilities, 16% of people reasoned their way to the right answer. Given the same information as <b>natural frequencies</b> ("10 out of 1,000 people..."), 46% did. Your second problem was written that way.</p>`,
  },
  replication: {
    status: 'replicated',
    label: 'Replicated, with limits',
    text: `<p>When problems are posed as single-case probabilities, as in the cab problem, people underweight base rates very reliably, and that includes doctors judging test results. This has been found again and again since the 1970s.</p>
      <p>But neglect is not universal. It shrinks a lot when information comes as natural frequencies, when the base rate is causal (say, "85% of accidents involve Green cabs", which suggests Green drivers are reckless), when people experience base rates over many cases rather than reading them, and when a picture shows how the groups nest. A 2007 review by Aron Barbey and Steven Sloman argued that what helps most is making the nested sets visible, as in the picture on this page. Critics such as Jonathan Koehler have argued that in everyday life base rates are often ambiguous, so lab problems can overstate how much it matters.</p>`,
  },
  sources: [
    { text: 'Bar-Hillel, M. (1980). The base-rate fallacy in probability judgments. Acta Psychologica, 44(3), 211–233.', url: 'https://doi.org/10.1016/0001-6918(80)90046-3' },
    { text: 'Tversky, A., & Kahneman, D. (1982). Evidential impact of base rates. In D. Kahneman, P. Slovic, & A. Tversky (Eds.), Judgment under uncertainty: Heuristics and biases (pp. 153–160). Cambridge University Press.' },
    { text: 'Gigerenzer, G., & Hoffrage, U. (1995). How to improve Bayesian reasoning without instruction: Frequency formats. Psychological Review, 102(4), 684–704.', url: 'https://doi.org/10.1037/0033-295X.102.4.684' },
    { text: 'Barbey, A. K., & Sloman, S. A. (2007). Base-rate respect: From ecological rationality to dual processes. Behavioral and Brain Sciences, 30(3), 241–254.', url: 'https://doi.org/10.1017/S0140525X07001653' },
  ],
  extra: {
    title: 'A quick way to check',
    html: `<p>Whenever you hear "the test is 90% accurate", ask two questions: how common is the thing in the first place, and how many false alarms does the test produce among everyone else? Then picture 1,000 people and count.</p>`,
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="currentColor">${Array.from({ length: 24 }, (_, i) => { const x = 46 + (i % 8) * 30, y = 38 + Math.floor(i / 8) * 28; return `<rect x="${x}" y="${y}" width="22" height="12" rx="3" opacity="${i === 10 || i === 19 ? 1 : 0.22}"/><circle cx="${x + 5}" cy="${y + 13}" r="2.6" opacity="${i === 10 || i === 19 ? 1 : 0.3}"/><circle cx="${x + 17}" cy="${y + 13}" r="2.6" opacity="${i === 10 || i === 19 ? 1 : 0.3}"/>`; }).join('')}</g><path d="M30 128 H290" stroke="currentColor" stroke-width="1.5" opacity=".35"/></svg>`,

  async run(api) {
    const practice = (api.history || []).some((r) => !r.practice);
    const used = api.used();
    let w = WITNESS[0], sc = SCREEN[0];
    if (practice) {
      const freshW = WITNESS.slice(1).filter((x) => !used.includes(x.k));
      w = freshW[0] || WITNESS[1 + Math.floor(Math.random() * (WITNESS.length - 1))];
      const freshS = SCREEN.slice(1).filter((x) => !used.includes(x.k));
      sc = freshS[0] || SCREEN[1 + Math.floor(Math.random() * (SCREEN.length - 1))];
    }

    api.progress(0.05);
    await api.screen({ eyebrow: 'Problem 1 of 2', title: w.title, body: w.text, button: 'I have read it' });
    api.progress(0.25);
    const t0 = performance.now();
    const answer = await api.slider({
      eyebrow: 'Problem 1 of 2', title: w.q, body: `<p style="font-size:14px;color:var(--mute)">${w.base}% ${w.common}, ${100 - w.base}% ${w.rare}. The witness says ${w.rare} and is right ${w.hit}% of the time.</p>`,
      min: 0, max: 100, step: 1, value: 50, format: (v) => `${v}%`, label: `Chance it was ${w.rare}`,
    });
    const secs = Math.round((performance.now() - t0) / 100) / 10;

    api.progress(0.55);
    const pos = sc.tp + sc.fp;
    const scrBody = `<p>Imagine <b>${sc.n.toLocaleString()}</b> people are screened for ${sc.cond}.</p>
      <p><b>${sc.sick}</b> of them have it. Of these ${sc.sick}, <b>${sc.tp}</b> test positive.</p>
      <p>Of the ${(sc.n - sc.sick).toLocaleString()} people who don't have it, <b>${sc.fp}</b> also test positive.</p>
      <p style="color:var(--ink)">Of the people who test positive, how many actually have it?</p>`;
    const [total, have] = await numberPair(api, {
      eyebrow: 'Problem 2 of 2', title: 'A screening test', body: scrBody,
      labels: ['How many people test positive in all?', 'How many of those actually have it?'], button: 'Done',
      validate: (a, b) => (a <= 0 ? 'The first number should be above zero.' : b < 0 ? 'Numbers can’t be negative.' : b > a ? 'The second number can’t be bigger than the first.' : null),
    });
    api.progress(1);
    api.markUsed([w.k, sc.k]);
    const correct = posterior(w);
    const implied = total > 0 ? (100 * have) / total : 0;
    const truthS = (100 * sc.tp) / pos;
    const freqRight = Math.abs(implied - truthS) <= 2.5;
    return {
      metrics: { answer, correct, error: answer - correct, freqRight: freqRight ? 1 : 0 },
      data: { w: w.k, answer, secs, sc: sc.k, total, have, implied, truthS },
      cond: practice ? 'fresh problems' : 'cab problem',
    };
  },

  report(run) {
    const d = run.data;
    const w = WITNESS.find((x) => x.k === d.w) || WITNESS[0];
    const sc = SCREEN.find((x) => x.k === d.sc) || SCREEN[0];
    const correct = posterior(w);
    const a = d.answer;
    const c = counts(w);
    const isCab = w.k === 'cab';
    // Classic neglect: an answer closer to the witness's accuracy than to the right answer (for the cab problem, 60% or more).
    const neglect = isCab ? a >= 60 : a >= (correct + w.hit) / 2;
    const figure = `${numberLine({
      min: 0, max: 100, fmt: (v) => `${v}%`, h: 100,
      marks: [
        { v: correct, label: `Right ${pct(correct)}`, color: C.green },
        { v: w.hit, label: isCab ? 'Most common 80%' : `Witness ${w.hit}%`, color: C.red, shape: 'ring' },
        { v: a, label: `You ${pct(a)}`, color: C.ink, shape: 'tri' },
      ],
      aria: `Your answer ${pct(a)}, the right answer ${pct(correct)}, the witness accuracy ${w.hit}%`,
    })}<div style="height:6px"></div>${iconArray(w)}`;

    let verdict;
    if (Math.abs(a - correct) <= 5) verdict = `You said ${pct(a)}, close to the right answer of ${pct(correct)}. You weighed the witness against how few ${w.vehicle} are ${w.rare}, which most people in the original studies did not.`;
    else if (neglect) verdict = `You said ${pct(a)}. The right answer is ${pct(correct)}. Like most of the original volunteers, whose most common answer was 80%, you leaned on the witness and gave too little weight to how few ${w.vehicle} are ${w.rare}.`;
    else if (a > correct) verdict = `You said ${pct(a)}, between the right answer (${pct(correct)}) and the witness's accuracy (${w.hit}%). You took some account of the base rate, but not all of it.`;
    else verdict = `You said ${pct(a)}, below the right answer of ${pct(correct)}. You gave the base rate more weight than it deserves: the witness's word does raise the chance well above ${100 - w.base}%.`;

    const sRight = Math.abs(d.implied - d.truthS) <= 2.5;
    const sLine = sRight
      ? `On the screening problem, told in counts, you got it: ${Math.round(d.have)} out of ${Math.round(d.total)}, which is about ${pct(d.truthS)}.`
      : `On the screening problem, the answer was ${sc.tp} out of ${sc.tp + sc.fp} positives, about ${pct(d.truthS)}. You said ${Math.round(d.have)} out of ${Math.round(d.total)}.`;
    const contrast = neglect && sRight ? ' Counts made the same kind of problem easier for you, just as Gigerenzer and Hoffrage found.' : '';

    return {
      headline: `<div class="headline-num">${pct(a)}<small>your answer; the right one is ${pct(correct)}</small></div>`,
      figure,
      verdict: `${verdict} ${sLine}${contrast}`,
      kv: [
        [`Witness says ${w.rare}, really ${w.rare}`, `${c.rareSaid} of 100`],
        [`Witness says ${w.rare}, really ${w.common}`, `${c.commonSaid} of 100`],
        ['Screening: positives who have it', `${sc.tp} of ${sc.tp + sc.fp}`],
        ['Time on problem 1', `${Math.round(d.secs)} s`],
      ],
      note: `One answer to one problem is a small sample, and some people give the witness's accuracy because they read the question as "how reliable is the witness?". The picture is the whole argument: of every ${c.rareSaid + c.commonSaid} ${w.vehicle} the witness would call ${w.rare}, ${c.commonSaid} are really ${w.common}.`,
      showed: neglect,
      summary: `Said ${pct(a)}; the answer is ${pct(correct)}`,
    };
  },
};
