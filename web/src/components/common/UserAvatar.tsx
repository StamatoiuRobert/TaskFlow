import type React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { avatarColor, initialsOf } from "@/lib/avatar";
import { cn } from "@/lib/utils";

type Props = {
    name: string;
    /** The uploaded picture (data URL), or null for the initials on a colour picked from the name. */
    avatarUrl: string | null;
    className?: string;
    /** Classes for the initials text, e.g. a bigger size on the profile page. */
    fallbackClassName?: string;
};

/** The user's profile picture, or their initials when they haven't uploaded one. */
export default function UserAvatar({ name, avatarUrl, className, fallbackClassName }: Props) {
    return (
        <Avatar className={className}>
            {avatarUrl ? (
                <AvatarImage src={avatarUrl} alt={name} className="object-cover" />
            ) : (
                <AvatarFallback
                    style={{ "--c": avatarColor(name) } as React.CSSProperties}
                    className={cn("bg-(--c) font-medium text-white", fallbackClassName)}
                    title={name}
                >
                    {initialsOf(name)}
                </AvatarFallback>
            )}
        </Avatar>
    );
}
