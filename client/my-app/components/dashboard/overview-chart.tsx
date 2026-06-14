"use client"

import { useState, useEffect } from "react"
import { CartesianGrid, Line, LineChart, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts"

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    ChartConfig,
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from "@/components/ui/chart"
import { useLanguage } from "@/context/LanguageContext"
import api from "@/lib/axios"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

export function OverviewChart() {
    const { t } = useLanguage()

    const chartConfig = {
        absences: {
            label: t("absences") || "Absences",
            color: "var(--chart-1)",
        },
    } satisfies ChartConfig

    const [data, setData] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [range, setRange] = useState("monthly")

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true)
            try {
                const response = await api.get(`/dashboard/attendance-stats?range=${range}`)
                if (response.data.success) {
                    setData(response.data.data)
                }
            } catch (error) {
                console.error("Failed to fetch attendance stats:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [range])

    const getRangeLabel = () => {
        switch (range) {
            case "daily": return t("last7Days") || "Last 7 Days"
            case "weekly": return t("last4Weeks") || "Last 4 Weeks"
            case "monthly": return t("last12Months") || "Last 12 Months"
            default: return t("last12Months") || "Last 12 Months"
        }
    }

    return (
        <Card className="flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-7">
                <div className="space-y-1">
                    <CardTitle>{t("attendanceOverview") || "Attendance Overview"}</CardTitle>
                    <CardDescription>
                        {getRangeLabel()}
                    </CardDescription>
                </div>
                <Select value={range} onValueChange={setRange}>
                    <SelectTrigger className="w-[120px] h-8">
                        <SelectValue placeholder={t("selectRange") || "Select range"} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="daily">{t("daily") || "Daily"}</SelectItem>
                        <SelectItem value="weekly">{t("weekly") || "Weekly"}</SelectItem>
                        <SelectItem value="monthly">{t("monthly") || "Monthly"}</SelectItem>
                    </SelectContent>
                </Select>
            </CardHeader>
            <CardContent>
                <div className="h-[300px] w-full">
                    {loading ? (
                        <div className="h-full w-full flex items-center justify-center text-sm text-muted-foreground">
                            {t("loadingChart") || "Loading chart data..."}
                        </div>
                    ) : (
                        <ChartContainer config={chartConfig} className="h-full w-full">
                            <LineChart
                                accessibilityLayer
                                data={data}
                                margin={{
                                    left: 12,
                                    right: 12,
                                    top: 12,
                                    bottom: 12
                                }}
                            >
                                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                                <XAxis
                                    dataKey="label"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    minTickGap={32}
                                />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    width={30}
                                />
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent />}
                                />
                                <Line
                                    dataKey="absences"
                                    type="monotone"
                                    stroke="var(--color-absences)"
                                    strokeWidth={2}
                                    dot={{ fill: "var(--color-absences)", r: 4 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ChartContainer>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
