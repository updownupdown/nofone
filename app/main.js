// N of One: classic psychology experiments, run on yourself.
import { EXPERIMENTS, CATEGORIES, byId } from './catalog.js';
import { store } from './store.js';
import { h, esc, createRunAPI, Aborted, confetti } from './kit.js';
import { lineChart } from './charts.js';
import { seeded } from './stats.js';
import { CONCEPTS, SHELVES, conceptById, conceptsFor } from './concepts.js';
import { article, articleHtml } from './library.js';

const main = document.getElementById('main');
const tabbar = document.getElementById('tabbar');
const runRoot = document.getElementById('run-root');
const appRoot = document.getElementById('app');

const STATUS = {
  replicated: { label: 'Replicated', cls: 'ok' },
  mixed: { label: 'Mixed evidence', cls: 'mix' },
  failed: { label: 'Failed to replicate', cls: 'bad' },
  measure: { label: 'Reliable measure', cls: 'meas' },
};

const ICON = {
  flask: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/></svg>',
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
  shelf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5c2.5-1 5-1 8 1 3-2 5.5-2 8-1v13c-2.5-1-5-1-8 1-3-2-5.5-2-8-1z"/><path d="M12 6.5v13"/></svg>',
  search: '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l4 4"/></svg>',
  ext: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h4v4M13 3L7.5 8.5M11 9.5V13H3V5h3.5"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5h11a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2z"/><path d="M5 17.5a2 2 0 0 1 2-2h11M9 8.5h5"/></svg>',
  trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 19.5h17"/><path d="M5 15.5l4.5-5 3.5 3 6-7"/><path d="M15 6.5h4v4"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/></svg>',
  check: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5l2.5 2.5L11 4.5"/></svg>',
  plus: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M7 3.5v7M3.5 7h7"/></svg>',
  chev: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5"/></svg>',
  close: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>',
  clock: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.4"/></svg>',
  repeat: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a5 5 0 0 1 8.6-3.4L13 5M13 2v3h-3M13 9a5 5 0 0 1-8.6 3.4L3 11M3 14v-3h3"/></svg>',
  once: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 5v6"/></svg>',
  empty: '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 40h36"/><path d="M10 32l8-9 6 5 12-14"/><path d="M30 14h6v6"/></svg>',
};
// Line icons on a 24 grid, drawn in the same 1.7 stroke as the tab bar.
const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
Object.assign(ICON, {
  eye: ic('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  contrast: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>'),
  target: ic('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6" fill="currentColor"/>'),
  layers: ic('<path d="M12 3.5 20.5 8 12 12.5 3.5 8z"/><path d="M3.5 12 12 16.5 20.5 12"/><path d="M3.5 16 12 20.5 20.5 16"/>'),
  scales: ic('<path d="M12 4v16M8.5 20h7M5 7.5h14M12 5.5 5 7.5M12 5.5l7 2"/><path d="M5 7.5 2.5 13.5h5zM19 7.5l-2.5 6h5z"/><path d="M2.5 13.5a2.5 2.5 0 0 0 5 0M16.5 13.5a2.5 2.5 0 0 0 5 0"/>'),
  person: ic('<circle cx="12" cy="7" r="3.2"/><path d="M5.5 20.5c.6-4 3.2-6.5 6.5-6.5s5.9 2.5 6.5 6.5"/>'),
  people: ic('<circle cx="9" cy="8" r="3"/><path d="M3 19.5c.5-3.5 2.8-5.5 6-5.5s5.5 2 6 5.5"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.3c2 .7 3.2 2.5 3.5 5.2"/>'),
  heart: ic('<path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z"/>'),
  sprout: ic('<path d="M12 20.5V11"/><path d="M12 11C12 7.5 9.5 5 5.5 5c0 3.5 2.5 6 6.5 6zM12 13.5c0-3 2.2-5.5 6.5-5.5 0 3-2.2 5.5-6.5 5.5z"/>'),
  bars: ic('<path d="M4 20h16M7 16.5v-5M12 16.5V6.5M17 16.5v-8"/>'),
  shuffle: ic('<path d="M3.5 7H7c4 0 6 10 10 10h3.5M3.5 17H7c1.4 0 2.5-1.3 3.5-3M13.5 10c1-1.7 2.1-3 3.5-3h3.5M18 4.5 20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5"/>'),
  download: ic('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>'),
  upload: ic('<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14"/>'),
  trash: ic('<path d="M4.5 7h15M10 7V4.5h4V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5"/>'),
  play: ic('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke-width="1.2"/>'),
});
// Groups get their own mark so a long list can be scanned by shape as well as by heading.
const CAT_ICON = { perception: ICON.eye, illusions: ICON.contrast, attention: ICON.target, memory: ICON.layers, judgement: ICON.scales, self: ICON.person };
const SHELF_ICON = { biases: ICON.scales, memory: ICON.layers, attention: ICON.eye, illusions: ICON.contrast, social: ICON.people, emotion: ICON.heart, self: ICON.person, learning: ICON.sprout, methods: ICON.bars };
const catIcon = (c) => CAT_ICON[c] || ICON.flask;
const shelfIcon = (s) => SHELF_ICON[s] || ICON.shelf;
/** The round mark at the start of a row: the group's icon, filled in once done, with a small tick. */
const mark = (icon, done, label = '') => `<span class="ico${done ? ' done' : ''}"${label ? ` title="${label}"` : ''}>${icon}${done ? `<i class="tick">${ICON.check}</i>` : ''}</span>`;
/** A section label with its group icon. */
const groupHead = (icon, label, count) => `<span class="eyebrow group-head"><span class="gi">${icon}</span>${esc(label)}${count ? ` <span class="count">${count}</span>` : ''}</span>`;
/** The top of a tab page: one layout everywhere so the title never jumps between tabs. */
const pageHead = (title, { right = '', lede = '', after = '' } = {}) => `<header class="page-head">
  <div class="title-row"><h1 class="title">${title}</h1>${right ? `<div class="title-side">${right}</div>` : ''}</div>
  ${lede ? `<p class="lede">${lede}</p>` : ''}${after}</header>`;
const tally = (n, of, word) => `<b>${n}</b> / ${of} ${word}`;
const SKELETON = '<div class="skeleton" role="status" aria-label="Loading from Wikipedia"><i style="width:92%"></i><i></i><i style="width:84%"></i><i style="width:96%"></i><i style="width:60%"></i></div>';

// ---------- Helpers ----------
const fmtDate = (t, opts = { month: 'short', day: 'numeric' }) => new Date(t).toLocaleDateString(undefined, opts);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = (t) => Math.floor((Date.now() - t) / 864e5);
const agoText = (t) => { const d = daysAgo(t); return d === 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : fmtDate(t); };
const hasRun = (x) => store.count(x.id) > 0;
const fairRuns = (x) => store.runs(x.id).filter((r) => !r.practice);
const isHidden = (x) => !!x.blind && (!hasRun(x) || !!x.keepHidden?.(store.runs(x.id)));
const displayTitle = (x) => (isHidden(x) ? x.cover || x.title : x.title);
const statusBadge = (x) => { const s = STATUS[x.replication.status]; return `<span class="badge ${s.cls}"><span class="dot"></span>${x.replication.label || s.label}</span>`; };

function safeReport(x, run, runs) {
  try { return x.report(run, runs) || {}; } catch (e) { console.error(e); return { headline: '', verdict: 'This result could not be drawn.', showed: null }; }
}
function lastSummary(x) {
  const last = store.last(x.id);
  if (!last) return null;
  if (last.summary) return last.summary;
  if (x.metric && last.metrics && last.metrics[x.metric.key] != null) return `${x.metric.label}: ${x.metric.fmt(last.metrics[x.metric.key])}`;
  return `Run ${agoText(last.t)}`;
}

/** Did the classic effect show up in you? Count each experiment once, from its first fair run. */
function scorecard() {
  let shown = 0, notShown = 0;
  const rows = [];
  for (const x of EXPERIMENTS) {
    const fr = fairRuns(x);
    if (!fr.length) continue;
    const s = fr.map((r) => r.showed).find((v) => v === true || v === false) ?? null;
    if (s === true) shown++; else if (s === false) notShown++;
    rows.push({ x, showed: s });
  }
  return { shown, notShown, rows };
}

function catLabel(c) { return CATEGORIES.find((k) => k.id === c)?.label || c; }

function defaultArt(x) {
  const c = x.category;
  const seed = [...x.id].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7) >>> 0;
  const rng = seeded(seed);
  let s = '<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
  if (c === 'memory') for (let i = 0; i < 7; i++) s += `<rect x="${30 + i * 38}" y="${55 + (i % 2) * 8}" width="28" height="36" rx="6" fill="none" stroke="currentColor" stroke-width="1.5" opacity="${0.25 + 0.1 * (i % 3)}"/><text x="${44 + i * 38}" y="${80 + (i % 2) * 8}" font-size="16" text-anchor="middle" fill="currentColor" font-family="Outfit" opacity=".7">${Math.floor(rng() * 10)}</text>`;
  else if (c === 'judgement') { for (let i = 0; i < 9; i++) s += `<circle cx="${40 + i * 30}" cy="${75 + Math.sin(i) * 22}" r="${4 + rng() * 6}" fill="currentColor" opacity="${0.2 + rng() * 0.4}"/>`; s += '<path d="M30 110 H290" stroke="currentColor" stroke-width="1.5" opacity=".4"/>'; }
  else if (c === 'attention') for (let i = 0; i < 24; i++) { const x0 = 30 + (i % 8) * 36, y0 = 35 + Math.floor(i / 8) * 38; s += i === 13 ? `<circle cx="${x0}" cy="${y0}" r="9" fill="currentColor"/>` : `<rect x="${x0 - 7}" y="${y0 - 7}" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".45"/>`; }
  else if (c === 'perception') s += '<g fill="none" stroke="currentColor" stroke-width="2" opacity=".7"><path d="M70 50 H250"/><path d="M70 50 l-14 -12 M70 50 l-14 12 M250 50 l14 -12 M250 50 l14 12"/><path d="M70 105 H250"/><path d="M70 105 l14 -12 M70 105 l14 12 M250 105 l-14 -12 M250 105 l-14 12"/></g>';
  else { s += '<circle cx="160" cy="75" r="46" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".5"/><circle cx="160" cy="75" r="22" fill="currentColor" opacity=".18"/><path d="M160 75 L160 40" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M160 75 L184 88" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".6"/>'; }
  return s + '</svg>';
}

// ---------- Daily pick ----------
function todayPick() {
  const key = dayKey();
  const saved = store.pref('pick', null);
  if (saved && saved.day === key && byId[saved.id]) return byId[saved.id];
  const fresh = EXPERIMENTS.filter((x) => !hasRun(x));
  const rng = seeded(+key.replace(/-/g, ''));
  let x;
  if (fresh.length) x = fresh[Math.floor(rng() * fresh.length)];
  else {
    const repeatable = EXPERIMENTS.filter((e) => !e.oneShot);
    x = repeatable.sort((a, b) => (store.last(a.id)?.t || 0) - (store.last(b.id)?.t || 0))[0];
  }
  store.setPref('pick', { day: key, id: x.id });
  return x;
}
function shufflePick() {
  const cur = todayPick();
  const pool = EXPERIMENTS.filter((x) => x.id !== cur.id && !hasRun(x));
  const list = pool.length ? pool : EXPERIMENTS.filter((x) => x.id !== cur.id && !x.oneShot);
  const x = list[Math.floor(Math.random() * list.length)];
  store.setPref('pick', { day: dayKey(), id: x.id });
}

/** Things worth repeating: an experiment's next planned condition, or a measure not taken in a week. */
function dueList() {
  const out = [];
  for (const x of EXPERIMENTS) {
    const last = store.last(x.id);
    if (!last) continue;
    const due = x.due?.(store.runs(x.id));
    if (due) out.push({ x, why: due });
    else if (x.metric && !x.oneShot && x.replication.status === 'measure' && daysAgo(last.t) >= 7) out.push({ x, why: `Last measured ${agoText(last.t)}` });
  }
  return out.slice(0, 4);
}

// ---------- Views ----------
function tabs(active) {
  const items = [['today', '#/', 'Today', ICON.today], ['notebook', '#/notebook', 'Notebook', ICON.book], ['library', '#/library', 'Library', ICON.shelf], ['trends', '#/trends', 'Trends', ICON.trend], ['about', '#/about', 'About', ICON.info]];
  tabbar.innerHTML = `<div class="inner">${items.map(([k, href, label, ic]) => `<a href="${href}"${k === active ? ' aria-current="page"' : ''}><span class="pill">${ic}</span>${label}</a>`).join('')}</div>`;
}

function progressStrip(cols = EXPERIMENTS.length) {
  return `<div class="strip" style="grid-template-columns:repeat(${cols},minmax(0,1fr))" aria-hidden="true">${EXPERIMENTS.map((x) => `<span class="${hasRun(x) ? 'on' : ''}"></span>`).join('')}</div>`;
}

/** In lists, only the exceptions get a badge: most effects replicated, so that one is the quiet default. */
const listBadge = (x) => (isHidden(x) || x.replication.status === 'replicated' ? '' : statusBadge(x));

function rowFor(x, sub) {
  // Rows with a line of their own (recent results, what to repeat) skip the badge: the line is the point there.
  return `<a class="row" href="#/x/${x.id}">
    ${mark(catIcon(x.category), hasRun(x), esc(catLabel(x.category)))}
    <span class="main"><span class="name">${esc(displayTitle(x))}</span><span class="sub">${esc(sub ?? (lastSummary(x) || x.hook))}</span></span>
    ${sub == null ? listBadge(x) : ''}<span class="chev">${ICON.chev}</span>
  </a>`;
}


// ---------- Library ----------
const readMap = () => store.pref('read', {});
const isRead = (c) => !!readMap()[c.id];
function setRead(c, on) { const m = { ...readMap() }; if (on) m[c.id] = Date.now(); else delete m[c.id]; store.setPref('read', m); }
/** Blind experiments this concept would give away, if not yet done. */
const spoils = (c) => c.rel.map((r) => byId[r]).filter((x) => x && x.blind && isHidden(x));
const shelfLabel = (id) => SHELVES.find((s) => s.id === id)?.label || id;
function conceptRow(c) {
  const read = isRead(c);
  return `<a class="row" href="#/c/${encodeURIComponent(c.id)}">
    ${mark(shelfIcon(c.shelf), read, esc(shelfLabel(c.shelf)))}
    <span class="main"><span class="name">${esc(c.title)}</span><span class="sub">${esc(c.hook)}</span></span>
    ${spoils(c).length ? '<span class="badge mix">Try first</span>' : c.rel.length ? `<span class="has-x" title="Has an experiment to try">${ICON.flask}<span class="sr">Has an experiment</span></span>` : ''}<span class="chev">${ICON.chev}</span>
  </a>`;
}
function conceptOfDay() {
  const unread = CONCEPTS.filter((c) => !isRead(c) && !spoils(c).length);
  const pool = unread.length ? unread : CONCEPTS;
  const rng = seeded(+dayKey().replace(/-/g, '') * 7 + 3);
  return pool[Math.floor(rng() * pool.length)];
}

function viewToday() {
  tabs('today');
  const x = todayPick();
  const done = EXPERIMENTS.filter(hasRun).length;
  const sc = scorecard();
  const due = dueList().filter((d) => d.x.id !== x.id);
  const recent = store.allRuns().reverse().slice(0, 4);
  const cod = conceptOfDay();
  const ranToday = store.last(x.id) && dayKey(new Date(store.last(x.id).t)) === dayKey();
  const greeting = (() => { const hr = new Date().getHours(); return hr < 5 ? 'Late night' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'; })();
  main.innerHTML = `
  <div class="wrap">
    <header class="page-head">
      <div class="head-row"><span class="brand">${ICON.flask}N of One</span><span class="eyebrow" style="letter-spacing:.04em;text-transform:none">Subject: you</span></div>
      <h1 class="title" style="margin-top:14px">${greeting}</h1>
      <p class="lede">${fmtDate(Date.now(), { weekday: 'long', month: 'long', day: 'numeric' })}</p>
    </header>

    <section class="section">
      <span class="eyebrow">Today's experiment</span>
      <div class="card hero today-card">
        <div class="today-meta"><span class="cat">${catIcon(x.category)}${esc(catLabel(x.category))}</span><span class="dotsep">${ICON.clock}${x.minutes} min</span><span class="spacer"></span><span>${hasRun(x) ? `Run ${store.count(x.id)}×` : '<span class="badge you">New</span>'}</span></div>
        <h2 class="today-title">${esc(displayTitle(x))}</h2>
        <p class="today-hook">${esc(x.hook)}</p>
        <div class="today-art">${x.art || defaultArt(x)}</div>
        ${ranToday ? `<div class="callout teal">Done today. ${esc(lastSummary(x) || '')}</div>` : ''}
        <div class="btn-row">
          <a class="btn dark" href="#/run/${x.id}">${ICON.play}${ranToday ? 'Run again' : 'Start'}</a>
          <button class="btn" id="another" type="button" style="flex:0 0 auto">${ICON.shuffle}Another</button>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="statline">
        <div class="stat"><div class="k">Experiments run</div><div class="v">${done}<small> / ${EXPERIMENTS.length}</small></div></div>
        <div class="stat"><div class="k">Showed in you</div><div class="v">${sc.shown + sc.notShown ? `${sc.shown}<small> / ${sc.shown + sc.notShown}</small>` : '<span class="nil">–</span>'}</div></div>
        <div class="stat"><div class="k">Total runs</div><div class="v">${store.allRuns().length}</div></div>
      </div>
      <div style="margin-top:10px">${progressStrip()}</div>
    </section>

    <section class="section"><span class="eyebrow">From the library</span>
      <a class="card pad link-card" href="#/c/${encodeURIComponent(cod.id)}">
        <span class="ico lg${isRead(cod) ? ' done' : ''}">${shelfIcon(cod.shelf)}</span>
        <span class="main"><span class="kicker">${esc(shelfLabel(cod.shelf))}</span><span class="lc-title">${esc(cod.title)}</span><span class="lc-sub">${esc(cod.hook)}</span></span>
        <span class="chev">${ICON.chev}</span>
      </a>
    </section>

    ${due.length ? `<section class="section"><span class="eyebrow">Worth repeating</span><div class="list">${due.map((d) => rowFor(d.x, d.why)).join('')}</div></section>` : ''}

    ${recent.length ? `<section class="section"><span class="eyebrow">Recent results</span><div class="list">${recent.map((r) => { const e = byId[r.id]; return e ? rowFor(e, `${agoText(r.t)} · ${r.summary || ''}`) : ''; }).join('')}</div></section>`
    : `<section class="section"><div class="card pad prose"><p><b>How this works.</b> Each experiment is a classic study from psychology, shrunk to a few minutes on your phone. You do it first, then see what it was testing, how you compared, and whether the original finding held up when other labs repeated it.</p><p>Some effects are rock solid. Some famous ones fell apart. Your own results join a notebook you can track over time.</p></div></section>`}
  </div>`;
  main.querySelector('#another').onclick = () => { shufflePick(); viewToday(); };
}

function viewNotebook() {
  tabs('notebook');
  const f = store.pref('nbFilter', 'all');
  const filters = [['all', 'All'], ['new', 'Not run'], ['run', 'Run'], ['contested', 'Contested'], ['measure', 'Measures']];
  const keep = (x) => f === 'all' || (f === 'new' && !hasRun(x)) || (f === 'run' && hasRun(x)) || (f === 'contested' && ['mixed', 'failed'].includes(x.replication.status) && !isHidden(x)) || (f === 'measure' && x.replication.status === 'measure');
  const done = EXPERIMENTS.filter(hasRun).length;
  main.innerHTML = `
  <div class="wrap">
    ${pageHead('Lab notebook', { right: tally(done, EXPERIMENTS.length, 'run'), after: `<div class="head-strip">${progressStrip()}</div>` })}
    <label class="search" style="margin-top:14px">${ICON.search}<input id="nq" type="search" placeholder="Search ${EXPERIMENTS.length} experiments" autocomplete="off" value="${esc(store.pref('nbQ', ''))}"></label>
    <div class="chips" role="group" aria-label="Filter" style="margin-top:10px">${filters.map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${k === f}">${l}</button>`).join('')}</div>
    <div id="cats"></div>
  </div>`;
  const nq = main.querySelector('#nq');
  const draw = () => {
    const term = nq.value.trim().toLowerCase();
    store.setPref('nbQ', nq.value);
    const match = (x) => !term || displayTitle(x).toLowerCase().includes(term) || x.hook.toLowerCase().includes(term) || catLabel(x.category).toLowerCase().includes(term);
    main.querySelector('#cats').innerHTML = `${CATEGORIES.map((c) => {
      const xs = EXPERIMENTS.filter((x) => x.category === c.id && keep(x) && match(x));
      if (!xs.length) return '';
      return `<section class="section">${groupHead(catIcon(c.id), c.label, `${EXPERIMENTS.filter((x) => x.category === c.id && hasRun(x)).length}/${EXPERIMENTS.filter((x) => x.category === c.id).length}`)}<div class="list">${xs.map((x) => rowFor(x)).join('')}</div></section>`;
    }).join('') || `<div class="card empty" style="margin-top:22px">${ICON.search}<p>${term ? `No experiments match “${esc(nq.value.trim())}”.` : f === 'run' ? 'Nothing run yet. Start with today’s pick.' : 'Nothing in this filter.'}</p>${term || f !== 'all' ? '<button class="btn sm" type="button" id="clear-f" style="margin-top:14px">Show everything</button>' : ''}</div>`}`;
    const cf = main.querySelector('#clear-f');
    if (cf) cf.onclick = () => { nq.value = ''; store.setPref('nbQ', ''); store.setPref('nbFilter', 'all'); viewNotebook(); };
  };
  nq.oninput = draw;
  draw();
  main.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { store.setPref('nbFilter', b.dataset.f); viewNotebook(); }));
}

function sourcesHTML(x) {
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return 'Link'; } };
  return `<ul class="sources">${x.sources.map((s) => `<li>${esc(s.text)}${s.url ? ` <a class="src-link" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(host(s.url))}${ICON.ext}</a>` : ''}</li>`).join('')}</ul>`;
}

function resultCard(x, run, runs, fresh) {
  const rep = safeReport(x, run, runs);
  const showed = run.practice ? null : rep.showed;
  const youBadge = showed === true ? '<span class="badge you"><span class="dot"></span>Showed in you</span>' : showed === false ? '<span class="badge plain"><span class="dot"></span>Did not show in you</span>' : '';
  return `<div class="card hero stack" style="gap:12px">
    <div class="head-row"><span class="eyebrow teal">${fresh ? 'Your result' : `Your latest result · ${agoText(run.t)}`}</span>${run.practice ? '<span class="badge plain">Practice run</span>' : ''}</div>
    ${rep.headline ? `<div>${rep.headline}</div>` : ''}
    ${rep.figure ? `<div class="figure">${rep.figure}</div>` : ''}
    ${rep.verdict ? `<div class="verdict">${rep.verdict}</div>` : ''}
    ${rep.kv?.length ? `<div class="kv">${rep.kv.map(([k, v]) => `<span class="k">${esc(k)}</span><span class="v">${esc(v)}</span>`).join('')}</div>` : ''}
    ${youBadge || rep.note ? `<div class="badges">${youBadge}</div>${rep.note ? `<div class="callout plain">${rep.note}</div>` : ''}` : ''}
  </div>`;
}

function historyHTML(x, runs) {
  if (!runs.length) return '';
  let chart = '';
  const m = x.metric;
  if (m) {
    const pts = runs.filter((r) => r.metrics && r.metrics[m.key] != null && !r.practice).map((r) => ({ y: r.metrics[m.key], label: fmtDate(r.t) }));
    if (pts.length >= 2) chart = `<div class="card pad" style="padding:12px 12px 6px"><div class="head-row" style="font-size:12px;color:var(--mute)"><span>${esc(m.label)}${m.unit ? `, ${esc(m.unit)}` : ''}</span>${m.band ? '<span style="display:flex;align-items:center;gap:6px"><span style="width:14px;height:8px;background:var(--teal-l);border-radius:2px"></span>typical range</span>' : ''}</div><div class="figure">${lineChart({ points: pts.slice(-20), band: m.band, fmt: m.axisFmt || m.fmt, ref: m.ref, aria: `${m.label} over ${pts.length} runs` })}</div></div>`;
  }
  const rows = [...runs].reverse().map((r) => {
    const val = m && r.metrics?.[m.key] != null ? m.fmt(r.metrics[m.key]) : (r.summary || '');
    return `<div class="history-row"><span class="d">${fmtDate(r.t, { month: 'short', day: 'numeric', year: 'numeric' })}${r.practice ? ' · practice' : ''}${r.cond ? ` · ${esc(r.cond)}` : ''}</span><span class="m">${esc(val)}</span></div>`;
  }).join('');
  return `<section class="section"><span class="eyebrow">Your history · ${runs.length} run${runs.length > 1 ? 's' : ''}</span><div class="stack" style="gap:10px">${chart}<div class="list">${rows}</div><button class="btn ghost sm" id="del-last" type="button" style="align-self:flex-start">${ICON.trash}Delete the latest run</button></div></section>`;
}

function nextUpHTML(x) {
  const same = EXPERIMENTS.filter((e) => e.category === x.category && e.id !== x.id && !hasRun(e));
  const other = EXPERIMENTS.filter((e) => e.id !== x.id && !hasRun(e));
  const n = same[0] || other[0];
  if (!n) return '';
  return `<section class="section"><span class="eyebrow">Up next${same[0] ? ` in ${esc(catLabel(x.category).toLowerCase())}` : ''}</span><div class="list">${rowFor(n)}</div></section>`;
}

function viewExperiment(id, opts = {}) {
  const x = byId[id];
  if (!x) return viewNotFound();
  tabs('notebook');
  const runs = store.runs(id);
  const ran = runs.length > 0;
  const hide = isHidden(x);
  const last = runs[runs.length - 1];
  const fresh = opts.fresh;
  main.innerHTML = `
  <div class="wrap">
    <header class="page-head">
      <a class="back" href="#/notebook">${ICON.back}Notebook</a>
      <div class="x-hero" style="margin-top:8px">
        <span class="eyebrow group-head${fresh ? ' teal' : ''}">${fresh && x.blind && !hide ? 'You were in an experiment on' : `<span class="gi">${catIcon(x.category)}</span>${esc(catLabel(x.category))}`}</span>
        <h1 class="title">${esc(displayTitle(x))}</h1>
        <div class="meta-line"><span>${ICON.clock}${x.minutes} min</span><span>${x.oneShot ? `${ICON.once}Best done once` : `${ICON.repeat}Repeatable`}</span>${ran ? `<span>${runs.length} run${runs.length > 1 ? 's' : ''}</span>` : ''}</div>
        ${hide ? '' : `<div class="badges">${statusBadge(x)}</div>`}
      </div>
    </header>

    ${ran ? `<section class="section">${resultCard(x, last, runs, fresh)}</section>` : `
      <section class="section"><div class="card pad prose"><p class="hook">${esc(x.hook)}</p>${x.intro ? `<div class="prose">${x.intro}</div>` : ''}${hide ? '<p style="color:var(--mute);font-size:14px">What this tests stays hidden until you have done it, so it can work on you the way it worked on the original volunteers.</p>' : ''}</div></section>`}

    ${hide ? '' : `
    <section class="section"><span class="eyebrow">What the original study found</span>
      <div class="card pad prose">${x.finding.summary}</div></section>
    <section class="section"><span class="eyebrow">Did it hold up?</span>
      <div class="card pad prose"><div class="badges">${statusBadge(x)}</div>${x.replication.text}</div></section>
    ${x.extra ? `<section class="section"><span class="eyebrow">${esc(x.extra.title)}</span><div class="card pad prose">${x.extra.html}</div></section>` : ''}
    ${historyHTML(x, runs)}
    ${conceptsFor(x.id).length ? `<section class="section"><span class="eyebrow">Further reading</span><div class="list">${conceptsFor(x.id).map(conceptRow).join('')}</div></section>` : ''}
    <section class="section"><span class="eyebrow">Sources</span><div class="card pad">${sourcesHTML(x)}</div></section>`}
    ${fresh ? nextUpHTML(x) : ''}

    <div class="sticky-cta"><a class="btn dark block" href="#/run/${x.id}">${ran ? `${ICON.repeat}${x.oneShot ? 'Try it again (practice)' : 'Run again'}` : `${ICON.play}Start the experiment`}</a></div>
  </div>`;
  const del = main.querySelector('#del-last');
  if (del) del.onclick = () => openSheet(`<h2 style="font-size:22px">Delete your latest run?</h2><p class="lede">From ${fmtDate(last.t, { month: 'long', day: 'numeric', year: 'numeric' })}. This can't be undone.</p><div class="btn-row" style="margin-top:18px"><button class="btn" data-close type="button">Keep it</button><button class="btn dark" id="confirm-del" type="button">Delete</button></div>`, (sheet, close) => {
    sheet.querySelector('#confirm-del').onclick = () => { store.deleteRun(id, last.t); close(); viewExperiment(id); };
  });
  if (fresh) {
    window.scrollTo(0, 0);
    if (runs.length === 1) confetti();
  }
}

function viewTrends() {
  tabs('trends');
  const withData = EXPERIMENTS.filter((x) => x.metric && fairRuns(x).some((r) => r.metrics?.[x.metric.key] != null));
  let sel = store.pref('trend', null);
  if (!withData.find((x) => x.id === sel)) sel = withData[0]?.id;
  const x = byId[sel];
  let body;
  if (!x) {
    body = `<div class="card empty section">${ICON.empty}<p class="empty-title">Your measurements will appear here</p><p>Run a repeatable experiment a few times, and each one draws a line of how you change.</p><a class="btn dark" href="#/run/reaction-time" style="margin-top:16px">${ICON.play}Measure your reaction time</a></div>`;
  } else {
    const m = x.metric, runs = fairRuns(x).filter((r) => r.metrics?.[m.key] != null);
    const vals = runs.map((r) => r.metrics[m.key]);
    const best = m.better === 'down' ? Math.min(...vals) : m.better === 'up' ? Math.max(...vals) : null;
    const first = vals[0], latest = vals[vals.length - 1];
    let headline = runs.length === 1 ? 'One run so far' : '';
    if (runs.length > 1 && m.better) {
      const change = latest - first, better = m.better === 'down' ? change < 0 : change > 0;
      headline = Math.abs(change) < 1e-9 ? 'Holding steady' : `${better ? 'Better' : 'Worse'} than your first run by ${m.fmt(Math.abs(change)).replace(/^\+/, '')}`;
    } else if (runs.length > 1) headline = `${runs.length} runs since ${fmtDate(runs[0].t)}`;
    body = `
      <div class="statline" style="margin-top:14px">
        <div class="stat"><div class="k">Latest</div><div class="v">${esc(m.fmt(latest))}</div></div>
        <div class="stat"><div class="k">${best != null ? 'Best' : 'First'}</div><div class="v">${esc(m.fmt(best ?? first))}</div></div>
        <div class="stat"><div class="k">Runs</div><div class="v">${runs.length}</div></div>
      </div>
      <div class="card pad" style="margin-top:12px;padding:12px 12px 6px">
        <div class="head-row" style="font-size:12px;color:var(--mute)"><span>${esc(m.label)}${m.unit ? `, ${esc(m.unit)}` : ''}</span>${m.band ? '<span style="display:flex;align-items:center;gap:6px"><span style="width:14px;height:8px;background:var(--teal-l);border-radius:2px"></span>typical range</span>' : ''}</div>
        <div class="figure">${lineChart({ points: runs.slice(-24).map((r) => ({ y: r.metrics[m.key], label: fmtDate(r.t) })), band: m.band, fmt: m.axisFmt || m.fmt, ref: m.ref, h: 210, aria: `${m.label} over ${runs.length} runs` })}</div>
      </div>
      <div class="card pad prose" style="margin-top:12px"><p style="font-size:17px;color:var(--ink);font-weight:500">${esc(headline)}</p><p>${m.note || ''}</p></div>
      <div style="margin-top:14px" class="btn-row"><a class="btn" href="#/x/${x.id}">Details</a><a class="btn dark" href="#/run/${x.id}">${ICON.play}Measure again</a></div>`;
  }
  main.innerHTML = `
  <div class="wrap">
    ${pageHead('Trends', { lede: 'Repeatable measures, charted run by run.' })}
    ${withData.length > 1 ? `<div class="seg" role="group" aria-label="Measurement" style="margin-top:12px">${withData.map((e) => `<button type="button" data-t="${e.id}" aria-pressed="${e.id === sel}">${esc(e.metric.short || e.title)}</button>`).join('')}</div>` : ''}
    ${body}
    ${(() => { const more = EXPERIMENTS.filter((e) => e.metric && !e.oneShot && !isHidden(e) && !withData.includes(e)); return more.length ? `<section class="section"><span class="eyebrow">${x ? 'More you can track' : 'You can track'}</span><div class="list">${more.slice(0, x ? 6 : 8).map((e) => rowFor(e, displayTitle(e).toLowerCase().includes(e.metric.label.toLowerCase()) ? e.hook : e.metric.label)).join('')}</div></section>` : ''; })()}
  </div>`;
  main.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { store.setPref('trend', b.dataset.t); viewTrends(); }));
}

function viewAbout() {
  tabs('about');
  const sc = scorecard();
  const counts = Object.fromEntries(Object.keys(STATUS).map((k) => [k, EXPERIMENTS.filter((x) => x.replication.status === k).length]));
  main.innerHTML = `
  <div class="wrap">
    ${pageHead('About')}
    <section class="section"><div class="card pad prose">
      <p>In research, <b>N</b> is the number of people in a study. Here it is one: you.</p>
      <p>Each experiment recreates a published study as closely as a phone allows. You take part first, then see what it was testing, how your result compares with the original volunteers, and whether the finding survived when other labs tried to repeat it.</p>
      <p>Psychology went through a <b>replication crisis</b> in the 2010s: large coordinated projects re-ran famous studies and many effects shrank or vanished. Others held up beautifully. The badges show which is which.</p>
    </div></section>

    <section class="section"><span class="eyebrow">The badges</span><div class="list">
      ${[['replicated', 'Large, independent repeats found the same effect.'], ['mixed', 'Some repeats found it, others did not, or it is much smaller than first reported.'], ['failed', 'Careful, large repeats did not find the original effect.'], ['measure', 'Not an effect but a well-studied measurement of you, with known norms.']]
        .map(([k, t]) => `<div class="row" style="align-items:flex-start"><span class="main"><span class="badge ${STATUS[k].cls}" style="margin-bottom:6px"><span class="dot"></span>${STATUS[k].label}</span><span class="sub wrap-sub">${t} ${counts[k]} in this notebook.</span></span></div>`).join('')}
    </div><p class="footnote">Replicated is the usual case, so lists only badge the others.</p></section>

    <section class="section"><span class="eyebrow">Your replication scorecard</span><div class="card pad prose">
      ${sc.shown + sc.notShown ? `<p>Of the experiments you've run with a classic effect to look for, it <b>showed in you ${sc.shown} time${sc.shown === 1 ? '' : 's'}</b> and did not show ${sc.notShown} time${sc.notShown === 1 ? '' : 's'}. Each counts once, from its first clear result.</p><p>One person's result is noisy: a robust effect can miss you on a given day, and a failed effect can seem to appear by chance. That is exactly why science needs many subjects, and why repeating a measure over weeks tells you more than any single run.</p>` : '<p>Run an experiment with a classic effect to look for, and your own tally will appear here.</p>'}
    </div></section>

    <section class="section"><span class="eyebrow">About the timing</span><div class="card pad prose">
      <p>Phones add a delay between your touch and the moment the app hears it, usually 30 to 100 ms, and it varies by device. Absolute reaction times here will be slower than lab figures. Differences between conditions, like Stroop interference, cancel most of that delay out, so they compare well with published results.</p>
      <p>For the cleanest data, use the same device, sit comfortably, and run timed experiments with the screen brightness up and no other apps open.</p>
    </div></section>

    <section class="section"><span class="eyebrow">Your data</span><div class="card pad stack" style="gap:12px">
      <p class="prose">Everything stays on this device. Nothing is sent anywhere. Export a copy to move it to another phone or keep a backup.</p>
      <div class="btn-row"><button class="btn sm" id="export" type="button">${ICON.download}Export</button><button class="btn sm" id="import" type="button">${ICON.upload}Import</button><button class="btn sm ghost danger" id="reset" type="button">${ICON.trash}Erase all</button></div>
      <input type="file" id="file" accept="application/json,.json" hidden>
    </div></section>

    <section class="section"><div class="prose" style="font-size:13px;color:var(--mute);padding:0 4px 8px">
      <p>${EXPERIMENTS.length} experiments. Citations are listed on each experiment's page. Not a diagnostic tool: these are short demonstrations, not clinical tests. Library articles come from Wikipedia under CC BY-SA 4.0. Set in Outfit, under the SIL Open Font License.</p>
    </div></section>
  </div>`;
  main.querySelector('#export').onclick = () => {
    const blob = new Blob([store.exportJSON()], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `n-of-one-${dayKey()}.json` });
    document.body.append(a); a.click(); a.remove();
  };
  const file = main.querySelector('#file');
  main.querySelector('#import').onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return;
    try { store.importJSON(await f.text()); toast('Notebook imported'); viewAbout(); } catch (e) { toast(e.message || 'Could not read that file'); }
  };
  main.querySelector('#reset').onclick = () => openSheet(`<h2 style="font-size:22px">Erase your whole notebook?</h2><p class="lede">Every run of every experiment will be deleted from this device. Export first if you might want it back.</p><div class="btn-row" style="margin-top:18px"><button class="btn" data-close type="button">Cancel</button><button class="btn dark" id="confirm-reset" type="button">Erase</button></div>`, (sheet, close) => {
    sheet.querySelector('#confirm-reset').onclick = () => { store.clear(); close(); toast('Notebook erased'); viewAbout(); };
  });
}


function viewLibrary() {
  tabs('library');
  const f = store.pref('libFilter', 'all');
  const filters = [['all', 'All'], ['unread', 'Unread'], ['read', 'Read'], ['try', 'With an experiment']];
  const read = CONCEPTS.filter(isRead).length;
  main.innerHTML = `
  <div class="wrap">
    ${pageHead('Library', { right: tally(read, CONCEPTS.length, 'read'), lede: 'The ideas behind the experiments, and many more: biases, memory, perception, the self, and how psychology checks itself. Articles come from Wikipedia.', after: `<div class="meter head-strip" aria-hidden="true"><span style="width:${(100 * read / CONCEPTS.length).toFixed(1)}%"></span></div>` })}
    <label class="search" style="margin-top:14px">${ICON.search}<input id="q" type="search" placeholder="Search ${CONCEPTS.length} concepts" autocomplete="off" value="${esc(store.pref('libQ', ''))}"></label>
    <div class="chips" role="group" aria-label="Filter" style="margin-top:10px">${filters.map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${k === f}">${l}</button>`).join('')}</div>
    <div id="shelves"></div>
  </div>`;
  const q = main.querySelector('#q');
  const draw = () => {
    const term = q.value.trim().toLowerCase();
    store.setPref('libQ', q.value);
    const keep = (c) => (f === 'all' || (f === 'unread' && !isRead(c)) || (f === 'read' && isRead(c)) || (f === 'try' && c.rel.length))
      && (!term || c.title.toLowerCase().includes(term) || c.hook.toLowerCase().includes(term));
    main.querySelector('#shelves').innerHTML = SHELVES.map((sh) => {
      const cs = CONCEPTS.filter((c) => c.shelf === sh.id && keep(c));
      if (!cs.length) return '';
      const all = CONCEPTS.filter((c) => c.shelf === sh.id);
      return `<section class="section">${groupHead(shelfIcon(sh.id), sh.label, `${all.filter(isRead).length}/${all.length}`)}<div class="list">${cs.map(conceptRow).join('')}</div></section>`;
    }).join('') || `<div class="card empty" style="margin-top:22px">${ICON.search}<p>${term ? `Nothing in the library matches “${esc(q.value.trim())}”.` : 'Nothing in this filter yet.'}</p>${term || f !== 'all' ? '<button class="btn sm" type="button" id="clear-f" style="margin-top:14px">Show everything</button>' : ''}</div>`;
    const cf = main.querySelector('#clear-f');
    if (cf) cf.onclick = () => { q.value = ''; store.setPref('libQ', ''); store.setPref('libFilter', 'all'); viewLibrary(); };
  };
  q.oninput = draw;
  draw();
  main.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { store.setPref('libFilter', b.dataset.f); viewLibrary(); }));
}

async function viewConcept(id) {
  const c = conceptById[id];
  if (!c) return viewNotFound();
  tabs('library');
  const shelf = CONCEPTS.filter((k) => k.shelf === c.shelf);
  const next = shelf[(shelf.indexOf(c) + 1) % shelf.length];
  const rel = c.rel.map((r) => byId[r]).filter(Boolean);
  main.innerHTML = `
  <div class="wrap">
    <header class="page-head">
      <a class="back" href="#/library">${ICON.back}Library</a>
      <div class="x-hero" style="margin-top:8px">
        <span class="eyebrow group-head"><span class="gi">${shelfIcon(c.shelf)}</span>${esc(shelfLabel(c.shelf))}</span>
        <h1 class="title">${esc(c.title)}</h1>
        <p class="lede" id="desc">${esc(c.hook)}</p>
      </div>
    </header>
    <section class="section"><div class="card pad prose" id="article">${SKELETON}</div></section>
    <div id="folds"></div>
    ${rel.length ? `<section class="section"><span class="eyebrow">Try it on yourself</span><div class="list">${rel.map((x) => rowFor(x)).join('')}</div></section>` : ''}
    <section class="section"><div class="btn-row"><button class="btn" id="mark" type="button"></button><a class="btn" href="#/c/${encodeURIComponent(next.id)}" aria-label="Next: ${esc(next.title)}">Next ${ICON.chev}</a></div></section>
    <p id="credit" style="font-size:12px;color:var(--mute);margin:14px 4px 0;line-height:1.5"></p>
  </div>`;
  const markBtn = main.querySelector('#mark');
  const drawMark = () => { const r = isRead(c); markBtn.className = r ? 'btn' : 'btn teal'; markBtn.setAttribute('aria-pressed', String(r)); markBtn.innerHTML = r ? `<span class="i14">${ICON.check}</span>Read` : 'Mark as read'; };
  markBtn.onclick = () => { setRead(c, !isRead(c)); drawMark(); if (isRead(c)) toast(`${CONCEPTS.filter(isRead).length} of ${CONCEPTS.length} read`); };
  drawMark();
  const gate = spoils(c);
  if (gate.length && !store.pref('spoilOk', {})[c.id]) {
    main.querySelector('#article').innerHTML = `<p><b>Try the experiment first?</b> This article explains what ${gate.length > 1 ? 'some experiments' : `“${esc(displayTitle(gate[0]))}”`} tests. Reading it now would change how ${gate.length > 1 ? 'they work' : 'it works'} on you.</p>
      <div class="btn-row"><a class="btn teal" href="#/run/${gate[0].id}">Try it first</a><button class="btn" id="read-anyway" type="button">Read anyway</button></div>`;
    await new Promise((r) => { main.querySelector('#read-anyway').onclick = r; });
    store.setPref('spoilOk', { ...store.pref('spoilOk', {}), [c.id]: true });
    main.querySelector('#article').innerHTML = SKELETON;
  }
  try {
    const a = await article(c.wiki);
    if (location.hash !== `#/c/${encodeURIComponent(id)}` && location.hash !== `#/c/${id}`) return;
    const { intro, folds } = articleHtml(a);
    main.querySelector('#article').innerHTML = `
      ${a.thumb ? `<img src="${esc(a.thumb)}" alt="" style="width:100%;max-height:220px;object-fit:contain;border-radius:10px;background:var(--sunk)" loading="lazy">` : ''}
      ${a.desc ? `<p style="font-size:13px;color:var(--mute);text-transform:none">${esc(a.desc)}</p>` : ''}
      ${intro}`;
    if (folds) main.querySelector('#folds').innerHTML = `<section class="section"><span class="eyebrow">In depth · about ${Math.max(1, Math.round(a.words / 230))} min</span><div class="list">${folds}</div></section>`;
    main.querySelector('#credit').innerHTML = `From the Wikipedia article <a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)} ${ICON.ext}</a>, available under CC BY-SA 4.0.`;
  } catch (e) {
    main.querySelector('#article').innerHTML = `<p>This article couldn't be loaded. ${navigator.onLine ? 'Wikipedia may be busy; try again in a moment.' : 'You seem to be offline, and it has not been opened before on this device.'}</p><p><a href="https://en.m.wikipedia.org/wiki/${encodeURIComponent(c.wiki.replace(/ /g, '_'))}" target="_blank" rel="noopener">Open it on Wikipedia</a></p>`;
  }
}

function viewNotFound() {
  tabs('');
  main.innerHTML = `<div class="wrap"><div class="empty" style="margin-top:60px"><p>That page isn't here.</p><a class="btn dark" href="#/" style="margin-top:14px">Go to today</a></div></div>`;
}

// ---------- Sheets and toasts ----------
function openSheet(html, init) {
  const root = document.getElementById('sheet-root');
  const scrim = h('div', { class: 'sheet-scrim' });
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', html: `<div class="grab"></div>${html}` });
  const close = () => { scrim.remove(); sheet.remove(); };
  scrim.onclick = close;
  sheet.querySelectorAll('[data-close]').forEach((b) => (b.onclick = close));
  root.append(scrim, sheet);
  init?.(sheet, close);
  sheet.querySelector('button')?.focus();
}
function toast(text) { const t = h('div', { class: 'toast', role: 'status' }, text); document.body.append(t); setTimeout(() => t.remove(), 2200); }

// ---------- Running ----------
let current = null; // { controller, id }

async function startRun(id) {
  const x = byId[id];
  if (!x) return viewNotFound();
  if (current) current.controller.abort();
  const controller = new AbortController();
  current = { controller, id };
  const prior = store.runs(id);
  const practice = !!(x.oneShot && prior.some((r) => !r.practice));
  appRoot.hidden = true; runRoot.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  runRoot.innerHTML = '';
  const closeBtn = h('button', { class: 'run-close', type: 'button', 'aria-label': 'Stop and leave', html: ICON.close });
  const bar = h('span');
  const stage = h('div', { class: 'stage' });
  runRoot.append(
    h('div', { class: 'run-top' }, closeBtn, h('div', { class: 'x-name' }, displayTitle(x)), h('div', { style: 'width:40px' })),
    h('div', { class: 'run-bar' }, bar), stage);
  let started = false;
  closeBtn.onclick = () => {
    if (!started) { controller.abort(); leave(); return; }
    openSheet(`<h2 style="font-size:22px">Stop this run?</h2><p class="lede">Nothing from this run will be saved.</p><div class="btn-row" style="margin-top:18px"><button class="btn" data-close type="button">Keep going</button><button class="btn dark" id="confirm-stop" type="button">Stop</button></div>`, (sheet, close) => {
      sheet.querySelector('#confirm-stop').onclick = () => { close(); controller.abort(); leave(); };
    });
  };
  let lock = null;
  try { lock = await navigator.wakeLock?.request('screen'); } catch (e) { /* not available */ }
  const api = createRunAPI({
    stage, bar, signal: controller.signal, history: prior,
    usedFn: () => store.used(id), markUsedFn: (keys) => store.markUsed(id, keys),
    prefs: { get: (k, d) => store.pref(`${id}.${k}`, d), set: (k, v) => store.setPref(`${id}.${k}`, v) },
  });
  try {
    const intro = [x.intro, practice ? '<p class="callout plain">You have done this one before, so this run is practice. Your first result stays as the one that counts.</p>' : ''].join('');
    await api.screen({ eyebrow: `${x.minutes} min${isHidden(x) ? '' : ` · ${catLabel(x.category)}`}`, title: displayTitle(x), body: intro || esc(x.hook), button: 'Begin' });
    started = true;
    api.progress(0.02);
    const result = await x.run(api);
    if (!result) throw new Aborted();
    const run = { ...result, practice: practice || undefined, t: Date.now() };
    const rep = safeReport(x, run, [...prior, run]);
    store.addRun(id, { metrics: result.metrics, data: result.data, cond: result.cond, summary: rep.summary || result.summary, showed: practice ? null : rep.showed ?? null, practice: practice || undefined });
    current = null;
    lock?.release?.();
    exitRunView();
    location.replace(`#/x/${id}?fresh=1`);
  } catch (e) {
    lock?.release?.();
    if (!(e instanceof Aborted)) {
      console.error(e);
      stage.replaceChildren(h('div', { class: 'screen' }, h('h2', {}, 'Something went wrong'), h('div', { class: 'body' }, 'The experiment stopped unexpectedly. Nothing was saved.'), h('div', { class: 'foot' }, h('button', { class: 'btn dark block', type: 'button', onclick: leave }, 'Back'))));
    }
  }
}
function exitRunView() {
  runRoot.hidden = true; runRoot.innerHTML = ''; appRoot.hidden = false;
  document.documentElement.style.overflow = '';
}
function leave() {
  if (current) { current.controller.abort(); current = null; }
  exitRunView();
  if (location.hash.startsWith('#/run/')) { if (history.length > 1) history.back(); else location.replace('#/'); }
}

// ---------- Router ----------
function route() {
  const [path, query] = location.hash.replace(/^#/, '').split('?');
  const parts = (path || '/').split('/').filter(Boolean);
  if (parts[0] !== 'run' && current) { current.controller.abort(); current = null; exitRunView(); }
  if (parts[0] === 'run' && parts[1]) return startRun(parts[1]);
  exitRunView();
  const params = new URLSearchParams(query || '');
  if (!parts.length) viewToday();
  else if (parts[0] === 'notebook') viewNotebook();
  else if (parts[0] === 'x' && parts[1]) viewExperiment(parts[1], { fresh: params.get('fresh') === '1' });
  else if (parts[0] === 'library') viewLibrary();
  else if (parts[0] === 'c' && parts[1]) viewConcept(decodeURIComponent(parts[1]));
  else if (parts[0] === 'trends') viewTrends();
  else if (parts[0] === 'about') viewAbout();
  else viewNotFound();
  if (!params.get('fresh')) window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
