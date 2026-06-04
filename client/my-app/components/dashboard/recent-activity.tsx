"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Activity, UserPlus, AlertCircle, Clock } from "lucide-react"
import { useRouter } from "next/navigation"
import { useLanguage } from "@/context/LanguageContext"
import { formatDistanceToNow } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'

interface ActivityItem {
    type: 'new_student' | 'absence_report' | 'new_user'
    title: string
    description: string
    time: string
    id?: string
    data?: any
}

interface RecentActivityProps {
    activities: ActivityItem[]
}

export function RecentActivity({ activities }: RecentActivityProps) {
    const router = useRouter()
    const { t, language } = useLanguage()

    const getIcon = (type: string) => {
        switch (type) {
            case 'new_student': return <UserPlus className="h-4 w-4 text-blue-500" />
            case 'absence_report': return <AlertCircle className="h-4 w-4 text-orange-500" />
            default: return <Activity className="h-4 w-4 text-muted-foreground" />
        }
    }

    const formatTime = (dateString: string) => {
        try {
            return formatDistanceToNow(new Date(dateString), {
                addSuffix: true,
                locale: language === 'ar' ? ar : enUS
            })
        } catch {
            return dateString
        }
    }

    const handleActivityClick = (activity: ActivityItem) => {
        if (activity.type === 'new_student') {
            router.push('/dashboard/students')
        } else if (activity.type === 'absence_report') {
            router.push('/dashboard/attendance')
        }
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="space-y-1">
                    <CardTitle>{t("recentActivity") || "Recent Activity"}</CardTitle>
                    <CardDescription>{t("recentActivityDesc") || "Latest actions in the system"}</CardDescription>
                </div>
                <Button variant="link" className="text-xs" onClick={() => router.push('/dashboard/activities')}>
                    {t("seeAll") || "See All"}
                </Button>
            </CardHeader>
            <CardContent>
                <div className="space-y-8">
                    {activities.length === 0 && (
                        <p className="text-sm text-muted-foreground">{t("noRecentActivity") || "No recent activity."}</p>
                    )}
                    {activities.map((activity, index) => (
                        <div
                            key={index}
                            className="flex items-center cursor-pointer hover:bg-muted/50 p-2 rounded-md transition-colors"
                            onClick={() => handleActivityClick(activity)}
                        >
                            <span className="relative flex h-2 w-2 mr-4">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                            </span>
                            <div className="ml-4 space-y-1">
                                <p className="text-sm font-medium leading-none">{activity.title}</p>
                                <p className="text-sm text-muted-foreground mr-2 inline">
                                    {activity.description}
                                </p>
                            </div>
                            <div className="ml-auto font-medium text-xs text-muted-foreground flex items-center">
                                <Clock className="mr-1 h-3 w-3" />
                                {formatTime(activity.time)}
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
