import type React from "react";
import { Pencil, Trash2 } from "lucide-react";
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
import {
    StatusTodo, StatusInProgress, StatusDone,
    PriorityLow, PriorityMedium, PriorityHigh,
} from "./TaskPills";
import { TaskStatus, TaskPriority } from "@/types/enums";
import type { Task as TaskType } from "@/types/task";

const statusPill: Record<TaskStatus, React.ReactNode> = {
    [TaskStatus.Todo]:       <StatusTodo />,
    [TaskStatus.InProgress]: <StatusInProgress />,
    [TaskStatus.Done]:       <StatusDone />,
};

const priorityPill: Record<TaskPriority, React.ReactNode> = {
    [TaskPriority.Low]:    <PriorityLow />,
    [TaskPriority.Medium]: <PriorityMedium />,
    [TaskPriority.High]:   <PriorityHigh />,
};

type TaskCardProps = React.ComponentProps<typeof Card> & {
    task: TaskType,
    onEdit?: () => void,     // when given, the card shows an edit button
    onDelete?: () => void,   // when given, the card shows a delete button
}

export default function Task({ task, onEdit, onDelete, ...cardProps }: TaskCardProps) {
    return (
        <Card {...cardProps}>
            <CardHeader>
                <CardTitle className="text-xl font-semibold leading-tight">
                    {task.name}
                </CardTitle>
                <CardAction className="flex items-center gap-1.5">
                    {priorityPill[task.priority]}
                    {statusPill[task.status]}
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

            {task.tags.length > 0 && (
                <CardFooter className="flex flex-wrap gap-1.5">
                    {task.tags.map(tag => (
                        <Tag key={tag.name} name={tag.name} color={tag.color} />
                    ))}
                </CardFooter>
            )}
        </Card>
    );
}
