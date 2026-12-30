import type React from "react";
import { useState } from "react";

import { Dialog, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import FormField from "@/components/forms/FormField";
import { updateUserCredentials } from "@/api/userApis";
import { ApiError, errorMessage, getValidationErrors, mapValidationErrors } from "@/api/client";
import type { UserResponse } from "@/types/user";
import { POPUP_CLASS, POPUP_OVERLAY_CLASS } from "@/lib/popup";
import { cn } from "@/lib/utils";

const MAX_LENGTH = 64;   // same limit as the backend

type Props = {
    isOpen: boolean;
    currentEmail: string;
    onClose: () => void;
    /** Called with the updated user after the email was changed. */
    onChanged: (user: UserResponse) => void;
};

/**
 * Changes the sign-in email straight away. Later this should email a code to the new address
 * and only switch once it's entered; for now the API checks that the domain receives mail.
 */
export default function ChangeEmailDialog({ isOpen, currentEmail, onClose, onChanged }: Props) {
    return (
        <Dialog
            isOpen={isOpen}
            onOpenChange={open => { if (!open) onClose(); }}
            className={cn("sm:max-w-md", POPUP_CLASS)}
            overlayClassName={POPUP_OVERLAY_CLASS}
        >
            {/* Mounted only while open, so it starts empty every time */}
            {isOpen && <ChangeEmailForm currentEmail={currentEmail} onChanged={onChanged} />}
        </Dialog>
    );
}

function ChangeEmailForm({ currentEmail, onChanged }: { currentEmail: string; onChanged: (user: UserResponse) => void }) {
    const [email, setEmail] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const next = email.trim();
        if (!next) {
            setError("Required");
            return;
        }
        if (next.toLowerCase() === currentEmail.toLowerCase()) {
            setError("That's already your email");
            return;
        }

        setSaving(true);
        setError(null);
        setFormError(null);
        try {
            onChanged(await updateUserCredentials({ email: next }));
        } catch (err) {
            const validation = getValidationErrors(err);
            if (validation) {
                // "Email": not an email, too long, or a domain that doesn't receive mail
                const { fields, other } = mapValidationErrors(validation, ["email"] as const);
                setError(fields.email ?? null);
                setFormError(other.length ? other.join(" ") : null);
            } else if (err instanceof ApiError && err.status === 409) {
                setError("Another account already uses this email");
            } else {
                setFormError(errorMessage(err));
            }
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="grid gap-4">
            <DialogHeader>
                <DialogTitle className="text-lg">Change email</DialogTitle>
                <DialogDescription className="wrap-break-word">
                    You sign in with <span className="font-medium text-foreground">{currentEmail}</span>. After the
                    change, sign in with the new email instead, and friends add you by it.
                </DialogDescription>
            </DialogHeader>

            {formError && (
                <Alert variant="destructive">
                    <AlertDescription>{formError}</AlertDescription>
                </Alert>
            )}

            <FormField
                label="New email"
                type="email"
                autoComplete="email"
                maxLength={MAX_LENGTH}
                value={email}
                onChange={e => { setEmail(e.target.value); setError(null); }}
                error={error ?? undefined}
                autoFocus
            />

            <DialogFooter>
                <DialogClose isDisabled={saving}>Cancel</DialogClose>
                <Button type="submit" isDisabled={saving}>{saving ? "Saving…" : "Change email"}</Button>
            </DialogFooter>
        </form>
    );
}
