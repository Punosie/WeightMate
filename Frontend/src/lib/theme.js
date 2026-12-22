import { useSyncExternalStore } from "react";

const KEY = "wm.theme";
const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const read = () => { try { return localStorage.getItem(KEY) ?? "auto"; } catch { return "auto"; } };

/** public/theme.js applies the saved choice before the first paint; this keeps it current. */
export const setTheme = (choice) => {
  try { if (choice === "auto") localStorage.removeItem(KEY); else localStorage.setItem(KEY, choice); } catch { /* storage is blocked */ }
  window.applyTheme?.();
  listeners.forEach((fn) => fn());
};
export const useTheme = () => useSyncExternalStore(subscribe, read, () => "auto");
