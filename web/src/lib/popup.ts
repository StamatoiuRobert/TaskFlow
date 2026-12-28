/**
 * Shared look for the app's pop-ups (edit task, edit project, confirm delete).
 *
 * POPUP_CLASS: rises from below, overshoots a little and settles, like the sign-in / sign-up card
 * (same "back-out" curve as AuthLayout), only faster, since here the user is waiting for it.
 * Leaves with a quick drop + fade. Reduce-motion users get only the fade.
 *
 * POPUP_OVERLAY_CLASS: the same darkening as behind the sign-in card (bg-black/50), plus a light blur.
 */
export const POPUP_CLASS =
    "duration-700 ease-[cubic-bezier(0.34,1.3,0.64,1)] data-entering:slide-in-from-bottom-24 data-entering:zoom-in-100 " +
    "data-exiting:duration-200 data-exiting:ease-in data-exiting:slide-out-to-bottom-8 data-exiting:zoom-out-100 " +
    "motion-reduce:data-entering:slide-in-from-bottom-0"

export const POPUP_OVERLAY_CLASS = "bg-black/50 duration-300 supports-backdrop-filter:backdrop-blur-sm"
