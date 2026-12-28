import { createContext } from "react";

/**
 * Which right-click menu wins when menus are nested (a tag pill inside a task card inside a column).
 *
 * Rule: only ONE menu opens per right-click: the highest-priority menu around the pointer.
 * Ties go to the innermost one. So a menu stays quiet when a menu around it outranks it,
 * and a higher-priority inner menu always beats the ones around it.
 *
 * Higher number = higher priority. Leave gaps so new kinds can slot in between.
 */
export const MENU_PRIORITY = {
    column: 10,    // board column background: "New task here"
    project: 20,   // sidebar project row
    task: 20,      // task card
    tag: 30,       // tag pill on a card
} as const;

/** Highest priority among the active menus around this point in the tree (-Infinity when none). */
export const MenuPriorityContext = createContext<number>(-Infinity);
