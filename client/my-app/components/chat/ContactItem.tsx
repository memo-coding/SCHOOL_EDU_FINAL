'use client';

import React, { memo } from 'react';
import { cn } from '@/lib/utils';
import { Pin } from 'lucide-react';
import { getRoleColor, formatMessageTime } from '@/lib/chat-utils';
import { ChatAvatar } from './ChatAvatar';
import type { User } from '@/lib/types/chat';

export interface ContactItemProps {
    contact: User;
    isActive?: boolean;
    isOnline?: boolean;
    lastMessageContent?: string;
    lastMessageTime?: string;
    unreadCount?: number;
    onClick?: () => void;
    isPinned?: boolean;
    onPin?: () => void;
}

/**
 * Memoized contact list item component
 */
export const ContactItem = memo(function ContactItem({
    contact,
    isActive = false,
    isOnline = false,
    lastMessageContent,
    lastMessageTime,
    unreadCount = 0,
    onClick,
    isPinned = false,
    onPin,
}: ContactItemProps) {
    const { text: roleTextColor } = getRoleColor(contact.role);
    const hasUnread = unreadCount > 0;

    return (
        <div
            onClick={onClick}
            className={cn(
                'flex items-center gap-4 p-4 cursor-pointer hover:bg-accent/40 transition-all duration-200 border-none mx-2 rounded-2xl group relative mb-1',
                isActive && 'bg-accent/60 shadow-sm shadow-primary/5'
            )}
        >
            {onPin && (
                <button
                    onClick={(e) => { e.stopPropagation(); onPin(); }}
                    className={cn(
                        "absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-accent",
                        isPinned && "opacity-100"
                    )}
                    title={isPinned ? "Unpin chat" : "Pin chat"}
                >
                    <Pin className={cn("w-3.5 h-3.5", isPinned && "fill-primary text-primary rotate-45")} />
                </button>
            )}
            <ChatAvatar
                firstName={contact.personal_info?.first_name}
                lastName={contact.personal_info?.last_name}
                role={contact.role}
                isOnline={isOnline}
                size="lg"
            />

            <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex justify-between items-baseline">
                    <span className="font-bold truncate text-[15px]">
                        {contact.personal_info?.first_name} {contact.personal_info?.last_name}
                    </span>
                    {lastMessageTime && (
                        <span
                            className={cn(
                                'text-[10px] shrink-0 font-medium',
                                hasUnread ? 'text-primary' : 'text-muted-foreground'
                            )}
                        >
                            {formatMessageTime(lastMessageTime)}
                        </span>
                    )}
                </div>
                <div className="flex justify-between items-center">
                    <p
                        className={cn(
                            'text-[13px] truncate pr-4 leading-normal',
                            hasUnread
                                ? 'text-foreground font-semibold'
                                : 'text-muted-foreground/80 font-medium'
                        )}
                    >
                        {lastMessageContent || (
                            <span className="italic opacity-50 font-normal">
                                Start a conversation
                            </span>
                        )}
                    </p>
                    {hasUnread && (
                        <div className="w-5 h-5 rounded-full bg-gradient-to-r from-primary to-blue-600 text-white text-[10px] flex items-center justify-center font-bold shrink-0 shadow-lg animate-in zoom-in-0 duration-300">
                            {unreadCount}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
});

ContactItem.displayName = 'ContactItem';
