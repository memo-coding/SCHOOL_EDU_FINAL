'use client';

import React, { memo } from 'react';
import { CheckCheck, File as FileIcon, Pencil, Trash2, Reply } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatMessageTime, isImageFile, getAttachmentUrl } from '@/lib/chat-utils';
import type { Message, Attachment } from '@/lib/types/chat';

export interface MessageBubbleProps {
    message: Message;
    isOwn: boolean;
    onImageClick?: (imageUrl: string) => void;
    onEdit?: (messageId: string, content: string) => void;
    onDelete?: (messageId: string) => void;
    onReply?: (message: Message) => void;
    onReplyClick?: (messageId: string) => void;
    highlighted?: boolean;
    token?: string | null;
}

/**
 * Memoized message bubble component with attachment support
 */
const getReplySenderName = (replyTo: any): string => {
    if (!replyTo?.sender) return 'Replying';
    const s = replyTo.sender;
    if (typeof s === 'string') return 'Replying';
    if (s.personal_info?.first_name || s.personal_info?.last_name) {
        return `${s.personal_info.first_name || ''} ${s.personal_info.last_name || ''}`.trim();
    }
    return s.username || 'Replying';
};

const getSenderName = (msg: Message): string | null => {
    const s = msg.sender;
    if (typeof s !== 'object' || !s) return null;
    if (s.personal_info?.first_name || s.personal_info?.last_name) {
        return `${s.personal_info.first_name || ''} ${s.personal_info.last_name || ''}`.trim();
    }
    return s.username || null;
};

export const MessageBubble = memo(function MessageBubble({
    message,
    isOwn,
    onImageClick,
    onEdit,
    onDelete,
    onReply,
    onReplyClick,
    highlighted,
    token
}: MessageBubbleProps) {
    const senderName = getSenderName(message);
    return (
        <div
            id={`msg-${message._id}`}
            className={cn(
                'flex w-full px-4 md:px-12 mb-3 scroll-mt-20',
                isOwn ? 'justify-end' : 'justify-start'
            )}
        >
            <div className="flex flex-col max-w-[85%] md:max-w-[70%] lg:max-w-[60%]">
                {senderName && (
                    <p className={cn(
                        "text-[11px] font-semibold mb-1 px-1",
                        isOwn ? "text-blue-300 text-right" : "text-primary"
                    )}>
                        {isOwn ? 'You' : senderName}
                    </p>
                )}
                <div
                    className={cn(
                        'relative px-4 py-2.5 rounded-3xl text-[14.5px] leading-relaxed group transition-all duration-500',
                        isOwn
                            ? 'bg-[#1a2744] text-white rounded-br-md hover:scale-[1.01]'
                            : 'bg-[#1c1c1e] text-foreground rounded-bl-md border border-border/20 hover:scale-[1.01]',
                        message.isDeleted && 'opacity-60 grayscale scale-100 hover:scale-100',
                        highlighted && '!bg-white !text-black !border-transparent'
                    )}
                >
                {/* Controls - show on hover */}
                {!message.isDeleted && (
                    <div className={cn(
                        "absolute top-1.5 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-0.5 z-10",
                        highlighted && '!opacity-100'
                    )}>
                        <button
                            onClick={(e) => { e.stopPropagation(); onReply?.(message); }}
                            className={cn(
                                "p-1 rounded-full transition-colors",
                                highlighted ? "bg-black/20 hover:bg-black/30 text-black" : "bg-white/20 hover:bg-white/40 text-white"
                            )}
                            title="Reply"
                        >
                            <Reply className="w-3 h-3" />
                        </button>
                        {isOwn && (
                            <>
                                <button
                                    onClick={() => onEdit?.(message._id, message.content || '')}
                                    className={cn(
                                        "p-1 rounded-full transition-colors",
                                        highlighted ? "bg-black/20 hover:bg-black/30 text-black" : "bg-white/20 hover:bg-white/40 text-white"
                                    )}
                                    title="Edit message"
                                >
                                    <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                    onClick={() => onDelete?.(message._id)}
                                    className={cn(
                                        "p-1 rounded-full transition-colors",
                                        highlighted ? "bg-red-600 hover:bg-red-700 text-white" : "bg-red-500 hover:bg-red-600 text-white"
                                    )}
                                    title="Delete message"
                                >
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            </>
                        )}
                    </div>
                )}

                {/* Reply preview - clickable to navigate to original message */}
                {message.replyTo && !message.isDeleted && (
                    <div
                        onClick={(e) => { e.stopPropagation(); onReplyClick?.(message.replyTo!._id); }}
                        className={cn(
                            "mb-2 pl-3 border-l-2 rounded-sm cursor-pointer hover:opacity-80 transition-opacity",
                            isOwn ? "border-blue-300" : "border-muted-foreground/40",
                            highlighted && "!border-black/30"
                        )}
                    >
                        <p className={cn(
                            "text-[11px] font-semibold mb-0.5",
                            isOwn ? "text-blue-200" : "text-foreground/80",
                            highlighted && "!text-black/70"
                        )}>
                            {getReplySenderName(message.replyTo)}
                        </p>
                        <p className={cn(
                            "text-[12px] truncate",
                            isOwn ? "text-white/70" : "text-foreground/60",
                            highlighted && "!text-black/60"
                        )}>
                            {message.replyTo.content || (message.replyTo.attachments?.length ? '📎 Attachment' : '')}
                        </p>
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
                                        className={cn(
                                            "flex items-center gap-3 p-3 no-underline hover:bg-white/5 transition-colors",
                                            isOwn ? "text-white" : "text-foreground"
                                        )}
                                    >
                                        <div className={cn(
                                            "w-10 h-10 rounded-xl flex items-center justify-center",
                                            isOwn ? "bg-white/10" : "bg-black/10"
                                        )}>
                                            <FileIcon className={cn(
                                                "w-5 h-5",
                                                isOwn ? "text-white/70" : "text-foreground/70"
                                            )} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-bold truncate">{file.name}</p>
                                            <p className="text-[10px] opacity-70 uppercase">
                                                {file.file_type?.includes('/') ? file.file_type.split('/')[1] : (file.name?.split('.').pop() || 'file')}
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

                {/* Time and read status inside bubble */}
                <div
                    className={cn(
                        'flex items-center gap-1.5 mt-1',
                        isOwn ? 'justify-end flex-row-reverse' : 'justify-start'
                    )}
                >
                    <span className={cn(
                        "text-[10px] font-medium flex items-center gap-1",
                        highlighted ? "text-black/60" : "text-white/60"
                    )}>
                        {message.isEdited && !message.isDeleted && <span className="opacity-70">(edited)</span>}
                        {formatMessageTime(message.createdAt)}
                    </span>
                    {isOwn && (
                        <CheckCheck
                            className={cn(
                                'w-3 h-3',
                                highlighted ? 'text-black/50' : (message.read ? 'text-blue-400' : 'text-white/40')
                            )}
                        />
                    )}
                </div>
            </div>
            </div>
        </div>
    );
});

MessageBubble.displayName = 'MessageBubble';
