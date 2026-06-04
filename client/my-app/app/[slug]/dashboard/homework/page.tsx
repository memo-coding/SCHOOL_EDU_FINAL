"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, FileText, Clock, CheckCircle, AlertCircle, Calendar, Users, Filter } from "lucide-react"
import { LoadingSpinner, EmptyState, FilterMenu } from "@/components/shared"
import api from "@/lib/axios"
import { toast } from "sonner"
import { useAppSelector } from "@/store/hooks"
import { HomeworkForm } from "@/components/dashboard/homework/HomeworkForm"
import { HomeworkCard } from "@/components/dashboard/homework/HomeworkCard"
import { SubmissionForm } from "@/components/dashboard/homework/SubmissionForm"
import { SubmissionReview } from "@/components/dashboard/homework/SubmissionReview"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface Homework {
    _id: string
    title: string
    description: string
    class_id: { _id: string; class_name: string; grade: number; section: string }
    subject_id: { _id: string; subject_name: string; subject_code: string }
    teacher_id: { user_id: { personal_info: { first_name: string; last_name: string } } }
    due_date: string
    max_points: number
    attachments: Array<{ filename: string; original_name: string; file_path: string }>
    status: 'active' | 'archived'
    allow_late_submission: boolean
    is_past_due: boolean
    my_submission?: {
        _id: string
        status: 'pending' | 'graded' | 'late' | 'resubmitted'
        grade?: number
        feedback?: string
        submitted_at: string
    }
    submission_count?: number
    graded_count?: number
}

export default function HomeworkPage() {
    const { user, teacher } = useAppSelector((state) => state.auth)
    const [homework, setHomework] = useState<Homework[]>([])
    const [classes, setClasses] = useState<any[]>([])
    const [subjects, setSubjects] = useState<any[]>([])
    const [teachers, setTeachers] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [activeTab, setActiveTab] = useState("active")

    // Filters
    const [classFilter, setClassFilter] = useState<string>("")
    const [subjectFilter, setSubjectFilter] = useState<string>("")

    // Dialogs
    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [selectedHomework, setSelectedHomework] = useState<Homework | null>(null)
    const [isSubmitOpen, setIsSubmitOpen] = useState(false)
    const [isReviewOpen, setIsReviewOpen] = useState(false)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)
    const [homeworkToDelete, setHomeworkToDelete] = useState<string | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    const isTeacher = user?.role === 'teacher'
    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
    const isStudent = user?.role === 'student'
    const canCreate = isTeacher || isAdmin

    const fetchHomework = useCallback(async () => {
        try {
            setIsLoading(true)
            const params = new URLSearchParams()
            if (classFilter) params.append('class_id', classFilter)
            if (subjectFilter) params.append('subject_id', subjectFilter)
            if (activeTab === 'archived' && canCreate) params.append('status', 'archived')

            const res = await api.get(`/homework?${params.toString()}`)
            if (res.data.success) {
                setHomework(res.data.data)
            }
        } catch {
            toast.error("Failed to load homework")
        } finally {
            setIsLoading(false)
        }
    }, [classFilter, subjectFilter, activeTab, canCreate])

    const fetchFilters = useCallback(async () => {
        try {
            if (isTeacher) {
                const teacherId = teacher?._id || user?._id;
                const res = await api.get(`/class-subjects?teacher_id=${teacherId}`);
                if (res.data.success) {
                    const data = res.data.data.classSubjects || [];

                    // Extract unique classes
                    const uniqueClasses = Array.from(new Map(data.map((item: any) => [item.class_id._id, item.class_id])).values());
                    setClasses(uniqueClasses);

                    // Extract unique subjects
                    const uniqueSubjects = Array.from(new Map(data.map((item: any) => [item.subject_id._id, item.subject_id])).values());
                    setSubjects(uniqueSubjects);
                }
            } else {
                const [classRes, subjectRes] = await Promise.all([
                    api.get('/classes'),
                    api.get('/subjects')
                ])
                if (classRes.data.success) {
                    const classesData = classRes.data.data?.classes || []
                    setClasses(Array.isArray(classesData) ? classesData : [])
                }
                if (subjectRes.data.success) {
                    const subjectsData = subjectRes.data.data?.subjects || []
                    setSubjects(Array.isArray(subjectsData) ? subjectsData : [])
                }
            }

            // Fetch teachers for admins
            if (isAdmin) {
                const teacherRes = await api.get('/teachers?limit=1000')
                if (teacherRes.data.success) {
                    const teachersData = teacherRes.data.data?.teachers || []
                    setTeachers(Array.isArray(teachersData) ? teachersData : [])
                }
            }
        } catch {
            // Fail silently - filters are optional
        }
    }, [isAdmin])

    useEffect(() => {
        fetchHomework()
        if (canCreate) fetchFilters()
    }, [fetchHomework, fetchFilters, canCreate])

    const handleDelete = (id: string) => {
        setHomeworkToDelete(id)
        setIsDeleteOpen(true)
    }

    const executeDelete = async () => {
        if (!homeworkToDelete) return
        try {
            setIsDeleting(true)
            const res = await api.delete(`/homework/${homeworkToDelete}`)
            if (res.data.success) {
                toast.success("Homework deleted")
                fetchHomework()
            }
        } catch {
            toast.error("Failed to delete")
        } finally {
            setIsDeleting(false)
            setIsDeleteOpen(false)
            setHomeworkToDelete(null)
        }
    }

    const handleEdit = (hw: Homework) => {
        setSelectedHomework(hw)
        setIsCreateOpen(true)
    }

    const handleArchive = async (hw: Homework) => {
        try {
            const res = await api.put(`/homework/${hw._id}`, { status: 'archived' })
            if (res.data.success) {
                toast.success("Homework archived")
                fetchHomework()
            }
        } catch {
            toast.error("Failed to archive")
        }
    }

    const handleViewSubmissions = (hw: Homework) => {
        setSelectedHomework(hw)
        setIsReviewOpen(true)
    }

    const handleSubmit = (hw: Homework) => {
        setSelectedHomework(hw)
        setIsSubmitOpen(true)
    }

    // Separate active and past-due homework
    const activeHomework = homework.filter(h => !h.is_past_due && h.status === 'active')
    const pastDueHomework = homework.filter(h => h.is_past_due && h.status === 'active')
    const archivedHomework = homework.filter(h => h.status === 'archived')

    const getStatusBadge = (hw: Homework) => {
        if (isStudent && hw.my_submission) {
            const sub = hw.my_submission
            if (sub.status === 'graded') {
                return <Badge className="bg-green-500/10 text-green-500 dark:text-green-400 border-green-500/30 dark:border-green-800/50">Graded: {sub.grade}/{hw.max_points}</Badge>
            }
            if (sub.status === 'late') {
                return <Badge variant="destructive">Submitted Late</Badge>
            }
            return <Badge className="bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/30 dark:border-blue-800/50">Submitted</Badge>
        }
        if (hw.is_past_due) {
            return <Badge variant="destructive">Past Due</Badge>
        }
        return <Badge className="bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border-emerald-500/30 dark:border-emerald-800/50">Active</Badge>
    }

    return (
        <div className="container mx-auto py-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">الواجبات / Homework</h1>
                    <p className="text-muted-foreground mt-2">
                        {isStudent ? "View and submit your assignments" : "Manage assignments and grade submissions"}
                    </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                    {canCreate && (
                        <>
                            <FilterMenu
                                label="Class"
                                options={Array.isArray(classes) ? classes.map(c => ({ label: c.class_name, value: c._id })) : []}
                                currentValue={classFilter}
                                onSelect={setClassFilter}
                                className="w-[140px]"
                            />
                            <FilterMenu
                                label="Subject"
                                options={Array.isArray(subjects) ? subjects.map(s => ({ label: s.subject_name, value: s._id })) : []}
                                currentValue={subjectFilter}
                                onSelect={setSubjectFilter}
                                className="w-[140px]"
                            />
                        </>
                    )}
                    {canCreate && (
                        <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
                            <Plus className="w-4 h-4" /> New Homework
                        </Button>
                    )}
                </div>
            </div>

            {canCreate ? (
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="mb-6">
                        <TabsTrigger value="active" className="gap-2">
                            <Clock className="w-4 h-4" /> Active
                        </TabsTrigger>
                        <TabsTrigger value="archived" className="gap-2">
                            <CheckCircle className="w-4 h-4" /> Archived
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="active">
                        {isLoading ? (
                            <div className="flex justify-center p-12">
                                <LoadingSpinner text="Loading homework..." />
                            </div>
                        ) : activeHomework.length === 0 && pastDueHomework.length === 0 ? (
                            <EmptyState
                                icon={FileText}
                                title="No homework found"
                                description="Create your first assignment to get started."
                            />
                        ) : (
                            <div className="space-y-8">
                                {activeHomework.length > 0 && (
                                    <div>
                                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                            <Clock className="w-5 h-5 text-emerald-500" /> Active Assignments
                                        </h2>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            {activeHomework.map(hw => (
                                                <HomeworkCard
                                                    key={hw._id}
                                                    homework={hw}
                                                    statusBadge={getStatusBadge(hw)}
                                                    isTeacher={canCreate}
                                                    onDelete={() => handleDelete(hw._id)}
                                                    onViewSubmissions={() => handleViewSubmissions(hw)}
                                                    onEdit={() => handleEdit(hw)}
                                                    onArchive={() => handleArchive(hw)}
                                                    onSubmit={() => handleSubmit(hw)}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {pastDueHomework.length > 0 && (
                                    <div>
                                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                            <AlertCircle className="w-5 h-5 text-destructive" /> Past Due
                                        </h2>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            {pastDueHomework.map(hw => (
                                                <HomeworkCard
                                                    key={hw._id}
                                                    homework={hw}
                                                    statusBadge={getStatusBadge(hw)}
                                                    isTeacher={canCreate}
                                                    onDelete={() => handleDelete(hw._id)}
                                                    onViewSubmissions={() => handleViewSubmissions(hw)}
                                                    onEdit={() => handleEdit(hw)}
                                                    onArchive={() => handleArchive(hw)}
                                                    onSubmit={() => handleSubmit(hw)}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="archived">
                        {isLoading ? (
                            <div className="flex justify-center p-12">
                                <LoadingSpinner text="Loading archived homework..." />
                            </div>
                        ) : archivedHomework.length === 0 ? (
                            <EmptyState
                                icon={FileText}
                                title="No archived homework"
                                description="Homework older than 3 months is automatically archived."
                            />
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {archivedHomework.map(hw => (
                                    <HomeworkCard
                                        key={hw._id}
                                        homework={hw}
                                        statusBadge={<Badge variant="secondary">Archived</Badge>}
                                        isTeacher={canCreate}
                                        onDelete={() => handleDelete(hw._id)}
                                        onViewSubmissions={() => handleViewSubmissions(hw)}
                                        onEdit={() => handleEdit(hw)}
                                        onArchive={() => handleArchive(hw)}
                                        onSubmit={() => { }}
                                    />
                                ))}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            ) : (
                // Student view - simpler layout
                <>
                    {isLoading ? (
                        <div className="flex justify-center p-12">
                            <LoadingSpinner text="Loading your homework..." />
                        </div>
                    ) : homework.length === 0 ? (
                        <EmptyState
                            icon={FileText}
                            title="No homework assigned"
                            description="You don't have any assignments yet."
                        />
                    ) : (
                        <div className="space-y-8">
                            {activeHomework.length > 0 && (
                                <div>
                                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                        <Clock className="w-5 h-5 text-emerald-500" /> Due Soon
                                    </h2>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {activeHomework.map(hw => (
                                            <HomeworkCard
                                                key={hw._id}
                                                homework={hw}
                                                statusBadge={getStatusBadge(hw)}
                                                isTeacher={false}
                                                onSubmit={() => handleSubmit(hw)}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                            {pastDueHomework.length > 0 && (
                                <div>
                                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                        <AlertCircle className="w-5 h-5 text-destructive" /> Past Due
                                    </h2>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {pastDueHomework.map(hw => (
                                            <HomeworkCard
                                                key={hw._id}
                                                homework={hw}
                                                statusBadge={getStatusBadge(hw)}
                                                isTeacher={false}
                                                onSubmit={() => handleSubmit(hw)}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* Create/Edit Dialog */}
            <HomeworkForm
                key={selectedHomework?._id || 'new'}
                open={isCreateOpen}
                onOpenChange={(open) => {
                    setIsCreateOpen(open)
                    if (!open) setSelectedHomework(null)
                }}
                classes={classes}
                subjects={subjects}
                teachers={teachers}
                homework={selectedHomework}
                onSuccess={() => {
                    setIsCreateOpen(false)
                    setSelectedHomework(null)
                    fetchHomework()
                }}
            />

            {/* Submit Homework Dialog (Student) */}
            {selectedHomework && (
                <SubmissionForm
                    open={isSubmitOpen}
                    onOpenChange={setIsSubmitOpen}
                    homework={selectedHomework}
                    onSuccess={() => {
                        setIsSubmitOpen(false)
                        fetchHomework()
                    }}
                />
            )}

            {/* Review Submissions Dialog (Teacher) */}
            {selectedHomework && (
                <SubmissionReview
                    open={isReviewOpen}
                    onOpenChange={setIsReviewOpen}
                    homeworkId={selectedHomework._id}
                    maxPoints={selectedHomework.max_points}
                    onGraded={fetchHomework}
                />
            )}

            <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the homework
                            and all student submissions associated with it.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault()
                                executeDelete()
                            }}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            disabled={isDeleting}
                        >
                            {isDeleting ? "Deleting..." : "Delete Homework"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
