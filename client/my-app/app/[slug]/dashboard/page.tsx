"use client"

import { useEffect, useMemo } from "react"
import { useRouter, useParams } from "next/navigation"
import dynamic from "next/dynamic"
const OverviewChart = dynamic(() => import("@/components/dashboard/overview-chart").then(mod => mod.OverviewChart), { ssr: false })
import { StatCard } from "@/components/dashboard/StatCard"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { FeeStatsCard } from "@/components/dashboard/fee-stats"
import { RecentActivity } from "@/components/dashboard/recent-activity"
import { ClassCapacity } from "@/components/dashboard/class-capacity"
import { FinancialHealthChart } from "@/components/dashboard/financial-chart"
import { useLanguage } from "@/context/LanguageContext"
import { LoadingSpinner, ErrorState } from "@/components/shared"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { fetchDashboardStats } from "@/store/slices/dashboardSlice"
import { ROLES } from "@/config/constants"
import { GraduationCap, Users, School, UserCog, TrendingUp, CreditCard, CheckCircle, Clock, CalendarCheck } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis, Tooltip as RechartsTooltip } from "recharts"

export default function DashboardPage() {
    const router = useRouter()
    const { slug } = useParams()
    const { t } = useLanguage()
    const dispatch = useAppDispatch()
    const { token, initialized, user } = useAppSelector((state) => state.auth)
    const { stats, loading, error } = useAppSelector((state) => state.dashboard)

    const isStudent = user?.role === ROLES.STUDENT
    const isTeacher = user?.role === ROLES.TEACHER

    useEffect(() => {
        if (!initialized) return

        if (!token) {
            router.push(`/${slug}/login`)
            return
        }
        dispatch(fetchDashboardStats())
    }, [dispatch, token, initialized])

    const feeChartData = useMemo(() => {
        if (!stats?.fees) return []
        if (isStudent && stats?.financialHealth) {
            return [
                { name: t("paid") || "Paid", value: stats.financialHealth.paid || 0, fill: "#22c55e" },
                { name: t("pending") || "Pending", value: stats.financialHealth.pending || 0, fill: "#eab308" },
                { name: t("overdue") || "Overdue", value: stats.financialHealth.overdue || 0, fill: "#ef4444" },
                { name: t("partial") || "Partial", value: stats.financialHealth.partial || 0, fill: "#3b82f6" },
            ]
        }
        return [
            { name: t("paid") || "Paid", value: stats.fees.paid || 0, fill: "#22c55e" },
            { name: t("pending") || "Pending", value: stats.fees.pending || 0, fill: "#eab308" },
            { name: t("overdue") || "Overdue", value: stats.fees.overdue || 0, fill: "#ef4444" },
            { name: t("partial") || "Partial", value: stats.fees.partial || 0, fill: "#3b82f6" },
        ]
    }, [stats, isStudent, t])

    const remainingBalance = useMemo(() => {
        if (!stats?.financialHealth) return 0
        const fh = stats.financialHealth
        return Math.max(0, (fh.totalExpected || 0) - (fh.totalCollected || 0))
    }, [stats])

    if ((loading || !initialized) && !stats) {
        return (
            <div className="p-8 flex items-center justify-center min-h-[400px]">
                <div className="flex flex-col items-center gap-4">
                    <LoadingSpinner />
                    <p className="text-muted-foreground animate-pulse">
                        {initialized ? t("loadingDashboardStats") || "Loading dashboard statistics..." : t("initializingSession") || "Initializing session..."}
                    </p>
                </div>
            </div>
        )
    }

    if (error && !stats) {
        return (
            <div className="p-8 flex items-center justify-center min-h-[400px]">
                <ErrorState
                    title={t("errorLoadingDashboard") || "Error Loading Dashboard"}
                    message={error}
                    onRetry={() => dispatch(fetchDashboardStats())}
                />
            </div>
        )
    }

    return (
        <div className="pt-2 px-6 pb-6 space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">{t("dashboard")}</h1>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {isStudent ? (
                    <>
                        <StatCard
                            title={t("totalFees") || "Total Fees"}
                            value={stats?.financialHealth?.totalExpected || 0}
                            sub={t("totalAmount") || "Total amount"}
                            icon={CreditCard}
                            colorClass="text-blue-500"
                        />
                        <StatCard
                            title={t("paid") || "Paid"}
                            value={stats?.financialHealth?.totalCollected || 0}
                            sub={t("paidFees") || "Paid fees"}
                            icon={CheckCircle}
                            colorClass="text-green-500"
                        />
                        <StatCard
                            title={t("remainingBalance") || "Remaining"}
                            value={remainingBalance}
                            sub={t("pending") || "Pending"}
                            icon={Clock}
                            colorClass="text-amber-500"
                        />
                        <StatCard
                            title={t("todayAttendance") || "Today's Attendance"}
                            value={stats?.attendance?.todayCount || 0}
                            sub={t("attendance") || "Attendance"}
                            icon={CalendarCheck}
                            colorClass="text-violet-500"
                        />
                    </>
                ) : (
                    <>
                        <StatCard
                            title={t("totalStudents") || "Total Students"}
                            value={stats?.students?.total || 0}
                            sub={`${stats?.students?.active || 0} ${t("active") || "active"}`}
                            icon={GraduationCap}
                            colorClass="text-blue-500"
                        />
                        <StatCard
                            title={t("classes") || "Classes"}
                            value={stats?.classes?.total || 0}
                            sub={t("acrossAllGrades") || "Across all grades"}
                            icon={School}
                            colorClass="text-amber-500"
                        />
                        {!isTeacher && (
                            <StatCard
                                title={t("teachers") || "Teachers"}
                                value={stats?.teachers?.total || 0}
                                sub={t("registeredTeachers") || "Registered teachers"}
                                icon={Users}
                                colorClass="text-indigo-500"
                            />
                        )}
                        {!isTeacher && (
                            <StatCard
                                title={t("users") || "Users"}
                                value={stats?.users?.total || 0}
                                sub={t("systemAdministrators") || "System administrators"}
                                icon={UserCog}
                                colorClass="text-violet-500"
                            />
                        )}
                        {isTeacher && (
                            <StatCard
                                title={t("todayAttendance") || "Today's Attendance"}
                                value={stats?.attendance?.todayCount || 0}
                                sub={t("attendance") || "Attendance"}
                                icon={CalendarCheck}
                                colorClass="text-violet-500"
                            />
                        )}
                    </>
                )}
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <div className="col-span-4 space-y-4">
                    {feeChartData.length > 0 && (
                        <Card className="border-0 shadow-sm bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-xl flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" /> {t("feeBreakdown") || "Fee Breakdown"}</CardTitle>
                                <CardDescription>{t("feeDistribution") || "Current fee collection distribution"}</CardDescription>
                            </CardHeader>
                            <CardContent className="h-[320px] pt-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={feeChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="opacity-10" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 500 }} className="text-muted-foreground" dy={10} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 500 }} className="text-muted-foreground" />
                                        <RechartsTooltip
                                            cursor={{ fill: 'currentColor', opacity: 0.05 }}
                                            content={({ active, payload }) => {
                                                if (active && payload && payload.length) {
                                                    return (
                                                        <div className="bg-background/95 backdrop-blur-xl border border-border/50 shadow-xl rounded-2xl p-4 min-w-[120px]">
                                                            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">{payload[0].payload.name}</p>
                                                            <p className="text-primary font-black text-xl">${payload[0].value?.toLocaleString() || 0}</p>
                                                        </div>
                                                    )
                                                }
                                                return null;
                                            }}
                                        />
                                        <Bar dataKey="value" fill="currentColor" className="fill-primary" radius={[6, 6, 0, 0]} maxBarSize={50} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>
                    )}
                    <OverviewChart />
                    {isStudent ? (stats?.financialHealth && <FinancialHealthChart data={stats.financialHealth} />) : (stats?.fees && <FinancialHealthChart data={stats.fees} />)}
                </div>
                <div className="col-span-3 space-y-4">
                    {isStudent ? (stats?.financialHealth && <FeeStatsCard data={stats.financialHealth} isStudent />) : (stats?.fees && <FeeStatsCard data={stats.fees} />)}
                    {!isStudent && stats?.classCapacity && <ClassCapacity classes={stats.classCapacity} />}
                    {stats?.recentActivity && <RecentActivity activities={stats.recentActivity} />}
                    <QuickActions />
                </div>
            </div>
        </div>
    )
}