"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Upload, X, Plus, Trash2, CheckCircle2 } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { useAppSelector } from "@/store/hooks"
import api from "@/lib/axios"
import { toast } from "sonner"

interface QuizQuestion {
    text: string
    options: string[]
    correctOption: number
    points: number
}

interface HomeworkFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    classes: Array<{ _id: string; class_name: string; grade: number }>
    subjects: Array<{ _id: string; subject_name: string }>
    teachers?: Array<{ _id: string; user_id: { personal_info: { first_name: string; last_name: string } } }>
    homework?: any // For editing
    onSuccess: () => void
}

export function HomeworkForm({
    open,
    onOpenChange,
    classes,
    subjects,
    teachers = [],
    homework,
    onSuccess
}: HomeworkFormProps) {
    const { user } = useAppSelector((state) => state.auth)
    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
    const isEditing = !!homework
    const [isLoading, setIsLoading] = useState(false)

    // Form state
    const [title, setTitle] = useState(homework?.title || "")
    const [description, setDescription] = useState(homework?.description || "")
    const [classId, setClassId] = useState(homework?.class_id?._id || "")
    const [subjectId, setSubjectId] = useState(homework?.subject_id?._id || "")
    const [teacherId, setTeacherId] = useState(homework?.teacher_id?._id || "")
    const [dueDate, setDueDate] = useState<Date | undefined>(
        homework?.due_date ? new Date(homework.due_date) : undefined
    )
    const [maxPoints, setMaxPoints] = useState(homework?.max_points || 100)
    const [allowLate, setAllowLate] = useState(homework?.allow_late_submission || false)
    const [latePenalty, setLatePenalty] = useState(homework?.late_penalty_percent || 0)
    const [files, setFiles] = useState<File[]>([])
    const [type, setType] = useState<'assignment' | 'quiz'>(homework?.type || 'assignment')
    const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(homework?.quiz_questions || [
        { text: "", options: ["", ""], correctOption: 0, points: 1 }
    ])

    const handleSubmit = async () => {
        if (!title) return toast.error("Title is required")
        if (!classId) return toast.error("Class is required")
        if (!subjectId) return toast.error("Subject is required")
        if (isAdmin && !teacherId) return toast.error("Teacher is required")
        if (!dueDate) return toast.error("Due date is required")

        const formData = new FormData()
        formData.append('title', title)
        formData.append('description', description)
        formData.append('class_id', classId)
        formData.append('subject_id', subjectId)
        if (isAdmin && teacherId) formData.append('teacher_id', teacherId)
        formData.append('due_date', dueDate.toISOString())
        formData.append('max_points', maxPoints.toString())
        formData.append('allow_late_submission', allowLate.toString())
        formData.append('late_penalty_percent', latePenalty.toString())
        formData.append('type', type)

        if (type === 'quiz') {
            formData.append('quiz_questions', JSON.stringify(quizQuestions))
        }

        files.forEach(file => {
            formData.append('attachments', file)
        })

        try {
            setIsLoading(true)
            const res = isEditing
                ? await api.put(`/homework/${homework._id}`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
                : await api.post('/homework', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })

            if (res.data.success) {
                toast.success(isEditing ? "Homework updated" : "Homework created")
                onSuccess()
                resetForm()
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to save")
        } finally {
            setIsLoading(false)
        }
    }

    const resetForm = () => {
        setTitle("")
        setDescription("")
        setClassId("")
        setSubjectId("")
        setTeacherId("")
        setDueDate(undefined)
        setMaxPoints(100)
        setAllowLate(false)
        setLatePenalty(0)
        setFiles([])
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFiles(prev => [...prev, ...Array.from(e.target.files!)])
        }
    }

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index))
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Homework' : 'Create New Homework'}</DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Title *</Label>
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., Chapter 5 Exercises"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Description</Label>
                        <Textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Instructions for students..."
                            rows={3}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Homework Type</Label>
                        <Select value={type} onValueChange={(val: any) => setType(val)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="assignment">Assignment (File Upload)</SelectItem>
                                <SelectItem value="quiz">Quiz (Questions & Auto-grading)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Class *</Label>
                            <Select value={classId} onValueChange={setClassId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select class" />
                                </SelectTrigger>
                                <SelectContent>
                                    {Array.isArray(classes) && classes.map(c => (
                                        <SelectItem key={c._id} value={c._id}>
                                            {c.class_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Subject *</Label>
                            <Select value={subjectId} onValueChange={setSubjectId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select subject" />
                                </SelectTrigger>
                                <SelectContent>
                                    {Array.isArray(subjects) && subjects.map(s => (
                                        <SelectItem key={s._id} value={s._id}>
                                            {s.subject_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {isAdmin && (
                        <div className="space-y-2">
                            <Label>Assign Teacher *</Label>
                            <Select value={teacherId} onValueChange={setTeacherId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select teacher" />
                                </SelectTrigger>
                                <SelectContent>
                                    {Array.isArray(teachers) && teachers.map(t => (
                                        <SelectItem key={t._id} value={t._id}>
                                            {t.user_id?.personal_info?.first_name} {t.user_id?.personal_info?.last_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Due Date *</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !dueDate && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {dueDate ? format(dueDate, "PPP") : "Pick a date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={dueDate}
                                        onSelect={setDueDate}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="space-y-2">
                            <Label>Max Points</Label>
                            <Input
                                type="number"
                                value={type === 'quiz' ? quizQuestions.reduce((sum, q) => sum + (q.points || 0), 0) : maxPoints}
                                onChange={(e) => setMaxPoints(Number(e.target.value))}
                                min={1}
                                disabled={type === 'quiz'}
                            />
                        </div>
                    </div>

                    {type === 'quiz' && (
                        <div className="space-y-6 border-t pt-6">
                            <div className="flex items-center justify-between">
                                <Label className="text-lg font-semibold">Quiz Questions</Label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setQuizQuestions([...quizQuestions, { text: "", options: ["", ""], correctOption: 0, points: 1 }])}
                                >
                                    <Plus className="w-4 h-4 mr-2" /> Add Question
                                </Button>
                            </div>

                            {quizQuestions.map((q: QuizQuestion, qIndex: number) => (
                                <div key={qIndex} className="p-4 border rounded-lg space-y-4 bg-muted/20 relative">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="absolute top-2 right-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                                        onClick={() => setQuizQuestions(quizQuestions.filter((_, i) => i !== qIndex))}
                                        disabled={quizQuestions.length === 1}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>

                                    <div className="space-y-2 pr-8">
                                        <Label>Question {qIndex + 1}</Label>
                                        <Textarea
                                            value={q.text}
                                            onChange={(e) => {
                                                const newQuestions = [...quizQuestions]
                                                newQuestions[qIndex].text = e.target.value
                                                setQuizQuestions(newQuestions)
                                            }}
                                            placeholder="Write your question here..."
                                        />
                                    </div>

                                    <div className="space-y-3">
                                        <Label>Options (select the correct one)</Label>
                                        {q.options.map((opt: string, oIndex: number) => (
                                            <div key={oIndex} className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    className={cn(
                                                        "p-1 rounded-full transition-colors",
                                                        q.correctOption === oIndex ? "text-primary" : "text-muted-foreground"
                                                    )}
                                                    onClick={() => {
                                                        const newQuestions = [...quizQuestions]
                                                        newQuestions[qIndex].correctOption = oIndex
                                                        setQuizQuestions(newQuestions)
                                                    }}
                                                >
                                                    <CheckCircle2 className={cn("w-5 h-5", q.correctOption === oIndex ? "fill-primary text-white" : "")} />
                                                </button>
                                                <Input
                                                    value={opt}
                                                    onChange={(e) => {
                                                        const newQuestions = [...quizQuestions]
                                                        newQuestions[qIndex].options[oIndex] = e.target.value
                                                        setQuizQuestions(newQuestions)
                                                    }}
                                                    placeholder={`Option ${oIndex + 1}`}
                                                />
                                                {q.options.length > 2 && (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                        onClick={() => {
                                                            const newQuestions = [...quizQuestions]
                                                            newQuestions[qIndex].options = newQuestions[qIndex].options.filter((_: string, i: number) => i !== oIndex)
                                                            if (newQuestions[qIndex].correctOption >= newQuestions[qIndex].options.length) {
                                                                newQuestions[qIndex].correctOption = 0
                                                            }
                                                            setQuizQuestions(newQuestions)
                                                        }}
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        ))}
                                        {q.options.length < 5 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="text-primary hover:bg-primary/10"
                                                onClick={() => {
                                                    const newQuestions = [...quizQuestions]
                                                    newQuestions[qIndex].options.push("")
                                                    setQuizQuestions(newQuestions)
                                                }}
                                            >
                                                <Plus className="w-4 h-4 mr-2" /> Add Option
                                            </Button>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-4 pt-2">
                                        <div className="flex items-center gap-2">
                                            <Label className="text-sm">Points:</Label>
                                            <Input
                                                type="number"
                                                className="w-20"
                                                value={q.points}
                                                onChange={(e) => {
                                                    const newQuestions = [...quizQuestions]
                                                    newQuestions[qIndex].points = Number(e.target.value)
                                                    setQuizQuestions(newQuestions)
                                                }}
                                                min={1}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="flex items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                            <Label>Allow Late Submissions</Label>
                            <p className="text-xs text-muted-foreground">
                                Students can submit after deadline
                            </p>
                        </div>
                        <Switch checked={allowLate} onCheckedChange={setAllowLate} />
                    </div>

                    {allowLate && (
                        <div className="space-y-2">
                            <Label>Late Penalty (%)</Label>
                            <Input
                                type="number"
                                value={latePenalty}
                                onChange={(e) => setLatePenalty(Number(e.target.value))}
                                min={0}
                                max={100}
                                placeholder="e.g., 10 for 10% deduction"
                            />
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label>Attachments</Label>
                        <div className="border-2 border-dashed rounded-lg p-4">
                            <label className="flex flex-col items-center gap-2 cursor-pointer">
                                <Upload className="w-8 h-8 text-muted-foreground" />
                                <span className="text-sm text-muted-foreground">
                                    Click to upload files
                                </span>
                                <input
                                    type="file"
                                    multiple
                                    className="hidden"
                                    onChange={handleFileChange}
                                />
                            </label>
                        </div>
                        {files.length > 0 && (
                            <div className="space-y-2 mt-2">
                                {files.map((file, i) => (
                                    <div key={i} className="flex items-center justify-between bg-muted/50 rounded px-3 py-2">
                                        <span className="text-sm truncate">{file.name}</span>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6"
                                            onClick={() => removeFile(i)}
                                        >
                                            <X className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={isLoading}>
                        {isLoading ? "Saving..." : isEditing ? "Update" : "Create"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
