import type React from "react";
import { Children, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
    children: React.ReactNode;
    /** Media query for the two-column layout; below it, everything stacks in one column. */
    twoColumnsFrom?: string;
    className?: string;
};

/**
 * Two-column "masonry": each card, in order, goes into whichever column is shorter at that point,
 * so the columns stay about as tall as each other with no gaps. Card heights are measured live,
 * so the layout follows along when a card grows (e.g. a section opens) or shrinks.
 */
export default function Masonry({ children, twoColumnsFrom = "(min-width: 1024px)", className }: Props) {
    const items = Children.toArray(children);
    const twoColumns = useMediaQuery(twoColumnsFrom);
    const [heights, setHeights] = useState<number[]>([]);
    const nodes = useRef<(HTMLDivElement | null)[]>([]);
    const observer = useRef<ResizeObserver | null>(null);

    // One observer for all cards; each card's wrapper registers itself when it mounts (also after
    // it moved to the other column, which gives it a new element).
    useEffect(() => {
        const o = new ResizeObserver(() => {
            const next = nodes.current.map(n => n?.offsetHeight ?? 0);
            setHeights(prev => (prev.length === next.length && prev.every((h, i) => h === next[i]) ? prev : next));
        });
        observer.current = o;
        nodes.current.forEach(n => n && o.observe(n));
        return () => { o.disconnect(); observer.current = null; };
    }, []);

    const wrap = (child: React.ReactNode, i: number) => (
        <div
            key={i}
            ref={n => {
                nodes.current[i] = n;
                if (n) observer.current?.observe(n);
                return () => { observer.current?.unobserve(n!); };
            }}
        >
            {child}
        </div>
    );

    if (!twoColumns) return <div className={cn("flex flex-col gap-4", className)}>{items.map(wrap)}</div>;

    // Greedy placement: next card → the shorter column (by measured height; ties go left)
    const columns: number[][] = [[], []];
    const totals = [0, 0];
    items.forEach((_, i) => {
        const col = totals[1] < totals[0] ? 1 : 0;
        columns[col].push(i);
        totals[col] += (heights[i] ?? 0) + 16;   // + the gap between cards
    });

    return (
        <div className={cn("grid grid-cols-2 items-start gap-4", className)}>
            {columns.map((col, c) => (
                <div key={c} className="flex flex-col gap-4">
                    {col.map(i => wrap(items[i], i))}
                </div>
            ))}
        </div>
    );
}

function useMediaQuery(query: string) {
    const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
    useEffect(() => {
        const list = window.matchMedia(query);
        const onChange = () => setMatches(list.matches);
        list.addEventListener("change", onChange);
        return () => list.removeEventListener("change", onChange);
    }, [query]);
    return matches;
}
