"use client"

import { ExamResultsList } from "@/components/dashboard/exams/ExamResultsList"
import { Trophy } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"

export default function StudentResultsPage() {
    const { language } = useLanguage()

    return (
        <div className="container mx-auto py-8">
            <div className="mb-8 bg-gradient-to-r from-primary/10 to-transparent p-6 rounded-2xl border border-primary/10">
                <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                    <Trophy className="w-8 h-8 text-yellow-500" />
                    {language === 'ar' ? "تاريخ النتائج" : "Results History"}
                </h1>
                <p className="text-muted-foreground mt-2">
                    {language === 'ar' ? "عرض جميع نتائج امتحاناتك وأدائك الأكاديمي." : "View all your past exam results and academic performance."}
                </p>
            </div>

            <ExamResultsList />
        </div>
    )
}
