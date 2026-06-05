'use client';

import React, { memo } from 'react';
import { CheckCheck, File as FileIcon, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatMessageTime, isImageFile, getAttachmentUrl } from '@/lib/chat-utils';
import type { Message, Attachment } from '@/lib/types/chat';

export interface MessageBubbleProps {
    message: Message;
    isOwn: boolean;
    onImageClick?: (imageUrl: string) => void;
    onEdit?: (messageId: string, content: string) => void;
    onDelete?: (messageId: string) => void;
    token?: string | null;
}

/**
 * Memoized message bubble component with attachment support
 */
export const MessageBubble = memo(function MessageBubble({
    message,
    isOwn,
    onImageClick,
    onEdit,
    onDelete,
    token
}: MessageBubbleProps) {
    return (
        <div
            className={cn(
                'flex w-full px-4 md:px-12',
                isOwn ? 'justify-end' : 'justify-start'
            )}
        >
            <div
                className={cn(
                    'relative px-4 py-2.5 rounded-3xl text-[14.5px] shadow-sm max-w-[85%] md:max-w-[70%] lg:max-w-[60%] leading-relaxed group transition-all',
                    isOwn
                        ? 'bg-gradient-to-r from-primary to-blue-600 text-white rounded-br-md shadow-primary/20 hover:scale-[1.01]'
                        : 'bg-accent/80 backdrop-blur-sm text-foreground rounded-bl-md border border-border/20 hover:scale-[1.01]',
                    message.isDeleted && 'opacity-60 grayscale scale-100 hover:scale-100'
                )}
            >
                {/* Edit/Delete controls for owner - inside the bubble, top-right corner, show on hover */}
                {isOwn && !message.isDeleted && (
                    <div className="absolute top-1.5 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-0.5 z-10">
                        <button
                            onClick={() => onEdit?.(message._id, message.content || '')}
                            className="p-1 rounded-full bg-white/20 hover:bg-white/40 text-white transition-colors"
                            title="Edit message"
                        >
                            <Pencil className="w-3 h-3" />
                        </button>
                        <button
                            onClick={() => onDelete?.(message._id)}
                            className="p-1 rounded-full bg-red-500 hover:bg-red-600 text-white transition-colors"
                            title="Delete message"
                        >
                            <Trash2 className="w-3 h-3" />
                        </button>
                    </div>
                )}

                {/* Attachments */}
                {message.attachments && message.attachments.length > 0 && !message.isDeleted && (
                    <div className="flex flex-col gap-2 mb-2">
                        {message.attachments.map((file: Attachment, i: number) => (
                            <div
                                key={i}
                                className="rounded-2xl overflow-hidden bg-background/10 border border-white/10"
                            >
                                {isImageFile(file.file_type, file.name) ? (
                                    <img
                                        src={getAttachmentUrl(file.url, token || undefined)}
                                        alt={file.name}
                                        className="max-w-full h-auto cursor-pointer hover:scale-[1.02] transition-transform"
                                        onClick={() => onImageClick?.(getAttachmentUrl(file.url, token || undefined))}
                                    />
                                ) : (
                                    <a
                                        href={getAttachmentUrl(file.url, token || undefined)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-3 p-3 text-current no-underline hover:bg-white/5"
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                                            <FileIcon className="w-5 h-5" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-bold truncate">{file.name}</p>
                                            <p className="text-[10px] opacity-60 uppercase">
                                                {file.file_type.split('/')[1]}
                                            </p>
                                        </div>
                                    </a>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Message content */}
                <div className={cn("break-words font-medium", message.isDeleted && "italic text-sm opacity-80")}>
                    {message.isDeleted ? (
                        <span className="flex items-center gap-1.5">
                            🚫 This message was deleted
                        </span>
                    ) : (
                        /* Check if content is an image URL or a filename */
                        (() => {
                            if (!message.content) return null;

                            const isImageMatch = message.content.match(/\.(jpeg|jpg|gif|png|webp|svg)(\?.*)?$/i);
                            const isUrlMatch = message.content.startsWith('http') && (message.content.includes('/uploads/') || message.content.includes('blob:'));

                            if (isImageMatch || isUrlMatch) {
                                // If it's just a filename without path, it's likely a legacy upload file from the chat directory
                                const isPureFilename = !message.content.includes('/') && !message.content.startsWith('http');
                                const imagePath = isPureFilename ? `/uploads/chat/${message.content}` : message.content;
                                const finalUrl = getAttachmentUrl(imagePath, token || undefined);

                                return (
                                    <div className="rounded-2xl overflow-hidden mt-1 bg-white/5 border border-white/10">
                                        <img
                                            src={finalUrl}
                                            alt="Shared media"
                                            className="max-w-full h-auto max-h-[300px] object-contain cursor-pointer hover:scale-[1.01] transition-transform"
                                            onClick={() => onImageClick?.(finalUrl)}
                                            onError={(e) => {
                                                // Fallback if image fails to load
                                                e.currentTarget.style.display = 'none';
                                                e.currentTarget.parentElement!.innerText = message.content;
                                            }}
                                        />
                                    </div>
                                );
                            }
                            return message.content;
                        })()
                    )}
                </div>

                {/* Time and read status */}
                <div
                    className={cn(
                        'absolute bottom-[-1.2rem] flex items-center gap-1.5 transition-opacity opacity-0 group-hover:opacity-100',
                        isOwn ? 'right-2 flex-row-reverse' : 'left-2'
                    )}
                >
                    <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
                        {message.isEdited && !message.isDeleted && <span className="opacity-70">(edited)</span>}
                        {formatMessageTime(message.createdAt)}
                    </span>
                    {isOwn && (
                        <CheckCheck
                            className={cn(
                                'w-3.5 h-3.5',
                                message.read ? 'text-primary' : 'text-muted-foreground/60'
                            )}
                        />
                    )}
                </div>
            </div>
        </div>
    );
});

MessageBubble.displayName = 'MessageBubble';
