import type React from "react";
import { useContext } from "react";
import { Check, type LucideIcon } from "lucide-react";
import { Pressable } from "react-aria-components";
// Not in react-aria's public index, but exported (react-aria-components itself imports from this path)
import { ClearPressResponder } from "react-aria/private/interactions/PressResponder";
import { cn } from "@/lib/utils";
import { MenuPriorityContext } from "@/lib/contextMenuPriority";

import {
    ContextMenu as ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuLabel,
    ContextMenuSeparator,
    ContextMenuSub,
    ContextMenuSubContent,
    ContextMenuSubTrigger,
    ContextMenuTrigger,
} from "@/components/ui/context-menu";

/**
 * Right-click menu, built on shadcn's context menu (components/ui/context-menu.tsx, React Aria based).
 *
 * Wrap one element: right-clicking it (or long-pressing on touch) opens the menu at the pointer.
 * Arrows move, Enter picks, Escape closes; a right-click outside closes it too.
 * Menus nest: only one opens per right-click, picked by priority (lib/contextMenuPriority.ts).
 *
 * Items are plain data, so pages describe *what* is in the menu, not how it's drawn.
 */

type Item = {
    label: string;
    icon?: LucideIcon;
    onSelect: () => void;
    checked?: boolean;       // check mark on the right (e.g. the current status)
    destructive?: boolean;   // red, for delete
    disabled?: boolean;
    swatch?: string;         // a colour dot instead of an icon (e.g. a tag's colour)
};

export type ContextMenuEntry =
    | Item
    | { separator: true }
    | { heading: string; items: ContextMenuEntry[] }                    // titled group, shown inline
    | { submenu: string; icon?: LucideIcon; items: ContextMenuEntry[] }; // opens to the side

type Props = {
    items: ContextMenuEntry[] | (() => ContextMenuEntry[]);
    children: React.ReactNode;
    disabled?: boolean;
    /** See lib/contextMenuPriority.ts. Only the highest-priority menu around the pointer opens. */
    priority?: number;
    /** Element that wraps the children and receives the right-click: div (default) or span for inline things. */
    as?: "div" | "span";
    className?: string;
    /** Extra attributes/handlers for the wrapper element (e.g. drag-and-drop). Kept when the menu is off. */
    wrapperProps?: React.HTMLAttributes<HTMLElement> & { draggable?: boolean };
};

export default function ContextMenu({ items, children, disabled, priority = 0, as: Tag = "div", className, wrapperProps }: Props) {
    const outer = useContext(MenuPriorityContext);

    // Quiet when turned off, or when a menu around this one outranks it: the right-click then
    // bubbles up to that menu. Same wrapper either way, so the layout doesn't jump.
    if (disabled || outer > priority) return <Tag {...wrapperProps} className={className}>{children}</Tag>;

    const entries = typeof items === "function" ? items() : items;

    return (
        <ContextMenuTrigger>
            {/* React Aria's trigger must be a focusable DOM element: tabIndex 0 lets keyboard users reach it */}
            <Pressable>
                {/* draggable on this element also stops React Aria from cancelling the native drag on mousedown */}
                <Tag {...wrapperProps} tabIndex={0} className={cn("rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50", className)}>
                    {/* React Aria merges every PressResponder with the ones around it, so without this
                        an inner trigger would also carry the outer menus' right-click handler and one
                        right-click would open them all. Clearing it here keeps each menu to itself. */}
                    <ClearPressResponder>
                        <MenuPriorityContext.Provider value={Math.max(outer, priority)}>
                            {children}
                        </MenuPriorityContext.Provider>
                    </ClearPressResponder>
                </Tag>
            </Pressable>
            <ContextMenuContent className="w-auto min-w-48 max-w-72">
                {renderEntries(entries)}
            </ContextMenuContent>
        </ContextMenuTrigger>
    );
}

function renderEntries(entries: ContextMenuEntry[], prefix = ""): React.ReactNode[] {
    return entries.map((entry, i) => {
        const key = `${prefix}${i}`;

        if ("separator" in entry) return <ContextMenuSeparator key={key} />;

        if ("heading" in entry) {
            if (entry.items.length === 0) return null;
            return (
                <ContextMenuGroup key={key}>
                    <ContextMenuLabel>{entry.heading}</ContextMenuLabel>
                    {renderEntries(entry.items, `${key}-`)}
                </ContextMenuGroup>
            );
        }

        if ("submenu" in entry) {
            const Icon = entry.icon;
            return (
                <ContextMenuSub key={key}>
                    <ContextMenuSubTrigger textValue={entry.submenu}>
                        {Icon ? <Icon /> : <span className="size-4" />}
                        {entry.submenu}
                    </ContextMenuSubTrigger>
                    <ContextMenuSubContent className="max-h-72 max-w-64">
                        {renderEntries(entry.items, `${key}-`)}
                    </ContextMenuSubContent>
                </ContextMenuSub>
            );
        }

        const Icon = entry.icon;
        return (
            <ContextMenuItem
                key={key}
                textValue={entry.label}
                isDisabled={entry.disabled}
                variant={entry.destructive ? "destructive" : "default"}
                onAction={entry.onSelect}
            >
                {entry.swatch ? (
                    <span
                        style={{ "--c": entry.swatch } as React.CSSProperties}
                        className="mx-0.75 size-2.5 shrink-0 rounded-full bg-(--c)"
                    />
                ) : Icon ? (
                    <Icon />
                ) : (
                    <span className="size-4 shrink-0" />
                )}
                <span className="flex-1 truncate">{entry.label}</span>
                {entry.checked && <Check className="ml-2" />}
            </ContextMenuItem>
        );
    });
}
