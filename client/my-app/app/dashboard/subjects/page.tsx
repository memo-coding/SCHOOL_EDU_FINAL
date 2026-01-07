"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"

import { ChevronDown, ChevronRight, AlertCircle, Check, BookOpen, GraduationCap, BookMarked, Users, Pencil, Trash, Plus } from "lucide-react"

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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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

interface StudentData {
    student_id: string
    student_code: string
    name: string
    email: string
    class: string
    grade: string
    section: string
    academic_status: string
    fee_status: string
}

interface SubjectWithStudents {
    _id: string
    subject_name: string
    subject_code: string
    description: string
    credits: number
    category: string
    status: string
    students: StudentData[]
    total_students: number
}

export default function SubjectsPage() {
    const [subjects, setSubjects] = useState<SubjectWithStudents[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())
    const router = useRouter()

    const [editingSubject, setEditingSubject] = useState<SubjectWithStudents | null>(null)
    const [deletingSubjectId, setDeletingSubjectId] = useState<string | null>(null)
    const [isCreating, setIsCreating] = useState(false)

    // Form state for editing/creating
    const [formData, setFormData] = useState<Partial<SubjectWithStudents>>({})

    // Filter state
    type FilterKey = 'subject_code' | 'subject_name' | 'category' | 'status'
    const [filters, setFilters] = useState<Record<FilterKey, string>>({
        subject_code: "",
        subject_name: "",
        category: "",
        status: ""
    })
    const [searchQueries, setSearchQueries] = useState<Record<FilterKey, string>>({
        subject_code: "",
        subject_name: "",
        category: "",
        status: ""
    })

    // Extract all unique values for each filter category
    const filterOptions = useMemo(() => {
        const options = {
            subject_code: new Set<string>(),
            subject_name: new Set<string>(),
            category: new Set<string>(),
            status: new Set<string>()
        }

        subjects.forEach(s => {
            if (s.subject_code) options.subject_code.add(s.subject_code)
            if (s.subject_name) options.subject_name.add(s.subject_name)
            if (s.category) options.category.add(s.category)
            if (s.status) options.status.add(s.status)
        })

        return {
            subject_code: Array.from(options.subject_code),
            subject_name: Array.from(options.subject_name),
            category: Array.from(options.category),
            status: Array.from(options.status)
        }
    }, [subjects])

    // Filter subjects based on all active filters
    const filteredSubjects = useMemo(() => {
        return subjects.filter(subject => {
            const matchesCode = !filters.subject_code || subject.subject_code === filters.subject_code
            const matchesName = !filters.subject_name || subject.subject_name === filters.subject_name
            const matchesCategory = !filters.category || subject.category === filters.category
            const matchesStatus = !filters.status || subject.status === filters.status

            return matchesCode && matchesName && matchesCategory && matchesStatus
        })
    }, [subjects, filters])

    const stats = useMemo(() => {
        const totalSubjects = subjects.length
        const coreSubjects = subjects.filter(s => s.category === 'core').length
        const electiveSubjects = subjects.filter(s => s.category === 'elective').length
        const totalEnrollments = subjects.reduce((sum, s) => sum + s.total_students, 0)

        return { totalSubjects, coreSubjects, electiveSubjects, totalEnrollments }
    }, [subjects])

    useEffect(() => {
        const fetchSubjects = async () => {
            try {
                const token = localStorage.getItem("token")
                if (!token) {
                    router.push("/login")
                    return
                }

                const response = await fetch("/api/subjects/with-students?limit=1000", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                })

                if (!response.ok) {
                    throw new Error("Failed to fetch subjects")
                }

                const result = await response.json()
                if (result.success && result.data && Array.isArray(result.data.subjects)) {
                    setSubjects(result.data.subjects)
                } else {
                    console.error("Unexpected response format", result)
                    setError("Unexpected response format")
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

        fetchSubjects()
    }, [router])

    const toggleRow = (id: string) => {
        const newExpanded = new Set(expandedRows)
        if (newExpanded.has(id)) {
            newExpanded.delete(id)
        } else {
            newExpanded.add(id)
        }
        setExpandedRows(newExpanded)
    }

    const handleCreateClick = () => {
        setIsCreating(true)
        setFormData({
            subject_name: "",
            subject_code: "",
            description: "",
            credits: 1,
            category: "core",
            status: "active"
        })
    }

    const handleUpdateClick = (subject: SubjectWithStudents) => {
        setEditingSubject(subject)
        setFormData(JSON.parse(JSON.stringify(subject))) // Deep copy
    }

    const handleDeleteClick = (subjectId: string) => {
        setDeletingSubjectId(subjectId)
    }

    const handleConfirmDelete = async () => {
        if (!deletingSubjectId) return

        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/subjects/${deletingSubjectId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })

            if (!response.ok) {
                throw new Error("Failed to delete subject")
            }

            setSubjects(subjects.filter(s => s._id !== deletingSubjectId))
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to delete subject")
        } finally {
            setDeletingSubjectId(null)
        }
    }

    const _handleSaveCreate = async () => {
        try {
            const token = localStorage.getItem("token")
            const response = await fetch('/api/subjects', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    subject_name: formData.subject_name,
                    subject_code: formData.subject_code,
                    description: formData.description,
                    credits: formData.credits,
                    category: formData.category
                })
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => null)
                console.error("Create failed:", response.status, errorData)
                const errorMessage = errorData?.errors?.join(", ") || errorData?.message || `Failed to create subject: ${response.status} ${response.statusText}`
                throw new Error(errorMessage)
            }

            const result = await response.json()
            if (result.success) {
                // Refresh subjects list
                const refreshResponse = await fetch("/api/subjects/with-students?limit=1000", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                })
                const refreshResult = await refreshResponse.json()
                if (refreshResult.success && refreshResult.data && Array.isArray(refreshResult.data.subjects)) {
                    setSubjects(refreshResult.data.subjects)
                }
                setIsCreating(false)
            }
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to create subject")
        }
    }

    const handleSaveCreate = async () => {
        setError(null) // Clear previous errors
        if (!formData.subject_name || !formData.subject_code || !formData.credits || !formData.category) {
            setError("Please fill in all required fields marked with *")
            return
        }
        await _handleSaveCreate()
    }

    const handleSaveUpdate = async () => {
        if (!editingSubject) return

        setError(null) // Clear previous errors
        if (!formData.subject_name || !formData.credits || !formData.category || !formData.status) {
            setError("Please fill in all required fields marked with *")
            return
        }

        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/subjects/${editingSubject._id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    subject_name: formData.subject_name,
                    description: formData.description,
                    credits: formData.credits,
                    category: formData.category,
                    status: formData.status
                })
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => null)
                console.error("Update failed:", response.status, errorData)
                const errorMessage = errorData?.errors?.join(", ") || errorData?.message || `Failed to update subject: ${response.status} ${response.statusText}`
                throw new Error(errorMessage)
            }

            const result = await response.json()
            if (result.success) {
                // Refresh subjects list
                const refreshResponse = await fetch("/api/subjects/with-students?limit=1000", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                })
                const refreshResult = await refreshResponse.json()
                if (refreshResult.success && refreshResult.data && Array.isArray(refreshResult.data.subjects)) {
                    setSubjects(refreshResult.data.subjects)
                }
                setEditingSubject(null)
            }
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to update subject")
        }
    }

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
        return <div className="p-4">Loading subjects...</div>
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
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Subjects Dashboard</h1>
                <Button onClick={handleCreateClick}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Subject
                </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Total Subjects
                        </CardTitle>
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalSubjects}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Core Subjects
                        </CardTitle>
                        <BookMarked className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.coreSubjects}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Elective Subjects
                        </CardTitle>
                        <GraduationCap className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.electiveSubjects}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Total Enrollments
                        </CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalEnrollments}</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2 mb-4">
                {renderFilter('subject_code', 'Subject Code')}
                {renderFilter('subject_name', 'Subject Name')}
                {renderFilter('category', 'Category')}
                {renderFilter('status', 'Status')}
            </div>

            {hasActiveFilters && (
                <div className="mb-4">
                    <Button
                        variant="ghost"
                        onClick={() => setFilters({
                            subject_code: "",
                            subject_name: "",
                            category: "",
                            status: ""
                        })}
                        className="h-8"
                    >
                        Reset All Filters
                    </Button>
                </div>
            )}

            <div className="rounded-md border">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b bg-muted/50">
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground w-12"></th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Subject Code</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Subject Name</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Category</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Credits</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Students</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredSubjects.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="h-24 text-center">
                                        No subjects found.
                                    </td>
                                </tr>
                            ) : (
                                filteredSubjects.map((subject) => (
                                    <>
                                        <tr key={subject._id} className="border-b transition-colors hover:bg-muted/50">
                                            <td className="p-4">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => toggleRow(subject._id)}
                                                    className="h-8 w-8 p-0"
                                                >
                                                    {expandedRows.has(subject._id) ? (
                                                        <ChevronDown className="h-4 w-4" />
                                                    ) : (
                                                        <ChevronRight className="h-4 w-4" />
                                                    )}
                                                </Button>
                                            </td>
                                            <td className="p-4 font-medium">{subject.subject_code}</td>
                                            <td className="p-4">{subject.subject_name}</td>
                                            <td className="p-4 capitalize">{subject.category}</td>
                                            <td className="p-4">{subject.credits}</td>
                                            <td className="p-4">{subject.total_students}</td>
                                            <td className="p-4 capitalize">{subject.status}</td>
                                            <td className="p-4">
                                                <div className="flex gap-2">
                                                    <Button variant="ghost" size="icon" onClick={() => handleUpdateClick(subject)}>
                                                        <Pencil className="h-4 w-4" />
                                                        <span className="sr-only">Update</span>
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(subject._id)}>
                                                        <Trash className="h-4 w-4 text-red-500" />
                                                        <span className="sr-only">Delete</span>
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                        {expandedRows.has(subject._id) && (
                                            <tr key={`${subject._id}-expanded`}>
                                                <td colSpan={8} className="p-0">
                                                    <div className="bg-muted/20 p-4">
                                                        {subject.students.length === 0 ? (
                                                            <p className="text-sm text-muted-foreground text-center py-4">
                                                                No students enrolled in this subject
                                                            </p>
                                                        ) : (
                                                            <div className="space-y-2">
                                                                <h4 className="font-semibold text-sm mb-3">Enrolled Students ({subject.total_students})</h4>
                                                                <div className="rounded-md border bg-background">
                                                                    <table className="w-full">
                                                                        <thead>
                                                                            <tr className="border-b bg-muted/30">
                                                                                <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground text-xs">Student Code</th>
                                                                                <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground text-xs">Name</th>
                                                                                <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground text-xs">Email</th>
                                                                                <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground text-xs">Class</th>
                                                                                <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground text-xs">Status</th>
                                                                            </tr>
                                                                        </thead>
                                                                        <tbody>
                                                                            {subject.students.map((student) => (
                                                                                <tr key={student.student_id} className="border-b last:border-0">
                                                                                    <td className="p-3 text-sm">{student.student_code}</td>
                                                                                    <td className="p-3 text-sm">{student.name}</td>
                                                                                    <td className="p-3 text-sm">{student.email}</td>
                                                                                    <td className="p-3 text-sm">{student.class}</td>
                                                                                    <td className="p-3 text-sm capitalize">{student.academic_status}</td>
                                                                                </tr>
                                                                            ))}
                                                                        </tbody>
                                                                    </table>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Create Dialog */}
            <Dialog open={isCreating} onOpenChange={(open) => !open && setIsCreating(false)}>
                <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Create New Subject</DialogTitle>
                        <DialogDescription>
                            Add a new subject to the system.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="create_subject_name">Subject Name *</Label>
                            <Input
                                id="create_subject_name"
                                value={formData.subject_name || ""}
                                onChange={(e) => setFormData({ ...formData, subject_name: e.target.value })}
                                placeholder="e.g., Mathematics"
                                required
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="create_subject_code">Subject Code *</Label>
                            <Input
                                id="create_subject_code"
                                value={formData.subject_code || ""}
                                onChange={(e) => setFormData({ ...formData, subject_code: e.target.value.toUpperCase() })}
                                placeholder="e.g., MATH001"
                                required
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="create_description">Description</Label>
                            <Input
                                id="create_description"
                                value={formData.description || ""}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Brief description of the subject"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="create_credits">Credits *</Label>
                                <Input
                                    id="create_credits"
                                    type="number"
                                    min="0"
                                    value={formData.credits || ""}
                                    onChange={(e) => setFormData({ ...formData, credits: parseInt(e.target.value) || 0 })}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="create_category">Category *</Label>
                                <select
                                    className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    value={formData.category || "core"}
                                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                >
                                    <option value="core">Core</option>
                                    <option value="elective">Elective</option>
                                    <option value="extracurricular">Extracurricular</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsCreating(false)}>Cancel</Button>
                        <Button onClick={handleSaveCreate}>Create Subject</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Update Dialog */}
            <Dialog open={!!editingSubject} onOpenChange={(open) => !open && setEditingSubject(null)}>
                <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Update Subject</DialogTitle>
                        <DialogDescription>
                            Make changes to the subject here.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="subject_name">Subject Name</Label>
                            <Input
                                id="subject_name"
                                value={formData.subject_name || ""}
                                onChange={(e) => setFormData({ ...formData, subject_name: e.target.value })}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="description">Description</Label>
                            <Input
                                id="description"
                                value={formData.description || ""}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="credits">Credits</Label>
                                <Input
                                    id="credits"
                                    type="number"
                                    min="0"
                                    value={formData.credits || ""}
                                    onChange={(e) => setFormData({ ...formData, credits: parseInt(e.target.value) || 0 })}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="category">Category</Label>
                                <select
                                    className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    value={formData.category || ""}
                                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                >
                                    <option value="core">Core</option>
                                    <option value="elective">Elective</option>
                                    <option value="extracurricular">Extracurricular</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="status">Status</Label>
                            <select
                                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={formData.status || ""}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleSaveUpdate}>Save changes</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Alert Dialog */}
            <AlertDialog open={!!deletingSubjectId} onOpenChange={(open) => !open && setDeletingSubjectId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the subject.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
