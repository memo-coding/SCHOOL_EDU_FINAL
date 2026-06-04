"use client"

import { useState, useEffect } from "react"
import api from "@/lib/axios"
import { useLanguage } from "@/context/LanguageContext"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Clock, DollarSign, TrendingUp, TrendingDown } from "lucide-react"
import { LoadingSpinner } from "@/components/shared"
import { StaffCharts } from "./StaffCharts"

interface StatsData {
    activeStaff: number
    todayAttendance: {
        present: number
        absent: number
        late: number
        early_leave: number
    }
    monthlyPayrollEstimate: number
    monthlyAdjustments: {
        bonuses: number
        penalties: number
        absentDeductions: number
        net: number
    }
    charts: {
        departmentDistribution: Array<{ name: string, value: number }>
        attendanceHistory: Array<{ label: string, present: number, late: number, absent: number }>
        payrollHistory: Array<{ label: string, total: number }>
    }
}

export function StaffStats() {
    const { t } = useLanguage()
    const [stats, setStats] = useState<StatsData | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get("/staff/stats")
                if (res.data.success) {
                    setStats(res.data.data)
                }
            } catch (error) {
                console.error("Failed to fetch staff stats", error)
            } finally {
                setIsLoading(false)
            }
        }
        fetchStats()
    }, [])

    if (isLoading) return <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"><LoadingSpinner /></div>
    if (!stats) return null

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-none bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/20 dark:to-background">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-blue-600 dark:text-blue-400">{t("activeStaff")}</CardTitle>
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/40 rounded-lg group-hover:scale-110 transition-transform duration-300">
                        <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold tracking-tight">{stats.activeStaff}</div>
                    <div className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                        <TrendingUp className="h-3 w-3 text-emerald-500" />
                        <span>{t("staffGrowth") || "+2 this month"}</span>
                    </div>
                </CardContent>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-blue-400 dark:from-blue-600 dark:to-blue-500" />
            </Card>

            <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-none bg-gradient-to-br from-amber-50 to-white dark:from-amber-950/20 dark:to-background">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-amber-600 dark:text-amber-400">{t("todayAttendance")}</CardTitle>
                    <div className="p-2 bg-amber-100 dark:bg-amber-900/40 rounded-lg group-hover:scale-110 transition-transform duration-300">
                        <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col">
                        <div className="flex justify-between items-center text-[10px] font-medium mb-2">
                            <span className="text-emerald-600 dark:text-emerald-400">{t("present")}: {stats.todayAttendance.present}</span>
                            <span className="text-amber-600 dark:text-amber-400">{t("late")}: {stats.todayAttendance.late}</span>
                            <span className="text-rose-600 dark:text-rose-400">{t("absent")}: {stats.todayAttendance.absent}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                            {stats.activeStaff > 0 && (
                                <>
                                    <div
                                        className="bg-emerald-500 dark:bg-emerald-600 h-full transition-all duration-500"
                                        style={{ width: `${(stats.todayAttendance.present / stats.activeStaff) * 100}%` }}
                                    />
                                    <div
                                        className="bg-amber-500 dark:bg-amber-600 h-full transition-all duration-500 border-x border-white/20"
                                        style={{ width: `${(stats.todayAttendance.late / stats.activeStaff) * 100}%` }}
                                    />
                                    <div
                                        className="bg-rose-500 dark:bg-rose-600 h-full transition-all duration-500"
                                        style={{ width: `${(stats.todayAttendance.absent / stats.activeStaff) * 100}%` }}
                                    />
                                </>
                            )}
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-2">
                            {Math.round(((stats.todayAttendance.present + stats.todayAttendance.late) / stats.activeStaff) * 100)}% {t("presenceRate") || "overall presence"}
                        </p>
                    </div>
                </CardContent>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 to-amber-400 dark:from-amber-600 dark:to-amber-500" />
            </Card>

            <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-none bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/20 dark:to-background">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-emerald-600 dark:text-emerald-400">{t("monthlySalaries")}</CardTitle>
                    <div className="p-2 bg-emerald-100 dark:bg-emerald-900/40 rounded-lg group-hover:scale-110 transition-transform duration-300">
                        <DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold tracking-tight">${stats.monthlyPayrollEstimate.toLocaleString()}</div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                        {t("estimatedPayroll") || "Current month estimate"}
                    </p>
                </CardContent>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-emerald-400 dark:from-emerald-600 dark:to-emerald-500" />
            </Card>

            <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-none bg-gradient-to-br from-violet-50 to-white dark:from-violet-950/20 dark:to-background">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-violet-600 dark:text-violet-400">{t("monthlyAdjustments")}</CardTitle>
                    <div className="p-2 bg-violet-100 dark:bg-violet-900/40 rounded-lg group-hover:scale-110 transition-transform duration-300">
                        {stats.monthlyAdjustments.net >= 0 ?
                            <TrendingUp className="h-4 w-4 text-emerald-500" /> :
                            <TrendingDown className="h-4 w-4 text-rose-500" />
                        }
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col">
                        <div className="text-2xl font-bold tracking-tight">
                            {stats.monthlyAdjustments.net >= 0 ? "+" : ""}${Math.abs(stats.monthlyAdjustments.net).toLocaleString()}
                        </div>
                        <div className="flex gap-2 text-[10px] mt-2 font-medium">
                            <span className="text-emerald-600 dark:text-emerald-400">{t("bonuses")}: ${stats.monthlyAdjustments.bonuses}</span>
                            <span className="text-muted-foreground/30">|</span>
                            <span className="text-rose-600 dark:text-rose-400">{t("penalties")}: ${stats.monthlyAdjustments.penalties}</span>
                            <span className="text-muted-foreground/30">|</span>
                            <span className="text-rose-600 dark:text-rose-400">{t("absentDeductions")}: ${stats.monthlyAdjustments.absentDeductions}</span>
                        </div>
                    </div>
                </CardContent>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-violet-500 to-violet-400 dark:from-violet-600 dark:to-violet-500" />
            </Card>

            {stats.charts && (
                <div className="lg:col-span-4 w-full">
                    <StaffCharts data={stats.charts} />
                </div>
            )}
        </div>
    )
}
