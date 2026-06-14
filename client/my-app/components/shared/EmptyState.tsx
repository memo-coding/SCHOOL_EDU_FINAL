'use client';

import React, { memo, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import {
    FileQuestion,
    Users,
    Calendar,
    BookOpen,
    MessageCircle,
    AlertCircle,
    SearchX,
    Award,
    GraduationCap,
    LucideIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface EmptyStateProps {
    icon?: 'default' | 'users' | 'calendar' | 'books' | 'messages' | 'error' | 'search' | 'award' | 'graduation' | LucideIcon;
    title: string;
    description?: string;
    action?: {
        label: string;
        onClick: () => void;
    };
    className?: string;
    children?: ReactNode;
}

const icons = {
    default: FileQuestion,
    users: Users,
    calendar: Calendar,
    books: BookOpen,
    messages: MessageCircle,
    error: AlertCircle,
    search: SearchX,
    award: Award,
    graduation: GraduationCap,
};

/**
 * Memoized empty state component for lists and pages
 */
export const EmptyState = memo(function EmptyState({
    icon = 'default',
    title,
    description,
    action,
    className,
    children,
}: EmptyStateProps) {
    const IconComponent = typeof icon === 'string' ? (icons[icon] || icons.default) : icon;

    return (
        <div className={cn(
            'flex flex-col items-center justify-center py-12 px-4 text-center',
            className
        )}>
            <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                <IconComponent className="w-8 h-8 text-muted-foreground/50" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
            {description && (
                <p className="text-sm text-muted-foreground max-w-sm mb-4">{description}</p>
            )}
            {action && (
                <Button onClick={action.onClick} className="mt-2 text-sm">
                    {action.label}
                </Button>
            )}
            {children}
        </div>
    );
});


EmptyState.displayName = 'EmptyState';

// Search-specific empty state
export const NoResultsState = memo(function NoResultsState({
    searchTerm,
    onClear,
    className,
}: {
    searchTerm?: string;
    onClear?: () => void;
    className?: string;
}) {
    return (
        <EmptyState
            icon="search"
            title="No results found"
            description={searchTerm ? `No matches for "${searchTerm}"` : 'Try adjusting your search or filters'}
            action={onClear ? { label: 'Clear search', onClick: onClear } : undefined}
            className={className}
        />
    );
});

NoResultsState.displayName = 'NoResultsState';

// Error state
export const ErrorState = memo(function ErrorState({
    title = 'Something went wrong',
    message,
    onRetry,
    className,
}: {
    title?: string;
    message?: string;
    onRetry?: () => void;
    className?: string;
}) {
    return (
        <EmptyState
            icon="error"
            title={title}
            description={message || 'An unexpected error occurred. Please try again.'}
            action={onRetry ? { label: 'Try again', onClick: onRetry } : undefined}
            className={className}
        />
    );
});

ErrorState.displayName = 'ErrorState';

export const ForbiddenState = memo(function ForbiddenState({
    title = 'Access Denied',
    message,
    onReturn,
    className,
}: {
    title?: string;
    message?: string;
    onReturn?: () => void;
    className?: string;
}) {
    return (
        <EmptyState
            icon="error"
            title={title}
            description={message || 'You do not have permission to access this page.'}
            action={onReturn ? { label: 'Go to Dashboard', onClick: onReturn } : undefined}
            className={className}
        />
    );
});

ForbiddenState.displayName = 'ForbiddenState';
