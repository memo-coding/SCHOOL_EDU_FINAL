"use client"

import { useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import dynamic from "next/dynamic"
const OverviewChart = dynamic(() => import("@/components/dashboard/overview-chart").then(mod => mod.OverviewChart), { ssr: false })
import { StatsCards } from "@/components/dashboard/stats-cards"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { FeeStatsCard } from "@/components/dashboard/fee-stats"
import { RecentActivity } from "@/components/dashboard/recent-activity"
import { ClassCapacity } from "@/components/dashboard/class-capacity"
import { FinancialHealthChart } from "@/components/dashboard/financial-chart"
import { useLanguage } from "@/context/LanguageContext"
import { LoadingSpinner, ErrorState } from "@/components/shared"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { fetchDashboardStats } from "@/store/slices/dashboardSlice"

export default function DashboardPage() {
    const router = useRouter()
    const { slug } = useParams()
    const { t } = useLanguage()
    const dispatch = useAppDispatch()
    const { token, initialized } = useAppSelector((state) => state.auth)
    const { stats, loading, error } = useAppSelector((state) => state.dashboard)

    useEffect(() => {
        if (!initialized) return // Wait for auth restoration

        if (!token) {
            router.push(`/${slug}/login`)
            return
        }
        dispatch(fetchDashboardStats())
    }, [dispatch, token, initialized])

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

            <StatsCards stats={stats} />

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <div className="col-span-4 space-y-4">
                    <OverviewChart />
                    {stats?.fees && <FinancialHealthChart data={stats.fees} />}
                </div>
                <div className="col-span-3 space-y-4">
                    {stats?.fees && <FeeStatsCard data={stats.fees} />}
                    {stats?.classCapacity && <ClassCapacity classes={stats.classCapacity} />}
                    {stats?.recentActivity && <RecentActivity activities={stats.recentActivity} />}
                    <QuickActions />
                </div>
            </div>
        </div>
    )
}