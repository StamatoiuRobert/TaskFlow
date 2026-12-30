/*
 * The browser tab's icon, in the current theme's colours: the logo (components/brand/Logo.tsx) on a
 * tile of the main colour. lib/theme.ts calls this whenever it paints a theme. public/favicon.svg is
 * the same icon in the Mint colours, shown until then and wherever scripts don't run.
 */

// The monogram's shapes (viewBox 0 5 62 41) and how strongly each shows --primary-foreground
const SHAPES: [d: string, opacity: number][] = [
    ["M13 15.5 L3.27 13.5 L13 35.82 Z", 0.32],          // wing undersides
    ["M21 15.5 L30.73 13.5 L21 35.82 Z", 0.22],
    ["M13 6 L0 6 L3.27 13.5 L13 15.5 Z", 1],             // the plane, left half
    ["M13 6 L13 35.82 L17 45 L17 6 Z", 1],
    ["M21 6 L34 6 L30.73 13.5 L21 15.5 Z", 0.78],        // the plane, right half
    ["M21 6 L21 35.82 L17 45 L17 6 Z", 0.78],
    ["M39 6 H62 L57.86 15.5 H48 V45 L39 36 Z", 1],       // the F
    ["M48 22 H57.5 L53.79 30.5 H48 Z", 1],
    ["M39 6 L48 15.5 H39 Z", 0.6],                       // its folded corners
    ["M48 22 L52.2 22 L48 30.5 Z", 0.6],
];

/** primary and onPrimary: any CSS colours, as the theme files hold them (e.g. "oklch(0.52 0.12 160)"). */
export function paintFavicon(primary: string, onPrimary: string) {
    const paths = SHAPES
        .map(([d, opacity]) => `<path d="${d}" fill="${onPrimary}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ""}/>`)
        .join("");
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
        `<rect width="64" height="64" rx="15" fill="${primary}"/>` +
        `<svg x="8" y="16.13" width="48" height="31.74" viewBox="0 5 62 41">${paths}</svg></svg>`;

    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
    }
    link.type = "image/svg+xml";
    link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
