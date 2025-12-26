"use client"

import { useEffect, useState, useMemo, useCallback } from "react"
import { useRouter } from "next/navigation"
import { ColumnDef, Row } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"

import { MoreHorizontal, Pencil, Trash, AlertCircle, ChevronDown, Check, Users, GraduationCap, School, ShieldAlert, BookOpen, Settings, X } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

interface Address {
    address_line: string
    type: string
}

interface Phone {
    number: string
    type: string
}

interface PersonalInfo {
    first_name: string
    last_name: string
    phones: Phone[]
    addresses: Address[]
}

interface UserInfo {
    _id: string
    username: string
    email: string
    personal_info: PersonalInfo
}

interface ClassInfo {
    _id: string
    class_name: string
    grade: string
    section: string
    academic_year: string
}

interface BaseSubject {
    _id: string
    subject_name: string
    subject_code: string
    credits: number
}

interface Subject {
    _id: string // This is the ID of the enrollment/assignment record (StudentSubject)
    subject_id: BaseSubject
    status: string
    teachers?: unknown[]
    academic_year?: string
}

interface StudentSubjects {
    [studentId: string]: Subject[]
}

interface Student {
    _id: string
    student_code: string
    user_id: UserInfo
    class_id: ClassInfo
    academic_status: string
    fee_status: string
    enrollment_date: string
    total_absences?: number
}

export default function StudentsPage() {
    const [students, setStudents] = useState<Student[]>([])
    const [classes, setClasses] = useState<ClassInfo[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()

    const [editingStudent, setEditingStudent] = useState<Student | null>(null)
    const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null)

    // Form state for editing
    const [formData, setFormData] = useState<any>({}) // Use any here temporarily to avoid complex intersection issues during update

    // Subjects state  
    const [studentSubjects, setStudentSubjects] = useState<StudentSubjects>({})
    const [loadingSubjects, setLoadingSubjects] = useState<Set<string>>(new Set())


    // Subject management state
    const [managingSubjectsFor, setManagingSubjectsFor] = useState<{
        studentId: string
        classId: string
        className: string
    } | null>(null)
    const [availableSubjects, setAvailableSubjects] = useState<BaseSubject[]>([])
    const [selectedSubjectIds, setSelectedSubjectIds] = useState<Set<string>>(new Set<string>())
    const [initialSubjectIds, setInitialSubjectIds] = useState<Set<string>>(new Set<string>())
    const [loadingManagement, setLoadingManagement] = useState(false)

    // Filter state
    type FilterKey = 'student_code' | 'name' | 'email' | 'class_name' | 'academic_status' | 'fee_status'
    const [filters, setFilters] = useState<Record<FilterKey, string>>({
        student_code: "",
        name: "",
        email: "",
        class_name: "",
        academic_status: "",
        fee_status: ""
    })
    const [searchQueries, setSearchQueries] = useState<Record<FilterKey, string>>({
        student_code: "",
        name: "",
        email: "",
        class_name: "",
        academic_status: "",
        fee_status: ""
    })

    // Extract all unique values for each filter category
    const filterOptions = useMemo(() => {
        const options = {
            student_code: new Set<string>(),
            name: new Set<string>(),
            email: new Set<string>(),
            class_name: new Set<string>(),
            academic_status: new Set<string>(),
            fee_status: new Set<string>()
        }

        students.forEach(s => {
            if (s.student_code) options.student_code.add(s.student_code)

            const fullName = s.user_id?.personal_info ? `${s.user_id.personal_info.first_name || ''} ${s.user_id.personal_info.last_name || ''}`.trim() : ''
            if (fullName) options.name.add(fullName)

            if (s.user_id?.email) options.email.add(s.user_id.email)

            if (s.class_id?.class_name) options.class_name.add(s.class_id.class_name)

            if (s.academic_status) options.academic_status.add(s.academic_status)
            if (s.fee_status) options.fee_status.add(s.fee_status)
        })

        return {
            student_code: Array.from(options.student_code),
            name: Array.from(options.name),
            email: Array.from(options.email),
            class_name: Array.from(options.class_name),
            academic_status: Array.from(options.academic_status),
            fee_status: Array.from(options.fee_status)
        }
    }, [students])

    // Filter students based on all active filters
    const filteredStudents = useMemo(() => {
        return students.filter(student => {
            const fullName = student.user_id?.personal_info ? `${student.user_id.personal_info.first_name || ''} ${student.user_id.personal_info.last_name || ''}`.trim() : ''

            const matchesCode = !filters.student_code || student.student_code === filters.student_code
            const matchesName = !filters.name || fullName === filters.name
            const matchesEmail = !filters.email || student.user_id?.email === filters.email
            const matchesClass = !filters.class_name || student.class_id?.class_name === filters.class_name
            const matchesAcademicStatus = !filters.academic_status || student.academic_status === filters.academic_status
            const matchesFeeStatus = !filters.fee_status || student.fee_status === filters.fee_status

            return matchesCode && matchesName && matchesEmail && matchesClass && matchesAcademicStatus && matchesFeeStatus
        })
    }, [students, filters])

    const stats = useMemo(() => {
        const totalStudents = students.length
        const active = students.filter(s => s.academic_status === 'active').length
        const graduated = students.filter(s => s.academic_status === 'graduated').length
        const suspended = students.filter(s => s.academic_status === 'suspended').length

        return { totalStudents, active, graduated, suspended }
    }, [students])



    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem("token")
                if (!token) {
                    router.push("/login")
                    return
                }

                // Fetch both students and classes
                const [studentsResponse, classesResponse] = await Promise.all([
                    fetch("/api/students?limit=1000", {
                        headers: { Authorization: `Bearer ${token}` },
                    }),
                    fetch("/api/classes?limit=1000", {
                        headers: { Authorization: `Bearer ${token}` },
                    })
                ])

                if (!studentsResponse.ok) {
                    throw new Error("Failed to fetch students")
                }
                if (!classesResponse.ok) {
                    throw new Error("Failed to fetch classes")
                }

                const studentsResult = await studentsResponse.json()
                const classesResult = await classesResponse.json()

                if (studentsResult.success && studentsResult.data && Array.isArray(studentsResult.data.students)) {
                    setStudents(studentsResult.data.students)
                } else {
                    console.error("Unexpected students response format", studentsResult)
                    setError("Unexpected response format")
                }

                if (classesResult.success && classesResult.data && Array.isArray(classesResult.data.classes)) {
                    setClasses(classesResult.data.classes)
                }
            } catch (err) {
                if (err instanceof Error) {
                    setError(err.message)
                } else {
                    setError("An unknown error occurred")
                }
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [router])

    const handleUpdateClick = useCallback((student: Student) => {
        setEditingStudent(student)
        setFormData(JSON.parse(JSON.stringify(student))) // Deep copy
    }, []);

    const handleDeleteClick = useCallback((studentId: string) => {
        setDeletingStudentId(studentId)
    }, []);

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingStudentId) return

        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/students/${deletingStudentId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })

            if (!response.ok) {
                throw new Error("Failed to delete student")
            }

            setStudents(prev => prev.filter(s => s._id !== deletingStudentId))
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to delete student")
        } finally {
            setDeletingStudentId(null)
        }
    }, [deletingStudentId, setError]);

    const handleSaveUpdate = useCallback(async () => {
        if (!editingStudent) return

        try {
            const token = localStorage.getItem("token")
            // Only send fields that can be updated by the backend
            const updatePayload: Record<string, any> = {}

            // Extract class_id properly - it might be an object or a string
            if (formData.class_id) {
                const classId = typeof formData.class_id === 'object' ? formData.class_id._id : formData.class_id
                if (classId) updatePayload.class_id = classId
            }

            if (formData.academic_status) updatePayload.academic_status = formData.academic_status
            if (formData.fee_status) updatePayload.fee_status = formData.fee_status

            const response = await fetch(`/api/students/${editingStudent._id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(updatePayload)
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => null)
                console.error("Update failed:", response.status, errorData)
                throw new Error(errorData?.message || `Failed to update student: ${response.status} ${response.statusText}`)
            }

            const result = await response.json()
            if (result.success) {
                setStudents(prev => prev.map(s => s._id === editingStudent._id ? result.data.student : s))
                setEditingStudent(null)
            }
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to update student")
        }
    }, [editingStudent, formData, setError]);

    // Fetch subjects for a student
    const fetchStudentSubjects = useCallback(async (studentId: string, forceRefresh = false) => {
        if (!studentId) {
            console.error("fetchStudentSubjects called with empty studentId")
            return []
        }

        if ((!forceRefresh && studentSubjects[studentId]) || loadingSubjects.has(studentId)) {
            return studentSubjects[studentId] || []
        }

        try {
            setLoadingSubjects(prev => new Set(prev).add(studentId))
            const token = localStorage.getItem("token")

            const detailsResponse = await fetch(
                `/api/students/${studentId}/details`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                    cache: 'no-store'
                }
            )

            if (!detailsResponse.ok) {
                const errorText = await detailsResponse.text()
                console.error(`Fetch failed for student ${studentId}: ${detailsResponse.status} ${detailsResponse.statusText}`, errorText)
                throw new Error(`Failed to fetch student details: ${detailsResponse.status}`)
            }

            const detailsResult = await detailsResponse.json()

            if (detailsResult.success && detailsResult.data.subjects) {
                const resultSubjects = detailsResult.data.subjects as Subject[]
                setStudentSubjects(prev => ({
                    ...prev,
                    [studentId]: resultSubjects
                }))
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
    }, [studentSubjects, loadingSubjects]);

    // Subject management functions
    const fetchAvailableSubjects = useCallback(async () => {
        try {
            const token = localStorage.getItem("token")
            const response = await fetch("/api/subjects?limit=1000", {
                headers: { Authorization: `Bearer ${token}` }
            })
            const result = await response.json()
            if (result.success && result.data?.subjects) {
                setAvailableSubjects(result.data.subjects)
            }
        } catch (error) {
            console.error('Failed to fetch available subjects:', error)
        }
    }, []);

    const handleManageSubjects = useCallback(async (student: Student) => {
        try {
            if (!student.class_id) {
                setError("Student has no assigned class")
                return
            }

            const classId = student.class_id._id || student.class_id
            const className = student.class_id.class_name || "Class"
            const fullName = student.user_id?.personal_info ?
                `${student.user_id.personal_info.first_name} ${student.user_id.personal_info.last_name}` :
                student.student_code

            setManagingSubjectsFor({
                studentId: student._id,
                classId: classId as string,
                className: fullName // Use student name for title
            })

            // Load student's current subjects
            const subjects = await fetchStudentSubjects(student._id, true)

            // Initialize selection state
            const currentSubjects = subjects || []
            const currentIds = new Set(currentSubjects.map((s) => s.subject_id._id))
            setSelectedSubjectIds(currentIds)
            setInitialSubjectIds(currentIds)

            // Load all available subjects (Global Catalog)
            fetchAvailableSubjects()

        } catch (error) {
            console.error('Failed to open subject management:', error)
            setError(error instanceof Error ? error.message : "Failed to open subject management")
        }
    }, [setError, fetchStudentSubjects, fetchAvailableSubjects]);

    const handleSubjectToggle = useCallback((subjectId: string, checked: boolean) => {
        setSelectedSubjectIds(prev => {
            const next = new Set(prev)
            if (checked) {
                next.add(subjectId)
            } else {
                next.delete(subjectId)
            }
            return next
        })
    }, []);

    const handleSaveSubjects = useCallback(async () => {
        if (!managingSubjectsFor) return

        setLoadingManagement(true)
        try {
            const token = localStorage.getItem("token")
            const studentId = managingSubjectsFor.studentId

            // Calculate changes
            const toAdd = [...selectedSubjectIds].filter(id => !initialSubjectIds.has(id))
            const toRemove = [...initialSubjectIds].filter(id => !selectedSubjectIds.has(id))

            // Execute additions
            const addPromises = toAdd.map(subjectId =>
                fetch(`/api/students/${studentId}/subjects`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ subject_id: subjectId })
                })
            )

            // Execute removals
            const currentSubjects = studentSubjects[studentId] || []
            const removePromises = toRemove.map(subjectId => {
                const enrollment = currentSubjects.find(s => s.subject_id._id === subjectId)
                if (!enrollment) return Promise.resolve()

                return fetch(`/api/students/${studentId}/subjects/${enrollment._id}`, {
                    method: 'DELETE',
                    headers: { Authorization: `Bearer ${token}` }
                })
            })

            const results = await Promise.all([...addPromises, ...removePromises])
            const failed = results.filter(r => r && !r.ok)

            if (failed.length > 0) {
                throw new Error(`Failed to update some subjects (${failed.length} failed)`)
            }

            // Refresh and close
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
            header: "Student Code",
            cell: ({ row }: { row: Row<Student> }) => <div className="font-medium">{String(row.getValue("student_code") || '')}</div>,
        },
        {
            id: "full_name",
            header: "Full Name",
            cell: ({ row }: { row: Row<Student> }) => {
                const personalInfo = row.original.user_id?.personal_info
                if (!personalInfo) return <div>N/A</div>
                const { first_name, last_name } = personalInfo
                return <div>{`${first_name || ''} ${last_name || ''}`}</div>
            },
        },
        {
            id: "email",
            header: "Email",
            cell: ({ row }: { row: Row<Student> }) => {
                return <div>{row.original.user_id?.email || 'N/A'}</div>
            },
        },
        {
            id: "class_name",
            header: "Class",
            cell: ({ row }: { row: Row<Student> }) => {
                return <div>{row.original.class_id?.class_name || 'N/A'}</div>
            },
        },
        {
            accessorKey: "academic_status",
            header: "Status",
            cell: ({ row }: { row: Row<Student> }) => <div className="capitalize">{String(row.getValue("academic_status") || '')}</div>,
        },
        {
            accessorKey: "fee_status",
            header: "Fees",
            cell: ({ row }: { row: Row<Student> }) => <div className="capitalize">{String(row.getValue("fee_status") || '')}</div>,
        },
        {
            id: "absences",
            header: "Absences",
            cell: ({ row }: { row: Row<Student> }) => {
                const absences = row.original.total_absences || 0
                return (
                    <div className="flex items-center gap-2">
                        <span className={absences > 5 ? "text-red-500 font-bold" : ""}>
                            {absences}
                        </span>
                    </div>
                )
            },
        },
        {
            id: "attendance_days",
            header: "Attendance",
            cell: ({ row }: { row: Row<Student> }) => {
                const absences = row.original.total_absences || 0
                // Calculate weekdays since 2025-01-01
                const start = new Date('2025-01-01')
                const now = new Date()
                let weekdays = 0
                const cur = new Date(start)
                while (cur <= now) {
                    const day = cur.getDay()
                    if (day !== 0 && day !== 6) weekdays++
                    cur.setDate(cur.getDate() + 1)
                }
                const attendance = Math.max(0, weekdays - absences)
                return (
                    <div className="flex flex-col">
                        <span className="font-medium">{attendance} Days</span>
                        <span className="text-[10px] text-muted-foreground">since Jan 1</span>
                    </div>
                )
            },
        },
        {
            id: "subjects",
            header: "Subjects",
            cell: ({ row }: { row: Row<Student> }) => {
                const student = row.original
                const subjects = studentSubjects[student._id]
                const isLoading = loadingSubjects.has(student._id)

                return (
                    <DropdownMenu onOpenChange={(open) => {
                        if (open && !subjects) {
                            fetchStudentSubjects(student._id)
                        }
                    }}>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open subjects menu</span>
                                {isLoading ? (
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
                                ) : (
                                    <BookOpen className="h-4 w-4" />
                                )}
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[280px]">
                            <DropdownMenuLabel>Enrolled Subjects</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {isLoading ? (
                                <div className="p-2 text-sm text-center text-muted-foreground">
                                    Loading subjects...
                                </div>
                            ) : !subjects || subjects.length === 0 ? (
                                <div className="p-2 text-sm text-center text-muted-foreground">
                                    No subjects enrolled
                                </div>
                            ) : (
                                subjects.map((sub, index) => (
                                    <DropdownMenuItem key={index}>
                                        <div className="flex flex-col gap-1 w-full">
                                            <span className="font-medium text-sm">
                                                {sub.subject_id.subject_name}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {sub.subject_id.subject_code} • {sub.subject_id.credits} credits
                                            </span>
                                        </div>
                                    </DropdownMenuItem>
                                ))
                            )}
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={(e) => {
                                    e.preventDefault()
                                    handleManageSubjects(student)
                                }}>
                                    <Settings className="mr-2 h-4 w-4" />
                                    Manage Subjects
                                </DropdownMenuItem>
                            </>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            },
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }: { row: Row<Student> }) => {
                return (
                    <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleUpdateClick(row.original)}>
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Update</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(row.original._id)}>
                            <Trash className="h-4 w-4 text-red-500" />
                            <span className="sr-only">Delete</span>
                        </Button>
                    </div>
                )
            },
        },
    ], [students, studentSubjects, loadingSubjects, handleUpdateClick, handleDeleteClick, handleManageSubjects, fetchStudentSubjects])

    const renderFilter = (key: FilterKey, label: string) => {
        const options = filterOptions[key]
        const searchQuery = searchQueries[key]
        const currentValue = filters[key]

        const filteredOptions = options.filter(opt =>
            opt.toLowerCase().includes(searchQuery.toLowerCase())
        )

        return (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-full justify-between" title={currentValue || `Filter by ${label}`}>
                        <span className="truncate">{currentValue || label}</span>
                        <ChevronDown className="ml-2 h-4 w-4 opacity-50 flex-shrink-0" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[200px] p-0" align="start">
                    <div className="p-2 border-b">
                        <Input
                            placeholder={`Search ${label}...`}
                            value={searchQuery}
                            onChange={(e) => setSearchQueries(prev => ({ ...prev, [key]: e.target.value }))}
                            className="h-8"
                            autoFocus
                        />
                    </div>
                    <div className="max-h-[300px] overflow-y-auto p-1">
                        <DropdownMenuItem onSelect={() => setFilters(prev => ({ ...prev, [key]: "" }))}>
                            <div className="flex items-center w-full">
                                <span className="flex-1">All</span>
                                {currentValue === "" && <Check className="h-4 w-4 ml-2" />}
                            </div>
                        </DropdownMenuItem>
                        {filteredOptions.length === 0 && (
                            <div className="p-2 text-sm text-muted-foreground text-center">
                                No results
                            </div>
                        )}
                        {filteredOptions.map((opt) => (
                            <DropdownMenuItem key={opt} onSelect={() => setFilters(prev => ({ ...prev, [key]: opt }))}>
                                <div className="flex items-center w-full">
                                    <span className="flex-1 truncate">{opt}</span>
                                    {currentValue === opt && <Check className="h-4 w-4 ml-2" />}
                                </div>
                            </DropdownMenuItem>
                        ))}
                    </div>
                </DropdownMenuContent>
            </DropdownMenu>
        )
    }

    if (loading) {
        return <div className="p-4">Loading students...</div>
    }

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

    const hasActiveFilters = Object.values(filters).some(Boolean)

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold mb-6">Students Dashboard</h1>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Total Students
                        </CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalStudents}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Active
                        </CardTitle>
                        <GraduationCap className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.active}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Graduated
                        </CardTitle>
                        <School className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.graduated}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Suspended
                        </CardTitle>
                        <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.suspended}</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 mb-4">
                {renderFilter('student_code', 'Code')}
                {renderFilter('name', 'Name')}
                {renderFilter('email', 'Email')}
                {renderFilter('class_name', 'Class')}
                {renderFilter('academic_status', 'Status')}
                {renderFilter('fee_status', 'Fees')}
            </div>

            {hasActiveFilters && (
                <div className="mb-4">
                    <Button
                        variant="ghost"
                        onClick={() => setFilters({
                            student_code: "",
                            name: "",
                            email: "",
                            class_name: "",
                            academic_status: "",
                            fee_status: ""
                        })}
                        className="h-8"
                    >
                        Reset All Filters
                    </Button>
                </div>
            )}

            <DataTable columns={columns} data={filteredStudents} />

            {/* Update Dialog */}
            <Dialog open={!!editingStudent} onOpenChange={(open) => !open && setEditingStudent(null)}>
                <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Update Student</DialogTitle>
                        <DialogDescription>
                            Make changes to the student profile here.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        {/* Basic Fields */}
                        <div className="grid gap-2">
                            <Label htmlFor="class_id">Class</Label>
                            <select
                                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={typeof formData.class_id === 'object' ? formData.class_id._id : (formData.class_id || "")}
                                onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
                            >
                                <option value="">Select a class</option>
                                {classes.map((cls) => (
                                    <option key={cls._id} value={cls._id}>
                                        {cls.class_name} - Grade {cls.grade} ({cls.section})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="academic_status">Academic Status</Label>
                            <select
                                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={formData.academic_status || ""}
                                onChange={(e) => setFormData({ ...formData, academic_status: e.target.value })}
                            >
                                <option value="active">Active</option>
                                <option value="transferred">Transferred</option>
                                <option value="graduated">Graduated</option>
                                <option value="suspended">Suspended</option>
                            </select>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="fee_status">Fee Status</Label>
                            <select
                                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={formData.fee_status || ""}
                                onChange={(e) => setFormData({ ...formData, fee_status: e.target.value })}
                            >
                                <option value="paid">Paid</option>
                                <option value="pending">Pending</option>
                                <option value="overdue">Overdue</option>
                                <option value="partial">Partial</option>
                            </select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleSaveUpdate}>Save changes</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Alert Dialog */}
            <AlertDialog open={!!deletingStudentId} onOpenChange={(open) => !open && setDeletingStudentId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the student account.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Subject Management Dialog */}
            <Dialog open={!!managingSubjectsFor} onOpenChange={(open) => !open && setManagingSubjectsFor(null)}>
                <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Manage Subjects for {managingSubjectsFor?.className}</DialogTitle>
                        <DialogDescription>
                            Select the subjects this student should be enrolled in.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-4">
                        {loadingSubjects.has(managingSubjectsFor?.studentId || '') ? (
                            <div className="flex justify-center p-4">
                                <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {availableSubjects.map((subject) => {
                                    const isSelected = selectedSubjectIds.has(subject._id)
                                    return (
                                        <div
                                            key={subject._id}
                                            className={`flex items-start space-x-3 p-3 border rounded-md transition-colors ${isSelected ? 'bg-muted/50 border-primary/50' : 'hover:bg-muted/30'}`}
                                        >
                                            <input
                                                type="checkbox"
                                                id={`subject-${subject._id}`}
                                                className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                                checked={isSelected}
                                                onChange={(e) => handleSubjectToggle(subject._id, e.target.checked)}
                                                disabled={loadingManagement}
                                            />
                                            <div className="grid gap-1.5 leading-none">
                                                <label
                                                    htmlFor={`subject-${subject._id}`}
                                                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                                >
                                                    {subject.subject_name}
                                                </label>
                                                <p className="text-xs text-muted-foreground">
                                                    {subject.subject_code} • {subject.credits} credits
                                                </p>
                                            </div>
                                        </div>
                                    )
                                })}
                                {availableSubjects.length === 0 && (
                                    <div className="col-span-full text-center py-8 text-muted-foreground">
                                        No subjects available in the system.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setManagingSubjectsFor(null)} disabled={loadingManagement}>
                            Cancel
                        </Button>
                        <Button onClick={handleSaveSubjects} disabled={loadingManagement}>
                            {loadingManagement ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
