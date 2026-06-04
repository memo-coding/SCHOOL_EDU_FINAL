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
            <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-none bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/20 dark:to-background">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-blue-600 dark:text-blue-400">
                        {t("totalStudents") || "Total Students"}
                    </CardTitle>
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/40 rounded-lg group-hover:scale-110 transition-transform duration-300">
                        <GraduationCap className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold tracking-tight">{stats?.students?.total || 0}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                        {stats?.students?.active || 0} {t("active") || "active"}
                    </p>
                </CardContent>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-blue-400 dark:from-blue-600 dark:to-blue-500" />
            </Card>
            <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-none bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-950/20 dark:to-background">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                        {t("teachers") || "Teachers"}
                    </CardTitle>
                    <div className="p-2 bg-indigo-100 dark:bg-indigo-900/40 rounded-lg group-hover:scale-110 transition-transform duration-300">
                        <Users className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold tracking-tight">{stats?.teachers?.total || 0}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                        {t("registeredTeachers") || "+0 new this month"}
                    </p>
                </CardContent>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-indigo-400 dark:from-indigo-600 dark:to-indigo-500" />
            </Card>
            <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-none bg-gradient-to-br from-amber-50 to-white dark:from-amber-950/20 dark:to-background">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-amber-600 dark:text-amber-400">
                        {t("classes") || "Classes"}
                    </CardTitle>
                    <div className="p-2 bg-amber-100 dark:bg-amber-900/40 rounded-lg group-hover:scale-110 transition-transform duration-300">
                        <School className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold tracking-tight">{stats?.classes?.total || 0}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                        {t("acrossAllGrades") || "Across all grades"}
                    </p>
                </CardContent>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 to-amber-400 dark:from-amber-600 dark:to-amber-500" />
            </Card>
            <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-none bg-gradient-to-br from-violet-50 to-white dark:from-violet-950/20 dark:to-background">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-violet-600 dark:text-violet-400">
                        {t("users") || "Users"}
                    </CardTitle>
                    <div className="p-2 bg-violet-100 dark:bg-violet-900/40 rounded-lg group-hover:scale-110 transition-transform duration-300">
                        <UserCog className="h-6 w-6 text-violet-600 dark:text-violet-400" />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold tracking-tight">{stats?.users?.total || 0}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                        {t("systemAdministrators") || "System administrators"}
                    </p>
                </CardContent>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-violet-500 to-violet-400 dark:from-violet-600 dark:to-violet-500" />
            </Card>
        </div>
    )
}
