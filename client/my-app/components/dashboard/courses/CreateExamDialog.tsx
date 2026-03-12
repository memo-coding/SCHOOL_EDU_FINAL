"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash, CheckCircle } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "sonner"
import api from "@/lib/axios"
import { useAppSelector } from "@/store/hooks"

interface Question {
    text: string
    options: string[]
    correctOption: number
    points: number
}

interface CourseInfo {
    classId?: string
    subjectId?: string
    grade?: number
    className?: string
    subjectName?: string
}

interface CreateExamDialogProps {
    courseId: string
    materials?: any[]
    courseInfo?: CourseInfo
    onSuccess: () => void
    children?: React.ReactNode
}

export function CreateExamDialog({ courseId, materials = [], courseInfo, onSuccess, children }: CreateExamDialogProps) {
    const { user, teacher } = useAppSelector((state) => state.auth)
    const isTeacher = user?.role === 'teacher'
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    const [title, setTitle] = useState("")
    const [type, setType] = useState<"exam" | "homework">("exam")
    const [linkedMaterialId, setLinkedMaterialId] = useState<string>("")
    const [duration, setDuration] = useState(60)
    const [passingScore, setPassingScore] = useState(50)
    const [questions, setQuestions] = useState<Question[]>([
        { text: "", options: ["", "", "", ""], correctOption: 0, points: 1 }
    ])

    const [grade, setGrade] = useState<string>("1")
    const [classId, setClassId] = useState<string>("none")
    const [subjectId, setSubjectId] = useState<string>("")
    const [classes, setClasses] = useState<any[]>([])
    const [subjects, setSubjects] = useState<any[]>([])
    const [rawClassSubjects, setRawClassSubjects] = useState<any[]>([])

    useEffect(() => {
        if (open) {
            fetchClassesAndSubjects()
        }
    }, [open])

    // Auto-populate from course info when type is homework
    useEffect(() => {
        if (type === 'homework' && courseInfo) {
            if (courseInfo.grade) setGrade(courseInfo.grade.toString())
            if (courseInfo.classId) setClassId(courseInfo.classId)
            if (courseInfo.subjectId) setSubjectId(courseInfo.subjectId)
        }
    }, [type, courseInfo])

    const fetchClassesAndSubjects = async () => {
        try {
            if (isTeacher) {
                const teacherId = teacher?._id || user?._id;
                const res = await api.get(`/class-subjects?teacher_id=${teacherId}&limit=100`);
                if (res.data.success) {
                    const data = res.data.data.class_subjects || [];
                    setRawClassSubjects(data);

                    // Extract unique classes
                    const uniqueClasses = Array.from(new Map(data.map((item: any) => [item.class_id._id, item.class_id])).values());
                    setClasses(uniqueClasses);

                    // Extract unique subjects (show all initially)
                    const uniqueSubjects = Array.from(new Map(data.map((item: any) => [item.subject_id._id, item.subject_id])).values());
                    setSubjects(uniqueSubjects);
                }
            } else {
                const [classesRes, subjectsRes] = await Promise.allSettled([
                    api.get('/classes?limit=100'),
                    api.get('/subjects?limit=100')
                ])

                if (classesRes.status === 'fulfilled' && classesRes.value.data.success) {
                    const classesData = Array.isArray(classesRes.value.data.data?.classes) ? classesRes.value.data.data.classes : []
                    console.log(`[DEBUG-EXAM] Fetched ${classesData.length} classes`)
                    setClasses(classesData)
                } else if (classesRes.status === 'rejected') {
                    console.error("Failed to fetch classes:", classesRes.reason)
                    toast.error("Failed to load classes")
                }

                if (subjectsRes.status === 'fulfilled' && subjectsRes.value.data.success) {
                    const subjectsData = Array.isArray(subjectsRes.value.data.data?.subjects) ? subjectsRes.value.data.data.subjects : []
                    console.log(`[DEBUG-EXAM] Fetched ${subjectsData.length} subjects`)
                    setSubjects(subjectsData)
                } else if (subjectsRes.status === 'rejected') {
                    console.error("Failed to fetch subjects:", subjectsRes.reason)
                    toast.error("Failed to load subjects")
                }
            }
        } catch (error) {
            console.error("Unexpected error in fetchClassesAndSubjects:", error)
            setClasses([])
            setSubjects([])
        }
    }

    const handleClassChange = (cid: string) => {
        setClassId(cid)
        setSubjectId("") // Reset subject when class changes
        if (cid !== "none") {
            const selectedClass = classes.find(c => c._id === cid)
            if (selectedClass) setGrade(selectedClass.grade.toString())

            // For teachers, filter subjects to only those assigned to the selected class
            if (isTeacher && rawClassSubjects.length > 0) {
                const filteredSubjects = rawClassSubjects
                    .filter((item: any) => item.class_id._id === cid)
                    .map((item: any) => item.subject_id);
                const uniqueFiltered = Array.from(new Map(filteredSubjects.map((s: any) => [s._id, s])).values());
                setSubjects(uniqueFiltered);
            }
        } else {
            // Reset to all subjects when "All Classes" is selected
            if (isTeacher && rawClassSubjects.length > 0) {
                const allSubjects = Array.from(new Map(rawClassSubjects.map((item: any) => [item.subject_id._id, item.subject_id])).values());
                setSubjects(allSubjects);
            }
        }
    }

    const videos = materials.filter(m => m.type === 'video')

    const handleAddQuestion = () => {
        setQuestions([...questions, { text: "", options: ["", "", "", ""], correctOption: 0, points: 1 }])
    }

    const handleRemoveQuestion = (idx: number) => {
        setQuestions(questions.filter((_, i) => i !== idx))
    }

    const updateQuestion = (idx: number, field: keyof Question, value: any) => {
        const newQuestions = [...questions]
        newQuestions[idx] = { ...newQuestions[idx], [field]: value }
        setQuestions(newQuestions)
    }

    const updateOption = (qIdx: number, oIdx: number, value: string) => {
        const newQuestions = [...questions]
        newQuestions[qIdx].options[oIdx] = value
        setQuestions(newQuestions)
    }

    const handleSubmit = async () => {
        // Validation
        if (!title) return toast.error("Exam title is required")
        if (type !== 'homework') {
            if (!classId || classId === "none") return toast.error("Please select a class")
            if (!subjectId || subjectId === "none") return toast.error("Please select a subject")
        }
        if (type === 'homework' && !linkedMaterialId) return toast.error("Please select a video to link")
        if (questions.some(q => !q.text || q.options.some(o => !o))) {
            return toast.error("Please fill all questions and options")
        }

        try {
            setLoading(true)

            // Clean up questions to ensure schema compliance
            const cleanedQuestions = questions.map(q => ({
                text: (q.text || "").trim(),
                options: (q.options || []).map(o => (o || "").trim()),
                correctOption: Number(q.correctOption),
                points: Number(q.points || 1)
            }))

            const payload: any = {
                title: title.trim(),
                type,
                linked_material_id: type === 'homework' ? (linkedMaterialId || null) : null,
                duration: type === 'homework' ? 0 : Number(duration),
                passingScore: Number(passingScore),
                questions: cleanedQuestions,
                grade: type === 'homework' && courseInfo?.grade ? Number(courseInfo.grade) : Number(grade)
            }

            // For homework, use course info; for exam, use user selection
            if (type === 'homework' && courseInfo) {
                payload.course_id = (courseId && courseId !== "none") ? courseId : null
                payload.class_id = courseInfo.classId || null
                payload.subject_id = courseInfo.subjectId || null
            } else {
                payload.course_id = (courseId && courseId !== "none") ? courseId : null
                payload.class_id = (classId && classId !== "none") ? classId : null
                payload.subject_id = (subjectId && subjectId !== "none") ? subjectId : null
            }

            console.log("[DEBUG-EXAM] Creating with payload:", payload)

            const res = await api.post('/exams', payload)

            if (res.data.success) {
                toast.success("Exam created successfully")
                setOpen(false)
                onSuccess()
                // Reset form
                setTitle("")
                setQuestions([{ text: "", options: ["", "", "", ""], correctOption: 0, points: 1 }])
                setClassId("none")
                setGrade("1")
                setSubjectId("")
            }
        } catch (error: any) {
            console.error("[DEBUG-EXAM] Creation failed:", error)
            const errorMsg = error.response?.data?.message || error.response?.data?.errors?.[0] || "Failed to create exam"
            toast.error(errorMsg)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children || <Button>Create Exam</Button>}
            </DialogTrigger>
            <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Create New Exam</DialogTitle>
                </DialogHeader>

                <ScrollArea className="flex-1 pr-4">
                    <div className="space-y-6 py-4">
                        {/* Exam Details */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2 col-span-2 md:col-span-1">
                                <Label>Exam Title</Label>
                                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Midterm Physics" />
                            </div>
                            <div className="space-y-2 col-span-2 md:col-span-1">
                                <Label>Type</Label>
                                <Select value={type} onValueChange={(v: any) => setType(v)}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="exam">Standard Exam</SelectItem>
                                        <SelectItem value="homework">Homework (on Video)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {type === 'homework' && courseInfo ? (
                            <div className="grid grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-muted-foreground">Grade</Label>
                                    <div className="px-3 py-2 rounded-md border bg-muted/50 text-sm font-medium">Grade {courseInfo.grade || 'N/A'}</div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-muted-foreground">Class</Label>
                                    <div className="px-3 py-2 rounded-md border bg-muted/50 text-sm font-medium">{courseInfo.className || 'From course'}</div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-muted-foreground">Subject</Label>
                                    <div className="px-3 py-2 rounded-md border bg-muted/50 text-sm font-medium">{courseInfo.subjectName || 'From course'}</div>
                                </div>
                                <p className="col-span-3 text-[10px] text-muted-foreground -mt-2">Auto-filled from course information.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <Label>Target Grade</Label>
                                    <Select value={grade} onValueChange={setGrade}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {[...Array(12)].map((_, i) => (
                                                <SelectItem key={i + 1} value={(i + 1).toString()}>Grade {i + 1}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <p className="text-[10px] text-muted-foreground">Used for student access filtering.</p>
                                </div>
                                <div className="space-y-2">
                                    <Label>Class</Label>
                                    <Select value={classId} onValueChange={handleClassChange}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select Class" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">All Classes</SelectItem>
                                            {Array.isArray(classes) && classes.filter(c => !grade || c.grade.toString() === grade).map(c => (
                                                <SelectItem key={c._id} value={c._id}>{c.class_name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Subject</Label>
                                    <Select value={subjectId} onValueChange={setSubjectId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select Subject" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {Array.isArray(subjects) && subjects.map(s => (
                                                <SelectItem key={s._id} value={s._id}>{s.subject_name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                            {type !== 'homework' && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Duration (mins)</Label>
                                        <Input type="number" value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Pass Score (%)</Label>
                                        <Input type="number" value={passingScore} onChange={(e) => setPassingScore(Number(e.target.value))} />
                                    </div>
                                </div>
                            )}
                            {type === 'homework' && (
                                <div className="space-y-2">
                                    <Label>Pass Score (%)</Label>
                                    <Input type="number" value={passingScore} onChange={(e) => setPassingScore(Number(e.target.value))} />
                                </div>
                            )}
                            {type === 'homework' && (
                                <div className="space-y-2">
                                    <Label>Linked Video</Label>
                                    <Select value={linkedMaterialId} onValueChange={setLinkedMaterialId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select video..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {videos.map(v => (
                                                <SelectItem key={v._id} value={v._id}>{v.title}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>

                        <div className="border-t pt-4">
                            <h3 className="text-lg font-semibold mb-4">Questions</h3>

                            <div className="space-y-8">
                                {questions.map((q, qIdx) => (
                                    <div key={qIdx} className="p-4 border rounded-lg bg-secondary/10 relative">
                                        <div className="absolute top-2 right-2">
                                            <Button variant="ghost" size="icon" onClick={() => handleRemoveQuestion(qIdx)} className="text-destructive hover:bg-destructive/10">
                                                <Trash className="w-4 h-4" />
                                            </Button>
                                        </div>

                                        <div className="space-y-4">
                                            <div className="space-y-2 pr-8">
                                                <Label>Question {qIdx + 1}</Label>
                                                <Textarea value={q.text} onChange={(e) => updateQuestion(qIdx, 'text', e.target.value)} placeholder="Enter question text..." />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {q.options.map((opt, oIdx) => (
                                                    <div key={oIdx} className="flex gap-2 items-center">
                                                        <div className={`w-6 h-6 rounded-full flex items-center justify-center border cursor-pointer ${q.correctOption === oIdx ? 'bg-green-500 text-white border-green-500' : 'border-muted-foreground'}`}
                                                            onClick={() => updateQuestion(qIdx, 'correctOption', oIdx)}>
                                                            {q.correctOption === oIdx && <CheckCircle className="w-4 h-4" />}
                                                        </div>
                                                        <Input value={opt} onChange={(e) => updateOption(qIdx, oIdx, e.target.value)} placeholder={`Option ${oIdx + 1}`} />
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <Label>Points:</Label>
                                                <Input type="number" className="w-20" value={q.points} onChange={(e) => updateQuestion(qIdx, 'points', Number(e.target.value))} />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Button variant="outline" className="w-full mt-4 border-dashed" onClick={handleAddQuestion}>
                                <Plus className="w-4 h-4 mr-2" /> Add Question
                            </Button>
                        </div>
                    </div>
                </ScrollArea>

                <DialogFooter className="border-t pt-4">
                    <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button onClick={handleSubmit} disabled={loading}>{loading ? "Creating..." : "Create Exam"}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
