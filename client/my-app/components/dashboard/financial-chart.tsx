"use client"

import { useMemo } from "react"
import { Pie, PieChart, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

const COLORS = {
    paid: "#10b981", // emerald-500
    pending: "#f59e0b", // amber-500
    overdue: "#ef4444", // red-500
    partial: "#3b82f6", // blue-500
}

interface FinancialHealthProps {
    data: {
        paid: number
        pending: number
        overdue: number
        partial: number
    }
}

export function FinancialHealthChart({ data }: FinancialHealthProps) {
    const chartData = useMemo(() => {
        return [
            { name: "paid", value: data.paid, fill: COLORS.paid },
            { name: "pending", value: data.pending, fill: COLORS.pending },
            { name: "partial", value: data.partial, fill: COLORS.partial },
            { name: "unpaid", value: data.overdue, fill: COLORS.overdue },
        ].filter(item => item.value > 0)
    }, [data])

    const chartConfig = {
        paid: { label: "Paid", color: COLORS.paid },
        pending: { label: "Pending", color: COLORS.pending },
        partial: { label: "Partial", color: COLORS.partial },
        unpaid: { label: "Unpaid", color: COLORS.overdue },
    } satisfies ChartConfig

    const totalAmount = Object.values(data).reduce((acc, curr) => acc + curr, 0)

    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle>Fee Status Distribution</CardTitle>
                <CardDescription>
                    Total Students: {totalAmount}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="h-[300px] w-full">
                    {chartData.length > 0 ? (
                        <ChartContainer config={chartConfig} className="h-full w-full">
                            <PieChart>
                                <Pie
                                    data={chartData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {chartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Pie>
                                <ChartTooltip
                                    content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            const dataStart = payload[0].payload;
                                            return (
                                                <div className="rounded-lg border bg-background p-2 shadow-sm">
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <div className="flex flex-col">
                                                            <span className="text-[0.70rem] uppercase text-muted-foreground">
                                                                {dataStart.name}
                                                            </span>
                                                            <span className="font-bold text-muted-foreground text-xs">
                                                                {dataStart.value}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        }
                                        return null;
                                    }}
                                />
                                <Legend
                                    verticalAlign="bottom"
                                    height={36}
                                    formatter={(value, entry: any) => (
                                        <span style={{ color: entry.color }}>{value}</span>
                                    )}
                                />
                            </PieChart>
                        </ChartContainer>
                    ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                            No financial data available
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
