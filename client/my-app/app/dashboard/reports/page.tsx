"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import api from "@/lib/axios"
import { toast } from "sonner"
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    LineChart,
    Line,
    Cell,
    PieChart,
    Pie,
    Legend
} from "recharts"
import {
    BarChart3,
    TrendingUp,
    TrendingDown,
    DollarSign,
    Users,
    Activity,
    FileText,
    Download,
    Calendar
} from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Button } from "@/components/ui/button"

interface FinancialHealth {
    paid: number;
    pending: number;
    overdue: number;
    partial: number;
    totalCollected: number;
}

interface StudentStats {
    total: number;
    active: number;
}

interface ClassCapacityStats {
    class_name: string;
    current_students: number;
    capacity: number;
}

interface DashboardStatsData {
    financialHealth: FinancialHealth;
    students: StudentStats;
    classCapacity: ClassCapacityStats[];
}

interface AttendanceStatsData {
    month: string;
    absences: number;
}

export default function ReportsPage() {
    const { t, dir } = useLanguage()
    const [stats, setStats] = useState<DashboardStatsData | null>(null)
    const [attendanceData, setAttendanceData] = useState<AttendanceStatsData[]>([])
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = useCallback(async () => {
        try {
            const [statsRes, attendanceRes] = await Promise.all([
                api.get("/dashboard/stats"),
                api.get("/dashboard/attendance-stats")
            ])

            if (statsRes.data.success) setStats(statsRes.data.data)
            if (attendanceRes.data.success) setAttendanceData(attendanceRes.data.data)
        } catch (error: any) {
            console.error("Failed to fetch report data", error)
            toast.error(error.response?.data?.message || "Failed to load report data")
        } finally {
            setIsLoading(false)
        }
    }, [])

    if (isLoading) return <div className="p-8 text-center">{t("loading")}</div>

    const financialData = stats ? [
        { name: t("paidFees"), value: stats.financialHealth.paid, color: "var(--chart-2)" },
        { name: t("pendingFees"), value: stats.financialHealth.pending, color: "var(--chart-3)" },
        { name: t("overdueFees"), value: stats.financialHealth.overdue, color: "var(--chart-5)" },
        { name: t("partialFees"), value: stats.financialHealth.partial, color: "var(--chart-4)" },
    ] : []

    const studentStatusData = stats ? [
        { name: t("activeStudents"), value: stats.students.active, color: "hsl(var(--chart-1))" },
        { name: "Total", value: stats.students.total - stats.students.active, color: "hsl(var(--muted))" },
    ] : []

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8" dir={dir}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t("reports")}</h1>
                    <p className="text-muted-foreground">{t("reportsDesc")}</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 me-2" />
                        Export PDF
                    </Button>
                    <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 me-2" />
                        Export CSV
                    </Button>
                </div>
            </div>

            <Separator />

            {/* Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("totalStudents")}</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.students.total || 0}</div>
                        <p className="text-xs text-muted-foreground">
                            {stats?.students.active || 0} {t("activeStudents")}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("attendanceTrend")}</CardTitle>
                        <Activity className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {attendanceData.length > 0 ? attendanceData[attendanceData.length - 1].absences : 0}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {t("monthlyAbsences")}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("totalFees")}</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            LE {(stats?.financialHealth?.totalCollected || 0).toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {t("totalFeesDesc")}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("systemHealth")}</CardTitle>
                        <BarChart3 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">98.2%</div>
                        <p className="text-xs text-muted-foreground text-green-500">
                            {t("operational")}
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Attendance Chart */}
                <Card className="col-span-1">
                    <CardHeader>
                        <CardTitle>{t("attendanceReport")}</CardTitle>
                        <CardDescription>{t("attendanceTrend")}</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <ChartContainer config={{
                            absences: { label: t("monthlyAbsences"), color: "var(--primary)" }
                        }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={attendanceData}>
                                    <XAxis dataKey="month" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip content={<ChartTooltipContent />} />
                                    <Line type="monotone" dataKey="absences" stroke="var(--color-absences)" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </ChartContainer>
                    </CardContent>
                </Card>

                {/* Financial Chart */}
                <Card className="col-span-1">
                    <CardHeader>
                        <CardTitle>{t("financialReport")}</CardTitle>
                        <CardDescription>{t("feeDistribution")}</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={financialData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {financialData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Enrollment Summary */}
                <Card className="col-span-1 lg:col-span-2">
                    <CardHeader>
                        <CardTitle>{t("studentReport")}</CardTitle>
                        <CardDescription>{t("studentReportDesc")}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px] w-full mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stats?.classCapacity || []}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="class_name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip />
                                    <Bar dataKey="current_students" fill="var(--chart-1)" radius={[4, 4, 0, 0]} barSize={40} />
                                    <Bar dataKey="capacity" fill="var(--muted)" radius={[4, 4, 0, 0]} barSize={40} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
