"use client"

import { useEffect, useState, useCallback, useMemo } from "react"
import { useLanguage } from "@/context/LanguageContext"
import { useTheme } from "@/context/ThemeContext"
import { useRouter } from "next/navigation"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import {
    Calendar,
    User,
    BookOpen,
    CheckCircle2,
    XCircle,
    Clock,
    MoreHorizontal,
    Trash,
    Pencil,
    AlertCircle,
    Plus,
    FileText,
    ChevronDown,
    Check,
    PieChart as PieChartIcon,
    BarChart3,
    RefreshCw
} from "lucide-react"

import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts"

import {
    ChartConfig,
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from "@/components/ui/chart"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

interface Absence {
    _id: string
    student_id: {
        _id: string
        student_code: string
        user_id: {
            personal_info: {
                first_name: string
                last_name: string
            }
        }
    }
    class_subject_id: {
        _id: string
        class_id: {
            class_name: string
        }
        subject_id: {
            subject_name: string
            subject_code: string
        }
    }
    date: string
    session: 'morning' | 'afternoon'
    period: string
    reason: string
    reason_details?: string
    status: 'pending' | 'approved' | 'rejected'
}

interface Student {
    _id: string
    student_code: string
    user_id: {
        personal_info: {
            first_name: string
            last_name: string
        }
    }
}

interface ClassSubject {
    _id: string
    class_id: {
        class_name: string
    }
    subject_id: {
        subject_name: string
    }
}

export default function AttendancePage() {
    const { t, language, dir } = useLanguage()
    const { theme } = useTheme()
    const router = useRouter()

    const [absences, setAbsences] = useState<Absence[]>([])
    const [students, setStudents] = useState<Student[]>([])
    const [availableSubjects, setAvailableSubjects] = useState<ClassSubject[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [isReportDialogOpen, setIsReportDialogOpen] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [selectedAbsence, setSelectedAbsence] = useState<Absence | null>(null)
    const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
    const [subjectsLoading, setSubjectsLoading] = useState(false)

    // Form state
    const [statsRange, setStatsRange] = useState("daily")
    const [statsData, setStatsData] = useState<any[]>([])
    const [loadingStats, setLoadingStats] = useState(false)
    const [formData, setFormData] = useState({
        student_id: '',
        class_subject_id: '',
        date: new Date().toISOString().split('T')[0],
        reason: 'other',
        reason_details: '',
        session: 'morning',
        period: 'full_day'
    })

    // Filter state
    type FilterKey = 'studentName' | 'className' | 'subjectName' | 'status'
    const [filters, setFilters] = useState<Record<FilterKey, string>>({
        studentName: "",
        className: "",
        subjectName: "",
        status: ""
    })
    const [searchQueries, setSearchQueries] = useState<Record<FilterKey, string>>({
        studentName: "",
        className: "",
        subjectName: "",
        status: ""
    })
    const [dateStart, setDateStart] = useState("")
    const [dateEnd, setDateEnd] = useState("")

    // Extract options
    const filterOptions = useMemo(() => {
        const options = {
            studentName: new Set<string>(),
            className: new Set<string>(),
            subjectName: new Set<string>(),
            status: new Set<string>()
        }

        absences.forEach(a => {
            const studentName = `${a.student_id?.user_id?.personal_info?.first_name || ''} ${a.student_id?.user_id?.personal_info?.last_name || ''}`.trim()
            if (studentName) options.studentName.add(studentName)
            if (a.class_subject_id?.class_id?.class_name) options.className.add(a.class_subject_id.class_id.class_name)
            if (a.class_subject_id?.subject_id?.subject_name) options.subjectName.add(a.class_subject_id.subject_id.subject_name)
            if (a.status) options.status.add(a.status)
        })

        return {
            studentName: Array.from(options.studentName),
            className: Array.from(options.className),
            subjectName: Array.from(options.subjectName),
            status: Array.from(options.status)
        }
    }, [absences])

    const fetchInitialData = useCallback(async () => {
        try {
            const token = localStorage.getItem("token")
            if (!token) {
                router.push("/login")
                return
            }

            const [absencesRes, studentsRes] = await Promise.all([
                fetch("/api/absences?limit=1000", {
                    headers: { Authorization: `Bearer ${token}` },
                }),
                fetch("/api/students?limit=1000", {
                    headers: { Authorization: `Bearer ${token}` },
                })
            ])

            if (!absencesRes.ok || !studentsRes.ok) {
                throw new Error("Failed to fetch initial data")
            }

            const absencesResult = await absencesRes.json()
            const studentsResult = await studentsRes.json()

            if (absencesResult.success) setAbsences(absencesResult.data.absences)
            if (studentsResult.success) setStudents(studentsResult.data.students)
        } catch (err) {
            setError(err instanceof Error ? err.message : "An unknown error occurred")
        } finally {
            setLoading(false)
        }
    }, [router])

    useEffect(() => {
        fetchInitialData()
    }, [fetchInitialData])

    useEffect(() => {
        if (!isReportDialogOpen) {
            setFormData({
                student_id: '',
                class_subject_id: '',
                date: new Date().toISOString().split('T')[0],
                reason: 'other',
                reason_details: '',
                session: 'morning',
                period: 'full_day'
            })
            setAvailableSubjects([])
        }
    }, [isReportDialogOpen])

    useEffect(() => {
        const fetchStats = async () => {
            setLoadingStats(true)
            try {
                const token = localStorage.getItem("token")
                const response = await fetch(`/api/dashboard/attendance-stats?range=${statsRange}`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
                const result = await response.json()
                if (result.success) {
                    setStatsData(result.data)
                }
            } catch (err) {
                console.error("Failed to fetch attendance stats", err)
            } finally {
                setLoadingStats(false)
            }
        }
        fetchStats()
    }, [statsRange])

    const fetchStudentSubjects = useCallback(async (studentId: string) => {
        if (!studentId) {
            setAvailableSubjects([])
            return
        }
        setSubjectsLoading(true)
        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/students/${studentId}/details`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            if (response.ok) {
                const result = await response.json()
                if (result.success && Array.isArray(result.data?.subjects)) {
                    console.log(`Fetched ${result.data.subjects.length} subjects for student ${studentId}`)
                    const subjects = result.data.subjects.map((s: any) => ({
                        _id: s._id,
                        class_id: s.class_id || result.data.student?.class_id,
                        subject_id: s.subject_id
                    }))
                    setAvailableSubjects(subjects)
                } else {
                    console.warn("No subjects found in result.data.subjects", result)
                    setAvailableSubjects([])
                }
            } else {
                const errorResult = await response.json().catch(() => ({}))
                console.error("Failed response from student details API", response.status, errorResult)
                setAvailableSubjects([])
            }
        } catch (err) {
            console.error("Failed to fetch student subjects", err)
            setAvailableSubjects([])
        } finally {
            setSubjectsLoading(false)
        }
    }, [])

    const handleStatusUpdate = useCallback(async (id: string, status: 'approved' | 'rejected') => {
        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/absences/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ status })
            })

            if (!response.ok) {
                const result = await response.json().catch(() => ({}))
                throw new Error(result.message || `Failed to ${status} absence`)
            }

            setAbsences(prev => prev.map(a => a._id === id ? { ...a, status } : a))
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update status")
        }
    }, [])

    const handleDelete = useCallback(async (id: string) => {
        if (!confirm("Are you sure you want to delete this record?")) return

        try {
            const token = localStorage.getItem("token")
            const response = await fetch(`/api/absences/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            })

            if (!response.ok) {
                const result = await response.json().catch(() => ({}))
                throw new Error(result.message || "Failed to delete absence")
            }

            setAbsences(prev => prev.filter(a => a._id !== id))
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete record")
        }
    }, [])

    const handleReportSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        // Client-side validation
        if (!formData.student_id) {
            setError("Please select a student")
            return
        }
        if (!formData.date) {
            setError("Please select a date")
            return
        }

        setSubmitting(true)
        setError(null)

        try {
            const token = localStorage.getItem("token")
            const response = await fetch("/api/absences", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    student_id: formData.student_id,
                    class_subject_id: formData.class_subject_id || undefined, // Send undefined if empty to avoid MongoId errors on backend if not optional
                    date: formData.date,
                    reason: formData.reason,
                    reason_details: formData.reason_details,
                    session: formData.session,
                    period: formData.period
                })
            })

            const result = await response.json()
            if (!response.ok) {
                // Parse detailed backend errors
                const errorMessage = result.errors && result.errors.length > 0
                    ? result.errors.join(", ")
                    : (result.message || "Failed to report absence")
                throw new Error(errorMessage)
            }

            setIsReportDialogOpen(false)
            fetchInitialData() // Refresh list
            setFormData({
                student_id: '',
                class_subject_id: '',
                date: new Date().toISOString().split('T')[0],
                reason: 'other',
                reason_details: '',
                session: 'morning',
                period: 'full_day'
            })
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to submit report")
        } finally {
            setSubmitting(false)
        }
    }

    const filteredAbsences = useMemo(() => {
        return absences.filter(absence => {
            const studentName = `${absence.student_id?.user_id?.personal_info?.first_name || ''} ${absence.student_id?.user_id?.personal_info?.last_name || ''}`.trim()

            const matchesStudent = !filters.studentName || studentName === filters.studentName
            const matchesClass = !filters.className || absence.class_subject_id?.class_id?.class_name === filters.className
            const matchesSubject = !filters.subjectName || absence.class_subject_id?.subject_id?.subject_name === filters.subjectName
            const matchesStatus = !filters.status || absence.status === filters.status

            // Date range filter
            let matchesDate = true
            if (dateStart) {
                matchesDate = matchesDate && new Date(absence.date) >= new Date(dateStart)
            }
            if (dateEnd) {
                matchesDate = matchesDate && new Date(absence.date) <= new Date(dateEnd)
            }

            return matchesStudent && matchesClass && matchesSubject && matchesStatus && matchesDate
        })
    }, [absences, filters, dateStart, dateEnd])

    const stats = useMemo(() => {
        const total = filteredAbsences.length
        const pending = filteredAbsences.filter(a => a.status === 'pending').length
        const approved = filteredAbsences.filter(a => a.status === 'approved').length
        const rejected = filteredAbsences.filter(a => a.status === 'rejected').length

        // Chart Data
        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date()
            d.setDate(d.getDate() - i)
            return d.toISOString().split('T')[0]
        }).reverse()

        const dailyStats = last7Days.map(date => {
            const count = filteredAbsences.filter(a => a.date.startsWith(date)).length
            return { date, count }
        })

        const statusStats = [
            { status: "approved", count: approved, fill: "var(--chart-2)" },
            { status: "pending", count: pending, fill: "var(--chart-3)" },
            { status: "rejected", count: rejected, fill: "var(--chart-5)" },
        ].filter(s => s.count > 0)

        return { total, pending, approved, rejected, dailyStats, statusStats }
    }, [filteredAbsences])

    const chartConfig = {
        count: {
            label: "Absences",
            color: "var(--primary)",
        },
        approved: {
            label: "Approved",
            color: "var(--chart-2)",
        },
        pending: {
            label: "Pending",
            color: "var(--chart-3)",
        },
        rejected: {
            label: "Rejected",
            color: "var(--chart-5)",
        },
    } satisfies ChartConfig

    const columns: ColumnDef<Absence>[] = useMemo(() => [
        {
            accessorKey: "date",
            header: "Date",
            cell: ({ row }) => {
                const date = new Date(row.getValue("date"))
                return <div>{date.toLocaleDateString()}</div>
            },
        },
        {
            id: "student",
            header: "Student",
            cell: ({ row }) => {
                const student = row.original.student_id
                const info = student?.user_id?.personal_info
                return (
                    <div className="flex flex-col">
                        <span className="font-medium">{info ? `${info.first_name} ${info.last_name}` : 'N/A'}</span>
                        <span className="text-xs text-muted-foreground">{student?.student_code || 'N/A'}</span>
                    </div>
                )
            },
        },
        {
            id: "class_subject",
            header: "Class / Subject",
            cell: ({ row }) => {
                const cs = row.original.class_subject_id
                return (
                    <div className="flex flex-col">
                        <span className="font-medium">{cs?.class_id?.class_name || 'N/A'}</span>
                        <span className="text-xs text-muted-foreground">{cs?.subject_id?.subject_name || t("general")}</span>
                    </div>
                )
            },
        },
        {
            accessorKey: "reason",
            header: "Reason",
            cell: ({ row }) => <div className="capitalize">{row.getValue("reason")}</div>,
        },
        {
            accessorKey: "status",
            header: "Status",
            cell: ({ row }) => {
                const status = row.getValue("status") as string
                return (
                    <Badge className={
                        status === 'approved' ? 'bg-[var(--chart-2)] hover:bg-[var(--chart-2)]/80' :
                            status === 'rejected' ? 'bg-[var(--chart-5)] hover:bg-[var(--chart-5)]/80' :
                                'bg-[var(--chart-3)] hover:bg-[var(--chart-3)]/80'
                    }>
                        {status.toUpperCase()}
                    </Badge>
                )
            },
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => {
                const record = row.original
                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => {
                                setSelectedAbsence(record)
                                setIsViewDialogOpen(true)
                            }}>
                                <FileText className="mr-2 h-4 w-4" /> View Details
                            </DropdownMenuItem>
                            {record.status === 'pending' && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => handleStatusUpdate(record._id, 'approved')}>
                                        <CheckCircle2 className="mr-2 h-4 w-4 text-primary" /> Approve
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleStatusUpdate(record._id, 'rejected')}>
                                        <XCircle className="mr-2 h-4 w-4 text-red-600" /> Reject
                                    </DropdownMenuItem>
                                </>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600" onClick={() => handleDelete(record._id)}>
                                <Trash className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            },
        },
    ], [handleStatusUpdate, handleDelete])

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
                        <span className="truncate">{currentValue || "All"}</span>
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

    if (loading) return <div className="p-8">Loading attendance records...</div>

    return (
        <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Attendance</h1>
                    <p className="text-muted-foreground text-sm mt-1">
                        Track and manage student absences across classes.
                    </p>
                </div>
                <Dialog open={isReportDialogOpen} onOpenChange={setIsReportDialogOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" /> Report Absence
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Report Absence</DialogTitle>
                            <DialogDescription>
                                Create a new absence record for a student.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleReportSubmit} className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="student">Student <span className="text-destructive">*</span></Label>
                                <select
                                    id="student"
                                    className="w-full p-2 border rounded-md bg-background"
                                    value={formData.student_id}
                                    onChange={(e) => {
                                        setFormData({ ...formData, student_id: e.target.value, class_subject_id: '' })
                                        fetchStudentSubjects(e.target.value)
                                    }}
                                    required
                                >
                                    <option value="">{t("selectStudent")}</option>
                                    {students.map(s => (
                                        <option key={s._id} value={s._id}>
                                            {s.user_id?.personal_info?.first_name} {s.user_id?.personal_info?.last_name} ({s.student_code})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2 relative">
                                <Label htmlFor="subject">Subject</Label>
                                {subjectsLoading && (
                                    <div className="absolute right-3 top-9">
                                        <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
                                    </div>
                                )}
                                <select
                                    id="subject"
                                    className="w-full p-2 border rounded-md bg-background"
                                    value={formData.class_subject_id}
                                    onChange={(e) => setFormData({ ...formData, class_subject_id: e.target.value })}
                                    disabled={!formData.student_id || subjectsLoading}
                                >
                                    <option value="">
                                        {subjectsLoading ? "Loading subjects..." : t("selectSubject")}
                                    </option>
                                    {!subjectsLoading && availableSubjects.map(sub => (
                                        <option key={sub._id} value={sub._id}>
                                            {sub.subject_id?.subject_name} ({sub.class_id?.class_name || 'N/A'})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="session">{t("session")} <span className="text-destructive">*</span></Label>
                                    <select
                                        id="session"
                                        className="w-full p-2 border rounded-md bg-background"
                                        value={formData.session}
                                        onChange={(e) => setFormData({ ...formData, session: e.target.value as any })}
                                        required
                                    >
                                        <option value="morning">{t("morning")}</option>
                                        <option value="afternoon">{t("afternoon")}</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="period">{t("period")} <span className="text-destructive">*</span></Label>
                                    <select
                                        id="period"
                                        className="w-full p-2 border rounded-md bg-background"
                                        value={formData.period}
                                        onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                                        required
                                    >
                                        <option value="full_day">{t("fullDay")}</option>
                                        <option value="first_period">{t("firstPeriod")}</option>
                                        <option value="second_period">{t("secondPeriod")}</option>
                                        <option value="third_period">{t("thirdPeriod")}</option>
                                        <option value="fourth_period">{t("fourthPeriod")}</option>
                                        <option value="fifth_period">{t("fifthPeriod")}</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="date">Date <span className="text-destructive">*</span></Label>
                                    <Input
                                        id="date"
                                        type="date"
                                        value={formData.date}
                                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="reason">Reason <span className="text-destructive">*</span></Label>
                                    <select
                                        id="reason"
                                        className="w-full p-2 border rounded-md bg-background"
                                        value={formData.reason}
                                        onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                                        required
                                    >
                                        <option value="sickness">Sickness</option>
                                        <option value="family">Family</option>
                                        <option value="vacation">Vacation</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="details">Details (Optional)</Label>
                                <Input
                                    id="details"
                                    value={formData.reason_details}
                                    onChange={(e) => setFormData({ ...formData, reason_details: e.target.value })}
                                    placeholder="Brief explanation..."
                                />
                            </div>
                            <DialogFooter>
                                <Button type="submit" disabled={submitting}>
                                    {submitting ? "Submitting..." : "Submit Report"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>


            {error && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Absences</CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Pending Approval</CardTitle>
                        <Clock className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.pending}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Approved</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-[#0d9488]" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.approved}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Rejected</CardTitle>
                        <XCircle className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.rejected}</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-4">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Attendance Analytics</CardTitle>
                            <CardDescription>
                                {statsRange === 'daily' ? 'Absences over the last 7 days.' :
                                    statsRange === 'monthly' ? 'Absences by month.' : 'Absences by year.'}
                            </CardDescription>
                        </div>
                        <Select value={statsRange} onValueChange={setStatsRange}>
                            <SelectTrigger className="w-[120px] h-8">
                                <SelectValue placeholder="Range" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="daily">Daily</SelectItem>
                                <SelectItem value="monthly">Monthly</SelectItem>
                                <SelectItem value="yearly">Yearly</SelectItem>
                            </SelectContent>
                        </Select>
                    </CardHeader>
                    <CardContent className="pl-2">
                        {loadingStats ? (
                            <div className="h-[200px] flex items-center justify-center text-sm text-muted-foreground">
                                Loading stats...
                            </div>
                        ) : (
                            <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                                <BarChart data={statsData}>
                                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                                    <XAxis
                                        dataKey="label"
                                        tickLine={false}
                                        tickMargin={10}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={10}
                                        width={30}
                                    />
                                    <ChartTooltip
                                        cursor={false}
                                        content={<ChartTooltipContent />}
                                    />
                                    <Bar dataKey="absences" fill="var(--color-count)" radius={8} />
                                </BarChart>
                            </ChartContainer>
                        )}
                    </CardContent>
                </Card>
                <Card className="col-span-3">
                    <CardHeader>
                        <CardTitle>Status Distribution</CardTitle>
                        <CardDescription>Overview of absence statuses.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[250px]">
                            <PieChart>
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent hideLabel />}
                                />
                                <Pie
                                    data={stats.statusStats}
                                    dataKey="count"
                                    nameKey="status"
                                    innerRadius={60}
                                >
                                    {stats.statusStats.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Pie>
                                <ChartLegend
                                    content={<ChartLegendContent nameKey="status" />}
                                    className="-translate-y-2 flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
                                />
                            </PieChart>
                        </ChartContainer>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Filters</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6 items-end">
                        <div className="space-y-2">
                            <Label>Student</Label>
                            {renderFilter("studentName", "Student")}
                        </div>
                        <div className="space-y-2">
                            <Label>Class</Label>
                            {renderFilter("className", "Class")}
                        </div>
                        <div className="space-y-2">
                            <Label>Subject</Label>
                            {renderFilter("subjectName", "Subject")}
                        </div>
                        <div className="space-y-2">
                            <Label>Status</Label>
                            {renderFilter("status", "Status")}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="date-start">Start Date</Label>
                            <Input
                                id="date-start"
                                type="date"
                                value={dateStart}
                                onChange={(e) => setDateStart(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="date-end">End Date</Label>
                            <Input
                                id="date-end"
                                type="date"
                                value={dateEnd}
                                onChange={(e) => setDateEnd(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="mt-4 flex justify-end">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setFilters({
                                    studentName: "",
                                    className: "",
                                    subjectName: "",
                                    status: ""
                                })
                                setDateStart("")
                                setDateEnd("")
                            }}
                        >
                            Clear Filters
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Absence Records</CardTitle>
                    <CardDescription>A list of all student absence reports in the system.</CardDescription>
                </CardHeader>
                <CardContent>
                    <DataTable columns={columns} data={filteredAbsences} />
                </CardContent>
            </Card>

            <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Absence Details</DialogTitle>
                        <DialogDescription>
                            Detailed information about this absence record.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedAbsence && (
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <span className="font-medium">Student:</span>
                                <span className="col-span-3">
                                    {selectedAbsence.student_id?.user_id?.personal_info?.first_name} {selectedAbsence.student_id?.user_id?.personal_info?.last_name}
                                </span>
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <span className="font-medium">Date:</span>
                                <span className="col-span-3">
                                    {new Date(selectedAbsence.date).toLocaleDateString()}
                                </span>
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <span className="font-medium">Class:</span>
                                <span className="col-span-3">
                                    {selectedAbsence.class_subject_id?.class_id?.class_name}
                                </span>
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <span className="font-medium">Subject:</span>
                                <span className="col-span-3">
                                    {selectedAbsence.class_subject_id?.subject_id?.subject_name}
                                </span>
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <span className="font-medium">Reason:</span>
                                <span className="col-span-3 capitalize">{selectedAbsence.reason}</span>
                            </div>
                            {selectedAbsence.reason_details && (
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <span className="font-medium">Details:</span>
                                    <span className="col-span-3">{selectedAbsence.reason_details}</span>
                                </div>
                            )}
                            <div className="grid grid-cols-4 items-center gap-4">
                                <span className="font-medium">Status:</span>
                                <span className="col-span-3 capitalize">
                                    <Badge className={
                                        selectedAbsence.status === 'approved' ? 'bg-[var(--chart-2)] hover:bg-[var(--chart-2)]/80' :
                                            selectedAbsence.status === 'rejected' ? 'bg-[var(--chart-5)] hover:bg-[var(--chart-5)]/80' :
                                                'bg-[var(--chart-3)] hover:bg-[var(--chart-3)]/80'
                                    }>
                                        {selectedAbsence.status.toUpperCase()}
                                    </Badge>
                                </span>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
