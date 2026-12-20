// Building blocks for running an experiment: screens, questions, and timed responses.

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return el;
}
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const htmlNode = (x) => (x instanceof Node ? x : h('div', { html: x ?? '' }));

export class Aborted extends Error { constructor() { super('aborted'); this.name = 'Aborted'; } }

export function createRunAPI({ stage, bar, signal, history, usedFn, markUsedFn, prefs }) {
  const guard = () => { if (signal.aborted) throw new Aborted(); };
  const untilAbort = (p, cleanup) => new Promise((res, rej) => {
    if (signal.aborted) { cleanup?.(); return rej(new Aborted()); }
    const onAbort = () => { cleanup?.(); rej(new Aborted()); };
    signal.addEventListener('abort', onAbort, { once: true });
    p.then((v) => { signal.removeEventListener('abort', onAbort); res(v); }, (e) => { signal.removeEventListener('abort', onAbort); rej(e); });
  });

  const api = {
    h, esc, signal, history, prefs,
    used: usedFn, markUsed: markUsedFn,

    show(content, { cls = '' } = {}) {
      guard();
      stage.classList.toggle('allow-select', cls.includes('allow-select'));
      stage.replaceChildren(content instanceof Node ? content : h('div', { class: 'screen', html: content }));
      stage.scrollTop = 0;
      return stage.firstElementChild;
    },

    progress(f) { bar.style.width = `${Math.max(0, Math.min(1, f)) * 100}%`; },

    wait(ms) {
      let id; return untilAbort(new Promise((r) => { id = setTimeout(r, ms); }), () => clearTimeout(id));
    },

    /** Resolves just after the current content has been painted, with that time. */
    frame() {
      return untilAbort(new Promise((r) => requestAnimationFrame(() => requestAnimationFrame((t) => r(performance.now())))));
    },

    /** A page of text with one or two buttons. Resolves 'primary' or 'secondary'. */
    screen({ eyebrow, title, body, figure, button = 'Continue', secondary, hint, tone = 'dark' }) {
      const b1 = h('button', { class: `btn ${tone} block`, type: 'button' }, button);
      const b2 = secondary ? h('button', { class: 'btn block', type: 'button' }, secondary) : null;
      const el = h('div', { class: 'screen' },
        eyebrow && h('div', { class: 'eyebrow teal' }, eyebrow),
        title && h('h2', {}, title),
        body && h('div', { class: 'body', html: body }),
        figure && htmlNode(figure),
        h('div', { class: 'foot' }, b1, b2, hint && h('div', { class: 'hint' }, hint)));
      api.show(el);
      b1.focus({ preventScroll: true });
      return untilAbort(new Promise((r) => { b1.onclick = () => r('primary'); if (b2) b2.onclick = () => r('secondary'); }));
    },

    /** Pick one option. options: strings or {label, value, sub}. */
    choose({ eyebrow, title, body, figure, options, columns }) {
      const opts = options.map((o) => (typeof o === 'string' ? { label: o, value: o } : o));
      const list = h('div', { class: columns ? 'resp' : 'opt-list', style: columns ? `--n:${columns}` : '' });
      const el = h('div', { class: 'screen' },
        eyebrow && h('div', { class: 'eyebrow teal' }, eyebrow),
        title && h('h2', {}, title), body && h('div', { class: 'body', html: body }), figure && htmlNode(figure),
        h('div', { class: 'foot' }, list));
      api.show(el);
      return untilAbort(new Promise((r) => {
        for (const o of opts) {
          const b = h('button', { class: columns ? '' : 'opt', type: 'button' }, o.label, o.sub && h('div', { style: 'font-size:13px;color:var(--mute);margin-top:2px' }, o.sub));
          b.onclick = () => { b.setAttribute('aria-pressed', 'true'); setTimeout(() => r(o.value), 120); };
          list.append(b);
        }
      }));
    },

    /** A 1..n rating scale. Resolves the number. */
    scale({ eyebrow, title, body, n = 7, low = '', high = '', figure }) {
      const row = h('div', { class: 'scale', style: `--n:${n}` });
      const el = h('div', { class: 'screen' },
        eyebrow && h('div', { class: 'eyebrow teal' }, eyebrow),
        title && h('h2', {}, title), body && h('div', { class: 'body', html: body }), figure && htmlNode(figure),
        h('div', { class: 'foot' }, row, h('div', { class: 'scale-ends' }, h('span', {}, low), h('span', {}, high))));
      api.show(el);
      return untilAbort(new Promise((r) => {
        for (let i = 1; i <= n; i++) {
          const b = h('button', { type: 'button', 'aria-label': `${i} of ${n}` }, String(i));
          b.onclick = () => { b.setAttribute('aria-pressed', 'true'); setTimeout(() => r(i), 140); };
          row.append(b);
        }
      }));
    },

    /** A slider with a big readout. Resolves the value. */
    slider({ eyebrow, title, body, min = 0, max = 100, step = 1, value, format = (v) => v, label = '', button = 'Lock it in', figure }) {
      let v = value ?? Math.round((min + max) / 2 / step) * step;
      const out = h('div', { class: 'big-readout', 'aria-live': 'polite' }, format(v));
      const id = `sl${Math.random().toString(36).slice(2, 7)}`;
      const input = h('input', { id, class: 'range', type: 'range', min, max, step, value: v });
      input.oninput = () => { v = +input.value; out.textContent = format(v); };
      const go = h('button', { class: 'btn dark block', type: 'button' }, button);
      const el = h('div', { class: 'screen' },
        eyebrow && h('div', { class: 'eyebrow teal' }, eyebrow),
        title && h('h2', {}, title), body && h('div', { class: 'body', html: body }), figure && htmlNode(figure),
        h('div', { class: 'card pad', style: 'text-align:center' }, out, label && h('label', { for: id, style: 'font-size:13px;color:var(--mute)' }, label), input),
        h('div', { class: 'foot' }, go));
      api.show(el);
      return untilAbort(new Promise((r) => { go.onclick = () => r(v); }));
    },

    /** A typed answer. Resolves the trimmed text (or a number for type 'number'). */
    input({ eyebrow, title, body, placeholder = '', type = 'text', button = 'Continue', label = '', validate, suffix = '', figure }) {
      const id = `in${Math.random().toString(36).slice(2, 7)}`;
      const field = h('input', { id, class: 'field', type: type === 'number' ? 'text' : type, inputmode: type === 'number' ? 'decimal' : null, placeholder, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done' });
      const err = h('div', { class: 'feedback bad', 'aria-live': 'polite' });
      const go = h('button', { class: 'btn dark block', type: 'submit' }, button);
      const form = h('form', { class: 'screen', novalidate: true },
        eyebrow && h('div', { class: 'eyebrow teal' }, eyebrow),
        title && h('h2', {}, title), body && h('div', { class: 'body', html: body }), figure && htmlNode(figure),
        h('div', {}, label && h('label', { class: 'field-label', for: id }, label),
          h('div', { style: 'display:flex;align-items:center;gap:8px' }, field, suffix && h('span', { style: 'color:var(--mute);flex:none' }, suffix)), err),
        h('div', { class: 'foot' }, go));
      const el = form;
      api.show(el, { cls: 'allow-select' });
      setTimeout(() => field.focus(), 60);
      return untilAbort(new Promise((r) => {
        form.onsubmit = (e) => {
          e.preventDefault();
          let v = field.value.trim();
          if (type === 'number') { v = parseFloat(v.replace(/[, ]/g, '')); if (!isFinite(v)) { err.textContent = 'Please type a number.'; return; } }
          const msg = validate?.(v);
          if (msg) { err.textContent = msg; return; }
          r(v);
        };
      }));
    },

    /**
     * Wait for a timed response on any [data-v] element inside container (pointerdown, so no
     * click delay), or a mapped key. Resolves {v, rt}; v is null on timeout.
     */
    respond(container, { t0 = performance.now(), timeout = 0, keys = {} } = {}) {
      let cleanup = () => {};
      const p = new Promise((r) => {
        let timer;
        const done = (v, el) => {
          const rt = performance.now() - t0;
          cleanup();
          if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 120); }
          r({ v, rt });
        };
        const onDown = (e) => {
          const el = e.target.closest('[data-v]');
          if (!el || !container.contains(el)) return;
          e.preventDefault();
          done(el.dataset.v, el);
        };
        const onKey = (e) => {
          if (e.repeat) return;
          const v = keys[e.key.toLowerCase()];
          if (v != null) { e.preventDefault(); done(v, container.querySelector(`[data-v="${CSS.escape(v)}"]`)); }
        };
        container.addEventListener('pointerdown', onDown);
        window.addEventListener('keydown', onKey);
        if (timeout) timer = setTimeout(() => done(null, null), timeout);
        cleanup = () => { container.removeEventListener('pointerdown', onDown); window.removeEventListener('keydown', onKey); clearTimeout(timer); };
      });
      return untilAbort(p, () => cleanup());
    },

    /** Resolves when the element is clicked. */
    tap(el) {
      let fn; return untilAbort(new Promise((r) => { fn = () => r(); el.addEventListener('click', fn, { once: true }); }), () => el.removeEventListener('click', fn));
    },

    /** 3-2-1 before a timed block. */
    async countdown(label = 'Get ready') {
      const n = h('div', { class: 'countdown', 'aria-live': 'polite' }, '3');
      api.show(h('div', { class: 'screen', style: 'align-items:center;justify-content:center;text-align:center' }, h('div', { class: 'eyebrow' }, label), n));
      for (const k of ['3', '2', '1']) { n.textContent = k; await api.wait(650); }
    },

    /** Brief feedback text under a trial. */
    async feedback(el, text, tone = '') { el.className = `feedback ${tone}`; el.textContent = text; },

    toast(text) {
      const t = h('div', { class: 'toast', role: 'status' }, text);
      document.body.append(t); setTimeout(() => t.remove(), 2200);
    },
  };
  return api;
}

/** A full trial screen: an arena for the stimulus, a feedback line, and response buttons. */
export function trialLayout({ buttons = [], tall = false, top = '' }) {
  const arena = h('div', { class: 'arena' });
  const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const resp = h('div', { class: `resp${tall ? ' tall' : ''}`, style: `--n:${buttons.length || 1}` },
    buttons.map((b) => h('button', { type: 'button', 'data-v': b.v, style: b.style || '', 'aria-label': b.aria || null }, b.label)));
  const root = h('div', { class: 'screen', style: 'gap:8px;animation:none' }, top && h('div', { class: 'eyebrow', style: 'text-align:center' }, top), arena, fb, buttons.length ? resp : null);
  return { root, arena, fb, resp };
}

export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  const cols = ['#1F6F6B', '#B9D6D2', '#1C2321', '#C9A15C', '#E3EFED'];
  for (let i = 0; i < 36; i++) {
    const c = h('i');
    c.style.left = `${Math.random() * 100}%`; c.style.background = cols[i % cols.length];
    c.style.animationDelay = `${Math.random() * 0.4}s`; c.style.transform = `rotate(${Math.random() * 180}deg)`;
    box.append(c);
  }
  document.body.append(box); setTimeout(() => box.remove(), 2400);
}
