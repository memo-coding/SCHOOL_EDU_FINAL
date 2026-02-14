"use client"

import { useMemo } from "react"
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    XAxis,
    YAxis,
    Legend
} from "recharts"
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

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"]

interface StaffChartsProps {
    data: {
        departmentDistribution: Array<{ name: string, value: number }>
        attendanceHistory: Array<{ label: string, present: number, late: number, absent: number }>
        payrollHistory: Array<{ label: string, total: number }>
    }
}

export function StaffCharts({ data }: StaffChartsProps) {
    const { t } = useLanguage()

    const attendanceConfig = {
        present: { label: t("present"), color: "#10b981" },
        late: { label: t("late"), color: "#f59e0b" },
        absent: { label: t("absent"), color: "#ef4444" },
    } satisfies ChartConfig

    const payrollConfig = {
        total: { label: t("total"), color: "#3b82f6" },
    } satisfies ChartConfig

    if (!data) return null;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
            {/* Attendance Trends */}
            <Card className="border-none shadow-sm bg-gradient-to-br from-white to-slate-50 dark:from-background dark:to-slate-950/20">
                <CardHeader>
                    <CardTitle className="tracking-tight">{t("attendanceTrend") || "Attendance Trend (Last 7 Days)"}</CardTitle>
                    <CardDescription>{t("presenceStabilityOverview") || "Overview of staff presence and punctuality"}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-[300px] w-full">
                        <ChartContainer config={attendanceConfig} className="h-full w-full">
                            <BarChart accessibilityLayer data={data.attendanceHistory || []} margin={{ top: 20 }}>
                                <CartesianGrid vertical={false} strokeDasharray="3 3" strokeOpacity={0.1} />
                                <XAxis
                                    dataKey="label"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={10}
                                    tickFormatter={(val) => val.split('-').slice(1).join('/')}
                                />
                                <YAxis tickLine={false} axisLine={false} tickMargin={10} />
                                <ChartTooltip content={<ChartTooltipContent />} />
                                <Legend verticalAlign="top" align="right" height={36} iconType="circle" />
                                <Bar dataKey="present" fill="var(--color-present)" radius={[2, 2, 0, 0]} stackId="a" barSize={30} />
                                <Bar dataKey="late" fill="var(--color-late)" radius={[0, 0, 0, 0]} stackId="a" barSize={30} />
                                <Bar dataKey="absent" fill="var(--color-absent)" radius={[0, 0, 0, 0]} stackId="a" barSize={30} />
                            </BarChart>
                        </ChartContainer>
                    </div>
                </CardContent>
            </Card>

            {/* Department Distribution */}
            <Card className="border-none shadow-sm bg-gradient-to-br from-white to-slate-50 dark:from-background dark:to-slate-950/20">
                <CardHeader>
                    <CardTitle className="tracking-tight">{t("departmentDistribution") || "Department Distribution"}</CardTitle>
                    <CardDescription>{t("staffByDepartment") || "Staff count across different departments"}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data.departmentDistribution || []}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {(data.departmentDistribution || []).map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <ChartTooltip
                                    content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            return (
                                                <div className="rounded-lg border bg-background p-2 shadow-sm">
                                                    <div className="flex flex-col">
                                                        <span className="text-[0.70rem] uppercase text-muted-foreground font-bold">
                                                            {payload[0].name}
                                                        </span>
                                                        <span className="font-bold text-xs">
                                                            {payload[0].value} {t("employees") || "Employees"}
                                                        </span>
                                                    </div>
                                                </div>
                                            )
                                        }
                                        return null
                                    }}
                                />
                                <Legend verticalAlign="bottom" height={36} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>

            {/* Payroll history - taking full width on large screens if desired, or just grid */}
            <Card className="lg:col-span-2 border-none shadow-sm bg-gradient-to-br from-white to-slate-50 dark:from-background dark:to-slate-950/20">
                <CardHeader>
                    <CardTitle className="tracking-tight">{t("payrollTrend") || "Payroll Trend (Last 6 Months)"}</CardTitle>
                    <CardDescription>{t("monthlyPayrollCosts") || "Total monthly payroll expenditure over time"}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-[300px] w-full">
                        <ChartContainer config={payrollConfig} className="h-full w-full">
                            <LineChart accessibilityLayer data={data.payrollHistory || []} margin={{ left: 12, right: 12, top: 20 }}>
                                <CartesianGrid vertical={false} strokeDasharray="3 3" strokeOpacity={0.1} />
                                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} />
                                <YAxis tickLine={false} axisLine={false} tickMargin={10} />
                                <ChartTooltip content={<ChartTooltipContent />} />
                                <Line
                                    type="monotone"
                                    dataKey="total"
                                    stroke="var(--color-total)"
                                    strokeWidth={3}
                                    dot={{ fill: "var(--color-total)", r: 4 }}
                                    activeDot={{ r: 6, strokeWidth: 2 }}
                                />
                            </LineChart>
                        </ChartContainer>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
