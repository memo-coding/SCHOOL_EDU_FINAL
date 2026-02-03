"use client"

import { useState, useEffect, useCallback, useMemo, memo } from "react"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { fetchCourses } from "@/store/slices/courseSlice"
import api from "@/lib/axios"
import { Plus, BookOpen, GraduationCap, Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import Link from "next/link"
import { format } from "date-fns"
import { toast } from "sonner"
import { LoadingSpinner, EmptyState } from "@/components/shared"

// Re-use types from common if possible, or keep local if specific
interface Course {
    _id: string
    title: string
    description: string
    class_subject_id: {
        _id: string
        academic_year: string
        subject_id: {
            subject_name: string
        }
        class_id: {
            class_name: string
            grade: string
        }
    }
    createdAt: string
}

interface ClassSubject {
    _id: string
    class_id: {
        class_name: string
        grade: string
    }
    subject_id: {
        subject_name: string
    }
    academic_year: string;
}

const CourseCard = memo(function CourseCard({ course }: { course: Course }) {
    return (
        <Link href={`/dashboard/courses/${course._id}`}>
            <Card className="h-full hover:shadow-xl hover:scale-[1.02] transition-all duration-300 cursor-pointer overflow-hidden border-border/50 group">
                <div className="h-2 bg-gradient-to-r from-primary via-blue-500 to-purple-500" />
                <CardHeader>
                    <div className="flex justify-between items-start mb-2">
                        <div className="flex flex-col gap-1">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary w-fit">
                                {course.class_subject_id?.subject_id?.subject_name || 'General'}
                            </span>
                            {course.class_subject_id?.class_id && (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground w-fit">
                                    {course.class_subject_id?.class_id?.class_name}
                                </span>
                            )}
                        </div>
                        <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(course.createdAt), 'MMM d, yyyy')}
                        </span>
                    </div>
                    <CardTitle className="line-clamp-2 group-hover:text-primary transition-colors">{course.title}</CardTitle>
                    <CardDescription className="line-clamp-2">{course.description}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <GraduationCap className="w-4 h-4" />
                        <span>{course.class_subject_id?.academic_year} Academic Year</span>
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
});


export default function CoursesPage() {
    const dispatch = useAppDispatch()
    const { user } = useAppSelector((state) => state.auth)
    const { list: courses, loading: isLoading, error: reduxError } = useAppSelector((state) => state.courses)
    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [classSubjects, setClassSubjects] = useState<ClassSubject[]>([])
    const [isSubjectsLoading, setIsSubjectsLoading] = useState(false)

    // Form State
    const [selectedClassSubject, setSelectedClassSubject] = useState("")
    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")

    const fetchCoursesData = useCallback(() => {
        dispatch(fetchCourses())
    }, [dispatch])

    useEffect(() => {
        fetchCoursesData()
        if (user) {
            fetchAvailableSubjects()
        }
    }, [user, fetchCoursesData])

    const fetchAvailableSubjects = useCallback(async () => {
        setIsSubjectsLoading(true)
        try {
            let url = '/class-subjects'
            if (user?.role === 'teacher') {
                url = `/class-subjects?teacher_id=${user._id}`
            }
            const res = await api.get(url)
            if (res.data.success) {
                setClassSubjects(res.data.data.class_subjects || [])
            }
        } catch (error) {
            console.error("Failed to fetch subjects", error)
            toast.error("Failed to load subjects list")
        } finally {
            setIsSubjectsLoading(false)
        }
    }, [user])

    const handleCreate = useCallback(async () => {
        try {
            const res = await api.post('/courses', {
                class_subject_id: selectedClassSubject,
                title,
                description
            })
            if (res.data.success) {
                toast.success("Course created successfully")
                setIsCreateOpen(false)
                fetchCoursesData()
                // Reset form
                setTitle("")
                setDescription("")
                setSelectedClassSubject("")
            }
        } catch (error) {
            toast.error("Failed to create course")
        }
    }, [selectedClassSubject, title, description, fetchCoursesData])

    const isTeacher = useMemo(() =>
        user?.role === 'teacher' || user?.role === 'super_admin' || user?.role === 'admin'
        , [user?.role])

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Courses</h1>
                    <p className="text-muted-foreground mt-2">Access your learning materials and assignments.</p>
                </div>
                {isTeacher && (
                    <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2 bg-gradient-to-r from-primary to-blue-600 hover:opacity-90 transition-all shadow-lg hover:shadow-primary/25">
                                <Plus className="w-4 h-4" /> Create Course
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Create New Course</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label>Class & Subject</Label>
                                    <Select value={selectedClassSubject} onValueChange={setSelectedClassSubject} disabled={isSubjectsLoading}>
                                        <SelectTrigger icon={isSubjectsLoading ? <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin opacity-50" /> : undefined}>
                                            <SelectValue placeholder={isSubjectsLoading ? "Loading subjects..." : "Select a subject"} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {classSubjects.map((cs) => (
                                                <SelectItem key={cs._id} value={cs._id}>
                                                    {cs.subject_id?.subject_name} - {cs.class_id?.class_name} <span className="text-muted-foreground text-xs ml-1">{cs.academic_year}</span>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Course Title</Label>
                                    <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Advanced Mathematics Term 1" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Description</Label>
                                    <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Course objectives..." />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                                <Button onClick={handleCreate} disabled={!selectedClassSubject || !title}>Create</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                )}
            </div>

            {isLoading ? (
                <LoadingSpinner text="Loading courses..." className="py-12" />
            ) : courses.length === 0 ? (
                <EmptyState
                    icon="books"
                    title="No courses found"
                    description="You haven't been assigned to any courses yet."
                    action={isTeacher ? { label: "Create Course", onClick: () => setIsCreateOpen(true) } : undefined}
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {courses.map((course) => (
                        <CourseCard key={course._id} course={course} />
                    ))}
                </div>
            )}
        </div>
    )
}
