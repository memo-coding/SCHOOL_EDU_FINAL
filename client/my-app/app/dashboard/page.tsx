"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { OverviewChart } from "@/components/dashboard/overview-chart"
import { StatsCards, Stats } from "@/components/dashboard/stats-cards"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { FeeStatsCard } from "@/components/dashboard/fee-stats"
import { RecentActivity } from "@/components/dashboard/recent-activity"

export default function DashboardPage() {
    const router = useRouter()
    const [stats, setStats] = useState<Stats | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const token = localStorage.getItem("token")
                if (!token) {
                    router.push("/login")
                    return
                }

                const response = await fetch("/api/dashboard/stats", {
                    headers: { Authorization: `Bearer ${token}` }
                })
                const result = await response.json()
                if (result.success) {
                    setStats(result.data)
                }
            } catch (error) {
                console.error("Failed to fetch stats", error)
            } finally {
                setIsLoading(false)
            }
        }
        fetchStats()
    }, [router])

    if (isLoading) {
        return <div className="p-8">Loading dashboard...</div>
    }

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>

            <StatsCards stats={stats} />

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <div className="col-span-4">
                    <OverviewChart />
                </div>
                <div className="col-span-3 space-y-4">
                    {stats?.fees && <FeeStatsCard data={stats.fees} />}
                    {stats?.recentActivity && <RecentActivity activities={stats.recentActivity} />}
                    <QuickActions />
                </div>
            </div>
        </div>
    )
}