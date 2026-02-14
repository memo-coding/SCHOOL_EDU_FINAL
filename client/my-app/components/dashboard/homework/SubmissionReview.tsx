"use client"

import { useState, useEffect, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { User, FileText, Clock, CheckCircle, AlertCircle, Download, MessageSquare, ExternalLink } from "lucide-react"
import { format, formatDistanceToNow } from "date-fns"
import api from "@/lib/axios"
import { toast } from "sonner"
import { LoadingSpinner, EmptyState } from "@/components/shared"
import { useAppSelector } from "@/store/hooks"
import { cn } from "@/lib/utils"

interface Submission {
    _id: string
    student_id: {
        _id: string
        user_id: {
            personal_info: { first_name: string; last_name: string }
            email: string
        }
    }
    files: Array<{ original_name: string; file_path: string; file_size: number }>
    comment?: string
    submitted_at: string
    grade?: number
    feedback?: string
    status: 'pending' | 'graded' | 'late' | 'resubmitted'
    quiz_answers?: Array<{ question_id: string; selected_option: number }>
}

interface SubmissionReviewProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    homeworkId: string
    maxPoints: number
    onGraded: () => void
}

export function SubmissionReview({
    open,
    onOpenChange,
    homeworkId,
    maxPoints,
    onGraded
}: SubmissionReviewProps) {
    const [isLoading, setIsLoading] = useState(true)
    const [submissions, setSubmissions] = useState<Submission[]>([])
    const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null)
    const [homeworkData, setHomeworkData] = useState<any>(null)
    const [grade, setGrade] = useState("")
    const [feedback, setFeedback] = useState("")
    const [isGrading, setIsGrading] = useState(false)
    const { token } = useAppSelector((state) => state.auth)

    const fetchSubmissions = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get(`/homework/${homeworkId}`)
            if (res.data.success) {
                setHomeworkData(res.data.data)
                if (res.data.data.submissions) {
                    setSubmissions(res.data.data.submissions)
                }
            }
        } catch {
            toast.error("Failed to load submissions")
        } finally {
            setIsLoading(false)
        }
    }, [homeworkId])

    useEffect(() => {
        if (open) {
            fetchSubmissions()
        }
    }, [open, fetchSubmissions])

    const handleSelectSubmission = (sub: Submission) => {
        setSelectedSubmission(sub)
        setGrade(sub.grade?.toString() || "")
        setFeedback(sub.feedback || "")
    }

    const handleGrade = async () => {
        if (!selectedSubmission) return

        const gradeNum = parseFloat(grade)
        if (isNaN(gradeNum) || gradeNum < 0 || gradeNum > maxPoints) {
            return toast.error(`Grade must be between 0 and ${maxPoints}`)
        }

        try {
            setIsGrading(true)
            const res = await api.put(
                `/homework/${homeworkId}/submissions/${selectedSubmission._id}/grade`,
                { grade: gradeNum, feedback }
            )

            if (res.data.success) {
                toast.success("Submission graded successfully")
                // Update local state
                setSubmissions(prev => prev.map(s =>
                    s._id === selectedSubmission._id
                        ? { ...s, grade: gradeNum, feedback, status: 'graded' as const }
                        : s
                ))
                setSelectedSubmission(prev => prev ? { ...prev, grade: gradeNum, feedback, status: 'graded' } : null)
                onGraded()
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to grade")
        } finally {
            setIsGrading(false)
        }
    }

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'graded': return <CheckCircle className="w-4 h-4 text-green-500" />
            case 'late': return <AlertCircle className="w-4 h-4 text-orange-500" />
            case 'resubmitted': return <Clock className="w-4 h-4 text-blue-500" />
            default: return <Clock className="w-4 h-4 text-muted-foreground" />
        }
    }

    const formatFileSize = (bytes: number) => {
        if (!bytes) return ''
        if (bytes < 1024) return bytes + ' B'
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
    }

    const pendingCount = submissions.filter(s => s.status !== 'graded').length
    const gradedCount = submissions.filter(s => s.status === 'graded').length

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[800px] max-h-[85vh] p-0">
                <DialogHeader className="p-6 pb-0">
                    <DialogTitle className="flex items-center justify-between">
                        <span>Review Submissions</span>
                        <div className="flex gap-2 text-sm font-normal">
                            <Badge variant="outline" className="gap-1">
                                <Clock className="w-3 h-3" /> {pendingCount} pending
                            </Badge>
                            <Badge className="gap-1 bg-green-500/10 text-green-500 border-green-500/30">
                                <CheckCircle className="w-3 h-3" /> {gradedCount} graded
                            </Badge>
                        </div>
                    </DialogTitle>
                </DialogHeader>

                {isLoading ? (
                    <div className="flex justify-center p-12">
                        <LoadingSpinner text="Loading submissions..." />
                    </div>
                ) : submissions.length === 0 ? (
                    <div className="p-12">
                        <EmptyState
                            icon={FileText}
                            title="No submissions yet"
                            description="Students haven't submitted their work yet."
                        />
                    </div>
                ) : (
                    <div className="flex h-[500px]">
                        {/* Submission list */}
                        <ScrollArea className="w-1/3 border-r">
                            <div className="p-2">
                                {submissions.map(sub => (
                                    <button
                                        key={sub._id}
                                        onClick={() => handleSelectSubmission(sub)}
                                        className={`w-full text-left p-3 rounded-lg mb-1 transition-colors ${selectedSubmission?._id === sub._id
                                            ? 'bg-primary/10 border border-primary/30'
                                            : 'hover:bg-muted'
                                            }`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                                                <User className="w-4 h-4" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium truncate">
                                                    {sub.student_id?.user_id?.personal_info?.first_name}{' '}
                                                    {sub.student_id?.user_id?.personal_info?.last_name}
                                                </p>
                                                <div className="flex items-center gap-2">
                                                    {getStatusIcon(sub.status)}
                                                    <span className="text-xs text-muted-foreground">
                                                        {sub.status === 'graded'
                                                            ? `${sub.grade}/${maxPoints}`
                                                            : sub.status}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </ScrollArea>

                        {/* Submission details */}
                        <div className="flex-1 flex flex-col">
                            {selectedSubmission ? (
                                <>
                                    <ScrollArea className="flex-1 p-6">
                                        <div className="space-y-6">
                                            {/* Student info */}
                                            <div>
                                                <h3 className="font-semibold mb-2">
                                                    {selectedSubmission.student_id?.user_id?.personal_info?.first_name}{' '}
                                                    {selectedSubmission.student_id?.user_id?.personal_info?.last_name}
                                                </h3>
                                                <p className="text-sm text-muted-foreground">
                                                    {selectedSubmission.student_id?.user_id?.email}
                                                </p>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    Submitted {formatDistanceToNow(new Date(selectedSubmission.submitted_at), { addSuffix: true })}
                                                    {selectedSubmission.status === 'late' && (
                                                        <Badge variant="destructive" className="ml-2 text-[10px]">Late</Badge>
                                                    )}
                                                </p>
                                            </div>

                                            <Separator />

                                            {/* Files */}
                                            {selectedSubmission.files && selectedSubmission.files.length > 0 && (
                                                <div className="space-y-2">
                                                    <Label className="text-muted-foreground">Submitted Files</Label>
                                                    <div className="space-y-2">
                                                        {selectedSubmission.files.map((file, i) => (
                                                            <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                                                                <div className="flex items-center gap-2">
                                                                    <FileText className="w-4 h-4 text-primary" />
                                                                    <span className="text-sm">{file.original_name}</span>
                                                                    {file.file_size && (
                                                                        <span className="text-xs text-muted-foreground">
                                                                            ({formatFileSize(file.file_size)})
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="flex gap-2">
                                                                    <Button variant="ghost" size="icon" className="h-8 w-8" asChild title="View">
                                                                        <a
                                                                            href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/view/${file.file_path.replace(/^\/uploads\//, '')}?token=${token}`}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                        >
                                                                            <ExternalLink className="w-4 h-4" />
                                                                        </a>
                                                                    </Button>
                                                                    <Button variant="ghost" size="icon" className="h-8 w-8" asChild title="Download">
                                                                        <a
                                                                            href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/${file.file_path.replace(/^\/uploads\//, '')}?token=${token}`}
                                                                            download
                                                                        >
                                                                            <Download className="w-4 h-4" />
                                                                        </a>
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Student comment */}
                                            {selectedSubmission.comment && (
                                                <div className="space-y-2">
                                                    <Label className="text-muted-foreground flex items-center gap-1">
                                                        <MessageSquare className="w-4 h-4" /> Student Comment
                                                    </Label>
                                                    <p className="text-sm bg-muted/50 rounded-lg p-3">
                                                        {selectedSubmission.comment}
                                                    </p>
                                                </div>
                                            )}
                                            {/* Quiz Answers Review */}
                                            {homeworkData?.type === 'quiz' && homeworkData.quiz_questions && selectedSubmission.quiz_answers && (
                                                <div className="space-y-4">
                                                    <Label className="text-muted-foreground">Quiz Analysis (Auto-graded)</Label>
                                                    <div className="space-y-3">
                                                        {homeworkData.quiz_questions.map((q: any, i: number) => {
                                                            const studentAns = selectedSubmission.quiz_answers?.find((a: any) => a.question_id === q._id)
                                                            const isCorrect = studentAns?.selected_option === q.correctOption

                                                            return (
                                                                <div key={q._id} className={cn(
                                                                    "p-4 rounded-lg border text-sm",
                                                                    isCorrect ? "bg-green-500/5 border-green-500/20" : "bg-red-500/5 border-red-500/20"
                                                                )}>
                                                                    <div className="flex justify-between items-start gap-2 mb-2">
                                                                        <span className="font-medium">{i + 1}. {q.text}</span>
                                                                        <Badge variant={isCorrect ? "outline" : "destructive"} className="shrink-0">
                                                                            {isCorrect ? `+${q.points}` : `0/${q.points}`} pts
                                                                        </Badge>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <p className="text-xs text-muted-foreground">Student Answer:
                                                                            <span className={cn("ml-2 font-medium", isCorrect ? "text-green-600" : "text-red-600")}>
                                                                                {studentAns !== undefined ? q.options[studentAns.selected_option] : "Not answered"}
                                                                            </span>
                                                                        </p>
                                                                        {!isCorrect && (
                                                                            <p className="text-xs text-muted-foreground">Correct Answer:
                                                                                <span className="ml-2 font-medium text-green-600">{q.options[q.correctOption]}</span>
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )
                                                        })}
                                                    </div>
                                                </div>
                                            )}

                                            <Separator />

                                            {/* Grading */}
                                            <div className="space-y-4">
                                                <div className="space-y-2">
                                                    <Label>Grade (out of {maxPoints})</Label>
                                                    <Input
                                                        type="number"
                                                        value={grade}
                                                        onChange={(e) => setGrade(e.target.value)}
                                                        min={0}
                                                        max={maxPoints}
                                                        placeholder={`0 - ${maxPoints}`}
                                                    />
                                                </div>

                                                <div className="space-y-2">
                                                    <Label>Feedback</Label>
                                                    <Textarea
                                                        value={feedback}
                                                        onChange={(e) => setFeedback(e.target.value)}
                                                        placeholder="Add feedback for the student..."
                                                        rows={3}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </ScrollArea>

                                    <div className="p-4 border-t">
                                        <Button
                                            onClick={handleGrade}
                                            disabled={isGrading || !grade}
                                            className="w-full"
                                        >
                                            {isGrading ? "Saving..." : selectedSubmission.status === 'graded' ? "Update Grade" : "Submit Grade"}
                                        </Button>
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1 flex items-center justify-center text-muted-foreground">
                                    <p>Select a submission to review</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
