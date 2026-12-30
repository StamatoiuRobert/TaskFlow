import { useEffect, useRef, useState } from "react";
import { getFriends } from "@/api/chatApis";
import { onChatEvent } from "@/lib/chatConnection";
import { getValidStoredToken } from "@/lib/auth";
import type { FriendResponse, FriendsResponse, MessageResponse } from "@/types/chat";

const TYPING_SHOWN_MS = 3000;   // "typing…" stays this long after their last keystroke event

/**
 * Friends, requests, unread counts and "typing…", kept live through the chat connection.
 * AppLayout owns it (the sidebar shows it) and shares it with the chat page.
 */
export function useFriends() {
    const [myId] = useState(() => Number(getValidStoredToken()?.sub ?? 0));
    const [data, setData] = useState<FriendsResponse | null>(null);
    const [error, setError] = useState(false);
    const [version, setVersion] = useState(0);
    const [typing, setTyping] = useState<number[]>([]);

    // The chat that's open (its messages don't count as unread while you can see them)
    const activeChat = useRef<number | null>(null);
    const typingTimers = useRef(new Map<number, number>());

    const reload = () => setVersion(v => v + 1);

    useEffect(() => {
        let cancelled = false;
        getFriends()
            .then(d => { if (!cancelled) { setData(d); setError(false); } })
            .catch(() => { if (!cancelled) setError(true); });
        return () => { cancelled = true; };
    }, [version]);

    useEffect(() => {
        const stopTyping = (userId: number) => {
            window.clearTimeout(typingTimers.current.get(userId));
            typingTimers.current.delete(userId);
            setTyping(t => t.filter(id => id !== userId));
        };

        const onMessage = (m: MessageResponse) => {
            const friendId = m.senderId === myId ? m.recipientId : m.senderId;
            if (m.senderId !== myId) stopTyping(m.senderId);   // they sent it: done typing
            const seeing = activeChat.current === friendId && document.visibilityState === "visible";
            setData(d => {
                if (!d) return d;
                const friend = d.friends.find(f => f.userId === friendId);
                if (!friend) return d;
                const updated: FriendResponse = {
                    ...friend,
                    lastMessage: m,
                    unreadCount: friend.unreadCount + (m.senderId !== myId && !seeing ? 1 : 0),
                };
                // Latest conversation to the top
                return { ...d, friends: [updated, ...d.friends.filter(f => f.userId !== friendId)] };
            });
        };

        const offs = [
            onChatEvent("message", onMessage),
            onChatEvent("friendsChanged", () => setVersion(v => v + 1)),
            onChatEvent("reconnected", () => setVersion(v => v + 1)),
            onChatEvent("typing", ({ userId }) => {
                window.clearTimeout(typingTimers.current.get(userId));
                typingTimers.current.set(userId, window.setTimeout(() => stopTyping(userId), TYPING_SHOWN_MS));
                setTyping(t => (t.includes(userId) ? t : [...t, userId]));
            }),
        ];
        const timers = typingTimers.current;
        return () => {
            offs.forEach(off => off());
            timers.forEach(id => window.clearTimeout(id));
        };
    }, [myId]);

    return {
        myId,
        friends: data?.friends ?? [],
        requests: data?.requests ?? [],
        loaded: data !== null,
        error,
        typing,
        reload,
        totalUnread: (data?.friends ?? []).reduce((n, f) => n + f.unreadCount, 0),
        /** The chat page calls this while it's open (null when it closes). */
        setActiveChat: (userId: number | null) => { activeChat.current = userId; },
        /** After the chat page marked their messages read. */
        clearUnread: (userId: number) =>
            setData(d => d && { ...d, friends: d.friends.map(f => (f.userId === userId ? { ...f, unreadCount: 0 } : f)) }),
    };
}

export type ChatState = ReturnType<typeof useFriends>;
