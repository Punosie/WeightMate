let items = [];
let next = 0;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

export const toasts = { subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }, read: () => items };
export const dismiss = (id) => { items = items.filter((t) => t.id !== id); emit(); };
/** `action` is { label, run }, for example Undo. */
export const toast = (message, { tone = "good", action } = {}) => {
  const id = next++;
  items = [...items.slice(-2), { id, message, tone, action }];
  emit();
  setTimeout(() => dismiss(id), action || tone === "bad" ? 8000 : 4000);
};
