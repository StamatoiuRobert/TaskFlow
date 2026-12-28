import type React from "react";
import { useState } from "react";
import { Check } from "lucide-react";

import { Dialog, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import FormField from "@/components/forms/FormField";
import { createTask, updateTask } from "@/api/tasksApi";
import { errorMessage, getValidationErrors, mapValidationErrors } from "@/api/client";
import {
    TaskStatus, TaskPriority, taskStatusLabels, taskPriorityLabels,
} from "@/types/enums";
import type { TaskResponse } from "@/types/task";
import type { TagResponse } from "@/types/tag";
import { cn } from "@/lib/utils";
import { POPUP_CLASS, POPUP_OVERLAY_CLASS } from "@/lib/popup";

// Same colours as the pills in TaskPills.tsx
const STATUS_COLORS: Record<TaskStatus, string> = {
    [TaskStatus.Todo]: "#94a3b8",
    [TaskStatus.InProgress]: "#3b82f6",
    [TaskStatus.Done]: "#22c55e",
};
const PRIORITY_COLORS: Record<TaskPriority, string> = {
    [TaskPriority.Low]: "#a3e635",
    [TaskPriority.Medium]: "#f59e0b",
    [TaskPriority.High]: "#ef4444",
};

const FIELDS = ["name", "description", "status", "priority", "dueDate", "tagIds"] as const;
type Field = (typeof FIELDS)[number];

/**
 * Pill used as a toggle: filled with its colour when selected, outlined when not.
 * The colour goes through a CSS variable so any hex works (see Tag.tsx).
 */
function TogglePill({ color, selected, onToggle, children }: {
    color: string; selected: boolean; onToggle: () => void; children: React.ReactNode
}) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onToggle}
            style={{ "--c": color } as React.CSSProperties}
            className={cn(
                "inline-flex items-center gap-1 rounded-full border border-(--c) px-2.5 py-0.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? "bg-(--c) text-white [text-shadow:0_0_2px_rgb(0_0_0/0.5)]" : "text-foreground hover:bg-(--c)/15",
            )}
        >
            {selected && <Check className="size-3" />}
            {children}
        </button>
    );
}

function Section({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium">{label}</span>
                {error && <span className="text-xs text-destructive">{error}</span>}
            </div>
            <div className="flex flex-wrap gap-1.5">{children}</div>
        </div>
    );
}

/** What the pop-up is for: editing an existing task, or creating one in a project. null = closed. */
export type TaskDialogTarget =
    | { mode: "edit"; task: TaskResponse }
    | { mode: "create"; projectId: number; status?: TaskStatus }
    | null;

type Props = {
    target: TaskDialogTarget;
    allTags: TagResponse[];
    onClose: () => void;
    /** Called with the server's version of the task, after an edit or a create. */
    onSaved: (task: TaskResponse) => void;
};

/** Create / edit pop-up, with the shared pop-up animation and dark backdrop (lib/popup.ts). */
export default function EditTaskDialog({ target, allTags, onClose, onSaved }: Props) {
    return (
        <Dialog
            isOpen={target !== null}
            onOpenChange={open => { if (!open) onClose(); }}
            className={cn("sm:max-w-lg", POPUP_CLASS)}
            overlayClassName={POPUP_OVERLAY_CLASS}
        >
            {/* key: reopening for another task starts the form from that task's values */}
            {target && (
                <EditTaskForm
                    key={target.mode === "edit" ? target.task.id : "new"}
                    target={target}
                    allTags={allTags}
                    onSaved={onSaved}
                />
            )}
        </Dialog>
    );
}

function EditTaskForm({ target, allTags, onSaved }: {
    target: NonNullable<TaskDialogTarget>; allTags: TagResponse[]; onSaved: (t: TaskResponse) => void
}) {
    const task = target.mode === "edit" ? target.task : null;
    const originalDate = task?.dueDate ? task.dueDate.slice(0, 10) : "";

    const [name, setName] = useState(task?.name ?? "");
    const [description, setDescription] = useState(task?.description ?? "");
    const [status, setStatus] = useState<TaskStatus>(
        task?.status ?? (target.mode === "create" ? target.status : undefined) ?? TaskStatus.Todo);
    const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? TaskPriority.Medium);
    const [dueDate, setDueDate] = useState(originalDate);
    const [tagIds, setTagIds] = useState<number[]>(task?.tagIds ?? []);

    const [saving, setSaving] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
    const [formError, setFormError] = useState<string | null>(null);

    const toggleTag = (id: number) =>
        setTagIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            setFieldErrors({ name: "Name is required" });
            return;
        }
        setSaving(true);
        setFieldErrors({});
        setFormError(null);
        try {
            // Unchanged date on an edit: send the original back so its time of day isn't lost
            const due = !dueDate ? null
                : task && dueDate === originalDate ? task.dueDate ?? null
                : `${dueDate}T00:00:00Z`;
            const fields = { name: name.trim(), description, status, priority, dueDate: due, tagIds };

            const saved = target.mode === "edit"
                ? await updateTask(target.task.id, fields)
                : await createTask({ ...fields, projectId: target.projectId });
            onSaved(saved);
        } catch (err) {
            const validation = getValidationErrors(err);
            if (validation) {
                const { fields, other } = mapValidationErrors(validation, FIELDS);
                setFieldErrors(fields);
                setFormError(other.length ? other.join(" ") : null);
            } else {
                setFormError(errorMessage(err));
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="grid gap-4">
            <DialogHeader>
                <DialogTitle className="text-lg">{task ? "Edit task" : "New task"}</DialogTitle>
                <DialogDescription>{task ? "Change the details and save." : "Fill in the details to add a task."}</DialogDescription>
            </DialogHeader>

            {formError && (
                <Alert variant="destructive">
                    <AlertDescription>{formError}</AlertDescription>
                </Alert>
            )}

            <FormField
                label="Name"
                value={name}
                onChange={e => setName(e.target.value)}
                maxLength={128}
                error={fieldErrors.name}
                autoFocus
            />

            <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between">
                    <label htmlFor="edit-task-description" className="text-sm font-medium">Description</label>
                    {fieldErrors.description && <span className="text-xs text-destructive">{fieldErrors.description}</span>}
                </div>
                <textarea
                    id="edit-task-description"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={4}
                    maxLength={10000}
                    className="min-h-20 w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                    placeholder="What needs to be done?"
                />
            </div>

            <Section label="Status" error={fieldErrors.status}>
                {Object.values(TaskStatus).map(s => (
                    <TogglePill key={s} color={STATUS_COLORS[s]} selected={status === s} onToggle={() => setStatus(s)}>
                        {taskStatusLabels[s]}
                    </TogglePill>
                ))}
            </Section>

            <Section label="Priority" error={fieldErrors.priority}>
                {Object.values(TaskPriority).map(p => (
                    <TogglePill key={p} color={PRIORITY_COLORS[p]} selected={priority === p} onToggle={() => setPriority(p)}>
                        {taskPriorityLabels[p]}
                    </TogglePill>
                ))}
            </Section>

            <FormField
                label="Due date"
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                error={fieldErrors.dueDate}
            />

            <Section label="Tags" error={fieldErrors.tagIds}>
                {allTags.length === 0 && <span className="text-xs text-muted-foreground">No tags yet.</span>}
                {allTags.map(tag => (
                    <TogglePill key={tag.id} color={tag.color} selected={tagIds.includes(tag.id)} onToggle={() => toggleTag(tag.id)}>
                        {tag.name}
                    </TogglePill>
                ))}
            </Section>

            <DialogFooter>
                <DialogClose isDisabled={saving}>Cancel</DialogClose>
                <Button type="submit" isDisabled={saving}>{saving ? "Saving…" : task ? "Save changes" : "Create task"}</Button>
            </DialogFooter>
        </form>
    );
}
