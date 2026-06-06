"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAppSelector } from '@/store/hooks';
import api from '@/lib/axios';

interface User {
    _id: string;
    username: string;
    email?: string;
    role: string;
    personal_info?: {
        first_name: string;
        last_name: string;
        phone?: string;
    };
    lastMessage?: Message;
    unreadCount?: number;
}

interface ReplyTo {
    _id: string;
    content: string;
    sender: { _id: string; username: string; personal_info?: { first_name: string; last_name: string } };
    attachments?: { url: string; name: string; file_type: string }[];
}

interface Message {
    _id: string;
    sender: string | User;
    recipient: string;
    content: string;
    attachments?: {
        url: string;
        name: string;
        file_type: string;
    }[];
    replyTo?: ReplyTo;
    read: boolean;
    createdAt: string;
    isDeleted?: boolean;
    isEdited?: boolean;
}

interface ChatContextType {
    socket: Socket | null;
    onlineUsers: string[];
    contacts: User[];
    pinnedChats: string[];
    togglePin: (userId: string) => void;
    messages: Record<string, Message[]>; // Map recipientId -> messages
    activeChat: string | null;
    setActiveChat: (userId: string | null) => void;
    sendMessage: (recipientId: string, content: string, attachments?: any[], replyTo?: ReplyTo) => void;
    editMessage: (messageId: string, recipientId: string, newContent: string) => void;
    deleteMessage: (messageId: string, recipientId: string) => void;
    markRead: (senderId: string) => void;
    isContactsLoading: boolean;
    loadChatHistory: (userId: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { token, user } = useAppSelector((state) => state.auth);
    const [socket, setSocket] = useState<Socket | null>(null);
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
    const [contacts, setContacts] = useState<User[]>([]);
    const [messages, setMessages] = useState<Record<string, Message[]>>({});
    const [activeChat, setActiveChatState] = useState<string | null>(null);
    const activeChatRef = useRef<string | null>(null);

    // Keep ref in sync
    useEffect(() => {
        activeChatRef.current = activeChat;
    }, [activeChat]);

    const [isContactsLoading, setIsContactsLoading] = useState(false);
    const loadedChats = useRef<Set<string>>(new Set());

    const [pinnedChats, setPinnedChats] = useState<string[]>(() => {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('pinnedChats');
            return stored ? JSON.parse(stored) : [];
        }
        return [];
    });

    useEffect(() => {
        localStorage.setItem('pinnedChats', JSON.stringify(pinnedChats));
    }, [pinnedChats]);

    const togglePin = useCallback((userId: string) => {
        setPinnedChats(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    }, []);

    // Sort contacts: pinned first, then by lastMessageTime
    const sortedContacts = useMemo(() => {
        return [...contacts].sort((a, b) => {
            const aPinned = pinnedChats.includes(a._id);
            const bPinned = pinnedChats.includes(b._id);
            if (aPinned && !bPinned) return -1;
            if (!aPinned && bPinned) return 1;
            const aTime = a.lastMessage?.createdAt || '';
            const bTime = b.lastMessage?.createdAt || '';
            return bTime.localeCompare(aTime);
        });
    }, [contacts, pinnedChats]);

    useEffect(() => {
        if (token && user) {
            // Updated to use the Next.js proxy (/socket.io) for better connectivity
            const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || '/';
            const newSocket = io(socketUrl, {
                auth: { token },
                transports: ['websocket', 'polling'], // Allow fallback to polling
                path: '/socket.io',
                secure: process.env.NODE_ENV === 'production',
                reconnection: true,
                reconnectionAttempts: 10,
                reconnectionDelay: 1000,
            });

            setSocket(newSocket);

            newSocket.on('connect', () => {
                console.log('Connected to chat server');
                fetchContacts(newSocket);
            });

            newSocket.on('user_online', (data: { userId: string }) => {
                setOnlineUsers((prev) => [...prev, data.userId]);
            });

            newSocket.on('user_offline', (data: { userId: string }) => {
                setOnlineUsers((prev) => prev.filter((id) => id !== data.userId));
            });

            newSocket.on('new_message', (data: { message: Message, sender: User }) => {
                const { message, sender } = data;
                const chatPartnerId = sender._id;

                setMessages((prev) => ({
                    ...prev,
                    [chatPartnerId]: [...(prev[chatPartnerId] || []), message],
                }));

                // Use ref to get current active chat and avoid stale closure
                const currentActiveChat = activeChatRef.current;
                const isNowActive = currentActiveChat === chatPartnerId;

                // Update contacts list: move sender to top and update lastMessage/unreadCount
                setContacts(prevContacts => {
                    const contactIndex = prevContacts.findIndex(c => c._id === chatPartnerId);

                    if (contactIndex > -1) {
                        const contact = prevContacts[contactIndex];
                        const updatedContact = {
                            ...contact,
                            lastMessage: message,
                            unreadCount: isNowActive ? 0 : (contact.unreadCount || 0) + 1
                        };

                        const newContacts = [...prevContacts];
                        newContacts.splice(contactIndex, 1);
                        newContacts.unshift(updatedContact);
                        return newContacts;
                    }

                    // If contact not in list, add it to the top
                    const newContact = {
                        ...sender,
                        lastMessage: message,
                        unreadCount: isNowActive ? 0 : 1
                    };
                    return [newContact, ...prevContacts];
                });

                // If active chat, emit mark_read
                if (isNowActive) {
                    newSocket.emit('mark_read', { senderId: chatPartnerId });
                }
            });

            newSocket.on('message_edited', (data: { messageId: string, newContent: string, recipientId: string, senderId: string }) => {
                const partnerId = data.senderId === user?._id?.toString() ? data.recipientId : data.senderId;
                setMessages((prev) => {
                    const list = prev[partnerId] || [];
                    const updatedList = list.map(m => m._id === data.messageId ? { ...m, content: data.newContent, isEdited: true } : m);
                    return { ...prev, [partnerId]: updatedList };
                });
            });

            newSocket.on('message_deleted', (data: { messageId: string, recipientId: string, senderId: string }) => {
                const partnerId = data.senderId === user?._id?.toString() ? data.recipientId : data.senderId;
                setMessages((prev) => {
                    const list = prev[partnerId] || [];
                    const updatedList = list.map(m => m._id === data.messageId ? { ...m, isDeleted: true, content: '', attachments: [] } : m);
                    return { ...prev, [partnerId]: updatedList };
                });
            });

            return () => {
                newSocket.disconnect();
            };
        }
    }, [token, user?._id]);

    const fetchContacts = (socketInstance: Socket) => {
        setIsContactsLoading(true);
        socketInstance.emit('get_contacts', (response: any) => {
            setIsContactsLoading(false);
            if (response.success) {
                setContacts(response.data);
            } else {
                console.error('Failed to fetch contacts:', response.error);
            }
        });
    };

    const sendMessage = (recipientId: string, content: string, attachments: any[] = [], replyTo?: ReplyTo) => {
        if (socket) {
            // Optimistic update
            const tempMessage: Message = {
                _id: Date.now().toString(),
                sender: user?._id || '',
                recipient: recipientId,
                content,
                read: false,
                createdAt: new Date().toISOString()
            };

            if (replyTo) tempMessage.replyTo = replyTo;

            setMessages((prev) => ({
                ...prev,
                [recipientId]: [...(prev[recipientId] || []), { ...tempMessage, attachments }]
            }));

            socket.emit('send_message', { recipientId, content, attachments, replyTo }, (response: any) => {
                if (response.success) {
                    // Update the last message with real data
                    setMessages((prev) => {
                        const list = prev[recipientId] || [];
                        const updatedList = list.map(m => m._id === tempMessage._id ? response.data : m);
                        return { ...prev, [recipientId]: updatedList };
                    });

                    // Update contacts list to move this recipient to top
                    setContacts(prevContacts => {
                        const contactIndex = prevContacts.findIndex(c => c._id === recipientId);
                        if (contactIndex > -1) {
                            const contact = prevContacts[contactIndex];
                            const updatedContact = { ...contact, lastMessage: response.data, lastMessageTime: response.data.createdAt, unreadCount: 0 };

                            const newContacts = [...prevContacts];
                            newContacts.splice(contactIndex, 1);
                            newContacts.unshift(updatedContact);
                            return newContacts;
                        }
                        return prevContacts;
                    });

                } else {
                    console.error('Failed to send message:', response.error);
                    // Remove optimistic message
                    setMessages((prev) => {
                        const list = prev[recipientId] || [];
                        return { ...prev, [recipientId]: list.filter(m => m._id !== tempMessage._id) };
                    });
                }
            });
        }
    };

    const editMessage = (messageId: string, recipientId: string, newContent: string) => {
        if (socket) {
            // Optimistic update
            setMessages((prev) => {
                const list = prev[recipientId] || [];
                const updatedList = list.map(m => m._id === messageId ? { ...m, content: newContent, isEdited: true } : m);
                return { ...prev, [recipientId]: updatedList };
            });

            socket.emit('edit_message', { messageId, newContent }, (response: any) => {
                if (!response?.success) {
                    console.error('Failed to edit message:', response?.error);
                }
            });
        }
    };

    const deleteMessage = (messageId: string, recipientId: string) => {
        if (socket) {
            // Optimistic update
            setMessages((prev) => {
                const list = prev[recipientId] || [];
                const updatedList = list.map(m => m._id === messageId ? { ...m, isDeleted: true, content: '', attachments: [] } : m);
                return { ...prev, [recipientId]: updatedList };
            });

            socket.emit('delete_message', { messageId }, (response: any) => {
                if (!response?.success) {
                    console.error('Failed to delete message:', response?.error);
                }
            });
        }
    };

    const markRead = (senderId: string) => {
        if (socket) {
            socket.emit('mark_read', { senderId });
            // Locally update
            setMessages((prev) => {
                const list = prev[senderId] || [];
                const updatedList = list.map(m => ({ ...m, read: true }));
                return { ...prev, [senderId]: updatedList };
            });
        }
    };

    const loadChatHistory = useCallback(async (userId: string) => {
        if (loadedChats.current.has(userId)) return;

        try {
            const response = await api.get(`/chat/history/${userId}`);
            if (response.data.success) {
                setMessages((prev) => ({
                    ...prev,
                    [userId]: response.data.data
                }));
                loadedChats.current.add(userId);
            }
        } catch (error) {
            console.error('Failed to load chat history:', error);
        }
    }, [loadedChats]);

    const setActiveChat = useCallback((userId: string | null) => {
        setActiveChatState(userId);
        if (userId) {
            loadChatHistory(userId);
            markRead(userId);
            // Reset unread count locally
            setContacts(prev => prev.map(c => c._id === userId ? { ...c, unreadCount: 0 } : c));
        }
    }, [loadChatHistory, markRead]);

    // Memoize context value to prevent unnecessary re-renders
    const contextValue = useMemo(() => ({
        socket,
        onlineUsers,
        contacts: sortedContacts,
        pinnedChats,
        togglePin,
        messages,
        activeChat,
        setActiveChat,
        sendMessage,
        editMessage,
        deleteMessage,
        markRead,
        isContactsLoading,
        loadChatHistory
    }), [
        socket,
        onlineUsers,
        sortedContacts,
        pinnedChats,
        togglePin,
        messages,
        activeChat,
        setActiveChat,
        sendMessage,
        editMessage,
        deleteMessage,
        markRead,
        isContactsLoading,
        loadChatHistory
    ]);

    return (
        <ChatContext.Provider value={contextValue}>
            {children}
        </ChatContext.Provider>
    );
};

export const useChat = () => {
    const context = useContext(ChatContext);
    if (context === undefined) {
        throw new Error('useChat must be used within a ChatProvider');
    }
    return context;
};
