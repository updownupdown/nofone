import { mean, shuffle } from '../stats.js';
import { C } from '../charts.js';
import { nof1, compareConds, clarityText, conditionStrip, signed, NOF1_NOTE } from './power-posing.js';

// Original one-liners, so repeats stay fresh: six a run, 36 in all.
const JOKES = [
  'My houseplant and I have an understanding: I forget to water it, and it forgets to grow.',
  'The calendar knows its days are numbered, yet it never seems in a rush.',
  'The triangle player asked for more responsibility, so the conductor put them in charge of the rests.',
  'Our office printer has two moods: jammed, and about to be jammed.',
  'I tried a diet based on colour. Today was beige, which turned out to be mostly toast.',
  'My sourdough starter has more followers than I do, and it has never posted once.',
  'The ghost tried stand-up comedy, but audiences saw right through the material.',
  'My alarm clock and I have an agreement. It rings, and I pretend we have never met.',
  'My navigation app says "recalculating" in exactly the tone of a disappointed teacher.',
  'I joined a club for people who overthink. We are still deciding when to hold the first meeting.',
  'A stopped clock is right twice a day, which is a better record than my weekend plans.',
  'My running app congratulated me on a personal best. I had walked to the fridge with unusual purpose.',
  'The magician’s career vanished overnight. Nobody could work out how it was done.',
  'I tried meditating to clear my mind and found there was less to clear than I expected.',
  'The archaeologist says their career is in ruins, and that this was always the plan.',
  'The spreadsheet felt underappreciated, so it started counting the ways.',
  'I named the wifi network "Patience". Nobody in the house has that either.',
  'The yoga instructor was very flexible about the schedule.',
  'The neighbour’s cat inspects our garden every afternoon, like a landlord who never fixes anything.',
  'The library let me extend my loan, which is more than my bank has ever done.',
  'I signed up for a course on time management. The first class is next Tuesday, or possibly Thursday.',
  'The cactus wanted a hug, but it understood the logistics.',
  'My calendar app reminds me of things I have already missed. It is very supportive in hindsight.',
  'The sandcastle had wonderful views and terrible foundations, like many first flats.',
  'The volcano has taken up meditation. It is learning to let off steam in healthier ways.',
  'My dishwasher and I communicate mostly through impatient beeping, and I am the one beeping.',
  'The moon goes through phases too, and nobody tells it to just pick one.',
  'I finally organised my sock drawer. Now the missing socks are missing in alphabetical order.',
  'My smoke alarm only goes off when I cook, which feels like a fairly direct review.',
  'The jigsaw puzzle said it was falling apart, so I gave it time to pull itself together.',
  'The astronaut could not find anywhere to park, so they left it in orbit.',
  'The weather forecast gave a fifty per cent chance of rain, which is also my chance of remembering an umbrella.',
  'The candle was nervous about its first birthday party, but it handled the pressure and only melted a little.',
  'My step counter keeps telling me to get moving. I have suggested it take a walk itself.',
  'The penguin wore a tuxedo to every event, which made casual Fridays awkward for everyone.',
  'The pencil began writing its memoir, but kept losing the point halfway through.',
].map((text, i) => ({ k: `j${String(i + 1).padStart(2, '0')}`, text }));
const PER_RUN = 6;

// ---------- Faces: a close-up of the lower face ----------
const JAW = '<path d="M20 2 C18 58 50 100 80 102 C110 100 142 58 140 2" stroke-width="3" opacity=".55"/><path d="M79 8 Q72 26 75 31 Q80 35 87 31" stroke-width="2.5" opacity=".45"/>';
const PEN_TEETH = '<rect x="6" y="59" width="140" height="8" rx="3" fill="currentColor" stroke="none"/><path d="M146 60 L156 63 L146 66 Z" fill="currentColor" stroke="none" opacity=".7"/>';
const MOUTH = {
  // Pen held crosswise in the teeth: lips stretched apart and back.
  teeth: `<path d="M42 57 Q80 49 118 57" stroke-width="3.5"/><path d="M42 70 Q80 82 118 70" stroke-width="3.5"/><path d="M42 57 Q38 63 42 70 M118 57 Q122 63 118 70" stroke-width="2.5"/>${PEN_TEETH}`,
  // Pen held by pursed lips only, pointing out and down.
  lips: '<path d="M64 60 Q80 52 96 60 Q100 64 96 68 Q80 76 64 68 Q60 64 64 60 Z" stroke-width="3.5"/><path d="M81 64 L97 104" stroke-width="9"/><circle cx="81" cy="64" r="4.5" fill="currentColor" stroke="none"/>',
  smile: '<path d="M44 55 Q80 61 116 55 Q102 86 80 86 Q58 86 44 55 Z" stroke-width="3.5"/><path d="M51 61 Q80 67 109 61" stroke-width="2" opacity=".5"/><path d="M34 40 Q28 52 36 62 M126 40 Q132 52 124 62" stroke-width="2.5" opacity=".55"/>',
  neutral: '<path d="M56 62 Q80 59 104 62" stroke-width="3.5"/><path d="M64 71 Q80 75 96 71" stroke-width="2.5" opacity=".45"/>',
};
const face = (k, w = 180) => `<svg viewBox="0 0 160 110" width="${w}" height="${Math.round(w * 110 / 160)}" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${JAW}${MOUTH[k]}</g></svg>`;
export const FACES = Object.fromEntries(Object.keys(MOUTH).map((k) => [k, face(k)]));

const COND = {
  teeth: { side: 'smile', mode: 'pen', label: 'pen in teeth', phrase: 'with the pen between your teeth', name: 'Pen between your teeth',
    how: '<p>Hold the pen <b>crosswise between your teeth</b>, like a horse with a bit, with your <b>lips not touching it</b>. Let your lips stay apart.</p><p>Keep holding it this way while you read and rate the lines that follow.</p>' },
  lips: { side: 'neutral', mode: 'pen', label: 'pen in lips', phrase: 'with the pen between your lips', name: 'Pen between your lips',
    how: '<p>Hold the end of the pen <b>with your lips only</b>, pointing straight out, and keep your <b>teeth off it</b>. Do not bite down.</p><p>Keep holding it this way while you read and rate the lines that follow.</p>' },
  smile: { side: 'smile', mode: 'face', label: 'posed smile', phrase: 'while holding a smile', name: 'Hold a smile',
    how: '<p>Pull the corners of your mouth <b>out and up</b> into a smile, showing your teeth, and lift your cheeks a little. It does not need to feel genuine.</p><p>Hold it while you read and rate the lines that follow. Relax and re-form it if your face gets tired.</p>' },
  neutral: { side: 'neutral', mode: 'face', label: 'neutral face', phrase: 'with a neutral face', name: 'Keep a neutral face',
    how: '<p>Relax your face completely: <b>lips closed and loose</b>, jaw soft, no expression. Like waiting for a bus.</p><p>Keep it that way while you read and rate the lines that follow.</p>' },
};
const byLabel = Object.fromEntries(Object.entries(COND).map(([k, v]) => [v.label, k]));
const condKey = (r) => (r.data?.ck && COND[r.data.ck] ? r.data.ck : byLabel[r.cond]);
const sideOf = (r) => COND[condKey(r)]?.side ?? null;
const modeOf = (r) => COND[condKey(r)]?.mode ?? 'pen';

const P = nof1({
  keys: ['smile', 'neutral'],
  groupOf: sideOf,
  labels: (k, f) => {
    const pen = !f.length || modeOf(f[f.length - 1]) === 'pen';
    return k === 'smile' ? (pen ? 'the pen between your teeth' : 'the posed smile') : (pen ? 'the pen between your lips' : 'the neutral face');
  },
});
const SIDE = { smile: { name: 'Smiling', color: C.teal }, neutral: { name: 'Not smiling', color: C.amber } };

export default {
  id: 'facial-feedback',
  title: 'The facial feedback hypothesis',
  category: 'self',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Does holding a pen in your teeth make things seem funnier? A trial on yourself, over several days.',
  intro: `<p>This is a trial with one participant: you. On each run you rate your mood, then hold a pen (or pencil, or chopstick) in your mouth in one of two ways while you rate <b>six short one-liners</b> for how funny they are, then rate your mood again.</p>
    <p>One way forces your face toward a smile; the other stops you smiling. Runs alternate between them, starting at random. No pen to hand? You can pose a smile or a neutral face instead.</p>
    <p style="font-size:14px;color:var(--mute)">Rate the lines on your honest first reaction. You will see today's condition after your first mood rating.</p>`,
  finding: {
    summary: `<p>Does your face only express emotion, or can it also feed it? In 1988 Fritz Strack, Leonard Martin and Sabine Stepper tested this without telling volunteers what it was about. People held a pen either between their teeth, which pulls the face toward a smile, or with their lips, which prevents one, under a cover story about how people who cannot use their hands might hold a pen with their mouth.</p>
      <p>While holding the pen they rated cartoons. On a scale from 0 to 9, the teeth group rated them <b>5.14</b> on average and the lips group <b>4.32</b>. Because the volunteers did not realise they were smiling, the result seemed to show that the face itself shapes feeling, not just beliefs about it.</p>
      <p>The study became a textbook classic and a cornerstone of embodied emotion, the idea that bodily states help create the emotions we feel.</p>`,
  },
  replication: {
    status: 'mixed',
    label: 'Mixed evidence',
    text: `<p>In 2016 a <b>Registered Replication Report</b> led by Eric-Jan Wagenmakers repeated the pen study in 17 labs with 1,894 people. The difference between the teeth and lips groups was 0.03 points, essentially zero.</p>
      <p>Strack pointed out that the replications filmed participants, which the original did not. In 2018 Tom Noah, Yaacov Schul and Ruth Mayo found the effect without a camera and not with one, suggesting that feeling watched may cancel it, though that result needs replicating too. A 2019 meta-analysis by Nicholas Coles, Jeff Larsen and Heather Lench pooled 138 studies and found facial feedback effects that were <b>small and variable</b>.</p>
      <p>The largest test, the <b>Many Smiles Collaboration</b> of 2022, ran 3,878 people in 19 countries. Deliberately smiling or copying a smiling face made people feel somewhat happier. The pen-in-mouth version gave inconclusive results. So faces do seem to nudge feelings a little, but the famous pen effect itself is shaky.</p>`,
  },
  sources: [
    { text: 'Strack, F., Martin, L. L., & Stepper, S. (1988). Inhibiting and facilitating conditions of the human smile: A nonobtrusive test of the facial feedback hypothesis. Journal of Personality and Social Psychology, 54(5), 768–777.', url: 'https://doi.org/10.1037/0022-3514.54.5.768' },
    { text: 'Wagenmakers, E.-J., Beek, T., Dijkhoff, L., Gronau, Q. F., et al. (2016). Registered Replication Report: Strack, Martin, & Stepper (1988). Perspectives on Psychological Science, 11(6), 917–928.', url: 'https://doi.org/10.1177/1745691616674458' },
    { text: 'Coles, N. A., Larsen, J. T., & Lench, H. C. (2019). A meta-analysis of the facial feedback literature: Effects of facial feedback on emotional experience are small and variable. Psychological Bulletin, 145(6), 610–651.', url: 'https://doi.org/10.1037/bul0000194' },
    { text: 'Coles, N. A., March, D. S., Marmolejo-Ramos, F., et al. (2022). A multi-lab test of the facial feedback hypothesis by the Many Smiles Collaboration. Nature Human Behaviour, 6, 1731–1742.', url: 'https://doi.org/10.1038/s41562-022-01458-9' },
  ],
  extra: {
    title: 'An experiment on one person',
    html: `<p>Most studies compare groups of people. An <b>N-of-1 trial</b> turns that around: one person tries both conditions, several times each, in alternation. It is how a doctor might test whether a treatment helps one particular patient.</p>
      <p>Each run is one data point. Your first condition is chosen at random, then they alternate, so neither one always lands on good days. Running on different days, at roughly the same time, keeps it fair, and so does using the same method (pen or posed face) every time. The plan is five runs of each.</p>
      <p>Two things make this harder than it looks. The one-liners change from run to run, and some are simply better than others. And you know the hypothesis, which the original volunteers did not. If you can, rate each line before thinking about which condition you are in.</p>`,
  },
  due(runs) { return P.due(runs); },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g transform="translate(92 8) scale(.92)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${JAW}${MOUTH.teeth}</g><g fill="currentColor">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${124 + i * 12}" cy="134" r="3.5" opacity="${i === 5 ? 1 : 0.3}"/>`).join('')}</g></svg>`,

  async run(api) {
    const hist = P.fair(api.history);
    const lastMode = hist.length ? modeOf(hist[hist.length - 1]) : null;
    if (!hist.length) {
      await api.screen({ eyebrow: 'How this works', title: 'A trial with one participant', body: '<p>Each run gives one data point. Over several days you will alternate between a smiling and a non-smiling condition, and the comparison grows more trustworthy with every run.</p><p>Try to run at roughly the same time of day, and no more than once a day.</p>', button: 'Got it' });
    }
    const mode = await api.choose({
      eyebrow: 'Before you start', title: 'Do you have a pen, pencil or chopstick to hand?',
      body: lastMode ? `<p>Last time you used ${lastMode === 'pen' ? 'a pen' : 'your face alone'}. Using the same method each time keeps the comparison fair.</p>` : '<p>Something long and thin that you can hold in your mouth. A clean one, please.</p>',
      options: [{ label: 'Yes, I have one', value: 'pen', sub: 'The original pen method' }, { label: 'No, I will use my face', value: 'face', sub: 'Pose a smile or a neutral face instead' }],
    });
    api.progress(0.08);
    const moodPre = await api.scale({ eyebrow: 'Before', title: 'How happy do you feel right now?', n: 7, low: 'Not at all', high: 'Very happy' });
    const side = P.next(api.history);
    const ck = mode === 'pen' ? (side === 'smile' ? 'teeth' : 'lips') : (side === 'smile' ? 'smile' : 'neutral');
    const c = COND[ck];
    api.progress(0.14);
    await api.screen({
      eyebrow: `Run ${hist.length + 1} · ${hist.length ? 'alternating' : 'chosen at random'}`,
      title: c.name,
      body: c.how,
      figure: `<div style="display:flex;justify-content:center;color:var(--teal);padding:4px 0">${FACES[ck]}</div>`,
      button: mode === 'pen' ? 'The pen is in place' : 'My face is set',
    });

    // Six one-liners, unseen ones first.
    const used = new Set(api.used());
    const fresh = shuffle(JOKES.filter((j) => !used.has(j.k)));
    const items = fresh.concat(shuffle(JOKES.filter((j) => used.has(j.k)))).slice(0, PER_RUN);
    const ratings = [];
    for (let i = 0; i < items.length; i++) {
      api.progress(0.18 + (i / items.length) * 0.68);
      const r = await api.scale({
        eyebrow: `${i + 1} of ${items.length} · ${mode === 'pen' ? 'keep holding the pen' : 'keep your face set'}`,
        title: items[i].text,
        n: 7, low: 'Not funny', high: 'Very funny',
      });
      ratings.push({ k: items[i].k, r });
    }
    api.markUsed(items.map((j) => j.k));
    api.progress(0.9);
    const moodPost = await api.scale({ eyebrow: 'After', title: 'Still holding it: how happy do you feel right now?', n: 7, low: 'Not at all', high: 'Very happy' });
    api.progress(1);
    await api.screen({ eyebrow: 'Done', title: mode === 'pen' ? 'You can put the pen down' : 'You can relax your face', body: '<p>Thank you. Your results are next.</p>', button: 'See my results' });
    const funny = mean(ratings.map((x) => x.r));
    return {
      metrics: { funny, moodChange: moodPost - moodPre },
      data: { ck, mode, side: c.side, moodPre, moodPost, jokes: ratings },
      cond: c.label,
    };
  },

  report(run, runs) {
    const ck = condKey(run) || 'teeth', c = COND[ck], side = c.side;
    const all = P.fair(runs.includes(run) ? runs : [...runs, run]);
    const of = (k) => all.filter((r) => sideOf(r) === k);
    const fun = (k) => of(k).map((r) => r.metrics.funny), mood = (k) => of(k).map((r) => r.metrics.moodChange);
    const sm = fun('smile'), ne = fun('neutral');
    const figure = conditionStrip({
      rows: P.keys.map((k) => ({ label: SIDE[k].name, color: SIDE[k].color, values: fun(k), latest: k === side ? of(k).indexOf(run) : -1 })),
      fmt: (v) => v.toFixed(1), min: 1, max: 7, zero: null,
      axisLabel: 'Average funniness rating, 1 to 7',
      aria: `Average funniness per run: smiling ${sm.map((v) => v.toFixed(1)).join(', ') || 'none yet'}; not smiling ${ne.map((v) => v.toFixed(1)).join(', ') || 'none yet'}`,
    });
    const f = run.metrics.funny, dm = run.metrics.moodChange;
    const best = [...run.data.jokes].sort((a, b) => b.r - a.r)[0];
    const bestText = JOKES.find((j) => j.k === best?.k)?.text;
    let verdict, showed = null, summary;
    if (!sm.length || !ne.length) {
      const other = side === 'smile' ? 'the non-smiling condition' : 'the smiling condition';
      verdict = `${c.phrase[0].toUpperCase()}${c.phrase.slice(1)}, you rated the lines ${f.toFixed(1)} out of 7 on average, and your mood ${dm > 0 ? `rose by ${dm}` : dm < 0 ? `fell by ${-dm}` : 'stayed the same'}. A single run cannot test the idea: it needs ${other} to compare against, on another day.`;
      summary = `Funniness ${f.toFixed(1)} of 7, ${c.label}`;
    } else {
      const cmp = compareConds(sm, ne);
      const mc = compareConds(mood('smile'), mood('neutral'));
      const dir = cmp.diff > 0.25 ? `${cmp.diff.toFixed(1)} points funnier when your face was pushed toward a smile, the direction Strack found`
        : cmp.diff < -0.25 ? `${Math.abs(cmp.diff).toFixed(1)} points funnier when you were not smiling, the opposite of Strack's result`
        : 'about equally funny either way, much like the 17-lab replication';
      verdict = `Across your runs you found the lines ${dir}. ${clarityText(cmp)} Your mood changed by ${signed(mc.ma)} on average in the smiling condition and ${signed(mc.mb)} in the other. For scale, Strack's volunteers differed by 0.82 points on a 10-point scale; the large replication found 0.03.`;
      showed = cmp.diff > 0.25;
      summary = `Smiling ${cmp.ma.toFixed(1)}, not smiling ${cmp.mb.toFixed(1)} (${sm.length + ne.length} runs)`;
    }
    const kv = [
      ['Mood today', `${run.data.moodPre} → ${run.data.moodPost}`],
      ['Smiling, average funniness', sm.length ? `${mean(sm).toFixed(1)} over ${sm.length} run${sm.length > 1 ? 's' : ''}` : 'not yet'],
      ['Not smiling, average funniness', ne.length ? `${mean(ne).toFixed(1)} over ${ne.length} run${ne.length > 1 ? 's' : ''}` : 'not yet'],
    ];
    const ms = mood('smile'), mn = mood('neutral');
    if (ms.length && mn.length) kv.push(['Mood change, smiling vs not', `${signed(mean(ms))} vs ${signed(mean(mn))}`]);
    return {
      headline: `<div class="headline-num">${f.toFixed(1)}<small>out of 7 for funniness, ${c.phrase}</small></div>`,
      figure: `${figure}<div class="legend"><span>Each dot is one run's average rating. The filled dot is today.</span></div>`,
      verdict,
      kv,
      note: `${NOF1_NOTE} Here there is one more source of noise: each run uses different one-liners, and some are better than others.${bestText ? ` Today's favourite: <i>${bestText.replace(/</g, '&lt;')}</i>` : ''}`,
      showed,
      summary,
    };
  },
};
