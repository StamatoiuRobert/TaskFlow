import type { router as appRouter } from "@/routes";
import { DEFAULT_THEME_ID, findTheme, type ThemeFile } from "@/themes";

/**
 * The app's colours: a preset theme (src/themes/*.json) in light or dark mode.
 *
 * - Applying a theme writes its colours as CSS variables on <html> (they override index.css) and
 *   sets the `dark` / `light` class, so Tailwind's dark: variant keeps working.
 * - The choice is cached in localStorage under "themePrefs", colours included, so index.html can paint
 *   the right theme before the app loads (no flash). Keep its inline script in sync with this file.
 * - "system" mode follows the operating system's light/dark setting, live.
 * - `?theme=dark` / `?theme=light` in the URL switches the mode (handy for testing).
 * - Saving the choice on the account is done by useThemeSync (hooks/useTheme.ts).
 */
export type Mode = "light" | "dark";
export type ThemeMode = Mode | "system";

export type ThemeState = {
    themeId: string;
    mode: ThemeMode;
    /** What's on screen: "system" resolved to light or dark. */
    resolved: Mode;
};

const PREFS_KEY = "themePrefs";
const LEGACY_KEY = "theme";   // before themes: just "light" / "dark"
const FADE_MS = 500;          // keep in sync with html.theme-fade in index.css

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function isMode(value: unknown): value is Mode {
    return value === "light" || value === "dark";
}

export function isThemeMode(value: unknown): value is ThemeMode {
    return isMode(value) || value === "system";
}

function resolve(mode: ThemeMode): Mode {
    return mode === "system" ? (darkQuery.matches ? "dark" : "light") : mode;
}

function readStored(): { themeId: string; mode: ThemeMode } {
    try {
        const stored = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "null");
        if (typeof stored?.themeId === "string" && isThemeMode(stored.mode)) {
            return { themeId: stored.themeId, mode: stored.mode };
        }
    } catch {
        // unreadable: start from the defaults
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    return { themeId: DEFAULT_THEME_ID, mode: isMode(legacy) ? legacy : "light" };
}

let state: ThemeState = (() => {
    const stored = readStored();
    return { themeId: findTheme(stored.themeId).id, mode: stored.mode, resolved: resolve(stored.mode) };
})();

const listeners = new Set<() => void>();

/** For useSyncExternalStore. */
export function subscribeTheme(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export function getThemeState(): ThemeState {
    return state;
}

let fadeTimer: number | undefined;

/** Colours change over 0.5 s while html.theme-fade is set (index.css transitions the colour variables). */
function startFade() {
    const root = document.documentElement;
    root.classList.add("theme-fade");
    window.clearTimeout(fadeTimer);
    fadeTimer = window.setTimeout(() => root.classList.remove("theme-fade"), FADE_MS);
}

function paint(theme: ThemeFile, resolved: Mode) {
    const root = document.documentElement;
    root.classList.toggle("dark", resolved === "dark");
    root.classList.toggle("light", resolved === "light");
    root.dataset.theme = theme.id;
    for (const [key, value] of Object.entries(theme[resolved])) {
        root.style.setProperty(`--${key}`, value);
    }
}

function commit(themeId: string, mode: ThemeMode, { fade, force = false }: { fade: boolean; force?: boolean }) {
    const theme = findTheme(themeId);
    const resolved = resolve(mode);
    if (!force && theme.id === state.themeId && mode === state.mode && resolved === state.resolved) return;

    if (fade) startFade();
    paint(theme, resolved);
    localStorage.setItem(PREFS_KEY, JSON.stringify({ themeId: theme.id, mode, light: theme.light, dark: theme.dark }));
    localStorage.removeItem(LEGACY_KEY);

    state = { themeId: theme.id, mode, resolved };
    listeners.forEach(listener => listener());
}

/** Changes the theme and/or the mode; fades by default. */
export function setThemePrefs(changes: { themeId?: string; mode?: ThemeMode }, { fade = true } = {}) {
    commit(changes.themeId ?? state.themeId, changes.mode ?? state.mode, { fade });
}

/** Takes the theme saved on the account, if there is one (no fade: it's part of loading the app). */
export function adoptSavedTheme(saved: { themeId: string | null; themeMode: string | null }) {
    if (!saved.themeId && !saved.themeMode) return;
    setThemePrefs(
        { themeId: saved.themeId ?? undefined, mode: isThemeMode(saved.themeMode) ? saved.themeMode : undefined },
        { fade: false },
    );
}

/** The mode asked for in a query string such as "?theme=dark", or null if none/invalid. */
function modeFromSearch(search: string): Mode | null {
    const value = new URLSearchParams(search).get("theme");
    return isMode(value) ? value : null;
}

function applyFromSearch(search: string) {
    const mode = modeFromSearch(search);
    if (mode) setThemePrefs({ mode }, { fade: false });
}

/** Call once at startup. */
export function initTheme(router: typeof appRouter) {
    // Repaint from the theme files: the cached colours index.html used may be from an older version
    commit(state.themeId, state.mode, { fade: false, force: true });
    applyFromSearch(window.location.search);   // the URL wins over the remembered choice

    router.subscribe(s => applyFromSearch(s.location.search));
    darkQuery.addEventListener("change", () => {
        if (state.mode === "system") commit(state.themeId, "system", { fade: true });
    });
}
