import { mean, shuffle } from '../stats.js';
import { C } from '../charts.js';
import { adjust, explore, svgLabel, deg1, greyHex } from './ebbinghaus.js';

// A wall of dark and light tiles seen through a round window (so no frame edge gives away the level).
// T: tile size, M: mortar width, P: row pitch.
const T = 26, M = 2.6, P = T + M;
const DARK = '#1E2322', LIGHT = '#F4F6F5', GREY = greyHex(50);
const MORTAR = { grey: GREY, black: DARK, white: LIGHT };

/**
 * The wall as SVG. shift(k) gives row k's horizontal offset. skew tilts every row by that many degrees
 * (positive: lines fall to the right). mirror flips the pattern left to right.
 */
function wall({ cx = 165, cy = 152, r = 148, shift, mortar = 'grey', skew = 0, mirror = false, rulers = false }) {
  const id = `cw${Math.random().toString(36).slice(2, 8)}`;
  let tiles = '';
  const k0 = Math.floor((cy - r - 40) / P), k1 = Math.ceil((cy + r + 40) / P);
  for (let k = k0; k <= k1; k++) {
    const y = k * P + M;
    const off = (((shift(k) % (2 * T)) + 2 * T) % (2 * T)) - 2 * T;
    const base = Math.floor((cx - r - 60) / (2 * T)) * 2 * T;
    for (let x = base + off, j = 0; x < cx + r + 60; x += T, j++) {
      tiles += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${T}" height="${T}" fill="${j % 2 ? LIGHT : DARK}"/>`;
    }
  }
  const m = mirror ? `translate(${2 * cx} 0) scale(-1 1)` : '';
  let guides = '';
  if (rulers) for (let k = k0; k <= k1; k++) { const y = k * P + M / 2; if (y > cy - r && y < cy + r) guides += `<line x1="${cx - r}" x2="${cx + r}" y1="${y.toFixed(2)}" y2="${y.toFixed(2)}" stroke="${C.red}" stroke-width="1" opacity=".85"/>`; }
  return `<defs><clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
    <g clip-path="url(#${id})"><g transform="translate(${cx} ${cy}) skewY(${skew.toFixed(3)}) translate(${-cx} ${-cy})"><rect x="${cx - r - 60}" y="${cy - r - 60}" width="${2 * r + 120}" height="${2 * r + 120}" fill="${MORTAR[mortar]}"/><g transform="${m}">${tiles}</g></g>${guides}</g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.line}" stroke-width="1.5"/>`;
}
// Every row shifted half a tile further right than the one above: all mortar lines tilt the same way.
const stair = (k) => k * (T / 2);
// Rows alternating back and forth: neighbouring mortar lines tilt opposite ways, forming wedges.
const classic = (k) => (k % 2 ? T / 2 : 0);

function buildTrials() {
  // Six with grey mortar (three of the pattern and three of its mirror image), two with dark mortar.
  const list = shuffle([
    { mortar: 'grey', mirror: false }, { mortar: 'grey', mirror: false }, { mortar: 'grey', mirror: false },
    { mortar: 'grey', mirror: true }, { mortar: 'grey', mirror: true }, { mortar: 'grey', mirror: true },
  ]);
  const ctrl = shuffle([{ mortar: 'black', mirror: false }, { mortar: 'black', mirror: true }]);
  list.splice(5, 0, ctrl[1]);
  list.splice(2, 0, ctrl[0]);
  return list.map((t) => ({ ...t, start: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 2) }));
}

const trialSVG = (t, skew) => `<svg viewBox="0 0 330 304" width="100%" role="img" aria-label="A wall of offset dark and light tiles in a round window. Tilt it until the lines between the rows look level.">${wall({ shift: stair, mortar: t.mortar, mirror: t.mirror, skew })}</svg>`;

export default {
  id: 'cafe-wall',
  title: 'The café wall illusion',
  category: 'illusions',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'Rows of tiles with perfectly straight lines between them. They refuse to look straight.',
  intro: `<p>First you will see a tiled wall and can play with it. Then you will tilt a wall, with slider and buttons, until the grey lines between the rows of tiles look <b>perfectly level</b>, eight times.</p>
    <p>The wall is shown through a round window so there is no frame edge to line things up against. Hold your phone level and straight in front of you.</p>
    <p style="font-size:14px;color:var(--mute)">It can help to look at the middle of the window and judge the lines as a whole. There are no numbers to go by.</p>`,
  finding: {
    summary: `<p>In the 1970s Steve Simpson, a member of Richard Gregory's laboratory in Bristol, noticed that the tiled wall of a café at the bottom of St Michael's Hill seemed to slope, although its rows were perfectly horizontal. Gregory and Priscilla Heard studied it in 1979 and named it the <b>café wall illusion</b>. A version of the figure had been published by Hugo Münsterberg in the 1890s.</p>
      <p>Rows of dark and light tiles are staggered, and separated by thin lines of mortar. The mortar lines are straight and parallel but look like wedges. Gregory and Heard found the effect depends on the mortar: it is strongest when its grey lies between the dark and light tiles, and it weakens greatly when the mortar matches the dark or the light tiles. They proposed a process they called border locking, in which neighbouring edges of different brightness pull on each other.</p>
      <p>A later account by Michael Morgan and Bernard Moulden showed that when the image is blurred the way early visual neurons blur it, each mortar line breaks into small slanted pieces, like a twisted cord, and the eye adds those slants up into a tilt.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>The illusion is robust and easy to reproduce. It depends on how thin the mortar is, how the rows are offset, and the size of the tiles relative to the eye's resolution: from very far away, or in fine print, it fades.</p>
      <p>The direction of the tilt follows rules worked out in detail by Akiyoshi Kitaoka, Baingio Pinna and Gavin Brelstaff in 2004, based on the contrast between each tile and the mortar beside it. Which neural stage is responsible is still argued about, but the filtering account explains a great deal of it.</p>`,
  },
  sources: [
    { text: 'Gregory, R. L., & Heard, P. (1979). Border locking and the Café Wall illusion. Perception, 8(4), 365–380.', url: 'https://doi.org/10.1068/p080365' },
    { text: 'Morgan, M. J., & Moulden, B. (1986). The Münsterberg figure and twisted cords. Vision Research, 26(11), 1793–1800.', url: 'https://doi.org/10.1016/0042-6989(86)90130-6' },
    { text: 'Kitaoka, A., Pinna, B., & Brelstaff, G. (2004). Contrast polarities determine the direction of Café Wall tilts. Perception, 33(1), 11–20.', url: 'https://doi.org/10.1068/p3346' },
  ],
  metric: {
    key: 'tilt', label: 'Café wall tilt', short: 'Café wall', unit: 'degrees of tilt to cancel', better: null,
    fmt: (v) => deg1(v), axisFmt: (v) => `${(Math.round(v * 2) / 2).toFixed(1)}°`, ref: 0,
    note: 'How far you had to tilt the wall the other way before its grey lines looked level, averaged over the pattern and its mirror image. 0° would mean no illusion.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><defs><clipPath id="cwart"><rect x="20" y="10" width="280" height="130" rx="10"/></clipPath></defs><g clip-path="url(#cwart)"><rect x="0" y="0" width="320" height="150" fill="currentColor" opacity=".45"/><g fill="#1E2322"><rect x="20" y="12" width="28" height="28"/><rect x="76" y="12" width="28" height="28"/><rect x="132" y="12" width="28" height="28"/><rect x="188" y="12" width="28" height="28"/><rect x="244" y="12" width="28" height="28"/><rect x="34" y="43" width="28" height="28"/><rect x="90" y="43" width="28" height="28"/><rect x="146" y="43" width="28" height="28"/><rect x="202" y="43" width="28" height="28"/><rect x="258" y="43" width="28" height="28"/><rect x="20" y="74" width="28" height="28"/><rect x="76" y="74" width="28" height="28"/><rect x="132" y="74" width="28" height="28"/><rect x="188" y="74" width="28" height="28"/><rect x="244" y="74" width="28" height="28"/><rect x="34" y="105" width="28" height="28"/><rect x="90" y="105" width="28" height="28"/><rect x="146" y="105" width="28" height="28"/><rect x="202" y="105" width="28" height="28"/><rect x="258" y="105" width="28" height="28"/></g><g fill="#F4F6F5"><rect x="48" y="12" width="28" height="28"/><rect x="104" y="12" width="28" height="28"/><rect x="160" y="12" width="28" height="28"/><rect x="216" y="12" width="28" height="28"/><rect x="272" y="12" width="28" height="28"/><rect x="6" y="43" width="28" height="28"/><rect x="62" y="43" width="28" height="28"/><rect x="118" y="43" width="28" height="28"/><rect x="174" y="43" width="28" height="28"/><rect x="230" y="43" width="28" height="28"/><rect x="286" y="43" width="28" height="28"/><rect x="48" y="74" width="28" height="28"/><rect x="104" y="74" width="28" height="28"/><rect x="160" y="74" width="28" height="28"/><rect x="216" y="74" width="28" height="28"/><rect x="272" y="74" width="28" height="28"/><rect x="6" y="105" width="28" height="28"/><rect x="62" y="105" width="28" height="28"/><rect x="118" y="105" width="28" height="28"/><rect x="174" y="105" width="28" height="28"/><rect x="230" y="105" width="28" height="28"/><rect x="286" y="105" width="28" height="28"/></g></g></svg>`,

  async run(api) {
    const seen = await explore(api, {
      eyebrow: 'Look first', title: 'Are these lines level?',
      body: '<p>Every grey line in this wall is perfectly horizontal and parallel to the others. Change the mortar, or lay rulers along the lines.</p>',
      controls: [
        { key: 'mortar', label: 'Mortar', options: [{ v: 'grey', label: 'Grey' }, { v: 'black', label: 'Dark' }, { v: 'white', label: 'Light' }] },
        { key: 'rulers', label: 'Rulers', options: [{ v: false, label: 'Off' }, { v: true, label: 'On' }] },
      ],
      state: { mortar: 'grey', rulers: false },
      draw: (st) => `<svg viewBox="0 0 330 304" width="100%" role="img" aria-label="A café wall: rows of offset dark and light tiles separated by thin mortar lines.">${wall({ shift: classic, mortar: st.mortar, rulers: st.rulers })}</svg>`,
      button: 'Continue',
    });
    const saw = await api.choose({
      title: 'With grey mortar and no rulers, did the lines look tilted?',
      options: [{ label: 'Yes, clearly', value: 'clearly' }, { label: 'A little', value: 'slightly' }, { label: 'No, they looked level', value: 'no' }],
    });
    await api.screen({ eyebrow: 'Now measure it', title: 'Level the wall', body: '<p>In the next walls every row is offset the same way, so all the lines seem to lean together. Tilt the wall until the lines look level.</p><p>Two of the eight have dark mortar. Level those too.</p>', button: 'Start' });
    const trials = buildTrials();
    const out = [];
    for (let i = 0; i < trials.length; i++) {
      api.progress((i / trials.length) * 0.95);
      const t = trials[i];
      const skew = await adjust(api, {
        eyebrow: `Wall ${i + 1} of ${trials.length}`, title: 'Tilt the wall until the lines look level.',
        draw: (v) => trialSVG(t, v), min: -7, max: 7, step: 0.02, fine: 0.1, value: t.start,
        aria: 'Tilt of the wall', less: ['↺', 'Tilt anticlockwise a little'], more: ['↻', 'Tilt clockwise a little'], done: 'The lines look level',
        hint: 'Drag for big changes, use the arrows to fine-tune.',
      });
      // In the mirror image the illusion reverses, so flip its sign; any general lean cancels in the average.
      out.push({ mortar: t.mortar, mirror: t.mirror, start: +t.start.toFixed(2), set: +skew.toFixed(3), aligned: +(t.mirror ? -skew : skew).toFixed(3) });
      await api.wait(150);
    }
    api.progress(1);
    const al = (m) => mean(out.filter((t) => t.mortar === m).map((t) => t.aligned));
    const grey = al('grey'), dark = al('black');
    const lean = mean(out.filter((t) => t.mortar === 'grey').map((t) => t.set));
    // Consistency: how many grey-mortar settings pointed the same way as their average.
    const agree = out.filter((t) => t.mortar === 'grey' && Math.sign(t.aligned) === Math.sign(grey)).length;
    return {
      metrics: { tilt: Math.abs(grey) },
      data: { trials: out, grey, dark, lean, agree, saw, demo: seen.mortar },
    };
  },

  report(run, runs) {
    const { grey, dark, lean, agree, saw } = run.data;
    const tilt = run.metrics.tilt, darkTilt = Math.abs(dark);
    const fig = `<svg viewBox="0 0 330 200" width="330" height="200" role="img" aria-label="On the left, the wall tilted by ${deg1(tilt)}, which looked level to you. On the right, the wall truly level.">
      ${wall({ cx: 84, cy: 92, r: 76, shift: stair, skew: grey, rulers: false })}
      ${wall({ cx: 246, cy: 92, r: 76, shift: stair, skew: 0, rulers: true })}
      ${svgLabel(84, 192, 'LOOKED LEVEL TO YOU', 'middle')}${svgLabel(246, 192, 'TRULY LEVEL', 'middle')}
    </svg>`;
    const consistent = agree >= 5;
    const showed = tilt >= 0.75 && consistent && tilt > darkTilt + 0.3;
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.tilt != null);
    const sawText = saw === 'clearly' ? 'You said the lines in the first wall looked clearly tilted' : saw === 'slightly' ? 'You said the lines in the first wall looked a little tilted' : 'You said the lines in the first wall looked level';
    const verdict = showed
      ? `${tilt >= 2 ? 'A strong illusion' : 'A clear illusion'}: you had to tilt the wall ${deg1(tilt)} the other way before its lines looked level, consistently across the pattern and its mirror image. With dark mortar the figure needed only ${deg1(darkTilt)}. ${sawText}.`
      : tilt >= 0.75 && !consistent ? `Your settings averaged ${deg1(tilt)} but pointed different ways from wall to wall, so this run does not show a clear tilt. ${sawText}. Small screens and close viewing can weaken this illusion.`
      : `The wall barely needed correcting for you (${deg1(tilt)}, against ${deg1(darkTilt)} with dark mortar). ${sawText}. The effect depends on tile size and viewing distance: try holding the phone a little farther away.`;
    return {
      headline: `<div class="headline-num">${deg1(tilt)}<small>of tilt to make the lines look level</small></div>`,
      figure: `${fig}<div class="legend"><span>Left: your average setting, applied. Right: the same wall with red rulers on the true lines.</span></div>`,
      verdict,
      kv: [
        ['Grey mortar', deg1(tilt)],
        ['Dark mortar', deg1(darkTilt)],
        ['Settings pointing the same way', `${agree} of 6`],
        ...(Math.abs(lean) >= 0.4 ? [['General lean in your settings', `${deg1(Math.abs(lean))} ${lean > 0 ? 'clockwise' : 'anticlockwise'}`]] : []),
        ...(prev.length ? [['Your average before', deg1(mean(prev.map((r) => r.metrics.tilt)))]] : []),
      ],
      note: 'Because the illusion flips in the mirror image while any lean of your phone or your head does not, averaging the two cancels that lean. A degree or two of tilt is a lot for lines this long.',
      showed,
      summary: `Café wall: ${deg1(tilt)} of tilt`,
    };
  },
};
