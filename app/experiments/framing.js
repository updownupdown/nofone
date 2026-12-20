import { h } from '../kit.js';
import { C } from '../charts.js';
import { store } from '../store.js';

// Equivalent dilemmas. In each, the sure option saves a third for certain; the gamble has a 1 in 3 chance of saving everyone.
const SCEN = [
  {
    k: 'outbreak', title: 'An outbreak', thing: 'Programme', things: 'programmes', what: 'lives',
    setup: 'Health officials are preparing for the outbreak of an unusual disease, which is expected to kill 600 people. Two programmes to fight it have been proposed. Assume the scientific estimates of their consequences are exactly as follows.',
    gain: { sure: '200 people will be saved.', risky: 'There is a 1 in 3 chance that all 600 people will be saved, and a 2 in 3 chance that no one will be saved.' },
    loss: { sure: '400 people will die.', risky: 'There is a 1 in 3 chance that nobody will die, and a 2 in 3 chance that all 600 people will die.' },
  },
  {
    k: 'factory', title: 'A factory closing', thing: 'Plan', things: 'plans', what: 'jobs',
    setup: 'A manufacturer is about to shut three plants, which would cost 900 jobs. The managers can choose one of two rescue plans. Assume the forecasts of their results are exactly as follows.',
    gain: { sure: '300 of the jobs will be saved.', risky: 'There is a 1 in 3 chance that all 900 jobs will be saved, and a 2 in 3 chance that none will be saved.' },
    loss: { sure: '600 of the jobs will be lost.', risky: 'There is a 1 in 3 chance that no jobs will be lost, and a 2 in 3 chance that all 900 will be lost.' },
  },
  {
    k: 'wildfire', title: 'A wildfire', thing: 'Plan', things: 'plans', what: 'homes',
    setup: 'A wildfire is moving toward a valley with 300 homes. Fire crews can follow one of two plans. Assume the estimates of what each plan will achieve are exactly as follows.',
    gain: { sure: '100 of the homes will be saved.', risky: 'There is a 1 in 3 chance that all 300 homes will be saved, and a 2 in 3 chance that none will be saved.' },
    loss: { sure: '200 of the homes will be destroyed.', risky: 'There is a 1 in 3 chance that no homes will be destroyed, and a 2 in 3 chance that all 300 will be destroyed.' },
  },
  {
    k: 'flood', title: 'A flood', thing: 'Plan', things: 'plans', what: 'farms',
    setup: 'A river is about to flood a plain with 450 farms. Engineers can carry out one of two plans. Assume the estimates of their outcomes are exactly as follows.',
    gain: { sure: '150 of the farms will be saved.', risky: 'There is a 1 in 3 chance that all 450 farms will be saved, and a 2 in 3 chance that none will be saved.' },
    loss: { sure: '300 of the farms will be lost.', risky: 'There is a 1 in 3 chance that no farms will be lost, and a 2 in 3 chance that all 450 will be lost.' },
  },
];

const mine = () => store.runs('framing');
const framesDone = (runs) => new Set(runs.map((r) => r.data?.frame).filter(Boolean));
const bothDone = (runs) => framesDone(runs).size >= 2;
const firstOf = (runs, frame) => runs.find((r) => r.data?.frame === frame);

const COVER = 'Two hard choices';
const TITLE = 'The framing effect';

const FINDING = {
  summary: `<p>In 1981 Amos Tversky and Daniel Kahneman gave students the "Asian disease" problem, worded much like your outbreak question. An outbreak is expected to kill 600 people. One group chose between a programme that would <b>save</b> 200 people for sure and one with a 1 in 3 chance of saving all 600. <b>72%</b> chose the sure thing.</p>
    <p>Another group got the same two programmes described in terms of deaths: with one, 400 people <b>die</b> for sure; with the other, a 1 in 3 chance that nobody dies. Now <b>78%</b> chose the gamble. The outcomes were identical. Only the words changed, from lives saved to lives lost.</p>
    <p>This is the <b>framing effect</b>, a central idea of prospect theory: we tend to avoid risk when choosing between gains and to seek risk when choosing between losses. It matters wherever choices are described for us: survival versus mortality rates in medicine, discounts versus surcharges, "95% fat free" versus "5% fat".</p>
    <p>You saw one frame in part one and the other in part two, with a different story each time so the second didn't feel like a repeat. The original study gave each frame to a different group of people, so your two answers are a small-scale version of the comparison.</p>`,
};
const REPLICATION = {
  status: 'replicated',
  text: `<p>One of the most robust results in decision research. <b>Many Labs 1</b> (Klein and colleagues, 2014) ran the disease problem with over 6,000 people in 36 labs around the world and found a clear framing effect in nearly every sample, somewhat smaller than the original but large. A 1998 meta-analysis by Anton Kühberger, pooling many framing studies, found this kind of risky-choice framing reliable, with effects of small to moderate size.</p>
    <p>There are limits. The effect is weaker when the sure option is spelled out in full ("200 saved and 400 not saved"), it depends on the exact wording, and it varies a lot between people. Some researchers argue that "200 will be saved" is heard as "at least 200", which would make the switch partly reasonable. The basic effect is not in doubt; its interpretation still is.</p>`,
};
const HOLD = {
  summary: `<p>This experiment comes in two parts, a day or more apart. To keep part two fair, what it tests stays hidden until you have done both.</p>`,
};
const HOLD_REP = {
  status: 'replicated',
  text: '<p>The replication record appears here after part two.</p>',
};

export default {
  id: 'framing',
  cover: COVER,
  keepHidden: (runs) => !bothDone(runs),
  get title() { return bothDone(mine()) ? TITLE : COVER; },
  category: 'judgement',
  minutes: 1,
  blind: true,
  oneShot: false,
  hook: 'A hard decision with no right answer. Part one now, part two another day.',
  get intro() {
    const runs = mine();
    if (!runs.length) return `<p>You'll read about a difficult situation and choose between two plans. There is no right answer: pick the one you would actually back if it were your decision.</p>
      <p>This is part one of two. Part two is a different situation, best done a day or more from now.</p>`;
    if (!bothDone(runs)) return `<p>Part two. Another difficult situation, another choice between two plans. Again, pick the one you would actually back.</p>`;
    return '<p>A fresh situation in the same style. You know what this tests now, so see whether the wording still pulls on you.</p>';
  },
  get finding() { return bothDone(mine()) ? FINDING : HOLD; },
  get replication() { return bothDone(mine()) ? REPLICATION : HOLD_REP; },
  sources: [
    { text: 'Tversky, A., & Kahneman, D. (1981). The framing of decisions and the psychology of choice. Science, 211(4481), 453–458.', url: 'https://doi.org/10.1126/science.7455683' },
    { text: 'Klein, R. A., et al. (2014). Investigating variation in replicability: A "Many Labs" replication project. Social Psychology, 45(3), 142–152.', url: 'https://doi.org/10.1027/1864-9335/a000178' },
    { text: 'Kühberger, A. (1998). The influence of framing on risky decisions: A meta-analysis. Organizational Behavior and Human Decision Processes, 75(1), 23–55.', url: 'https://doi.org/10.1006/obhd.1998.2781' },
  ],
  due(runs) {
    if (!runs.length || bothDone(runs)) return null;
    const last = runs[runs.length - 1];
    return Date.now() - last.t >= 20 * 36e5 ? 'Part two is ready' : null;
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M40 112 C100 112 120 75 160 75"/><path d="M160 75 C200 75 215 42 272 42" opacity=".85"/><path d="M160 75 C200 75 215 108 272 108" opacity=".4" stroke-dasharray="2 6"/></g><circle cx="160" cy="75" r="6" fill="currentColor"/><circle cx="272" cy="42" r="9" fill="currentColor" opacity=".9"/><g fill="currentColor" opacity=".3"><circle cx="272" cy="108" r="4"/><circle cx="286" cy="108" r="4"/><circle cx="258" cy="108" r="4"/></g><circle cx="40" cy="112" r="4" fill="currentColor" opacity=".5"/></svg>`,

  async run(api) {
    const runs = (api.history || []).filter((r) => r.data?.frame);
    const done = framesDone(runs);
    // Frame: random for part one, the other for part two, then whichever is rarer.
    let frame;
    if (!runs.length) frame = Math.random() < 0.5 ? 'gain' : 'loss';
    else if (done.size === 1) frame = done.has('gain') ? 'loss' : 'gain';
    else {
      const g = runs.filter((r) => r.data.frame === 'gain').length, l = runs.length - g;
      frame = g === l ? (Math.random() < 0.5 ? 'gain' : 'loss') : g < l ? 'gain' : 'loss';
    }
    // Scenario: the outbreak first, then a new story each time, cycling once all are used.
    const usedScen = runs.map((r) => r.data.scen);
    const sc = SCEN.find((s) => !usedScen.includes(s.k)) || SCEN[runs.length % SCEN.length];
    const part = runs.length + 1;

    if (part === 2) {
      const last = runs[runs.length - 1];
      if (Date.now() - last.t < 20 * 36e5) {
        await api.screen({ eyebrow: 'Part two', title: 'A gap helps', body: '<p>Part two works best a day or more after part one, once the first question has faded a little. You can still go ahead now: just answer as if it were the first time.</p>', button: 'Go ahead' });
      }
    }
    api.progress(0.2);
    const sureFirst = Math.random() < 0.5;
    const opts = frame === 'gain' ? sc.gain : sc.loss;
    const order = sureFirst ? ['sure', 'risky'] : ['risky', 'sure'];
    const t0 = performance.now();
    const choice = await api.choose({
      eyebrow: part <= 2 ? `Part ${part === 1 ? 'one' : 'two'}` : sc.title,
      title: sc.title,
      body: `<p>${sc.setup}</p><p style="color:var(--ink)">Which ${sc.thing.toLowerCase()} would you choose?</p>`,
      options: order.map((o, i) => ({ label: `${sc.thing} ${'AB'[i]}: ${opts[o]}`, value: o })),
    });
    const secs = Math.round((performance.now() - t0) / 100) / 10;
    api.progress(1);
    return {
      metrics: { sure: choice === 'sure' ? 1 : 0 },
      data: { frame, scen: sc.k, choice, sureFirst, secs, part },
      cond: part === 1 ? 'part one' : part === 2 ? 'part two' : `round ${part}`,
    };
  },

  report(run, runs) {
    const all = runs.filter((r) => r.data?.frame);
    const d = run.data;
    const sc = SCEN.find((s) => s.k === d.scen) || SCEN[0];
    const label = (r) => { const s = SCEN.find((x) => x.k === r.data.scen) || SCEN[0]; return r.data.choice === 'sure' ? `the sure ${s.thing.toLowerCase()}` : 'the gamble'; };

    if (!bothDone(all)) {
      const plain = d.choice === 'sure' ? `the ${sc.thing.toLowerCase()} with a certain outcome` : `the ${sc.thing.toLowerCase()} that left it to chance`;
      return {
        headline: '<div class="headline-num">1<small>of 2 parts done</small></div>',
        verdict: `You chose ${plain}. Part two is a different situation and a different choice. It works best after a gap of at least a day, so the first question has faded.`,
        note: 'What this experiment tests stays hidden until both parts are done, so the second choice can work on you as it did on the original volunteers. It will show up under "Worth repeating" on the Today page when it is ready.',
        showed: null,
        summary: 'Part one done',
      };
    }

    const g = firstOf(all, 'gain'), l = firstOf(all, 'loss');
    const gSure = g.data.choice === 'sure', lSure = l.data.choice === 'sure';
    const classic = gSure && !lSure;
    const gS = SCEN.find((s) => s.k === g.data.scen) || SCEN[0], lS = SCEN.find((s) => s.k === l.data.scen) || SCEN[0];

    // Figure: the original split in each frame, with your choice marked.
    const W = 330, L = 0, R = W, bw = R - L;
    const row = (y, title, surePct, youSure) => {
      const xs = L + (bw * surePct) / 100;
      const youX = youSure ? L + (bw * surePct) / 200 : xs + (bw - (xs - L)) / 2;
      let s = `<text x="${L}" y="${y}" font-size="12.5" font-family="Outfit, sans-serif" fill="${C.ink}" font-weight="600">${title}</text>`;
      s += `<path d="M${youX - 6} ${y + 8} h12 l-6 9 z" fill="${C.ink}"/>`;
      s += `<rect x="${L}" y="${y + 20}" width="${(xs - L).toFixed(1)}" height="26" rx="6" fill="${C.teal}"/>`;
      s += `<rect x="${xs.toFixed(1)}" y="${y + 20}" width="${(R - xs).toFixed(1)}" height="26" rx="6" fill="${C.tealM}"/>`;
      s += `<text x="${L + 8}" y="${y + 37}" font-size="12" font-family="Outfit, sans-serif" fill="#fff" font-weight="600">Sure ${surePct}%</text>`;
      s += `<text x="${R - 8}" y="${y + 37}" font-size="12" font-family="Outfit, sans-serif" fill="${C.teal}" font-weight="600" text-anchor="end">Gamble ${100 - surePct}%</text>`;
      return s;
    };
    const figure = `<svg viewBox="0 0 ${W} 132" width="${W}" height="132" role="img" aria-label="Original volunteers: 72% chose the sure option when outcomes were described as saved, 22% when described as lost. You chose ${gSure ? 'the sure option' : 'the gamble'} and ${lSure ? 'the sure option' : 'the gamble'}.">
      ${row(14, `Described as ${gS.what} saved`, 72, gSure)}${row(80, `Described as ${lS.what} lost`, 22, lSure)}</svg>
      <div class="legend"><span>Bars: the original 1981 volunteers. Triangle: your choice.</span></div>`;

    let verdict;
    if (classic) verdict = `When the outcomes were described as ${gS.what} saved, you took the sure ${gS.thing.toLowerCase()}. When they were described as ${lS.what} lost, you took the gamble. That is exactly the switch most of the original volunteers made. Yet the choice was the same both times, a third saved for certain or a 1 in 3 chance of saving everyone. Only the wording changed.`;
    else if (gSure && lSure) verdict = 'You chose the sure option both times, whether the outcomes were described as saved or lost. The wording did not flip you: a consistent preference for certainty, which about a fifth of the original volunteers kept in the version about losses.';
    else if (!gSure && !lSure) verdict = 'You chose the gamble both times, whether the outcomes were described as saved or lost. The wording did not flip you: a consistent willingness to take the risk, a minority choice in the gains version, where only 28% gambled.';
    else verdict = 'You did the reverse of the classic pattern: the gamble when outcomes were described as saved, the sure option when described as lost. That is rare. Perhaps the stories themselves weighed more than the wording.';

    const later = all.filter((r) => r !== g && r !== l);
    const tally = (f) => { const rs = all.filter((r) => r.data.frame === f); return `${rs.filter((r) => r.data.choice === 'sure').length} of ${rs.length}`; };
    const kv = [
      [`Part ${g === all[0] ? 'one' : 'two'}: ${gS.title.toLowerCase()}, as saved`, label(g)],
      [`Part ${l === all[0] ? 'one' : 'two'}: ${lS.title.toLowerCase()}, as lost`, label(l)],
    ];
    if (later.length) kv.push(['All rounds: sure option when described as saved', tally('gain')], ['All rounds: sure option when described as lost', tally('loss')]);
    const isLater = run !== g && run !== l;
    const thisRound = isLater ? ` This round, described as ${run.data.frame === 'gain' ? `${sc.what} saved` : `${sc.what} lost`}, you chose ${label(run)}.` : '';

    return {
      headline: `<div class="headline-num">${classic ? 'Yes' : 'No'}<small>${classic ? 'the wording flipped your choice' : 'the wording did not flip your choice'}</small></div>`,
      figure,
      verdict: verdict + thisRound,
      kv,
      note: `The verdict uses your first choice in each frame. The two parts used different stories (${gS.title.toLowerCase()} and ${lS.title.toLowerCase()}), so a difference could also come from the stories. Two choices from one person can't show an effect on their own; across thousands of people it is very reliable.`,
      showed: classic,
      summary: classic ? 'Sure when saved, gamble when lost' : gSure && lSure ? 'Sure option both times' : !gSure && !lSure ? 'Gamble both times' : 'Reverse of the classic switch',
    };
  },
};
