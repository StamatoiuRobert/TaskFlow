import mint from "./mint.json";
import ocean from "./ocean.json";
import amber from "./amber.json";
import christmas from "./christmas.json";
import gold from "./gold.json";
import burgundy from "./burgundy.json";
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
export const THEMES: ThemeFile[] = [mint, ocean, amber, christmas, gold, burgundy, highContrast];

export const DEFAULT_THEME_ID = "mint";

export const DEFAULT_THEME: ThemeFile = mint;

/** Every colour a palette needs, in file order. */
export const THEME_TOKENS = Object.keys(mint.light) as ThemeToken[];

export const MAX_CUSTOM_THEMES = 20;
const ID_PATTERN = /^[a-z0-9-]{1,32}$/;
const MAX_NAME = 40;
const MAX_DESCRIPTION = 200;

/**
 * Checks a theme file from outside the app (an imported JSON file, or one saved on the account) and returns
 * a clean copy: only the known colour keys, each one a plain colour the browser understands.
 * Throws an Error with a readable message otherwise.
 */
export function parseThemeFile(data: unknown): ThemeFile {
    if (!isObject(data)) throw new Error("A theme file must be a JSON object.");
    const { id, name, description } = data;
    if (typeof id !== "string" || !ID_PATTERN.test(id)) {
        throw new Error('"id" must be 1-32 lowercase letters, digits or dashes, e.g. "my-theme".');
    }
    if (typeof name !== "string" || !name.trim() || name.trim().length > MAX_NAME) {
        throw new Error(`"name" must be some text, at most ${MAX_NAME} characters.`);
    }
    if (description !== undefined && typeof description !== "string") {
        throw new Error('"description" must be text.');
    }
    return {
        id,
        name: name.trim(),
        description: (description ?? "").trim().slice(0, MAX_DESCRIPTION),
        light: parsePalette(data.light, "light"),
        dark: parsePalette(data.dark, "dark"),
    };
}

function parsePalette(palette: unknown, mode: "light" | "dark"): ThemeTokens {
    if (!isObject(palette)) throw new Error(`"${mode}" is missing: it should hold the ${mode} mode's colours.`);

    const missing = THEME_TOKENS.filter(key => typeof palette[key] !== "string");
    if (missing.length) throw new Error(`"${mode}" is missing ${list(missing)}.`);

    // A plain colour only: no var() (could point at anything) or url() (would load something)
    const invalid = THEME_TOKENS.filter(key => {
        const value = (palette[key] as string).trim();
        return /\b(var|url|env|attr)\s*\(/i.test(value) || !CSS.supports("color", value);
    });
    if (invalid.length) throw new Error(`"${mode}" has colours the browser doesn't understand: ${list(invalid)}.`);

    return Object.fromEntries(THEME_TOKENS.map(key => [key, (palette[key] as string).trim()])) as ThemeTokens;
}

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function list(keys: string[]) {
    const quoted = keys.map(k => `"${k}"`);
    return quoted.length > 4 ? `${quoted.slice(0, 4).join(", ")} and ${quoted.length - 4} more` : quoted.join(", ");
}
