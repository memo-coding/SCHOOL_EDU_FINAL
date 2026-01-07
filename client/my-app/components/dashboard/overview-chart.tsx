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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

const chartConfig = {
    absences: {
        label: "Absences",
        color: "var(--chart-1)",
    },
} satisfies ChartConfig

export function OverviewChart() {
    const [data, setData] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [range, setRange] = useState("monthly")

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true)
            try {
                const token = localStorage.getItem("token")
                const response = await fetch(`/api/dashboard/attendance-stats?range=${range}`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
                const result = await response.json()
                if (result.success) {
                    setData(result.data)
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
            case "daily": return "Last 7 Days"
            case "weekly": return "Last 4 Weeks"
            case "monthly": return "Last 12 Months"
            default: return "Last 12 Months"
        }
    }

    return (
        <Card className="flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-7">
                <div className="space-y-1">
                    <CardTitle>Attendance Overview</CardTitle>
                    <CardDescription>
                        {getRangeLabel()}
                    </CardDescription>
                </div>
                <Select value={range} onValueChange={setRange}>
                    <SelectTrigger className="w-[120px] h-8">
                        <SelectValue placeholder="Select range" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                </Select>
            </CardHeader>
            <CardContent>
                <div className="h-[300px] w-full">
                    {loading ? (
                        <div className="h-full w-full flex items-center justify-center text-sm text-muted-foreground">
                            Loading chart data...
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
