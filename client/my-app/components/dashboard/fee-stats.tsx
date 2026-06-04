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
}

export function FeeStatsCard({ data }: FeeStatsProps) {
    const { t } = useLanguage()
    const total = data.paid + data.pending + data.overdue + data.partial

    const getPercentage = (value: number) => {
        if (total === 0) return 0
        return Math.round((value / total) * 100)
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t("feeStatus") || "Fee Status"}</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    <div className="flex items-center">
                        <div className="flex-1 space-y-1">
                            <p className="text-sm font-medium leading-none">{t("collected") || "Collected"}</p>
                            <p className="text-sm text-muted-foreground">{getPercentage(data.paid)}% {t("ofTotal") || "of total"}</p>
                        </div>
                        <div className="font-bold text-green-600 dark:text-green-400">{data.paid}</div>
                    </div>
                    <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <div
                            className="h-full bg-green-500 dark:bg-green-600"
                            style={{ width: `${getPercentage(data.paid)}%` }}
                        />
                    </div>

                    <div className="flex items-center">
                        <div className="flex-1 space-y-1">
                            <p className="text-sm font-medium leading-none">{t("pending") || "Pending"}</p>
                            <p className="text-sm text-muted-foreground">{getPercentage(data.pending)}% {t("ofTotal") || "of total"}</p>
                        </div>
                        <div className="font-bold text-yellow-600 dark:text-yellow-400">{data.pending}</div>
                    </div>
                    <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <div
                            className="h-full bg-yellow-500 dark:bg-yellow-600"
                            style={{ width: `${getPercentage(data.pending)}%` }}
                        />
                    </div>

                    <div className="flex items-center">
                        <div className="flex-1 space-y-1">
                            <p className="text-sm font-medium leading-none">{t("partialFees") || "Partial"}</p>
                            <p className="text-sm text-muted-foreground">{getPercentage(data.partial)}% {t("ofTotal") || "of total"}</p>
                        </div>
                        <div className="font-bold text-blue-600 dark:text-blue-400">{data.partial}</div>
                    </div>
                    <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <div
                            className="h-full bg-blue-500 dark:bg-blue-600"
                            style={{ width: `${getPercentage(data.partial)}%` }}
                        />
                    </div>

                    <div className="flex items-center">
                        <div className="flex-1 space-y-1">
                            <p className="text-sm font-medium leading-none">{t("overdue") || "Overdue"}</p>
                            <p className="text-sm text-muted-foreground">{getPercentage(data.overdue)}% {t("ofTotal") || "of total"}</p>
                        </div>
                        <div className="font-bold text-red-600 dark:text-red-400">{data.overdue}</div>
                    </div>
                    <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <div
                            className="h-full bg-red-500 dark:bg-red-600"
                            style={{ width: `${getPercentage(data.overdue)}%` }}
                        />
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
