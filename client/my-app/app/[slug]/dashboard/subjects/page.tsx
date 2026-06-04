"use client"

import { useEffect, useState, useMemo, useCallback, Fragment } from "react"
import { useRouter } from "next/navigation"
import { ColumnDef } from "@tanstack/react-table"

import { ChevronDown, ChevronRight, AlertCircle, BookOpen, GraduationCap, BookMarked, Users, Pencil, Trash, Plus, Search, X, Loader2 } from "lucide-react"
import { FilterMenu, LoadingSpinner, EmptyState, SearchInput, StatusBadge } from "@/components/shared"
import { cn } from "@/lib/utils"
import api from "@/lib/axios"
import { toast } from "sonner"
import { useAppSelector } from "@/store/hooks"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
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

    const { user } = useAppSelector(state => state.auth)
    const isTeacher = user?.role === 'teacher'

    const [editingSubject, setEditingSubject] = useState<SubjectWithStudents | null>(null)
    const [deletingSubjectId, setDeletingSubjectId] = useState<string | null>(null)
    const [isCreating, setIsCreating] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalRecords, setTotalRecords] = useState(0)
    const itemsPerPage = 10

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

            // Simple text search filter (if we want to keep some client-side search too)
            const searchLower = searchQuery.toLowerCase()
            const matchesSearch = !searchQuery ||
                subject.subject_name.toLowerCase().includes(searchLower) ||
                subject.subject_code.toLowerCase().includes(searchLower)

            return matchesCode && matchesName && matchesCategory && matchesStatus && matchesSearch
        })
    }, [subjects, filters, searchQuery])

    const stats = useMemo(() => {
        const totalSubjects = subjects.length
        const coreSubjects = subjects.filter(s => s.category === 'core').length
        const electiveSubjects = subjects.filter(s => s.category === 'elective').length
        const totalEnrollments = subjects.reduce((sum, s) => sum + s.total_students, 0)

        return { totalSubjects, coreSubjects, electiveSubjects, totalEnrollments }
    }, [subjects])

    const fetchSubjects = useCallback(async (page = 1) => {
        setLoading(true)
        try {
            const params: any = {
                page,
                limit: itemsPerPage,
            }
            if (searchQuery) params.search = searchQuery
            if (filters.category) params.category = filters.category
            if (filters.status) params.status = filters.status

            const res = await api.get("/subjects/with-students", { params })
            if (res.data.success && res.data.data && Array.isArray(res.data.data.subjects)) {
                setSubjects(res.data.data.subjects)
                if (res.data.data.pagination) {
                    setTotalPages(res.data.data.pagination.total_pages)
                    setTotalRecords(res.data.data.pagination.total_records)
                    setCurrentPage(res.data.data.pagination.current_page)
                }
            } else {
                console.error("Unexpected response format", res.data)
                setError("Unexpected response format")
            }
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || "Failed to fetch subjects"
            if (subjects.length === 0) setError(errorMsg)
            toast.error(errorMsg)
        } finally {
            setLoading(false)
        }
    }, [searchQuery, filters.category, filters.status])

    useEffect(() => {
        fetchSubjects(1)
    }, [fetchSubjects])

    const handlePageChange = (newPage: number) => {
        fetchSubjects(newPage)
    }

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

    const handleDelete = async () => {
        if (!deletingSubjectId) return
        try {
            const res = await api.delete(`/subjects/${deletingSubjectId}`)
            if (res.data.success) {
                toast.success("Subject deleted successfully")
                fetchSubjects() // Re-fetch subjects to update the list
            }
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || "Failed to delete subject"
            toast.error(errorMsg)
        } finally {
            setDeletingSubjectId(null)
        }
    }

    const _handleSaveCreate = async () => {
        try {
            const res = await api.post('/subjects', {
                subject_name: formData.subject_name,
                subject_code: formData.subject_code,
                description: formData.description,
                credits: formData.credits,
                category: formData.category
            })

            if (res.data.success) {
                toast.success("Subject created successfully")
                fetchSubjects()
                setIsCreating(false)
            }
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || "Failed to create subject"
            toast.error(errorMsg)
        }
    }


    const handleSaveCreate = async () => {
        if (!formData.subject_name || !formData.subject_code || !formData.credits || !formData.category) {
            toast.error("Please fill in all required fields marked with *")
            return
        }
        await _handleSaveCreate()
    }

    const handleSaveUpdate = async () => {
        if (!editingSubject) return

        if (!formData.subject_name || !formData.credits || !formData.category || !formData.status) {
            toast.error("Please fill in all required fields marked with *")
            return
        }

        try {
            const res = await api.put(`/subjects/${editingSubject._id}`, {
                subject_code: formData.subject_code,
                subject_name: formData.subject_name,
                description: formData.description,
                credits: formData.credits,
                category: formData.category,
                status: formData.status
            })

            if (res.data.success) {
                toast.success("Subject updated successfully")
                fetchSubjects()
                setEditingSubject(null)
            }
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || "Failed to update subject"
            toast.error(errorMsg)
        }
    }


    if (loading) {
        return <div className="p-4">Loading subjects...</div>
    }

    if (error && subjects.length === 0) {
        return (
            <div className="p-4">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
                <Button onClick={() => fetchSubjects()} className="mt-4">Retry</Button>
            </div>
        )
    }

    const hasActiveFilters = Object.values(filters).some(Boolean)

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Subjects Dashboard</h1>
                {user?.role !== 'teacher' && (
                    <Button onClick={handleCreateClick}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Subject
                    </Button>
                )}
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

            <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1">
                    <Label className="text-xs text-muted-foreground uppercase font-semibold mb-1 block">Search Subjects</Label>
                    <SearchInput
                        placeholder="Search by name or code..."
                        value={searchQuery}
                        onChange={setSearchQuery}
                    />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase font-semibold">Category</Label>
                        <FilterMenu
                            label="Category"
                            options={filterOptions.category}
                            currentValue={filters.category}
                            onSelect={(val) => setFilters(prev => ({ ...prev, category: val }))}
                            placeholder="All"
                        />
                    </div>
                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground uppercase font-semibold">Status</Label>
                        <FilterMenu
                            label="Status"
                            options={filterOptions.status}
                            currentValue={filters.status}
                            onSelect={(val) => setFilters(prev => ({ ...prev, status: val }))}
                            placeholder="All"
                        />
                    </div>
                </div>
            </div>

            {(hasActiveFilters || searchQuery) && (
                <div className="mb-4 flex gap-2">
                    <Button
                        variant="ghost"
                        onClick={() => {
                            setFilters({
                                subject_code: "",
                                subject_name: "",
                                category: "",
                                status: ""
                            })
                            setSearchQuery("")
                        }}
                        className="h-8 text-xs"
                    >
                        <X className="mr-2 h-3 w-3" />
                        Clear All
                    </Button>
                </div>
            )}

            <div className="rounded-md border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                            <TableHead className="w-[50px]"></TableHead>
                            <TableHead>Subject Code</TableHead>
                            <TableHead>Subject Name</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Credits</TableHead>
                            <TableHead>Students</TableHead>
                            <TableHead>Status</TableHead>
                            {!isTeacher && <TableHead className="text-right">Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={isTeacher ? 7 : 8} className="h-24 text-center">
                                    <div className="flex flex-col items-center justify-center gap-2">
                                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                                        <span className="text-sm text-muted-foreground">Loading subjects...</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : filteredSubjects.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={isTeacher ? 7 : 8} className="h-32 text-center">
                                    <EmptyState
                                        title="No subjects found"
                                        description={searchQuery || hasActiveFilters ? "Try adjusting your filters or search query" : "Get started by creating your first subject"}
                                        icon={BookOpen}
                                    >
                                        {searchQuery || hasActiveFilters ? (
                                            <Button
                                                variant="outline"
                                                onClick={() => {
                                                    setFilters({
                                                        subject_code: "",
                                                        subject_name: "",
                                                        category: "",
                                                        status: ""
                                                    })
                                                    setSearchQuery("")
                                                }}
                                                className="mt-4"
                                            >
                                                Clear Filters
                                            </Button>
                                        ) : user?.role !== 'teacher' ? (
                                            <Button onClick={handleCreateClick} className="mt-4">
                                                <Plus className="mr-2 h-4 w-4" />
                                                Create Subject
                                            </Button>
                                        ) : null}
                                    </EmptyState>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredSubjects.map((subject) => (
                                <Fragment key={subject._id}>
                                    <TableRow className="transition-colors hover:bg-muted/30">
                                        <TableCell>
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
                                        </TableCell>
                                        <TableCell className="font-medium">{subject.subject_code}</TableCell>
                                        <TableCell>{subject.subject_name}</TableCell>
                                        <TableCell className="capitalize">
                                            <StatusBadge status={subject.category} />
                                        </TableCell>
                                        <TableCell>{subject.credits}</TableCell>
                                        <TableCell>{subject.total_students}</TableCell>
                                        <TableCell>
                                            <StatusBadge status={subject.status} />
                                        </TableCell>
                                        {!isTeacher && (
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-1">
                                                    <Button variant="ghost" size="icon" onClick={() => handleUpdateClick(subject)} className="h-8 w-8">
                                                        <Pencil className="h-3.5 w-3.5" />
                                                        <span className="sr-only">Update</span>
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(subject._id)} className="h-8 w-8">
                                                        <Trash className="h-3.5 w-3.5 text-red-500" />
                                                        <span className="sr-only">Delete</span>
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                    {expandedRows.has(subject._id) && (
                                        <TableRow key={`${subject._id}-expanded`} className="bg-muted/10 hover:bg-muted/10">
                                            <TableCell colSpan={isTeacher ? 7 : 8} className="p-0">
                                                <div className="p-4 border-t border-muted">
                                                    {subject.students.length === 0 ? (
                                                        <p className="text-xs text-muted-foreground text-center py-4">
                                                            No students enrolled in this subject
                                                        </p>
                                                    ) : (
                                                        <div className="space-y-3">
                                                            <div className="flex items-center justify-between">
                                                                <h4 className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                                                                    Enrolled Students ({subject.total_students})
                                                                </h4>
                                                            </div>
                                                            <div className="rounded-md border bg-background overflow-hidden">
                                                                <Table>
                                                                    <TableHeader>
                                                                        <TableRow className="bg-muted/20 hover:bg-muted/20 h-8">
                                                                            <TableHead className="text-[10px] uppercase font-bold py-0">Code</TableHead>
                                                                            <TableHead className="text-[10px] uppercase font-bold py-0">Name</TableHead>
                                                                            <TableHead className="text-[10px] uppercase font-bold py-0">Email</TableHead>
                                                                            <TableHead className="text-[10px] uppercase font-bold py-0">Class</TableHead>
                                                                            <TableHead className="text-[10px] uppercase font-bold py-0">Status</TableHead>
                                                                        </TableRow>
                                                                    </TableHeader>
                                                                    <TableBody>
                                                                        {subject.students.map((student) => (
                                                                            <TableRow key={student.student_id} className="h-10">
                                                                                <TableCell className="py-2 text-xs">{student.student_code}</TableCell>
                                                                                <TableCell className="py-2 text-xs font-medium">{student.name}</TableCell>
                                                                                <TableCell className="py-2 text-xs text-muted-foreground">{student.email}</TableCell>
                                                                                <TableCell className="py-2 text-xs">{student.class}</TableCell>
                                                                                <TableCell className="py-2 text-xs">
                                                                                    <span className={cn(
                                                                                        "px-1.5 py-0.5 rounded-full text-[10px] uppercase font-bold",
                                                                                        student.academic_status === 'active' ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                                                                                    )}>
                                                                                        {student.academic_status}
                                                                                    </span>
                                                                                </TableCell>
                                                                            </TableRow>
                                                                        ))}
                                                                    </TableBody>
                                                                </Table>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </Fragment>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination */}
            {!loading && totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                    <p className="text-sm text-muted-foreground">
                        Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalRecords)} of {totalRecords} subjects
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                        >
                            Previous
                        </Button>
                        <div className="flex items-center gap-1">
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                <Button
                                    key={page}
                                    variant={currentPage === page ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => handlePageChange(page)}
                                    className="w-8 h-8 p-0"
                                >
                                    {page}
                                </Button>
                            ))}
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage === totalPages}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}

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
                            <Label htmlFor="subject_code">Subject Code</Label>
                            <Input
                                id="subject_code"
                                value={formData.subject_code || ""}
                                onChange={(e) => setFormData({ ...formData, subject_code: e.target.value })}
                            />
                        </div>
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
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
