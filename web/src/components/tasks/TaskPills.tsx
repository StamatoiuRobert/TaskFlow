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
