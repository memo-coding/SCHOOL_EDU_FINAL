"use client"

import { useEffect, useState, useMemo, useCallback } from "react"
import { useRouter } from "next/navigation"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"
import { toast } from "sonner"
import { Pencil, Trash, Check, Users, GraduationCap, School, ShieldAlert, Plus, ChevronDown } from "lucide-react"
import api from "@/lib/axios"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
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
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { fetchUsers, createUser, updateUser, deleteUser, User } from "@/store/slices/userSlice"
import { LoadingSpinner, ErrorState, FilterMenu } from "@/components/shared"
import * as z from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"

const userSchema = z.object({
    username: z.string().min(3, "Username must be at least 3 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters").optional().or(z.literal("")),
    role: z.enum(["student", "teacher", "admin", "super_admin"]),
    personal_info: z.object({
        first_name: z.string().min(1, "First name is required"),
        last_name: z.string().min(1, "Last name is required"),
        phones: z.array(z.object({ number: z.string(), type: z.string() })).default([]),
        addresses: z.array(z.object({ address_line: z.string(), type: z.string() })).default([]),
    }),
    subjects: z.array(z.string()).default([])
})

type UserFormValues = z.infer<typeof userSchema>


export default function UsersPage() {
    const dispatch = useAppDispatch()
    const { list: users, stats, loading, error: reduxError } = useAppSelector((state) => state.users)
    const router = useRouter()

    const [editingUser, setEditingUser] = useState<User | null>(null)
    const [deletingUserId, setDeletingUserId] = useState<string | null>(null)
    const [isCreating, setIsCreating] = useState(false)
    const [availableSubjects, setAvailableSubjects] = useState<any[]>([])

    const form = useForm<UserFormValues>({
        resolver: zodResolver(userSchema) as any,
        defaultValues: {
            username: "",
            email: "",
            password: "",
            role: "student",
            personal_info: {
                first_name: "",
                last_name: "",
                phones: [],
                addresses: []
            },
            subjects: []
        }
    })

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


    useEffect(() => {
        dispatch(fetchUsers())
        // Fetch all subjects for teacher assignment
        const loadSubjects = async () => {
            try {
                const res = await api.get('/subjects', { params: { limit: 100 } })
                console.log('[DEBUG] Subjects API response:', JSON.stringify(res.data, null, 2))
                if (res.data.success) {
                    // API returns { data: { subjects: [...], pagination: {} } }
                    const subjectsData = res.data.data?.subjects || res.data.data || []
                    console.log('[DEBUG] Parsed subjectsData:', subjectsData, 'isArray:', Array.isArray(subjectsData), 'length:', subjectsData?.length)
                    setAvailableSubjects(Array.isArray(subjectsData) ? subjectsData : [])
                }
            } catch (err) {
                console.error("Failed to load subjects", err)
            }
        }
        loadSubjects()
    }, [dispatch])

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
            username: Array.from(options.username).sort(),
            email: Array.from(options.email).sort(),
            role: Array.from(options.role).sort(),
            fullName: Array.from(options.fullName).sort(),
            phone: Array.from(options.phone).sort(),
            address: Array.from(options.address).sort()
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

    const handleCreateClick = useCallback(() => {
        setIsCreating(true)
        form.reset({
            username: "",
            email: "",
            password: "",
            role: "student",
            personal_info: {
                first_name: "",
                last_name: "",
                phones: [],
                addresses: []
            },
            subjects: []
        })
    }, [form])

    const handleUpdateClick = useCallback((user: User) => {
        setEditingUser(user)
        form.reset({
            username: user.username,
            email: user.email,
            role: user.role,
            personal_info: {
                first_name: user.personal_info?.first_name || "",
                last_name: user.personal_info?.last_name || "",
                phones: user.personal_info?.phones || [],
                addresses: user.personal_info?.addresses || []
            },
            subjects: user.teacher_profile?.subjects?.map((s: any) => typeof s === 'string' ? s : s._id) || []
        })
    }, [form])

    const onSaveCreate = async (data: UserFormValues) => {
        try {
            await dispatch(createUser(data)).unwrap()
            setIsCreating(false)
            toast.success("User created successfully")
        } catch (err: any) {
            toast.error(typeof err === 'string' ? err : "Failed to create user")
        }
    }

    const onSaveUpdate = async (data: UserFormValues) => {
        if (!editingUser) return
        try {
            await dispatch(updateUser({ id: editingUser._id, data })).unwrap()
            setEditingUser(null)
            toast.success("User updated successfully")
        } catch (err: any) {
            toast.error(typeof err === 'string' ? err : "Failed to update user")
        }
    }

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingUserId) return
        try {
            await dispatch(deleteUser(deletingUserId)).unwrap()
            setDeletingUserId(null)
            toast.success("User deleted successfully")
        } catch (err: any) {
            toast.error(typeof err === 'string' ? err : "Failed to delete user")
            setDeletingUserId(null)
        }
    }, [deletingUserId, dispatch])



    const columns: ColumnDef<User>[] = useMemo(() => [
        {
            accessorKey: "username",
            header: "Username",
            cell: ({ row }) => <div className="font-medium">{String(row.getValue("username") || '')}</div>,
        },
        {
            accessorKey: "email",
            header: "Email",
        },
        {
            accessorKey: "role",
            header: "Role",
            cell: ({ row }) => <div className="capitalize font-semibold">{String(row.getValue("role") || '')}</div>,
        },
        {
            id: "full_name",
            header: "Full Name",
            cell: ({ row }) => {
                const personaInfo = row.original.personal_info
                return <div>{`${personaInfo?.first_name || ''} ${personaInfo?.last_name || ''}`}</div>
            },
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => (
                <div className="flex gap-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleUpdateClick(row.original)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeletingUserId(row.original._id)}><Trash className="h-4 w-4 text-red-500" /></Button>
                </div>
            ),
        },
    ], [handleUpdateClick])

    if (reduxError && users.length === 0) {
        return (
            <div className="p-6">
                <ErrorState
                    title="User Management Error"
                    message={reduxError}
                    onRetry={() => dispatch(fetchUsers())}
                />
            </div>
        )
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
                <Button onClick={handleCreateClick} className="shadow-lg shadow-primary/20"><Plus className="mr-2 h-4 w-4" /> Create User</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="border-border/40 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Total Users</CardTitle>
                        <Users className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats.totalUsers}</div>
                    </CardContent>
                </Card>
                <Card className="border-border/40 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Students</CardTitle>
                        <GraduationCap className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-emerald-600">{stats.students}</div>
                    </CardContent>
                </Card>
                <Card className="border-border/40 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Teachers</CardTitle>
                        <School className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-orange-600">{stats.teachers}</div>
                    </CardContent>
                </Card>
                <Card className="border-border/40 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Admins</CardTitle>
                        <ShieldAlert className="h-4 w-4 text-rose-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-rose-600">{stats.admins}</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-2 bg-secondary/10 p-2 rounded-xl border border-border/40">
                <FilterMenu
                    label="Username"
                    options={filterOptions.username}
                    currentValue={filters.username}
                    onSelect={(val) => setFilters(prev => ({ ...prev, username: val }))}
                />
                <FilterMenu
                    label="Email"
                    options={filterOptions.email}
                    currentValue={filters.email}
                    onSelect={(val) => setFilters(prev => ({ ...prev, email: val }))}
                />
                <FilterMenu
                    label="Role"
                    options={filterOptions.role}
                    currentValue={filters.role}
                    onSelect={(val) => setFilters(prev => ({ ...prev, role: val }))}
                />
                <FilterMenu
                    label="Name"
                    options={filterOptions.fullName}
                    currentValue={filters.fullName}
                    onSelect={(val) => setFilters(prev => ({ ...prev, fullName: val }))}
                />
                <FilterMenu
                    label="Phone"
                    options={filterOptions.phone}
                    currentValue={filters.phone}
                    onSelect={(val) => setFilters(prev => ({ ...prev, phone: val }))}
                />
                <FilterMenu
                    label="Address"
                    options={filterOptions.address}
                    currentValue={filters.address}
                    onSelect={(val) => setFilters(prev => ({ ...prev, address: val }))}
                />
            </div>

            <div className="relative">
                {loading && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/50 backdrop-blur-sm rounded-xl">
                        <LoadingSpinner />
                    </div>
                )}
                <DataTable columns={columns} data={filteredUsers} />
            </div>

            {/* Create User Dialog */}
            <Dialog open={isCreating} onOpenChange={setIsCreating}>
                <DialogContent className="sm:max-w-[425px] max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Create New User</DialogTitle>
                        <DialogDescription>
                            Fill in the details below to create a new user account.
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSaveCreate as any)} className="space-y-4">
                            <FormField
                                control={form.control as any}
                                name="username"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Username</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Enter username" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email</FormLabel>
                                        <FormControl>
                                            <Input type="email" placeholder="Enter email" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Password</FormLabel>
                                        <FormControl>
                                            <Input type="password" placeholder="Enter password" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="role"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Role</FormLabel>
                                        <select {...field} className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                                            <option value="student">Student</option>
                                            <option value="teacher">Teacher</option>
                                            <option value="admin">Admin</option>
                                            <option value="super_admin">Super Admin</option>
                                        </select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control as any}
                                    name="personal_info.first_name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>First Name</FormLabel>
                                            <FormControl>
                                                <Input placeholder="First Name" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control as any}
                                    name="personal_info.last_name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Last Name</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Last Name" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            {form.watch("role") === "teacher" && availableSubjects.length > 0 && (
                                <div className="space-y-2">
                                    <FormLabel>Assign Subjects</FormLabel>
                                    <div className="grid grid-cols-2 gap-2 border border-border/50 p-3 rounded-md max-h-40 overflow-y-auto bg-background/50">
                                        {availableSubjects.map((subject: any) => (
                                            <label key={subject._id} className="flex items-center space-x-2 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    className="rounded border-input text-primary focus:ring-primary h-4 w-4"
                                                    checked={form.watch("subjects")?.includes(subject._id)}
                                                    onChange={(e) => {
                                                        const current = form.getValues("subjects") || []
                                                        if (e.target.checked) {
                                                            form.setValue("subjects", [...current, subject._id], { shouldDirty: true })
                                                        } else {
                                                            form.setValue("subjects", current.filter((id: string) => id !== subject._id), { shouldDirty: true })
                                                        }
                                                    }}
                                                />
                                                <span className="text-sm">{subject.subject_name} ({subject.subject_code})</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <DialogFooter className="pt-4">
                                <Button type="button" variant="outline" onClick={() => setIsCreating(false)}>Cancel</Button>
                                <Button type="submit">Create User</Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* Edit User Dialog */}
            <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
                <DialogContent className="sm:max-w-[425px] max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Edit User</DialogTitle>
                        <DialogDescription>
                            Make changes to the user profile here. Click save when you're done.
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSaveUpdate as any)} className="space-y-4">
                            <FormField
                                control={form.control as any}
                                name="username"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Username</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Enter username" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email</FormLabel>
                                        <FormControl>
                                            <Input type="email" placeholder="Enter email" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="role"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Role</FormLabel>
                                        <select {...field} className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                                            <option value="student">Student</option>
                                            <option value="teacher">Teacher</option>
                                            <option value="admin">Admin</option>
                                            <option value="super_admin">Super Admin</option>
                                        </select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control as any}
                                    name="personal_info.first_name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>First Name</FormLabel>
                                            <FormControl>
                                                <Input placeholder="First Name" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control as any}
                                    name="personal_info.last_name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Last Name</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Last Name" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            {form.watch("role") === "teacher" && availableSubjects.length > 0 && (
                                <div className="space-y-2">
                                    <FormLabel>Assign Subjects</FormLabel>
                                    <div className="grid grid-cols-2 gap-2 border border-border/50 p-3 rounded-md max-h-40 overflow-y-auto bg-background/50">
                                        {availableSubjects.map((subject: any) => (
                                            <label key={subject._id} className="flex items-center space-x-2 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    className="rounded border-input text-primary focus:ring-primary h-4 w-4"
                                                    checked={form.watch("subjects")?.includes(subject._id)}
                                                    onChange={(e) => {
                                                        const current = form.getValues("subjects") || []
                                                        if (e.target.checked) {
                                                            form.setValue("subjects", [...current, subject._id], { shouldDirty: true })
                                                        } else {
                                                            form.setValue("subjects", current.filter((id: string) => id !== subject._id), { shouldDirty: true })
                                                        }
                                                    }}
                                                />
                                                <span className="text-sm">{subject.subject_name} ({subject.subject_code})</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <DialogFooter className="pt-4">
                                <Button type="button" variant="outline" onClick={() => setEditingUser(null)}>Cancel</Button>
                                <Button type="submit">Save Changes</Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>


            {/* Delete Confirmation */}
            <AlertDialog open={!!deletingUserId} onOpenChange={(open) => !open && setDeletingUserId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action will permanently delete this user account. All associated data will be lost.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive hover:bg-destructive/90">Delete Account</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
