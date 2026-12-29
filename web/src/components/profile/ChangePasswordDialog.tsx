import type React from "react";
import { useState } from "react";

import { Dialog, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import FormField from "@/components/forms/FormField";
import { changePassword } from "@/api/userApis";
import { errorMessage, getValidationErrors, mapValidationErrors } from "@/api/client";
import { POPUP_CLASS, POPUP_OVERLAY_CLASS } from "@/lib/popup";
import { cn } from "@/lib/utils";

const MIN_LENGTH = 7;   // same rule as the backend (and sign-up)

type Props = {
    isOpen: boolean;
    onClose: () => void;
    /** Called after the password was changed. */
    onChanged: () => void;
};

/** Current password + new password twice, in the shared pop-up style. */
export default function ChangePasswordDialog({ isOpen, onClose, onChanged }: Props) {
    return (
        <Dialog
            isOpen={isOpen}
            onOpenChange={open => { if (!open) onClose(); }}
            className={cn("sm:max-w-md", POPUP_CLASS)}
            overlayClassName={POPUP_OVERLAY_CLASS}
        >
            {/* Mounted only while open, so it starts empty every time */}
            {isOpen && <ChangePasswordForm onChanged={onChanged} />}
        </Dialog>
    );
}

type Field = "currentPassword" | "newPassword" | "confirm";

function ChangePasswordForm({ onChanged }: { onChanged: () => void }) {
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [confirm, setConfirm] = useState("");
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
    const [formError, setFormError] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const found: Partial<Record<Field, string>> = {};
        if (!current) found.currentPassword = "Required";
        if (next.length < MIN_LENGTH) found.newPassword = `At least ${MIN_LENGTH} characters`;
        else if (next === current) found.newPassword = "Must be different from the current one";
        if (confirm !== next) found.confirm = "Doesn't match";
        setErrors(found);
        if (Object.keys(found).length) return;

        setSaving(true);
        setFormError(null);
        try {
            await changePassword(current, next);
            onChanged();
        } catch (err) {
            const validation = getValidationErrors(err);
            if (validation) {
                const { fields, other } = mapValidationErrors(validation, ["currentPassword", "newPassword"] as const);
                setErrors(fields);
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
                <DialogTitle className="text-lg">Change password</DialogTitle>
                <DialogDescription>Enter your current password, then the new one twice.</DialogDescription>
            </DialogHeader>

            {formError && (
                <Alert variant="destructive">
                    <AlertDescription>{formError}</AlertDescription>
                </Alert>
            )}

            <FormField
                label="Current password"
                type="password"
                autoComplete="current-password"
                value={current}
                onChange={e => setCurrent(e.target.value)}
                error={errors.currentPassword}
                autoFocus
            />
            <FormField
                label="New password"
                type="password"
                autoComplete="new-password"
                value={next}
                onChange={e => setNext(e.target.value)}
                error={errors.newPassword}
            />
            <FormField
                label="Repeat new password"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                error={errors.confirm}
            />

            <DialogFooter>
                <DialogClose isDisabled={saving}>Cancel</DialogClose>
                <Button type="submit" isDisabled={saving}>{saving ? "Saving…" : "Change password"}</Button>
            </DialogFooter>
        </form>
    );
}
