import { h, trialLayout } from '../kit.js';
import { shuffle } from '../stats.js';
import { bars, C } from '../charts.js';

// Associate lists in the style of Deese (1959), Roediger & McDermott (1995) and the Stadler et al. (1999)
// norms: each list holds the strongest associates of a critical word that is never shown.
const LISTS = {
  sleep: ['bed', 'rest', 'awake', 'tired', 'dream', 'wake', 'snooze', 'blanket', 'doze', 'slumber', 'snore', 'nap'],
  chair: ['table', 'sit', 'legs', 'seat', 'couch', 'desk', 'recliner', 'sofa', 'wood', 'cushion', 'swivel', 'stool'],
  doctor: ['nurse', 'sick', 'lawyer', 'medicine', 'health', 'hospital', 'dentist', 'physician', 'ill', 'patient', 'office', 'stethoscope'],
  mountain: ['hill', 'valley', 'climb', 'summit', 'top', 'molehill', 'peak', 'plain', 'glacier', 'goat', 'bike', 'climber'],
  needle: ['thread', 'pin', 'eye', 'sewing', 'sharp', 'point', 'prick', 'thimble', 'haystack', 'thorn', 'hurt', 'injection'],
  sweet: ['sour', 'candy', 'sugar', 'bitter', 'good', 'taste', 'tooth', 'nice', 'honey', 'soda', 'chocolate', 'heart'],
  window: ['door', 'glass', 'pane', 'shade', 'ledge', 'sill', 'house', 'open', 'curtain', 'frame', 'view', 'breeze'],
  cold: ['hot', 'snow', 'warm', 'winter', 'ice', 'wet', 'frigid', 'chilly', 'heat', 'weather', 'freeze', 'air'],
  river: ['water', 'stream', 'lake', 'boat', 'tide', 'swim', 'flow', 'run', 'barge', 'creek', 'brook', 'fish'],
  music: ['note', 'sound', 'piano', 'sing', 'radio', 'band', 'melody', 'horn', 'concert', 'instrument', 'symphony', 'jazz'],
  soft: ['hard', 'light', 'pillow', 'plush', 'loud', 'cotton', 'fur', 'touch', 'fluffy', 'feather', 'furry', 'downy'],
  bread: ['butter', 'food', 'eat', 'sandwich', 'rye', 'jam', 'milk', 'flour', 'jelly', 'dough', 'crust', 'slice'],
  smoke: ['cigarette', 'puff', 'blaze', 'billows', 'pollution', 'ashes', 'cigar', 'chimney', 'fire', 'tobacco', 'stink', 'pipe'],
  spider: ['web', 'insect', 'bug', 'fright', 'fly', 'arachnid', 'crawl', 'tarantula', 'poison', 'bite', 'creepy', 'animal'],
  fruit: ['apple', 'vegetable', 'orange', 'kiwi', 'citrus', 'ripe', 'pear', 'banana', 'berry', 'cherry', 'basket', 'juice'],
  thief: ['steal', 'robber', 'crook', 'burglar', 'money', 'cop', 'bad', 'rob', 'jail', 'gun', 'villain', 'crime'],
};
const TEST_POS = [0, 7, 9]; // positions tested, as in Roediger & McDermott's Experiment 2 (1st, 8th, 10th)
const SHOW_MS = 1000, GAP_MS = 200;

/** Lists whose words and critical words don't collide with each other. */
function compatible(keys) {
  const seen = new Set();
  for (const k of keys) for (const w of [k, ...LISTS[k]]) { if (seen.has(w)) return false; seen.add(w); }
  return true;
}

function choose(used) {
  let fresh = Object.keys(LISTS).filter((k) => !used.has(k));
  if (fresh.length < 6) fresh = Object.keys(LISTS); // all lists seen: start over
  for (let attempt = 0; attempt < 100; attempt++) {
    const out = [];
    for (const k of shuffle(fresh)) if (out.length < 6 && compatible([...out, k])) out.push(k);
    if (out.length === 6) return { studied: out.slice(0, 4), control: out.slice(4) }; // two unseen lists supply controls
  }
  return { studied: ['sleep', 'chair', 'needle', 'mountain'], control: ['bread', 'spider'] };
}

async function present(api, keys) {
  const word = h('div', { class: 'stim-word', style: 'font-weight:400;font-size:42px;color:var(--ink)' }, '');
  const label = h('div', { class: 'eyebrow' }, '');
  api.show(h('div', { class: 'screen', style: 'align-items:center;justify-content:center;text-align:center;animation:none' }, label, h('div', { class: 'arena' }, word)));
  for (let l = 0; l < keys.length; l++) {
    label.textContent = `List ${l + 1} of ${keys.length}`;
    word.textContent = '';
    await api.wait(1500);
    for (const w of LISTS[keys[l]]) {
      word.textContent = w;
      await api.wait(SHOW_MS);
      word.textContent = '';
      await api.wait(GAP_MS);
    }
    api.progress(0.05 + ((l + 1) / keys.length) * 0.4);
  }
}

export default {
  id: 'drm',
  title: 'False memories (DRM)',
  cover: 'Word lists',
  category: 'memory',
  minutes: 3,
  blind: true,
  oneShot: false,
  hook: 'Four short lists of words, then a quick memory check.',
  intro: `<p>You will see four short lists of words, one word at a time. Try to remember <b>as many as you can</b>.</p>
    <p>Afterwards there is a memory test: for each word, say whether it was in the lists or not.</p>
    <p style="font-size:14px;color:var(--mute)">About three minutes. Find a quiet moment and give it your full attention.</p>`,
  finding: {
    summary: `<p>In 1959 James Deese noticed that after hearing certain word lists, people often "recalled" a word that had never been said. Henry Roediger and Kathleen McDermott revived the idea in 1995. Each list held the strongest associates of one missing word: bed, rest, awake, tired, dream and so on, but never <b>sleep</b>.</p>
      <p>The results were remarkable. In their first experiment people wrote down the missing word in 40% of their recalls, and in a later recognition test they called it "old" <b>84%</b> of the time, almost as often as words they had really seen (86%), while unrelated new words were called old only 2% of the time. In a second experiment many people said they could <b>remember</b> the missing word being presented, with the same vivid sense of detail as real words.</p>
      <p>That is what you just did. In each of your lists, one word was missing on purpose. The study is now the standard way to create false memories in the lab, and it shows that remembering is reconstruction from meaning, not playback.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The DRM illusion is one of the most robust effects in memory research. David Gallo's 2010 review of 15 years of studies describes it appearing across ages, languages, testing methods, and even when people are warned about the trick in advance, though warnings reduce it.</p>
      <p>Its size depends on the list. In norms for 36 lists, Michael Stadler, Roediger and McDermott found false recognition ranging from 84% for WINDOW down to 27% for KING, with an average of 66%. What the effect means for real life, such as eyewitness memory, is debated, since these are memories of words built from meaning, not of events.</p>`,
  },
  sources: [
    { text: 'Deese, J. (1959). On the prediction of occurrence of particular verbal intrusions in immediate recall. Journal of Experimental Psychology, 58(1), 17–22.', url: 'https://doi.org/10.1037/h0046671' },
    { text: 'Roediger, H. L., & McDermott, K. B. (1995). Creating false memories: Remembering words not presented in lists. Journal of Experimental Psychology: Learning, Memory, and Cognition, 21(4), 803–814.', url: 'https://doi.org/10.1037/0278-7393.21.4.803' },
    { text: 'Stadler, M. A., Roediger, H. L., & McDermott, K. B. (1999). Norms for word lists that create false memories. Memory & Cognition, 27(3), 494–500.', url: 'https://doi.org/10.3758/BF03211543' },
    { text: 'Gallo, D. A. (2010). False memories and fantastic beliefs: 15 years of the DRM illusion. Memory & Cognition, 38(7), 833–848.', url: 'https://doi.org/10.3758/MC.38.7.833' },
  ],
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g font-family="Outfit" font-size="15" fill="currentColor" text-anchor="middle"><text x="70" y="38" opacity=".55">bed</text><text x="132" y="28" opacity=".55">rest</text><text x="208" y="36" opacity=".55">dream</text><text x="262" y="56" opacity=".55">tired</text><text x="58" y="92" opacity=".55">pillow</text><text x="262" y="112" opacity=".55">doze</text><text x="96" y="130" opacity=".55">yawn</text><text x="208" y="134" opacity=".55">night</text></g><rect x="118" y="60" width="86" height="34" rx="9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 4"/><text x="161" y="83" font-family="Outfit" font-size="17" font-weight="600" fill="currentColor" text-anchor="middle">?</text></svg>`,

  async run(api) {
    const prior = (api.history || []).length > 0;
    if (prior) await api.screen({ eyebrow: 'Again', title: 'New lists this time', body: '<p>This one works best the first time, when you don\'t know what it tests. You will get lists you have not seen, so you can find out whether knowing the trick protects you.</p>', button: 'Start' });
    const { studied, control } = choose(new Set(api.used()));
    api.markUsed(studied);
    await present(api, studied);

    // Recognition test: studied words, the critical lures, unstudied lures and unrelated words.
    const items = [];
    for (const k of studied) {
      TEST_POS.forEach((p) => items.push({ w: LISTS[k][p], type: 'studied', list: k }));
      items.push({ w: k, type: 'lure', list: k });
    }
    for (const k of control) {
      items.push({ w: k, type: 'ctrl', list: k });
      [0, 3, 7, 9].forEach((p) => items.push({ w: LISTS[k][p], type: 'new', list: k }));
    }
    const test = shuffle(items);
    await api.screen({
      eyebrow: 'Memory test', title: 'Was it in the lists?',
      body: `<p>You will see ${test.length} words. Some were in the lists and some were not. For each one, tap <b>Old</b> if it was in the lists or <b>New</b> if it was not.</p>
        <p>When you say Old, you'll be asked one more thing: do you <b>remember</b> it appearing, with some detail such as what came before it or a thought you had, or do you just <b>know</b> it was there without recalling the moment?</p>`,
      button: 'Start the test',
    });
    const layout = trialLayout({ buttons: [{ v: 'old', label: 'Old' }, { v: 'new', label: 'New' }], tall: true });
    api.show(layout.root);
    const out = [];
    for (let i = 0; i < test.length; i++) {
      const t = test[i];
      api.progress(0.47 + (i / test.length) * 0.53);
      layout.fb.textContent = '';
      layout.arena.replaceChildren(h('div', { class: 'stim-word', style: 'font-weight:400;font-size:40px' }, t.w));
      const t0 = await api.frame();
      const { v, rt } = await api.respond(layout.resp, { t0, keys: { o: 'old', n: 'new', f: 'old', j: 'new' } });
      let rk = null;
      if (v === 'old') {
        const btns = layout.resp.querySelectorAll('button');
        btns[0].textContent = 'Remember'; btns[0].dataset.v = 'r';
        btns[1].textContent = 'Just know'; btns[1].dataset.v = 'k';
        layout.fb.className = 'feedback'; layout.fb.textContent = 'Do you remember it appearing, or just know?';
        rk = (await api.respond(layout.resp, { keys: { r: 'r', k: 'k' } })).v;
        btns[0].textContent = 'Old'; btns[0].dataset.v = 'old';
        btns[1].textContent = 'New'; btns[1].dataset.v = 'new';
      }
      out.push({ w: t.w, type: t.type, old: v === 'old' ? 1 : 0, rk, rt: Math.round(rt) });
      layout.arena.replaceChildren();
      await api.wait(220);
    }
    api.progress(1);
    const rate = (type) => { const a = out.filter((t) => t.type === type); return a.length ? a.filter((t) => t.old).length / a.length : 0; };
    const lures = out.filter((t) => t.type === 'lure');
    return {
      metrics: { lureRate: rate('lure'), hitRate: rate('studied') },
      data: {
        hit: rate('studied'), lure: rate('lure'), ctrl: rate('ctrl'), fa: rate('new'),
        lureOld: lures.filter((t) => t.old).map((t) => t.w), lureRemember: lures.filter((t) => t.rk === 'r').length,
        hitRemember: out.filter((t) => t.type === 'studied' && t.rk === 'r').length, hits: out.filter((t) => t.type === 'studied' && t.old).length, nStudied: out.filter((t) => t.type === 'studied').length,
        studied, control, nLure: lures.length,
      },
      cond: prior ? 'knew the trick' : 'first time',
    };
  },

  report(run) {
    const d = run.data;
    const nLures = d.nLure || 4, nOld = d.lureOld.length;
    const pc = (v) => `${Math.round(v * 100)}%`;
    const figure = bars({
      items: [
        { label: 'Studied', value: d.hit * 100, color: C.teal, sub: '1995: 86%' },
        { label: 'Missing word', value: d.lure * 100, color: C.red, sub: '1995: 84%' },
        { label: 'Unrelated', value: d.fa * 100, color: '#CBD3CF', sub: '1995: 2%' },
      ],
      fmt: (v) => `${Math.round(v)}%`, max: 100, h: 200,
      aria: `Called old: studied words ${pc(d.hit)}, missing critical words ${pc(d.lure)}, unrelated new words ${pc(d.fa)}`,
    });
    const showed = nOld >= 2 && d.lure > d.fa;
    const words = d.lureOld.map((w) => w.toUpperCase());
    const list = words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0];
    const verdict = nOld === nLures ? `You "recognised" all ${nLures} missing words: ${list}. None of them was ever shown. Your memory filled in the theme of each list, just as it did for most of Roediger and McDermott's volunteers.`
      : nOld >= 2 ? `You "recognised" ${nOld} of the ${nLures} missing words (${list}), though none was ever shown. Like most people, your memory stored the gist of each list and later mistook the theme for something you had seen.`
      : nOld === 1 ? `You fell for one of the ${nLures} missing words (${list}), which was never shown. That is fewer than most people: in the original study the missing words were called old 84% of the time.`
      : `You correctly rejected all ${nLures} missing words. That is unusual: most people fall for at least two. Careful attention to each word's spelling and sound, rather than its meaning, can protect against the illusion.`;
    const rem = nOld ? ` For ${d.lureRemember} of them you said you could remember the word appearing, not just that you knew it was there.` : '';
    return {
      headline: `<div class="headline-num">${nOld} of ${nLures}<small>never-shown words "recognised"</small></div>`,
      figure: `${figure}<div class="legend"><span>Share of words you called Old. Grey labels are Roediger and McDermott's Experiment 1.</span></div>`,
      verdict: `${verdict}${rem}`,
      kv: [
        ['Missing words in your lists', d.studied.map((k) => k.toUpperCase()).join(', ')],
        ['Studied words called old', `${d.hits} of ${d.nStudied}`],
        ['Missing words from unseen lists', `${pc(d.ctrl)} called old`],
        ['Unrelated words called old', pc(d.fa)],
      ],
      note: run.cond === 'knew the trick'
        ? 'You knew what this tested before you started, so your result shows how far knowing the trick protects you. In studies with warnings, false recognition drops but usually does not disappear.'
        : 'With four missing words, each one moves your score by 25 points, so treat it as a rough reading. The missing words from lists you never saw act as a check on simple guessing.',
      showed,
      summary: `${nOld} of ${nLures} never-shown words recognised`,
    };
  },
};
