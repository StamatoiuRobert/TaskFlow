import { useState } from "react";
import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { currentTheme, setTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Sun / moon button that flips between light and dark. The choice is remembered (lib/theme.ts). */
export default function ThemeToggle({ className }: { className?: string }) {
    const [theme, setThemeState] = useState<Theme>(currentTheme);
    const next: Theme = theme === "dark" ? "light" : "dark";

    const toggle = () => {
        setTheme(next);
        setThemeState(next);
    };

    return (
        <Button
            variant="ghost"
            size="icon"
            onPress={toggle}
            aria-label={`Switch to ${next} theme`}
            className={cn("relative", className)}
        >
            {/* Both icons are stacked; the one for the current theme spins and fades in */}
            <Sun className={cn("absolute transition-all duration-300", theme === "dark" ? "scale-0 -rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100")} />
            <Moon className={cn("absolute transition-all duration-300", theme === "dark" ? "scale-100 rotate-0 opacity-100" : "scale-0 rotate-90 opacity-0")} />
        </Button>
    );
}
