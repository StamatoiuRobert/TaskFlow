import { Input } from "@/components/ui/input";
import type React from "react";
import { useId } from "react";

type FormFieldProps = React.ComponentProps<typeof Input> & {
    label: string
    error?: string
}

export default function FormField({ label, error, id, ...inputProps}: FormFieldProps){
    const autoId = useId();
    const inputId = id ?? autoId;
    const errorId = `${inputId}-error`;
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
                <label htmlFor={inputId} className="text-sm font-medium">{label}</label>
                {error && <span id={errorId} className="text-xs text-destructive">{error}</span>}
            </div>
            <Input id={inputId} {...inputProps} aria-invalid={!!error} aria-describedby={error ? errorId : undefined}/>
        </div>
    );
}