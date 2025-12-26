"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Activity, UserPlus, AlertCircle, Clock } from "lucide-react"

interface ActivityItem {
    type: 'new_student' | 'absence_report' | 'new_user'
    title: string
    description: string
    time: string
}

interface RecentActivityProps {
    activities: ActivityItem[]
}

export function RecentActivity({ activities }: RecentActivityProps) {
    const getIcon = (type: string) => {
        switch (type) {
            case 'new_student': return <UserPlus className="h-4 w-4 text-blue-500" />
            case 'absence_report': return <AlertCircle className="h-4 w-4 text-orange-500" />
            default: return <Activity className="h-4 w-4 text-gray-500" />
        }
    }

    const formatTime = (dateString: string) => {
        const date = new Date(dateString)
        const now = new Date()
        const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

        if (diffInSeconds < 60) return 'Just now'
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
        return date.toLocaleDateString()
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest actions in the system</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-8">
                    {activities.length === 0 && (
                        <p className="text-sm text-muted-foreground">No recent activity.</p>
                    )}
                    {activities.map((activity, index) => (
                        <div key={index} className="flex items-center">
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
