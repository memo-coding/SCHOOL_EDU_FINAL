"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"

import { MoreHorizontal, Pencil, Trash, AlertCircle, ChevronDown, Check, Users, GraduationCap, School, ShieldAlert, Plus, BookOpen, Settings, X } from "lucide-react"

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

interface Subject {
    subject_id: {
        _id: string
        subject_name: string
        subject_code: string
        credits: number
    }
    status: string
}

interface StudentSubjects {
    [userId: string]: Subject[]
}

interface User {
    _id: string
    username: string
    email: string
    role: string
    personal_info: PersonalInfo
}

export default function UsersPage() {
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()

    const [editingUser, setEditingUser] = useState<User | null>(null)
    const [deletingUserId, setDeletingUserId] = useState<string | null>(null)
    const [isCreating, setIsCreating] = useState(false)

    // Form state for editing/creating
    const [formData, setFormData] = useState<Partial<User>>({})
    const [createPassword, setCreatePassword] = useState("")

    // Subjects state for students
    const [studentSubjects, setStudentSubjects] = useState<StudentSubjects>({})
    const [loadingSubjects, setLoadingSubjects] = useState<Set<string>>(new Set())

    // Subject management state
    const [managingSubjectsFor, setManagingSubjectsFor] = useState<{
        userId: string
        studentId: string
        classId: string
        className: string
    } | null>(null)
    const [availableSubjects, setAvailableSubjects] = useState<any[]>([])
    const [classSubjectsForManagement, setClassSubjectsForManagement] = useState<any[]>([])
    const [loadingManagement, setLoadingManagement] = useState(false)

    // Filter state
    type FilterKey = 'username' | 'email' | 'role' | 'fullName' | 'phone' | 'address'
    const [filters, setFilters] = useState<Record<FilterKey, string>>({
        username: "",
        email: "",
        role: "",
        fullName: "",
        phone: "",
        address: ""
    })
    const [searchQueries, setSearchQueries] = useState<Record<FilterKey, string>>({
        username: "",
        email: "",
        role: "",
        fullName: "",
        phone: "",
        address: ""
    })

    // Extract all unique values for each filter category
    const filterOptions = useMemo(() => {
        const options = {
            username: new Set<string>(),
            email: new Set<string>(),
            role: new Set<string>(),
            fullName: new Set<string>(),
            phone: new Set<string>(),
            address: new Set<string>()
        }

        users.forEach(u => {
            if (u.username) options.username.add(u.username)
            if (u.email) options.email.add(u.email)
            if (u.role) options.role.add(u.role)

            const fullName = `${u.personal_info?.first_name || ''} ${u.personal_info?.last_name || ''}`.trim()
            if (fullName) options.fullName.add(fullName)

            u.personal_info?.phones?.forEach(p => {
                if (p.number) options.phone.add(p.number)
            })

            u.personal_info?.addresses?.forEach(a => {
                if (a.address_line) options.address.add(a.address_line)
            })
        })

        return {
            username: Array.from(options.username),
            email: Array.from(options.email),
            role: Array.from(options.role),
            fullName: Array.from(options.fullName),
            phone: Array.from(options.phone),
            address: Array.from(options.address)
        }
    }, [users])

    // Filter users based on all active filters
    const filteredUsers = useMemo(() => {
        return users.filter(user => {
            const fullName = `${user.personal_info?.first_name || ''} ${user.personal_info?.last_name || ''}`.trim()

            const matchesUsername = !filters.username || user.username === filters.username
            const matchesEmail = !filters.email || user.email === filters.email
            const matchesRole = !filters.role || user.role === filters.role
            const matchesFullName = !filters.fullName || fullName === filters.fullName


            const matchesPhone = !filters.phone || user.personal_info?.phones?.some(p => p.number === filters.phone)
            const matchesAddress = !filters.address || user.personal_info?.addresses?.some(a => a.address_line === filters.address)

            return matchesUsername && matchesEmail && matchesRole && matchesFullName && matchesPhone && matchesAddress
        })
    }, [users, filters])

    const stats = useMemo(() => {
        const totalUsers = users.length
        const students = users.filter(u => u.role === 'student').length
        const teachers = users.filter(u => u.role === 'teacher').length
        const admins = users.filter(u => u.role === 'admin' || u.role === 'super_admin').length

        return { totalUsers, students, teachers, admins }
    }, [users])



    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const token = localStorage.getItem("token")
                if (!token) {
                    router.push("/login")
                    return
                }

                const response = await fetch("/api/users", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                })

                if (!response.ok) {
                    throw new Error("Failed to fetch users")
                }

                const result = await response.json()
                if (result.success && Array.isArray(result.data)) {
                    setUsers(result.data)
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

        fetchUsers()
    }, [router])

    const handleCreateClick = () => {
        setIsCreating(true)
        setCreatePassword("")
        setFormData({
            username: "",
            email: "",
            role: "student",
            personal_info: {
                first_name: "",
                last_name: "",
                phones: [],
                addresses: []
            }
        })
    }

    const handleUpdateClick = (user: User) => {
        setEditingUser(user)
        setFormData(JSON.parse(JSON.stringify(user))) // Deep copy to avoid reference issues
    }

    const handleDeleteClick = (userId: string) => {
        setDeletingUserId(userId)
    }

    const handleSaveCreate = async () => {
        try {
            const token = localStorage.getItem("token")
            const response = await fetch('/api/users', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    username: formData.username,
                    email: formData.email,
                    password: createPassword,
                    role: formData.role,
                    personal_info: formData.personal_info
                })
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => null)
                console.error("Create failed:", response.status, errorData)
                throw new Error(errorData?.message || `Failed to create user: ${response.status} ${response.statusText}`)
            }

            const result = await response.json()
            if (result.success) {
                // Refresh users list
                const refreshResponse = await fetch("/api/users", {
                    headers: { Authorization: `Bearer ${token}` },
                })
                const refreshResult = await refreshResponse.json()
                if (refreshResult.success && Array.isArray(refreshResult.data)) {
                    setUsers(refreshResult.data)
                }
                setIsCreating(false)
            }
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to create user")
        }
    }

    const handleConfirmDelete = async () => {
        if (!deletingUserId) return

        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/users/${deletingUserId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })

            if (!response.ok) {
                throw new Error("Failed to delete user")
            }

            setUsers(users.filter(u => u._id !== deletingUserId))
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to delete user")
        } finally {
            setDeletingUserId(null)
        }
    }

    const handleSaveUpdate = async () => {
        if (!editingUser) return

        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/users/${editingUser._id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => null)
                console.error("Update failed:", response.status, errorData)
                throw new Error(errorData?.message || `Failed to update user: ${response.status} ${response.statusText}`)
            }

            const result = await response.json()
            if (result.success) {
                setUsers(users.map(u => u._id === editingUser._id ? result.data : u))
                setEditingUser(null)
            }
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to update user")
        }
    }

    // Heplers for updating nested state
    const updatePersonalInfo = (field: string, value: string) => {
        setFormData(prev => ({
            ...prev,
            personal_info: {
                ...prev.personal_info!,
                [field]: value
            }
        }))
    }

    // Fetch subjects for a student user
    const fetchStudentSubjects = async (userId: string) => {
        // Skip if already loaded or currently loading
        if (studentSubjects[userId] || loadingSubjects.has(userId)) {
            return
        }

        try {
            setLoadingSubjects(prev => new Set(prev).add(userId))
            const token = localStorage.getItem("token")

            // First, get all students to find the student record for this user
            const studentResponse = await fetch("/api/students?limit=1000", {
                headers: { Authorization: `Bearer ${token}` }
            })

            if (!studentResponse.ok) {
                throw new Error("Failed to fetch students")
            }

            const studentResult = await studentResponse.json()

            if (studentResult.success && studentResult.data?.students) {
                // Find the student record matching this user ID
                const student = studentResult.data.students.find(
                    (s: any) => s.user_id._id === userId || s.user_id === userId
                )

                if (student) {
                    // Fetch detailed student info with subjects
                    const detailsResponse = await fetch(
                        `/api/students/${student._id}/details`,
                        { headers: { Authorization: `Bearer ${token}` } }
                    )

                    if (!detailsResponse.ok) {
                        throw new Error("Failed to fetch student details")
                    }

                    const detailsResult = await detailsResponse.json()

                    if (detailsResult.success && detailsResult.data.subjects) {
                        setStudentSubjects(prev => ({
                            ...prev,
                            [userId]: detailsResult.data.subjects
                        }))
                    } else {
                        // No subjects found
                        setStudentSubjects(prev => ({ ...prev, [userId]: [] }))
                    }
                } else {
                    // User is a student but no student record found
                    setStudentSubjects(prev => ({ ...prev, [userId]: [] }))
                }
            } else {
                setStudentSubjects(prev => ({ ...prev, [userId]: [] }))
            }
        } catch (error) {
            console.error('Failed to fetch student subjects:', error)
            setStudentSubjects(prev => ({ ...prev, [userId]: [] }))
        } finally {
            setLoadingSubjects(prev => {
                const next = new Set(prev)
                next.delete(userId)
                return next
            })
        }
    }

    // Subject management functions
    const fetchAvailableSubjects = async () => {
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
    }

    const fetchClassSubjectsForManagement = async (classId: string) => {
        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/class-subjects?class_id=${classId}&limit=1000`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            const result = await response.json()
            if (result.success && result.data?.class_subjects) {
                setClassSubjectsForManagement(result.data.class_subjects)
            }
        } catch (error) {
            console.error('Failed to fetch class subjects:', error)
        }
    }

    const handleManageSubjects = async (userId: string) => {
        try {
            const token = localStorage.getItem("token")

            // Get student record to find their class
            const studentResponse = await fetch("/api/students?limit=1000", {
                headers: { Authorization: `Bearer ${token}` }
            })
            const studentResult = await studentResponse.json()

            if (studentResult.success && studentResult.data?.students) {
                const student = studentResult.data.students.find(
                    (s: any) => s.user_id._id === userId || s.user_id === userId
                )

                if (!student || !student.class_id) {
                    setError("Student has no assigned class")
                    return
                }

                const classId = student.class_id._id || student.class_id
                const className = student.class_id.class_name || "Class"

                // Set dialog state
                setManagingSubjectsFor({
                    userId,
                    studentId: student._id,
                    classId,
                    className
                })

                // Fetch available subjects and class subjects
                await Promise.all([
                    fetchAvailableSubjects(),
                    fetchClassSubjectsForManagement(classId)
                ])
            }
        } catch (error) {
            console.error('Failed to open subject management:', error)
            setError(error instanceof Error ? error.message : "Failed to open subject management")
        }
    }

    const handleAddSubject = async (subjectId: string) => {
        if (!managingSubjectsFor) return

        setLoadingManagement(true)
        try {
            const token = localStorage.getItem("token")
            const response = await fetch('/api/class-subjects', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    class_id: managingSubjectsFor.classId,
                    subject_id: subjectId
                })
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => null)
                throw new Error(errorData?.message || "Failed to add subject")
            }

            // Refresh class subjects and invalidate student subjects cache
            await fetchClassSubjectsForManagement(managingSubjectsFor.classId)
            setStudentSubjects(prev => {
                const next = { ...prev }
                delete next[managingSubjectsFor.userId]
                return next
            })
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to add subject")
        } finally {
            setLoadingManagement(false)
        }
    }

    const handleRemoveSubject = async (classSubjectId: string) => {
        if (!managingSubjectsFor) return

        setLoadingManagement(false)
        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/class-subjects/${classSubjectId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => null)
                throw new Error(errorData?.message || "Failed to remove subject")
            }

            // Refresh class subjects and invalidate student subjects cache
            await fetchClassSubjectsForManagement(managingSubjectsFor.classId)
            setStudentSubjects(prev => {
                const next = { ...prev }
                delete next[managingSubjectsFor.userId]
                return next
            })
        } catch (error) {
            console.error(error)
            setError(error instanceof Error ? error.message : "Failed to remove subject")
        } finally {
            setLoadingManagement(false)
        }
    }

    const columns: ColumnDef<User>[] = useMemo(() => [
        {
            accessorKey: "username",
            header: "Username",
            cell: ({ row }) => <div className="font-medium">{row.getValue("username")}</div>,
        },
        {
            accessorKey: "email",
            header: "Email",
        },
        {
            accessorKey: "role",
            header: "Role",
            cell: ({ row }) => <div className="capitalize">{row.getValue("role")}</div>,
        },
        {
            id: "full_name",
            header: "Full Name",
            cell: ({ row }) => {
                const personaInfo = row.original.personal_info
                if (!personaInfo) return <div>N/A</div>
                const { first_name, last_name } = personaInfo
                return <div>{`${first_name || ''} ${last_name || ''}`}</div>
            },
        },
        {
            id: "phone",
            header: "Phone",
            cell: ({ row }) => {
                const phones = row.original.personal_info.phones
                if (!phones || phones.length === 0) {
                    return <div>N/A</div>
                }

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Phones</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {phones.map((phone, index) => (
                                <DropdownMenuItem key={index}>
                                    {phone.type}: {phone.number}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            },
        },
        {
            id: "addresses",
            header: "Addresses",
            cell: ({ row }) => {
                const addresses = row.original.personal_info.addresses

                if (!addresses || addresses.length === 0) {
                    return <div>N/A</div>
                }

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Addresses</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {addresses.map((address, index) => (
                                <DropdownMenuItem key={index}>
                                    {address.type}: {address.address_line}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            },
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => {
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
    ], [users])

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
        return <div className="p-4">Loading users...</div>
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
                <h1 className="text-2xl font-bold">Users Dashboard</h1>
                <Button onClick={handleCreateClick}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create User
                </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Total Users
                        </CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalUsers}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Students
                        </CardTitle>
                        <GraduationCap className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.students}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Teachers
                        </CardTitle>
                        <School className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.teachers}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Admins
                        </CardTitle>
                        <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.admins}</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 mb-4">
                {renderFilter('username', 'Username')}
                {renderFilter('email', 'Email')}
                {renderFilter('role', 'Role')}
                {renderFilter('fullName', 'Full Name')}
                {renderFilter('phone', 'Phone')}
                {renderFilter('address', 'Address')}
            </div>

            {hasActiveFilters && (
                <div className="mb-4">
                    <Button
                        variant="ghost"
                        onClick={() => setFilters({
                            username: "",
                            email: "",
                            role: "",
                            fullName: "",
                            phone: "",
                            address: ""
                        })}
                        className="h-8"
                    >
                        Reset All Filters
                    </Button>
                </div>
            )}

            <DataTable columns={columns} data={filteredUsers} />

            {/* Create Dialog */}
            <Dialog open={isCreating} onOpenChange={(open) => !open && setIsCreating(false)}>
                <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Create New User</DialogTitle>
                        <DialogDescription>
                            Add a new user to the system.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="create_username">Username *</Label>
                                <Input
                                    id="create_username"
                                    value={formData.username || ""}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="create_email">Email *</Label>
                                <Input
                                    id="create_email"
                                    type="email"
                                    value={formData.email || ""}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="create_password">Password *</Label>
                                <Input
                                    id="create_password"
                                    type="password"
                                    value={createPassword}
                                    onChange={(e) => setCreatePassword(e.target.value)}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label>Role *</Label>
                                <select
                                    className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    value={formData.role || ""}
                                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                >
                                    <option value="student">Student</option>
                                    <option value="teacher">Teacher</option>
                                    <option value="admin">Admin</option>
                                    <option value="super_admin">Super Admin</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="create_first_name">First Name</Label>
                                <Input
                                    id="create_first_name"
                                    value={formData.personal_info?.first_name || ""}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        personal_info: { ...formData.personal_info!, first_name: e.target.value }
                                    })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="create_last_name">Last Name</Label>
                                <Input
                                    id="create_last_name"
                                    value={formData.personal_info?.last_name || ""}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        personal_info: { ...formData.personal_info!, last_name: e.target.value }
                                    })}
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsCreating(false)}>Cancel</Button>
                        <Button onClick={handleSaveCreate}>Create User</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Update Dialog */}
            <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
                <DialogContent className="max-h-[80vh] overflow-y-auto max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Update User</DialogTitle>
                        <DialogDescription>
                            Make changes to the user profile here.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="username">Username</Label>
                                <Input
                                    id="username"
                                    value={formData.username || ""}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    value={formData.email || ""}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="first_name">First Name</Label>
                                <Input
                                    id="first_name"
                                    value={formData.personal_info?.first_name || ""}
                                    onChange={(e) => updatePersonalInfo('first_name', e.target.value)}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="last_name">Last Name</Label>
                                <Input
                                    id="last_name"
                                    value={formData.personal_info?.last_name || ""}
                                    onChange={(e) => updatePersonalInfo('last_name', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label>Role</Label>
                            <select
                                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                value={formData.role || ""}
                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                            >
                                <option value="student">Student</option>
                                <option value="teacher">Teacher</option>
                                <option value="admin">Admin</option>
                                <option value="super_admin">Super Admin</option>
                            </select>
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center justify-between">
                                <Label>Phone Numbers</Label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setFormData(prev => ({
                                        ...prev,
                                        personal_info: {
                                            ...prev.personal_info!,
                                            phones: [...(prev.personal_info?.phones || []), { number: "", type: "mobile" }]
                                        }
                                    }))}
                                >
                                    Add Phone
                                </Button>
                            </div>
                            <div className="space-y-2">
                                {formData.personal_info?.phones?.map((phone, index) => (
                                    <div key={index} className="flex gap-2 items-center">
                                        <select
                                            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                            value={phone.type}
                                            onChange={(e) => {
                                                const newPhones = [...(formData.personal_info?.phones || [])]
                                                newPhones[index] = { ...phone, type: e.target.value }
                                                setFormData(prev => ({
                                                    ...prev,
                                                    personal_info: { ...prev.personal_info!, phones: newPhones }
                                                }))
                                            }}
                                        >
                                            <option value="mobile">Mobile</option>
                                            <option value="home">Home</option>
                                            <option value="work">Work</option>
                                        </select>
                                        <Input
                                            value={phone.number}
                                            onChange={(e) => {
                                                const newPhones = [...(formData.personal_info?.phones || [])]
                                                newPhones[index] = { ...phone, number: e.target.value }
                                                setFormData(prev => ({
                                                    ...prev,
                                                    personal_info: { ...prev.personal_info!, phones: newPhones }
                                                }))
                                            }}
                                            placeholder="Number"
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => {
                                                const newPhones = [...(formData.personal_info?.phones || [])]
                                                newPhones.splice(index, 1)
                                                setFormData(prev => ({
                                                    ...prev,
                                                    personal_info: { ...prev.personal_info!, phones: newPhones }
                                                }))
                                            }}
                                        >
                                            <Trash className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center justify-between">
                                <Label>Addresses</Label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setFormData(prev => ({
                                        ...prev,
                                        personal_info: {
                                            ...prev.personal_info!,
                                            addresses: [...(prev.personal_info?.addresses || []), { address_line: "", type: "home" }]
                                        }
                                    }))}
                                >
                                    Add Address
                                </Button>
                            </div>
                            <div className="space-y-4">
                                {formData.personal_info?.addresses?.map((address, index) => (
                                    <div key={index} className="space-y-2 border p-2 rounded relative">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="absolute right-2 top-2"
                                            onClick={() => {
                                                const newAddresses = [...(formData.personal_info?.addresses || [])]
                                                newAddresses.splice(index, 1)
                                                setFormData(prev => ({
                                                    ...prev,
                                                    personal_info: { ...prev.personal_info!, addresses: newAddresses }
                                                }))
                                            }}
                                        >
                                            <Trash className="h-4 w-4" />
                                        </Button>
                                        <div className="grid grid-cols-3 gap-2 pr-10">
                                            <select
                                                className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring col-span-1"
                                                value={address.type}
                                                onChange={(e) => {
                                                    const newAddresses = [...(formData.personal_info?.addresses || [])]
                                                    newAddresses[index] = { ...address, type: e.target.value }
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        personal_info: { ...prev.personal_info!, addresses: newAddresses }
                                                    }))
                                                }}
                                            >
                                                <option value="home">Home</option>
                                                <option value="work">Work</option>
                                                <option value="billing">Billing</option>
                                            </select>
                                            <Input
                                                className="col-span-2"
                                                value={address.address_line}
                                                onChange={(e) => {
                                                    const newAddresses = [...(formData.personal_info?.addresses || [])]
                                                    newAddresses[index] = { ...address, address_line: e.target.value }
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        personal_info: { ...prev.personal_info!, addresses: newAddresses }
                                                    }))
                                                }}
                                                placeholder="Address Line"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleSaveUpdate}>Save changes</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Alert Dialog */}
            <AlertDialog open={!!deletingUserId} onOpenChange={(open) => !open && setDeletingUserId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the user account.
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
                            <Alert className="mt-2">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>
                                    <strong>Note:</strong> Changes will affect all students in this class
                                </AlertDescription>
                            </Alert>
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        {/* Current Subjects */}
                        <div>
                            <h3 className="text-sm font-medium mb-3">Current Subjects</h3>
                            {classSubjectsForManagement.length === 0 ? (
                                <div className="text-sm text-muted-foreground text-center py-4 border rounded-md">
                                    No subjects assigned to this class
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {classSubjectsForManagement.map((classSubject) => (
                                        <div
                                            key={classSubject._id}
                                            className="flex items-center justify-between p-3 border rounded-md hover:bg-muted/50"
                                        >
                                            <div className="flex-1">
                                                <div className="font-medium">
                                                    {classSubject.subject_id.subject_name}
                                                </div>
                                                <div className="text-sm text-muted-foreground">
                                                    {classSubject.subject_id.subject_code} • {classSubject.subject_id.credits} credits
                                                </div>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleRemoveSubject(classSubject._id)}
                                                disabled={loadingManagement}
                                            >
                                                <X className="h-4 w-4 text-red-500" />
                                                <span className="sr-only">Remove</span>
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Add Subject */}
                        <div>
                            <h3 className="text-sm font-medium mb-3">Add Subject</h3>
                            <div className="flex gap-2">
                                <select
                                    className="flex-1 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                    onChange={(e) => {
                                        if (e.target.value) {
                                            handleAddSubject(e.target.value)
                                            e.target.value = ""
                                        }
                                    }}
                                    disabled={loadingManagement}
                                >
                                    <option value="">Select a subject to add...</option>
                                    {availableSubjects
                                        .filter(subject =>
                                            !classSubjectsForManagement.some(
                                                cs => cs.subject_id._id === subject._id
                                            )
                                        )
                                        .map(subject => (
                                            <option key={subject._id} value={subject._id}>
                                                {subject.subject_name} ({subject.subject_code})
                                            </option>
                                        ))
                                    }
                                </select>
                            </div>
                            <p className="text-xs text-muted-foreground mt-2">
                                Select a subject from the dropdown to add it to this class
                            </p>
                        </div>

                        {loadingManagement && (
                            <div className="flex items-center justify-center py-4">
                                <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
                                <span className="ml-2 text-sm text-muted-foreground">Processing...</span>
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button onClick={() => setManagingSubjectsFor(null)}>Done</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

