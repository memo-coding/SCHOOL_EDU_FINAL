/**
 * Shared utility functions for chat functionality
 * These functions are used across ChatWidget, chat page, and other chat-related components
 */

import { format, isToday, isYesterday } from 'date-fns';
import type { Message, MessageGroup, RoleColorConfig } from './types/chat';

/**
 * Get role-based color configuration for avatars and badges
 */
export function getRoleColor(role: string): RoleColorConfig {
    switch (role) {
        case 'super_admin':
            return {
                bg: 'from-purple-500 to-pink-500',
                text: 'text-purple-400',
                gradient: 'from-purple-500 to-pink-500'
            };
        case 'admin':
            return {
                bg: 'from-blue-500 to-cyan-500',
                text: 'text-blue-400',
                gradient: 'from-blue-500 to-cyan-600'
            };
        case 'teacher':
            return {
                bg: 'from-emerald-500 to-green-500',
                text: 'text-emerald-400',
                gradient: 'from-emerald-500 to-green-600'
            };
        case 'student':
            return {
                bg: 'from-orange-500 to-amber-500',
                text: 'text-orange-400',
                gradient: 'from-orange-500 to-amber-600'
            };
        default:
            return {
                bg: 'from-gray-500 to-gray-600',
                text: 'text-gray-400',
                gradient: 'from-gray-500 to-gray-600'
            };
    }
}

/**
 * Get initials from first and last name
 */
export function getInitials(firstName?: string, lastName?: string): string {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
}

/**
 * Format message time for display
 */
export function formatMessageTime(dateString: string): string {
    try {
        return format(new Date(dateString), 'h:mm a');
    } catch {
        return '';
    }
}

/**
 * Format date divider text (Today, Yesterday, or full date)
 */
export function formatDateDivider(dateStr: string): string {
    const date = new Date(dateStr);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMMM d, yyyy');
}

/**
 * Group messages by date for display with date dividers
 */
export function groupMessagesByDate(messages: Message[]): MessageGroup[] {
    const groups: MessageGroup[] = [];

    messages.forEach((msg) => {
        const date = new Date(msg.createdAt);
        const dateStr = format(date, 'yyyy-MM-dd');

        const lastGroup = groups[groups.length - 1];
        if (lastGroup && lastGroup.date === dateStr) {
            lastGroup.messages.push(msg);
        } else {
            groups.push({ date: dateStr, messages: [msg] });
        }
    });

    return groups;
}

/**
 * Check if a file type is an image
 */
export function isImageFile(mimeType: string): boolean {
    return mimeType.startsWith('image/');
}

/**
 * Get API URL with fallback
 */
export function getApiUrl(): string {
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
}

/**
 * Build full attachment URL
 */
export function getAttachmentUrl(path?: string, token?: string): string {
    if (!path) return '';
    if (token) {
        // Remove /uploads/ prefix if present
        const cleanPath = path.replace(/^\/?uploads\//, '').replace(/^\//, '');
        return `${getApiUrl()}/api/download/view/${cleanPath}?token=${token}`;
    }
    return `${getApiUrl()}${path}`;
}
