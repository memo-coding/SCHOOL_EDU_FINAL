"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FileText, Calendar, Trash2, Users, Clock, Paperclip, ExternalLink, Pencil, Archive, CheckCircle } from "lucide-react"
import { format, formatDistanceToNow } from "date-fns"
import { useAppSelector } from "@/store/hooks"

interface HomeworkCardProps {
    homework: {
        _id: string
        title: string
        description: string
        class_id: { class_name: string; grade: number }
        subject_id: { subject_name: string }
        due_date: string
        max_points: number
        attachments: Array<{ original_name: string; file_path: string }>
        is_past_due: boolean
        allow_late_submission: boolean
        my_submission?: {
            status: string
            grade?: number
        }
        submission_count?: number
        graded_count?: number
        type?: 'assignment' | 'quiz'
    }
    statusBadge: React.ReactNode
    isTeacher: boolean
    onDelete?: () => void
    onViewSubmissions?: () => void
    onEdit?: () => void
    onArchive?: () => void
    onSubmit?: () => void
}

export function HomeworkCard({
    homework,
    statusBadge,
    isTeacher,
    onDelete,
    onViewSubmissions,
    onEdit,
    onArchive,
    onSubmit
}: HomeworkCardProps) {
    const { token } = useAppSelector((state) => state.auth)
    const dueDate = new Date(homework.due_date)
    const isPastDue = homework.is_past_due
    const hasSubmitted = !!homework.my_submission

    return (
        <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-card to-card/80">
            <CardContent className="p-0">
                {/* Header */}
                <div className="p-4 pb-3 border-b border-border/50">
                    <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isPastDue
                                ? 'bg-destructive/10 text-destructive'
                                : 'bg-primary/10 text-primary'
                                }`}>
                                {homework.type === 'quiz' ? <CheckCircle className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                            </div>
                            <div className="min-w-0">
                                <h3 className="font-semibold truncate flex items-center gap-2">
                                    {homework.title}
                                    {homework.type === 'quiz' && (
                                        <Badge variant="outline" className="text-[10px] h-4 px-1 bg-primary/5 border-primary/20 text-primary">
                                            Quiz
                                        </Badge>
                                    )}
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    {homework.subject_id?.subject_name} • {homework.class_id?.class_name}
                                </p>
                            </div>
                        </div>
                        {statusBadge}
                    </div>
                </div>

                {/* Body */}
                <div className="p-4 space-y-3">
                    {homework.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                            {homework.description}
                        </p>
                    )}

                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span className={isPastDue ? 'text-destructive font-medium' : ''}>
                                {isPastDue ? 'Was due ' : 'Due '}
                                {formatDistanceToNow(dueDate, { addSuffix: true })}
                            </span>
                        </div>
                        <div className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{homework.max_points} pts</span>
                        </div>
                    </div>

                    {homework.attachments && homework.attachments.length > 0 && (
                        <div className="space-y-2">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Paperclip className="w-3.5 h-3.5" />
                                <span>{homework.attachments.length} attachment{homework.attachments.length > 1 ? 's' : ''}:</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {homework.attachments.map((file, i) => (
                                    <div key={i} className="flex items-center gap-1 bg-muted/50 rounded-md px-2 py-1 text-[10px]">
                                        <span className="truncate max-w-[100px]" title={file.original_name}>{file.original_name}</span>
                                        <div className="flex gap-1 border-l border-border/50 ml-1 pl-1">
                                            <a
                                                href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/view/${file.file_path.replace(/^\/uploads\//, '')}?token=${token}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="hover:text-primary"
                                            >
                                                View
                                            </a>
                                            <span className="text-muted-foreground/30">|</span>
                                            <a
                                                href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/${file.file_path.replace(/^\/uploads\//, '')}?token=${token}`}
                                                download
                                                className="hover:text-primary"
                                            >
                                                Get
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {isTeacher && homework.submission_count !== undefined && (
                        <div className="flex items-center gap-1 text-xs">
                            <Users className="w-3.5 h-3.5" />
                            <span>{homework.graded_count}/{homework.submission_count} graded</span>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 pt-0 flex items-center gap-2">
                    {isTeacher ? (
                        <>
                            <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                onClick={onViewSubmissions}
                            >
                                <Users className="w-4 h-4 mr-2" />
                                Submissions
                            </Button>
                            <div className="flex gap-1">
                                {onEdit && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-9 w-9 text-muted-foreground hover:text-primary hover:bg-primary/10"
                                        onClick={onEdit}
                                        title="Edit Homework"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </Button>
                                )}
                                {onArchive && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-9 w-9 text-muted-foreground hover:text-orange-500 hover:bg-orange-500/10"
                                        onClick={onArchive}
                                        title="Archive Homework"
                                    >
                                        <Archive className="w-4 h-4" />
                                    </Button>
                                )}
                                {onDelete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-9 w-9 text-destructive hover:text-destructive hover:bg-destructive/10"
                                        onClick={onDelete}
                                        title="Delete Homework"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            {hasSubmitted ? (
                                homework.my_submission?.status === 'graded' ? (
                                    <div className="flex-1 px-4 py-2 rounded-lg bg-green-500/10 border border-green-500/30 text-green-600 font-bold text-center text-sm shadow-inner">
                                        Score: {homework.my_submission?.grade ?? '??'}/{homework.max_points}
                                    </div>
                                ) : (
                                    <Button variant="outline" size="sm" className="flex-1" disabled>
                                        Submitted
                                    </Button>
                                )
                            ) : isPastDue && !homework.allow_late_submission ? (
                                <Button variant="secondary" size="sm" className="flex-1" disabled>
                                    Deadline Passed
                                </Button>
                            ) : (
                                <Button
                                    size="sm"
                                    className="flex-1"
                                    onClick={onSubmit}
                                >
                                    {isPastDue ? 'Submit Late' : 'Submit'}
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
;