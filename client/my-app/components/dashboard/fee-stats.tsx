"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DollarSign } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"

interface FeeStatsProps {
    data: {
        paid: number
        pending: number
        overdue: number
        partial: number
    }
    isStudent?: boolean
}

export function FeeStatsCard({ data, isStudent }: FeeStatsProps) {
    const { t } = useLanguage()
    const total = data.paid + data.pending + data.overdue + data.partial

    const getPercentage = (value: number) => {
        if (total === 0) return 0
        return Math.round((value / total) * 100)
    }

    return (
        <Card className="border-0 bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider" style={{ color: '#9ca3af' }}>{t("feeStatus") || "Fee Status"}</CardTitle>
                <div className="p-2 rounded-xl bg-white/10 shadow-sm border border-white/10 backdrop-blur-md">
                    <DollarSign className="h-4 w-4" style={{ color: '#ffffff' }} />
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    <div className="flex items-center">
                        <div className="flex-1 space-y-1">
                            <p className="text-sm font-medium leading-none" style={{ color: '#ffffff' }}>{isStudent ? (t("paid") || "Paid") : (t("collected") || "Collected")}</p>
                            <p className="text-xs" style={{ color: '#9ca3af' }}>{getPercentage(data.paid)}% {t("ofTotal") || "of total"}</p>
                        </div>
                        <div className="font-bold" style={{ color: '#22c55e' }}>{data.paid}</div>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
                        <div className="h-full rounded-full" style={{ width: `${getPercentage(data.paid)}%`, backgroundColor: '#22c55e' }} />
                    </div>

                    <div className="flex items-center">
                        <div className="flex-1 space-y-1">
                            <p className="text-sm font-medium leading-none" style={{ color: '#ffffff' }}>{t("pending") || "Pending"}</p>
                            <p className="text-xs" style={{ color: '#9ca3af' }}>{getPercentage(data.pending)}% {t("ofTotal") || "of total"}</p>
                        </div>
                        <div className="font-bold" style={{ color: '#eab308' }}>{data.pending}</div>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
                        <div className="h-full rounded-full" style={{ width: `${getPercentage(data.pending)}%`, backgroundColor: '#eab308' }} />
                    </div>

                    <div className="flex items-center">
                        <div className="flex-1 space-y-1">
                            <p className="text-sm font-medium leading-none" style={{ color: '#ffffff' }}>{t("partialFees") || "Partial"}</p>
                            <p className="text-xs" style={{ color: '#9ca3af' }}>{getPercentage(data.partial)}% {t("ofTotal") || "of total"}</p>
                        </div>
                        <div className="font-bold" style={{ color: '#3b82f6' }}>{data.partial}</div>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
                        <div className="h-full rounded-full" style={{ width: `${getPercentage(data.partial)}%`, backgroundColor: '#3b82f6' }} />
                    </div>

                    <div className="flex items-center">
                        <div className="flex-1 space-y-1">
                            <p className="text-sm font-medium leading-none" style={{ color: '#ffffff' }}>{t("overdue") || "Overdue"}</p>
                            <p className="text-xs" style={{ color: '#9ca3af' }}>{getPercentage(data.overdue)}% {t("ofTotal") || "of total"}</p>
                        </div>
                        <div className="font-bold" style={{ color: '#ef4444' }}>{data.overdue}</div>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
                        <div className="h-full rounded-full" style={{ width: `${getPercentage(data.overdue)}%`, backgroundColor: '#ef4444' }} />
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
