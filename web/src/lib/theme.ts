import type { router as appRouter } from "@/routes";

/**
 * Theme switching via the URL: `?theme=dark` or `?theme=light`.
 *
 * - The choice is remembered in localStorage, so it survives in-app navigation
 *   (links drop the query string) and page reloads.
 * - index.html runs the same check in a tiny inline script before the page is drawn,
 *   so there's no flash of the wrong theme on load. Keep the two in sync.
 * - Without a URL param or a remembered choice, the class written on <html> in
 *   index.html is left as it is.
 */
export type Theme = "light" | "dark";

const STORAGE_KEY = "theme";

function isTheme(value: unknown): value is Theme {
    return value === "light" || value === "dark";
}

/** The theme asked for in a query string such as "?theme=dark", or null if none/invalid. */
export function themeFromSearch(search: string): Theme | null {
    const value = new URLSearchParams(search).get("theme");
    return isTheme(value) ? value : null;
}

export function applyTheme(theme: Theme) {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme === "light");
}

/** Applies and remembers the theme from a query string, if it has one. */
function applyFromSearch(search: string) {
    const theme = themeFromSearch(search);
    if (!theme) return;
    applyTheme(theme);
    localStorage.setItem(STORAGE_KEY, theme);
}

/** Call once at startup: applies the theme now and whenever an in-app navigation adds ?theme=. */
export function initTheme(router: typeof appRouter) {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isTheme(stored)) applyTheme(stored);
    applyFromSearch(window.location.search);   // the URL wins over the remembered choice

    router.subscribe(state => applyFromSearch(state.location.search));
}

/** The theme on screen right now (read from <html>, which index.html and applyTheme keep up to date). */
export function currentTheme(): Theme {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

/** Applies and remembers a theme chosen in the UI (e.g. the theme switch button). */
export function setTheme(theme: Theme) {
    applyTheme(theme);
    localStorage.setItem(STORAGE_KEY, theme);
}
