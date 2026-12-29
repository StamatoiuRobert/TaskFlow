import type React from "react";
import { useState } from "react";
import { Bell, Check, Palette, Timer } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { updatePreferences } from "@/api/userApis";
import { formatMinutes, MAX_TIMEOUT_MINUTES, MINUTES, type DurationUnit } from "@/lib/duration";
import { cn } from "@/lib/utils";
import type { UserResponse } from "@/types/user";

// One-click choices; anything else goes through "Custom"
const PRESETS: { label: string; minutes: number | null }[] = [
    { label: "Never", minutes: null },
    { label: "1 hour", minutes: MINUTES.hour },
    { label: "1 day", minutes: MINUTES.day },
    { label: "1 week", minutes: MINUTES.week },
    { label: "30 days", minutes: 30 * MINUTES.day },
];

const UNITS: DurationUnit[] = ["minute", "hour", "day", "week"];

// Show a custom value in the biggest unit it divides into evenly (e.g. 2880 → 2 days)
function split(minutes: number): { amount: number; unit: DurationUnit } {
    const unit = [...UNITS].reverse().find(u => minutes % MINUTES[u] === 0) ?? "minute";
    return { amount: minutes / MINUTES[unit], unit };
}

type Props = {
    user: UserResponse | null;
    busy: boolean;
    /** Runs the save (the page shows errors / the confirmation and blocks other saves meanwhile). */
    save: (action: () => Promise<void>, done?: string) => void;
    onSaved: (user: UserResponse) => void;
};

/** "Done tasks timeout" preference. */
export default function DoneTasksCard({ user, busy, save, onSaved }: Props) {
    const current = user?.doneTaskTimeoutMinutes ?? null;
    const isPreset = PRESETS.some(p => p.minutes === current);

    const [customOpen, setCustomOpen] = useState(false);
    const initial = split(current ?? MINUTES.day * 3);
    const [amount, setAmount] = useState(String(initial.amount));
    const [unit, setUnit] = useState<DurationUnit>(initial.unit);

    const choose = (minutes: number | null) => {
        if (minutes === current) return;
        save(
            async () => onSaved(await updatePreferences({ doneTaskTimeoutMinutes: minutes })),
            minutes === null ? "Done tasks stay in Done now" : `Done tasks move to Completed ${formatMinutes(minutes)} after they're done`,
        );
    };

    const customMinutes = Math.round(Number(amount)) * MINUTES[unit];
    const customValid = Number.isFinite(customMinutes) && customMinutes >= 1 && customMinutes <= MAX_TIMEOUT_MINUTES;

    return (
        <Card>
            <CardContent className="flex flex-col gap-3 text-sm">
                <div className="flex items-center gap-3">
                    <Timer className="size-4 text-muted-foreground" />
                    <span className="text-base font-semibold">Done tasks timeout</span>
                </div>
                <div className="text-muted-foreground">
                    {!user ? (
                        <Skeleton className="h-4 w-64" />
                    ) : current === null ? (
                        "Done tasks stay in the Done column."
                    ) : (
                        <>
                            A task moves to <strong className="text-foreground">Completed</strong>{" "}
                            <strong className="text-foreground">{formatMinutes(current)}</strong> after it's marked done:
                            off the board, but still there under "Show completed". Moving it out of Done stops the countdown.
                        </>
                    )}
                </div>

                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Done tasks timeout">
                    {PRESETS.map(p => (
                        <Button
                            key={p.label}
                            size="sm"
                            variant={user && current === p.minutes && !customOpen ? "default" : "outline"}
                            aria-pressed={current === p.minutes}
                            isDisabled={!user || busy}
                            onPress={() => { setCustomOpen(false); choose(p.minutes); }}
                        >
                            {p.label}
                        </Button>
                    ))}
                    <Button
                        size="sm"
                        variant={user && (customOpen || !isPreset) ? "default" : "outline"}
                        isDisabled={!user || busy}
                        onPress={() => setCustomOpen(o => !o)}
                    >
                        {!isPreset && current !== null && !customOpen ? `Custom: ${formatMinutes(current)}` : "Custom…"}
                    </Button>
                </div>

                {customOpen && (
                    <form
                        className="flex flex-wrap items-center gap-2"
                        onSubmit={e => {
                            e.preventDefault();
                            if (!customValid) return;
                            setCustomOpen(false);
                            choose(customMinutes);
                        }}
                    >
                        <span className="text-muted-foreground">Delete after</span>
                        <Input
                            type="number"
                            min={1}
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                            aria-label="Amount"
                            aria-invalid={!customValid}
                            className="w-20"
                            autoFocus
                        />
                        <select
                            value={unit}
                            onChange={e => setUnit(e.target.value as DurationUnit)}
                            aria-label="Unit"
                            className={cn(
                                "h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none",
                                "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30",
                            )}
                        >
                            {UNITS.map(u => <option key={u} value={u}>{u}s</option>)}
                        </select>
                        <Button type="submit" size="sm" isDisabled={!customValid || busy}>Save</Button>
                        {!customValid && <span className="text-xs text-destructive">Between 1 minute and 1 year</span>}
                    </form>
                )}

            </CardContent>
        </Card>
    );
}

const notificationsSupported = typeof window !== "undefined" && "Notification" in window;

/**
 * Due date reminders always show inside the app; this asks the browser for permission to also
 * show them as system notifications. (Browsers only allow asking after a click, hence the button.)
 */
function ReminderSection() {
    const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
        notificationsSupported ? Notification.permission : "unsupported",
    );

    const enable = async () => {
        const result = await Notification.requestPermission();
        setPermission(result);
        if (result === "granted") {
            new Notification("Reminders are on", { body: "You'll be told when a task is due in under an hour." });
        }
    };

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
                <Bell className="size-4 text-muted-foreground" />
                <span className="text-base font-semibold">Due date reminders</span>
            </div>
            <p className="text-muted-foreground">
                When a task is due in under an hour, TaskFlow reminds you while it's open in a tab.
            </p>
            <div className="flex flex-wrap items-center gap-2">
                {permission === "granted" && (
                    <span className="inline-flex items-center gap-1.5 text-primary">
                        <Check className="size-4" /> System notifications are on
                    </span>
                )}
                {permission === "default" && (
                    <Button size="sm" variant="outline" onPress={enable}>
                        <Bell /> Also show system notifications
                    </Button>
                )}
                {permission === "denied" && (
                    <span className="text-muted-foreground">
                        System notifications are blocked for this site. Allow them in your browser's site
                        settings; reminders still show inside the app.
                    </span>
                )}
                {permission === "unsupported" && (
                    <span className="text-muted-foreground">
                        This browser can't show system notifications; reminders show inside the app.
                    </span>
                )}
            </div>
        </div>
    );
}

// App themes to choose from. Only Mint exists today; the rest are the palettes tried for dark mode,
// shown as a preview of what's coming. Swatches: background, card, primary, accent.
const THEMES: { name: string; swatches: [string, string, string, string]; available?: boolean }[] = [
    { name: "Mint", available: true, swatches: ["oklch(0.16 0.03 165)", "oklch(0.985 0.012 160)", "oklch(0.52 0.12 160)", "oklch(0.7 0.11 200)"] },
    { name: "Ocean", swatches: ["oklch(0.16 0.03 255)", "oklch(0.21 0.04 255)", "oklch(0.68 0.16 250)", "oklch(0.72 0.14 230)"] },
    { name: "Burgundy", swatches: ["oklch(0.15 0.03 10)", "oklch(0.2 0.045 12)", "oklch(0.55 0.19 20)", "oklch(0.72 0.14 15)"] },
    { name: "Hot chocolate", swatches: ["oklch(0.17 0.025 45)", "oklch(0.23 0.035 45)", "oklch(0.78 0.11 0)", "oklch(0.85 0.05 70)"] },
    { name: "Ember", swatches: ["oklch(0.16 0.02 30)", "oklch(0.21 0.025 30)", "oklch(0.72 0.17 55)", "oklch(0.8 0.16 80)"] },
];

/** Theme picker: not working yet, so the choices are shown but can't be picked. */
function ThemeSection() {
    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
                <Palette className="size-4 text-muted-foreground" />
                <span className="text-base font-semibold">Theme</span>
                <Badge variant="outline" className="ml-auto">In progress</Badge>
            </div>
            <p className="text-muted-foreground">
                Pick the colours TaskFlow uses. More themes are on the way; for now, light and dark mode switch with
                the sun/moon button.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Theme" aria-disabled>
                {THEMES.map(theme => (
                    <div
                        key={theme.name}
                        role="radio"
                        aria-checked={!!theme.available}
                        aria-disabled
                        title={theme.available ? "Current theme" : "Coming soon"}
                        className={cn(
                            "flex cursor-not-allowed flex-col gap-2 rounded-lg border p-2.5",
                            theme.available ? "border-primary ring-2 ring-primary/30" : "opacity-60",
                        )}
                    >
                        <div className="flex h-8 overflow-hidden rounded-md border">
                            {theme.swatches.map((c, i) => (
                                <span key={i} style={{ "--c": c } as React.CSSProperties} className="flex-1 bg-(--c)" />
                            ))}
                        </div>
                        <div className="flex items-center gap-1 text-xs">
                            <span className="font-medium">{theme.name}</span>
                            {theme.available && <Check className="ml-auto size-3.5 text-primary" />}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

/** Due date reminders preference, as its own card. */
export function ReminderCard() {
    return (
        <Card>
            <CardContent className="text-sm">
                <ReminderSection />
            </CardContent>
        </Card>
    );
}

/** Theme picker (in progress), as its own card. */
export function ThemeCard() {
    return (
        <Card>
            <CardContent className="text-sm">
                <ThemeSection />
            </CardContent>
        </Card>
    );
}
