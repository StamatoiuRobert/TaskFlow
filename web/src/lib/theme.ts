import type { router as appRouter } from "@/routes";
import { DEFAULT_THEME, DEFAULT_THEME_ID, parseThemeFile, THEMES, type ThemeFile } from "@/themes";
import { paintFavicon } from "@/lib/favicon";

/**
 * The app's colours: a theme (a built-in one from src/themes/*.json, or one the user imported) in light
 * or dark mode.
 *
 * - Applying a theme writes its colours as CSS variables on <html> (they override index.css) and
 *   sets the `dark` / `light` class, so Tailwind's dark: variant keeps working.
 * - The choice is cached in localStorage under "themePrefs", colours included, so index.html can paint
 *   the right theme before the app loads (no flash). Keep its inline script in sync with this file.
 * - Imported themes are cached under "customThemes" and saved on the account (see ThemeCard).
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
    /** Imported themes, after the built-in ones in the carousel. */
    customThemes: ThemeFile[];
};

const PREFS_KEY = "themePrefs";
const CUSTOM_KEY = "customThemes";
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

/** The valid themes from a list that came from outside (the account, localStorage); the rest are skipped. */
export function parseThemeList(data: unknown): ThemeFile[] {
    if (!Array.isArray(data)) return [];
    const themes: ThemeFile[] = [];
    for (const item of data) {
        try {
            const theme = parseThemeFile(item);
            if (!isBuiltIn(theme.id) && !themes.some(t => t.id === theme.id)) themes.push(theme);
        } catch {
            // not a valid theme: leave it out
        }
    }
    return themes;
}

export function isBuiltIn(id: string) {
    return THEMES.some(t => t.id === id);
}

function readJson(key: string): unknown {
    try {
        return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
        return null;   // unreadable: as if there was nothing
    }
}

function readStored(): { themeId: string; mode: ThemeMode } {
    const stored = readJson(PREFS_KEY) as { themeId?: unknown; mode?: unknown } | null;
    if (typeof stored?.themeId === "string" && isThemeMode(stored.mode)) {
        return { themeId: stored.themeId, mode: stored.mode };
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    return { themeId: DEFAULT_THEME_ID, mode: isMode(legacy) ? legacy : "light" };
}

function find(id: string, customThemes: ThemeFile[]): ThemeFile {
    return THEMES.find(t => t.id === id) ?? customThemes.find(t => t.id === id) ?? DEFAULT_THEME;
}

let state: ThemeState = (() => {
    const stored = readStored();
    const customThemes = parseThemeList(readJson(CUSTOM_KEY));
    return {
        themeId: find(stored.themeId, customThemes).id,
        mode: stored.mode,
        resolved: resolve(stored.mode),
        customThemes,
    };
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

/** Built-in themes first, then imported ones. */
export function allThemes(s: ThemeState = state): ThemeFile[] {
    return [...THEMES, ...s.customThemes];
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
    // Native parts (scrollbars, form controls, autofill) and the browser itself follow this; see index.html
    root.style.colorScheme = resolved;
    root.dataset.theme = theme.id;
    for (const [key, value] of Object.entries(theme[resolved])) {
        root.style.setProperty(`--${key}`, value);
    }
    paintFavicon(theme[resolved].primary, theme[resolved]["primary-foreground"]);
}

function commit(
    themeId: string,
    mode: ThemeMode,
    { fade, force = false, customThemes = state.customThemes }: { fade: boolean; force?: boolean; customThemes?: ThemeFile[] },
) {
    const theme = find(themeId, customThemes);
    const resolved = resolve(mode);
    const unchanged = theme.id === state.themeId && mode === state.mode && resolved === state.resolved;
    if (!force && unchanged && customThemes === state.customThemes) return;

    if (!unchanged || force) {
        if (fade) startFade();
        paint(theme, resolved);
        localStorage.setItem(PREFS_KEY, JSON.stringify({ themeId: theme.id, mode, light: theme.light, dark: theme.dark }));
        localStorage.removeItem(LEGACY_KEY);
    }

    state = { themeId: theme.id, mode, resolved, customThemes };
    listeners.forEach(listener => listener());
}

/** Changes the theme and/or the mode; fades by default. */
export function setThemePrefs(changes: { themeId?: string; mode?: ThemeMode }, { fade = true } = {}) {
    commit(changes.themeId ?? state.themeId, changes.mode ?? state.mode, { fade });
}

/**
 * Replaces the imported themes (e.g. after an import, a removal, or loading them from the account).
 * If the theme on screen was removed, falls back to the default; if it changed, repaints it.
 */
export function setCustomThemes(customThemes: ThemeFile[], { fade = true } = {}) {
    const current = find(state.themeId, customThemes);
    const before = find(state.themeId, state.customThemes);
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(customThemes));
    commit(current.id, state.mode, { fade, customThemes, force: current !== before });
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
