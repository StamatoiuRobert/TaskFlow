import Tag from "./Tag";
import {
    TaskStatus,
    TaskPriority,
    taskStatusLabels,
    taskPriorityLabels,
} from "@/types/enums";

// ── Status ──────────────────────────────────────────────
export const StatusTodo       = () => <Tag name={taskStatusLabels[TaskStatus.Todo]}       color="#94a3b8" />;
export const StatusInProgress = () => <Tag name={taskStatusLabels[TaskStatus.InProgress]} color="#3b82f6" />;
export const StatusDone       = () => <Tag name={taskStatusLabels[TaskStatus.Done]}       color="#22c55e" />;

// ── Priority ────────────────────────────────────────────
export const PriorityLow    = () => <Tag name={taskPriorityLabels[TaskPriority.Low]}    color="#a3e635" />;
export const PriorityMedium = () => <Tag name={taskPriorityLabels[TaskPriority.Medium]} color="#f59e0b" />;
export const PriorityHigh   = () => <Tag name={taskPriorityLabels[TaskPriority.High]}   color="#ef4444" />;

// ── By value ────────────────────────────────────────────
const statusPills = {
    [TaskStatus.Todo]:       StatusTodo,
    [TaskStatus.InProgress]: StatusInProgress,
    [TaskStatus.Done]:       StatusDone,
};

const priorityPills = {
    [TaskPriority.Low]:    PriorityLow,
    [TaskPriority.Medium]: PriorityMedium,
    [TaskPriority.High]:   PriorityHigh,
};

export const StatusPill = ({ status }: { status: TaskStatus }) => {
    const Pill = statusPills[status];
    return <Pill />;
};

export const PriorityPill = ({ priority }: { priority: TaskPriority }) => {
    const Pill = priorityPills[priority];
    return <Pill />;
};
