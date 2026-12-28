import type React from "react";
import { useState } from "react";

import { Dialog, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import FormField from "@/components/forms/FormField";
import Tag from "./Tag";
import { createTag } from "@/api/tagApis";
import { ApiError, errorMessage, getValidationErrors, mapValidationErrors } from "@/api/client";
import type { TagResponse } from "@/types/tag";
import { POPUP_CLASS, POPUP_OVERLAY_CLASS } from "@/lib/popup";
import { cn } from "@/lib/utils";

const FIELDS = ["name", "color"] as const;
type Field = (typeof FIELDS)[number];

const HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;   // same rule as the backend

// A few ready-made colours to click, so most tags don't need the picker
const SWATCHES = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#14b8a6", "#3b82f6", "#6366f1", "#ec4899", "#64748b"];

const toSixDigits = (hex: string) =>
    /^#[0-9a-fA-F]{3}$/.test(hex) ? "#" + hex.slice(1).split("").map(c => c + c).join("") : hex;

type Props = {
    isOpen: boolean;
    onClose: () => void;
    onCreated: (tag: TagResponse) => void;
};

/** "New tag" pop-up. Opens on top of the task pop-up, with the same animation and backdrop. */
export default function CreateTagDialog({ isOpen, onClose, onCreated }: Props) {
    return (
        <Dialog
            isOpen={isOpen}
            onOpenChange={open => { if (!open) onClose(); }}
            className={cn("sm:max-w-sm", POPUP_CLASS)}
            overlayClassName={POPUP_OVERLAY_CLASS}
        >
            {/* Mounted only while open, so the form starts empty every time */}
            {isOpen && <CreateTagForm onCreated={onCreated} />}
        </Dialog>
    );
}

function CreateTagForm({ onCreated }: { onCreated: (tag: TagResponse) => void }) {
    const [name, setName] = useState("");
    const [color, setColor] = useState(SWATCHES[5]);

    const [saving, setSaving] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
    const [formError, setFormError] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        e.stopPropagation();   // this form is rendered on top of the task form: don't submit that one too
        const errors: Partial<Record<Field, string>> = {};
        if (!name.trim()) errors.name = "Name is required";
        if (!HEX.test(color)) errors.color = "Use a hex code like #3b82f6";
        setFieldErrors(errors);
        if (Object.keys(errors).length) return;

        setSaving(true);
        setFormError(null);
        try {
            onCreated(await createTag({ name: name.trim(), color }));
        } catch (err) {
            const validation = getValidationErrors(err);
            if (validation) {
                const { fields, other } = mapValidationErrors(validation, FIELDS);
                setFieldErrors(fields);
                setFormError(other.length ? other.join(" ") : null);
            } else if (err instanceof ApiError && err.status === 409) {
                setFieldErrors({ name: "A tag with this name already exists" });
            } else {
                setFormError(errorMessage(err));
            }
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="grid gap-4">
            <DialogHeader>
                <DialogTitle className="text-lg">New tag</DialogTitle>
                <DialogDescription>Tags are shared by all your projects.</DialogDescription>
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
                maxLength={32}
                error={fieldErrors.name}
                autoFocus
            />

            <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between">
                    <label htmlFor="new-tag-color" className="text-sm font-medium">Colour</label>
                    {fieldErrors.color && <span className="text-xs text-destructive">{fieldErrors.color}</span>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {SWATCHES.map(swatch => (
                        <button
                            key={swatch}
                            type="button"
                            aria-label={`Colour ${swatch}`}
                            aria-pressed={color.toLowerCase() === swatch}
                            onClick={() => setColor(swatch)}
                            style={{ "--c": swatch } as React.CSSProperties}
                            className="size-6 rounded-full bg-(--c) ring-offset-2 ring-offset-popover outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-foreground"
                        />
                    ))}
                </div>
                <div className="flex items-center gap-2">
                    <input
                        type="color"
                        aria-label="Pick any colour"
                        value={HEX.test(color) ? toSixDigits(color) : "#000000"}
                        onChange={e => setColor(e.target.value)}
                        className="size-8 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                    />
                    <Input
                        id="new-tag-color"
                        value={color}
                        onChange={e => setColor(e.target.value.trim())}
                        maxLength={7}
                        className="font-mono"
                        aria-invalid={!!fieldErrors.color}
                    />
                </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                Preview:
                <Tag name={name.trim() || "tag"} color={HEX.test(color) ? color : "#64748b"} />
            </div>

            <DialogFooter>
                <DialogClose isDisabled={saving}>Cancel</DialogClose>
                <Button type="submit" isDisabled={saving}>{saving ? "Creating…" : "Create tag"}</Button>
            </DialogFooter>
        </form>
    );
}
