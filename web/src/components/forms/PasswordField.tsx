import { Eye, EyeOff} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";
import { useId, useState } from "react";
import { cn } from "cn";

type PasswordFieldProps = React.ComponentProps<typeof Input> & {
    label: string
    error?: string
}


export default function PasswordField({error, label, className, ...inputProps}: PasswordFieldProps) {
    const [visible, setVisible] = useState(false);

    const id = useId();

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
                <label htmlFor={id} className="text-sm font-medium">{label}</label>
                {error && <span id={`${id}-error`} className="text-xs text-destructive">{error}</span>}
            </div>
            <div className="relative">
                <Input 
                    {...inputProps} 
                    id={id} 
                    type={visible ? "text" : "password"} 
                    className={cn("pr-10", className)}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${id}-error`: undefined}
                />
                <TooltipTrigger delay={200} closeDelay={300}>
                    <button
                        type="button"
                        onClick={() => setVisible(v => !v)}
                        aria-label={visible ? "Hide password" : "Show password"}
                        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                    >
                        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                    <Tooltip>{visible ? "Hide password" : "Show password"}</Tooltip>
                </TooltipTrigger>
            </div>
        </div>
    );
}