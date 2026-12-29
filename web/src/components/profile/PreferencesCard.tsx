import { useState } from "react";
import { Bell, Check, Monitor, Moon, Palette, Sun, Timer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { savePreferences } from "@/api/userApis";
import ThemeCarousel from "@/components/profile/ThemeCarousel";
import { useThemeState } from "@/hooks/useTheme";
import { formatMinutes, MAX_TIMEOUT_MINUTES, MINUTES, type DurationUnit } from "@/lib/duration";
import { setThemePrefs, type ThemeMode } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { THEMES } from "@/themes";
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
        if (!user || minutes === current) return;
        save(
            async () => onSaved(await savePreferences(user, { doneTaskTimeoutMinutes: minutes })),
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

const MODES: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
    { mode: "light", label: "Light", icon: Sun },
    { mode: "dark", label: "Dark", icon: Moon },
    { mode: "system", label: "System", icon: Monitor },
];

/** Theme picker: a carousel of the preset themes (src/themes) plus light / dark / system. Applies at once. */
export function ThemeCard() {
    const { themeId, mode, resolved } = useThemeState();

    return (
        <Card>
            <CardContent className="flex flex-col gap-3 text-sm">
                <div className="flex items-center gap-3">
                    <Palette className="size-4 text-muted-foreground" />
                    <span className="text-base font-semibold">Theme</span>
                </div>
                <p className="text-muted-foreground">
                    The colours of the whole app. Every theme comes in a light and a dark version.
                </p>
                <ThemeCarousel
                    themes={THEMES}
                    selectedId={themeId}
                    resolved={resolved}
                    onSelect={id => setThemePrefs({ themeId: id })}
                />
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Light or dark">
                    {MODES.map(m => (
                        <Button
                            key={m.mode}
                            size="sm"
                            variant={mode === m.mode ? "default" : "outline"}
                            aria-pressed={mode === m.mode}
                            onPress={() => setThemePrefs({ mode: m.mode })}
                        >
                            <m.icon /> {m.label}
                        </Button>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
