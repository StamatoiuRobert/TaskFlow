import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useThemeState } from "@/hooks/useTheme";
import { setThemePrefs, type Mode } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Sun / moon button that flips between light and dark (leaving "system" mode). The choice is remembered (lib/theme.ts). */
export default function ThemeToggle({ className }: { className?: string }) {
    const { resolved } = useThemeState();
    const next: Mode = resolved === "dark" ? "light" : "dark";

    return (
        <Button
            variant="ghost"
            size="icon"
            onPress={() => setThemePrefs({ mode: next })}
            aria-label={`Switch to ${next} mode`}
            className={cn("relative", className)}
        >
            {/* Both icons are stacked; the one for the current mode spins and fades in */}
            <Sun className={cn("absolute transition-all duration-300", resolved === "dark" ? "scale-0 -rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100")} />
            <Moon className={cn("absolute transition-all duration-300", resolved === "dark" ? "scale-100 rotate-0 opacity-100" : "scale-0 rotate-90 opacity-0")} />
        </Button>
    );
}
