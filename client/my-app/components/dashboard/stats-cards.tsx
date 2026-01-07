"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, GraduationCap, School, UserCog } from "lucide-react"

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
    if (!stats) return null

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Total Students
                    </CardTitle>
                    <GraduationCap className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.students.total}</div>
                    <p className="text-xs text-muted-foreground">
                        {stats.students.active} active
                    </p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Teachers
                    </CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.teachers.total}</div>
                    <p className="text-xs text-muted-foreground">
                        +0 new this month
                    </p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Classes
                    </CardTitle>
                    <School className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.classes.total}</div>
                    <p className="text-xs text-muted-foreground">
                        Across all grades
                    </p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        System Users
                    </CardTitle>
                    <UserCog className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.users.total}</div>
                    <p className="text-xs text-muted-foreground">
                        Registered accounts
                    </p>
                </CardContent>
            </Card>
        </div>
    )
}
