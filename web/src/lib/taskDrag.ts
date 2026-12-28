import type React from 'react'

/**
 * Dragging a task card (native HTML5 drag and drop).
 *
 * The browser only lets drop targets read dataTransfer on drop, not while hovering, so the task
 * being dragged is also kept here: columns and sidebar projects check it to decide whether to
 * light up (e.g. a project doesn't accept its own tasks).
 */

const MIME = 'application/x-taskflow-task'

export type TaskDrag = { taskId: number; projectId: number }

let current: TaskDrag | null = null

// 1×1 transparent image: hides the browser's own drag ghost so our small preview shows instead
const emptyImage = typeof Image !== 'undefined' ? new Image() : null
if (emptyImage) emptyImage.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

let startedTimer: number | undefined

/**
 * Call from the card's onDragStart. `onStarted` runs just after the drag has begun: changing the
 * dragged element during dragstart itself (e.g. hiding it) makes the browser cancel the drag.
 */
export function startTaskDrag(e: React.DragEvent, drag: TaskDrag, onStarted?: () => void) {
  current = drag
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData(MIME, JSON.stringify(drag))   // Firefox won't start a drag without data
  if (emptyImage) e.dataTransfer.setDragImage(emptyImage, 0, 0)
  window.clearTimeout(startedTimer)
  if (onStarted) startedTimer = window.setTimeout(onStarted)
}

export function endTaskDrag() {
  window.clearTimeout(startedTimer)
  current = null
}

/** The task being dragged, if a task card is being dragged right now. */
export function currentTaskDrag(): TaskDrag | null {
  return current
}

/**
 * Handlers for a drop target. `accepts` decides whether this drag may land here;
 * `onHover(true/false)` is for highlighting.
 */
export function taskDropTarget(
  accepts: (drag: TaskDrag) => boolean,
  onDrop: (drag: TaskDrag) => void,
  onHover: (over: boolean) => void,
): Pick<React.HTMLAttributes<HTMLElement>, 'onDragEnter' | 'onDragOver' | 'onDragLeave' | 'onDrop'> {
  const ok = () => current !== null && accepts(current)
  return {
    onDragEnter: e => { if (ok()) { e.preventDefault(); onHover(true) } },
    onDragOver: e => {
      if (!ok()) return
      e.preventDefault()   // allows the drop
      e.dataTransfer.dropEffect = 'move'
    },
    // Leaving into one of our own children isn't leaving
    onDragLeave: e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onHover(false) },
    onDrop: e => {
      onHover(false)
      const drag = current
      if (!drag || !accepts(drag)) return
      e.preventDefault()
      e.stopPropagation()   // handled here; no outer target should handle it too
      current = null
      onDrop(drag)
    },
  }
}
