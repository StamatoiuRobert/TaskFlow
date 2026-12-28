import type React from "react";
import type { Tag as TagType } from "@/types/tag";

// Black or white text, whichever reads better on the given "#RGB" / "#RRGGBB" background.
function readableTextColor(hex: string): string {
    let h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map(c => c + c).join("");
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    if ([r, g, b].some(Number.isNaN)) return "inherit";
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? "#000" : "#fff";
}

export default function Tag(props: TagType) {
    return (
        <span
            style={{ "--c": props.color, color: readableTextColor(props.color) } as React.CSSProperties}
            className="inline-flex items-center rounded-full border border-(--c) bg-(--c) hover:bg-(--c)/80 px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors"
        >
            {props.name}
        </span>
    );
}
