import { Outlet, useLocation } from 'react-router'
import AppPreview from '@/components/auth/AppPreview'

/**
 * Layout for /sign-in and /sign-up: a blurred, darkened, fake view of the app covering
 * the whole screen, and the page's card rising + fading in on top of it.
 */
export default function AuthLayout(){
    const location = useLocation();

    return (
        <div className="relative min-h-svh">
            {/* Background: fixed to the viewport so it always covers the whole screen.
                Blurred, not clickable or focusable, hidden from screen readers.
                scale-105 pushes blur's faded edges off-screen. */}
            <div className="fixed inset-0 scale-105 blur-xs pointer-events-none select-none" aria-hidden inert>
                <AppPreview />
            </div>
            {/* Darkens the background, like a modal over the app */}
            <div className="fixed inset-0 bg-black/50" />

            <main className="relative z-10 flex min-h-svh items-center justify-center p-4">
                {/* key = path: switching between sign-in and sign-up remounts this wrapper,
                    so the animation plays again while the background stays still.
                    Rises from below, overshoots slightly, then settles back ("back-out" easing:
                    the 1.3 in the curve is what pushes it past the end; 1 = no overshoot).
                    delay-500 waits 0.5s after load first; fill-mode-both keeps the card hidden
                    during that wait (without it, the card would flash in place before animating).
                    Reduce-motion users get only the fade. */}
                <div
                    key={location.pathname}
                    className="w-full max-w-xl animate-in fade-in slide-in-from-bottom-36 delay-500 duration-3000 ease-[cubic-bezier(0.34,1.3,0.64,1)] fill-mode-both motion-reduce:slide-in-from-bottom-0"
                >
                    <Outlet />
                </div>
            </main>
        </div>
    )
}
