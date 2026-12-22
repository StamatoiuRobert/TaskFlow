import { Input } from "@/components/ui/input";
import type React from "react";

type FormFieldProps = React.ComponentProps<typeof Input> & {
    error?: string
}

export default function FormField({ error, ...inputProps}: FormFieldProps){
    return (
        <div className="flex flex-col gap-0.5">
            {error && (
                <p className="text-xs text-destructive/80 font-medium">{error}</p>
            )}
            <Input {...inputProps} aria-invalid={!!error} />
        </div>
    )
}