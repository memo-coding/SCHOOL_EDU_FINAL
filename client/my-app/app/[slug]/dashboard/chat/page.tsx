"use client"

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useChat } from "@/context/ChatContext"
import { useAppSelector } from "@/store/hooks";
import { Send, Search, Phone, Video, MoreVertical, Paperclip, X, Image as ImageIcon, Smile, FileText, Check, CheckCheck, User as UserIcon, Shield, GraduationCap, School, Trash2, Pencil, ArrowLeft, Info, Loader2, File as FileIcon, XCircle, MessageCircle, Reply, CornerUpRight } from "lucide-react";
import EmojiPicker, { Theme } from 'emoji-picker-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";
import { useLanguage } from "@/context/LanguageContext";

// Shared utilities and components
import {
    groupMessagesByDate,
    formatDateDivider,
    getInitials,
    isImageFile,
    getAttachmentUrl,
    getApiUrl,
    getRoleColor
} from '@/lib/chat-utils';
import { ChatAvatar, ContactItem, MessageBubble, ChatSearchInput } from '@/components/chat';
import type { Message, User as ChatUser } from '@/lib/types/chat';

export default function ChatPage() {
    const {
        contacts,
        messages,
        activeChat,
        setActiveChat,
        sendMessage,
        editMessage,
        deleteMessage,
        onlineUsers,
        isContactsLoading,
        pinnedChats,
        togglePin,
    } = useChat();

    const { user: currentUser, token } = useAppSelector((state) => state.auth);
    const { dir } = useLanguage();
    const [searchQuery, setSearchQuery] = useState('');
    const [messageInput, setMessageInput] = useState('');
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showMobileList, setShowMobileList] = useState(true);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const emojiPickerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [pendingFiles, setPendingFiles] = useState<any[]>([]);
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);

    // Lightbox State
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    // Highlight state for reply navigation
    const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);

    // Memoized filtered contacts - only recalculates when contacts or search changes
    const filteredContacts = useMemo(() => {
        return contacts.filter((c) => {
            const name = `${c.personal_info?.first_name || ''} ${c.personal_info?.last_name || ''}`.toLowerCase();
            return name.includes(searchQuery.toLowerCase());
        });
    }, [contacts, searchQuery]);

    // Memoized active contact
    const activeContact = useMemo(() => {
        return contacts.find(c => c._id === activeChat);
    }, [contacts, activeChat]);

    // Memoized current messages
    const currentMessages = useMemo(() => {
        return activeChat ? messages[activeChat] || [] : [];
    }, [activeChat, messages]);

    // Memoized grouped messages - expensive calculation
    const groupedMessages = useMemo(() => {
        return groupMessagesByDate(currentMessages);
    }, [currentMessages]);

    // Memoized chat images for lightbox
    const chatImages = useMemo(() => {
        if (!activeChat || !messages[activeChat]) return [];
        const imgs: { url: string; name: string }[] = [];
        messages[activeChat].forEach(msg => {
            if (msg.attachments && msg.attachments.length > 0) {
                msg.attachments.forEach((att) => {
                    if (att.file_type.startsWith('image/')) {
                        imgs.push({
                            url: getAttachmentUrl(att.url, token || undefined),
                            name: att.name
                        });
                    }
                });
            }
        });
        return imgs;
    }, [activeChat, messages, token]);

    // Memoized callbacks
    const openLightbox = useCallback((imageUrl: string) => {
        const index = chatImages.findIndex(img => img.url === imageUrl);
        if (index !== -1) {
            setCurrentImageIndex(index);
            setLightboxOpen(true);
        }
    }, [chatImages]);

    const nextImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev + 1) % chatImages.length);
    }, [chatImages.length]);

    const prevImage = useCallback(() => {
        setCurrentImageIndex((prev) => (prev - 1 + chatImages.length) % chatImages.length);
    }, [chatImages.length]);

    const handleBackToContacts = useCallback(() => {
        setActiveChat(null);
        setEditingMessageId(null);
        setShowMobileList(true);
    }, [setActiveChat]);

    const handleSend = useCallback(() => {
        if (!activeChat) return;

        if (editingMessageId) {
            if (messageInput.trim()) {
                editMessage(editingMessageId, activeChat, messageInput.trim());
                setEditingMessageId(null);
                setMessageInput('');
            }
        } else if (messageInput.trim() || pendingFiles.length > 0) {
            const replyData = replyToMessage ? {
                _id: replyToMessage._id,
                content: replyToMessage.content,
                sender: typeof replyToMessage.sender === 'object'
                    ? { _id: replyToMessage.sender._id, username: replyToMessage.sender.username, personal_info: replyToMessage.sender.personal_info }
                    : { _id: replyToMessage.sender as string, username: '', personal_info: undefined },
                attachments: replyToMessage.attachments
            } : undefined;
            sendMessage(activeChat, messageInput.trim(), pendingFiles, replyData);
            setMessageInput('');
            setPendingFiles([]);
            setReplyToMessage(null);
        }
    }, [messageInput, pendingFiles, activeChat, sendMessage, editMessage, deleteMessage, editingMessageId, replyToMessage]);

    const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    }, [handleSend]);

    const handleReplyMessage = useCallback((msg: Message) => {
        setReplyToMessage(msg);
        setEditingMessageId(null);
    }, []);

    const cancelReply = useCallback(() => {
        setReplyToMessage(null);
    }, []);

    const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0 || !activeChat) return;

        setIsUploading(true);
        const formData = new FormData();
        Array.from(files).forEach(file => formData.append('files', file));

        try {
            const response = await fetch(`${getApiUrl()}/api/chat/upload`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token || localStorage.getItem('token')}`
                },
                body: formData
            });

            const result = await response.json();
            if (result.success) {
                setPendingFiles(prev => [...prev, ...result.data]);
                toast.success('Files uploaded successfully');
            } else {
                toast.error(result.message || 'Upload failed');
            }
        } catch (error) {
            console.error('File upload error:', error);
            toast.error('Failed to upload files');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    }, [activeChat]);

    const removePendingFile = useCallback((index: number) => {
        setPendingFiles(prev => prev.filter((_, i) => i !== index));
    }, []);

    const handleContactClick = useCallback((contactId: string) => {
        setActiveChat(contactId);
        setEditingMessageId(null);
        setMessageInput('');
    }, [setActiveChat]);

    const handleSearchChange = useCallback((value: string) => {
        setSearchQuery(value);
    }, []);

    const handleEmojiClick = useCallback((emojiData: any) => {
        setMessageInput(prev => prev + emojiData.emoji);
    }, []);

    const handleEditInitiated = useCallback((messageId: string, content: string) => {
        setEditingMessageId(messageId);
        setMessageInput(content);
        setShowEmojiPicker(false);
    }, []);

    const handleCancelEdit = useCallback(() => {
        setEditingMessageId(null);
        setMessageInput('');
    }, []);

    const scrollToMessage = useCallback((messageId: string) => {
        const el = document.getElementById(`msg-${messageId}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setHighlightedMsgId(messageId);
            setTimeout(() => setHighlightedMsgId(null), 2000);
        }
    }, []);

    const handleDeleteMessage = useCallback((messageId: string) => {
        if (activeChat) {
            deleteMessage(messageId, activeChat);
        }
    }, [activeChat, deleteMessage]);

    const toggleEmojiPicker = useCallback(() => {
        setShowEmojiPicker(prev => !prev);
    }, []);

    // Close emoji picker when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                setShowEmojiPicker(false);
            }
        };

        if (showEmojiPicker) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showEmojiPicker]);

    // Scroll to bottom when messages change
    useEffect(() => {
        if (activeChat && scrollContainerRef.current) {
            scrollContainerRef.current.scrollTo({
                top: scrollContainerRef.current.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [currentMessages, activeChat]);

    // Handle mobile view switching
    useEffect(() => {
        if (activeChat) {
            setShowMobileList(false);
        }
    }, [activeChat]);

    return (
        <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-background">
            {/* Left Sidebar - Contact List */}
            <div className={cn(
                "w-full md:w-[420px] border-e flex flex-col bg-background/95 backdrop-blur-xl z-20 transition-all duration-300 shadow-xl",
                showMobileList ? "translate-x-0" : (dir === 'rtl' ? "translate-x-full" : "-translate-x-full") + " md:translate-x-0 absolute md:relative h-full"
            )}>
                {/* Header */}
                <div className="h-20 px-6 flex items-center justify-between border-b shrink-0 bg-gradient-to-r from-primary/5 to-blue-600/5">
                    <div className="flex items-center gap-4">
                        <ChatAvatar
                            firstName={currentUser?.personal_info?.first_name}
                            lastName={currentUser?.personal_info?.last_name}
                            role={currentUser?.role}
                            isOnline={true}
                            size="lg"
                            className="ring-2 ring-primary/20 ring-offset-2 ring-offset-background"
                        />
                        <div>
                            <h1 className="font-bold text-2xl tracking-tight">Chats</h1>
                            <p className="text-xs text-muted-foreground font-medium">Messages & Updates</p>
                        </div>
                    </div>
                    <Button variant="ghost" size="icon" className="rounded-full hover:bg-accent/50 transition-colors">
                        <MoreVertical className="w-5 h-5 text-muted-foreground" />
                    </Button>
                </div>

                {/* Search - with debouncing */}
                <div className="p-4 border-b bg-background/50">
                    <ChatSearchInput
                        value={searchQuery}
                        onChange={handleSearchChange}
                        placeholder="Find a conversation..."
                        debounceMs={300}
                    />
                </div>

                {/* Contacts List - using memoized ContactItem */}
                <ScrollArea className="flex-1">
                    {isContactsLoading ? (
                        <div className="flex justify-center p-8">
                            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : (
                        <div className="flex flex-col">
                            {filteredContacts.map(contact => {
                                const lastMsg = messages[contact._id]?.slice(-1)[0] || contact.lastMessage;
                                return (
                                    <ContactItem
                                        key={contact._id}
                                        contact={contact as ChatUser}
                                        isActive={activeChat === contact._id}
                                        isOnline={onlineUsers.includes(contact._id)}
                                        lastMessageContent={lastMsg?.isDeleted ? '🚫 Message deleted' : lastMsg?.content}
                                        lastMessageTime={lastMsg?.createdAt}
                                        unreadCount={contact.unreadCount}
                                        onClick={() => handleContactClick(contact._id)}
                                        isPinned={pinnedChats.includes(contact._id)}
                                        onPin={() => togglePin(contact._id)}
                                    />
                                );
                            })}
                        </div>
                    )}
                </ScrollArea>
            </div>

            {/* Right Chat Area */}
            <div className={cn(
                "flex-1 flex flex-col bg-background/50 dark:bg-background/20 transition-all duration-300 absolute md:relative w-full h-full z-10 backdrop-blur-sm",
                !showMobileList ? "translate-x-0" : (dir === 'rtl' ? "-translate-x-full" : "translate-x-full") + " md:translate-x-0"
            )}>
                {activeChat && activeContact ? (
                    <>
                        {/* Chat Header */}
                        <div className="h-20 px-6 bg-background/80 backdrop-blur-md flex items-center justify-between border-b shrink-0 z-10 shadow-sm">
                            <div className="flex items-center gap-4">
                                <Button variant="ghost" size="icon" className="rounded-full hover:bg-accent" onClick={handleBackToContacts}>
                                    <ArrowLeft className="w-5 h-5" />
                                </Button>
                                <ChatAvatar
                                    firstName={activeContact.personal_info?.first_name}
                                    lastName={activeContact.personal_info?.last_name}
                                    role={activeContact.role}
                                    isOnline={onlineUsers.includes(activeContact._id)}
                                    size="lg"
                                    className="border-2 border-primary/20 shadow-md"
                                />
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <div className="flex flex-col cursor-pointer overflow-hidden transition-all hover:translate-x-1">
                                            <h2 className="font-bold text-lg text-foreground truncate leading-tight">
                                                {activeContact.personal_info?.first_name} {activeContact.personal_info?.last_name}
                                            </h2>
                                            <span className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 capitalize">
                                                {onlineUsers.includes(activeContact._id) ? (
                                                    <>
                                                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                                        Active Now
                                                    </>
                                                ) : activeContact.role?.replace('_', ' ')}
                                            </span>
                                        </div>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-[420px] p-0 overflow-hidden border-none shadow-2xl">
                                        <div className="h-32 bg-gradient-to-r from-[#00a884] to-[#005c4b] relative">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="absolute top-2 right-2 text-white hover:bg-white/20 rounded-full"
                                                asChild
                                            >
                                                <DialogTrigger>
                                                    <Info className="w-5 h-5" />
                                                </DialogTrigger>
                                            </Button>
                                        </div>
                                        <div className="px-6 pb-8 -mt-12 flex flex-col items-center relative z-10">
                                            <ChatAvatar
                                                firstName={activeContact.personal_info?.first_name}
                                                lastName={activeContact.personal_info?.last_name}
                                                role={activeContact.role}
                                                size="xl"
                                                className="border-4 border-background shadow-lg"
                                            />
                                            <div className="text-center mt-4">
                                                <h3 className="text-2xl font-bold text-foreground">
                                                    {activeContact.personal_info?.first_name} {activeContact.personal_info?.last_name}
                                                </h3>
                                                <div className="flex items-center justify-center gap-2 mt-1">
                                                    <span className={cn(
                                                        "px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider",
                                                        activeContact.role === 'teacher' ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
                                                            activeContact.role === 'admin' ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
                                                                "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400"
                                                    )}>
                                                        {activeContact.role?.replace('_', ' ')}
                                                    </span>
                                                    {onlineUsers.includes(activeContact._id) && (
                                                        <span className="flex items-center gap-1.5 text-xs text-green-600 font-medium">
                                                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                                            Online
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="w-full space-y-4 mt-8">
                                                <div className="space-y-1">
                                                    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Contact Info</p>
                                                    <div className="bg-secondary/30 backdrop-blur-sm p-4 rounded-xl space-y-4 shadow-inner border border-border/50">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                                                <Smile className="w-4 h-4" />
                                                            </div>
                                                            <div>
                                                                <p className="text-[11px] text-muted-foreground leading-none mb-1">Username</p>
                                                                <p className="text-sm font-medium">@{activeContact.username}</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                                                <Paperclip className="w-4 h-4" />
                                                            </div>
                                                            <div className="flex-1">
                                                                <p className="text-[11px] text-muted-foreground leading-none mb-1">Email Address</p>
                                                                <p className="text-sm font-medium truncate">{activeContact.email}</p>
                                                            </div>
                                                        </div>
                                                        {activeContact.personal_info?.phone && (
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                                                    <Phone className="w-4 h-4" />
                                                                </div>
                                                                <div>
                                                                    <p className="text-[11px] text-muted-foreground leading-none mb-1">Phone Number</p>
                                                                    <p className="text-sm font-medium">{activeContact.personal_info.phone}</p>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex gap-2">
                                                    <Button className="flex-1 gap-2 bg-[#00a884] hover:bg-[#008f6f]" onClick={() => toast.success("Feature coming soon")}>
                                                        <Send className="w-4 h-4" /> Message
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </div>

                        {/* Messages Area - using memoized MessageBubble */}
                        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-4 md:px-12 md:py-8 space-y-4 relative bg-background/40">
                            {/* Subtle background overlay */}
                            <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none" style={{
                                backgroundImage: "url('https://www.transparenttextures.com/patterns/cubes.png')",
                                backgroundRepeat: 'repeat',
                            }} />
                            <div className="flex flex-col space-y-0 pb-2">
                                {groupedMessages.map((group) => (
                                    <React.Fragment key={group.date}>
                                        <div className="flex justify-center my-4 sticky top-2 z-10">
                                            <div className="bg-secondary/80 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-medium text-foreground shadow-sm border border-border/20">
                                                {formatDateDivider(group.date)}
                                            </div>
                                        </div>
                                        {group.messages.map((msg, idx) => {
                                            const senderId = typeof msg.sender === 'object' ? msg.sender._id : msg.sender;
                                            const isMe = senderId === currentUser?._id;

                                            return (
                                                <MessageBubble
                                                    key={msg._id || idx}
                                                    message={msg as Message}
                                                    isOwn={isMe}
                                                    onImageClick={openLightbox}
                                                    onEdit={handleEditInitiated}
                                                    onDelete={handleDeleteMessage}
                                                    onReply={handleReplyMessage}
                                                    onReplyClick={scrollToMessage}
                                                    highlighted={highlightedMsgId === msg._id}
                                                    token={token || undefined}
                                                />
                                            );
                                        })}
                                    </React.Fragment>
                                ))}

                            </div>
                        </div>

                        {/* Input Area */}
                        <div className="bg-background/80 backdrop-blur-md px-6 py-4 flex items-center gap-4 shrink-0 relative border-t border-border/50">
                            {showEmojiPicker && (
                                <div ref={emojiPickerRef} className="absolute bottom-full left-4 z-50 mb-4 drop-shadow-2xl animate-in slide-in-from-bottom-2 zoom-in-95 duration-200">
                                    <EmojiPicker
                                        onEmojiClick={handleEmojiClick}
                                        theme={Theme.AUTO}
                                        width={350}
                                        height={450}
                                        lazyLoadEmojis={true}
                                        skinTonesDisabled={true}
                                        searchPlaceholder="Search emojis..."
                                    />
                                </div>
                            )}
                            <div className="flex items-center gap-2 shrink-0">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className={cn(
                                        "h-11 w-11 rounded-2xl hover:bg-accent/80 transition-all",
                                        showEmojiPicker && "text-primary bg-primary/10"
                                    )}
                                    onClick={toggleEmojiPicker}
                                >
                                    <Smile className="w-6 h-6 text-muted-foreground group-hover:text-primary" />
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
                                    className="h-11 w-11 rounded-2xl hover:bg-accent/80 transition-all text-muted-foreground hover:text-primary"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                >
                                    {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
                                </Button>
                            </div>

                            <div className="flex-1 relative flex flex-col gap-2">
                                {replyToMessage && (
                                    <div className="absolute bottom-full left-0 mb-2 flex items-center gap-2 px-3 py-2 bg-accent/80 backdrop-blur-md border rounded-2xl shadow-lg z-10 min-w-0 max-w-full">
                                        <CornerUpRight className="w-3.5 h-3.5 text-primary shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-[11px] font-semibold text-primary truncate">
                                                {typeof replyToMessage.sender === 'object'
                                                    ? `${replyToMessage.sender.personal_info?.first_name || ''} ${replyToMessage.sender.personal_info?.last_name || ''}`.trim() || replyToMessage.sender.username
                                                    : 'Replying'}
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
                                    <div className="absolute bottom-full left-0 mb-4 flex flex-wrap gap-2 p-3 bg-background/95 backdrop-blur-md border rounded-2xl shadow-2xl animate-in slide-in-from-bottom-2 duration-300 z-10">
                                        {pendingFiles.map((file, i) => (
                                            <div key={i} className="relative group w-20 h-20 rounded-xl overflow-hidden border bg-accent/30">
                                                {isImageFile(file.file_type, file.name) ? (
                                                    <img
                                                        src={getAttachmentUrl(file.url, token || undefined)}
                                                        className="w-full h-full object-cover"
                                                        alt={file.name}
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
                                                        <FileIcon className="w-8 h-8 text-primary opacity-60" />
                                                        <p className="text-[8px] truncate w-full mt-1 text-foreground/80">{file.name}</p>
                                                    </div>
                                                )}
                                                <button
                                                    onClick={() => removePendingFile(i)}
                                                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    <XCircle className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <Input
                                    value={messageInput}
                                    onChange={(e) => setMessageInput(e.target.value)}
                                    onKeyDown={handleKeyPress}
                                    onFocus={() => setShowEmojiPicker(false)}
                                    placeholder={editingMessageId ? "Edit message..." : "Type a message..."}
                                    className={cn(
                                        "border-none focus-visible:ring-1 focus-visible:ring-primary/40 h-11 rounded-2xl px-5 text-[15px] transition-all shadow-inner",
                                        editingMessageId ? "bg-emerald-500/10 dark:bg-emerald-500/20" : "bg-accent/30 dark:bg-accent/20"
                                    )}
                                />
                                {editingMessageId && (
                                    <div className="absolute -top-6 left-2 px-2 py-0.5 bg-emerald-500 text-white text-[10px] font-bold rounded-t-lg rounded-br-lg flex items-center gap-1">
                                        <Pencil className="w-2.5 h-2.5" /> Editing message
                                    </div>
                                )}
                            </div>

                            {(messageInput.trim() || (pendingFiles.length > 0 && !editingMessageId)) && (
                                <Button
                                    onClick={handleSend}
                                    size="icon"
                                    className={cn(
                                        "h-11 w-11 rounded-2xl bg-gradient-to-r transition-all shadow-lg shrink-0",
                                        editingMessageId
                                            ? "from-emerald-500 to-teal-600 shadow-emerald-500/20"
                                            : "from-primary to-blue-600 shadow-primary/20 hover:scale-105"
                                    )}
                                >
                                    {editingMessageId ? <CheckCheck className="w-5 h-5 text-white" /> : <Send className="w-5 h-5 text-white" />}
                                </Button>
                            )}

                            {editingMessageId && (
                                <Button
                                    onClick={handleCancelEdit}
                                    variant="ghost"
                                    size="icon"
                                    className="h-11 w-11 rounded-2xl hover:bg-red-500/10 text-red-500 transition-all shrink-0"
                                    title="Cancel Edit"
                                >
                                    <XCircle className="w-5 h-5" />
                                </Button>
                            )}
                        </div>
                    </>
                ) : (
                    /* Empty state */
                    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#f8f9fa] dark:bg-[#111b21] text-center border-b-[6px] border-[#00a884]">
                        <div className="max-w-[560px] flex flex-col items-center gap-8">
                            <div className="relative">
                                <div className="w-72 h-72 bg-emerald-500/10 rounded-full flex items-center justify-center animate-pulse">
                                    <MessageCircle className="w-40 h-40 text-[#00a884] opacity-80" />
                                </div>
                            </div>
                            <div className="space-y-4">
                                <h2 className="text-4xl font-light text-foreground tracking-tight">School Chat Web</h2>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Image Lightbox */}
            <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
                <DialogContent
                    className="max-w-none w-screen h-screen m-0 p-0 bg-black/95 backdrop-blur-sm border-none shadow-none flex flex-col items-center justify-start pt-10 outline-none z-[100] !fixed !top-0 !left-0 !translate-x-0 !translate-y-0"
                >
                    <DialogTitle className="sr-only">Image Preview</DialogTitle>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-4 right-4 text-white hover:bg-white/20 z-50 rounded-full"
                        onClick={() => setLightboxOpen(false)}
                    >
                        <XCircle className="w-8 h-8" />
                    </Button>

                    {chatImages.length > 0 && (
                        <>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 z-50 rounded-full h-12 w-12"
                                onClick={prevImage}
                            >
                                <ArrowLeft className="w-8 h-8" />
                            </Button>

                            <div className="relative w-full h-full flex items-center justify-center p-16">
                                <img
                                    src={chatImages[currentImageIndex]?.url}
                                    alt={chatImages[currentImageIndex]?.name}
                                    className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                                />
                                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-center text-white text-sm bg-black/70 backdrop-blur-sm py-2 rounded-full px-6 shadow-lg">
                                    {chatImages[currentImageIndex]?.name} ({currentImageIndex + 1} / {chatImages.length})
                                </div>
                            </div>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 z-50 rounded-full h-12 w-12"
                                onClick={nextImage}
                            >
                                <div className="transform rotate-180">
                                    <ArrowLeft className="w-8 h-8" />
                                </div>
                            </Button>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
