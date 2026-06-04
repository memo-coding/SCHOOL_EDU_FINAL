"use client"

import { useEffect, useState, useMemo, useCallback, useRef } from "react"
import { useRouter } from "next/navigation"
import { useLanguage } from "@/context/LanguageContext"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"
import { Pencil, Trash, BookOpen, Settings, Plus, Check, X, AlertCircle } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import api, { getToken } from "@/lib/axios"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import {
    fetchStudents,
    createStudent,
    updateStudent,
    deleteStudent,
    requestStudentDeletion,
    handleStudentDeletionRequest,
    setFilters,
    Student
} from "@/store/slices/studentSlice"
import { fetchAllDashboardData } from "@/store/slices/dashboardDataSlice"
import { LoadingSpinner, ErrorState } from "@/components/shared"
import { ROLES } from "@/config/constants"

// Extracted Components
import { StudentStats } from "./components/StudentStats"
import { StudentFilters } from "./components/StudentFilters"
import { CreateStudentDialog, UpdateStudentDialog } from "./components/StudentForms"
import { SubjectManagementDialog } from "./components/SubjectManagementDialog"
import { DeleteStudentDialog } from "./components/DeleteStudentDialog"
import { StudentSubjectCell } from "./components/StudentSubjectCell"

export interface StudentSubjects {
    [studentId: string]: any[]
}

export default function StudentsPage() {
    const { t, language, dir } = useLanguage()
    const dispatch = useAppDispatch()
    const {
        list: students,
        stats,
        loading,
        error,
        filters: contextFilters,
        pagination
    } = useAppSelector((state) => state.students)
    const { token, initialized, user } = useAppSelector((state) => state.auth)

    const pageCount = pagination.total_pages

    const { classes, subjects: availableSubjects } = useAppSelector((state) => state.dashboardData)
    const router = useRouter()


    const isAdmin = user?.role === ROLES.ADMIN
    const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN
    const isTeacher = user?.role === ROLES.TEACHER

    useEffect(() => {

        dispatch(fetchAllDashboardData())
    }, [dispatch])

    const [editingStudent, setEditingStudent] = useState<Student | null>(null)
    const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null)
    const [deletionReason, setDeletionReason] = useState("")
    const [isCreating, setIsCreating] = useState(false)
    const [createPassword, setCreatePassword] = useState("")

    // Form state
    const [formData, setFormData] = useState<any>({})

    // Subjects state  
    const [studentSubjects, setStudentSubjects] = useState<StudentSubjects>({})
    const [loadingSubjects, setLoadingSubjects] = useState<Set<string>>(new Set())

    // Subject management state
    const [managingSubjectsFor, setManagingSubjectsFor] = useState<{
        studentId: string
        classId: string
        className: string
    } | null>(null)
    const [selectedSubjectIds, setSelectedSubjectIds] = useState<Set<string>>(new Set<string>())
    const [initialSubjectIds, setInitialSubjectIds] = useState<Set<string>>(new Set<string>())
    const [loadingManagement, setLoadingManagement] = useState(false)

    // Local filter state for UI
    const [search, setSearch] = useState(contextFilters.search)
    const [debouncedSearch, setDebouncedSearch] = useState(contextFilters.search)

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search)
        }, 500)
        return () => clearTimeout(timer)
    }, [search])

    // Sync local filters with Redux
    useEffect(() => {
        dispatch(setFilters({ search: debouncedSearch, page: 1 }))
    }, [debouncedSearch, dispatch])

    // Fetch initial data
    useEffect(() => {
        if (!initialized || !token) {

            return;
        }

        const params: any = {
            page: contextFilters.page,
            limit: 10,
            search: contextFilters.search,
            academic_status: contextFilters.status,
            fee_status: contextFilters.fees,
            class_id: contextFilters.classId,
            include_stats: "true"
        }
        dispatch(fetchStudents(params))
    }, [dispatch, contextFilters.page, contextFilters.search, contextFilters.status, contextFilters.fees, contextFilters.classId, token, initialized])

    useEffect(() => {
        if (!token && !getToken()) {
            router.push("/login")
        }
    }, [token, router])

    const handleCreateClick = useCallback(() => {
        setFormData({
            username: "",
            email: "",
            personal_info: {
                first_name: "",
                last_name: "",
                phones: [{ number: "", type: "mobile" }],
                addresses: [{ address_line: "", type: "home" }]
            },
            role: "student",
            class_id: "",
            academic_status: "active",
            fee_status: "pending"
        })
        setCreatePassword("")
        setIsCreating(true)
    }, [])

    const handleSaveCreate = useCallback(async (userData: any, studentData: any) => {
        try {
            await dispatch(createStudent({ userData, studentData })).unwrap()
            toast.success(t("studentCreated") || "Student created successfully")
            setIsCreating(false)
            setCreatePassword("")
            dispatch(fetchStudents({ ...contextFilters, include_stats: "true" }))
        } catch (error: any) {
            console.error("Failed to create student", error)
            toast.error(error?.message || error?.response?.data?.message || t("failedToCreateStudent") || "Failed to create student")
        }
    }, [dispatch, contextFilters, t])

    const handleUpdateClick = useCallback((student: Student) => {
        setEditingStudent(student)
        setFormData({
            ...JSON.parse(JSON.stringify(student)),
            first_name: student.user_id?.personal_info?.first_name || "",
            last_name: student.user_id?.personal_info?.last_name || "",
            email: student.user_id?.email || "",
            phone: student.user_id?.personal_info?.phones?.[0]?.number || ""
        })
    }, []);

    const handleDeleteClick = useCallback((studentId: string) => {
        setDeletingStudentId(studentId)
    }, []);

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingStudentId) return
        try {
            if (isAdmin) {
                await dispatch(requestStudentDeletion({ id: deletingStudentId, reason: deletionReason })).unwrap()
                toast.success(t("deletionRequestSubmitted") || "Deletion request submitted successfully")
            } else {
                await dispatch(deleteStudent(deletingStudentId)).unwrap()
                toast.success(t("studentDeleted") || "Student deleted successfully")
            }
            setDeletingStudentId(null)
            setDeletionReason("")
        } catch (error: any) {
            console.error("Failed to delete student", error)
            toast.error(error?.message || error?.response?.data?.message || t("failedToDeleteStudent") || "Failed to delete student")
        }
    }, [deletingStudentId, dispatch, isAdmin, deletionReason, t]);

    const handleSaveUpdate = useCallback(async (data: any) => {
        if (!editingStudent) return
        try {
            const updatePayload: Record<string, any> = {
                first_name: data.first_name,
                last_name: data.last_name,
                email: data.email,
                phone: data.phone,
                whatsapp_notification_phone: data.whatsapp_notification_phone,
                class_id: data.class_id,
                academic_status: data.academic_status,
                fee_status: data.fee_status
            }

            await dispatch(updateStudent({ id: editingStudent._id, data: updatePayload })).unwrap()
            toast.success(t("studentUpdated") || "Student updated successfully")
            setEditingStudent(null)
        } catch (error: any) {
            console.error("Failed to update student", error)
            toast.error(error?.message || error?.response?.data?.message || t("failedToUpdateStudent") || "Failed to update student")
        }
    }, [editingStudent, dispatch, t]);

    const fetchStudentSubjects = useCallback(async (studentId: string, force = false) => {
        if (!force && studentSubjects[studentId]) return
        setLoadingSubjects(prev => new Set(prev).add(studentId))
        try {
            const res = await api.get(`/students/${studentId}/subjects`)
            if (res.data.success) {
                setStudentSubjects(prev => ({
                    ...prev,
                    [studentId]: res.data.data.subjects || []
                }))
            }
        } catch (error) {
            console.error(error)
        } finally {
            setLoadingSubjects(prev => {
                const updated = new Set(prev)
                updated.delete(studentId)
                return updated
            })
        }
    }, [studentSubjects])

    const handleManageSubjects = useCallback(async (student: Student) => {
        try {
            if (!student.class_id) return
            const classId = student.class_id?._id || student.class_id
            const fullName = student.user_id?.personal_info ?
                `${student.user_id.personal_info.first_name} ${student.user_id.personal_info.last_name}` :
                student.student_code

            setManagingSubjectsFor({
                studentId: student._id,
                classId: classId as string,
                className: fullName
            })

            setLoadingManagement(true)
            const res = await api.get(`/students/${student._id}/subjects`)
            if (res.data.success) {
                const currentSubjects = res.data.data.subjects || []
                setStudentSubjects(prev => ({ ...prev, [student._id]: currentSubjects }))
                const currentIds = new Set<string>(currentSubjects.map((s: any) => s.subject_id._id))
                setSelectedSubjectIds(currentIds)
                setInitialSubjectIds(currentIds)
            }
        } catch (error) {
            console.error('Failed to open subject management:', error)
        } finally {
            setLoadingManagement(false)
        }
    }, [])

    const handleSubjectToggle = useCallback((subjectId: string, checked: boolean) => {
        setSelectedSubjectIds(prev => {
            const next = new Set(prev)
            if (checked) next.add(subjectId)
            else next.delete(subjectId)
            return next
        })
    }, [])

    const handleSaveSubjects = useCallback(async () => {
        if (!managingSubjectsFor) return
        const { studentId } = managingSubjectsFor

        setLoadingManagement(true)
        try {
            const toAdd = Array.from(selectedSubjectIds).filter(id => !initialSubjectIds.has(id))
            const toRemove = Array.from(initialSubjectIds).filter(id => !selectedSubjectIds.has(id))

            const addPromises = toAdd.map(subjectId =>
                api.post(`/students/${studentId}/subjects`, { subject_id: subjectId })
            )

            const removePromises = toRemove.map(subjectId =>
                api.delete(`/students/${studentId}/subjects/${subjectId}`)
            )

            await Promise.all([...addPromises, ...removePromises])
            await fetchStudentSubjects(studentId, true)
            setManagingSubjectsFor(null)
            toast.success(t("subjectsUpdated") || "Subjects updated successfully")
        } catch (error: any) {
            console.error(error)
            toast.error(error.response?.data?.message || "Failed to update subjects")
        } finally {
            setLoadingManagement(false)
        }
    }, [managingSubjectsFor, selectedSubjectIds, initialSubjectIds, fetchStudentSubjects, t])

    const handleActionOnDeletionRequest = useCallback(async (id: string, action: 'approved' | 'rejected') => {
        try {
            await dispatch(handleStudentDeletionRequest({ id, action })).unwrap()
            toast.success(action === 'approved' ? t("studentDeleted") || "Student deleted successfully" : t("requestRejected") || "Request rejected")
        } catch (error) {
            console.error("Failed to handle deletion request", error)
        }
    }, [dispatch, t])

    const columns = useMemo(() => {
        const baseColumns: ColumnDef<Student>[] = [
            {
                accessorKey: "student_code",
                header: t("studentCode"),
                cell: ({ row }) => (
                    <div className="flex flex-col">
                        <div className="font-medium">{String(row.getValue("student_code") || '')}</div>
                        {row.original.deletion_request?.status === 'pending' && (
                            <div className="flex items-center gap-1 text-[10px] text-orange-500 font-bold animate-pulse">
                                <AlertCircle className="w-3 h-3" />
                                {language === 'ar' ? 'حذف معلق' : 'PENDING DELETE'}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                id: "full_name",
                header: t("fullName"),
                cell: ({ row }) => {
                    const personalInfo = row.original.user_id?.personal_info
                    if (!personalInfo) return <div>N/A</div>
                    return <div>{`${personalInfo.first_name || ''} ${personalInfo.last_name || ''}`}</div>
                },
            },
            {
                id: "email",
                header: t("emailAddress"),
                cell: ({ row }) => <div>{row.original.user_id?.email || 'N/A'}</div>,
            },
            {
                id: "phone",
                header: t("phoneNumber") || "Phone",
                cell: ({ row }) => {
                    const phone = row.original.user_id?.personal_info?.phones?.[0]?.number
                    return <div>{phone || 'N/A'}</div>
                },
            },
            {
                id: "class_name",
                header: t("classes"),
                cell: ({ row }) => {
                    const classObj = row.original.class_id
                    if (!classObj) return <div className="text-muted-foreground italic">{language === 'ar' ? 'غير معين' : 'Unassigned'}</div>
                    return <div>{classObj.class_name || 'N/A'}</div>
                },
            },
            {
                accessorKey: "academic_status",
                header: t("status"),
                cell: ({ row }) => <div className="capitalize">{String(row.getValue("academic_status") || '')}</div>,
            },
            {
                accessorKey: "fee_status",
                header: t("fees"),
                cell: ({ row }) => <div className="capitalize">{String(row.getValue("fee_status") || '')}</div>,
            },
            {
                id: "absences",
                header: t("absences"),
                cell: ({ row }) => {
                    const absences = row.original.total_absences || 0
                    return (
                        <div className="flex items-center gap-2">
                            <span className={absences > 5 ? "text-red-500 font-bold" : ""}>{absences}</span>
                        </div>
                    )
                },
            },
            {
                id: "attendance_days",
                header: t("attendance"),
                cell: ({ row }) => {
                    const daysPresent = row.original.days_present || 0
                    const enrollmentDate = row.original.enrollment_date || row.original.createdAt
                    const start = new Date(enrollmentDate)
                    const enrollmentLabel = start.toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                    return (
                        <div className="flex flex-col">
                            <span className="font-medium text-teal-600 dark:text-teal-400">{daysPresent} {t("days")} {t("present")}</span>
                            <span className="text-[10px] text-muted-foreground">since {enrollmentLabel}</span>
                        </div>
                    )
                },
            },
            {
                id: "subjects",
                header: t("subjects"),
                cell: ({ row }) => (
                    <StudentSubjectCell
                        student={row.original}
                        subjects={studentSubjects[row.original._id]}
                        isLoading={loadingSubjects.has(row.original._id)}
                        onFetchSubjects={(id) => fetchStudentSubjects(id)}
                        onManageSubjects={isTeacher ? undefined : handleManageSubjects}
                    />
                ),
            },
            {
                id: "actions",
                header: "Actions",
                cell: ({ row }) => {
                    const student = row.original
                    const isPendingDelete = student.deletion_request?.status === 'pending'

                    return (
                        <div className="flex gap-2">
                            <Button variant="ghost" size="icon" onClick={() => handleUpdateClick(student)}><Pencil className="h-4 w-4" /></Button>

                            {isSuperAdmin ? (
                                isPendingDelete ? (
                                    <div className="flex gap-1">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                            onClick={() => handleActionOnDeletionRequest(student._id, 'approved')}
                                            title={t("approveDeletion") || "Approve Deletion"}
                                        >
                                            <Check className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                            onClick={() => handleActionOnDeletionRequest(student._id, 'rejected')}
                                            title={t("rejectDeletion") || "Reject Deletion"}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ) : (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleDeleteClick(student._id)}
                                        title={t("delete") || "Delete"}
                                    >
                                        <Trash className="h-4 w-4 text-red-500" />
                                    </Button>
                                )
                            ) : (
                                isPendingDelete ? (
                                    <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20 dark:border-yellow-800/40">
                                        {t("deletionPending") || "Pending"}
                                    </Badge>
                                ) : (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleDeleteClick(student._id)}
                                        title={t("requestDeletion") || "Request Deletion"}
                                    >
                                        <Trash className="h-4 w-4 text-orange-500" />
                                    </Button>
                                )
                            )}
                        </div>
                    )
                },
            },
        ]

        if (isTeacher) {
            return baseColumns.filter(col => col.id !== 'actions');
        }
        return baseColumns;
    }, [t, language, studentSubjects, loadingSubjects, fetchStudentSubjects, handleManageSubjects, handleUpdateClick, handleDeleteClick, isSuperAdmin, handleActionOnDeletionRequest, isTeacher])

    if (error && students.length === 0) {
        return (
            <div className="p-6">
                <ErrorState
                    title="Failed to load students"
                    message={error}
                    onRetry={() => dispatch(fetchStudents({ ...contextFilters, include_stats: "true" }))}
                />
            </div>
        )
    }

    return (
        <div className="p-6 font-sans relative" dir={dir}>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">{language === 'ar' ? 'لوحة معلومات الطلاب' : 'Students Dashboard'}</h1>
                {!isTeacher && (
                    <Button onClick={handleCreateClick}><Plus className="mr-2 h-4 w-4" /> {language === 'ar' ? 'إنشاء طالب' : 'Create Student'}</Button>
                )}
            </div>

            <StudentStats stats={stats} />

            <StudentFilters
                search={search}
                onSearchChange={setSearch}
                onSearchClear={() => setSearch("")}
                classes={classes}
            />

            <div className="relative">
                {loading && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/50 backdrop-blur-sm rounded-lg">
                        <LoadingSpinner />
                    </div>
                )}
                <DataTable
                    columns={columns}
                    data={students}
                    pageCount={pageCount}
                    currentPage={contextFilters.page}
                    onPageChange={(p) => dispatch(setFilters({ page: p }))}
                />
            </div>

            <CreateStudentDialog
                isCreating={isCreating}
                setIsCreating={setIsCreating}
                classes={classes}
                handleSaveCreate={handleSaveCreate}
                loading={loading}
                language={language}
            />

            <UpdateStudentDialog
                editingStudent={editingStudent}
                setEditingStudent={setEditingStudent}
                classes={classes}
                handleSaveUpdate={handleSaveUpdate}
                loading={loading}
                language={language}
            />

            <DeleteStudentDialog
                isOpen={!!deletingStudentId}
                onOpenChange={(open) => !open && setDeletingStudentId(null)}
                onConfirm={handleConfirmDelete}
                isAdmin={isAdmin}
                reason={deletionReason}
                onReasonChange={setDeletionReason}
                loading={loading}
            />

            <SubjectManagementDialog
                isOpen={!!managingSubjectsFor}
                onOpenChange={(open) => !open && setManagingSubjectsFor(null)}
                studentName={managingSubjectsFor?.className}
                availableSubjects={availableSubjects}
                selectedSubjectIds={selectedSubjectIds}
                onSubjectToggle={handleSubjectToggle}
                onSave={handleSaveSubjects}
                isLoading={loadingManagement}
                isSaving={loadingManagement}
            />
        </div>
    )
}
