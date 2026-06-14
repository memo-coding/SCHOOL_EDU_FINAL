import { StatCard } from "@/components/dashboard/StatCard"
import { School, Users, BookOpen } from "lucide-react"

interface ClassStatsProps {
    stats: {
        totalClasses: number
        activeClasses: number
        totalStudents: number
        totalCapacity: number
    }
}

export function ClassStats({ stats }: ClassStatsProps) {
    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
            <StatCard title="Total Classes" value={stats.totalClasses} sub="All classes" icon={School} colorClass="text-blue-500" />
            <StatCard title="Active Classes" value={stats.activeClasses} sub="Currently running" icon={BookOpen} colorClass="text-emerald-500" />
            <StatCard title="Total Students" value={stats.totalStudents} sub="Enrolled students" icon={Users} colorClass="text-amber-500" />
            <StatCard title="Total Capacity" value={stats.totalCapacity} sub="Maximum capacity" icon={Users} colorClass="text-violet-500" />
        </div>
    )
}
