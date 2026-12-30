/*
 * The browser tab's icon, in the current theme's colours: the paper plane from LogoMark
 * (components/brand/Logo.tsx), in the main colour. lib/theme.ts calls this whenever it paints a theme.
 * public/favicon.svg is the same icon in the Mint colours, shown until then.
 */

// LogoMark's shapes and opacities (viewBox -3.5 5 41 41)
const SHAPES: [d: string, opacity: number][] = [
    ["M17 6H0L3.27 13.5L13 15.5V35.82L17 45Z", 1],
    ["M17 6H34L30.73 13.5L21 15.5V35.82L17 45Z", 0.8],
    ["M13 15.5L3.27 13.5L13 35.82Z", 0.3],
    ["M21 15.5L30.73 13.5L21 35.82Z", 0.4],
];

/** primary: any CSS colour, as the theme files hold it (e.g. "oklch(0.52 0.12 160)"). */
export function paintFavicon(primary: string) {
    const paths = SHAPES
        .map(([d, opacity]) => `<path d="${d}" fill="${primary}"${opacity < 1 ? ` opacity="${opacity}"` : ""}/>`)
        .join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3.5 5 41 41">${paths}</svg>`;

    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
    }
    link.type = "image/svg+xml";
    link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
