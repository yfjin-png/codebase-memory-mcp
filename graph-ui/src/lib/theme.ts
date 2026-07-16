/* Theme (color scheme) selection: dark (default), light, or follow the OS.
 * The resolved scheme is applied as <html data-theme="dark|light">, which the
 * CSS custom properties in globals.css key off. A window event lets non-CSS
 * consumers (e.g. the 3D graph canvas) react to changes. */

export type ThemeMode = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

const STORAGE_KEY = "cbm-theme";
export const THEME_CHANGE_EVENT = "cbm-theme-change";

const LIGHT_QUERY = "(prefers-color-scheme: light)";

export function getStoredTheme(): ThemeMode {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "dark" || v === "light" || v === "system") return v;
  } catch { /* ignore */ }
  return "dark"; /* preserve the existing look for anyone who never opts in */
}

function prefersLight(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.(LIGHT_QUERY).matches;
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === "system") return prefersLight() ? "light" : "dark";
  return mode;
}

/** Apply the resolved scheme to <html> and notify listeners. */
export function applyTheme(mode: ThemeMode): void {
  const resolved = resolveTheme(mode);
  document.documentElement.dataset.theme = resolved;
  try {
    window.dispatchEvent(
      new CustomEvent(THEME_CHANGE_EVENT, { detail: { mode, resolved } }),
    );
  } catch { /* ignore */ }
}

/** Persist the chosen mode and apply it immediately. */
export function setStoredTheme(mode: ThemeMode): void {
  try { localStorage.setItem(STORAGE_KEY, mode); } catch { /* ignore */ }
  applyTheme(mode);
}

/** Apply the stored theme and keep "system" in sync with OS changes.
 * Call once, as early as possible, to avoid a flash of the wrong scheme. */
export function initTheme(): void {
  applyTheme(getStoredTheme());
  window.matchMedia?.(LIGHT_QUERY).addEventListener?.("change", () => {
    if (getStoredTheme() === "system") applyTheme("system");
  });
}
