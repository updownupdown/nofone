import { h, Aborted } from '../kit.js';
import { mean, shuffle } from '../stats.js';
import { bars, C } from '../charts.js';

// Word pairs: cue, target, rule, and (optionally) how many letters of the target to show as a clue.
// Every word appears once in the whole pool, and each clue leaves one clear answer.
const RAW = `
hot cold opp
tall short opp
fast slow opp
rich poor opp
wet dry opp
early late opp
heavy light opp
empty full opp
young old opp
open closed opp
begin end opp
win lose opp
push pull opp
laugh cry opp
buy sell opp
strong weak opp
hard soft opp
noisy quiet opp
sweet sour opp
friend enemy opp
day night opp
north south opp
above below opp
smooth rough opp
arrive depart opp
floor ceiling opp
wide narrow opp
sharp blunt opp
victory defeat opp
ancient modern opp
clean dirty opp
cheap expensive opp
question answer opp
polite rude opp
guilty innocent opp
shallow deep opp
big large syn
small tiny syn
quick rapid syn
happy glad syn
angry furious syn
sick ill syn
stone rock syn
road street syn
gift present syn
talk speak syn
stop halt syn
shout yell syn
jump leap syn
smart clever syn
scared afraid syn
tired weary syn
couch sofa syn
grin smile syn
bucket pail syn
beautiful pretty syn
rubbish trash syn
mistake error syn
house home syn
photo picture syn
unhappy sad syn
cash money syn
choose select syn
hurry rush syn
fix repair syn
strange weird syn
shy timid syn
sea ocean syn
kid child syn
story tale syn
throw toss syn
dish plate syn
save cave rhy
rain train rhy
moon spoon rhy
boat coat rhy
bell well rhy
king ring rhy
bread head rhy
lake cake rhy
hill mill rhy
fish wish rhy
bear chair rhy
cloud crowd rhy
nose rose rhy
frog dog rhy
kite bite rhy
tree knee rhy
snail nail rhy
sock clock rhy
star car rhy
hand sand rhy
glove dove rhy
hat bat rhy
pen hen rhy
lamp camp rhy
sheep jeep rhy
rope soap rhy
shoe glue rhy
bone phone rhy
drum thumb rhy
wall ball rhy
nest vest rhy
pig wig rhy
brick stick rhy 2
fan pan rhy`;
// Near-misses that are fair answers to the clue.
const ALTS = { cold: ['cool'], rush: ['race'], bite: ['byte'] };

export const PAIRS = RAW.trim().split('\n').map((line) => {
  const [cue, target, rule, n] = line.trim().split(/\s+/);
  return { k: cue, cue, target, rule, show: +(n || 1) };
});
const RULES = { opp: 'Opposite', syn: 'Same meaning', rhy: 'Rhymes' };
const PER_RULE = 8;   // studied per rule (half read, half generated), and the same again as new words in the test

const norm = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const matches = (typed, p) => {
  const w = norm(typed);
  return w === p.target || (ALTS[p.target] || []).includes(w) || (p.target.length >= 5 && lev(w, p.target) <= 1);
};
const clue = (p) => `${p.target.slice(0, p.show)}${' _'.repeat(p.target.length - p.show)}`;
const pctTxt = (v) => (Number.isFinite(v) ? `${Math.round(v * 100)}%` : 'n/a');

/** Pick fresh pairs for each rule, so a repeat run uses words you have not seen. */
function choosePairs(used) {
  const study = [], foils = [];
  for (const rule of Object.keys(RULES)) {
    const all = PAIRS.filter((p) => p.rule === rule);
    let fresh = all.filter((p) => !used.has(p.k));
    if (fresh.length < PER_RULE * 2) fresh = [...fresh, ...shuffle(all.filter((p) => used.has(p.k)))].slice(0, PER_RULE * 2);
    else fresh = shuffle(fresh);
    const s = fresh.slice(0, PER_RULE);
    s.forEach((p, i) => study.push({ ...p, cond: i % 2 ? 'gen' : 'read' }));
    foils.push(...fresh.slice(PER_RULE, PER_RULE * 2));
  }
  // Half of each rule read, half generated; then mix, avoiding three of a kind in a row.
  let list = shuffle(study);
  for (let pass = 0; pass < 6; pass++) for (let i = 2; i < list.length; i++) if (list[i].cond === list[i - 1].cond && list[i].cond === list[i - 2].cond) { const j = (i + 5) % list.length; [list[i], list[j]] = [list[j], list[i]]; }
  return { study: list, foils };
}

async function studyPhase(api, list, { p0, p1, practice = false }) {
  const label = h('div', { class: 'eyebrow teal', style: 'text-align:center' }, '');
  const kind = h('div', { style: 'font-size:13px;color:var(--mute);text-align:center' }, '');
  const cue = h('div', { style: 'font-size:34px;font-weight:400;color:var(--ink);text-align:center' }, '');
  const tgt = h('div', { style: 'font-size:34px;font-weight:600;color:var(--teal-d);text-align:center;letter-spacing:.02em' }, '');
  const field = h('input', { class: 'field', type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': 'Type the second word', style: 'text-align:center;font-size:20px' });
  const go = h('button', { class: 'btn dark', type: 'submit', style: 'flex:none;height:52px' }, 'Enter');
  const skip = h('button', { class: 'btn ghost sm', type: 'button' }, 'I can\'t think of it');
  const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const form = h('form', { style: 'display:flex;gap:8px', novalidate: true }, field, go);
  const counter = h('div', { style: 'font-size:13px;color:var(--faint);text-align:center' }, '');
  api.show(h('div', { class: 'screen', style: 'animation:none;gap:10px' },
    label,
    h('div', { class: 'card pad', style: 'display:flex;flex-direction:column;align-items:center;gap:6px;padding:22px 16px' }, cue, h('div', { style: 'width:36px;height:2px;background:var(--line);border-radius:1px' }), tgt),
    kind, form, fb, h('div', { style: 'display:flex;justify-content:space-between;align-items:center' }, counter, skip)), { cls: 'allow-select' });
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    label.textContent = RULES[p.rule];
    cue.textContent = p.cue;
    tgt.textContent = p.cond === 'read' ? p.target : clue(p);
    tgt.style.color = p.cond === 'read' ? 'var(--teal-d)' : 'var(--mute)';
    kind.textContent = p.cond === 'read' ? 'Type the second word' : `Work out the second word: ${RULES[p.rule].toLowerCase()}, starting as shown`;
    skip.style.visibility = p.cond === 'gen' ? 'visible' : 'hidden';
    counter.textContent = practice ? 'Practice' : `${i + 1} of ${list.length}`;
    fb.className = 'feedback'; fb.textContent = '';
    field.value = '';
    setTimeout(() => field.focus(), 30);
    const t0 = performance.now();
    let ok = false, tries = 0, gaveUp = false;
    for (;;) {
      const r = await new Promise((resolve, reject) => {
        const onAbort = () => reject(new Aborted());
        if (api.signal.aborted) return onAbort();
        api.signal.addEventListener('abort', onAbort, { once: true });
        form.onsubmit = (e) => { e.preventDefault(); api.signal.removeEventListener('abort', onAbort); resolve(field.value); };
        skip.onclick = () => { api.signal.removeEventListener('abort', onAbort); resolve(null); };
      });
      if (r == null) { gaveUp = true; break; }
      if (!norm(r)) continue;
      tries++;
      if (matches(r, p)) { ok = true; break; }
      if (p.cond === 'read' || tries >= 2) break;
      fb.className = 'feedback bad'; fb.textContent = 'Not quite. One more try.';
      field.value = '';
      field.focus();
    }
    const secs = (performance.now() - t0) / 1000;
    if (!ok) {
      tgt.textContent = p.target; tgt.style.color = 'var(--teal-d)';
      fb.className = 'feedback bad'; fb.textContent = gaveUp ? `It was ${p.target}` : p.cond === 'read' ? `Check the spelling: ${p.target}` : `We were after ${p.target}`;
      await api.wait(1500);
    } else {
      fb.className = 'feedback ok'; fb.textContent = p.cond === 'gen' ? 'Yes' : '';
      await api.wait(p.cond === 'gen' ? 350 : 150);
    }
    out.push({ k: p.k, target: p.target, rule: p.rule, cond: p.cond, ok, secs: Math.round(secs * 10) / 10 });
    api.progress(p0 + ((i + 1) / list.length) * (p1 - p0));
  }
  field.blur();
  return out;
}

export default {
  id: 'generation-effect',
  title: 'The generation effect',
  category: 'memory',
  minutes: 4,
  blind: false,
  oneShot: false,
  hook: 'Read some words, work out others. Which ones stick?',
  intro: `<p>You will see 24 pairs of words linked by a simple rule: opposites, words with the same meaning, or rhymes.</p>
    <p>For half the pairs the second word is shown in full: just <b>type it</b>. For the other half you get only a clue, like <b>hot</b> and <b>c _ _ _</b> for an opposite: <b>work out</b> the word and type it.</p>
    <p>Afterwards there is a short memory test for the second words.</p>
    <p style="font-size:14px;color:var(--mute)">About four minutes. Every run uses words you have not seen before, while they last.</p>`,
  finding: {
    summary: `<p>In 1978 Norman Slamecka and Peter Graf had people study pairs of words linked by a rule, such as association, category, opposites, synonyms or rhymes. Some pairs were simply read, for example "rapid – fast", while for others people produced the second word themselves from the first word, the rule and its first letter, as in "rapid – f___".</p>
      <p>In a later test, words people had generated were remembered reliably better than words they had read. Slamecka and Graf called this the <b>generation effect</b>, and it held across all five rules.</p>
      <p>The finding helped launch a wider idea: memory depends on what you do with information, and effortful, active processing leaves a stronger trace than passive exposure. It is one reason why testing yourself, or explaining an idea in your own words, beats rereading.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The generation effect is well established. A meta-analysis by Sharon Bertsch and colleagues (2007), covering 445 effect sizes from 86 studies, found an average effect of d = 0.40, a moderate advantage. It was larger when the same people both read and generated (d = 0.50, as in your run) than when different groups did one or the other (0.28), and larger again when the test came more than a day later.</p>
      <p>A second meta-analysis by Matthew McCurdy and colleagues (2020) put the average benefit at roughly 10 percentage points of memory performance, and found it grew when people had more freedom in what they generated. The effect is smaller or absent in some conditions, for example with unfamiliar material or when generating fails, which is part of why its explanation is still debated.</p>`,
  },
  sources: [
    { text: 'Slamecka, N. J., & Graf, P. (1978). The generation effect: Delineation of a phenomenon. Journal of Experimental Psychology: Human Learning and Memory, 4(6), 592–604.', url: 'https://doi.org/10.1037/0278-7393.4.6.592' },
    { text: 'Bertsch, S., Pesta, B. J., Wiscott, R., & McDaniel, M. A. (2007). The generation effect: A meta-analytic review. Memory & Cognition, 35(2), 201–210.', url: 'https://doi.org/10.3758/BF03193441' },
    { text: 'McCurdy, M. P., Viechtbauer, W., Sklenar, A. M., Frankenstein, A. N., & Leshikar, E. D. (2020). Theories of the generation effect and the impact of generation constraint: A meta-analytic review. Psychonomic Bulletin & Review, 27, 1139–1165.', url: 'https://doi.org/10.3758/s13423-020-01762-3' },
  ],
  metric: {
    key: 'advantage', label: 'Generation advantage', short: 'Generation', unit: 'points better recognition for words you produced', better: null,
    fmt: (v) => `${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))} pts`, axisFmt: (v) => `${Math.round(v * 100)}`, ref: 0,
    note: 'Your recognition score for words you worked out, minus the score for words you read, counting a confident yes as a full point and an unsure yes as half. With 12 words of each kind, one word is worth about 8 points, so expect it to jump around.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g font-family="Outfit" fill="currentColor"><text x="60" y="60" font-size="24">hot</text><text x="60" y="104" font-size="24" font-weight="600" opacity=".55">cold</text><text x="190" y="60" font-size="24">rapid</text><text x="190" y="104" font-size="24" font-weight="600" letter-spacing="3">f _ _ _</text></g><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".4"><line x1="60" y1="74" x2="96" y2="74"/><line x1="190" y1="74" x2="226" y2="74"/></g><rect x="176" y="22" width="120" height="104" rx="12" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,

  async run(api) {
    const { study, foils } = choosePairs(new Set(api.used()));
    api.markUsed([...study, ...foils].map((p) => p.k));
    await api.screen({
      eyebrow: 'Practice', title: 'Two to try',
      body: '<p>When the second word is shown, type it. When you only get a clue, work the word out and type it. You get two tries, then the answer.</p>',
      button: 'Start practice',
    });
    const prac = [
      { k: 'p1', cue: 'up', target: 'down', rule: 'opp', show: 1, cond: 'read' },
      { k: 'p2', cue: 'cat', target: 'mat', rule: 'rhy', show: 1, cond: 'gen' },
    ];
    await studyPhase(api, prac, { p0: 0, p1: 0.04, practice: true });
    await api.screen({ eyebrow: 'Study', title: '24 pairs', body: '<p>Now the real list. Take each pair at your own pace, and try to remember the second words.</p>', button: 'Start' });
    const studied = await studyPhase(api, study, { p0: 0.04, p1: 0.6 });

    await api.screen({
      eyebrow: 'Memory test', title: 'Seen it, or new?',
      body: '<p>You will see single words, one at a time. Some were second words in the pairs you just studied; others are new.</p><p>For each one, say whether you saw it, and how sure you are.</p>',
      button: 'Start the test',
    });
    const items = shuffle([...study.map((p) => ({ w: p.target, k: p.k, cond: p.cond, rule: p.rule })), ...foils.map((p) => ({ w: p.target, k: p.k, cond: 'new', rule: p.rule }))]);
    const word = h('div', { style: 'font-size:44px;font-weight:500;color:var(--ink);text-align:center' }, '');
    const counter = h('div', { style: 'font-size:13px;color:var(--faint);text-align:center' }, '');
    const resp = h('div', { class: 'opt-list' },
      h('button', { type: 'button', class: 'opt', 'data-v': '2', style: 'text-align:center' }, 'Seen it, sure'),
      h('button', { type: 'button', class: 'opt', 'data-v': '1', style: 'text-align:center' }, 'Seen it, I think'),
      h('button', { type: 'button', class: 'opt', 'data-v': '0', style: 'text-align:center' }, 'New'));
    api.show(h('div', { class: 'screen', style: 'animation:none' }, h('div', { class: 'eyebrow teal' }, 'Seen it, or new?'), h('div', { class: 'arena', style: 'min-height:180px' }, word), counter, h('div', { class: 'foot' }, resp)));
    const test = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      word.textContent = '';
      await api.wait(250);
      word.textContent = it.w;
      counter.textContent = `${i + 1} of ${items.length}`;
      const t0 = await api.frame();
      const { v, rt } = await api.respond(resp, { t0, keys: { 1: '2', 2: '1', 3: '0' } });
      test.push({ k: it.k, cond: it.cond, rule: it.rule, r: +v, rt: Math.round(rt) });
      api.progress(0.6 + ((i + 1) / items.length) * 0.4);
    }
    const genOk = Object.fromEntries(studied.map((s) => [s.k, s.ok]));
    const sc = (rows) => (rows.length ? mean(rows.map((t) => t.r / 2)) : NaN);
    const hit = (rows) => (rows.length ? rows.filter((t) => t.r > 0).length / rows.length : NaN);
    const sure = (rows) => (rows.length ? rows.filter((t) => t.r === 2).length / rows.length : NaN);
    const G = test.filter((t) => t.cond === 'gen'), R = test.filter((t) => t.cond === 'read'), N = test.filter((t) => t.cond === 'new');
    const Gok = G.filter((t) => genOk[t.k]);
    return {
      metrics: { advantage: sc(G) - sc(R) },
      data: {
        scoreG: sc(G), scoreR: sc(R), scoreN: sc(N),
        hitG: hit(G), hitR: hit(R), fa: hit(N), sureG: sure(G), sureR: sure(R), sureFa: sure(N),
        scoreGok: sc(Gok), nGok: Gok.length, nG: G.length, nR: R.length, nN: N.length,
        genFailed: studied.filter((s) => s.cond === 'gen' && !s.ok).length,
        secsG: mean(studied.filter((s) => s.cond === 'gen').map((s) => s.secs)), secsR: mean(studied.filter((s) => s.cond === 'read').map((s) => s.secs)),
        study: studied.map((s) => [s.k, s.cond[0], s.ok ? 1 : 0]), test: test.map((t) => [t.k, t.cond[0], t.r]),
      },
    };
  },

  report(run, runs) {
    const d = run.data, adv = run.metrics.advantage;
    const pts = Math.round((adv || 0) * 100);
    const figure = bars({
      items: [
        { label: 'Worked out', value: d.hitG, color: C.teal, sub: `${pctTxt(d.sureG)} sure` },
        { label: 'Read', value: d.hitR, color: C.tealM, sub: `${pctTxt(d.sureR)} sure` },
        { label: 'New words', value: d.fa, color: '#CBD3CF', sub: `${pctTxt(d.sureFa)} sure` },
      ],
      fmt: (v) => pctTxt(v), max: 1, aria: `Said seen: worked-out words ${pctTxt(d.hitG)}, read words ${pctTxt(d.hitR)}, new words ${pctTxt(d.fa)}`,
    });
    const ceiling = d.hitG >= 0.95 && d.hitR >= 0.95;
    const verdict = pts >= 15 ? `You recognised the words you worked out clearly better than the ones you read (a score of ${pctTxt(d.scoreG)} against ${pctTxt(d.scoreR)}). Producing a word yourself made it stick, as Slamecka and Graf found.`
      : pts >= 5 ? `Words you worked out came out a little ahead of words you read (${pctTxt(d.scoreG)} against ${pctTxt(d.scoreR)}): the generation effect, on a small scale.`
      : pts > -5 ? `Worked-out and read words came out about level (${pctTxt(d.scoreG)} against ${pctTxt(d.scoreR)}).${ceiling ? ' You recognised nearly everything, so the test may simply have been too easy to show a difference; recognition of 24 words is often near the ceiling.' : ' The effect is moderate on average, and with 12 words of each kind, chance can easily hide it.'}`
      : `You recognised the read words better than the worked-out ones (${pctTxt(d.scoreR)} against ${pctTxt(d.scoreG)}). That goes against the usual pattern; with 12 words each it may be chance, and typing every word yourself, as here, makes reading a little more active than simply looking.`;
    const failTxt = d.genFailed ? ` You could not work out ${d.genFailed} of the ${d.nG} clued words; failed generations usually help memory less.` : '';
    const prev = runs.filter((r) => r !== run && !r.practice && Number.isFinite(r.metrics?.advantage));
    return {
      headline: `<div class="headline-num">${pts >= 0 ? '+' : '−'}${Math.abs(pts)}<small>points for the words you worked out</small></div>`,
      figure: `${figure}<div class="legend"><span>How often you said "seen". A good memory scores high on the first two bars and low on the last.</span></div>`,
      verdict: verdict + failTxt,
      kv: [
        ['Score for worked-out words', pctTxt(d.scoreG)],
        ['Score for read words', pctTxt(d.scoreR)],
        ['New words you thought you had seen', `${Math.round(d.fa * d.nN)} of ${d.nN}`],
        ['Average time per pair, worked out and read', `${(d.secsG || 0).toFixed(1)} s and ${(d.secsR || 0).toFixed(1)} s`],
        ...(prev.length ? [['Your average advantage before', `${Math.round(mean(prev.map((r) => r.metrics.advantage)) * 100)} points`]] : []),
      ],
      note: 'Scores count "seen it, sure" as a full point and "seen it, I think" as half. Worked-out words also took longer to study, which may add to the difference. You typed every word in both conditions, so the difference here comes from having to produce the word, not from writing it.',
      showed: ceiling && Math.abs(pts) < 5 ? null : pts >= 5,
      summary: `${pts >= 0 ? '+' : '−'}${Math.abs(pts)} points for words you worked out`,
    };
  },
};
