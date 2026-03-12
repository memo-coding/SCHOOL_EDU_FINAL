import { useState, useEffect, useCallback, useMemo, memo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Clock, FileCheck, Award, Users, BookOpen, CheckCircle, Search, X } from "lucide-react"
import { FilterMenu, LoadingSpinner, EmptyState } from "@/components/shared"
import { Input } from "@/components/ui/input"
import { useAppSelector } from "@/store/hooks"
import { toast } from "sonner"
import { CreateExamDialog } from "./CreateExamDialog"
import { EditExamDialog } from "./EditExamDialog"
import { TakeExamDialog } from "./TakeExamDialog"
import { TeacherExamResults } from "../exams/TeacherExamResults"
import { Badge } from "@/components/ui/badge"
import api from "@/lib/axios"

interface Exam {
    _id: string
    title: string
    type: 'exam' | 'homework'
    duration: number
    passingScore: number
    questions: any[]
    class_id?: any
    subject_id?: any
    createdAt: string
    isCompleted?: boolean
    score?: number
    totalPoints?: number
}

interface CourseInfo {
    classId?: string
    subjectId?: string
    grade?: number
    className?: string
    subjectName?: string
}

interface ExamListProps {
    courseId?: string
    materials?: any[]
    courseInfo?: CourseInfo
}

const ExamCard = memo(({
    exam,
    isTeacher,
    courseId,
    materials,
    courseInfo,
    onSuccess
}: {
    exam: Exam,
    isTeacher: boolean,
    courseId?: string,
    materials: any[],
    courseInfo?: CourseInfo,
    onSuccess: () => void
}) => {
    return (
        <Card className="hover:border-primary/50 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-orange-500/10 text-orange-600 flex items-center justify-center shrink-0">
                        <FileCheck className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-lg">{exam.title}</h4>
                            <Badge variant={exam.type === 'homework' ? 'secondary' : 'outline'}>
                                {exam.type === 'homework' ? 'Homework' : 'Exam'}
                            </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mt-2">
                            {exam.type !== 'homework' && (
                                <span className="flex items-center gap-1.5 bg-secondary/30 px-2 py-0.5 rounded-md">
                                    <Clock className="w-3.5 h-3.5 text-orange-500" /> {exam.duration}m
                                </span>
                            )}
                            <span className="flex items-center gap-1.5 bg-secondary/30 px-2 py-0.5 rounded-md">
                                <Award className="w-3.5 h-3.5 text-yellow-500" /> {exam.passingScore}%
                            </span>
                            <span className="flex items-center gap-1.5 bg-secondary/30 px-2 py-0.5 rounded-md">
                                <FileCheck className="w-3.5 h-3.5 text-blue-500" /> {exam.questions?.length} Qs
                            </span>
                            {exam.class_id && (
                                <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 border-blue-200/50 gap-1 font-medium">
                                    <Users className="w-3 h-3" />
                                    {exam.class_id.class_name || "Class"}
                                </Badge>
                            )}
                            {exam.subject_id && (
                                <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 border-emerald-200/50 gap-1 font-medium">
                                    <BookOpen className="w-3 h-3" />
                                    {exam.subject_id.subject_name || "Subject"}
                                </Badge>
                            )}
                        </div>
                    </div>
                </div>
                {isTeacher ? (
                    <div className="flex gap-2">
                        <TeacherExamResults examId={exam._id} examTitle={exam.title} />
                        <EditExamDialog exam={exam} courseId={courseId || ""} materials={materials} courseInfo={courseInfo} onSuccess={onSuccess} />
                    </div>
                ) : exam.isCompleted ? (
                    <div className="flex items-center">
                        <div className="px-5 py-2 rounded-xl bg-green-500/10 border border-green-500/30 text-green-600 font-bold text-lg shadow-inner flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 flex-shrink-0" />
                            <span className="whitespace-nowrap">
                                Score: {exam.score !== undefined ? exam.score : '?'}/{exam.totalPoints !== undefined ? exam.totalPoints : '?'}
                            </span>
                        </div>
                    </div>
                ) : (
                    <TakeExamDialog
                        examId={exam._id}
                        courseId={courseId || ""}
                        onSuccess={onSuccess}
                        trigger={<Button className="shadow-lg shadow-primary/10 font-bold px-6">Start Exam</Button>}
                    />
                )}
            </CardContent>
        </Card>
    )
})

ExamCard.displayName = "ExamCard"

export function ExamList({ courseId, materials = [], courseInfo }: ExamListProps) {
    const { user } = useAppSelector((state) => state.auth)
    const [exams, setExams] = useState<Exam[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [search, setSearch] = useState("")
    const [typeFilter, setTypeFilter] = useState<string>("")

    const isTeacher = useMemo(() =>
        user?.role === 'teacher' || user?.role === 'admin' || user?.role === 'super_admin',
        [user?.role])

    const fetchExams = useCallback(async () => {
        try {
            setIsLoading(true)
            const endpoint = courseId ? `/exams/course/${courseId}` : '/exams/independent'
            const res = await api.get(endpoint)
            if (res.data.success) {
                setExams(res.data.data)
            }
        } catch (error: any) {
            console.error('[EXAM_LIST_FETCH_ERROR]', {
                endpoint: courseId ? `/exams/course/${courseId}` : '/exams/independent',
                message: error.message,
                response: error.response?.data
            })
            toast.error("Failed to load exams")
        } finally {
            setIsLoading(false)
        }
    }, [courseId])

    const filteredExams = useMemo(() => {
        return exams.filter(exam => {
            const matchesSearch = exam.title.toLowerCase().includes(search.toLowerCase())
            const matchesType = !typeFilter || exam.type === typeFilter
            return matchesSearch && matchesType
        })
    }, [exams, search, typeFilter])

    useEffect(() => {
        fetchExams()
    }, [fetchExams])

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-xl font-semibold">{courseId ? "Course Exams" : "Independent Exams"}</h2>
                <div className="flex flex-col md:flex-row items-center gap-2 w-full md:w-auto">
                    <div className="relative w-full md:w-[200px]">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search exams..."
                            className="pl-8 h-9"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                    <FilterMenu
                        label="Type"
                        options={[
                            { label: "Exams", value: "exam" }
                        ]}
                        currentValue={typeFilter}
                        onSelect={setTypeFilter}
                        className="w-full md:w-[120px]"
                    />
                    {isTeacher && (
                        <CreateExamDialog courseId={courseId || ""} materials={materials} courseInfo={courseInfo} onSuccess={fetchExams}>
                            <Button className="gap-2 w-full md:w-auto">
                                <Plus className="w-4 h-4" /> Create
                            </Button>
                        </CreateExamDialog>
                    )}
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center p-8">
                    <LoadingSpinner />
                </div>
            ) : filteredExams.length === 0 ? (
                <EmptyState
                    title="No assessments found"
                    description={search || typeFilter ? "No matches for your filter criteria." : "There are currently no exams scheduled for this section."}
                    icon={Award}
                />
            ) : (
                <div className="grid gap-4">
                    {filteredExams.map((exam) => (
                        <ExamCard
                            key={exam._id}
                            exam={exam}
                            isTeacher={isTeacher}
                            courseId={courseId}
                            materials={materials}
                            courseInfo={courseInfo}
                            onSuccess={fetchExams}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}

