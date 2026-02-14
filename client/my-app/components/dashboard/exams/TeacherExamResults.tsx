"use client"

import { useState, useEffect, useCallback } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { MessageCircle, Send, CheckCircle2, XCircle, Share2, Users } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import api from "@/lib/axios"
import { LoadingSpinner, EmptyState } from "@/components/shared"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface StudentResult {
    _id: string
    student_id: {
        _id: string
        username: string
        personal_info: {
            first_name: string
            last_name: string
        }
        whatsapp_notification_phone?: string
    }
    score: number
    totalPoints: number
    status: 'passed' | 'failed'
    gradedAt: string
}

interface TeacherExamResultsProps {
    examId: string
    examTitle: string
    trigger?: React.ReactNode
}

export function TeacherExamResults({ examId, examTitle, trigger }: TeacherExamResultsProps) {
    const { t, language } = useLanguage()
    const [results, setResults] = useState<StudentResult[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isBulkSending, setIsBulkSending] = useState(false)
    const [sendingId, setSendingId] = useState<string | null>(null)

    const fetchResults = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get(`/exams/${examId}/results`)
            if (res.data.success) {
                setResults(res.data.data)
            }
        } catch (error) {
            console.error(error)
            toast.error(language === 'ar' ? "فشل تحميل النتائج" : "Failed to load results")
        } finally {
            setIsLoading(false)
        }
    }, [examId, language])

    const handleSendResult = async (resultId: string) => {
        try {
            setSendingId(resultId)
            const res = await api.post(`/exams/results/${resultId}/whatsapp`)
            if (res.data.success) {
                toast.success(t("resultsSentToWhatsApp"))
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "WhatsApp error")
        } finally {
            setSendingId(null)
        }
    }

    const handleBulkSend = async () => {
        try {
            setIsBulkSending(true)
            const res = await api.post(`/exams/${examId}/results/whatsapp-bulk`)
            if (res.data.success) {
                toast.success(res.data.message || t("resultsSentToWhatsApp"))
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Bulk WhatsApp error")
        } finally {
            setIsBulkSending(false)
        }
    }

    return (
        <Dialog onOpenChange={(open) => open && fetchResults()}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="outline" size="sm" className="gap-2">
                        <Share2 className="w-4 h-4" />
                        {t("viewResults")}
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader className="flex flex-row items-center justify-between pr-8">
                    <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                        <Users className="w-6 h-6 text-primary" />
                        {t("examResultsTitle")}: {examTitle}
                    </DialogTitle>
                    {results.length > 0 && (
                        <Button
                            onClick={handleBulkSend}
                            disabled={isBulkSending}
                            className="bg-green-600 hover:bg-green-700 gap-2"
                        >
                            <MessageCircle className="w-4 h-4" />
                            {isBulkSending ? t("sending") : t("sendAllToWhatsApp")}
                        </Button>
                    )}
                </DialogHeader>

                {isLoading ? (
                    <div className="flex justify-center p-12">
                        <LoadingSpinner />
                    </div>
                ) : results.length === 0 ? (
                    <EmptyState
                        title={t("noResults")}
                        description={language === 'ar' ? "لم يقم أي طالب بأداء هذا الامتحان بعد." : "No student has taken this exam yet."}
                        icon={Users}
                    />
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t("student")}</TableHead>
                                <TableHead className="text-center">{t("score")}</TableHead>
                                <TableHead className="text-center">{t("status")}</TableHead>
                                <TableHead className="text-right">{t("actions")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {results.map((result) => (
                                <TableRow key={result._id}>
                                    <TableCell className="font-medium">
                                        <div className="flex flex-col">
                                            <span>{result.student_id.personal_info.first_name} {result.student_id.personal_info.last_name}</span>
                                            <span className="text-xs text-muted-foreground">{result.student_id.username}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center font-bold">
                                        {result.score} / {result.totalPoints}
                                        <div className="text-[10px] text-muted-foreground">
                                            {Math.round((result.score / result.totalPoints) * 100)}%
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <Badge variant={result.status === 'passed' ? "default" : "destructive"}>
                                            {result.status === 'passed' ? (
                                                <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {t("passed")}</span>
                                            ) : (
                                                <span className="flex items-center gap-1"><XCircle className="w-3 h-3" /> {t("failed")}</span>
                                            )}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleSendResult(result._id)}
                                            disabled={sendingId === result._id || !result.student_id.whatsapp_notification_phone}
                                            className={cn(
                                                "gap-2 text-green-600 hover:text-green-700 hover:bg-green-50",
                                                !result.student_id.whatsapp_notification_phone && "opacity-50 cursor-not-allowed"
                                            )}
                                            title={!result.student_id.whatsapp_notification_phone ? "No WhatsApp Phone" : ""}
                                        >
                                            <MessageCircle className="w-4 h-4" />
                                            {sendingId === result._id ? t("sending") : t("send")}
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </DialogContent>
        </Dialog>
    )
}
