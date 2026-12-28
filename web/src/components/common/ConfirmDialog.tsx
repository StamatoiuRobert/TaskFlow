import { useState } from "react";

import { Dialog, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { errorMessage } from "@/api/client";
import { POPUP_CLASS, POPUP_OVERLAY_CLASS } from "@/lib/popup";
import { cn } from "@/lib/utils";

type Props = {
    isOpen: boolean;
    title: string;
    description: React.ReactNode;
    confirmLabel?: string;
    /** Does the work (e.g. the DELETE call). If it throws, the error is shown and the dialog stays open. */
    onConfirm: () => Promise<void>;
    onClose: () => void;
};

/** "Are you sure?" pop-up for destructive actions, with the app's pop-up animation. */
export default function ConfirmDialog({ isOpen, onClose, ...rest }: Props) {
    return (
        <Dialog
            isOpen={isOpen}
            onOpenChange={open => { if (!open) onClose(); }}
            className={cn("sm:max-w-sm", POPUP_CLASS)}
            overlayClassName={POPUP_OVERLAY_CLASS}
        >
            {/* Mounted only while open, so busy/error start clean every time */}
            {isOpen && <ConfirmBody {...rest} />}
        </Dialog>
    );
}

function ConfirmBody({ title, description, confirmLabel = "Delete", onConfirm }: Omit<Props, "isOpen" | "onClose">) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const confirm = async () => {
        setBusy(true);
        setError(null);
        try {
            await onConfirm();
        } catch (err) {
            setError(errorMessage(err));
            setBusy(false);
        }
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle className="text-lg">{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
            </DialogHeader>

            {error && (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <DialogFooter>
                <DialogClose isDisabled={busy}>Cancel</DialogClose>
                <Button variant="destructive" onPress={confirm} isDisabled={busy}>
                    {busy ? "Deleting…" : confirmLabel}
                </Button>
            </DialogFooter>
        </>
    );
}
