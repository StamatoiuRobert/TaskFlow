import type React from "react";
import { useState } from "react";

import { Dialog, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import FormField from "@/components/forms/FormField";
import { createProject, updateProject } from "@/api/projectApis";
import { ApiError, errorMessage, getValidationErrors, mapValidationErrors } from "@/api/client";
import type { ProjectResponse } from "@/types/project";
import { POPUP_CLASS, POPUP_OVERLAY_CLASS } from "@/lib/popup";
import { cn } from "@/lib/utils";

const FIELDS = ["name", "description", "color"] as const;
type Field = (typeof FIELDS)[number];

const HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;   // same rule as the backend

// <input type="color"> only understands #rrggbb, so expand #rgb for it
const toSixDigits = (hex: string) =>
    /^#[0-9a-fA-F]{3}$/.test(hex) ? "#" + hex.slice(1).split("").map(c => c + c).join("") : hex;

// Colour a new project starts with (the user can change it)
const NEW_PROJECT_COLOR = "#6366f1";

type Props = {
    /** The project to edit, "new" to create one, or null when closed. */
    project: ProjectResponse | "new" | null;
    onClose: () => void;
    /** Called with the server's version of the project, after an edit or a create. */
    onSaved: (project: ProjectResponse) => void;
};

/** Create / edit pop-up, with the shared pop-up animation and dark backdrop (lib/popup.ts). */
export default function EditProjectDialog({ project, onClose, onSaved }: Props) {
    return (
        <Dialog
            isOpen={project !== null}
            onOpenChange={open => { if (!open) onClose(); }}
            className={cn("sm:max-w-md", POPUP_CLASS)}
            overlayClassName={POPUP_OVERLAY_CLASS}
        >
            {project && (
                <EditProjectForm
                    key={project === "new" ? "new" : project.id}
                    project={project === "new" ? null : project}
                    onSaved={onSaved}
                />
            )}
        </Dialog>
    );
}

/** project = null: create mode. */
function EditProjectForm({ project, onSaved }: { project: ProjectResponse | null; onSaved: (p: ProjectResponse) => void }) {
    const [name, setName] = useState(project?.name ?? "");
    const [description, setDescription] = useState(project?.description ?? "");
    const [color, setColor] = useState(project?.color ?? NEW_PROJECT_COLOR);

    const [saving, setSaving] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
    const [formError, setFormError] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const errors: Partial<Record<Field, string>> = {};
        if (!name.trim()) errors.name = "Name is required";
        if (!HEX.test(color)) errors.color = "Use a hex code like #6366f1";
        setFieldErrors(errors);
        if (Object.keys(errors).length) return;

        setSaving(true);
        setFormError(null);
        try {
            const fields = { name: name.trim(), description, color };
            onSaved(project ? await updateProject(project.id, fields) : await createProject(fields));
        } catch (err) {
            const validation = getValidationErrors(err);
            if (validation) {
                const { fields, other } = mapValidationErrors(validation, FIELDS);
                setFieldErrors(fields);
                setFormError(other.length ? other.join(" ") : null);
            } else if (err instanceof ApiError && err.status === 409) {
                setFieldErrors({ name: "You already have a project with this name" });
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
                <DialogTitle className="text-lg">{project ? "Edit project" : "New project"}</DialogTitle>
                <DialogDescription>
                    {project ? "Rename it, describe it or give it a new colour." : "Give it a name and a colour to get started."}
                </DialogDescription>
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
                maxLength={64}
                error={fieldErrors.name}
                autoFocus
            />

            <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between">
                    <label htmlFor="edit-project-description" className="text-sm font-medium">Description</label>
                    {fieldErrors.description && <span className="text-xs text-destructive">{fieldErrors.description}</span>}
                </div>
                <textarea
                    id="edit-project-description"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={3}
                    maxLength={10000}
                    className="min-h-16 w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                    placeholder="What is this project about?"
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between">
                    <label htmlFor="edit-project-color" className="text-sm font-medium">Colour</label>
                    {fieldErrors.color && <span className="text-xs text-destructive">{fieldErrors.color}</span>}
                </div>
                <div className="flex items-center gap-2">
                    {/* Picker and hex text stay in sync: pick visually or type a code */}
                    <input
                        type="color"
                        aria-label="Pick a colour"
                        value={HEX.test(color) ? toSixDigits(color) : "#000000"}
                        onChange={e => setColor(e.target.value)}
                        className="size-8 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                    />
                    <Input
                        id="edit-project-color"
                        value={color}
                        onChange={e => setColor(e.target.value.trim())}
                        maxLength={7}
                        className="font-mono"
                        aria-invalid={!!fieldErrors.color}
                    />
                </div>
            </div>

            <DialogFooter>
                <DialogClose isDisabled={saving}>Cancel</DialogClose>
                <Button type="submit" isDisabled={saving}>{saving ? "Saving…" : project ? "Save changes" : "Create project"}</Button>
            </DialogFooter>
        </form>
    );
}
