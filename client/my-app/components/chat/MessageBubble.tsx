'use client';

import React, { memo } from 'react';
import { CheckCheck, File as FileIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatMessageTime, isImageFile, getAttachmentUrl } from '@/lib/chat-utils';
import type { Message, Attachment } from '@/lib/types/chat';

export interface MessageBubbleProps {
    message: Message;
    isOwn: boolean;
    onImageClick?: (imageUrl: string) => void;
    token?: string | null;
}

/**
 * Memoized message bubble component with attachment support
 */
export const MessageBubble = memo(function MessageBubble({
    message,
    isOwn,
    onImageClick,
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
                    'relative px-4 py-2.5 rounded-3xl text-[14.5px] shadow-sm max-w-[85%] md:max-w-[70%] lg:max-w-[60%] leading-relaxed group transition-all hover:scale-[1.01]',
                    isOwn
                        ? 'bg-gradient-to-r from-primary to-blue-600 text-white rounded-br-md shadow-primary/20'
                        : 'bg-accent/80 backdrop-blur-sm text-foreground rounded-bl-md border border-border/20'
                )}
            >
                {/* Attachments */}
                {message.attachments && message.attachments.length > 0 && (
                    <div className="flex flex-col gap-2 mb-2">
                        {message.attachments.map((file: Attachment, i: number) => (
                            <div
                                key={i}
                                className="rounded-2xl overflow-hidden bg-background/10 border border-white/10"
                            >
                                {isImageFile(file.file_type) ? (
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
                <div className="break-words">{message.content}</div>

                {/* Time and read status */}
                <div
                    className={cn(
                        'absolute bottom-[-1.2rem] flex items-center gap-1.5 transition-opacity opacity-0 group-hover:opacity-100',
                        isOwn ? 'right-2 flex-row-reverse' : 'left-2'
                    )}
                >
                    <span className="text-[10px] text-muted-foreground font-medium">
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
