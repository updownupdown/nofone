// Reading Wikipedia articles for the library. Fetched live from Wikipedia, kept in the
// browser's cache so an article you have opened can be read again offline.

const API = 'https://en.wikipedia.org';
const CACHE = 'nofone-wiki-v1';
const memo = new Map();
const DROP = /^(see also|references|external links|notes|further reading|bibliography|sources|citations|footnotes|works cited|explanatory notes|notes and references|gallery)$/i;

async function getJson(url) {
  let cache = null;
  try { cache = await caches.open(CACHE); } catch (e) { /* no Cache API */ }
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`Wikipedia ${res.status}`);
    if (cache) cache.put(url, res.clone()).catch(() => {});
    return await res.json();
  } catch (err) {
    const hit = cache && (await cache.match(url));
    if (hit) return hit.json();
    throw err;
  }
}

/** Lead summary and the article's sections. */
export function article(title) {
  if (memo.has(title)) return memo.get(title);
  const key = encodeURIComponent(title.replace(/ /g, '_'));
  const job = (async () => {
    const [sum, full] = await Promise.allSettled([
      getJson(`${API}/api/rest_v1/page/summary/${key}?redirect=true`),
      getJson(`${API}/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&redirects=1&format=json&formatversion=2&origin=*&titles=${encodeURIComponent(title)}`),
    ]);
    const s = sum.status === 'fulfilled' ? sum.value : null;
    const page = full.status === 'fulfilled' ? full.value?.query?.pages?.[0] : null;
    if (!s && (!page || page.missing)) throw new Error('not found');
    const sections = [];
    let cur = { h: '', level: 1, p: [] };
    for (const raw of String(page?.extract || '').split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      const m = /^(={2,6})\s*(.+?)\s*\1$/.exec(line);
      if (m) { if (cur.p.length || cur.h) sections.push(cur); cur = { h: m[2], level: m[1].length, p: [] }; } else cur.p.push(line);
    }
    if (cur.p.length || cur.h) sections.push(cur);
    const kept = [];
    let dropLevel = 0;
    for (const sec of sections) {
      if (dropLevel && sec.level > dropLevel) continue;
      dropLevel = 0;
      if (DROP.test(sec.h)) { dropLevel = sec.level; continue; }
      if (sec.h && !sec.p.length && sec.level >= 3) continue;
      kept.push(sec);
    }
    const url = s?.content_urls?.mobile?.page || `https://en.m.wikipedia.org/wiki/${key}`;
    return {
      title: s?.title || page?.title || title,
      desc: s?.description || '',
      lead: s?.extract || '',
      thumb: /^https:\/\/upload\.wikimedia\.org\//.test(s?.thumbnail?.source || '') ? s.thumbnail.source : '',
      sections: kept,
      words: kept.reduce((n, x) => n + x.p.join(' ').split(/\s+/).length, 0),
      url: /^https:\/\/[a-z.]*wikipedia\.org\//.test(url) ? url : `https://en.m.wikipedia.org/wiki/${key}`,
    };
  })();
  memo.set(title, job);
  job.catch(() => memo.delete(title));
  return job;
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Article body: Wikipedia's summary set apart, then each section as a fold. */
export function articleHtml(a) {
  const lead = a.sections[0] && !a.sections[0].h ? a.sections[0] : null;
  const rest = lead ? a.sections.slice(1) : a.sections;
  // Fold subsections into their parent so the accordion stays short.
  const groups = [];
  for (const sec of rest) {
    if (sec.level <= 2 || !groups.length) groups.push({ h: sec.h, parts: [sec] });
    else groups[groups.length - 1].parts.push(sec);
  }
  const intro = (lead ? lead.p : a.lead ? [a.lead] : []).map((p) => `<p>${esc(p)}</p>`).join('');
  const folds = groups.filter((g) => g.parts.some((x) => x.p.length)).map((g) => `
    <details class="fold"><summary>${esc(g.h)}</summary><div class="fold-body prose">${g.parts.map((x, i) => `${i && x.h ? `<h3 class="sub-h">${esc(x.h)}</h3>` : ''}${x.p.map((p) => `<p>${esc(p)}</p>`).join('')}`).join('')}</div></details>`).join('');
  return { intro, folds };
}
