// Charts drawn as SVG strings. Colours follow the app's palette; text uses Outfit.

export const C = {
  ink: '#1C2321', ink2: '#3B4643', mute: '#56605D', faint: '#8A9592', line: '#DFE4E1', grid: '#EDF0EE',
  teal: '#1F6F6B', tealL: '#E3EFED', tealM: '#B9D6D2', red: '#8B2E2E', redL: '#F6E3E1', green: '#1F5F43', amber: '#B07A1E', blue: '#2F5FB3',
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (x, y, s, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.size || 11}" fill="${o.fill || C.mute}" font-family="Outfit, sans-serif"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.weight ? ` font-weight="${o.weight}"` : ''}${o.base ? ` dominant-baseline="${o.base}"` : ''}>${esc(s)}</text>`;

function niceTicks(lo, hi, n = 4) {
  if (!(hi > lo)) { hi = lo + 1; }
  const raw = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw) || raw;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(+v.toFixed(10));
  return out;
}

/**
 * Values over runs. points: [{y, label}] oldest first.
 * band: [lo, hi] typical range, drawn as a pale strip.
 */
export function lineChart({ points, band, fmt = (v) => v, w = 330, h = 190, yMin, yMax, aria = '', ref }) {
  const ys = points.map((p) => p.y).concat(band || []).concat(ref != null ? [ref] : []);
  let lo = yMin ?? Math.min(...ys), hi = yMax ?? Math.max(...ys);
  if (hi === lo) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.12; if (yMin == null) lo -= pad; if (yMax == null) hi += pad;
  const ticks = niceTicks(lo, hi, 3); lo = Math.min(lo, ticks[0]); hi = Math.max(hi, ticks[ticks.length - 1]);
  // Leave room for the widest tick label (about 6px a character at 11px Outfit).
  const L = Math.max(34, 12 + Math.max(...ticks.map((t) => String(fmt(t)).length)) * 6), R = w - 10, Tp = 12, B = h - 24;
  const X = (i) => (points.length === 1 ? (L + R) / 2 : L + 8 + (i * (R - L - 16)) / (points.length - 1));
  const Y = (v) => Tp + (1 - (v - lo) / (hi - lo)) * (B - Tp);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(aria)}">`;
  if (band) s += `<rect x="${L}" y="${Y(band[1]).toFixed(1)}" width="${R - L}" height="${(Y(band[0]) - Y(band[1])).toFixed(1)}" fill="${C.tealL}"/>`;
  for (const t of ticks) s += `<line x1="${L}" x2="${R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="${C.grid}"/>` + T(L - 6, Y(t), fmt(t), { anchor: 'end', base: 'central' });
  if (ref != null) s += `<line x1="${L}" x2="${R}" y1="${Y(ref).toFixed(1)}" y2="${Y(ref).toFixed(1)}" stroke="${C.faint}" stroke-dasharray="3 4"/>`;
  if (points.length > 1) s += `<path d="${points.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join('')}" fill="none" stroke="${C.teal}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
  points.forEach((p, i) => {
    const last = i === points.length - 1;
    s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${last ? 5 : 3.5}" fill="${last ? C.teal : '#fff'}" stroke="${C.teal}" stroke-width="1.6"/>`;
  });
  const idx = points.length <= 3 ? points.map((_, i) => i) : [0, Math.round((points.length - 1) / 2), points.length - 1];
  for (const i of [...new Set(idx)]) if (points[i].label) s += T(X(i), h - 6, points[i].label, { anchor: 'middle' });
  return s + '</svg>';
}

/** Vertical bars for a few conditions. items: [{label, value, color, sub}] */
export function bars({ items, fmt = (v) => v, w = 330, h = 190, max, min = 0, aria = '', ref }) {
  const hi = max ?? (Math.max(...items.map((d) => d.value), ref ?? -Infinity) * 1.15 || 1);
  const L = 12, R = w - 12, Tp = 22, B = h - (items.some((d) => d.sub) ? 38 : 24);
  const n = items.length, gap = 14, bw = Math.min(70, (R - L - gap * (n - 1)) / n);
  const total = n * bw + (n - 1) * gap, x0 = (w - total) / 2;
  const Y = (v) => B - ((Math.max(min, v) - min) / (hi - min)) * (B - Tp);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(aria)}">`;
  s += `<line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="${C.line}"/>`;
  if (ref != null) s += `<line x1="${L}" x2="${R}" y1="${Y(ref).toFixed(1)}" y2="${Y(ref).toFixed(1)}" stroke="${C.faint}" stroke-dasharray="3 4"/>`;
  items.forEach((d, i) => {
    const x = x0 + i * (bw + gap), y = Y(d.value);
    s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, B - y).toFixed(1)}" rx="6" fill="${d.color || C.teal}"/>`;
    s += T(x + bw / 2, y - 7, fmt(d.value), { anchor: 'middle', fill: C.ink, weight: 600, size: 12 });
    s += T(x + bw / 2, B + 15, d.label, { anchor: 'middle', fill: C.ink2, size: 12 });
    if (d.sub) s += T(x + bw / 2, B + 30, d.sub, { anchor: 'middle', size: 11 });
  });
  return s + '</svg>';
}

/** A number line with labelled marks. marks: [{v, label, color, shape: 'dot'|'ring'|'tri', below}] */
export function numberLine({ min, max, marks, fmt = (v) => v, w = 330, h = 104, aria = '' }) {
  const L = 14, R = w - 14, Y0 = 54;
  const X = (v) => L + ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * (R - L);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(aria)}">`;
  s += `<line x1="${L}" x2="${R}" y1="${Y0}" y2="${Y0}" stroke="#CBD3CF" stroke-width="2" stroke-linecap="round"/>`;
  s += T(L, Y0 + 40, fmt(min)) + T(R, Y0 + 40, fmt(max), { anchor: 'end' });
  // Spread labels that would collide.
  const placed = [];
  for (const m of [...marks].sort((a, b) => a.v - b.v)) {
    const x = X(m.v), color = m.color || C.ink;
    if (m.shape === 'ring') s += `<circle cx="${x.toFixed(1)}" cy="${Y0}" r="6" fill="#fff" stroke="${color}" stroke-width="2"/>`;
    else if (m.shape === 'tri') s += `<path d="M${x.toFixed(1)} ${Y0 + 8} l-6 10 h12 z" fill="${color}"/>`;
    else s += `<circle cx="${x.toFixed(1)}" cy="${Y0}" r="6" fill="${color}"/>`;
    const below = m.below ?? m.shape === 'tri';
    let ly = below ? Y0 + 32 : Y0 - 16;
    const clash = placed.find((p) => p.below === below && Math.abs(p.x - x) < 58);
    if (clash) ly += below ? 0 : -14;
    placed.push({ x, below });
    const anchor = x < L + 30 ? 'start' : x > R - 30 ? 'end' : 'middle';
    s += T(x, ly, m.label, { anchor, fill: color, weight: 600 });
  }
  return s + '</svg>';
}

/** Scatter with an optional fitted line. points: [{x, y, color}] */
export function scatter({ points, line, xTicks, fmtX = (v) => v, fmtY = (v) => v, w = 330, h = 200, xLabel = '', yLabel = '', aria = '', yMin, yMax, xMin, xMax, lines = [] }) {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  let x0 = xMin ?? Math.min(...xs), x1 = xMax ?? Math.max(...xs), y0 = yMin ?? Math.min(...ys), y1 = yMax ?? Math.max(...ys);
  if (x1 === x0) x1 = x0 + 1; if (y1 === y0) y1 = y0 + 1;
  const yp = (y1 - y0) * 0.1; if (yMin == null) y0 -= yp; if (yMax == null) y1 += yp;
  const yt = niceTicks(y0, y1, 3); y0 = Math.min(y0, yt[0]); y1 = Math.max(y1, yt[yt.length - 1]);
  const L = 44, R = w - 12, Tp = 10, B = h - 34;
  const X = (v) => L + 6 + ((v - x0) / (x1 - x0)) * (R - L - 12), Y = (v) => Tp + (1 - (v - y0) / (y1 - y0)) * (B - Tp);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(aria)}">`;
  for (const t of yt) s += `<line x1="${L}" x2="${R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="${C.grid}"/>` + T(L - 6, Y(t), fmtY(t), { anchor: 'end', base: 'central' });
  for (const t of xTicks || [x0, x1]) s += T(X(t), B + 15, fmtX(t), { anchor: 'middle' });
  if (xLabel) s += T((L + R) / 2, h - 3, xLabel, { anchor: 'middle', size: 11 });
  if (yLabel) s += T(4, Tp + 2, yLabel, { size: 11, base: 'hanging' });
  const allLines = line ? [{ ...line, color: line.color || C.teal }, ...lines] : lines;
  for (const ln of allLines) {
    if (!isFinite(ln.slope)) continue;
    const a = ln.from ?? x0, b = ln.to ?? x1;
    s += `<line x1="${X(a).toFixed(1)}" y1="${Y(ln.intercept + ln.slope * a).toFixed(1)}" x2="${X(b).toFixed(1)}" y2="${Y(ln.intercept + ln.slope * b).toFixed(1)}" stroke="${ln.color}" stroke-width="2" ${ln.dash ? 'stroke-dasharray="4 4"' : ''} opacity=".85"/>`;
  }
  for (const p of points) s += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${p.r || 4}" fill="${p.fill || '#fff'}" stroke="${p.color || C.teal}" stroke-width="1.6"/>`;
  return s + '</svg>';
}

/** Small multiples of percent-correct by a category, as a line. */
export function profile({ xs, series, fmtX = (v) => v, w = 330, h = 180, yLabel = '', aria = '', yMax = 1, fmtY = (v) => `${Math.round(v * 100)}%` }) {
  const L = 40, R = w - 12, Tp = 10, B = h - 28;
  const X = (i) => L + 8 + (i * (R - L - 16)) / Math.max(1, xs.length - 1), Y = (v) => Tp + (1 - v / yMax) * (B - Tp);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(aria)}">`;
  for (const t of [0, yMax / 2, yMax]) s += `<line x1="${L}" x2="${R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="${C.grid}"/>` + T(L - 6, Y(t), fmtY(t), { anchor: 'end', base: 'central' });
  xs.forEach((x, i) => { s += T(X(i), B + 16, fmtX(x), { anchor: 'middle' }); });
  if (yLabel) s += T(4, Tp, yLabel, { size: 11, base: 'hanging' });
  for (const sr of series) {
    const pts = sr.values.map((v, i) => (v == null ? null : [X(i), Y(v)])).filter(Boolean);
    if (pts.length > 1) s += `<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('')}" fill="none" stroke="${sr.color || C.teal}" stroke-width="2.2" ${sr.dash ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round"/>`;
    for (const p of pts) s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="#fff" stroke="${sr.color || C.teal}" stroke-width="1.6"/>`;
  }
  return s + '</svg>';
}

export function legend(items) {
  return `<div class="legend">${items.map((i) => `<span><i style="background:${i.color}${i.dash ? ';opacity:.6' : ''}"></i>${esc(i.label)}</span>`).join('')}</div>`;
}
