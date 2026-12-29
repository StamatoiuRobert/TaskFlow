import { AlarmClock, CalendarClock, CircleCheckBig, Timer } from "lucide-react";
import { formatRemaining, isExpired } from "@/lib/duration";
import { dueDeadline, dueLevel, formatDueIn } from "@/lib/due";
import { cn } from "@/lib/utils";
import type { TaskStatus } from "@/types/enums";

/**
 * Small markers shown on a task (board cards and search results).
 * Both render nothing when they don't apply.
 */

/** Deadline pill: neutral, yellow under a day, red under an hour. Not for done or overdue tasks. */
export function DueMarker({ dueDate, status, now }: { dueDate?: string | null; status: TaskStatus; now: number }) {
    const level = dueLevel({ dueDate, status }, now);
    if (!level || !dueDate) return null;
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
                level === "normal" && "border-border text-muted-foreground",
                level === "soon" && "border-amber-500/40 bg-amber-400/15 text-amber-700 dark:text-amber-300",
                level === "urgent" && "border-red-500/50 bg-red-500/15 text-red-700 dark:text-red-300",
            )}
            title={`Due by the end of ${new Date(dueDeadline(dueDate) - 1).toLocaleDateString(undefined, { dateStyle: "full" })}`}
        >
            {level === "urgent" ? <AlarmClock className="size-3.5 animate-pulse" /> : <CalendarClock className="size-3.5" />}
            Due in {formatDueIn(dueDate, now)}
        </span>
    );
}

/** Done tasks timeout: the countdown while it runs, then when the task was completed. */
export function ExpiryNote({ expiresAt, now }: { expiresAt?: string | null; now: number }) {
    if (!expiresAt) return null;
    const when = new Date(expiresAt);
    if (isExpired(expiresAt, now)) {
        return (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" title={when.toLocaleString()}>
                <CircleCheckBig className="size-3.5" />
                Completed {when.toLocaleDateString(undefined, { dateStyle: "medium" })}
            </span>
        );
    }
    return (
        <span
            className="inline-flex items-center gap-1 text-xs text-muted-foreground"
            title={`Moves to Completed on ${when.toLocaleString()} (done tasks timeout, see Profile)`}
        >
            <Timer className="size-3.5" />
            Completes in {formatRemaining(expiresAt, now)}
        </span>
    );
}
