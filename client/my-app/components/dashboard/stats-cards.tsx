"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, GraduationCap, School, UserCog, Activity, UserPlus, AlertCircle, Clock } from "lucide-react"
import { useRouter } from "next/navigation"
import { useLanguage } from "@/context/LanguageContext"
import { formatDistanceToNow } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'

export interface Stats {
    students: {
        total: number
        active: number
    }
    teachers: {
        total: number
    }
    classes: {
        total: number
    }
    users: {
        total: number
    }
    fees?: {
        paid: number
        pending: number
        overdue: number
        partial: number
    }
    financialHealth?: {
        paid: number
        pending: number
        overdue: number
        partial: number
    }
    classCapacity?: {
        _id: string
        class_name: string
        section: string
        capacity: number
        current_students: number
    }[]
    recentActivity?: any[]
}

export function StatsCards({ stats }: { stats: Stats | null }) {
    const { t } = useLanguage()
    if (!stats) return null

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        {t("totalStudents") || "Total Students"}
                    </CardTitle>
                    <GraduationCap className="h-6 w-6 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats?.students?.total || 0}</div>
                    <p className="text-xs text-muted-foreground">
                        {stats?.students?.active || 0} {t("active") || "active"}
                    </p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        {t("teachers") || "Teachers"}
                    </CardTitle>
                    <Users className="h-6 w-6 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats?.teachers?.total || 0}</div>
                    <p className="text-xs text-muted-foreground">
                        {t("registeredTeachers") || "+0 new this month"}
                    </p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        {t("classes") || "Classes"}
                    </CardTitle>
                    <School className="h-6 w-6 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats?.classes?.total || 0}</div>
                    <p className="text-xs text-muted-foreground">
                        {t("acrossAllGrades") || "Across all grades"}
                    </p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        {t("systemUsers") || "System Users"}
                    </CardTitle>
                    <UserCog className="h-6 w-6 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats?.users?.total || 0}</div>
                    <p className="text-xs text-muted-foreground">
                        {t("registeredAccounts") || "Registered accounts"}
                    </p>
                </CardContent>
            </Card>
        </div>
    )
}
