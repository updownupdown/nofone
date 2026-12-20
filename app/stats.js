// Small statistics helpers for single-person data.

export const sum = (a) => a.reduce((s, x) => s + x, 0);
export const mean = (a) => (a.length ? sum(a) / a.length : NaN);
export function median(a) {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export function sd(a) {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(sum(a.map((x) => (x - m) ** 2)) / (a.length - 1));
}
/** Least-squares slope and intercept of y on x. */
export function fit(xs, ys) {
  const n = xs.length; if (n < 2) return { slope: NaN, intercept: NaN, r: NaN };
  const mx = mean(xs), my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
  const slope = sxx ? sxy / sxx : NaN;
  return { slope, intercept: my - slope * mx, r: sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN };
}
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
/** Drop response times that are anticipations or lapses, then any beyond 2.5 SD. */
export function cleanRTs(rts, lo = 150, hi = 3000) {
  let a = rts.filter((x) => x >= lo && x <= hi);
  if (a.length > 6) { const m = mean(a), s = sd(a); a = a.filter((x) => Math.abs(x - m) <= 2.5 * s); }
  return a;
}
export function shuffle(a, rng = Math.random) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const pick = (a, rng = Math.random) => a[Math.floor(rng() * a.length)];
export const randInt = (lo, hi, rng = Math.random) => lo + Math.floor(rng() * (hi - lo + 1));
/** A seeded generator, for the daily pick. */
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export function pct(x, digits = 0) { return `${(x * 100).toFixed(digits)}%`; }
export const round = (x, d = 0) => { const k = 10 ** d; return Math.round(x * k) / k; };
export function fmtMs(x) { return `${Math.round(x)} ms`; }
/** Percentile rank of x in a normal distribution with mean m and sd s. */
export function normalPct(x, m, s) {
  const z = (x - m) / s, t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
