"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { FileText, Trophy, AlertCircle, Calendar, GraduationCap, CheckCircle2, XCircle } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import api from "@/lib/axios"
import { LoadingSpinner, EmptyState } from "@/components/shared"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface ExamResult {
    _id: string
    exam_id: {
        _id: string
        title: string
        subject_id?: {
            subject_name: string
            subject_code: string
        }
        passingScore: number
        totalPoints: number
        type: string
    }
    score: number
    totalPoints: number
    status: 'passed' | 'failed'
    gradedAt: string
}

export function ExamResultsList() {
    const { t, language } = useLanguage()
    const [results, setResults] = useState<ExamResult[]>([])
    const [isLoading, setIsLoading] = useState(true)

    const fetchResults = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get("/exams/results/me")
            if (res.data.success) {
                // Filter out results where the exam was deleted (exam_id is null after populate)
                setResults(res.data.data.filter((r: any) => r.exam_id != null))
            }
        } catch (error) {
            console.error(error)
            toast.error(language === 'ar' ? "فشل تحميل النتائج" : "Failed to load results")
        } finally {
            setIsLoading(false)
        }
    }, [language])

    useEffect(() => {
        fetchResults()
    }, [fetchResults])

    if (isLoading) {
        return (
            <div className="flex justify-center p-12">
                <LoadingSpinner />
            </div>
        )
    }

    if (results.length === 0) {
        return (
            <EmptyState
                title={t("noResults")}
                description={language === 'ar' ? "لم تظهر أي نتائج امتحانات بعد." : "No exam results found yet."}
                icon={FileText}
            />
        )
    }

    return (
        <div className="grid gap-6">
            {results.map((result) => {
                const percentage = (result.score / result.totalPoints) * 100
                const isPassed = result.status === 'passed'

                return (
                    <Card key={result._id} className="overflow-hidden border-2 hover:border-primary/20 transition-all duration-300">
                        <CardContent className="p-0">
                            <div className="flex flex-col md:flex-row">
                                {/* Status Indicator Sidebar */}
                                <div className={cn(
                                    "w-full md:w-2 shrink-0 h-2 md:h-auto",
                                    isPassed ? "bg-green-500" : "bg-red-500"
                                )} />

                                <div className="flex-1 p-6">
                                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h3 className="text-xl font-bold">{result.exam_id.title}</h3>
                                                <Badge variant={isPassed ? "default" : "destructive"} className="px-3">
                                                    {isPassed ? (
                                                        <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {t("passed")}</span>
                                                    ) : (
                                                        <span className="flex items-center gap-1"><XCircle className="w-3 h-3" /> {t("failed")}</span>
                                                    )}
                                                </Badge>
                                                {result.exam_id.subject_id && (
                                                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                                                        {result.exam_id.subject_id.subject_name}
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                                <span className="flex items-center gap-1.5">
                                                    <Calendar className="w-4 h-4" />
                                                    {new Date(result.gradedAt).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', {
                                                        year: 'numeric',
                                                        month: 'long',
                                                        day: 'numeric'
                                                    })}
                                                </span>
                                                <span className="flex items-center gap-1.5 capitalize">
                                                    <FileText className="w-4 h-4" />
                                                    {result.exam_id.type}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="text-right">
                                            <div className="flex items-baseline gap-1 justify-end">
                                                <span className={cn(
                                                    "text-4xl font-black",
                                                    isPassed ? "text-green-600" : "text-red-600"
                                                )}>{result.score}</span>
                                                <span className="text-muted-foreground font-medium">/ {result.totalPoints}</span>
                                            </div>
                                            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1">
                                                {t("score")}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex justify-between items-end text-sm">
                                            <div className="space-y-1">
                                                <p className="font-semibold">{t("percentage")}</p>
                                                <p className="text-muted-foreground">{percentage.toFixed(1)}%</p>
                                            </div>
                                            <div className="text-right space-y-1">
                                                <p className="font-semibold">{t("passingScore")}</p>
                                                <p className="text-muted-foreground">{result.exam_id.passingScore}%</p>
                                            </div>
                                        </div>
                                        <Progress
                                            value={percentage}
                                            className="h-3"
                                            indicatorClassName={isPassed ? "bg-green-500" : "bg-red-500"}
                                        />
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )
            })}
        </div>
    )
}
