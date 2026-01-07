"use client"

import { useEffect, useState, useMemo, useCallback, useRef } from "react"
import { useRouter } from "next/navigation"
import { useLanguage } from "../../../context/LanguageContext"
import { ColumnDef, Row } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"
import { Pencil, Trash, AlertCircle, BookOpen, Settings, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import api from "@/lib/axios"
import { useStudents, Student, StudentSubjects } from "../../../context/StudentContext"
import { useDashboardData } from "../../../context/DashboardDataContext"

// Extracted Components
import { StudentStats } from "./components/StudentStats"
import { StudentFilters } from "./components/StudentFilters"
import { CreateStudentDialog, UpdateStudentDialog } from "./components/StudentForms"
import { SubjectManagementDialog } from "./components/SubjectManagementDialog"
import { DeleteStudentDialog } from "./components/DeleteStudentDialog"

interface Subject {
    subject_id: {
        _id: string
        subject_name: string
        subject_code: string
        credits: number
    }
    _id: string
}

export default function StudentsPage() {
    const { t, language, dir } = useLanguage()
    const {
        students,
        stats,
        loading,
        error,
        filters: contextFilters,
        pageCount,
        setFilters: setContextFilters,
        createStudent,
        updateStudent,
        deleteStudent,
        setError
    } = useStudents()

    const { classes, subjects: availableSubjects } = useDashboardData()
    const router = useRouter()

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

    // Sync local filters with context
    useEffect(() => {
        setContextFilters(prev => {
            if (prev.search === debouncedSearch && prev.page === 1) return prev
            return { ...prev, search: debouncedSearch, page: 1 }
        })
    }, [debouncedSearch, setContextFilters])

    useEffect(() => {
        const token = localStorage.getItem("token")
        if (!token) {
            router.push("/login")
        }
    }, [router])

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
            await createStudent({
                username: formData.username,
                email: formData.email,
                password: createPassword,
                role: 'student',
                personal_info: formData.personal_info
            }, {
                class_id: formData.class_id,
                academic_status: formData.academic_status,
                fee_status: formData.fee_status
            })
            setIsCreating(false)
        } catch (error) {
            console.error(error)
        }
    }, [formData, createPassword, createStudent]);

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
            await deleteStudent(deletingStudentId)
        } catch (error) {
            console.error(error)
        } finally {
            setDeletingStudentId(null)
        }
    }, [deletingStudentId, deleteStudent]);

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

            await updateStudent(editingStudent._id, updatePayload)
            setEditingStudent(null)
        } catch (error) {
            console.error(error)
        }
    }, [editingStudent, formData, updateStudent]);

    const studentSubjectsRef = useRef(studentSubjects)
    const loadingSubjectsRef = useRef(loadingSubjects)

    useEffect(() => {
        studentSubjectsRef.current = studentSubjects
    }, [studentSubjects])

    useEffect(() => {
        loadingSubjectsRef.current = loadingSubjects
    }, [loadingSubjects])

    const fetchStudentSubjects = useCallback(async (studentId: string, forceRefresh = false) => {
        if (!studentId) return []
        if ((!forceRefresh && studentSubjectsRef.current[studentId]) || loadingSubjectsRef.current.has(studentId)) {
            return studentSubjectsRef.current[studentId] || []
        }
        try {
            setLoadingSubjects(prev => new Set(prev).add(studentId))
            const response = await api.get(`/students/${studentId}/details`)
            if (response.data.success && response.data.data.subjects) {
                const resultSubjects = response.data.data.subjects
                setStudentSubjects(prev => ({ ...prev, [studentId]: resultSubjects }))
                return resultSubjects
            } else {
                setStudentSubjects(prev => ({ ...prev, [studentId]: [] }))
                return []
            }
        } catch (error) {
            console.error('Failed to fetch student subjects:', error)
            setStudentSubjects(prev => ({ ...prev, [studentId]: [] }))
            return []
        } finally {
            setLoadingSubjects(prev => {
                const next = new Set(prev)
                next.delete(studentId)
                return next
            })
        }
    }, [studentSubjectsRef, loadingSubjectsRef]);

    const handleManageSubjects = useCallback(async (student: Student) => {
        try {
            if (!student.class_id) {
                setError("Student has no assigned class")
                return
            }
            const classId = student.class_id._id || student.class_id
            const fullName = student.user_id?.personal_info ?
                `${student.user_id.personal_info.first_name} ${student.user_id.personal_info.last_name}` :
                student.student_code

            setManagingSubjectsFor({
                studentId: student._id,
                classId: classId as string,
                className: fullName
            })

            const currentSubjects = await fetchStudentSubjects(student._id, true) || []
            const currentIds = new Set<string>(currentSubjects.map((s: any) => s.subject_id._id))
            setSelectedSubjectIds(currentIds)
            setInitialSubjectIds(currentIds)
        } catch (error) {
            console.error('Failed to open subject management:', error)
            setError(error instanceof Error ? error.message : "Failed to open subject management")
        }
    }, [setError, fetchStudentSubjects]);

    const handleSubjectToggle = useCallback((subjectId: string, checked: boolean) => {
        setSelectedSubjectIds(prev => {
            const next = new Set(prev)
            if (checked) next.add(subjectId)
            else next.delete(subjectId)
            return next
        })
    }, []);

    const handleSaveSubjects = useCallback(async () => {
        if (!managingSubjectsFor) return
        setLoadingManagement(true)
        try {
            const studentId = managingSubjectsFor.studentId
            const toAdd = [...selectedSubjectIds].filter(id => !initialSubjectIds.has(id))
            const toRemove = [...initialSubjectIds].filter(id => !selectedSubjectIds.has(id))

            const addPromises = toAdd.map(subjectId =>
                api.post(`/students/${studentId}/subjects`, { subject_id: subjectId })
            )

            const currentSubjects = studentSubjects[studentId] || []
            const removePromises = toRemove.map(subjectId => {
                const enrollment = currentSubjects.find((s: any) => s.subject_id._id === subjectId)
                if (!enrollment) return Promise.resolve()
                return api.delete(`/students/${studentId}/subjects/${enrollment._id}`)
            })

            await Promise.all([...addPromises, ...removePromises])
            await fetchStudentSubjects(studentId, true)
            setManagingSubjectsFor(null)
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to save subjects")
        } finally {
            setLoadingManagement(false)
        }
    }, [managingSubjectsFor, selectedSubjectIds, initialSubjectIds, studentSubjects, fetchStudentSubjects, setError]);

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
            cell: ({ row }) => <div>{row.original.class_id?.class_name || 'N/A'}</div>,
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
                        <span className="font-medium text-[#0d9488]">{daysPresent} {t("days")} {t("present")}</span>
                        <span className="text-[10px] text-muted-foreground">since {enrollmentLabel}</span>
                    </div>
                )
            },
        },
        {
            id: "subjects",
            header: t("subjects"),
            cell: ({ row }) => {
                const student = row.original
                const subjects = studentSubjects[student._id]
                const isLoading = loadingSubjects.has(student._id)
                return (
                    <DropdownMenu onOpenChange={(open) => open && !subjects && fetchStudentSubjects(student._id)}>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open subjects menu</span>
                                {isLoading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" /> : <BookOpen className="h-4 w-4" />}
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[280px]">
                            <DropdownMenuLabel>Enrolled Subjects</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {isLoading ? <div className="p-2 text-sm text-center text-muted-foreground">Loading subjects...</div> :
                                !subjects || subjects.length === 0 ? <div className="p-2 text-sm text-center text-muted-foreground">No subjects enrolled</div> :
                                    subjects.map((sub: any, index: number) => (
                                        <DropdownMenuItem key={index}>
                                            <div className="flex flex-col gap-1 w-full">
                                                <span className="font-medium text-sm">{sub.subject_id.subject_name}</span>
                                                <span className="text-xs text-muted-foreground">{sub.subject_id.subject_code} • {sub.subject_id.credits} credits</span>
                                            </div>
                                        </DropdownMenuItem>
                                    ))}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleManageSubjects(student); }}>
                                <Settings className="mr-2 h-4 w-4" /> Manage Subjects
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            },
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
            <div className="p-4">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            </div>
        )
    }

    const hasActiveFilters = search || contextFilters.status || contextFilters.fees || contextFilters.classId

    return (
        <div className="p-6 font-sans" dir={dir}>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">{language === 'ar' ? 'لوحة معلومات الطلاب' : 'Students Dashboard'}</h1>
                <Button onClick={handleCreateClick}><Plus className="mr-2 h-4 w-4" /> {language === 'ar' ? 'إنشاء طالب' : 'Create Student'}</Button>
            </div>

            <StudentStats stats={stats} />

            <StudentFilters
                search={search}
                onSearchChange={setSearch}
                onSearchClear={() => setSearch("")}
                filters={contextFilters}
                onFilterChange={setContextFilters}
                classes={classes}
                hasActiveFilters={!!hasActiveFilters}
                onReset={() => {
                    setSearch("")
                    setContextFilters({ status: "", fees: "", classId: "", search: "", page: 1 })
                }}
            />

            <div className="relative">
                {loading && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/50 backdrop-blur-sm">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                    </div>
                )}
                <DataTable
                    columns={columns}
                    data={students}
                    pageCount={pageCount}
                    currentPage={contextFilters.page}
                    onPageChange={(p) => setContextFilters(prev => ({ ...prev, page: p }))}
                />
            </div>

            <CreateStudentDialog
                isCreating={isCreating}
                setIsCreating={setIsCreating}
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
                isLoading={loadingSubjects.has(managingSubjectsFor?.studentId || '')}
                isSaving={loadingManagement}
            />
        </div>
    )
}
