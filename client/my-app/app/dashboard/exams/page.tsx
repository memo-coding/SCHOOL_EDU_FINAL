"use client"

import { ExamList } from "@/components/dashboard/courses/ExamList"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { FileText } from "lucide-react"

export default function IndependentExamsPage() {
    return (
        <div className="container mx-auto py-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Independent Exams</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage exams that are not tied to any specific course.
                    </p>
                </div>
                <Link href="/dashboard/exams/results">
                    <Button variant="outline" className="gap-2">
                        <FileText className="w-4 h-4" />
                        View Results
                    </Button>
                </Link>
            </div>

            <ExamList />
        </div>
    )
}
