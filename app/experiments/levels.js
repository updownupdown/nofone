import { h, trialLayout } from '../kit.js';
import { mean, shuffle } from '../stats.js';
import { bars, C } from '../charts.js';

// Everyday personality words, flattering, unflattering and neutral.
const POOL = `honest kind cheerful generous patient brave loyal calm curious friendly gentle humble witty sincere polite
modest reliable thoughtful warm clever careful creative tidy playful sensible helpful punctual tolerant grateful hopeful
forgiving diligent charming sociable confident decisive fair trusting practical imaginative ambitious energetic relaxed
considerate devoted frank wise cooperative cautious lazy rude greedy selfish stubborn moody jealous vain bossy timid
clumsy careless grumpy impatient arrogant sloppy nosy cruel boastful cowardly dishonest forgetful gloomy hostile petty
reckless sarcastic spiteful tactless touchy fussy sulky cynical rigid gullible nervous anxious bitter aloof restless
naive insecure irritable messy noisy pushy sneaky quiet serious talkative dreamy formal casual proud sentimental reserved
bold competitive emotional logical private traditional adventurous spontaneous sensitive strict shy lively stern earnest
quirky mellow picky`.split(/\s+/).filter(Boolean);

const QUESTIONS = {
  case: 'Is it in capital letters?',
  meaning: 'Does it mean something positive?',
  self: 'Does it describe you?',
};
const PER = 10;

export default {
  id: 'levels',
  title: 'Levels of processing',
  cover: 'Quick questions about words',
  category: 'memory',
  minutes: 3,
  blind: true,
  oneShot: false,
  hook: 'Thirty quick yes-or-no questions about words.',
  intro: `<p>You will see a question, then a word. Answer the question about that word with <b>Yes</b> or <b>No</b>.</p>
    <p>There are three kinds of question: whether the word is in capital letters, whether it means something positive, and whether it describes you. Go with your first answer; there are no right or wrong answers about yourself.</p>
    <p style="font-size:14px;color:var(--mute)">Thirty words, about a minute and a half, then one short follow-up task.</p>`,
  finding: {
    summary: `<p>In 1972 Fergus Craik and Robert Lockhart proposed that how well we remember something depends less on trying to remember it than on <b>how deeply we process it</b>: attending to what a word looks like is shallow, to how it sounds is deeper, and to what it means deeper still.</p>
      <p>In 1975 Craik and Endel Tulving tested this in ten experiments. People answered quick questions about words, such as "Is the word in capital letters?", "Does it rhyme with weight?" or "Would it fit the sentence…?", with no warning of a memory test. In a surprise test, words processed for their appearance were picked out far less often than words processed for their meaning: in one experiment roughly 15% against about 80%.</p>
      <p>Two years later Timothy Rogers, Nicholas Kuiper and Ward Kirker added a question, "Does it describe you?", and found that words judged against oneself were remembered better still, about twice as well as words judged for meaning. That is the <b>self-reference effect</b>, and you just did both experiments: the follow-up was a surprise memory test.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The advantage of meaning over appearance is one of the most dependable results in memory research. Its theory has been criticised, since "depth" is hard to measure independently of memory itself, and later work on transfer-appropriate processing showed that shallow processing wins when the test itself is about sound or appearance.</p>
      <p>The self-reference effect is also robust. Cynthia Symons and Blair Johnson's 1997 meta-analysis of 129 studies found that relating words to yourself reliably beats ordinary meaning-based processing, though the edge shrinks when the comparison is thinking about a close friend or family member, which suggests part of it comes from rich, well-organised knowledge rather than the self as such.</p>`,
  },
  sources: [
    { text: 'Craik, F. I. M., & Lockhart, R. S. (1972). Levels of processing: A framework for memory research. Journal of Verbal Learning and Verbal Behavior, 11(6), 671–684.', url: 'https://doi.org/10.1016/S0022-5371(72)80001-X' },
    { text: 'Craik, F. I. M., & Tulving, E. (1975). Depth of processing and the retention of words in episodic memory. Journal of Experimental Psychology: General, 104(3), 268–294.', url: 'https://doi.org/10.1037/0096-3445.104.3.268' },
    { text: 'Rogers, T. B., Kuiper, N. A., & Kirker, W. S. (1977). Self-reference and the encoding of personal information. Journal of Personality and Social Psychology, 35(9), 677–688.', url: 'https://doi.org/10.1037/0022-3514.35.9.677' },
    { text: 'Symons, C. S., & Johnson, B. T. (1997). The self-reference effect in memory: A meta-analysis. Psychological Bulletin, 121(3), 371–394.', url: 'https://doi.org/10.1037/0033-2909.121.3.371' },
  ],
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g font-family="Outfit" fill="currentColor"><text x="40" y="44" font-size="20" letter-spacing=".12em" opacity=".4">CALM</text><text x="40" y="84" font-size="20" opacity=".7">cheerful</text><text x="40" y="124" font-size="20" font-weight="600">curious</text></g><g fill="currentColor"><rect x="190" y="30" width="20" height="18" rx="3" opacity=".4"/><rect x="190" y="70" width="64" height="18" rx="3" opacity=".7"/><rect x="190" y="110" width="96" height="18" rx="3"/></g></svg>`,

  async run(api) {
    const prior = (api.history || []).length > 0;
    let pool = POOL.filter((w) => !api.used().includes(w));
    if (pool.length < PER * 6) pool = POOL; // seen them all: start over
    const words = shuffle(pool).slice(0, PER * 6);
    const studied = words.slice(0, PER * 3), foils = words.slice(PER * 3);
    api.markUsed(words);
    // Ten words per question; half of each set shown in capitals, so the look of a word never gives the question away.
    const kinds = ['case', 'meaning', 'self'];
    const enc = shuffle(studied.map((w, i) => ({ w, kind: kinds[Math.floor(i / PER)], upper: i % 2 === 0 })));

    if (prior) await api.screen({ eyebrow: 'Again', title: 'New words this time', body: '<p>You know a memory test follows the questions, so this run measures something a little different: how well you remember words when you are trying to. Most people still do worse on the capital-letter words.</p>', button: 'Start' });
    const layout = trialLayout({ buttons: [{ v: 'yes', label: 'Yes' }, { v: 'no', label: 'No' }], tall: true });
    const q = h('div', { style: 'font-size:20px;line-height:1.3;text-align:center;min-height:52px;color:var(--ink2)' }, '');
    layout.root.insertBefore(q, layout.arena);
    api.show(layout.root);
    const encOut = [];
    for (let i = 0; i < enc.length; i++) {
      const t = enc[i];
      api.progress((i / enc.length) * 0.45);
      layout.arena.replaceChildren();
      q.textContent = QUESTIONS[t.kind];
      await api.wait(900);
      layout.arena.replaceChildren(h('div', { class: 'stim-word', style: 'font-weight:500;font-size:40px;letter-spacing:.03em' }, t.upper ? t.w.toUpperCase() : t.w));
      const t0 = await api.frame();
      const { v, rt } = await api.respond(layout.resp, { t0, timeout: 8000, keys: { y: 'yes', n: 'no', f: 'yes', j: 'no' } });
      encOut.push({ w: t.w, kind: t.kind, upper: t.upper, v, rt: Math.round(rt) });
      q.textContent = '';
      layout.arena.replaceChildren();
      await api.wait(300);
    }

    await api.screen({
      eyebrow: prior ? 'Memory test' : 'One more thing',
      title: prior ? 'Which words did you see?' : 'A surprise memory test',
      body: `<p>${prior ? '' : 'You were not told about this part on purpose. '}You will see 60 words, one at a time. Half were in the questions you just answered; half are new. Tap <b>Old</b> for words you saw and <b>New</b> for words you didn't.</p><p>Capital letters don't matter: all the words are shown in small letters now.</p>`,
      button: 'Start',
    });
    const test = shuffle([...studied.map((w) => ({ w, old: true })), ...foils.map((w) => ({ w, old: false }))]);
    const tl = trialLayout({ buttons: [{ v: 'old', label: 'Old' }, { v: 'new', label: 'New' }], tall: true });
    api.show(tl.root);
    const testOut = [];
    for (let i = 0; i < test.length; i++) {
      const t = test[i];
      api.progress(0.45 + (i / test.length) * 0.55);
      tl.arena.replaceChildren(h('div', { class: 'stim-word', style: 'font-weight:400;font-size:38px' }, t.w));
      const t0 = await api.frame();
      const { v, rt } = await api.respond(tl.resp, { t0, keys: { o: 'old', n: 'new', f: 'old', j: 'new' } });
      testOut.push({ w: t.w, old: t.old, said: v === 'old', rt: Math.round(rt) });
      tl.arena.replaceChildren();
      await api.wait(180);
    }
    api.progress(1);

    const saidOld = new Set(testOut.filter((t) => t.said).map((t) => t.w));
    const hit = (kind) => mean(encOut.filter((e) => e.kind === kind).map((e) => (saidOld.has(e.w) ? 1 : 0)));
    const fa = mean(testOut.filter((t) => !t.old).map((t) => (t.said ? 1 : 0)));
    const yesHit = mean(encOut.filter((e) => e.v === 'yes').map((e) => (saidOld.has(e.w) ? 1 : 0)));
    const noHit = mean(encOut.filter((e) => e.v === 'no').map((e) => (saidOld.has(e.w) ? 1 : 0)));
    const h3 = { case: hit('case'), meaning: hit('meaning'), self: hit('self') };
    return {
      metrics: { depth: (h3.meaning + h3.self) / 2 - h3.case, self: h3.self - h3.meaning },
      data: { ...h3, fa, yesHit: isFinite(yesHit) ? yesHit : null, noHit: isFinite(noHit) ? noHit : null, selfYes: encOut.filter((e) => e.kind === 'self' && e.v === 'yes').length, timeouts: encOut.filter((e) => e.v == null).length },
      cond: prior ? 'expected test' : 'surprise test',
    };
  },

  report(run) {
    const d = run.data;
    const pc = (v) => `${Math.round(v * 100)}%`;
    const figure = bars({
      items: [
        { label: 'Capitals?', value: d.case * 100, color: '#CBD3CF', sub: 'appearance' },
        { label: 'Positive?', value: d.meaning * 100, color: C.tealM, sub: 'meaning' },
        { label: 'Describes you?', value: d.self * 100, color: C.teal, sub: 'yourself' },
      ],
      fmt: (v) => `${Math.round(v)}%`, max: 100, h: 200, ref: d.fa * 100,
      aria: `Words recognised: capital-letter question ${pc(d.case)}, meaning question ${pc(d.meaning)}, describes-you question ${pc(d.self)}. New words wrongly called old: ${pc(d.fa)}.`,
    });
    const depth = run.metrics.depth;
    const showed = depth >= 0.15;
    const order = d.case < d.meaning && d.meaning < d.self;
    let verdict = showed
      ? `You recognised ${pc(d.case)} of the words you judged for capital letters, against ${pc(d.meaning)} of those you judged for meaning and ${pc(d.self)} of those you judged against yourself. ${order ? 'That is the full classic ladder: appearance, then meaning, then self.' : 'Thinking about meaning clearly beat thinking about appearance, as Craik and Tulving found.'}`
      : `This time thinking about meaning did not clearly beat thinking about appearance (${pc(d.case)} for capitals, ${pc(d.meaning)} for meaning, ${pc(d.self)} for yourself). With ten words per question, a couple of words either way changes the picture.`;
    if (showed) verdict += d.self > d.meaning ? ` Relating words to yourself gave the best memory of all, the self-reference effect.` : ` Your self-reference advantage did not show this time, which happens: it is smaller than the gap between appearance and meaning.`;
    return {
      headline: `<div class="headline-num">${Math.abs(Math.round(depth * 100))}<small>points ${depth >= 0 ? 'better' : 'worse'} memory for meaning than for looks</small></div>`,
      figure: `${figure}<div class="legend"><span>Share of the words from each question that you recognised. The dashed line is how often you called a new word old (${pc(d.fa)}), a baseline for guessing.</span></div>`,
      verdict,
      kv: [
        ['Recognised after a Yes answer', d.yesHit == null ? '–' : pc(d.yesHit)],
        ['Recognised after a No answer', d.noHit == null ? '–' : pc(d.noHit)],
        ['New words called old', pc(d.fa)],
        ['Words you said describe you', `${d.selfYes} of 10`],
      ],
      note: run.cond === 'expected test'
        ? 'You knew a memory test was coming, so you may have tried to remember every word. That usually narrows the gap but does not close it.'
        : 'Craik and Tulving also found that words answered Yes were remembered better than words answered No, because a Yes ties the word into the question. Compare your two lines above.',
      showed,
      summary: `Recognised ${pc(d.case)} looks, ${pc(d.meaning)} meaning, ${pc(d.self)} self`,
    };
  },
};
