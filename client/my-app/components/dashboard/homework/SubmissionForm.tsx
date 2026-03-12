"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Upload, X, FileText, Clock, AlertCircle, Paperclip } from "lucide-react"
import { format, formatDistanceToNow } from "date-fns"
import api from "@/lib/axios"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { useAppSelector } from "@/store/hooks"
import { cn } from "@/lib/utils"

interface SubmissionFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    homework: {
        _id: string
        title: string
        description?: string
        due_date: string
        max_points: number
        attachments?: Array<{ original_name: string; file_path: string }>
        is_past_due: boolean
        allow_late_submission: boolean
        late_penalty_percent?: number
        type?: 'assignment' | 'quiz'
        quiz_questions?: Array<{ _id: string; text: string; options: string[]; points: number }>
    }
    onSuccess: () => void
}

export function SubmissionForm({
    open,
    onOpenChange,
    homework,
    onSuccess
}: SubmissionFormProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [uploadProgress, setUploadProgress] = useState(0)
    const [comment, setComment] = useState("")
    const [files, setFiles] = useState<File[]>([])
    const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})
    const { token } = useAppSelector((state) => state.auth)

    const dueDate = new Date(homework.due_date)
    const isPastDue = homework.is_past_due

    const handleSubmit = async () => {
        if (homework.type !== 'quiz' && files.length === 0 && !comment.trim()) {
            return toast.error("Please upload files or add a comment")
        }

        if (homework.type === 'quiz' && Object.keys(quizAnswers).length < (homework.quiz_questions?.length || 0)) {
            return toast.error("Please answer all questions")
        }

        const formData = new FormData()
        formData.append('comment', comment)

        if (homework.type === 'quiz') {
            const formattedAnswers = Object.entries(quizAnswers).map(([qId, ans]) => ({
                question_id: qId,
                selected_option: ans
            }))
            formData.append('quiz_answers', JSON.stringify(formattedAnswers))
        }

        files.forEach(file => {
            formData.append('files', file)
        })

        try {
            setIsLoading(true)
            setUploadProgress(0)

            const res = await api.post(`/homework/${homework._id}/submit`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                onUploadProgress: (progressEvent) => {
                    const progress = progressEvent.total
                        ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
                        : 0
                    setUploadProgress(progress)
                }
            })

            if (res.data.success) {
                toast.success("Homework submitted successfully!")
                onSuccess()
                resetForm()
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to submit")
        } finally {
            setIsLoading(false)
            setUploadProgress(0)
        }
    }

    const resetForm = () => {
        setComment("")
        setFiles([])
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files)
            if (files.length + newFiles.length > 5) {
                return toast.error("Maximum 5 files allowed")
            }
            setFiles(prev => [...prev, ...newFiles])
        }
    }

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index))
    }

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return bytes + ' B'
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Submit Homework</DialogTitle>
                    <DialogDescription className="space-y-2">
                        <span className="font-medium text-foreground">{homework.title}</span>
                        <span className="flex items-center gap-3 text-sm">
                            <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {isPastDue ? 'Was due ' : 'Due '}
                                {formatDistanceToNow(dueDate, { addSuffix: true })}
                            </span>
                            <Badge variant={isPastDue ? "destructive" : "outline"}>
                                {homework.max_points} points
                            </Badge>
                        </span>
                    </DialogDescription>
                </DialogHeader>

                {isPastDue && (
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                        <AlertCircle className="w-5 h-5 text-destructive mt-0.5" />
                        <div className="text-sm">
                            <p className="font-medium text-destructive">Late Submission</p>
                            <p className="text-muted-foreground">
                                {homework.late_penalty_percent
                                    ? `A ${homework.late_penalty_percent}% penalty will be applied.`
                                    : 'This submission will be marked as late.'}
                            </p>
                        </div>
                    </div>
                )}

                {homework.attachments && homework.attachments.length > 0 && (
                    <div className="space-y-2">
                        <Label className="text-muted-foreground">Assignment Files</Label>
                        <div className="space-y-1">
                            {homework.attachments.map((att, i) => (
                                <a
                                    key={i}
                                    href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'}/api/download/view/${att.file_path.replace(/^\/uploads\//, '')}?token=${token}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 text-sm text-primary hover:underline"
                                >
                                    <Paperclip className="w-4 h-4" />
                                    {att.original_name}
                                </a>
                            ))}
                        </div>
                    </div>
                )}

                <div className="space-y-4 py-4">
                    {homework.type === 'quiz' && homework.quiz_questions ? (
                        <div className="space-y-6 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar py-2">
                            {homework.quiz_questions.map((q, qIndex) => (
                                <div key={q._id} className="space-y-3 p-4 border rounded-lg bg-muted/20">
                                    <div className="flex justify-between items-start gap-2">
                                        <p className="font-medium text-sm">
                                            {qIndex + 1}. {q.text}
                                        </p>
                                        <Badge variant="outline" className="shrink-0">{q.points} pts</Badge>
                                    </div>
                                    <div className="space-y-2">
                                        {q.options.map((opt, oIndex) => (
                                            <button
                                                key={oIndex}
                                                type="button"
                                                onClick={() => setQuizAnswers(prev => ({ ...prev, [q._id]: oIndex }))}
                                                className={cn(
                                                    "w-full text-left p-3 text-sm rounded-md border transition-all",
                                                    quizAnswers[q._id] === oIndex
                                                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                                                        : "hover:bg-muted/50 border-input"
                                                )}
                                            >
                                                <span className="flex items-center gap-3">
                                                    <span className={cn(
                                                        "w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-bold shrink-0",
                                                        quizAnswers[q._id] === oIndex
                                                            ? "bg-primary border-primary text-white"
                                                            : "border-muted-foreground/30"
                                                    )}>
                                                        {String.fromCharCode(65 + oIndex)}
                                                    </span>
                                                    {opt}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <Label>Your Files (max 5)</Label>
                            <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
                                <label className="flex flex-col items-center gap-2 cursor-pointer">
                                    <Upload className="w-10 h-10 text-muted-foreground" />
                                    <span className="text-sm font-medium">
                                        Drop files here or click to upload
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        PDF, DOC, images, or ZIP files up to 100MB each
                                    </span>
                                    <input
                                        type="file"
                                        multiple
                                        className="hidden"
                                        onChange={handleFileChange}
                                        accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.gif,.zip,.rar"
                                    />
                                </label>
                            </div>

                            {files.length > 0 && (
                                <div className="space-y-2 mt-3">
                                    {files.map((file, i) => (
                                        <div key={i} className="flex items-center justify-between bg-muted/50 rounded-lg px-3 py-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <FileText className="w-4 h-4 shrink-0 text-muted-foreground" />
                                                <span className="text-sm truncate">{file.name}</span>
                                                <span className="text-xs text-muted-foreground shrink-0">
                                                    ({formatFileSize(file.size)})
                                                </span>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-6 w-6 shrink-0"
                                                onClick={() => removeFile(i)}
                                            >
                                                <X className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label>Comment (optional)</Label>
                        <Textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Add any notes for your teacher..."
                            rows={3}
                        />
                    </div>

                    {isLoading && uploadProgress > 0 && (
                        <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                                <span>Uploading...</span>
                                <span>{uploadProgress}%</span>
                            </div>
                            <Progress value={uploadProgress} />
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={isLoading}>
                        {isLoading ? "Submitting..." : "Submit"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
