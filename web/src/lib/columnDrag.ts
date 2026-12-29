import type React from 'react'

/**
 * Dragging a board column by its header to reorder the columns (native HTML5 drag and drop).
 *
 * Same idea as lib/taskDrag.ts: the column being dragged is kept here, so drop targets can decide
 * whether to light up while hovering. Task drags and column drags never react to each other:
 * each module only acts while its own drag is going on.
 */

const MIME = 'application/x-taskflow-column'

export type ColumnKey = number | 'completed'

let current: ColumnKey | null = null
let startedTimer: number | undefined

/**
 * Call from the column's onDragStart. `image` is what follows the pointer (the header row);
 * `onStarted` runs just after the drag has begun (changing the dragged element during
 * dragstart itself makes the browser cancel the drag, or changes the drag image).
 */
export function startColumnDrag(e: React.DragEvent, key: ColumnKey, image: Element | null, onStarted?: () => void) {
  current = key
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData(MIME, String(key))   // Firefox won't start a drag without data
  if (image) {
    const box = image.getBoundingClientRect()
    e.dataTransfer.setDragImage(image, e.clientX - box.left, e.clientY - box.top)
  }
  window.clearTimeout(startedTimer)
  if (onStarted) startedTimer = window.setTimeout(onStarted)
}

export function endColumnDrag() {
  window.clearTimeout(startedTimer)
  current = null
}

type DropProps = Pick<React.HTMLAttributes<HTMLElement>, 'onDragEnter' | 'onDragOver' | 'onDragLeave' | 'onDrop'>

/** Handlers for a column that other columns can be dropped onto (not onto itself). */
export function columnDropTarget(
  key: ColumnKey,
  onDrop: (dragged: ColumnKey) => void,
  onHover: (over: boolean) => void,
): DropProps {
  const ok = () => current !== null && current !== key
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
      const dragged = current
      if (dragged === null || dragged === key) return
      e.preventDefault()
      e.stopPropagation()
      current = null
      onDrop(dragged)
    },
  }
}

/** One set of drop handlers that runs each given set in turn (e.g. task drops and column drops). */
export function mergeDropProps(...sets: (DropProps | undefined)[]): DropProps {
  const all = sets.filter((s): s is DropProps => !!s)
  return {
    onDragEnter: e => all.forEach(s => s.onDragEnter?.(e)),
    onDragOver: e => all.forEach(s => s.onDragOver?.(e)),
    onDragLeave: e => all.forEach(s => s.onDragLeave?.(e)),
    onDrop: e => all.forEach(s => s.onDrop?.(e)),
  }
}
