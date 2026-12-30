import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/*
 * The TaskFlow logo: a paper plane seen from above, nose down, is the T (its wings are the bar),
 * and the F is folded from the same paper. It takes the current theme's colours: the plane is the
 * main colour (--primary), the letters the text colour (--foreground), and the shading is mixed
 * from those, so it changes (and fades) with the theme. lib/favicon.ts draws the browser tab's icon
 * the same way; public/favicon.svg, the home-screen icons and public/brand/ are fixed copies in the
 * Mint colours, for places that can't follow the theme.
 */

type Palette = {
    wingLeft: string; wingRight: string;     // the wings' undersides, seen through
    plane: string; planeShade: string;       // the left and right halves of the plane
    letter: string; letterFold: string;      // the letters, and the F's folded corners
};

/** On the page: on --background (or a card, which is close to it). */
const ON_BACKGROUND: Palette = {
    wingLeft: "color-mix(in oklch, var(--primary) 30%, var(--background))",
    wingRight: "color-mix(in oklch, var(--primary) 45%, var(--background))",
    plane: "var(--primary)",
    planeShade: "color-mix(in oklch, var(--primary), black 22%)",
    letter: "var(--foreground)",
    letterFold: "color-mix(in oklch, var(--foreground) 55%, var(--background))",
};

/** On a tile of the main colour: one colour, --primary-foreground, in several strengths. */
const ON_PRIMARY: Palette = {
    wingLeft: "color-mix(in oklch, var(--primary-foreground) 32%, var(--primary))",
    wingRight: "color-mix(in oklch, var(--primary-foreground) 22%, var(--primary))",
    plane: "var(--primary-foreground)",
    planeShade: "color-mix(in oklch, var(--primary-foreground) 78%, var(--primary))",
    letter: "var(--primary-foreground)",
    letterFold: "color-mix(in oklch, var(--primary-foreground) 60%, var(--primary))",
};

// Colours go in style, not the fill attribute: var() and color-mix() aren't reliable in SVG attributes
const paint = (color: string): CSSProperties => ({ fill: color });

// Each facet is stroked in its own colour too, which closes the hairline seams between folds
function Facet({ d, color }: { d: string; color: string }) {
    return <path d={d} style={{ fill: color, stroke: color }} strokeWidth={0.15} strokeLinejoin="round" />;
}

function PlaneT({ p }: { p: Palette }) {
    return (
        <>
            <Facet d="M13 15.5 L3.27 13.5 L13 35.82 Z" color={p.wingLeft} />
            <Facet d="M21 15.5 L30.73 13.5 L21 35.82 Z" color={p.wingRight} />
            <Facet d="M13 6 L0 6 L3.27 13.5 L13 15.5 Z" color={p.plane} />
            <Facet d="M21 6 L34 6 L30.73 13.5 L21 15.5 Z" color={p.planeShade} />
            <Facet d="M13 6 L13 35.82 L17 45 L17 6 Z" color={p.plane} />
            <Facet d="M21 6 L21 35.82 L17 45 L17 6 Z" color={p.planeShade} />
        </>
    );
}

function FoldedF({ p }: { p: Palette }) {
    return (
        <>
            <path d="M39 6 H62 L57.86 15.5 H48 V45 L39 36 Z" style={paint(p.letter)} />
            <path d="M48 22 H57.5 L53.79 30.5 H48 Z" style={paint(p.letter)} />
            <path d="M39 6 L48 15.5 H39 Z" style={paint(p.letterFold)} />
            <path d="M48 22 L52.2 22 L48 30.5 Z" style={paint(p.letterFold)} />
        </>
    );
}

type Props = { className?: string };

/** The TF monogram on its own, on the page background. 62:41. */
export function LogoMark({ className }: Props) {
    return (
        <svg viewBox="0 5 62 41" className={className} aria-hidden="true">
            <PlaneT p={ON_BACKGROUND} />
            <FoldedF p={ON_BACKGROUND} />
        </svg>
    );
}

/** The app icon: the monogram on a tile of the theme's main colour. Square; give it a size. */
export function LogoTile({ className }: Props) {
    return (
        <span className={cn("flex shrink-0 items-center justify-center rounded-lg bg-primary", className)} aria-hidden="true">
            <svg viewBox="0 5 62 41" className="w-3/4">
                <PlaneT p={ON_PRIMARY} />
                <FoldedF p={ON_PRIMARY} />
            </svg>
        </span>
    );
}

// "ask" and "low" in Geist Bold, as outlines, so the logo looks the same without the font
const ASK = "M39.86 43.12Q35.6 43.12 32.9 41.14Q30.2 39.16 30.2 35.61Q30.2 31.96 32.49 29.98Q34.78 28 39.25 27.08L48.14 25.33Q48.14 22.66 46.93 21.29Q45.73 19.93 43.46 19.93Q41.25 19.93 40.02 20.93Q38.79 21.94 38.43 23.89L30.66 23.53Q31.43 19.01 34.75 16.67Q38.07 14.33 43.46 14.33Q49.63 14.33 52.74 17.26Q55.85 20.19 55.85 25.84V35.25Q55.85 36.43 56.24 36.82Q56.62 37.2 57.4 37.2H58.17V42.5Q57.81 42.6 57.01 42.71Q56.21 42.81 55.44 42.81Q53.8 42.81 52.38 42.24Q50.97 41.68 50.1 40.32Q49.22 38.95 49.22 36.43L49.89 36.95Q49.38 38.8 48.06 40.19Q46.75 41.57 44.67 42.35Q42.59 43.12 39.86 43.12ZM41.72 37.82Q43.62 37.82 45.06 37.08Q46.5 36.33 47.32 34.89Q48.14 33.45 48.14 31.5V30.16L41.87 31.5Q40.02 31.86 39.07 32.71Q38.12 33.55 38.12 34.89Q38.12 36.28 39.04 37.05Q39.97 37.82 41.72 37.82ZM72.46 43.12Q67.99 43.12 65.13 41.91Q62.28 40.7 60.84 38.62Q59.4 36.54 59.19 33.81L67.01 33.55Q67.37 35.51 68.6 36.59Q69.84 37.67 72.46 37.67Q74.51 37.67 75.62 36.97Q76.72 36.28 76.72 34.89Q76.72 34.02 76.31 33.45Q75.9 32.89 74.72 32.45Q73.54 32.01 71.22 31.65Q66.91 30.88 64.46 29.83Q62.02 28.77 61.02 27.15Q60.02 25.54 60.02 23.17Q60.02 19.21 63.1 16.77Q66.19 14.33 72.3 14.33Q76.47 14.33 79.12 15.56Q81.76 16.8 83.12 18.95Q84.49 21.11 84.69 23.79L76.98 24.1Q76.93 22.81 76.39 21.83Q75.85 20.86 74.82 20.32Q73.79 19.78 72.2 19.78Q70.14 19.78 69.06 20.63Q67.99 21.47 67.99 22.86Q67.99 23.89 68.42 24.53Q68.86 25.18 69.96 25.59Q71.07 26 72.92 26.25Q77.29 26.87 79.86 27.95Q82.43 29.03 83.54 30.7Q84.64 32.37 84.64 34.79Q84.64 38.8 81.38 40.96Q78.11 43.12 72.46 43.12ZM88.45 42.5V6H96.16V26.25L106.39 14.95H115.64L104.95 26.31L115.95 42.5H107.52L99.96 30.68L96.16 34.74V42.5Z";
const LOW = "M32.4 42.5Q29 42.5 27.1 40.8Q25.2 39.11 25.2 35.3V6H32.91V34.48Q32.91 35.71 33.48 36.23Q34.04 36.74 35.12 36.74H36.97V42.5ZM52.24 43.12Q48.03 43.12 44.89 41.34Q41.75 39.57 40.01 36.33Q38.26 33.09 38.26 28.72Q38.26 24.35 40.01 21.14Q41.75 17.93 44.89 16.13Q48.03 14.33 52.24 14.33Q56.46 14.33 59.59 16.13Q62.73 17.93 64.48 21.14Q66.22 24.35 66.22 28.72Q66.22 33.09 64.48 36.33Q62.73 39.57 59.59 41.34Q56.46 43.12 52.24 43.12ZM52.24 37.2Q55.12 37.2 56.71 34.97Q58.31 32.73 58.31 28.72Q58.31 24.71 56.71 22.48Q55.12 20.24 52.24 20.24Q49.36 20.24 47.77 22.48Q46.17 24.71 46.17 28.72Q46.17 32.73 47.77 34.97Q49.36 37.2 52.24 37.2ZM75.84 42.5 67.66 14.95H75.43L80.16 33.61L85.25 14.95H91.52L96.61 33.61L101.39 14.95H109.15L100.98 42.5H93.47L88.38 25.28L83.29 42.5Z";

/** The full logo, "TaskFlow" with the plane T and the folded F, on the page background. About 5.3:1; size it by height. */
export function Wordmark({ className }: Props) {
    const p = ON_BACKGROUND;
    return (
        <svg viewBox="0 3 229.4 43" className={className} role="img" aria-label="TaskFlow">
            <PlaneT p={p} />
            <path d={ASK} style={paint(p.letter)} />
            <g transform="translate(80.95 0)"><FoldedF p={p} /></g>
            <g transform="translate(119.95 0)"><path d={LOW} style={paint(p.letter)} /></g>
        </svg>
    );
}
