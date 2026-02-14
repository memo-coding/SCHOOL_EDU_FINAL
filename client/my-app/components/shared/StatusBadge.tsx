'use client';

import React, { memo } from 'react';
import { Badge, BadgeProps } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { getStatusConfig, formatRole } from '@/lib/ui-utils';

export interface StatusBadgeProps extends Omit<BadgeProps, 'variant'> {
    status: string;
    showLabel?: boolean;
    customLabel?: string;
}

/**
 * Memoized status badge with automatic color coding
 */
export const StatusBadge = memo(function StatusBadge({
    status,
    showLabel = true,
    customLabel,
    className,
    ...props
}: StatusBadgeProps) {
    const config = getStatusConfig(status);
    const label = customLabel || formatRole(status);

    if (!showLabel || !label) return null;

    return (
        <Badge
            variant={config.variant}
            className={cn(config.className, 'capitalize', className)}
            {...props}
        >
            {showLabel ? label : null}
        </Badge>
    );
});

StatusBadge.displayName = 'StatusBadge';

// Role-specific badge
export interface RoleBadgeProps extends Omit<BadgeProps, 'variant'> {
    role: string;
}

export const RoleBadge = memo(function RoleBadge({
    role,
    className,
    ...props
}: RoleBadgeProps) {
    const roleClasses: Record<string, string> = {
        super_admin: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
        admin: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        supervisor: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
        teacher: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
        student: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    };

    if (!role) return null;

    return (
        <Badge
            variant="outline"
            className={cn(
                roleClasses[role.toLowerCase()] || 'bg-gray-100 text-gray-700',
                'capitalize',
                className
            )}
            {...props}
        >
            {formatRole(role)}
        </Badge>
    );
});

RoleBadge.displayName = 'RoleBadge';
