/**
 * Shared UI utility functions
 * Consolidates duplicate formatting and styling logic
 */

import { format, isToday, isYesterday, differenceInDays } from 'date-fns';

// ============================================
// Date Formatting
// ============================================

/**
 * Format a date string for display
 */
export function formatDate(dateString: string | Date, formatStr: string = 'MMM d, yyyy'): string {
    try {
        const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
        return format(date, formatStr);
    } catch {
        return '';
    }
}

/**
 * Format date with relative display (Today, Yesterday, etc.)
 */
export function formatRelativeDate(dateString: string | Date): string {
    try {
        const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
        if (isToday(date)) return 'Today';
        if (isYesterday(date)) return 'Yesterday';
        const days = differenceInDays(new Date(), date);
        if (days < 7) return format(date, 'EEEE'); // Day name
        return format(date, 'MMM d, yyyy');
    } catch {
        return '';
    }
}

/**
 * Format time from date string
 */
export function formatTime(dateString: string | Date): string {
    try {
        const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
        return format(date, 'h:mm a');
    } catch {
        return '';
    }
}

// ============================================
// Role & Status Styling
// ============================================

export interface RoleColorConfig {
    bg: string;
    text: string;
    badge: string;
}

const roleColors: Record<string, RoleColorConfig> = {
    super_admin: {
        bg: 'from-purple-500 to-pink-500',
        text: 'text-purple-500',
        badge: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
    },
    admin: {
        bg: 'from-blue-500 to-cyan-500',
        text: 'text-blue-500',
        badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    },
    supervisor: {
        bg: 'from-cyan-500 to-teal-500',
        text: 'text-cyan-500',
        badge: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400'
    },
    teacher: {
        bg: 'from-emerald-500 to-green-500',
        text: 'text-emerald-500',
        badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
    },
    student: {
        bg: 'from-orange-500 to-amber-500',
        text: 'text-orange-500',
        badge: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
    },
    default: {
        bg: 'from-gray-500 to-slate-500',
        text: 'text-gray-500',
        badge: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
    }
};

/**
 * Get color configuration for a user role
 */
export function getRoleColors(role: string = ''): RoleColorConfig {
    return roleColors[role.toLowerCase()] || roleColors.default;
}

export interface StatusConfig {
    variant: 'default' | 'secondary' | 'destructive' | 'outline';
    className: string;
}

const statusColors: Record<string, StatusConfig> = {
    active: { variant: 'default', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
    pending: { variant: 'secondary', className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
    approved: { variant: 'default', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
    rejected: { variant: 'destructive', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
    suspended: { variant: 'destructive', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
    graduated: { variant: 'secondary', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
    paid: { variant: 'default', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
    overdue: { variant: 'destructive', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
    // Subject Categories
    core: { variant: 'default', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
    elective: { variant: 'secondary', className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
    extracurricular: { variant: 'outline', className: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
    default: { variant: 'outline', className: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400' }
};

/**
 * Get styling configuration for a status value
 */
export function getStatusConfig(status: string = ''): StatusConfig {
    return statusColors[status.toLowerCase()] || statusColors.default;
}

// ============================================
// Text Utilities
// ============================================

/**
 * Truncate text with ellipsis
 */
export function truncate(text: string, maxLength: number = 50): string {
    if (!text || text.length <= maxLength) return text;
    return text.slice(0, maxLength).trim() + '...';
}

/**
 * Get initials from name
 */
export function getInitials(firstName?: string, lastName?: string): string {
    const first = firstName?.[0] || '';
    const last = lastName?.[0] || '';
    return `${first}${last}`.toUpperCase() || '?';
}

/**
 * Format a role string for display
 */
export function formatRole(role: string = ''): string {
    return role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// ============================================
// Number Formatting
// ============================================

/**
 * Format a number with locale-specific separators
 */
export function formatNumber(num: number): string {
    return new Intl.NumberFormat().format(num);
}

/**
 * Format as percentage
 */
export function formatPercentage(value: number, decimals: number = 1): string {
    return `${value.toFixed(decimals)}%`;
}

// ============================================
// Validation Helpers
// ============================================

/**
 * Check if a value is empty (null, undefined, empty string, empty array)
 */
export function isEmpty(value: unknown): boolean {
    if (value === null || value === undefined) return true;
    if (typeof value === 'string') return value.trim() === '';
    if (Array.isArray(value)) return value.length === 0;
    if (typeof value === 'object') return Object.keys(value).length === 0;
    return false;
}

// ============================================
// API URL Helpers
// ============================================

/**
 * Get the API base URL
 */
export function getApiUrl(): string {
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
}

/**
 * Get full URL for an attachment
 */
export function getAttachmentUrl(path: string): string {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `${getApiUrl()}${path}`;
}
