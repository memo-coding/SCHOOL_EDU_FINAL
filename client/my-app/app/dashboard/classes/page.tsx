"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"

import { ChevronDown, AlertCircle, Check, School, Users, BookOpen, Plus, Pencil, Trash } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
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

interface ClassData {
    _id: string
    class_name: string
    grade: number
    section: string
    academic_year: string
    capacity: number
    current_students: number
    head_teacher?: any
    room_number?: string
    status: string
}

export default function ClassesPage() {
    const [classes, setClasses] = useState<ClassData[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [allAvailableSubjects, setAllAvailableSubjects] = useState<any[]>([])
    const [selectedSubjectIds, setSelectedSubjectIds] = useState<Set<string>>(new Set())
    const router = useRouter()

    const [editingClass, setEditingClass] = useState<ClassData | null>(null)
    const [deletingClassId, setDeletingClassId] = useState<string | null>(null)
    const [isCreating, setIsCreating] = useState(false)

    // Form state for editing/creating
    const [formData, setFormData] = useState<Partial<ClassData>>({})

    // Filter state
    type FilterKey = 'grade' | 'section' | 'academic_year' | 'status'
    const [filters, setFilters] = useState<Record<FilterKey, string>>({
        grade: "",
        section: "",
        academic_year: "",
        status: ""
    })
    const [searchQueries, setSearchQueries] = useState<Record<FilterKey, string>>({
        grade: "",
        section: "",
        academic_year: "",
        status: ""
    })

    // Extract all unique values for each filter category
    const filterOptions = useMemo(() => {
        const options = {
            grade: new Set<string>(),
            section: new Set<string>(),
            academic_year: new Set<string>(),
            status: new Set<string>()
        }

        classes.forEach(c => {
            if (c.grade) options.grade.add(c.grade.toString())
            if (c.section) options.section.add(c.section)
            if (c.academic_year) options.academic_year.add(c.academic_year)
            if (c.status) options.status.add(c.status)
        })

        return {
            grade: Array.from(options.grade).sort((a, b) => parseInt(a) - parseInt(b)),
            section: Array.from(options.section).sort(),
            academic_year: Array.from(options.academic_year).sort(),
            status: Array.from(options.status)
        }
    }, [classes])

    // Filter classes based on all active filters
    const filteredClasses = useMemo(() => {
        return classes.filter(classItem => {
            const matchesGrade = !filters.grade || classItem.grade.toString() === filters.grade
            const matchesSection = !filters.section || classItem.section === filters.section
            const matchesYear = !filters.academic_year || classItem.academic_year === filters.academic_year
            const matchesStatus = !filters.status || classItem.status === filters.status

            return matchesGrade && matchesSection && matchesYear && matchesStatus
        })
    }, [classes, filters])

    const stats = useMemo(() => {
        const totalClasses = classes.length
        const activeClasses = classes.filter(c => c.status === 'active').length
        const totalStudents = classes.reduce((sum, c) => sum + c.current_students, 0)
        const totalCapacity = classes.reduce((sum, c) => sum + c.capacity, 0)

        return { totalClasses, activeClasses, totalStudents, totalCapacity }
    }, [classes])

    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const token = localStorage.getItem("token")
                if (!token) {
                    router.push("/login")
                    return
                }

                const [classesRes, subjectsRes] = await Promise.all([
                    fetch("/api/classes?limit=1000", {
                        headers: { Authorization: `Bearer ${token}` },
                    }),
                    fetch("/api/subjects?limit=1000", {
                        headers: { Authorization: `Bearer ${token}` },
                    })
                ])

                if (!classesRes.ok) throw new Error("Failed to fetch classes")

                const classesResult = await classesRes.json()
                if (classesResult.success && classesResult.data && Array.isArray(classesResult.data.classes)) {
                    setClasses(classesResult.data.classes)
                }

                if (subjectsRes.ok) {
                    const subjectsResult = await subjectsRes.json()
                    if (subjectsResult.success && Array.isArray(subjectsResult.data.subjects)) {
                        setAllAvailableSubjects(subjectsResult.data.subjects)
                    }
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : "An unknown error occurred")
            } finally {
                setLoading(false)
            }
        }

        fetchInitialData()
    }, [router])

    const handleCreateClick = () => {
        setIsCreating(true)
        setSelectedSubjectIds(new Set())
        setFormData({
            class_name: "",
            grade: 1,
            section: "",
            academic_year: new Date().getFullYear().toString(),
            capacity: 30,
            room_number: "",
            status: "active"
        })
    }

    const handleUpdateClick = (classItem: ClassData) => {
        setEditingClass(classItem)
        setFormData(JSON.parse(JSON.stringify(classItem))) // Deep copy
    }

    const handleDeleteClick = (classId: string) => {
        setDeletingClassId(classId)
    }

    const handleSaveCreate = async () => {
        if (!formData.class_name || !formData.grade || !formData.section || !formData.academic_year || !formData.capacity) {
            setError("Please fill in all required fields marked with *")
            return
        }
        try {
            const token = localStorage.getItem("token")
            const response = await fetch('/api/classes', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    class_name: formData.class_name,
                    grade: formData.grade,
                    section: formData.section,
                    academic_year: formData.academic_year,
                    capacity: formData.capacity,
                    room_number: formData.room_number,
                    subject_ids: Array.from(selectedSubjectIds)
                })
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => null)
                console.error("Create failed:", response.status, errorData)
                const errorMessage = errorData?.errors?.join(", ") || errorData?.message || `Failed to create class: ${response.status} ${response.statusText}`
                throw new Error(errorMessage)
            }

            const result = await response.json()
            if (result.success) {
                // Refresh classes list
                const refreshResponse = await fetch("/api/classes?limit=1000", {
                    headers: { Authorization: `Bearer ${token}` },
                })
                const refreshResult = await refreshResponse.json()
                if (refreshResult.success && refreshResult.data && Array.isArray(refreshResult.data.classes)) {
                    setClasses(refreshResult.data.classes)
                }
                setIsCreating(false)
            }
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to create class")
        }
    }

    const handleSaveUpdate = async () => {
        if (!editingClass) return

        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/classes/${editingClass._id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    class_name: formData.class_name,
                    capacity: formData.capacity,
                    room_number: formData.room_number,
                    status: formData.status
                })
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => null)
                console.error("Update failed:", response.status, errorData)
                const errorMessage = errorData?.errors?.join(", ") || errorData?.message || `Failed to update class: ${response.status} ${response.statusText}`
                throw new Error(errorMessage)
            }

            const result = await response.json()
            if (result.success) {
                // Refresh classes list
                const refreshResponse = await fetch("/api/classes?limit=1000", {
                    headers: { Authorization: `Bearer ${token}` },
                })
                const refreshResult = await refreshResponse.json()
                if (refreshResult.success && refreshResult.data && Array.isArray(refreshResult.data.classes)) {
                    setClasses(refreshResult.data.classes)
                }
                setEditingClass(null)
            }
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to update class")
        }
    }

    const handleConfirmDelete = async () => {
        if (!deletingClassId) return

        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/classes/${deletingClassId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => null)
                throw new Error(errorData?.message || "Failed to delete class")
            }

            setClasses(classes.filter(c => c._id !== deletingClassId))
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to delete class")
        } finally {
            setDeletingClassId(null)
        }
    }

    const columns: ColumnDef<ClassData>[] = [
        {
            accessorKey: "class_name",
            header: "Class Name",
            cell: ({ row }) => <div className="font-medium">{row.getValue("class_name")}</div>,
        },
        {
            accessorKey: "grade",
            header: "Grade",
        },
        {
            accessorKey: "section",
            header: "Section",
        },
        {
            accessorKey: "academic_year",
            header: "Academic Year",
        },
        {
            accessorKey: "current_students",
            header: "Students",
        },
        {
            accessorKey: "capacity",
            header: "Capacity",
        },
        {
            accessorKey: "room_number",
            header: "Room",
            cell: ({ row }) => <div>{row.getValue("room_number") || 'N/A'}</div>,
        },
        {
            accessorKey: "status",
            header: "Status",
            cell: ({ row }) => <div className="capitalize">{row.getValue("status")}</div>,
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => (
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
            ),
        }
    ]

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
        return <div className="p-4">Loading classes...</div>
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
                <h1 className="text-2xl font-bold">Classes Dashboard</h1>
                <Button onClick={handleCreateClick}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Class
                </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Total Classes
                        </CardTitle>
                        <School className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalClasses}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Active Classes
                        </CardTitle>
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.activeClasses}</div>
                    </CardContent>
                </Card>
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
                            Total Capacity
                        </CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalCapacity}</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2 mb-4">
                {renderFilter('grade', 'Grade')}
                {renderFilter('section', 'Section')}
                {renderFilter('academic_year', 'Academic Year')}
                {renderFilter('status', 'Status')}
            </div>

            {hasActiveFilters && (
                <div className="mb-4">
                    <Button
                        variant="ghost"
                        onClick={() => setFilters({
                            grade: "",
                            section: "",
                            academic_year: "",
                            status: ""
                        })}
                        className="h-8"
                    >
                        Reset All Filters
                    </Button>
                </div>
            )}

            <DataTable columns={columns} data={filteredClasses} />

            {/* Create Dialog */}
            <Dialog open={isCreating} onOpenChange={(open) => !open && setIsCreating(false)}>
                <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Create New Class</DialogTitle>
                        <DialogDescription>
                            Add a new class to the system.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="create_class_name">Class Name *</Label>
                            <Input
                                id="create_class_name"
                                value={formData.class_name || ""}
                                onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
                                placeholder="e.g., Grade 1 - Section A"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="create_grade">Grade *</Label>
                                <Input
                                    id="create_grade"
                                    type="number"
                                    min="1"
                                    max="12"
                                    value={formData.grade || ""}
                                    onChange={(e) => setFormData({ ...formData, grade: parseInt(e.target.value) || 1 })}
                                    required
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="create_section">Section *</Label>
                                <Input
                                    id="create_section"
                                    value={formData.section || ""}
                                    onChange={(e) => setFormData({ ...formData, section: e.target.value.toUpperCase() })}
                                    placeholder="e.g., A"
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="create_academic_year">Academic Year *</Label>
                                <Input
                                    id="create_academic_year"
                                    value={formData.academic_year || ""}
                                    onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                                    placeholder="e.g., 2024"
                                    required
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="create_capacity">Capacity *</Label>
                                <Input
                                    id="create_capacity"
                                    type="number"
                                    min="1"
                                    value={formData.capacity || ""}
                                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 30 })}
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="create_room_number">Room Number</Label>
                            <Input
                                id="create_room_number"
                                value={formData.room_number || ""}
                                onChange={(e) => setFormData({ ...formData, room_number: e.target.value })}
                                placeholder="e.g., 101"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label>Assign Core Subjects</Label>
                            <div className="grid grid-cols-2 gap-2 p-3 border rounded-md max-h-[200px] overflow-y-auto bg-muted/20">
                                {allAvailableSubjects.map(subject => (
                                    <div key={subject._id} className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            id={`subject-${subject._id}`}
                                            checked={selectedSubjectIds.has(subject._id)}
                                            onChange={(e) => {
                                                const next = new Set(selectedSubjectIds)
                                                if (e.target.checked) next.add(subject._id)
                                                else next.delete(subject._id)
                                                setSelectedSubjectIds(next)
                                            }}
                                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                        />
                                        <Label
                                            htmlFor={`subject-${subject._id}`}
                                            className="text-sm font-normal cursor-pointer"
                                        >
                                            {subject.subject_name}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                            <p className="text-[10px] text-muted-foreground">Select subjects to be automatically assigned to this class.</p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsCreating(false)}>Cancel</Button>
                        <Button onClick={handleSaveCreate}>Create Class</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Update Dialog */}
            <Dialog open={!!editingClass} onOpenChange={(open) => !open && setEditingClass(null)}>
                <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Update Class</DialogTitle>
                        <DialogDescription>
                            Make changes to the class here.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="class_name">Class Name</Label>
                            <Input
                                id="class_name"
                                value={formData.class_name || ""}
                                onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="capacity">Capacity</Label>
                                <Input
                                    id="capacity"
                                    type="number"
                                    min="1"
                                    value={formData.capacity || ""}
                                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 30 })}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="room_number">Room Number</Label>
                                <Input
                                    id="room_number"
                                    value={formData.room_number || ""}
                                    onChange={(e) => setFormData({ ...formData, room_number: e.target.value })}
                                />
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
            <AlertDialog open={!!deletingClassId} onOpenChange={(open) => !open && setDeletingClassId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the class.
                            Note: Classes with active students cannot be deleted.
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
