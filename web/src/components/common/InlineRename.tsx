import { useState } from "react";

import { cn } from "@/lib/utils";

type Props = {
    value: string;
    /** Called with the trimmed new name. Not called when it's empty or unchanged (that just cancels). */
    onSubmit: (name: string) => void;
    onCancel: () => void;
    maxLength?: number;
    className?: string;
    "aria-label"?: string;
};

/**
 * Text field that takes the place of a name while it's being renamed.
 * Enter or clicking away saves; Escape cancels. Starts focused with the whole name selected.
 */
export default function InlineRename({ value, onSubmit, onCancel, maxLength, className, ...rest }: Props) {
    const [draft, setDraft] = useState(value);
    const [done, setDone] = useState(false);   // stops blur from submitting again after Enter / Escape

    const finish = (save: boolean) => {
        if (done) return;
        setDone(true);
        const name = draft.trim();
        if (save && name && name !== value) onSubmit(name);
        else onCancel();
    };

    return (
        <input
            autoFocus
            value={draft}
            maxLength={maxLength}
            aria-label={rest["aria-label"] ?? "New name"}
            onFocus={e => e.currentTarget.select()}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
                e.stopPropagation();   // keep typing (space, arrows) away from the card / menu around it
                if (e.key === "Enter") { e.preventDefault(); finish(true); }
                if (e.key === "Escape") { e.preventDefault(); finish(false); }
            }}
            onBlur={() => finish(true)}
            onClick={e => e.stopPropagation()}
            className={cn(
                "w-full min-w-0 rounded-md border border-ring bg-background px-1.5 py-0.5 outline-none ring-3 ring-ring/30",
                className,
            )}
        />
    );
}
