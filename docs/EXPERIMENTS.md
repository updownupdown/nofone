# Writing an experiment

Each experiment is one ES module in `app/experiments/<id>.js` with a default export, registered in `app/catalog.js`. No build step, no dependencies: plain browser JavaScript.

```js
import { h, trialLayout } from '../kit.js';
import { mean, median, cleanRTs, shuffle, fit } from '../stats.js';
import { bars, lineChart, numberLine, scatter, profile, legend, C } from '../charts.js';

export default {
  id: 'stroop',                 // same as the file name
  title: 'The Stroop effect',   // the real name
  cover: 'Colours and words',   // only for blind experiments: neutral title shown before the first run
  category: 'attention',        // perception | attention | memory | judgement | self
  minutes: 2,
  blind: false,                 // true: the finding, replication and real title stay hidden until the first run
  oneShot: false,               // true: only the first run is a fair test; later runs are saved as practice
  hook: 'Name the ink colour, not the word.',   // one line, never a spoiler when blind
  intro: '<p>…</p>',            // HTML instructions shown before Begin. What to do, not what it tests (if blind).
  finding: { summary: '<p>…</p>' },              // HTML: who, when, what they did, what they found, why it matters
  replication: { status: 'replicated', label: 'Replicated', text: '<p>…</p>' },
  //   status: replicated | mixed | failed | measure   label: optional short override of the badge text
  sources: [{ text: 'Stroop, J. R. (1935). Studies of interference in serial verbal reactions. Journal of Experimental Psychology, 18(6), 643–662.', url: 'https://doi.org/10.1037/h0054651' }],
  metric: {                     // optional: one number to track over time on the Trends page
    key: 'interference', label: 'Stroop interference', short: 'Stroop', unit: 'ms, lower is better',
    better: 'down',             // up | down | null
    fmt: (v) => `${Math.round(v)} ms`,
    band: [50, 150],            // typical adult range, drawn as a pale band (omit if unknown)
    note: 'Plain-language note shown on Trends: what the number means and what changes it.',
  },
  extra: { title: 'Try this', html: '<p>…</p>' },  // optional extra section on the page
  due(runs) { return null },    // optional: a reason string if a repeat is due (e.g. the other condition)
  art: '<svg viewBox="0 0 320 150">…</svg>',       // optional picture for the Today card, stroke="currentColor"

  async run(api) { /* … */ return { metrics: { interference: 92 }, data: { /* raw trials, compact */ }, cond: 'high anchor' } },

  report(run, runs) {
    // run: { metrics, data, cond, t, practice }  runs: every run, oldest first, including this one
    return {
      headline: '<div class="headline-num">92<small>ms slower</small></div>',  // HTML
      figure: bars({ … }),     // SVG string from charts.js (optional)
      verdict: 'Plain sentence on what your result means, compared with the original.',
      kv: [['Matching words', '612 ms'], ['Clashing words', '704 ms']],     // optional
      note: 'Optional caveat in a grey callout (HTML).',
      showed: true,            // did the classic effect show in you? true | false | null (null for measures)
      summary: 'Short one-line summary for lists, e.g. "92 ms slower on clashing words"',
    };
  },
};
```

## The run API

`run(api)` drives the whole procedure inside a full-screen stage. Every helper rejects if the person leaves, so just `await` them.

- `api.screen({ eyebrow, title, body, figure, button, secondary, hint })` → `'primary' | 'secondary'`
- `api.choose({ title, body, figure, options: ['A', { label, value, sub }], columns })` → value
- `api.scale({ title, body, n: 7, low, high })` → 1..n
- `api.slider({ title, body, min, max, step, value, format, label, button })` → number
- `api.input({ title, body, type: 'text' | 'number', placeholder, label, suffix, validate })` → string or number
- `api.show(nodeOrHtml)` replaces the stage content (use `trialLayout` for timed trials)
- `api.frame()` → resolves just after paint with `performance.now()`: use it as the stimulus onset
- `api.respond(container, { t0, timeout, keys: { f: 'left', j: 'right' } })` → `{ v, rt }` from pointerdown on any `[data-v]` element; `v` is `null` on timeout
- `api.tap(el)` → resolves when that element is clicked
- `api.wait(ms)`, `api.countdown(label)`, `api.progress(0..1)`, `api.toast(text)`
- `api.history` previous runs of this experiment; `api.used()` / `api.markUsed(keys)` remember items already shown (questions, lists) so repeats stay fresh
- `api.prefs.get(key, default)` / `api.prefs.set(key, value)` per-experiment settings

`trialLayout({ buttons: [{ v, label, style }], tall, top })` returns `{ root, arena, fb, resp }`: show `root`, draw the stimulus into `arena`, write feedback into `fb`, and pass `resp` (or `root`) to `api.respond`.

## Standards

- Accuracy first. Describe each original study, its numbers and its replication record as the literature does; name the large replications (Many Labs, Registered Replication Reports) where they exist. Cite real sources with DOIs. When unsure of a figure, leave it out rather than guess.
- Keep runs short (the `minutes` field should be honest) and phone-first: big buttons, portrait layout, no hover, no keyboard required (keys are a bonus).
- Use the app palette and classes (`styles.css`); stimuli colours that must be told apart differ in lightness too.
- Tell the person plainly how their result compares with the original volunteers, and that one person's result is noisy.
- No copyrighted stimuli (song lyrics, cartoons, poems). Words, shapes and generated SVG only.
