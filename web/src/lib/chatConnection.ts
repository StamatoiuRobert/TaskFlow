import { HubConnectionBuilder, HubConnectionState, LogLevel, type HubConnection } from "@microsoft/signalr";
import type { MessageResponse, ReadEvent, TypingEvent } from "@/types/chat";

/**
 * The live connection to the chat hub (backend/Api/Hubs/ChatHub.cs), shared by the whole app.
 * AppLayout starts it when you're signed in and stops it when you leave (sign out).
 *
 * Events from the server, plus "reconnected" (the connection dropped and came back: anything
 * may have been missed, so reload).
 */
type ChatEvents = {
    message: MessageResponse;
    read: ReadEvent;
    typing: TypingEvent;
    friendsChanged: void;
    reconnected: void;
};
type EventName = keyof ChatEvents;
type Listener<E extends EventName> = (payload: ChatEvents[E]) => void;

const SERVER_EVENTS: EventName[] = ["message", "read", "typing", "friendsChanged"];
const RETRY_MS = 5000;   // when the first connect fails (API down); after that, SignalR reconnects itself

const listeners = new Map<EventName, Set<(payload: unknown) => void>>();
function emit(name: EventName, payload?: unknown) {
    listeners.get(name)?.forEach(listener => listener(payload));
}

let connection: HubConnection | null = null;
let wanted = false;
let retryTimer: number | undefined;
// start() and stop() are async: chain them so a quick stop/start (e.g. React's dev double mount) runs in order
let queue: Promise<unknown> = Promise.resolve();

function getConnection(): HubConnection {
    if (connection) return connection;
    connection = new HubConnectionBuilder()
        // Same base as the REST API; the hub reads the token from ?access_token (see Program.cs)
        .withUrl(`${import.meta.env.VITE_API_URL}/hubs/chat`, {
            accessTokenFactory: () => localStorage.getItem("token") ?? "",
        })
        .withAutomaticReconnect()
        .configureLogging(LogLevel.Warning)
        .build();
    for (const name of SERVER_EVENTS) connection.on(name, payload => emit(name, payload));
    connection.onreconnected(() => emit("reconnected"));
    return connection;
}

function connect() {
    queue = queue.then(async () => {
        const conn = getConnection();
        if (!wanted || conn.state !== HubConnectionState.Disconnected) return;
        try {
            await conn.start();
            emit("reconnected");   // catch up on anything sent before we were connected
        } catch {
            window.clearTimeout(retryTimer);
            retryTimer = window.setTimeout(connect, RETRY_MS);
        }
    });
}

export function startChat() {
    wanted = true;
    connect();
}

export function stopChat() {
    wanted = false;
    window.clearTimeout(retryTimer);
    queue = queue.then(() => connection?.stop()).catch(() => {});
}

/** Listen to a chat event; returns the function that stops listening. */
export function onChatEvent<E extends EventName>(name: E, listener: Listener<E>): () => void {
    let set = listeners.get(name);
    if (!set) listeners.set(name, (set = new Set()));
    const wrapped = listener as (payload: unknown) => void;
    set.add(wrapped);
    return () => { set.delete(wrapped); };
}

/** Tells them you're typing (the page throttles this). Ignored while disconnected. */
export function sendTyping(toUserId: number) {
    if (connection?.state === HubConnectionState.Connected)
        connection.invoke("Typing", toUserId).catch(() => {});
}
