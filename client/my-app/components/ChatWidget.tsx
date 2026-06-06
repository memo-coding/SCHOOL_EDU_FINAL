"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo, memo } from 'react';
import { useChat } from '@/context/ChatContext';
import { useLanguage } from '@/context/LanguageContext';
import { useAppSelector } from '@/store/hooks';
import { MessageCircle, X, Send, ChevronLeft, MoreVertical, Smile, User as UserIcon, Paperclip, Download, CheckCheck, Pin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { Theme } from 'emoji-picker-react'; // Keep enum import
const EmojiPicker = dynamic(() => import('emoji-picker-react'), {
    ssr: false,
    loading: () => <div className="w-[300px] h-[400px] bg-background animate-pulse rounded-lg" />
});

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from '@/components/ui/badge';

// Shared utilities and components
import { getRoleColor, getInitials, formatMessageTime, isImageFile, getAttachmentUrl } from '@/lib/chat-utils';
import { ChatAvatar, ChatSearchInput } from '@/components/chat';
import type { User, Message, Attachment } from '@/lib/types/chat';

const ChatWidget: React.FC = memo(() => {
    const { token, user: currentUser } = useAppSelector((state) => state.auth);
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
    const { dir } = useLanguage();

    const [isOpen, setIsOpen] = useState(false);
    const [messageInput, setMessageInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
    const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);
    const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    // Memoized scroll to bottom
    const scrollToBottom = useCallback(() => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTo({
                top: scrollContainerRef.current.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages, activeChat, scrollToBottom]);

    // Memoized handlers
    const handleSend = useCallback(() => {
        if (!activeChat) return;

        if (editingMessageId) {
            if (messageInput.trim()) {
                editMessage(editingMessageId, activeChat, messageInput.trim());
                setEditingMessageId(null);
                setMessageInput('');
            }
        } else if (messageInput.trim()) {
            const replyData = replyToMessage ? {
                _id: replyToMessage._id,
                content: replyToMessage.content,
                sender: typeof replyToMessage.sender === 'object'
                    ? { _id: replyToMessage.sender._id, username: replyToMessage.sender.username, personal_info: replyToMessage.sender.personal_info }
                    : { _id: replyToMessage.sender as string, username: '', personal_info: undefined },
                attachments: replyToMessage.attachments
            } : undefined;
            sendMessage(activeChat, messageInput.trim(), [], replyData);
            setMessageInput('');
            setReplyToMessage(null);
        }
    }, [messageInput, activeChat, sendMessage, editMessage, editingMessageId, replyToMessage]);

    const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    }, [handleSend]);

    const handleReply = useCallback((message: Message) => {
        setReplyToMessage(message);
        setEditingMessageId(null);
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

    const onEmojiClick = useCallback((emojiData: any) => {
        setMessageInput(prev => prev + emojiData.emoji);
        setShowEmojiPicker(false);
    }, []);

    const handleSearchChange = useCallback((value: string) => {
        setSearchQuery(value);
    }, []);

    const toggleWidget = useCallback(() => {
        setIsOpen(prev => !prev);
    }, []);

    const handleBack = useCallback(() => {
        setActiveChat(null);
        setEditingMessageId(null);
        setMessageInput('');
        setReplyToMessage(null);
    }, [setActiveChat]);

    const handleContactClick = useCallback((contactId: string) => {
        setActiveChat(contactId);
    }, [setActiveChat]);

    // Memoized computed values
    const activeContact = useMemo(() => {
        return contacts.find((c) => c._id === activeChat);
    }, [contacts, activeChat]);

    const filteredContacts = useMemo(() => {
        return contacts.filter((c) => {
            const name = `${c.personal_info?.first_name || ''} ${c.personal_info?.last_name || ''}`.toLowerCase();
            return name.includes(searchQuery.toLowerCase());
        });
    }, [contacts, searchQuery]);

    const currentMessages = useMemo(() => {
        return activeChat ? messages[activeChat] || [] : [];
    }, [activeChat, messages]);

    const totalUnread = useMemo(() => {
        return contacts.reduce((sum, contact) => sum + (contact.unreadCount || 0), 0);
    }, [contacts]);

    if (!token) return null;

    return (
        <div className={cn(
            "fixed z-50 transition-all duration-300 top-[45%] -translate-y-1/2",
            dir === 'rtl' ? "left-6" : "right-6"
        )}>
            {/* Floating Toggle Button */}
            {!isOpen && (
                <button
                    onClick={toggleWidget}
                    className="group relative w-14 h-14 rounded-full shadow-2xl bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-500 transition-all duration-300 hover:scale-110 hover:shadow-primary/25 hover:shadow-xl"
                >
                    <MessageCircle className="w-6 h-6 text-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                    {totalUnread > 0 && (
                        <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 rounded-full border-2 border-background animate-pulse flex items-center justify-center text-[10px] font-bold text-white">
                            {totalUnread > 99 ? '99+' : totalUnread}
                        </span>
                    )}
                </button>
            )}

            {/* Chat Window */}
            {isOpen && (
                <div className={cn(
                    "w-[380px] h-[600px] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 border border-border/50 backdrop-blur-xl bg-background/95 dark:bg-background/90",
                    dir === 'rtl' ? "slide-in-from-left-5" : "slide-in-from-right-5"
                )}>

                    {/* Header */}
                    <div className="relative px-4 py-3 border-b border-border/50">
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-blue-600/10 backdrop-blur-sm" />

                        <div className="relative flex items-center justify-between">
                            {activeChat ? (
                                <>
                                    <button
                                        onClick={handleBack}
                                        className="p-2 -ml-2 rounded-xl hover:bg-accent transition-colors"
                                    >
                                        <ChevronLeft className="w-5 h-5" />
                                    </button>
                                    <div className="flex-1 flex items-center gap-3 ml-2">
                                        <ChatAvatar
                                            firstName={activeContact?.personal_info?.first_name}
                                            lastName={activeContact?.personal_info?.last_name}
                                            role={activeContact?.role}
                                            isOnline={activeContact ? onlineUsers.includes(activeContact._id) : false}
                                            size="md"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold truncate">
                                                {activeContact?.personal_info?.first_name} {activeContact?.personal_info?.last_name}
                                            </p>
                                            <p className={cn("text-xs capitalize", getRoleColor(activeContact?.role || '').text)}>
                                                {activeContact?.role?.replace('_', ' ')}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setShowProfile(true)}
                                        className="p-2 rounded-xl hover:bg-accent transition-colors"
                                    >
                                        <MoreVertical className="w-5 h-5 text-muted-foreground" />
                                    </button>
                                </>
                            ) : (
                                <>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center">
                                            <MessageCircle className="w-5 h-5 text-white" />
                                        </div>
                                        <div>
                                            <h2 className="font-bold text-lg">Messages</h2>
                                            <p className="text-xs text-muted-foreground">{contacts.length} contacts</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={toggleWidget}
                                        className="p-2 rounded-xl hover:bg-accent transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-hidden flex flex-col">
                        {!activeChat ? (
                            <>
                                {/* Search with debouncing */}
                                <div className="p-3 border-b border-border/50">
                                    <ChatSearchInput
                                        value={searchQuery}
                                        onChange={handleSearchChange}
                                        placeholder="Search contacts..."
                                        debounceMs={300}
                                    />
                                </div>

                                {/* Contacts List */}
                                <div className="flex-1 overflow-y-auto p-2">
                                    {isContactsLoading ? (
                                        <div className="flex items-center justify-center h-full">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                                <p className="text-sm text-muted-foreground">Loading contacts...</p>
                                            </div>
                                        </div>
                                    ) : filteredContacts.length === 0 ? (
                                        <div className="flex items-center justify-center h-full">
                                            <div className="text-center">
                                                <MessageCircle className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                                                <p className="text-muted-foreground">No contacts available</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-1">
                                            {filteredContacts.map((contact) => {
                                                const lastMessage = messages[contact._id]?.slice(-1)[0];
                                                const isOnline = onlineUsers.includes(contact._id);

                                                return (
                                                    <WidgetContactItem
                                                        key={contact._id}
                                                        contact={contact}
                                                        lastMessage={lastMessage}
                                                        isOnline={isOnline}
                                                        onClick={() => handleContactClick(contact._id)}
                                                        isPinned={pinnedChats.includes(contact._id)}
                                                        onPin={() => togglePin(contact._id)}
                                                    />
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            /* Messages View */
                            <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                                {currentMessages.length === 0 ? (
                                    <div className="flex items-center justify-center h-full">
                                        <div className="text-center">
                                            <ChatAvatar
                                                firstName={activeContact?.personal_info?.first_name}
                                                lastName={activeContact?.personal_info?.last_name}
                                                role={activeContact?.role}
                                                size="lg"
                                                className="mx-auto mb-4"
                                            />
                                            <p className="font-semibold">
                                                {activeContact?.personal_info?.first_name} {activeContact?.personal_info?.last_name}
                                            </p>
                                            <p className="text-sm text-muted-foreground mb-4 capitalize">
                                                {activeContact?.role?.replace('_', ' ')}
                                            </p>
                                            <p className="text-muted-foreground text-sm">No messages yet. Say hi! 👋</p>
                                        </div>
                                    </div>
                                ) : (
                                    currentMessages.map((msg, idx) => {
                                        const senderId = typeof msg.sender === 'object' ? msg.sender._id : msg.sender;
                                        const isOwnMessage = senderId !== activeChat;
                                        const showTime = idx === 0 ||
                                            new Date(msg.createdAt).getTime() - new Date(currentMessages[idx - 1].createdAt).getTime() > 300000;

                                        return (
                                            <WidgetMessageItem
                                                key={msg._id}
                                                message={msg}
                                                isOwn={isOwnMessage}
                                                showTime={showTime}
                                                onEdit={(id, content) => {
                                                    setEditingMessageId(id);
                                                    setMessageInput(content || '');
                                                }}
                                                onDelete={(id) => setMessageToDelete(id)}
                                                onReply={(m) => handleReply(m)}
                                                onReplyClick={scrollToMessage}
                                                highlighted={highlightedMsgId === msg._id}
                                            />
                                        );
                                    })
                                )}
                            </div>
                        )}
                    </div>

                    {/* Delete Message Dialog */}
                    <Dialog open={!!messageToDelete} onOpenChange={(open) => !open && setMessageToDelete(null)}>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Delete Message</DialogTitle>
                            </DialogHeader>
                            <p className="text-sm text-muted-foreground">Are you sure you want to delete this message? This action cannot be undone.</p>
                            <div className="flex justify-end gap-3 mt-4">
                                <Button variant="ghost" onClick={() => setMessageToDelete(null)}>Cancel</Button>
                                <Button variant="destructive" onClick={() => {
                                    if (messageToDelete && activeChat) {
                                        deleteMessage(messageToDelete, activeChat);
                                        setMessageToDelete(null);
                                    }
                                }}>Delete</Button>
                            </div>
                        </DialogContent>
                    </Dialog>

                    {/* Input Area */}
                    {activeChat && (
                        <div className="p-3 border-t border-border/50 bg-accent/30 relative">
                            {/* Reply banner */}
                            {replyToMessage && (
                                <div className="mb-2 px-3 py-2 rounded-xl bg-accent/80 border border-border/30 flex items-center gap-2">
                                    <div className="flex-1 min-w-0">
                                        <p className="text-[11px] font-semibold text-primary truncate">
                                            {typeof replyToMessage.sender === 'object'
                                                ? `${replyToMessage.sender.personal_info?.first_name || ''} ${replyToMessage.sender.personal_info?.last_name || ''}`.trim() || replyToMessage.sender.username
                                                : 'Replying'}
                                        </p>
                                        <p className="text-[12px] text-muted-foreground truncate">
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
                            {showEmojiPicker && (
                                <div className="absolute bottom-full right-0 mb-2 z-50">
                                    <EmojiPicker
                                        onEmojiClick={onEmojiClick}
                                        theme={Theme.AUTO}
                                        width={300}
                                        height={400}
                                    />
                                </div>
                            )}
                            <div className="flex gap-2 items-center">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="shrink-0 text-muted-foreground hover:text-primary"
                                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                >
                                    <Smile className="w-5 h-5" />
                                </Button>
                                <Input
                                    value={messageInput}
                                    onChange={(e) => {
                                        setMessageInput(e.target.value);
                                        if (showEmojiPicker) setShowEmojiPicker(false);
                                    }}
                                    onKeyDown={handleKeyPress}
                                    placeholder={editingMessageId ? "Edit message..." : "Type a message..."}
                                    className={cn(
                                        "flex-1 border-border/50 rounded-xl focus-visible:ring-1 focus-visible:ring-primary transition-all",
                                        editingMessageId ? "bg-emerald-500/10" : "bg-background"
                                    )}
                                />
                                {editingMessageId && (
                                    <button
                                        onClick={() => {
                                            setEditingMessageId(null);
                                            setMessageInput('');
                                        }}
                                        className="absolute -top-8 right-0 text-[10px] font-bold text-red-500 bg-background/80 px-2 py-1 rounded-md border border-red-500/20 shadow-sm"
                                    >
                                        Cancel Edit
                                    </button>
                                )}
                                <Button
                                    onClick={handleSend}
                                    disabled={!messageInput.trim()}
                                    size="icon"
                                    className="shrink-0 rounded-xl bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-500 shadow-lg disabled:opacity-50"
                                >
                                    <Send className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Contact Profile Dialog */}
                    <Dialog open={showProfile} onOpenChange={setShowProfile}>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>Contact Info</DialogTitle>
                            </DialogHeader>
                            {activeContact && (
                                <div className="flex flex-col items-center py-6 space-y-4">
                                    <ChatAvatar
                                        firstName={activeContact.personal_info?.first_name}
                                        lastName={activeContact.personal_info?.last_name}
                                        role={activeContact.role}
                                        size="xl"
                                        className="shadow-xl"
                                    />
                                    <div className="text-center">
                                        <h3 className="text-2xl font-bold">
                                            {activeContact.personal_info?.first_name} {activeContact.personal_info?.last_name}
                                        </h3>
                                        <p className="text-muted-foreground">@{activeContact.username}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Badge variant="outline" className={cn("capitalize px-4 py-1", getRoleColor(activeContact.role).text)}>
                                            {activeContact.role.replace('_', ' ')}
                                        </Badge>
                                        {onlineUsers.includes(activeContact._id) ? (
                                            <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20 px-4 py-1">
                                                Online
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="bg-muted text-muted-foreground px-4 py-1">
                                                Offline
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="w-full pt-6 border-t border-border mt-6">
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-3 text-sm">
                                                <UserIcon className="w-4 h-4 text-muted-foreground" />
                                                <span className="text-muted-foreground">User ID:</span>
                                                <span className="font-mono text-xs">{activeContact._id}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </DialogContent>
                    </Dialog>
                </div>
            )}
        </div>
    );
});

// Memoized contact item for widget
const WidgetContactItem = memo(function WidgetContactItem({
    contact,
    lastMessage,
    isOnline,
    onClick,
    isPinned = false,
    onPin,
}: {
    contact: any;
    lastMessage?: Message;
    isOnline: boolean;
    onClick: () => void;
    isPinned?: boolean;
    onPin?: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className="w-full p-3 rounded-xl hover:bg-accent/80 transition-all duration-200 flex items-center gap-3 text-left group relative"
        >
            {onPin && (
                <button
                    onClick={(e) => { e.stopPropagation(); onPin(); }}
                    className={cn(
                        "absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-accent z-10",
                        isPinned && "opacity-100"
                    )}
                    title={isPinned ? "Unpin chat" : "Pin chat"}
                >
                    <Pin className={cn("w-3 h-3", isPinned && "fill-primary text-primary rotate-45")} />
                </button>
            )}
            <ChatAvatar
                firstName={contact.personal_info?.first_name}
                lastName={contact.personal_info?.last_name}
                role={contact.role}
                isOnline={isOnline}
                size="lg"
                className="group-hover:scale-105 transition-transform"
            />
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                    <p className="font-medium truncate">
                        {contact.personal_info?.first_name} {contact.personal_info?.last_name}
                    </p>
                    {lastMessage && (
                        <span className={cn(
                            "text-xs shrink-0",
                            (contact.unreadCount || 0) > 0 ? "text-primary font-bold" : "text-muted-foreground"
                        )}>
                            {formatMessageTime(lastMessage.createdAt)}
                        </span>
                    )}
                </div>
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className={cn(
                            "text-xs capitalize px-2 py-0.5 rounded-full shrink-0 bg-accent",
                            getRoleColor(contact.role).text
                        )}>
                            {contact.role?.replace('_', ' ')}
                        </span>
                        {lastMessage && (
                            <p className={cn(
                                "text-xs truncate",
                                (contact.unreadCount || 0) > 0 ? "text-foreground font-medium" : "text-muted-foreground"
                            )}>
                                {lastMessage.isDeleted ? '🚫 Message deleted' : lastMessage.content}
                            </p>
                        )}
                    </div>
                    {(contact.unreadCount || 0) > 0 && (
                        <div className="w-5 h-5 rounded-full bg-primary text-white text-[10px] flex items-center justify-center font-bold shrink-0">
                            {contact.unreadCount}
                        </div>
                    )}
                </div>
            </div>
        </button>
    );
});

// Memoized message item for widget
const WidgetMessageItem = memo(function WidgetMessageItem({
    message,
    isOwn,
    showTime,
    onEdit,
    onDelete,
    onReply,
    onReplyClick,
    highlighted,
}: {
    message: Message;
    isOwn: boolean;
    showTime: boolean;
    onEdit: (id: string, content: string) => void;
    onDelete: (id: string) => void;
    onReply?: (message: Message) => void;
    onReplyClick?: (messageId: string) => void;
    highlighted?: boolean;
}) {
    const { token } = useAppSelector((state) => state.auth);
    const hasAttachments = message.attachments && message.attachments.length > 0 && !message.isDeleted;
    const { Pencil, Trash2, CheckCircle2, Reply } = require('lucide-react');

    return (
        <div id={`msg-${message._id}`} className="scroll-mt-20">
            {showTime && (
                <div className="text-center my-4">
                    <span className="text-xs text-muted-foreground bg-accent/50 px-3 py-1 rounded-full">
                        {formatMessageTime(message.createdAt)}
                    </span>
                </div>
            )}
            <div className={cn("flex mb-2", isOwn ? "justify-end" : "justify-start")}>
                <div
                    className={cn(
                        "relative max-w-[75%] rounded-2xl text-sm group transition-all duration-500",
                        isOwn
                            ? "bg-[#1a2744] text-white rounded-br-md"
                            : "bg-[#1c1c1e] text-foreground rounded-bl-md",
                        hasAttachments && !message.content ? "p-1" : "px-4 py-2.5",
                        message.isDeleted && "opacity-60 grayscale",
                        highlighted && '!bg-white !text-black'
                    )}
                >
                    {/* Controls - inside bubble, show only on hover */}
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
                            >
                                <Reply className="w-3 h-3" />
                            </button>
                            {isOwn && (
                                <>
                                    <button
                                        onClick={() => onEdit(message._id, message.content || '')}
                                        className={cn(
                                            "p-1 rounded-full transition-colors",
                                            highlighted ? "bg-black/20 hover:bg-black/30 text-black" : "bg-white/20 hover:bg-white/40 text-white"
                                        )}
                                    >
                                        <Pencil className="w-3 h-3" />
                                    </button>
                                    <button
                                        onClick={() => onDelete(message._id)}
                                        className={cn(
                                            "p-1 rounded-full transition-colors",
                                            highlighted ? "bg-red-600 hover:bg-red-700 text-white" : "bg-red-500 hover:bg-red-600 text-white"
                                        )}
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                    {/* Reply preview - clickable to navigate to original */}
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
                                "text-[10px] font-semibold mb-0.5",
                                isOwn ? "text-blue-200" : "text-foreground/80",
                                highlighted && "!text-black/70"
                            )}>
                                {typeof message.replyTo.sender === 'object'
                                    ? `${message.replyTo.sender.personal_info?.first_name || ''} ${message.replyTo.sender.personal_info?.last_name || ''}`.trim() || message.replyTo.sender.username
                                    : 'Replying'}
                            </p>
                            <p className={cn(
                                "text-[11px] truncate",
                                isOwn ? "text-white/70" : "text-foreground/60",
                                highlighted && "!text-black/60"
                            )}>
                                {message.replyTo.content || (message.replyTo.attachments?.length ? '📎 Attachment' : '')}
                            </p>
                        </div>
                    )}

                    {/* Render attachments */}
                    {hasAttachments && !message.isDeleted && (
                        <div className={cn("space-y-1.5", message.content ? "mb-2" : "")}>
                            {message.attachments!.map((attachment, idx) => {
                                const fileUrl = getAttachmentUrl(attachment.url, token || undefined);
                                if (isImageFile(attachment.file_type, attachment.name)) {
                                    return (
                                        <a
                                            key={idx}
                                            href={fileUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block"
                                        >
                                            <img
                                                src={fileUrl}
                                                alt={attachment.name}
                                                className="max-w-full rounded-xl object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                                style={{ maxHeight: '200px' }}
                                                loading="lazy"
                                            />
                                        </a>
                                    );
                                }
                                return (
                                    <a
                                        key={idx}
                                        href={fileUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn(
                                            "flex items-center gap-2 p-2 rounded-lg transition-colors text-xs",
                                            isOwn
                                                ? "bg-white/10 hover:bg-white/20 text-white"
                                                : "bg-background/50 hover:bg-background/80 text-foreground"
                                        )}
                                    >
                                        <Paperclip className="w-3.5 h-3.5 shrink-0" />
                                        <span className="truncate flex-1">{attachment.name}</span>
                                        <Download className="w-3.5 h-3.5 shrink-0 opacity-60" />
                                    </a>
                                );
                            })}
                        </div>
                    )}
                    {/* Render text content */}
                    <div className="relative">
                        {message.isDeleted ? (
                            <span className="italic text-xs opacity-70 flex items-center gap-1">
                                🚫 Message deleted
                            </span>
                        ) : (
                            <>
                                {message.content && (
                                    <span className={hasAttachments ? "block px-3 pb-2" : ""}>{message.content}</span>
                                )}
                                {message.isEdited && (
                                    <span className="text-[10px] opacity-50 ml-1">(edited)</span>
                                )}
                            </>
                        )}
                    </div>
                    {/* Time and read status inside bubble */}
                    <div className={cn(
                        "flex items-center gap-1 mt-1",
                        isOwn ? "justify-end flex-row-reverse" : "justify-start"
                    )}>
                        <span className={cn(
                            "text-[10px] font-medium",
                            isOwn ? "text-white/60" : "text-muted-foreground",
                            highlighted && isOwn && "!text-black/60"
                        )}>
                            {formatMessageTime(message.createdAt)}
                        </span>
                        {isOwn && (
                            <CheckCheck className={cn(
                                "w-3 h-3",
                                highlighted ? "text-black/50" : (message.read ? "text-blue-400" : "text-white/40")
                            )} />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
});

export default ChatWidget;
