"use client"

import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { TrendingUp } from "lucide-react"

interface StatCardProps {
    title: string
    value: string | number
    sub: string
    icon: React.ElementType
    trend?: string
    trendUp?: boolean
    colorClass?: string
}

export function StatCard({ title, value, sub, icon: Icon, trend, trendUp, colorClass = "text-primary" }: StatCardProps) {
    return (
        <Card className="relative overflow-hidden group hover:shadow-md transition-all duration-500">
            <div className={cn("absolute -top-4 -right-4 p-4 opacity-10 group-hover:opacity-20 transition-all duration-500 transform group-hover:scale-110 group-hover:rotate-12", colorClass)}>
                <Icon className="w-32 h-32" style={{ color: '#ffffff' }} />
            </div>
            <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between mb-4">
                    <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: '#9ca3af' }}>{title}</p>
                    <div className="p-2 rounded-xl bg-white/10 shadow-sm border border-white/10 backdrop-blur-md">
                        <Icon className="h-5 w-5" style={{ color: '#ffffff' }} />
                    </div>
                </div>
                <div className="space-y-1">
                    <h3 className="text-3xl font-extrabold tracking-tight" style={{ color: '#ffffff' }}>{value}</h3>
                    <div className="flex items-center text-xs gap-2 mt-2">
                        {trend && (
                            <span className={cn("inline-flex items-center gap-1 font-bold rounded-full px-2.5 py-0.5 backdrop-blur-md", trendUp ? "bg-emerald-500/20" : "bg-red-500/20")} style={{ color: trendUp ? '#34d399' : '#f87171' }}>
                                {trendUp ? <TrendingUp className="h-3.5 w-3.5" /> : null}
                                {trend}
                            </span>
                        )}
                        <span className="font-medium" style={{ color: '#d1d5db' }}>{sub}</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
