import { useRef, useState } from "react";
import { Check, Download, Monitor, Moon, Palette, Sun, TriangleAlert, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ThemeCarousel from "@/components/profile/ThemeCarousel";
import { errorMessage } from "@/api/client";
import { saveCustomThemes } from "@/api/userApis";
import { useThemeState } from "@/hooks/useTheme";
import { allThemes, isBuiltIn, setCustomThemes, setThemePrefs, type ThemeMode } from "@/lib/theme";
import { MAX_CUSTOM_THEMES, parseThemeFile, type ThemeFile } from "@/themes";

const MODES: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
    { mode: "light", label: "Light", icon: Sun },
    { mode: "dark", label: "Dark", icon: Moon },
    { mode: "system", label: "System", icon: Monitor },
];

const MAX_FILE_BYTES = 100_000;

type Message = { kind: "ok" | "error"; text: string };

/**
 * Theme picker: a carousel of the built-in themes (src/themes) and imported ones, plus light / dark / system.
 * Everything applies at once. Imported themes are theme JSON files, saved on the account.
 */
export default function ThemeCard() {
    const state = useThemeState();
    const { themeId, mode, resolved, customThemes } = state;
    const themes = allThemes(state);
    const fileInput = useRef<HTMLInputElement>(null);
    const [message, setMessage] = useState<Message | null>(null);

    // Saves the imported themes on the account; they're already applied and cached in this browser
    const store = (next: ThemeFile[], done: string) => {
        setCustomThemes(next);
        setMessage({ kind: "ok", text: done });
        saveCustomThemes(next).catch(err => setMessage({
            kind: "error",
            text: `${done} But it couldn't be saved to your account (${errorMessage(err)}), so it's only in this browser for now.`,
        }));
    };

    const importFile = async (file: File) => {
        setMessage(null);
        if (file.size > MAX_FILE_BYTES) {
            setMessage({ kind: "error", text: "That file is too big for a theme (over 100 KB)." });
            return;
        }

        let theme: ThemeFile;
        try {
            theme = parseThemeFile(JSON.parse(await file.text()));
        } catch (err) {
            const text = err instanceof SyntaxError ? "That file isn't valid JSON." : errorMessage(err);
            setMessage({ kind: "error", text: `Couldn't import ${file.name}: ${text}` });
            return;
        }

        if (isBuiltIn(theme.id)) {
            setMessage({ kind: "error", text: `Couldn't import ${file.name}: "${theme.id}" is the id of a built-in theme. Give the theme another id.` });
            return;
        }
        const replacing = customThemes.some(t => t.id === theme.id);
        if (!replacing && customThemes.length >= MAX_CUSTOM_THEMES) {
            setMessage({ kind: "error", text: `You can have up to ${MAX_CUSTOM_THEMES} imported themes. Remove one first.` });
            return;
        }

        store(
            replacing ? customThemes.map(t => (t.id === theme.id ? theme : t)) : [...customThemes, theme],
            replacing ? `Updated "${theme.name}".` : `Imported "${theme.name}".`,
        );
        setThemePrefs({ themeId: theme.id });
    };

    const remove = (id: string) => {
        const theme = customThemes.find(t => t.id === id);
        if (theme) store(customThemes.filter(t => t.id !== id), `Removed "${theme.name}".`);
    };

    // Downloads the theme on screen as a JSON file: to share it, or as a starting point for a new one
    const exportCurrent = () => {
        const theme = themes.find(t => t.id === themeId);
        if (!theme) return;
        const url = URL.createObjectURL(new Blob([JSON.stringify(theme, null, 2) + "\n"], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `${theme.id}.json`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
    };

    return (
        <Card>
            <CardContent className="flex flex-col gap-3 text-sm">
                <div className="flex items-center gap-3">
                    <Palette className="size-4 text-muted-foreground" />
                    <span className="text-base font-semibold">Theme</span>
                </div>
                <p className="text-muted-foreground">
                    The colours of the whole app. Every theme comes in a light and a dark version.
                </p>

                <ThemeCarousel
                    themes={themes}
                    selectedId={themeId}
                    resolved={resolved}
                    onSelect={id => setThemePrefs({ themeId: id })}
                    isCustom={id => !isBuiltIn(id)}
                    onRemove={remove}
                />

                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Light or dark">
                    {MODES.map(m => (
                        <Button
                            key={m.mode}
                            size="sm"
                            variant={mode === m.mode ? "default" : "outline"}
                            aria-pressed={mode === m.mode}
                            onPress={() => setThemePrefs({ mode: m.mode })}
                        >
                            <m.icon /> {m.label}
                        </Button>
                    ))}
                </div>

                <div className="flex flex-col gap-2 border-t pt-3">
                    <p className="text-muted-foreground">
                        Got a theme file from someone else? Import it here. To make your own, export a theme and change its colours.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        <Button size="sm" variant="outline" onPress={() => fileInput.current?.click()}>
                            <Upload /> Import theme…
                        </Button>
                        <Button size="sm" variant="ghost" onPress={exportCurrent}>
                            <Download /> Export this theme
                        </Button>
                    </div>
                    <input
                        ref={fileInput}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={e => {
                            const file = e.target.files?.[0];
                            e.target.value = "";   // so picking the same file again still imports it
                            if (file) void importFile(file);
                        }}
                    />
                    {message && (
                        <p
                            role={message.kind === "error" ? "alert" : "status"}
                            className={message.kind === "error" ? "flex gap-1.5 text-destructive" : "flex gap-1.5 text-primary"}
                        >
                            {message.kind === "error"
                                ? <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                                : <Check className="mt-0.5 size-4 shrink-0" />}
                            {message.text}
                        </p>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
