'use client';

import React, { memo } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { getRoleColor, getInitials } from '@/lib/chat-utils';

export interface ChatAvatarProps {
    firstName?: string;
    lastName?: string;
    role?: string;
    isOnline?: boolean;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
}

const sizeClasses = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base',
    xl: 'h-24 w-24 text-2xl',
};

const onlineDotSizes = {
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5',
    xl: 'w-5 h-5',
};

/**
 * Memoized chat avatar component with role-based colors and online indicator
 */
export const ChatAvatar = memo(function ChatAvatar({
    firstName,
    lastName,
    role = '',
    isOnline = false,
    size = 'lg',
    className,
}: ChatAvatarProps) {
    const { bg } = getRoleColor(role);
    const initials = getInitials(firstName, lastName);

    return (
        <div className={cn('relative shrink-0', className)}>
            <Avatar className={cn(sizeClasses[size])}>
                <AvatarFallback
                    className={cn(
                        'font-semibold text-white bg-gradient-to-br',
                        bg
                    )}
                >
                    {initials}
                </AvatarFallback>
            </Avatar>
            {isOnline && (
                <span
                    className={cn(
                        'absolute bottom-0 right-0 bg-green-500 rounded-full border-2 border-background',
                        onlineDotSizes[size]
                    )}
                />
            )}
        </div>
    );
});

ChatAvatar.displayName = 'ChatAvatar';
