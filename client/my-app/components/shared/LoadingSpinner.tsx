'use client';

import React, { memo } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
    text?: string;
    fullScreen?: boolean;
}

const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
};

/**
 * Memoized loading spinner component
 */
export const LoadingSpinner = memo(function LoadingSpinner({
    size = 'md',
    className,
    text,
    fullScreen = false,
}: LoadingSpinnerProps) {
    const content = (
        <div className={cn('flex flex-col items-center justify-center gap-3', className)}>
            <Loader2 className={cn(sizeClasses[size], 'animate-spin text-primary')} />
            {text && (
                <p className="text-sm text-muted-foreground animate-pulse">{text}</p>
            )}
        </div>
    );

    if (fullScreen) {
        return (
            <div className="fixed inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm z-50">
                {content}
            </div>
        );
    }

    return content;
});

LoadingSpinner.displayName = 'LoadingSpinner';

// Simple inline loader for buttons/inputs
export const InlineLoader = memo(function InlineLoader({ className }: { className?: string }) {
    return <Loader2 className={cn('w-4 h-4 animate-spin', className)} />;
});

InlineLoader.displayName = 'InlineLoader';

// Table/List loading skeleton
export const TableSkeleton = memo(function TableSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <div className="space-y-3">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 rounded-lg bg-accent/30 animate-pulse">
                    <div className="w-10 h-10 rounded-full bg-accent" />
                    <div className="flex-1 space-y-2">
                        <div className="h-4 w-1/3 rounded bg-accent" />
                        <div className="h-3 w-1/2 rounded bg-accent" />
                    </div>
                    <div className="h-6 w-16 rounded bg-accent" />
                </div>
            ))}
        </div>
    );
});

TableSkeleton.displayName = 'TableSkeleton';
