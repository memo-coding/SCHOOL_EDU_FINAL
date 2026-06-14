"use client"

import { StatCard } from "@/components/dashboard/StatCard"
import { Users, GraduationCap, School, ShieldAlert } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"

interface StudentStatsProps {
    stats: {
        total: number
        active: number
        graduated: number
        suspended: number
    }
}

export function StudentStats({ stats }: StudentStatsProps) {
    const { t, language } = useLanguage()

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
            <StatCard title={t("totalStudents")} value={stats.total} sub="All students" icon={Users} colorClass="text-blue-500" />
            <StatCard title={language === 'ar' ? 'نشط' : 'Active'} value={stats.active} sub="Currently enrolled" icon={GraduationCap} colorClass="text-emerald-500" />
            <StatCard title={language === 'ar' ? 'متخرج' : 'Graduated'} value={stats.graduated} sub="Completed studies" icon={School} colorClass="text-amber-500" />
            <StatCard title={language === 'ar' ? 'موقوف' : 'Suspended'} value={stats.suspended} sub="Suspended accounts" icon={ShieldAlert} colorClass="text-red-500" />
        </div>
    )
}
