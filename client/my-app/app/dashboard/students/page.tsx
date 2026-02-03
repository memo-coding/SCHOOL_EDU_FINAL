"use client"

import { useEffect, useState, useMemo, useCallback, useRef } from "react"
import { useRouter } from "next/navigation"
import { useLanguage } from "../../../context/LanguageContext"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"
import { Pencil, Trash, BookOpen, Settings, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import api from "@/lib/axios"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import {
    fetchStudents,
    createStudent,
    updateStudent,
    deleteStudent,
    setFilters,
    Student
} from "@/store/slices/studentSlice"
import { fetchAllDashboardData } from "@/store/slices/dashboardDataSlice"
import { LoadingSpinner, ErrorState } from "@/components/shared"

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
    const { token, initialized } = useAppSelector((state) => state.auth)

    const pageCount = pagination.total_pages

    const { classes, subjects: availableSubjects } = useAppSelector((state) => state.dashboardData)
    const router = useRouter()

    useEffect(() => {
        dispatch(fetchAllDashboardData())
    }, [dispatch])

    const [editingStudent, setEditingStudent] = useState<Student | null>(null)
    const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null)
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
        if (!initialized || !token) return;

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
    }, [dispatch, contextFilters, token, initialized])

    useEffect(() => {
        if (!token && !localStorage.getItem("token")) {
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

    const handleSaveCreate = useCallback(async () => {
        try {
            const userData = {
                username: formData.username,
                email: formData.email,
                password: createPassword,
                role: "student",
                personal_info: formData.personal_info
            }
            const studentData = {
                class_id: formData.class_id,
                academic_status: "active",
                fee_status: "pending"
            }

            await dispatch(createStudent({ userData, studentData })).unwrap()
            setIsCreating(false)
            setFormData({})
            setCreatePassword("")
            dispatch(fetchStudents({ ...contextFilters, include_stats: "true" }))
        } catch (error) {
            console.error("Failed to create student", error)
        }
    }, [formData, createPassword, dispatch, contextFilters])

    const handleUpdateClick = useCallback((student: Student) => {
        setEditingStudent(student)
        setFormData(JSON.parse(JSON.stringify(student)))
    }, []);

    const handleDeleteClick = useCallback((studentId: string) => {
        setDeletingStudentId(studentId)
    }, []);

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingStudentId) return
        try {
            await dispatch(deleteStudent(deletingStudentId)).unwrap()
            setDeletingStudentId(null)
        } catch (error) {
            console.error("Failed to delete student", error)
        }
    }, [deletingStudentId, dispatch]);

    const handleSaveUpdate = useCallback(async () => {
        if (!editingStudent) return
        try {
            const updatePayload: Record<string, any> = {}
            if (formData.class_id) {
                const classId = typeof formData.class_id === 'object' ? formData.class_id._id : formData.class_id
                if (classId) updatePayload.class_id = classId
            }
            if (formData.academic_status) updatePayload.academic_status = formData.academic_status
            if (formData.fee_status) updatePayload.fee_status = formData.fee_status

            await dispatch(updateStudent({ id: editingStudent._id, data: updatePayload })).unwrap()
            setEditingStudent(null)
            setFormData({})
        } catch (error) {
            console.error("Failed to update student", error)
        }
    }, [editingStudent, formData, dispatch]);

    const fetchStudentSubjects = useCallback(async (studentId: string, force = false) => {
        if (!force && studentSubjects[studentId]) return
        setLoadingSubjects(prev => new Set(prev).add(studentId))
        try {
            const res = await api.get(`/students/${studentId}/subjects`)
            if (res.data.success) {
                setStudentSubjects(prev => ({
                    ...prev,
                    [studentId]: res.data.data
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
            const classId = (student.class_id as any)._id || student.class_id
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
                const currentSubjects = res.data.data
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

    const columns: ColumnDef<Student>[] = useMemo(() => [
        {
            accessorKey: "student_code",
            header: t("studentCode"),
            cell: ({ row }) => <div className="font-medium">{String(row.getValue("student_code") || '')}</div>,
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
            id: "class_name",
            header: t("classes"),
            cell: ({ row }) => {
                const classObj = row.original.class_id as any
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
                const absences = (row.original as any).total_absences || 0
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
                const daysPresent = (row.original as any).days_present || 0
                const enrollmentDate = row.original.enrollment_date || row.original.createdAt
                const start = new Date(enrollmentDate)
                const enrollmentLabel = start.toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                return (
                    <div className="flex flex-col">
                        <span className="font-medium text-[#0d9488]">{daysPresent} {t("days")} {t("present")}</span>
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
                    onManageSubjects={handleManageSubjects}
                />
            ),
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => (
                <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleUpdateClick(row.original)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(row.original._id)}><Trash className="h-4 w-4 text-red-500" /></Button>
                </div>
            ),
        },
    ], [t, language, studentSubjects, loadingSubjects, fetchStudentSubjects, handleManageSubjects, handleUpdateClick, handleDeleteClick])

    if (error) {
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
                <Button onClick={handleCreateClick}><Plus className="mr-2 h-4 w-4" /> {language === 'ar' ? 'إنشاء طالب' : 'Create Student'}</Button>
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
                setIsCreating={(val) => setIsCreating(val as boolean)}
                formData={formData}
                setFormData={setFormData}
                createPassword={createPassword}
                setCreatePassword={setCreatePassword}
                classes={classes}
                handleSaveCreate={handleSaveCreate}
                loading={loading}
            />

            <UpdateStudentDialog
                editingStudent={editingStudent}
                setEditingStudent={setEditingStudent}
                formData={formData}
                setFormData={setFormData}
                classes={classes}
                handleSaveUpdate={handleSaveUpdate}
            />

            <DeleteStudentDialog
                isOpen={!!deletingStudentId}
                onOpenChange={(open) => !open && setDeletingStudentId(null)}
                onConfirm={handleConfirmDelete}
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
