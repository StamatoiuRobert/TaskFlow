import mint from "./mint.json";
import ocean from "./ocean.json";
import amber from "./amber.json";
import christmas from "./christmas.json";
import gold from "./gold.json";
import highContrast from "./high-contrast.json";

/**
 * App themes. Each theme is one JSON file in this folder with a light and a dark palette.
 * The keys are the CSS variables from index.css without the "--" (e.g. "primary" → --primary),
 * and the values are any CSS colour (oklch(...) is used throughout).
 *
 * To add a theme: copy a JSON file, change id/name/description and the colours, and add it to THEMES.
 * A missing or misspelt key is a type error here.
 */
export type ThemeToken =
    | "background" | "foreground"
    | "card" | "card-foreground" | "popover" | "popover-foreground"
    | "primary" | "primary-foreground" | "secondary" | "secondary-foreground"
    | "muted" | "muted-foreground" | "accent" | "accent-foreground"
    | "destructive" | "border" | "input" | "ring"
    | "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5"
    | "sidebar" | "sidebar-foreground" | "sidebar-primary" | "sidebar-primary-foreground"
    | "sidebar-accent" | "sidebar-accent-foreground" | "sidebar-border" | "sidebar-ring"
    | "link" | "link-focused" | "field";

export type ThemeTokens = Record<ThemeToken, string>;

export type ThemeFile = {
    /** Lowercase letters, digits and dashes; saved on the account. */
    id: string;
    name: string;
    description: string;
    light: ThemeTokens;
    dark: ThemeTokens;
};

/** In carousel order. */
export const THEMES: ThemeFile[] = [mint, ocean, amber, christmas, gold, highContrast];

export const DEFAULT_THEME_ID = "mint";

/** The theme with this id, or the default one if there's none (e.g. a theme that was removed). */
export function findTheme(id: string | null | undefined): ThemeFile {
    return THEMES.find(t => t.id === id) ?? THEMES.find(t => t.id === DEFAULT_THEME_ID)!;
}
