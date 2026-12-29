import type React from "react";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Moon, Sun, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Mode } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { ThemeFile, ThemeToken } from "@/themes";

// The colours shown for each mode, left to right
const SWATCHES: ThemeToken[] = ["background", "primary", "secondary", "accent", "foreground"];
const SWIPE_PX = 40;

type Props = {
    themes: ThemeFile[];
    selectedId: string;
    /** The mode on screen, outlined on each slide. */
    resolved: Mode;
    /** Called for every step: moving to a theme selects it. */
    onSelect: (id: string) => void;
    /** Imported themes get a "Custom" badge and a remove button. */
    isCustom: (id: string) => boolean;
    onRemove: (id: string) => void;
};

/**
 * One theme at a time, with arrows and dots underneath. Also moves with the Left/Right keys and a swipe.
 * Arrows wrap around (after the last theme comes the first).
 */
export default function ThemeCarousel({ themes, selectedId, resolved, onSelect, isCustom, onRemove }: Props) {
    const index = Math.max(0, themes.findIndex(t => t.id === selectedId));
    const go = (step: number) => onSelect(themes[(index + step + themes.length) % themes.length].id);
    const swipeStart = useRef<number | null>(null);

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        go(e.key === "ArrowLeft" ? -1 : 1);
    };

    return (
        <section aria-roledescription="carousel" aria-label="Themes" className="flex flex-col gap-2" onKeyDown={onKeyDown}>
            <div
                tabIndex={0}
                className="touch-pan-y overflow-hidden rounded-xl outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50"
                onPointerDown={e => { swipeStart.current = e.clientX; }}
                onPointerUp={e => {
                    const start = swipeStart.current;
                    swipeStart.current = null;
                    if (start === null) return;
                    const dx = e.clientX - start;
                    if (Math.abs(dx) >= SWIPE_PX) go(dx < 0 ? 1 : -1);
                }}
                onPointerCancel={() => { swipeStart.current = null; }}
            >
                <div
                    className="flex transition-transform duration-300 ease-out motion-reduce:transition-none"
                    style={{ transform: `translateX(-${index * 100}%)` }}
                >
                    {themes.map((theme, i) => (
                        <div
                            key={theme.id}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${theme.name}, ${i + 1} of ${themes.length}`}
                            inert={i !== index}
                            className="w-full shrink-0 p-1"
                        >
                            <Slide
                                theme={theme}
                                resolved={resolved}
                                onRemove={isCustom(theme.id) ? () => onRemove(theme.id) : undefined}
                            />
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex items-center justify-between">
                <Button variant="ghost" size="icon-sm" aria-label="Previous theme" onPress={() => go(-1)}>
                    <ChevronLeft />
                </Button>
                <div className="flex items-center">
                    {themes.map((theme, i) => (
                        <button
                            key={theme.id}
                            type="button"
                            aria-label={theme.name}
                            aria-current={i === index}
                            title={theme.name}
                            onClick={() => onSelect(theme.id)}
                            className="group rounded-full p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <span
                                className={cn(
                                    "block h-2 rounded-full transition-all duration-300",
                                    i === index ? "w-5 bg-primary" : "w-2 bg-muted-foreground/30 group-hover:bg-muted-foreground/60",
                                )}
                            />
                        </button>
                    ))}
                </div>
                <Button variant="ghost" size="icon-sm" aria-label="Next theme" onPress={() => go(1)}>
                    <ChevronRight />
                </Button>
            </div>

            <p aria-live="polite" className="sr-only">Theme: {themes[index].name}</p>
        </section>
    );
}

function Slide({ theme, resolved, onRemove }: { theme: ThemeFile; resolved: Mode; onRemove?: () => void }) {
    const [confirming, setConfirming] = useState(false);

    return (
        <div className="flex flex-col gap-2 rounded-xl border p-3">
            {(["light", "dark"] as const).map(mode => {
                const Icon = mode === "light" ? Sun : Moon;
                return (
                    <div
                        key={mode}
                        className={cn("flex items-center gap-2 rounded-lg p-1", mode === resolved && "ring-2 ring-primary/40")}
                    >
                        <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-label={mode === "light" ? "Light" : "Dark"} />
                        <div className="flex h-9 flex-1 overflow-hidden rounded-md border">
                            {SWATCHES.map(key => (
                                <span
                                    key={key}
                                    title={key}
                                    style={{ "--c": theme[mode][key] } as React.CSSProperties}
                                    className="flex-1 bg-(--c)"
                                />
                            ))}
                        </div>
                    </div>
                );
            })}
            <div className="flex items-start gap-2 pt-1">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <span className="truncate font-semibold">{theme.name}</span>
                        {onRemove && <Badge variant="outline">Custom</Badge>}
                    </div>
                    <p className="text-xs break-words text-muted-foreground">{theme.description}</p>
                </div>
                {onRemove && (confirming ? (
                    <div className="flex shrink-0 gap-1">
                        <Button size="xs" variant="destructive" onPress={onRemove}>Remove</Button>
                        <Button size="xs" variant="ghost" onPress={() => setConfirming(false)}>Keep</Button>
                    </div>
                ) : (
                    <Button
                        size="icon-xs"
                        variant="ghost"
                        aria-label={`Remove the ${theme.name} theme`}
                        onPress={() => setConfirming(true)}
                    >
                        <Trash2 />
                    </Button>
                ))}
            </div>
        </div>
    );
}
