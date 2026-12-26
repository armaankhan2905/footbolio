// A tiny message bus, so features can react to the match without knowing each other.
const bus = new EventTarget();
export const emit = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));
export const on = (name, fn) => bus.addEventListener(name, (e) => fn(e.detail));

export const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(`matchday:${key}`)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(`matchday:${key}`, JSON.stringify(value)); } catch { /* private mode */ }
  },
};
