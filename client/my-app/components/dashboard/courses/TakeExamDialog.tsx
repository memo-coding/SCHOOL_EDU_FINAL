"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "sonner"
import api from "@/lib/axios"
import { CheckCircle, XCircle, Clock, FileCheck } from "lucide-react"
import { cn } from "@/lib/utils"

interface Question {
    _id: string
    text: string
    options: string[]
    points: number
}

interface Exam {
    _id: string
    title: string
    duration: number
    passingScore: number
    questions: Question[]
}

interface TakeExamDialogProps {
    examId: string
    courseId: string
    trigger: React.ReactNode
    onSuccess: () => void
}

export function TakeExamDialog({ examId, trigger, onSuccess }: TakeExamDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [exam, setExam] = useState<Exam | null>(null)
    const [answers, setAnswers] = useState<Record<string, number>>({}) // qId -> optionIndex
    const [result, setResult] = useState<any>(null)
    const [timeLeft, setTimeLeft] = useState<number | null>(null)

    useEffect(() => {
        let timer: NodeJS.Timeout | undefined
        if (open && exam && !result && timeLeft !== null && timeLeft > 0) {
            timer = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev !== null && prev <= 1) {
                        clearInterval(timer)
                        handleAutoSubmit()
                        return 0
                    }
                    return prev !== null ? prev - 1 : null
                })
            }, 1000)
        }
        return () => {
            if (timer) {
                clearInterval(timer)
            }
        }
    }, [open, exam, result, timeLeft])

    const fetchExam = async () => {
        try {
            setLoading(true)
            const res = await api.get(`/exams/${examId}`)
            if (res.data.success) {
                const examData = res.data.data
                setExam(examData)
                setTimeLeft(examData.duration * 60)
                const initial: Record<string, number> = {}
                examData.questions.forEach((q: Question) => {
                    initial[q._id] = -1
                })
                setAnswers(initial)
            }
        } catch (error: any) {
            console.error(error)
            toast.error(error.response?.data?.message || "Failed to load exam")
            setOpen(false)
        } finally {
            setLoading(false)
        }
    }

    const handleAutoSubmit = () => {
        toast.info("Time is up! Submitting your exam automatically.")
        handleSubmit(true)
    }

    const handleSubmit = async (isAuto = false) => {
        if (!exam) return
        const unanswered = Object.values(answers).some(a => a === -1)
        if (!isAuto && unanswered && !confirm("You have unanswered questions. Submit anyway?")) return

        try {
            setLoading(true)
            const payload = Object.entries(answers).map(([questionId, selectedOption]) => ({
                questionId,
                selectedOption
            }))
            const res = await api.post(`/exams/${examId}/submit`, { answers: payload })
            if (res.data.success) {
                setResult(res.data.data)
                onSuccess()
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to submit")
        } finally {
            setLoading(false)
        }
    }

    const renderResult = () => {
        if (!result) return null
        const isPassed = result.status === 'passed'
        return (
            <div className="flex flex-col items-center justify-center space-y-4 py-8 text-center bg-background rounded-lg border shadow-sm">
                {isPassed ? <CheckCircle className="w-16 h-16 text-green-500" /> : <XCircle className="w-16 h-16 text-red-500" />}
                <h2 className="text-2xl font-bold">{isPassed ? "Passed!" : "Try Again"}</h2>
                <div className="text-4xl font-black">{Math.round((result.score / result.totalPoints) * 100)}%</div>
                <p className="text-muted-foreground">Score: {result.score} / {result.totalPoints}</p>
                <Button onClick={() => setOpen(false)}>Close</Button>
            </div>
        )
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild onClick={() => fetchExam()}>
                {trigger}
            </DialogTrigger>
            <DialogContent className="max-w-4xl h-[85vh] flex flex-col p-6">
                <DialogHeader className="mb-4">
                    <DialogTitle className="text-2xl">{exam?.title || "Exam"}</DialogTitle>
                </DialogHeader>

                {result ? renderResult() : (
                    <>
                        {loading && !exam ? (
                            <div className="flex-1 flex items-center justify-center"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>
                        ) : exam ? (
                            <ScrollArea className="flex-1 pr-6">
                                <div className="space-y-8 pb-8">
                                    <div className="flex gap-4 p-4 bg-secondary/20 rounded-xl border border-border/50 text-sm">
                                        <div className={cn(
                                            "flex items-center gap-2 font-mono font-bold text-lg",
                                            timeLeft !== null && timeLeft < 60 ? "text-red-500 animate-pulse" : "text-orange-500"
                                        )}>
                                            <Clock className="w-5 h-5" />
                                            {timeLeft !== null ? (
                                                <>
                                                    {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                                                </>
                                            ) : "--:--"}
                                        </div>
                                        <div className="flex items-center gap-2 font-semibold text-primary ml-auto"><FileCheck className="w-4 h-4" /> Pass: {exam.passingScore}%</div>
                                    </div>
                                    {exam.questions.map((q, idx) => (
                                        <div key={q._id} className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: `${idx * 50}ms` }}>
                                            <h3 className="font-semibold text-lg flex items-start gap-3">
                                                <span className="bg-primary/10 text-primary w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-sm">{idx + 1}</span>
                                                {q.text}
                                            </h3>
                                            <RadioGroup
                                                value={answers[q._id]?.toString()}
                                                onValueChange={(val) => setAnswers(p => ({ ...p, [q._id]: Number(val) }))}
                                                className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-10"
                                            >
                                                {q.options.map((opt, oIdx) => (
                                                    <div key={oIdx} onClick={() => setAnswers(p => ({ ...p, [q._id]: oIdx }))} className={`flex items-center space-x-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${answers[q._id] === oIdx ? 'border-primary bg-primary/5 shadow-inner' : 'border-transparent bg-secondary/30 hover:bg-secondary/50'}`}>
                                                        <RadioGroupItem value={oIdx.toString()} id={`q${q._id}-o${oIdx}`} className="sr-only" />
                                                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${answers[q._id] === oIdx ? 'border-primary' : 'border-muted-foreground'}`}>
                                                            {answers[q._id] === oIdx && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                                                        </div>
                                                        <Label htmlFor={`q${q._id}-o${oIdx}`} className="flex-1 cursor-pointer font-medium">{opt}</Label>
                                                    </div>
                                                ))}
                                            </RadioGroup>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        ) : null}

                        {!result && exam && (
                            <DialogFooter className="mt-6 pt-4 border-t gap-4">
                                <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                                <Button size="lg" onClick={() => handleSubmit()} disabled={loading} className="px-10 shadow-lg shadow-primary/20">Submit Exam</Button>
                            </DialogFooter>
                        )}
                    </>
                )}
            </DialogContent>
        </Dialog>
    )
}
