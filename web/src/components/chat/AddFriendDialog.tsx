import type React from "react";
import { useState } from "react";

import { Dialog, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import FormField from "@/components/forms/FormField";
import { sendFriendRequest } from "@/api/chatApis";
import { errorMessage, getValidationErrors } from "@/api/client";
import { POPUP_CLASS, POPUP_OVERLAY_CLASS } from "@/lib/popup";
import { cn } from "@/lib/utils";

type Props = {
    isOpen: boolean;
    onClose: () => void;
    /** The request went out (or, if they had asked you, you're friends now). */
    onSent: () => void;
};

/** "Add friend": a friend request by email, in the shared pop-up style. */
export default function AddFriendDialog({ isOpen, onClose, onSent }: Props) {
    return (
        <Dialog
            isOpen={isOpen}
            onOpenChange={open => { if (!open) onClose(); }}
            className={cn("sm:max-w-sm", POPUP_CLASS)}
            overlayClassName={POPUP_OVERLAY_CLASS}
        >
            {/* Mounted only while open, so it starts empty every time */}
            {isOpen && <AddFriendForm onSent={onSent} />}
        </Dialog>
    );
}

function AddFriendForm({ onSent }: { onSent: () => void }) {
    const [email, setEmail] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [sending, setSending] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim()) { setError("Enter their email"); return; }
        setSending(true);
        setError(null);
        try {
            await sendFriendRequest(email.trim());
            onSent();
        } catch (err) {
            const validation = getValidationErrors(err);
            setError(validation ? "That doesn't look like an email" : errorMessage(err));
            setSending(false);
        }
    };

    return (
        <form onSubmit={submit} className="grid gap-4">
            <DialogHeader>
                <DialogTitle className="text-lg">Add a friend</DialogTitle>
                <DialogDescription>
                    They get a friend request. Once they accept, you can chat.
                </DialogDescription>
            </DialogHeader>

            <FormField
                label="Their email"
                type="email"
                autoComplete="off"
                placeholder="friend@example.com"
                value={email}
                onChange={e => { setEmail(e.target.value); setError(null); }}
                maxLength={64}
                error={error ?? undefined}
                autoFocus
            />

            <DialogFooter>
                <DialogClose isDisabled={sending}>Cancel</DialogClose>
                <Button type="submit" isDisabled={sending}>{sending ? "Sending…" : "Send request"}</Button>
            </DialogFooter>
        </form>
    );
}
