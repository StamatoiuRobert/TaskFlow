import type React from "react";
import { useEffect, useState } from "react";
import { SearchX } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import Tag from "./Tag";
import { PriorityPill, StatusPill } from "./TaskPills";
import { DueMarker, ExpiryNote } from "./TaskMarkers";
import { searchTasks } from "@/api/tasksApi";
import { errorMessage } from "@/api/client";
import type { ProjectResponse } from "@/types/project";
import type { TaskResponse } from "@/types/task";
import type { TagResponse } from "@/types/tag";

const DEBOUNCE_MS = 250;   // wait for a pause in typing before asking the server

type Props = {
    query: string;
    projects: ProjectResponse[];
    tagsById: Map<number, TagResponse>;
    /** A result was clicked: open that task (in its own project). */
    onOpen: (task: TaskResponse) => void;
    /** Current time (ms) for the due date and timeout markers. */
    now: number;
    /** The board's tag filter: results without the chosen tags are left out. */
    matchesTags: (tagIds: number[]) => boolean;
};

type Answer = { query: string; tasks: TaskResponse[] } | { query: string; error: string };

/** Search results from every project, grouped by project, newest first. */
export default function SearchResults({ query, projects, tagsById, onOpen, now, matchesTags }: Props) {
    const q = query.trim();
    const [answer, setAnswer] = useState<Answer | null>(null);

    useEffect(() => {
        const abort = new AbortController();
        const timer = window.setTimeout(() => {
            searchTasks(q, undefined, abort.signal)
                .then(tasks => setAnswer({ query: q, tasks }))
                .catch(err => { if (!abort.signal.aborted) setAnswer({ query: q, error: errorMessage(err) }); });
        }, DEBOUNCE_MS);
        return () => { window.clearTimeout(timer); abort.abort(); };
    }, [q]);

    // Still waiting for the answer to what's typed now
    if (!answer || answer.query !== q) {
        return (
            <div className="flex flex-col gap-2 p-6">
                {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
            </div>
        );
    }

    if ("error" in answer) {
        return <p className="p-6 text-center text-sm text-destructive">Search failed: {answer.error}</p>;
    }

    // The board's tag filter applies to these results too
    const tasks = answer.tasks.filter(t => matchesTags(t.tagIds));

    if (tasks.length === 0) {
        return (
            <div className="flex flex-col items-center gap-2 p-10 text-center text-sm text-muted-foreground">
                <SearchX className="size-8" />
                {answer.tasks.length === 0
                    ? <>No tasks match “{q}” in any project.</>
                    : <>None of the {answer.tasks.length} tasks matching “{q}” have the tags you're filtering by.</>}
            </div>
        );
    }

    // Group by project, in the sidebar's order
    const byProject = new Map<number, TaskResponse[]>();
    for (const t of tasks) byProject.set(t.projectId, [...(byProject.get(t.projectId) ?? []), t]);
    const groups = projects.filter(p => byProject.has(p.id));

    return (
        <div className="flex flex-col gap-6 p-6">
            <p className="text-sm text-muted-foreground">
                {tasks.length} {tasks.length === 1 ? "task" : "tasks"} in {groups.length}{" "}
                {groups.length === 1 ? "project" : "projects"}
                {answer.tasks.length >= 100 && " (searched the newest 100)"}
            </p>
            {groups.map(project => (
                <section key={project.id} className="flex flex-col gap-2">
                    <h2 className="flex items-center gap-2 px-1 text-sm font-semibold">
                        <span
                            style={{ "--c": project.color } as React.CSSProperties}
                            className="size-2.5 rounded-full bg-(--c)"
                        />
                        {project.name}
                        <span className="font-normal text-muted-foreground">{byProject.get(project.id)!.length}</span>
                    </h2>
                    {byProject.get(project.id)!.map(task => (
                        <button
                            key={task.id}
                            type="button"
                            onClick={() => onOpen(task)}
                            className="flex flex-col gap-1.5 rounded-xl border bg-card p-3 text-left shadow-sm outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="mr-auto font-medium"><Highlight text={task.name} query={q} /></span>
                                <PriorityPill priority={task.priority} />
                                <StatusPill status={task.status} />
                            </div>
                            {task.description && (
                                <p className="line-clamp-2 text-sm text-muted-foreground">
                                    <Highlight text={snippet(task.description, q)} query={q} />
                                </p>
                            )}
                            {(task.dueDate || task.expiresAt) && (
                                <div className="flex flex-wrap items-center gap-2">
                                    <DueMarker dueDate={task.dueDate} status={task.status} now={now} />
                                    <ExpiryNote expiresAt={task.expiresAt} now={now} />
                                </div>
                            )}
                            {task.tagIds.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                    {task.tagIds.map(id => {
                                        const tag = tagsById.get(id);
                                        return tag ? <Tag key={id} name={tag.name} color={tag.color} /> : null;
                                    })}
                                </div>
                            )}
                        </button>
                    ))}
                </section>
            ))}
        </div>
    );
}

/** The text with every case-insensitive match of the query marked. */
function Highlight({ text, query }: { text: string; query: string }) {
    if (!query) return text;
    const parts: React.ReactNode[] = [];
    const lower = text.toLowerCase();
    const needle = query.toLowerCase();
    let at = 0;
    for (let i = lower.indexOf(needle); i !== -1; i = lower.indexOf(needle, at)) {
        if (i > at) parts.push(text.slice(at, i));
        parts.push(<mark key={i} className="rounded-sm bg-primary/25 px-0.5 text-foreground">{text.slice(i, i + query.length)}</mark>);
        at = i + query.length;
    }
    parts.push(text.slice(at));
    return parts;
}

/** For a long description, start shortly before the first match so it's visible. */
function snippet(text: string, query: string) {
    const i = text.toLowerCase().indexOf(query.toLowerCase());
    return i > 60 ? "…" + text.slice(i - 40) : text;
}
