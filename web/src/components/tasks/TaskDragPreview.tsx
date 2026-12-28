import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { PriorityPill, StatusPill } from "./TaskPills";
import type { TaskPriority, TaskStatus } from "@/types/enums";

type Props = {
    name: string,
    status: TaskStatus,
    priority: TaskPriority,
    /** Where the pointer was when the drag started, so the first frame is already in place. */
    start: { x: number, y: number },
};

/**
 * The small, half-transparent card that follows the pointer while a task is dragged:
 * just the name, priority and status. (The browser's own drag ghost is hidden, see lib/taskDrag.ts.)
 */
export default function TaskDragPreview({ name, status, priority, start }: Props) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // dragover fires on whatever is under the pointer, all over the page, with real coordinates
        // (the "drag" event reports 0,0 in Firefox). Move the element directly: no re-render per frame.
        const move = (e: DragEvent) => {
            if (ref.current) ref.current.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;
        };
        document.addEventListener("dragover", move);
        return () => document.removeEventListener("dragover", move);
    }, []);

    return createPortal(
        <div
            ref={ref}
            style={{ transform: `translate(${start.x + 12}px, ${start.y + 12}px)` }}
            className="pointer-events-none fixed top-0 left-0 z-50 flex max-w-64 items-center gap-2 rounded-lg border bg-card px-3 py-2 opacity-50 shadow-lg"
        >
            <span className="truncate text-sm font-semibold">{name}</span>
            <PriorityPill priority={priority} />
            <StatusPill status={status} />
        </div>,
        document.body,
    );
}
