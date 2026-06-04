"use client"

import * as React from "react"
import type {
    IAgoraRTCClient,
    ICameraVideoTrack,
    IMicrophoneAudioTrack
} from "agora-rtc-sdk-ng"
import { useChat } from "@/context/ChatContext"
import { useAppSelector } from "@/store/hooks"
import api from "@/lib/axios"
import {
    Mic,
    MicOff,
    Video,
    VideoOff,
    Users,
    MessageSquare,
    Send,
    XOctagon,
    Trash2,
    Pencil,
    Check,
    X
} from "lucide-react"
import { LoadingSpinner } from "@/components/shared"

interface Comment {
    id: string
    tempId?: string
    sender: {
        _id: string
        username: string
        displayName: string
        role?: string
    }
    content: string
    timestamp: string
}

interface AgoraLivePlayerProps {
    appId: string
    token: string
    channel: string
    userId: string
    displayName: string
    isTeacher?: boolean
    userRole?: string
    sessionId?: string // MongoDB Session ID
}

export default function AgoraLivePlayer({
    appId,
    token,
    channel,
    userId,
    displayName,
    isTeacher = false,
    userRole,
    sessionId
}: AgoraLivePlayerProps) {
    const { socket } = useChat()
    const { user: currentUser } = useAppSelector((state) => state.auth)
    const currentUserId = currentUser?._id || ''
    const clientRef = React.useRef<IAgoraRTCClient | null>(null)
    const localVideoTrackRef = React.useRef<ICameraVideoTrack | null>(null)
    const localAudioTrackRef = React.useRef<IMicrophoneAudioTrack | null>(null)

    const [remoteUsers, setRemoteUsers] = React.useState<any[]>([])
    const [isJoined, setIsJoined] = React.useState(false)
    const [isMuted, setIsMuted] = React.useState(!isTeacher)
    const [isCameraOff, setIsCameraOff] = React.useState(!isTeacher)
    const [participantCount, setParticipantCount] = React.useState(0)

    // Chat State
    const [comments, setComments] = React.useState<Comment[]>([])
    const [commentInput, setCommentInput] = React.useState("")
    const [editingCommentId, setEditingCommentId] = React.useState<string | null>(null)
    const [editContent, setEditContent] = React.useState("")
    const scrollRef = React.useRef<HTMLDivElement>(null)

    const containerRef = React.useRef<HTMLDivElement>(null)
    const localPlayerRef = React.useRef<HTMLDivElement>(null)

    // Socket listeners for chat and viewer count
    React.useEffect(() => {
        if (!socket || !sessionId) return;

        socket.emit('join_live_session', { sessionId });

        const handleLiveComment = (comment: Comment) => {
            setComments(prev => {
                // Remove the optimistic version of this comment
                // We check for matching content and displayName if tempId matches or if it's a 'me' placeholder
                const filtered = prev.filter(c => {
                    const isOptimistic = c.id.startsWith('temp-');
                    if (!isOptimistic) return true;

                    const matchesTempId = comment.tempId && c.tempId === comment.tempId;
                    const matchesContent = c.sender.displayName === comment.sender.displayName && c.content === comment.content;

                    return !(matchesTempId || matchesContent);
                });

                // Prevent real duplicates by ID
                if (filtered.some(c => c.id === comment.id)) return filtered;

                return [...filtered, comment];
            });
        };

        const handleViewerCount = (data: { sessionId: string, count: number }) => {
            if (data.sessionId === sessionId) {
                setParticipantCount(data.count);
            }
        };

        const handleCommentDeleted = (data: { commentId: string }) => {
            setComments(prev => prev.filter(c => c.id !== data.commentId));
        };

        const handleCommentEdited = (data: { commentId: string, newContent: string }) => {
            setComments(prev => prev.map(c =>
                c.id === data.commentId ? { ...c, content: data.newContent } : c
            ));
        };

        socket.on('live_comment', handleLiveComment);
        socket.on('viewer_count_update', handleViewerCount);
        socket.on('live_comment_deleted', handleCommentDeleted);
        socket.on('live_comment_edited', handleCommentEdited);

        return () => {
            socket.emit('leave_live_session', { sessionId });
            socket.off('live_comment', handleLiveComment);
            socket.off('viewer_count_update', handleViewerCount);
            socket.off('live_comment_deleted', handleCommentDeleted);
            socket.off('live_comment_edited', handleCommentEdited);
        };
    }, [socket, sessionId]);

    // Auto-scroll chat
    React.useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [comments]);

    React.useEffect(() => {
        let client: IAgoraRTCClient
        let mounted = true

        const init = async () => {
            const AgoraRTC = (await import("agora-rtc-sdk-ng")).default
            client = AgoraRTC.createClient({ mode: "live", codec: "vp8" })
            client.setClientRole(isTeacher ? "host" : "audience")
            clientRef.current = client

            // Event Listeners
            client.on("user-published", async (user, mediaType) => {
                if (!mounted) return
                await client.subscribe(user, mediaType)
                if (mediaType === "video") {
                    setRemoteUsers((prev) => [...prev.filter(u => u.uid !== user.uid), user])
                }
                if (mediaType === "audio") {
                    user.audioTrack?.play()
                }
            })

            client.on("user-unpublished", (user) => {
                if (!mounted) return
                setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid))
            })

            client.on("connection-state-change", (curState) => {
                if (!mounted) return
                if (curState === "CONNECTED") setIsJoined(true)
            })

            try {
                if (!appId || !token || !channel) {
                    console.warn("Agora credentials missing")
                    return
                }

                // Use 0 as UID to match backend token generation
                // When we pass 0, Agora assigns a UID, but since we generated token for 0, it works as a wildcard/default
                const finalUid = 0;
                await client.join(appId, channel, token, finalUid)

                if (isTeacher && mounted) {
                    const audioTrack = await AgoraRTC.createMicrophoneAudioTrack()
                    const videoTrack = await AgoraRTC.createCameraVideoTrack()

                    if (!mounted) {
                        audioTrack.close()
                        videoTrack.close()
                        return
                    }

                    localAudioTrackRef.current = audioTrack
                    localVideoTrackRef.current = videoTrack

                    if (localPlayerRef.current) {
                        videoTrack.play(localPlayerRef.current)
                    }

                    await client.publish([audioTrack, videoTrack])

                    if (isMuted) audioTrack.setEnabled(false)
                    if (isCameraOff) videoTrack.setEnabled(false)
                }

            } catch (error) {
                console.error("Agora join failed:", error)
            }
        }

        init()

        return () => {
            mounted = false
            const cleanup = async () => {
                if (clientRef.current) {
                    try {
                        // Unpublish tracks before leaving to avoid WS_ABORT errors
                        const tracks = [localAudioTrackRef.current, localVideoTrackRef.current].filter(Boolean) as (ICameraVideoTrack | IMicrophoneAudioTrack)[]
                        if (tracks.length > 0) {
                            await clientRef.current.unpublish(tracks)
                        }
                        await clientRef.current.leave()
                    } catch (e: any) {
                        // Suppress WS_ABORT errors during cleanup - these are expected
                        if (!e?.code?.includes?.('WS_ABORT') && !e?.message?.includes?.('WS_ABORT')) {
                            console.error("Error leaving channel:", e)
                        }
                    }
                }
                // Close tracks AFTER leaving the channel
                localAudioTrackRef.current?.close()
                localVideoTrackRef.current?.close()
            }
            cleanup()
        }
    }, [appId, token, channel, isTeacher])

    // Update participant count based on remote users
    React.useEffect(() => {
        setParticipantCount(remoteUsers.length + (isJoined ? 1 : 0))
    }, [remoteUsers, isJoined])

    const toggleMute = async () => {
        if (localAudioTrackRef.current) {
            const newState = !isMuted
            await localAudioTrackRef.current.setEnabled(!newState)
            setIsMuted(newState)
        }
    }

    const toggleCamera = async () => {
        if (localVideoTrackRef.current) {
            const newState = !isCameraOff
            await localVideoTrackRef.current.setEnabled(!newState)
            setIsCameraOff(newState)
        }
    }

    const handleSendComment = () => {
        if (socket && sessionId && commentInput.trim()) {
            const content = commentInput.trim();
            const tempId = `temp-${Date.now()}`;

            // Optimistic update
            const optimisticComment: Comment = {
                id: tempId,
                tempId: tempId,
                sender: {
                    _id: currentUserId,
                    username: currentUser?.username || "me",
                    displayName: displayName,
                    role: userRole || (isTeacher ? 'teacher' : 'student')
                },
                content,
                timestamp: new Date().toISOString()
            };

            setComments(prev => [...prev, optimisticComment]);

            socket.emit('send_live_comment', {
                sessionId,
                content,
                tempId
            });
            setCommentInput("");
        }
    }

    const handleDeleteComment = (commentId: string) => {
        if (!socket || !sessionId) return;
        // Always send the current user's real ID so the server can verify ownership
        socket.emit('delete_live_comment', { sessionId, commentId, commentSenderId: currentUserId });
    }

    const handleEditComment = (commentId: string) => {
        if (!socket || !sessionId || !editContent.trim()) return;
        // Always send the current user's real ID so the server can verify ownership
        socket.emit('edit_live_comment', { sessionId, commentId, commentSenderId: currentUserId, newContent: editContent });
        setEditingCommentId(null);
        setEditContent("");
    }

    return (
        <div className="relative w-full h-[600px] bg-black rounded-3xl overflow-hidden shadow-2xl border-4 border-primary/20 flex flex-col">
            {/* Header Overlay for Stats */}
            <div className="absolute top-4 right-4 z-20 flex gap-2">
                <div className="bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-lg animate-pulse">
                    <span className="w-2 h-2 bg-white rounded-full"></span>
                    LIVE
                </div>
                <div className="bg-black/50 backdrop-blur-md text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border border-white/20">
                    <Users size={14} />
                    {participantCount}
                </div>
            </div>

            <div className="flex-1 relative overflow-hidden bg-slate-900">
                {!isJoined && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-black/60 backdrop-blur-sm">
                        <LoadingSpinner />
                        <p className="mt-4 text-sm text-white animate-pulse">Establishing Connection...</p>
                    </div>
                )}

                {/* Local Player (Teacher) */}
                {isTeacher && (
                    <div ref={localPlayerRef} className="w-full h-full" />
                )}

                {/* Remote Players (Students see Teacher) */}
                {!isTeacher && remoteUsers.length > 0 && (
                    <div className="w-full h-full">
                        {remoteUsers.map((user) => (
                            <RemotePlayer key={user.uid} user={user} />
                        ))}
                    </div>
                )}

                {!isTeacher && remoteUsers.length === 0 && isJoined && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4 animate-bounce">
                            <VideoOff size={40} className="text-primary" />
                        </div>
                        <p className="text-white font-medium">Waiting for the teacher to start...</p>
                    </div>
                )}
            </div>

            {isTeacher && (
                <div className="p-4 bg-muted/10 backdrop-blur-md border-t border-white/10 flex justify-center items-center gap-6">
                    <button
                        onClick={toggleMute}
                        title={isMuted ? "Unmute" : "Mute"}
                        className={`p-3 rounded-full transition-all ${isMuted ? 'bg-red-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
                    >
                        {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
                    </button>
                    <button
                        onClick={toggleCamera}
                        title={isCameraOff ? "Turn Camera On" : "Turn Camera Off"}
                        className={`p-3 rounded-full transition-all ${isCameraOff ? 'bg-red-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
                    >
                        {isCameraOff ? <VideoOff size={20} /> : <Video size={20} />}
                    </button>

                    <div className="w-px h-8 bg-white/10 mx-2" />

                    <button
                        onClick={async () => {
                            if (confirm("هل أنت متأكد من إنهاء البث؟")) {
                                try {
                                    await api.patch(`/live/${sessionId}/end`);
                                } catch (error) {
                                    console.error("Failed to end session:", error);
                                }
                            }
                        }}
                        className="flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-full font-bold transition-all shadow-lg hover:shadow-red-900/40"
                    >
                        <XOctagon size={20} />
                        إنهاء البث
                    </button>
                </div>
            )}

            {/* Chat Overlay */}
            <div className="absolute bottom-4 right-4 w-72 h-64 z-20 flex flex-col bg-black/60 backdrop-blur-md rounded-2xl border border-white/20 shadow-2xl overflow-hidden transition-all">
                <div className="p-3 border-b border-white/10 bg-white/5 flex items-center gap-2">
                    <MessageSquare size={16} className="text-primary" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">Live Chat</span>
                </div>

                {/* Messages List */}
                <div
                    ref={scrollRef}
                    className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-none"
                >
                    {comments.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-muted-foreground text-[10px] italic">
                            No messages yet. Be the first to say hello!
                        </div>
                    ) : (
                        comments.map((comment) => {
                            const isMyComment = comment.sender._id === currentUserId;
                            const canDelete = isMyComment || isTeacher;
                            const canEdit = isMyComment;
                            const isEditing = editingCommentId === comment.id;

                            return (
                                <div key={comment.id} className="group">
                                    <div className="flex items-center gap-1.5 mb-1">
                                        <p className="text-[10px] text-gray-400 font-medium whitespace-nowrap overflow-hidden text-ellipsis">
                                            {comment.sender.displayName}
                                        </p>
                                        {['teacher', 'admin', 'super_admin'].includes(comment.sender.role || '') && (
                                            <span className="text-[8px] px-1.5 py-0.5 bg-primary/20 text-primary-foreground rounded-md font-bold uppercase tracking-tighter scale-90 origin-left">
                                                Staff
                                            </span>
                                        )}
                                        {/* Action buttons on hover */}
                                        <div className="ml-auto flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {canEdit && !isEditing && (
                                                <button
                                                    onClick={() => { setEditingCommentId(comment.id); setEditContent(comment.content); }}
                                                    className="p-0.5 text-gray-400 hover:text-blue-400 transition-colors"
                                                    title="Edit"
                                                >
                                                    <Pencil size={10} />
                                                </button>
                                            )}
                                            {canDelete && (
                                                <button
                                                    onClick={() => handleDeleteComment(comment.id)}
                                                    className="p-0.5 text-gray-400 hover:text-red-400 transition-colors"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={10} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    {isEditing ? (
                                        <div className="flex items-center gap-1">
                                            <input
                                                type="text"
                                                value={editContent}
                                                onChange={(e) => setEditContent(e.target.value)}
                                                onKeyPress={(e) => e.key === 'Enter' && handleEditComment(comment.id)}
                                                className="flex-1 bg-white/10 border border-blue-500/50 rounded-lg p-1.5 text-white text-xs outline-none"
                                                autoFocus
                                            />
                                            <button onClick={() => handleEditComment(comment.id)} className="p-1 text-green-400 hover:text-green-300"><Check size={12} /></button>
                                            <button onClick={() => { setEditingCommentId(null); setEditContent(""); }} className="p-1 text-red-400 hover:text-red-300"><X size={12} /></button>
                                        </div>
                                    ) : (
                                        <div className="bg-white/10 rounded-lg rounded-tl-none p-2 text-white text-xs break-words">
                                            {comment.content}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Input Area */}
                <div className="p-2 bg-white/5 border-t border-white/10">
                    <div className="relative flex items-center gap-2">
                        <input
                            type="text"
                            value={commentInput}
                            onChange={(e) => setCommentInput(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSendComment()}
                            placeholder="Type a message..."
                            className="w-full bg-white/10 border-0 rounded-full py-2 px-4 text-xs text-white placeholder:text-muted-foreground focus:ring-1 focus:ring-primary outline-none transition-all"
                        />
                        <button
                            onClick={handleSendComment}
                            disabled={!commentInput.trim()}
                            className="p-2 bg-primary text-white rounded-full hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <Send size={14} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

function RemotePlayer({ user }: { user: any }) {
    const videoRef = React.useRef<HTMLDivElement>(null)

    React.useEffect(() => {
        if (videoRef.current && user.videoTrack) {
            user.videoTrack.play(videoRef.current)
        }
    }, [user.videoTrack])

    return <div ref={videoRef} className="w-full h-full" />
}
