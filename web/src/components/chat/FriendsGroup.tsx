import { useState } from "react";
import { useMatch, useNavigate } from "react-router";
import { Check, MessageCircle, RotateCw, UserMinus, UserPlus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    SidebarGroup,
    SidebarGroupAction,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSkeleton,
} from "@/components/ui/sidebar";
import UserAvatar from "@/components/common/UserAvatar";
import ContextMenu, { type ContextMenuEntry } from "@/components/common/ContextMenu";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import AddFriendDialog from "./AddFriendDialog";
import { acceptFriendRequest, deleteFriendRequest, removeFriend } from "@/api/chatApis";
import { errorMessage } from "@/api/client";
import { MENU_PRIORITY } from "@/lib/contextMenuPriority";
import { cn } from "@/lib/utils";
import type { ChatState } from "@/hooks/useFriends";
import type { FriendRequestResponse, FriendResponse } from "@/types/chat";

/** Sidebar section: friend requests, then friends with their last message and unread count. */
export default function FriendsGroup({ chat }: { chat: ChatState }) {
    const navigate = useNavigate();
    const match = useMatch("/chat/:userId");
    const openChatId = match ? Number(match.params.userId) : null;

    const [adding, setAdding] = useState(false);
    const [removing, setRemoving] = useState<FriendResponse | null>(null);
    const [busyRequest, setBusyRequest] = useState<number | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    // Accept / decline / cancel a request. The list reloads (the hub also tells both sides).
    const answer = (request: FriendRequestResponse, accept: boolean) => {
        setBusyRequest(request.id);
        setActionError(null);
        (accept ? acceptFriendRequest(request.id) : deleteFriendRequest(request.id))
            .then(() => {
                chat.reload();
                if (accept) navigate(`/chat/${request.userId}`);
            })
            .catch(err => setActionError(errorMessage(err)))
            .finally(() => setBusyRequest(null));
    };

    const confirmRemove = async () => {
        // Not `removing!.userId`: the React Compiler would read that while rendering (to memoize this
        // function), when removing is still null
        const friend = removing;
        if (!friend) return;
        await removeFriend(friend.userId);   // throws on failure: ConfirmDialog shows the error and stays open
        setRemoving(null);
        chat.reload();
    };

    const friendMenu = (friend: FriendResponse): ContextMenuEntry[] => [
        { label: "Open chat", icon: MessageCircle, onSelect: () => navigate(`/chat/${friend.userId}`) },
        { separator: true },
        { label: "Remove friend…", icon: UserMinus, destructive: true, onSelect: () => setRemoving(friend) },
    ];

    const preview = (friend: FriendResponse) => {
        if (chat.typing.includes(friend.userId)) return <span className="text-primary italic">typing…</span>;
        const last = friend.lastMessage;
        if (!last) return "No messages yet";
        return (last.senderId === chat.myId ? "You: " : "") + last.text;
    };

    return (
        <SidebarGroup>
            <SidebarGroupLabel>
                Friends
                {chat.totalUnread > 0 && (
                    <span
                        className="ml-1.5 rounded-full bg-primary px-1.5 text-[10px] font-semibold leading-4 text-primary-foreground"
                        aria-label={`${chat.totalUnread} unread`}
                    >
                        {chat.totalUnread}
                    </span>
                )}
            </SidebarGroupLabel>
            <SidebarGroupAction type="button" onClick={() => setAdding(true)} aria-label="Add friend" title="Add friend">
                <UserPlus />
            </SidebarGroupAction>
            <SidebarGroupContent>
                <SidebarMenu>
                    {!chat.loaded && !chat.error &&
                        Array.from({ length: 2 }).map((_, i) => (
                            <SidebarMenuItem key={i}>
                                <SidebarMenuSkeleton showIcon />
                            </SidebarMenuItem>
                        ))}

                    {chat.error && (
                        <SidebarMenuItem>
                            <SidebarMenuButton onClick={chat.reload} tooltip="Retry" className="text-destructive">
                                <RotateCw />
                                <span>Couldn't load friends. Retry</span>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    )}

                    {/* Requests: incoming ones to answer, outgoing ones to cancel. Hidden in the icon-only sidebar. */}
                    {chat.requests.map(request => (
                        <SidebarMenuItem key={`r${request.id}`} className="group-data-[collapsible=icon]:hidden">
                            <div className="flex items-center gap-2 rounded-md px-2 py-1.5">
                                <UserAvatar name={request.fullName || request.email} avatarUrl={request.avatarUrl} className="size-7 shrink-0" />
                                <div className="flex min-w-0 flex-1 flex-col text-sm leading-tight">
                                    <span className="truncate font-medium" title={request.email}>{request.fullName || request.email}</span>
                                    <span className="truncate text-xs text-muted-foreground">
                                        {request.incoming ? "Wants to be friends" : "Request sent"}
                                    </span>
                                </div>
                                {request.incoming && (
                                    <Button
                                        variant="ghost"
                                        size="icon-xs"
                                        onPress={() => answer(request, true)}
                                        isDisabled={busyRequest === request.id}
                                        aria-label={`Accept ${request.fullName}`}
                                        className="text-primary"
                                    >
                                        <Check />
                                    </Button>
                                )}
                                <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    onPress={() => answer(request, false)}
                                    isDisabled={busyRequest === request.id}
                                    aria-label={request.incoming ? `Decline ${request.fullName}` : `Cancel the request to ${request.fullName}`}
                                    className="hover:text-destructive"
                                >
                                    <X />
                                </Button>
                            </div>
                        </SidebarMenuItem>
                    ))}
                    {actionError && (
                        <p className="px-2 pb-1 text-xs text-destructive group-data-[collapsible=icon]:hidden">{actionError}</p>
                    )}

                    {chat.loaded && chat.friends.length === 0 && (
                        <p className="px-2 py-1.5 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                            No friends yet. Add one by email with the + above.
                        </p>
                    )}

                    {chat.friends.map(friend => {
                        const unread = friend.unreadCount;
                        return (
                            <ContextMenu key={friend.userId} items={() => friendMenu(friend)} priority={MENU_PRIORITY.project} className="rounded-md">
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        href={`/chat/${friend.userId}`}
                                        isActive={friend.userId === openChatId}
                                        tooltip={friend.fullName}
                                        size="lg"
                                        className={cn(unread > 0 && "pr-9")}
                                    >
                                        <span className="relative shrink-0">
                                            <UserAvatar name={friend.fullName} avatarUrl={friend.avatarUrl} />
                                            {/* Icon-only sidebar: a dot instead of the count */}
                                            {unread > 0 && (
                                                <span className="absolute -top-0.5 -right-0.5 hidden size-2.5 rounded-full bg-primary ring-2 ring-sidebar group-data-[collapsible=icon]:block" />
                                            )}
                                        </span>
                                        <span className="flex min-w-0 flex-col leading-tight">
                                            <span className={cn("truncate", unread > 0 ? "font-semibold" : "font-medium")}>
                                                {friend.fullName}
                                            </span>
                                            <span className={cn("truncate text-xs", unread > 0 ? "text-foreground" : "text-muted-foreground")}>
                                                {preview(friend)}
                                            </span>
                                        </span>
                                    </SidebarMenuButton>
                                    {unread > 0 && (
                                        <SidebarMenuBadge className="top-1/2! -translate-y-1/2 rounded-full bg-primary text-primary-foreground peer-hover/menu-button:text-primary-foreground peer-data-active/menu-button:text-primary-foreground">
                                            {unread > 99 ? "99+" : unread}
                                        </SidebarMenuBadge>
                                    )}
                                </SidebarMenuItem>
                            </ContextMenu>
                        );
                    })}
                </SidebarMenu>
            </SidebarGroupContent>

            <AddFriendDialog
                isOpen={adding}
                onClose={() => setAdding(false)}
                onSent={() => { setAdding(false); chat.reload(); }}
            />
            <ConfirmDialog
                isOpen={removing !== null}
                title="Remove friend?"
                description={
                    <>
                        You and <strong className="text-foreground">{removing?.fullName}</strong> won't be able to
                        chat anymore. Your messages are kept, and come back if you become friends again.
                    </>
                }
                confirmLabel="Remove friend"
                onConfirm={confirmRemove}
                onClose={() => setRemoving(null)}
            />
        </SidebarGroup>
    );
}
