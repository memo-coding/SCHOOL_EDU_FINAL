"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Activity, UserPlus, AlertCircle, Clock, ShoppingCart, CreditCard, DollarSign, LogIn, LogOut, Package } from "lucide-react"
import { useRouter, useParams } from "next/navigation"
import { useLanguage } from "@/context/LanguageContext"
import { formatDistanceToNow } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'

interface ActivityItem {
    type: string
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
    const { slug } = useParams() || {}
    const { t, language } = useLanguage()

    const getIcon = (type: string) => {
        switch (type) {
            case 'create':
            case 'new_student': return <UserPlus className="h-4 w-4 text-blue-500" />
            case 'absence_report': return <AlertCircle className="h-4 w-4 text-orange-500" />
            case 'create_product': return <Package className="h-4 w-4 text-emerald-500" />
            case 'record_payment': return <CreditCard className="h-4 w-4 text-green-500" />
            case 'record_expense': return <DollarSign className="h-4 w-4 text-red-500" />
            case 'login': return <LogIn className="h-4 w-4 text-violet-500" />
            case 'logout': return <LogOut className="h-4 w-4 text-gray-500" />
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
                <Button variant="link" className="text-xs" onClick={() => router.push(slug ? `/${slug}/dashboard/activities` : '/dashboard/activities')}>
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
                            className="flex items-start gap-3 cursor-pointer hover:bg-muted/50 p-3 rounded-xl transition-colors"
                            onClick={() => handleActivityClick(activity)}
                        >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted/40">
                                {getIcon(activity.type)}
                            </span>
                            <div className="flex-1 min-w-0 space-y-0.5">
                                <p className="text-sm font-medium leading-none truncate uppercase">{activity.title}</p>
                                <p className="text-xs text-muted-foreground truncate">{activity.description}</p>
                            </div>
                            <div className="shrink-0 flex items-center text-xs text-muted-foreground">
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
