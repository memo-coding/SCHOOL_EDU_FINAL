"use client"

import { ExamResultsList } from "@/components/dashboard/exams/ExamResultsList"
import { useLanguage } from "@/context/LanguageContext"
import { Trophy, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useParams } from "next/navigation"

export default function ExamResultsPage() {
    const { t, dir } = useLanguage()
    const { slug } = useParams()

    return (
        <div className="container mx-auto py-8 px-4 max-w-5xl">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div className="space-y-2">
                    <div className="flex items-center gap-2 text-primary mb-1">
                        <Trophy className="w-5 h-5" />
                        <span className="text-sm font-bold uppercase tracking-wider">{t("academicPerformance")}</span>
                    </div>
                    <h1 className="text-4xl font-extrabold tracking-tight">{t("examResults")}</h1>
                    <p className="text-muted-foreground text-lg">
                        {t("viewYourFullAcademicHistory")}
                    </p>
                </div>

                <Link href={`/${slug}/dashboard/exams`}>
                    <Button variant="outline" className="gap-2">
                        <ArrowLeft className="w-4 h-4" />
                        {t("backToExams")}
                    </Button>
                </Link>
            </div>

            <div className="bg-gradient-to-br from-primary/5 via-transparent to-primary/5 rounded-3xl p-1">
                <div className="bg-background rounded-[calc(1.5rem-1px)] p-2">
                    <ExamResultsList />
                </div>
            </div>
        </div>
    )
}
