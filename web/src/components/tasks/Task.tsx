import type React from "react";
import { AlarmClock, CalendarClock, Pencil, Timer, Trash2 } from "lucide-react";
import { formatRemaining } from "@/lib/duration";
import { dueDeadline, dueLevel, formatDueIn } from "@/lib/due";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle
} from "@/components/ui/card"
import Tag from "./Tag";
import { PriorityPill, StatusPill } from "./TaskPills";
import type { Task as TaskType } from "@/types/task";
import type { Tag as TagType } from "@/types/tag";
import ContextMenu, { type ContextMenuEntry } from "@/components/common/ContextMenu";
import InlineRename from "@/components/common/InlineRename";
import { MENU_PRIORITY } from "@/lib/contextMenuPriority";

type TaskCardProps = React.ComponentProps<typeof Card> & {
    task: TaskType,
    onEdit?: () => void,     // when given, the card shows an edit button
    onDelete?: () => void,   // when given, the card shows a delete button
    /** Right-click menu for the card. */
    menu?: () => ContextMenuEntry[],
    /** Right-click menu for one of the card's tag pills (wins over the card's menu there). */
    tagMenu?: (tag: TagType) => ContextMenuEntry[],
    /** While true, the title is a text field; Enter / click away calls onRename, Escape onRenameCancel. */
    renaming?: boolean,
    onRename?: (name: string) => void,
    onRenameCancel?: () => void,
    /** Tag (by id) currently being renamed on this card: its pill is a text field. */
    renamingTagId?: number | null,
    onTagRename?: (tag: TagType, name: string) => void,
    onTagRenameCancel?: () => void,
    /** Drag handlers for the card. When given (and not renaming), the card can be dragged. */
    dragProps?: Pick<React.HTMLAttributes<HTMLElement>, "onDragStart" | "onDragEnd">,
    /** Hidden while it is being dragged (the small preview stands in for it). */
    dragging?: boolean,
    /** Current time (ms), for the countdown of a done task with a timeout. */
    now?: number,
}

export default function Task({
    task, onEdit, onDelete, menu, tagMenu, renaming, onRename, onRenameCancel,
    renamingTagId, onTagRename, onTagRenameCancel, dragProps, dragging, now, ...cardProps
}: TaskCardProps) {
    const draggable = !!dragProps && !renaming && renamingTagId == null;
    const dueAt = now !== undefined ? dueLevel(task, now) : null;
    return (
        <ContextMenu
            items={menu ?? []}
            disabled={!menu || renaming}
            priority={MENU_PRIORITY.task}
            // display:none rather than unmounting: removing the dragged element would cancel the drag
            className={dragging ? "hidden" : undefined}
            wrapperProps={draggable ? { draggable: true, ...dragProps } : undefined}
        >
        <Card {...cardProps}>
            <CardHeader>
                <CardTitle className="text-xl font-semibold leading-tight">
                    {renaming ? (
                        <InlineRename
                            value={task.name}
                            maxLength={128}
                            aria-label="Task name"
                            onSubmit={name => onRename?.(name)}
                            onCancel={() => onRenameCancel?.()}
                        />
                    ) : (
                        task.name
                    )}
                </CardTitle>
                <CardAction className="flex items-center gap-1.5">
                    <PriorityPill priority={task.priority} />
                    <StatusPill status={task.status} />
                    {onEdit && (
                        <Button variant="ghost" size="icon-xs" onPress={onEdit} aria-label={`Edit ${task.name}`}>
                            <Pencil />
                        </Button>
                    )}
                    {onDelete && (
                        <Button
                            variant="ghost"
                            size="icon-xs"
                            onPress={onDelete}
                            aria-label={`Delete ${task.name}`}
                            className="hover:bg-destructive/10 hover:text-destructive"
                        >
                            <Trash2 />
                        </Button>
                    )}
                </CardAction>
            </CardHeader>

            {task.description && (
                <CardContent>
                    <CardDescription className="whitespace-pre-line">
                        {task.description}
                    </CardDescription>
                </CardContent>
            )}

            {dueAt && task.dueDate && now !== undefined && (
                <CardContent className="-mt-2">
                    {/* Deadline marker: neutral, yellow under a day, red under an hour */}
                    <span
                        className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
                            dueAt === "normal" && "border-border text-muted-foreground",
                            dueAt === "soon" && "border-amber-500/40 bg-amber-400/15 text-amber-700 dark:text-amber-300",
                            dueAt === "urgent" && "border-red-500/50 bg-red-500/15 text-red-700 dark:text-red-300",
                        )}
                        title={`Due by the end of ${new Date(dueDeadline(task.dueDate) - 1).toLocaleDateString(undefined, { dateStyle: "full" })}`}
                    >
                        {dueAt === "urgent" ? <AlarmClock className="size-3.5 animate-pulse" /> : <CalendarClock className="size-3.5" />}
                        Due in {formatDueIn(task.dueDate, now)}
                    </span>
                </CardContent>
            )}

            {task.expiresAt && now !== undefined && (
                <CardContent className="-mt-2">
                    <span
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground"
                        title={`Deleted on ${new Date(task.expiresAt).toLocaleString()} (done tasks timeout, see Profile)`}
                    >
                        <Timer className="size-3.5" />
                        Deletes in {formatRemaining(task.expiresAt, now)}
                    </span>
                </CardContent>
            )}

            {task.tags.length > 0 && (
                <CardFooter className="flex flex-wrap gap-1.5">
                    {task.tags.map(tag =>
                        tag.id !== undefined && tag.id === renamingTagId ? (
                            // Rename in place: the pill becomes a small text field in the tag's colour
                            <span
                                key={tag.id}
                                style={{ "--c": tag.color } as React.CSSProperties}
                                className="inline-flex w-28 rounded-full border border-(--c)"
                            >
                                <InlineRename
                                    value={tag.name}
                                    maxLength={32}
                                    aria-label="Tag name"
                                    className="h-5 rounded-full border-0 px-2 text-xs ring-0"
                                    onSubmit={name => onTagRename?.(tag, name)}
                                    onCancel={() => onTagRenameCancel?.()}
                                />
                            </span>
                        ) : (
                            <ContextMenu
                                key={tag.id ?? tag.name}
                                items={() => tagMenu?.(tag) ?? []}
                                disabled={!tagMenu}
                                priority={MENU_PRIORITY.tag}
                                as="span"
                                className="inline-flex rounded-full"
                            >
                                <Tag name={tag.name} color={tag.color} />
                            </ContextMenu>
                        ),
                    )}
                </CardFooter>
            )}
        </Card>
        </ContextMenu>
    );
}
