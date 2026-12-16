export const TaskStatus = {
  Todo: 0,
  InProgress: 1,
  Done: 2,
} as const
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus]

export const TaskPriority = {
  Low: 0,
  Medium: 1,
  High: 2,
} as const
export type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority]

export const taskStatusLabels: Record<TaskStatus, string> = {
  [TaskStatus.Todo]: 'To do',
  [TaskStatus.InProgress]: 'In progress',
  [TaskStatus.Done]: 'Done',
}

export const taskPriorityLabels: Record<TaskPriority, string> = {
  [TaskPriority.Low]: 'Low',
  [TaskPriority.Medium]: 'Medium',
  [TaskPriority.High]: 'High',
}