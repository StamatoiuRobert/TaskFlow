import { AlarmClock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DueReminder } from "@/hooks/useDueReminders";

type Props = {
    reminders: DueReminder[];
    onOpen: (reminder: DueReminder) => void;
    onDismiss: (taskId: number) => void;
};

/** In-app reminders, bottom-right: shown even without permission for system notifications. */
export default function DueReminderToasts({ reminders, onOpen, onDismiss }: Props) {
    if (reminders.length === 0) return null;
    return (
        <div className="fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
            {reminders.map(r => (
                <div
                    key={r.taskId}
                    role="alert"
                    className="flex animate-in items-start gap-3 rounded-xl border border-red-500/40 bg-card p-3 shadow-lg fade-in slide-in-from-bottom-4"
                >
                    <AlarmClock className="mt-0.5 size-5 shrink-0 text-red-600 dark:text-red-400" />
                    <button
                        type="button"
                        className="min-w-0 flex-1 text-left text-sm"
                        onClick={() => { onOpen(r); onDismiss(r.taskId); }}
                    >
                        <span className="block font-medium">Due in under an hour</span>
                        <span className="block truncate text-muted-foreground">{r.name}</span>
                    </button>
                    <Button variant="ghost" size="icon-xs" onPress={() => onDismiss(r.taskId)} aria-label="Dismiss">
                        <X />
                    </Button>
                </div>
            ))}
        </div>
    );
}
