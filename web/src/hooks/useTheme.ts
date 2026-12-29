import { useEffect, useRef, useSyncExternalStore } from "react";

import { savePreferences } from "@/api/userApis";
import { getThemeState, subscribeTheme } from "@/lib/theme";
import type { UserResponse } from "@/types/user";

/** The current theme, mode and resolved light/dark; re-renders when any of them changes. */
export function useThemeState() {
    return useSyncExternalStore(subscribeTheme, getThemeState);
}

const SAVE_DELAY_MS = 800;   // flicking through the carousel saves once, at the end

/**
 * Saves the theme on the account whenever it differs from what's saved there, wherever it was changed
 * (theme card, sun/moon button, ?theme=). A failed save isn't retried: the choice still applies in
 * this browser, and the next change tries again.
 */
export function useThemeSync(user: UserResponse | null, setUser: (user: UserResponse) => void) {
    const { themeId, mode } = useThemeState();
    const attempted = useRef<string | null>(null);

    useEffect(() => {
        if (!user || (user.themeId === themeId && user.themeMode === mode)) return;
        const key = `${user.id}:${themeId}:${mode}`;
        if (attempted.current === key) return;   // e.g. an API that ignores the fields: don't loop

        const timer = window.setTimeout(() => {
            attempted.current = key;
            savePreferences(user, { themeId, themeMode: mode }).then(setUser).catch(() => {});
        }, SAVE_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, [user, themeId, mode, setUser]);
}
