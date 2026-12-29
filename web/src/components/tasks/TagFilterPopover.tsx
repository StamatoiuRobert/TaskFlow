import type React from "react";
import { Dialog, DialogTrigger, Popover } from "react-aria-components";
import { Check, Tags } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TagResponse } from "@/types/tag";

export type TagMode = "any" | "all";

type Props = {
    tags: TagResponse[];
    selected: number[];
    mode: TagMode;
    onToggle: (tagId: number) => void;
    onModeChange: (mode: TagMode) => void;
    onClear: () => void;
    isDisabled?: boolean;
};

/** "Tags" button: a pop-over to pick several tags to filter by, matching any or all of them. */
export default function TagFilterPopover({ tags, selected, mode, onToggle, onModeChange, onClear, isDisabled }: Props) {
    return (
        <DialogTrigger>
            <Button variant={selected.length ? "default" : "outline"} isDisabled={isDisabled} aria-label="Filter by tags">
                <Tags />
                <span className="max-sm:sr-only">Tags</span>
                {selected.length > 0 && (
                    <span className="rounded-full bg-primary-foreground/20 px-1.5 text-xs">{selected.length}</span>
                )}
            </Button>
            <Popover
                placement="bottom end"
                offset={6}
                className="z-50 w-64 rounded-xl border bg-popover p-2 text-popover-foreground shadow-lg outline-none data-entering:animate-in data-entering:fade-in data-entering:zoom-in-95 data-exiting:animate-out data-exiting:fade-out data-exiting:zoom-out-95"
            >
                <Dialog aria-label="Filter by tags" className="flex flex-col gap-2 outline-none">
                    <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-medium text-muted-foreground">Show tasks with</span>
                        <ModeSwitch mode={mode} onChange={onModeChange} />
                    </div>

                    {tags.length === 0 ? (
                        <p className="px-1 py-3 text-center text-xs text-muted-foreground">No tags yet.</p>
                    ) : (
                        <ul className="flex max-h-64 flex-col overflow-y-auto">
                            {tags.map(tag => {
                                const on = selected.includes(tag.id);
                                return (
                                    <li key={tag.id}>
                                        <button
                                            type="button"
                                            role="menuitemcheckbox"
                                            aria-checked={on}
                                            onClick={() => onToggle(tag.id)}
                                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent"
                                        >
                                            <span
                                                className={cn(
                                                    "flex size-4 shrink-0 items-center justify-center rounded border",
                                                    on ? "border-primary bg-primary text-primary-foreground" : "border-input",
                                                )}
                                            >
                                                {on && <Check className="size-3" />}
                                            </span>
                                            <span
                                                style={{ "--c": tag.color } as React.CSSProperties}
                                                className="size-2.5 shrink-0 rounded-full bg-(--c)"
                                            />
                                            <span className="truncate">{tag.name}</span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {selected.length > 0 && (
                        <Button variant="ghost" size="sm" onPress={onClear} className="self-end">
                            Clear
                        </Button>
                    )}
                </Dialog>
            </Popover>
        </DialogTrigger>
    );
}

/** Any / All switch: match tasks with at least one of the tags, or with every one of them. */
export function ModeSwitch({ mode, onChange }: { mode: TagMode; onChange: (mode: TagMode) => void }) {
    return (
        <div role="radiogroup" aria-label="Match" className="flex rounded-md border p-0.5">
            {(["any", "all"] as const).map(m => (
                <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={mode === m}
                    onClick={() => onChange(m)}
                    title={m === "any" ? "Tasks with at least one of these tags" : "Tasks with every one of these tags"}
                    className={cn(
                        "rounded px-1.5 py-0.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                >
                    {m === "any" ? "Any" : "All"}
                </button>
            ))}
        </div>
    );
}
