import { h } from '../kit.js';
import { shuffle, randInt } from '../stats.js';
import { bars, C } from '../charts.js';

// Two core options trade off two attributes. A decoy is built next to one of them (the target):
// slightly worse than the target on both attributes, so the target clearly beats it, while the other
// option (the competitor) does not.
const SCEN = [
  {
    k: 'flat', title: 'An apartment', setup: 'You are choosing an apartment to rent for the next year. They are alike in every other way.',
    attrs: [{ label: 'Rent', fmt: (v) => `$${v.toLocaleString('en-CA')} a month`, better: 'low', step: 10, jitter: true }, { label: 'Commute', fmt: (v) => `${v} min each way`, better: 'low', step: 1, jitter: true }],
    A: [1450, 20], B: [1180, 45], aShort: 'Closer', bShort: 'Cheaper',
    names: [['Maple Court', 'Birch House', 'Elm Terrace'], ['Harbour View', 'Cedar Lofts', 'Park Row']],
  },
  {
    k: 'phone', title: 'A phone plan', setup: 'You are picking a phone plan for the next two years. Calls and texts are unlimited on all of them.',
    attrs: [{ label: 'Price', fmt: (v) => `$${v} a month`, better: 'low', step: 1, jitter: true }, { label: 'Data', fmt: (v) => `${v} GB a month`, better: 'high', step: 1 }],
    A: [55, 40], B: [35, 15], aShort: 'More data', bShort: 'Cheaper',
    names: [['Plan Plus', 'Plan Go', 'Plan Flex'], ['Everyday', 'Unlimited Talk', 'Connect']],
  },
  {
    k: 'laptop', title: 'A laptop', setup: 'You need a new laptop for work. Screen, speed and weight are about the same.',
    attrs: [{ label: 'Price', fmt: (v) => `$${v.toLocaleString('en-CA')}`, better: 'low', step: 10, jitter: true }, { label: 'Battery life', fmt: (v) => `${v} hours`, better: 'high', step: 0.5 }],
    A: [1400, 16], B: [950, 9], aShort: 'Longer battery', bShort: 'Cheaper',
    names: [['Model 14', 'Model 3', 'Model 9'], ['Aero', 'Studio', 'Slate']],
  },
  {
    k: 'dinner', title: 'Dinner out', setup: 'You are choosing a restaurant for a weeknight dinner with a friend. Prices are similar.',
    attrs: [{ label: 'Walk from home', fmt: (v) => `${v} min`, better: 'low', step: 1, jitter: true }, { label: 'Food critics’ score', fmt: (v) => `${v} out of 100`, better: 'high', step: 1 }],
    A: [25, 92], B: [5, 74], aShort: 'Better food', bShort: 'Nearer',
    names: [['Olive', 'Juniper', 'Saffron'], ['The Larder', 'Fennel', 'Kiln']],
  },
  {
    k: 'flight', title: 'A flight', setup: 'You are booking a flight for a weekend trip. Airline, seats and baggage are the same.',
    attrs: [{ label: 'Price', fmt: (v) => `$${v} return`, better: 'low', step: 5, jitter: true }, { label: 'Travel time', fmt: (v) => `${v} hours door to gate`, better: 'low', step: 0.5 }],
    A: [640, 7], B: [420, 12.5], aShort: 'Faster', bShort: 'Cheaper',
    names: [['Flight 1', 'Flight 2', 'Flight 3'], ['Morning', 'Midday', 'Evening']],
  },
  {
    k: 'car', title: 'A used car', setup: 'You are buying a used car. Size, age and mileage are about the same.',
    attrs: [{ label: 'Price', fmt: (v) => `$${v.toLocaleString('en-CA')}`, better: 'low', step: 100, jitter: true }, { label: 'Reliability score', fmt: (v) => `${v} out of 100`, better: 'high', step: 1 }],
    A: [24000, 88], B: [18500, 66], aShort: 'More reliable', bShort: 'Cheaper',
    names: [['Car A', 'Car B', 'Car C'], ['The silver one', 'The blue one', 'The grey one']],
  },
  {
    k: 'rental', title: 'A holiday rental', setup: 'You are booking a cottage for a week away. Location and size are about the same.',
    attrs: [{ label: 'Price', fmt: (v) => `$${v} a night`, better: 'low', step: 5, jitter: true }, { label: 'Guest rating', fmt: (v) => `${v.toFixed(1)} out of 10`, better: 'high', step: 0.1 }],
    A: [210, 9.4], B: [140, 8.1], aShort: 'Better rated', bShort: 'Cheaper',
    names: [['Lakeside', 'Pinewood', 'Stonebridge'], ['Fern Cottage', 'The Boathouse', 'Hilltop']],
  },
  {
    k: 'job', title: 'A job offer', setup: 'You have offers for the same role at similar companies. Everything else about them is alike.',
    attrs: [{ label: 'Salary', fmt: (v) => `$${v.toLocaleString('en-CA')} a year`, better: 'high', step: 500, jitter: true }, { label: 'Paid holiday', fmt: (v) => `${v} days a year`, better: 'high', step: 1 }],
    A: [78000, 15], B: [70000, 30], aShort: 'Higher pay', bShort: 'More holiday',
    names: [['Offer 1', 'Offer 2', 'Offer 3'], ['Northfield', 'Brightline', 'Westgate']],
  },
];

const roundTo = (v, step) => +(Math.round(v / step) * step).toFixed(step < 1 ? 1 : 0);
const worse = (v, by, better) => (better === 'low' ? v + by : v - by);
const isWorse = (a, b, better) => (better === 'low' ? a > b : a < b);

/** Build the decoy for target 'A' or 'B'. */
export function makeDecoy(sc, vals, target) {
  const T = vals[target], Co = vals[target === 'A' ? 'B' : 'A'];
  return sc.attrs.map((at, i) => {
    const gap = Math.abs(T[i] - Co[i]);
    const strong = !isWorse(T[i], Co[i], at.better);
    let d = roundTo(worse(T[i], gap * (strong ? 0.12 : 0.3), at.better), at.step);
    if (!isWorse(d, T[i], at.better)) d = roundTo(worse(T[i], at.step, at.better), at.step);
    return d;
  });
}

function jittered(sc, f) {
  const j = (arr) => arr.map((v, i) => (sc.attrs[i].jitter ? roundTo(v * f, sc.attrs[i].step) : v));
  return { A: j(sc.A), B: j(sc.B) };
}

/** Options as cards with aligned attribute rows. Resolves the chosen key. */
async function pickOption(api, { eyebrow, title, body, attrs, options }) {
  const btns = options.map((o) => h('button', { class: 'opt', type: 'button', style: 'padding:14px 16px' },
    h('div', { style: 'font-weight:600;font-size:16px;color:var(--ink);margin-bottom:6px' }, o.name),
    h('div', { style: 'display:grid;grid-template-columns:auto 1fr;gap:3px 14px;font-size:15px;text-align:left' },
      attrs.flatMap((at, i) => [h('span', { style: 'color:var(--mute)' }, at.label), h('span', { style: 'color:var(--ink);font-variant-numeric:tabular-nums' }, at.fmt(o.vals[i]))]))));
  const list = h('div', { class: 'opt-list' }, btns);
  api.show(h('div', { class: 'screen' },
    h('div', { class: 'eyebrow teal' }, eyebrow), h('h2', {}, title), h('div', { class: 'body', html: body }),
    h('div', { class: 'foot' }, list)));
  // Each button notes itself; the click then bubbles to the list, which api.tap waits on.
  let i = -1;
  btns.forEach((b, k) => { b.onclick = () => { i = k; }; });
  while (i < 0) await api.tap(list);
  btns[i].setAttribute('aria-pressed', 'true');
  await api.wait(140);
  return options[i].key;
}

export default {
  id: 'decoy',
  title: 'The decoy effect',
  cover: 'A few choices',
  category: 'judgement',
  minutes: 3,
  blind: true,
  oneShot: true,
  hook: 'Sixteen everyday choices: apartments, phone plans, flights and more. Pick what you would really choose.',
  intro: `<p>You'll make sixteen quick choices between everyday options, like apartments, phone plans or flights. Each option is described by two features.</p>
    <p>Assume everything not listed is the same, and pick the one you would actually choose. Some situations come up more than once, with slightly different options; just choose each time as you see fit.</p>`,
  finding: {
    summary: `<p>In 1982 Joel Huber, John Payne and Christopher Puto showed people choices between products described by two features, such as cars rated on ride quality and fuel economy. Then they added a third option that was clearly worse than one of the originals on both features, but not worse than the other on both. Hardly anyone chose this <b>decoy</b>, about 2% of the time. Yet its presence shifted choices toward the option it resembled, the <b>target</b>, by about 9 percentage points on average.</p>
      <p>This broke a basic rule of rational choice called regularity: adding an option should never make an existing option more popular. The decoy works by making the target look good by comparison. "Better than this one in every way" is an easy reason to pick something, even when the comparison is beside the point.</p>
      <p>You saw each situation twice, once with a decoy built next to one option and once next to the other. If the decoys pulled on you, your choices would follow them, flipping between the two options. If your preferences were fixed, you would pick the same option both times.</p>
      <p>The decoy effect, also called the attraction or asymmetric dominance effect, is a staple of pricing: the medium popcorn priced just below the large, the subscription tier no one buys that makes the next one look like a bargain.</p>`,
  },
  replication: {
    status: 'mixed',
    text: `<p>With choices described by numbers, as here, the effect has been found many times and in many settings. But in 2014 Shane Frederick, Leonard Lee and Ernest Baskin reported a long series of studies in which it often failed to appear when the options were shown as pictures or experienced directly, such as drinks to taste, and was weak or absent in more realistic choices. They argued that it may be largely confined to stylised tables of numbers.</p>
      <p>Huber, Payne and Puto replied the same year that the effect does replicate when the decoy is clearly dominated and the original options are closely matched, and that boundary conditions do not make it unreal. Later work has even found the reverse, a repulsion effect, with some perceptual decoys. So the effect is real in tables like these, but how much it matters for everyday decisions is still argued over.</p>`,
  },
  sources: [
    { text: 'Huber, J., Payne, J. W., & Puto, C. (1982). Adding asymmetrically dominated alternatives: Violations of regularity and the similarity hypothesis. Journal of Consumer Research, 9(1), 90–98.', url: 'https://doi.org/10.1086/208899' },
    { text: 'Frederick, S., Lee, L., & Baskin, E. (2014). The limits of attraction. Journal of Marketing Research, 51(4), 487–507.', url: 'https://doi.org/10.1509/jmr.12.0061' },
    { text: 'Huber, J., Payne, J. W., & Puto, C. P. (2014). Let’s be honest about the attraction effect. Journal of Marketing Research, 51(4), 520–525.', url: 'https://doi.org/10.1509/jmr.14.0208' },
  ],
  extra: {
    title: 'Spotting a decoy',
    html: `<p>When one option is clearly beaten by another on every feature, cross it out before you decide, then ask which of the remaining options you would pick if the beaten one had never been offered. That is the choice the decoy is trying to tilt.</p>`,
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><path d="M50 124 H280 M50 124 V20" stroke="currentColor" stroke-width="1.5" opacity=".35" fill="none"/><circle cx="110" cy="44" r="12" fill="currentColor"/><circle cx="236" cy="98" r="12" fill="currentColor" opacity=".45"/><circle cx="128" cy="62" r="8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 3"/><path d="M128 62 L112 46" stroke="currentColor" stroke-width="1.5" opacity=".6"/></svg>`,

  async run(api) {
    const N = SCEN.length;
    // Half the scenarios get the decoy next to A first, half next to B first, at random.
    const firstTargets = shuffle(SCEN.map((_, i) => (i < N / 2 ? 'A' : 'B')));
    const first = Object.fromEntries(SCEN.map((s, i) => [s.k, firstTargets[i]]));
    const block1 = shuffle(SCEN);
    let block2 = shuffle(SCEN);
    if (block2[0].k === block1[N - 1].k) block2 = [...block2.slice(1), block2[0]];
    const plan = [
      ...block1.map((sc) => ({ sc, rep: 0, target: first[sc.k] })),
      ...block2.map((sc) => ({ sc, rep: 1, target: first[sc.k] === 'A' ? 'B' : 'A' })),
    ];
    const choices = [];
    for (let i = 0; i < plan.length; i++) {
      api.progress(i / plan.length);
      const { sc, rep, target } = plan[i];
      const f = rep ? 1 + (Math.random() < 0.5 ? -1 : 1) * randInt(3, 5) / 100 : 1;
      const vals = jittered(sc, f);
      const D = makeDecoy(sc, vals, target);
      const names = shuffle(sc.names[rep]);
      const opts = shuffle([
        { key: 'A', vals: vals.A }, { key: 'B', vals: vals.B }, { key: 'D', vals: D },
      ]).map((o, j) => ({ ...o, name: names[j] }));
      const t0 = performance.now();
      const pickKey = await pickOption(api, {
        eyebrow: `Choice ${i + 1} of ${plan.length}`, title: sc.title, body: `<p>${sc.setup}</p>`,
        attrs: sc.attrs, options: opts,
      });
      choices.push({
        k: sc.k, rep, target, pick: pickKey, order: opts.map((o) => o.key).join(''),
        A: vals.A, B: vals.B, D, secs: Math.round((performance.now() - t0) / 100) / 10,
      });
    }
    api.progress(1);
    const tgt = choices.filter((c) => c.pick === c.target).length;
    const comp = choices.filter((c) => c.pick !== c.target && c.pick !== 'D').length;
    return {
      metrics: { targetShare: tgt + comp ? tgt / (tgt + comp) : NaN, decoyPicks: choices.length - tgt - comp },
      data: { choices },
      cond: `${N} situations, each twice`,
    };
  },

  report(run) {
    const ch = run.data.choices;
    const tgt = ch.filter((c) => c.pick === c.target).length;
    const dec = ch.filter((c) => c.pick === 'D').length;
    const comp = ch.length - tgt - dec;
    const share = tgt + comp ? tgt / (tgt + comp) : 0.5;
    const rows = SCEN.map((sc) => {
      const pair = [0, 1].map((r) => ch.find((c) => c.k === sc.k && c.rep === r)).filter(Boolean);
      let kind = 'stable';
      if (pair.some((c) => c.pick === 'D')) kind = 'decoy';
      else if (pair.length === 2 && pair.every((c) => c.pick === c.target)) kind = 'toward';
      else if (pair.length === 2 && pair.every((c) => c.pick !== c.target)) kind = 'away';
      return { sc, pair, kind };
    }).filter((r) => r.pair.length);
    const toward = rows.filter((r) => r.kind === 'toward').length, away = rows.filter((r) => r.kind === 'away').length;
    const stable = rows.filter((r) => r.kind === 'stable').length;
    const showed = toward - away >= 2;

    // Rows: what you chose each time, coloured by whether it was the decoy's target.
    const rowH = 30, top = 22, W = 330;
    const H = top + rows.length * rowH + 4;
    let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${rows.map((r) => `${r.sc.title}: ${r.kind === 'toward' ? 'followed the decoy both times' : r.kind === 'away' ? 'went against the decoy both times' : r.kind === 'decoy' ? 'chose a decoy' : 'same choice both times'}`).join('; ')}">`;
    svg += `<text x="148" y="12" text-anchor="middle" font-size="11" font-family="Outfit, sans-serif" fill="${C.mute}">First time</text><text x="256" y="12" text-anchor="middle" font-size="11" font-family="Outfit, sans-serif" fill="${C.mute}">Second time</text>`;
    rows.forEach((r, i) => {
      const y = top + i * rowH;
      svg += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="${C.grid}"/>`;
      svg += `<text x="0" y="${y + 19}" font-size="12" font-family="Outfit, sans-serif" fill="${C.ink}">${r.sc.title.replace(/^An? /, '').replace(/^./, (c) => c.toUpperCase())}</text>`;
      r.pair.forEach((c, j) => {
        const x = 98 + j * 108, isT = c.pick === c.target, isD = c.pick === 'D';
        const label = isD ? 'The decoy' : c.pick === 'A' ? r.sc.aShort : r.sc.bShort;
        svg += `<rect x="${x}" y="${y + 5}" width="100" height="20" rx="10" fill="${isD ? C.redL : isT ? C.teal : C.grid}"/>`;
        svg += `<text x="${x + 50}" y="${y + 19}" font-size="11" font-family="Outfit, sans-serif" fill="${isD ? C.red : isT ? '#fff' : C.ink2}" text-anchor="middle">${label}</text>`;
      });
      const mark = r.kind === 'toward' ? `<path d="M${W - 12} ${y + 10} l5 5 l-5 5" fill="none" stroke="${C.teal}" stroke-width="2"/>` : r.kind === 'away' ? `<path d="M${W - 7} ${y + 10} l-5 5 l5 5" fill="none" stroke="${C.mute}" stroke-width="2"/>` : '';
      svg += mark;
    });
    svg += '</svg>';

    let verdict;
    if (showed) verdict = `Your choices followed the decoys. In ${toward} of ${rows.length} situations you picked whichever option had the inferior copy beside it, switching between the two when the decoy moved, against ${away} the other way. Across all choices, ${Math.round(share * 100)}% went to the decoy's target, where fixed preferences would give about 50%. That is the attraction effect: a clearly worse option made its neighbour look better.`;
    else if (toward > away) verdict = `A slight lean toward the decoys: in ${toward} situation${toward === 1 ? '' : 's'} you switched with the decoy, against ${away} the other way, and ${stable} times you chose the same option both times. ${Math.round(share * 100)}% of your choices went to the decoy's target, close to the 50% you would expect if the decoys had no pull.`;
    else if (toward === away) verdict = `The decoys did not move you. You chose the same option both times in ${stable} of ${rows.length} situations, and switched just as often against the decoy as with it. ${Math.round(share * 100)}% of your choices went to the decoy's target, right at the 50% that fixed preferences would give.`;
    else verdict = `If anything you went against the decoys: in ${away} situation${away === 1 ? '' : 's'} you switched away from the option with the inferior copy, against ${toward} toward it. ${Math.round(share * 100)}% of your choices went to the decoy's target. Some studies find this repulsion with certain kinds of options, though less often than attraction.`;
    if (dec) verdict += ` You chose a decoy ${dec === 1 ? 'once' : `${dec} times`}, which happens about 2% of the time in studies; it can mean a misread or that something else mattered to you.`;

    return {
      headline: `<div class="headline-num">${Math.round(share * 100)}%<small>of choices went to the option with a decoy</small></div>`,
      figure: `${bars({
        items: [{ label: 'Target', sub: 'had a decoy', value: tgt, color: C.teal }, { label: 'Other', sub: 'no decoy', value: comp, color: C.tealM }, { label: 'Decoy', sub: 'always worse', value: dec, color: C.red }],
        fmt: (v) => String(Math.round(v)), max: Math.max(ch.length * 0.75, tgt, comp) || 1, h: 180, aria: `You chose the decoy's target ${tgt} times, the other option ${comp} times and the decoy ${dec} times`,
      })}${svg}<div class="legend"><span><i style="background:${C.teal}"></i>chose the option the decoy was copying</span><span><i style="background:${C.grid};box-shadow:inset 0 0 0 1px ${C.line}"></i>chose the other one</span><span>› switched with the decoy</span></div>`,
      verdict,
      kv: [
        ['Situations where you switched with the decoy', `${toward} of ${rows.length}`],
        ['Switched against it', `${away}`],
        ['Same choice both times', `${stable}`],
      ],
      note: 'Each decoy was slightly worse than its target on both features, so it should never have been chosen, and should not have mattered. Prices and times differed a few per cent between the two showings to keep them from looking identical. With eight situations, chance alone can produce a switch or two in either direction.',
      showed,
      summary: `${Math.round(share * 100)}% of choices went to the decoy's target (${toward} switch${toward === 1 ? '' : 'es'} with it, ${away} against)`,
    };
  },
};
