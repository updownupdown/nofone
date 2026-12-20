// Everything stays on this device, in localStorage. One key holds the whole notebook.

const KEY = 'nofone.v1';
const empty = () => ({ v: 1, created: Date.now(), runs: {}, used: {}, prefs: {} });

let data = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object' || !d.runs) return empty();
    d.used ||= {}; d.prefs ||= {};
    return d;
  } catch (e) { return empty(); }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { console.warn('Could not save', e); }
}

export const store = {
  /** Every run of one experiment, oldest first. */
  runs(id) { return (data.runs[id] || []).slice(); },
  last(id) { const r = data.runs[id]; return r && r.length ? r[r.length - 1] : null; },
  count(id) { return (data.runs[id] || []).length; },
  allRuns() {
    const out = [];
    for (const [id, list] of Object.entries(data.runs)) for (const r of list) out.push({ id, ...r });
    return out.sort((a, b) => a.t - b.t);
  },
  addRun(id, run) {
    (data.runs[id] ||= []).push({ t: Date.now(), ...run });
    save();
  },
  deleteRun(id, t) {
    if (!data.runs[id]) return;
    data.runs[id] = data.runs[id].filter((r) => r.t !== t);
    if (!data.runs[id].length) delete data.runs[id];
    save();
  },
  /** Items an experiment has already shown (questions, word lists), so repeats stay fresh. */
  used(id) { return (data.used[id] || []).slice(); },
  markUsed(id, keys) {
    const set = new Set(data.used[id] || []);
    for (const k of keys) set.add(k);
    data.used[id] = [...set];
    save();
  },
  resetUsed(id) { delete data.used[id]; save(); },
  pref(k, fallback) { return k in data.prefs ? data.prefs[k] : fallback; },
  setPref(k, v) { data.prefs[k] = v; save(); },
  exportJSON() { return JSON.stringify(data, null, 1); },
  importJSON(text) {
    const d = JSON.parse(text);
    if (!d || typeof d !== 'object' || !d.runs || typeof d.runs !== 'object') throw new Error('That file is not an N of One notebook.');
    d.used ||= {}; d.prefs ||= {};
    data = d; save();
  },
  clear() { data = empty(); save(); },
  created() { return data.created; },
};
