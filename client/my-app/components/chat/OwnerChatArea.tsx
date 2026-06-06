"use client"

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Send, Smile, Paperclip, XCircle, FileIcon, Loader2, MessageSquare, ChevronLeft, CheckCircle2, ArrowLeft, Reply, CornerUpRight, X } from "lucide-react";
import EmojiPicker, { Theme } from 'emoji-picker-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";
import { getAttachmentUrl, isImageFile, groupMessagesByDate, formatDateDivider, getApiUrl } from '@/lib/chat-utils';
import { MessageBubble } from '@/components/chat';
import { LoadingSpinner } from '@/components/shared';

interface OwnerChatAreaProps {
    selectedContact: any;
    setSelectedContact: (c: any) => void;
    chatMessages: any[];
    setChatMessages: (updater: any) => void;
    chatLoading: boolean;
    user: any;
    handleApprove: (id: string) => void;
    setConversations: (updater: any) => void;
    token: string;
}

export function OwnerChatArea({
    selectedContact,
    setSelectedContact,
    chatMessages,
    setChatMessages,
    chatLoading,
    user,
    handleApprove,
    setConversations,
    token
}: OwnerChatAreaProps) {
    const [chatInput, setChatInput] = useState("");
    const [sendingMsg, setSendingMsg] = useState(false);
    const [pendingFiles, setPendingFiles] = useState<any[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
    const [messageToEdit, setMessageToEdit] = useState<{ id: string, content: string } | null>(null);
    const [isProcessingAction, setIsProcessingAction] = useState(false);
    const [replyToMessage, setReplyToMessage] = useState<any>(null);
    const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const emojiPickerRef = useRef<HTMLDivElement>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const handleSendMessage = async () => {
        if (!selectedContact || (!chatInput.trim() && pendingFiles.length === 0)) return;
        const content = chatInput.trim();
        setChatInput("");
        const currentFiles = [...pendingFiles];
        setPendingFiles([]);
        const currentReply = replyToMessage;
        setReplyToMessage(null);
        setSendingMsg(true);

        const replyPayload = currentReply ? {
            _id: currentReply._id,
            content: currentReply.content || '',
            sender: { _id: currentReply.sender?._id || currentReply.sender },
            attachments: currentReply.attachments || []
        } : undefined;

        try {
            const res = await api.post("/messages", {
                recipient: selectedContact._id,
                content,
                attachments: currentFiles,
                org_id: selectedContact.org_id?._id || selectedContact.org_id,
                replyTo: replyPayload
            });
            if (res.data.success) {
                setChatMessages((prev: any) => [...prev, res.data.data]);
                setConversations((prev: any) => {
                    const exists = prev.find((c: any) => c.partner?._id === selectedContact._id);
                    if (exists) {
                        return prev.map((c: any) => c.partner?._id === selectedContact._id
                            ? { ...c, lastMessage: res.data.data }
                            : c);
                    }
                    return [{ partner: selectedContact, lastMessage: res.data.data, unreadCount: 0 }, ...prev];
                });
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSendingMsg(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0 || !selectedContact) return;

        setIsUploading(true);
        const formData = new FormData();
        Array.from(files).forEach(file => formData.append('files', file));

        try {
            const response = await fetch(`${getApiUrl()}/api/chat/upload`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });

            const result = await response.json();
            if (result.success) {
                setPendingFiles(prev => [...prev, ...result.data]);
            }
        } catch (error) {
            console.error('File upload error:', error);
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const removePendingFile = (index: number) => {
        setPendingFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleEmojiClick = (emojiData: any) => {
        setChatInput(prev => prev + emojiData.emoji);
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const handleReplyMessage = useCallback((msg: any) => {
        setReplyToMessage(msg);
        setMessageToEdit(null);
    }, []);

    const cancelReply = useCallback(() => {
        setReplyToMessage(null);
    }, []);

    const scrollToMessage = useCallback((messageId: string) => {
        const el = document.getElementById(`msg-${messageId}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setHighlightedMsgId(messageId);
            setTimeout(() => setHighlightedMsgId(null), 2000);
        }
    }, []);

    const confirmDeleteMessage = async () => {
        if (!messageToDelete) return;
        setIsProcessingAction(true);
        try {
            const res = await api.delete(`/messages/${messageToDelete}`);
            if (res.data.success) {
                setChatMessages((prev: any) =>
                    prev.map((m: any) =>
                        m._id === messageToDelete ? { ...m, isDeleted: true, content: '' } : m
                    )
                );
            }
        } catch (error) {
            console.error('Failed to delete message', error);
        } finally {
            setIsProcessingAction(false);
            setMessageToDelete(null);
        }
    };

    const confirmEditMessage = async () => {
        if (!messageToEdit || !messageToEdit.content.trim()) return;
        setIsProcessingAction(true);
        try {
            const res = await api.put(`/messages/${messageToEdit.id}`, { content: messageToEdit.content });
            if (res.data.success) {
                setChatMessages((prev: any) =>
                    prev.map((m: any) =>
                        m._id === messageToEdit.id ? { ...m, content: res.data.data.content, isEdited: true } : m
                    )
                );
            }
        } catch (error) {
            console.error('Failed to edit message', error);
        } finally {
            setIsProcessingAction(false);
            setMessageToEdit(null);
        }
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                setShowEmojiPicker(false);
            }
        };
        if (showEmojiPicker) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showEmojiPicker]);

    useEffect(() => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTo({
                top: scrollContainerRef.current.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [chatMessages]);

    const groupedMessages = useMemo(() => groupMessagesByDate(chatMessages), [chatMessages]);

    const chatImages = useMemo(() => {
        const imgs: { url: string; name: string }[] = [];
        chatMessages.forEach(msg => {
            if (msg.attachments) {
                msg.attachments.forEach((att: any) => {
                    if (att.file_type.startsWith('image/')) {
                        imgs.push({ url: getAttachmentUrl(att.url, token), name: att.name });
                    }
                });
            }
        });
        return imgs;
    }, [chatMessages, token]);

    const openLightbox = useCallback((imageUrl: string) => {
        const index = chatImages.findIndex(img => img.url === imageUrl);
        if (index !== -1) {
            setCurrentImageIndex(index);
            setLightboxOpen(true);
        }
    }, [chatImages]);

    const nextImage = () => setCurrentImageIndex(prev => (prev + 1) % chatImages.length);
    const prevImage = () => setCurrentImageIndex(prev => (prev - 1 + chatImages.length) % chatImages.length);

    if (!selectedContact) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/10 to-blue-500/10 flex items-center justify-center mb-4">
                    <MessageSquare className="h-10 w-10 text-primary/30" />
                </div>
                <h3 className="font-bold text-lg text-foreground mb-2">Owner Inbox</h3>
                <p className="text-sm text-muted-foreground max-w-xs">
                    Select a contact from the list to start or continue a conversation with an organization admin.
                </p>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col relative h-full min-w-0 overflow-hidden">
            {/* Chat Header */}
            <div className="p-4 border-b border-border/40 flex items-center gap-3 bg-muted/20 shrink-0">
                <button
                    className="lg:hidden p-1.5 rounded-lg hover:bg-muted transition-colors"
                    onClick={() => setSelectedContact(null)}
                >
                    <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-blue-500/20 flex items-center justify-center font-bold text-primary text-sm shrink-0">
                    {(`${selectedContact.personal_info?.first_name || selectedContact.username || '?'}`[0]).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm truncate">
                        {`${selectedContact.personal_info?.first_name || ''} ${selectedContact.personal_info?.last_name || ''}`.trim() || selectedContact.username}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                        {selectedContact.org_id?.name || selectedContact.email}
                    </p>
                </div>
                {selectedContact.org_id?.status === 'pending' && (
                    <Button
                        size="sm"
                        className="rounded-xl text-xs h-7 bg-emerald-600 hover:bg-emerald-700 border-0"
                        onClick={() => handleApprove(selectedContact.org_id._id)}
                    >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                        Approve Org
                    </Button>
                )}
            </div>

            {/* Messages Area */}
            <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 relative bg-background/40">
                <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none" style={{
                    backgroundImage: "url('https://www.transparenttextures.com/patterns/cubes.png')",
                    backgroundRepeat: 'repeat',
                }} />
                
                {chatLoading ? (
                    <div className="flex items-center justify-center h-full">
                        <LoadingSpinner />
                    </div>
                ) : chatMessages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center relative z-10">
                        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                            <MessageSquare className="h-8 w-8 text-primary/40" />
                        </div>
                        <p className="font-bold text-muted-foreground">No messages yet</p>
                        <p className="text-sm text-muted-foreground/60 mt-1">Start the conversation below</p>
                    </div>
                ) : (
                    <div className="flex flex-col space-y-0 pb-2 relative z-10">
                        {groupedMessages.map((group) => (
                            <React.Fragment key={group.date}>
                                <div className="flex justify-center my-4 sticky top-2 z-10">
                                    <div className="bg-secondary/80 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-medium text-foreground shadow-sm border border-border/20">
                                        {formatDateDivider(group.date)}
                                    </div>
                                </div>
                                {group.messages.map((msg: any, idx: number) => {
                                    const senderId = typeof msg.sender === 'object' ? msg.sender._id : msg.sender;
                                    const isOwner = senderId === user?._id;
                                    return (
                                        <MessageBubble
                                            key={msg._id || idx}
                                            message={msg}
                                            isOwn={isOwner}
                                            onImageClick={openLightbox}
                                            token={token || undefined}
                                            onEdit={(id, content) => setMessageToEdit({ id, content })}
                                            onDelete={(id) => setMessageToDelete(id)}
                                            onReply={(m) => handleReplyMessage(m)}
                                            onReplyClick={scrollToMessage}
                                            highlighted={highlightedMsgId === msg._id}
                                        />
                                    );
                                })}
                            </React.Fragment>
                        ))}
                    </div>
                )}
            </div>

            {/* Input Area */}
            <div className="bg-background/80 backdrop-blur-md px-4 py-3 flex items-center gap-3 shrink-0 relative border-t border-border/50">
                {showEmojiPicker && (
                    <div ref={emojiPickerRef} className="absolute bottom-full left-4 z-50 mb-4 drop-shadow-2xl animate-in slide-in-from-bottom-2 zoom-in-95 duration-200">
                        <EmojiPicker
                            onEmojiClick={handleEmojiClick}
                            theme={Theme.AUTO}
                            width={320}
                            height={400}
                            lazyLoadEmojis={true}
                            searchPlaceholder="Search emojis..."
                        />
                    </div>
                )}
                
                <div className="flex items-center gap-1 shrink-0">
                    <Button
                        variant="ghost"
                        size="icon"
                        className={cn("h-10 w-10 rounded-2xl hover:bg-accent/80 transition-all", showEmojiPicker && "text-primary bg-primary/10")}
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    >
                        <Smile className="w-5 h-5 text-muted-foreground group-hover:text-primary" />
                    </Button>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        className="hidden"
                        multiple
                        accept=".jpeg,.jpg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.mp4,.webm,.mkv,.mp3"
                    />
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 rounded-2xl hover:bg-accent/80 transition-all text-muted-foreground hover:text-primary"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                    >
                        {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
                    </Button>
                </div>

                <div className="flex-1 relative flex flex-col gap-2 min-w-0">
                    {replyToMessage && (
                        <div className="absolute bottom-full left-0 mb-2 flex items-center gap-2 px-3 py-2 bg-accent/80 backdrop-blur-md border rounded-2xl shadow-lg z-10 min-w-0 max-w-full">
                            <CornerUpRight className="w-3.5 h-3.5 text-primary shrink-0" />
                            <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-semibold text-primary truncate">
                                    {replyToMessage.sender?.personal_info?.first_name || replyToMessage.sender?.personal_info?.last_name
                                        ? `${replyToMessage.sender.personal_info.first_name || ''} ${replyToMessage.sender.personal_info.last_name || ''}`.trim()
                                        : replyToMessage.sender?.username || 'Replying'}
                                </p>
                                <p className="text-[11px] text-muted-foreground truncate">
                                    {replyToMessage.content || (replyToMessage.attachments?.length ? '📎 Attachment' : '')}
                                </p>
                            </div>
                            <button
                                onClick={cancelReply}
                                className="shrink-0 p-1 rounded-full hover:bg-accent transition-colors"
                            >
                                <X className="w-3.5 h-3.5 text-muted-foreground" />
                            </button>
                        </div>
                    )}
                    {pendingFiles.length > 0 && (
                        <div className="absolute bottom-full left-0 mb-4 flex flex-wrap gap-2 p-2 bg-background/95 backdrop-blur-md border rounded-2xl shadow-xl animate-in slide-in-from-bottom-2 duration-300 z-10">
                            {pendingFiles.map((file, i) => (
                                <div key={i} className="relative group w-16 h-16 rounded-xl overflow-hidden border bg-accent/30">
                                    {isImageFile(file.file_type, file.name) ? (
                                        <img src={getAttachmentUrl(file.url, token)} className="w-full h-full object-cover" alt={file.name} />
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center p-1 text-center">
                                            <FileIcon className="w-6 h-6 text-primary opacity-60" />
                                            <p className="text-[7px] truncate w-full mt-1 text-foreground/80">{file.name}</p>
                                        </div>
                                    )}
                                    <button
                                        onClick={() => removePendingFile(i)}
                                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <XCircle className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    <Input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={handleKeyPress}
                        onFocus={() => setShowEmojiPicker(false)}
                        placeholder="Type a message..."
                        className="border-none focus-visible:ring-1 focus-visible:ring-primary/40 h-10 rounded-2xl px-4 text-[14px] transition-all shadow-inner bg-accent/30 dark:bg-accent/20"
                    />
                </div>

                {(chatInput.trim() || pendingFiles.length > 0) && (
                    <Button
                        onClick={handleSendMessage}
                        size="icon"
                        disabled={sendingMsg}
                        className="h-10 w-10 rounded-2xl bg-gradient-to-r from-primary to-blue-600 shadow-lg shadow-primary/20 hover:scale-105 transition-all shrink-0"
                    >
                        {sendingMsg ? <Loader2 className="w-4 h-4 text-white animate-spin" /> : <Send className="w-4 h-4 text-white" />}
                    </Button>
                )}
            </div>

            {/* Image Lightbox */}
            <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
                <DialogContent className="max-w-none w-screen h-screen m-0 p-0 bg-black/95 backdrop-blur-sm border-none shadow-none flex flex-col items-center justify-start pt-10 outline-none z-[100] !fixed !top-0 !left-0 !translate-x-0 !translate-y-0">
                    <DialogTitle className="sr-only">Image Preview</DialogTitle>
                    <Button variant="ghost" size="icon" className="absolute top-4 right-4 text-white hover:bg-white/20 z-50 rounded-full" onClick={() => setLightboxOpen(false)}>
                        <XCircle className="w-8 h-8" />
                    </Button>
                    {chatImages.length > 0 && (
                        <>
                            <Button variant="ghost" size="icon" className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 z-50 rounded-full h-12 w-12" onClick={prevImage}>
                                <ArrowLeft className="w-8 h-8" />
                            </Button>
                            <div className="relative w-full h-full flex items-center justify-center p-16">
                                <img src={chatImages[currentImageIndex]?.url} alt={chatImages[currentImageIndex]?.name} className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" />
                                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-center text-white text-sm bg-black/70 backdrop-blur-sm py-2 rounded-full px-6 shadow-lg">
                                    {chatImages[currentImageIndex]?.name} ({currentImageIndex + 1} / {chatImages.length})
                                </div>
                            </div>
                            <Button variant="ghost" size="icon" className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 z-50 rounded-full h-12 w-12" onClick={nextImage}>
                                <div className="transform rotate-180"><ArrowLeft className="w-8 h-8" /></div>
                            </Button>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Message Dialog */}
            <Dialog open={!!messageToDelete} onOpenChange={(open) => !open && !isProcessingAction && setMessageToDelete(null)}>
                <DialogContent>
                    <DialogTitle>Delete Message</DialogTitle>
                    <div className="py-2">
                        <p className="text-muted-foreground text-sm">Are you sure you want to delete this message? This action cannot be undone.</p>
                    </div>
                    <div className="flex justify-end gap-3 mt-2">
                        <Button variant="ghost" onClick={() => setMessageToDelete(null)} disabled={isProcessingAction}>Cancel</Button>
                        <Button variant="destructive" onClick={confirmDeleteMessage} disabled={isProcessingAction}>
                            {isProcessingAction ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                            Delete
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Edit Message Dialog */}
            <Dialog open={!!messageToEdit} onOpenChange={(open) => !open && !isProcessingAction && setMessageToEdit(null)}>
                <DialogContent>
                    <DialogTitle>Edit Message</DialogTitle>
                    <div className="py-4">
                        <Input
                            value={messageToEdit?.content || ''}
                            onChange={(e) => setMessageToEdit(prev => prev ? { ...prev, content: e.target.value } : null)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') confirmEditMessage();
                            }}
                            autoFocus
                            className="bg-accent/30"
                        />
                    </div>
                    <div className="flex justify-end gap-3 mt-2">
                        <Button variant="ghost" onClick={() => setMessageToEdit(null)} disabled={isProcessingAction}>Cancel</Button>
                        <Button onClick={confirmEditMessage} disabled={isProcessingAction || !messageToEdit?.content?.trim()}>
                            {isProcessingAction ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                            Save Changes
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
