"use client"

import { useState, useEffect, useCallback } from "react"
import { useAppSelector } from "@/store/hooks"
import api from "@/lib/axios"
import {
    MessageSquare, Send, Reply, Trash2, Pin, CheckCircle, XCircle,
    MoreHorizontal, User, CornerDownRight, Clock, AlertCircle, Edit2
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"

interface CommentUser {
    _id: string
    personal_info: { first_name: string; last_name: string }
    role: string
    avatar: string
}

interface Comment {
    _id: string
    content: string
    author: CommentUser
    user_id: string
    parent_id: string | null
    status: 'pending' | 'approved' | 'rejected'
    is_pinned: boolean
    createdAt: string
    replies: Comment[]
}

interface VideoCommentSectionProps {
    courseId: string
    materialId: string
}

interface CommentItemProps {
    comment: Comment
    isReply?: boolean
    currentUser: any
    isTeacher: boolean
    editingId: string | null
    replyingTo: string | null
    editContent: string
    replyContent: string
    isSubmitting: boolean
    onPin: (commentId: string) => void
    onModerate: (commentId: string, status: 'approved' | 'rejected') => void
    onDelete: (commentId: string) => void
    onEditStart: (commentId: string, content: string) => void
    onEditCancel: () => void
    onEditSubmit: (e: React.FormEvent, commentId: string) => void
    onEditContentChange: (content: string) => void
    onReplyToggle: (commentId: string) => void
    onReplyCancel: () => void
    onReplySubmit: (e: React.FormEvent, parentId: string) => void
    onReplyContentChange: (content: string) => void
}

const CommentItem = ({
    comment,
    isReply = false,
    currentUser,
    isTeacher,
    editingId,
    replyingTo,
    editContent,
    replyContent,
    isSubmitting,
    onPin,
    onModerate,
    onDelete,
    onEditStart,
    onEditCancel,
    onEditSubmit,
    onEditContentChange,
    onReplyToggle,
    onReplyCancel,
    onReplySubmit,
    onReplyContentChange
}: CommentItemProps) => (
    <div className={`flex gap-4 p-4 rounded-xl transition-all ${comment.is_pinned ? 'bg-primary/5 border border-primary/10' : 'hover:bg-muted/30'
        }`}>
        <Avatar className="w-10 h-10 shrink-0 shadow-sm border border-border/50">
            {comment.author.avatar && (
                <AvatarImage
                    src={comment.author.avatar.startsWith('http') ? comment.author.avatar : comment.author.avatar}
                    alt={`${comment.author.personal_info.first_name} ${comment.author.personal_info.last_name}`}
                    className="object-cover"
                />
            )}
            <AvatarFallback className={['teacher', 'admin', 'super_admin'].includes(comment.author.role) ? 'bg-primary/10 text-primary' : ''}>
                {comment.author.personal_info.first_name[0]}{comment.author.personal_info.last_name[0]}
            </AvatarFallback>
        </Avatar>
        <div className="flex-1 space-y-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">
                        {comment.author.personal_info.first_name} {comment.author.personal_info.last_name}
                    </span>
                    {['teacher', 'admin', 'super_admin'].includes(comment.author.role) && (
                        <Badge variant="outline" className="text-[10px] py-0 h-4 bg-primary/5 text-primary border-primary/20 capitalize">
                            {comment.author.role.replace('_', ' ')}
                        </Badge>
                    )}
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                    </span>
                    {comment.is_pinned && (
                        <Badge variant="secondary" className="text-[10px] py-0 h-4 gap-1">
                            <Pin className="w-3 h-3" /> Pinned
                        </Badge>
                    )}
                    {isTeacher && comment.status === 'pending' && (
                        <Badge variant="outline" className="text-[10px] py-0 h-4 bg-yellow-500/10 text-yellow-600 border-yellow-500/20 gap-1">
                            <AlertCircle className="w-3 h-3" /> Pending
                        </Badge>
                    )}
                </div>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                            <MoreHorizontal className="w-4 h-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                        {!isReply && isTeacher && (
                            <DropdownMenuItem onClick={() => onPin(comment._id)}>
                                <Pin className="w-4 h-4 mr-2" />
                                {comment.is_pinned ? 'Unpin' : 'Pin Comment'}
                            </DropdownMenuItem>
                        )}
                        {isTeacher && comment.status === 'pending' && (
                            <>
                                <DropdownMenuItem onClick={() => onModerate(comment._id, 'approved')}>
                                    <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
                                    Approve
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => onModerate(comment._id, 'rejected')}>
                                    <XCircle className="w-4 h-4 mr-2 text-red-500" />
                                    Reject
                                </DropdownMenuItem>
                            </>
                        )}
                        {currentUser?._id === comment.author._id && (
                            <DropdownMenuItem onClick={() => onEditStart(comment._id, comment.content)}>
                                <Edit2 className="w-4 h-4 mr-2" />
                                Edit
                            </DropdownMenuItem>
                        )}
                        {(isTeacher || currentUser?._id === comment.author._id) && (
                            <DropdownMenuItem
                                className="text-red-500 focus:text-red-500"
                                onClick={() => onDelete(comment._id)}
                            >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete
                            </DropdownMenuItem>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {editingId === comment._id ? (
                <form onSubmit={(e) => onEditSubmit(e, comment._id)} className="space-y-3 pt-2">
                    <Textarea
                        placeholder="Edit your comment..."
                        value={editContent}
                        onChange={(e) => onEditContentChange(e.target.value)}
                        className="min-h-[80px] text-sm bg-muted/20 focus-visible:ring-primary/30"
                        autoFocus
                    />
                    <div className="flex gap-2 justify-end">
                        <Button type="button" variant="ghost" size="sm" onClick={onEditCancel}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={isSubmitting || !editContent.trim()} className="gap-1.5">
                            <Send className="w-3.5 h-3.5" />
                            Save
                        </Button>
                    </div>
                </form>
            ) : (
                <p className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                    {comment.content}
                </p>
            )}

            <div className="flex items-center gap-4 pt-1">
                {!isReply && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs gap-1.5 px-2 hover:bg-primary/5 hover:text-primary transition-colors"
                        onClick={() => onReplyToggle(comment._id)}
                    >
                        <Reply className="w-3.5 h-3.5" />
                        Reply
                    </Button>
                )}
            </div>

            {/* Reply Input */}
            {replyingTo === comment._id && (
                <form onSubmit={(e) => onReplySubmit(e, comment._id)} className="space-y-3 pt-3">
                    <Textarea
                        placeholder="Write a reply..."
                        value={replyContent}
                        onChange={(e) => onReplyContentChange(e.target.value)}
                        className="min-h-[80px] text-sm bg-muted/20 focus-visible:ring-primary/30"
                        autoFocus
                    />
                    <div className="flex gap-2 justify-end">
                        <Button type="button" variant="ghost" size="sm" onClick={onReplyCancel}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={isSubmitting || !replyContent.trim()} className="gap-1.5">
                            <Send className="w-3.5 h-3.5" />
                            Post Reply
                        </Button>
                    </div>
                </form>
            )}

            {/* Nested Replies */}
            {comment.replies && comment.replies.length > 0 && (
                <div className="space-y-4 mt-4 border-l-2 border-muted pl-4">
                    {comment.replies.map(reply => (
                        <CommentItem
                            key={reply._id}
                            comment={reply}
                            isReply
                            currentUser={currentUser}
                            isTeacher={isTeacher}
                            editingId={editingId}
                            replyingTo={replyingTo}
                            editContent={editContent}
                            replyContent={replyContent}
                            isSubmitting={isSubmitting}
                            onPin={onPin}
                            onModerate={onModerate}
                            onDelete={onDelete}
                            onEditStart={onEditStart}
                            onEditCancel={onEditCancel}
                            onEditSubmit={onEditSubmit}
                            onEditContentChange={onEditContentChange}
                            onReplyToggle={onReplyToggle}
                            onReplyCancel={onReplyCancel}
                            onReplySubmit={onReplySubmit}
                            onReplyContentChange={onReplyContentChange}
                        />
                    ))}
                </div>
            )}
        </div>
    </div>
)

export function VideoCommentSection({ courseId, materialId }: VideoCommentSectionProps) {
    const { user } = useAppSelector((state) => state.auth)
    const [comments, setComments] = useState<Comment[]>([])
    const [newComment, setNewComment] = useState("")
    const [replyingTo, setReplyingTo] = useState<string | null>(null)
    const [replyContent, setReplyContent] = useState("")
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editContent, setEditContent] = useState("")
    const [isLoading, setIsLoading] = useState(true)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const isTeacher = ['teacher', 'admin', 'super_admin'].includes(user?.role || '')

    const fetchComments = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get(`/courses/${courseId}/materials/${materialId}/comments`)
            if (res.data.success) {
                setComments(res.data.data)
            }
        } catch (error) {
            console.error("Failed to fetch comments", error)
        } finally {
            setIsLoading(false)
        }
    }, [courseId, materialId])

    useEffect(() => {
        fetchComments()
    }, [fetchComments])

    const handleSubmit = async (e: React.FormEvent, parentId: string | null = null) => {
        e.preventDefault()
        const content = parentId ? replyContent : newComment
        if (!content.trim()) return

        try {
            setIsSubmitting(true)
            const res = await api.post(`/courses/${courseId}/materials/${materialId}/comments`, {
                content,
                parent_id: parentId
            })

            if (res.data.success) {
                toast.success(res.data.message)
                if (parentId) {
                    setReplyingTo(null)
                    setReplyContent("")
                } else {
                    setNewComment("")
                }
                fetchComments()
            }
        } catch (error) {
            toast.error("Failed to post comment")
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDelete = async (commentId: string) => {
        if (!confirm("Are you sure you want to delete this comment?")) return
        try {
            await api.delete(`/comments/${commentId}`)
            toast.success("Comment deleted")
            fetchComments()
        } catch (error) {
            toast.error("Failed to delete comment")
        }
    }

    const handleEditStart = (commentId: string, content: string) => {
        setEditingId(commentId)
        setEditContent(content)
        setReplyingTo(null)
    }

    const handleEditSubmit = async (e: React.FormEvent, commentId: string) => {
        e.preventDefault()
        if (!editContent.trim()) return

        try {
            setIsSubmitting(true)
            const res = await api.put(`/comments/${commentId}`, {
                content: editContent
            })

            if (res.data.success) {
                toast.success("Comment updated")
                setEditingId(null)
                setEditContent("")
                fetchComments()
            }
        } catch (error) {
            toast.error("Failed to update comment")
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleModerate = async (commentId: string, status: 'approved' | 'rejected') => {
        try {
            await api.put(`/comments/${commentId}/moderate`, { status })
            toast.success(`Comment ${status}`)
            fetchComments()
        } catch (error) {
            toast.error("Failed to moderate comment")
        }
    }

    const handlePin = async (commentId: string) => {
        try {
            await api.put(`/comments/${commentId}/pin`)
            fetchComments()
        } catch (error) {
            toast.error("Failed to toggle pin")
        }
    }


    return (
        <div className="space-y-8 mt-12 pb-20">
            <div className="flex items-center justify-between border-b pb-4">
                <div className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-primary" />
                    <h3 className="text-xl font-bold">Comments</h3>
                    <Badge variant="secondary" className="ml-2 bg-primary/5 text-primary hover:bg-primary/5 border-primary/10">
                        {comments.reduce((acc, curr) => acc + 1 + (curr.replies?.length || 0), 0)}
                    </Badge>
                </div>
            </div>

            {/* Comment Input */}
            <form onSubmit={(e) => handleSubmit(e)} className="space-y-4 bg-muted/20 p-6 rounded-2xl border border-border/50 shadow-sm">
                <div className="flex gap-4">
                    <Avatar className="w-10 h-10 shrink-0 border-2 border-background shadow-sm">
                        {user?.avatar && (
                            <AvatarImage
                                src={user.avatar.startsWith('http') ? user.avatar : user.avatar}
                                alt={`${user?.personal_info?.first_name ?? ''} ${user?.personal_info?.last_name ?? ''}`}
                                className="object-cover"
                            />
                        )}
                        <AvatarFallback className="bg-primary/10 text-primary font-bold">
                            {user?.personal_info?.first_name?.[0] || 'U'}
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-4">
                        <Textarea
                            placeholder="Share your thoughts or ask a question..."
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            className="min-h-[100px] bg-background border-border/50 focus-visible:ring-primary/20 text-base"
                        />
                        <div className="flex justify-end">
                            <Button type="submit" disabled={isSubmitting || !newComment.trim()} className="gap-2 px-6 shadow-md shadow-primary/20">
                                <Send className="w-4 h-4" />
                                {isSubmitting ? "Posting..." : "Post Comment"}
                            </Button>
                        </div>
                    </div>
                </div>
            </form>

            {/* Comments List */}
            <div className="space-y-6">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-12 text-muted-foreground gap-4">
                        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                        <p className="text-sm font-medium">Loading conversation...</p>
                    </div>
                ) : comments.length === 0 ? (
                    <div className="text-center py-16 bg-muted/10 rounded-3xl border-2 border-dashed border-border/50">
                        <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                        <h4 className="font-semibold text-lg mb-1">No comments yet</h4>
                        <p className="text-muted-foreground text-sm">Be the first to share your thoughts!</p>
                    </div>
                ) : (
                    <div className="grid gap-6">
                        {comments.map(comment => (
                            <CommentItem
                                key={comment._id}
                                comment={comment}
                                currentUser={user}
                                isTeacher={isTeacher}
                                editingId={editingId}
                                replyingTo={replyingTo}
                                editContent={editContent}
                                replyContent={replyContent}
                                isSubmitting={isSubmitting}
                                onPin={handlePin}
                                onModerate={handleModerate}
                                onDelete={handleDelete}
                                onEditStart={handleEditStart}
                                onEditCancel={() => setEditingId(null)}
                                onEditSubmit={handleEditSubmit}
                                onEditContentChange={setEditContent}
                                onReplyToggle={(id) => setReplyingTo(replyingTo === id ? null : id)}
                                onReplyCancel={() => setReplyingTo(null)}
                                onReplySubmit={handleSubmit}
                                onReplyContentChange={setReplyContent}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
