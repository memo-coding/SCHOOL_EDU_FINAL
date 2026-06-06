/**
 * Shared TypeScript interfaces for chat functionality
 */

export interface PersonalInfo {
    first_name: string;
    last_name: string;
    phone?: string;
}

export interface User {
    _id: string;
    username: string;
    email?: string;
    role: string;
    personal_info?: PersonalInfo;
    lastMessage?: Message;
    unreadCount?: number;
}

export interface Attachment {
    url: string;
    name: string;
    file_type: string;
}

export interface ReplyTo {
    _id: string;
    content: string;
    sender: {
        _id: string;
        username: string;
        personal_info?: PersonalInfo;
    };
    attachments?: Attachment[];
}

export interface Message {
    _id: string;
    sender: string | User;
    recipient: string;
    content: string;
    attachments?: Attachment[];
    replyTo?: ReplyTo;
    read: boolean;
    createdAt: string;
    isEdited?: boolean;
    isDeleted?: boolean;
}

export interface MessageGroup {
    date: string;
    messages: Message[];
}

export interface RoleColorConfig {
    bg: string;
    text: string;
    gradient: string;
}
