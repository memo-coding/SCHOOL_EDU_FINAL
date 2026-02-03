"use client"

import { ExamList } from "@/components/dashboard/courses/ExamList"

export default function IndependentExamsPage() {
    return (
        <div className="container mx-auto py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight">Independent Exams</h1>
                <p className="text-muted-foreground mt-2">
                    Manage exams that are not tied to any specific course.
                </p>
            </div>

            <ExamList />
        </div>
    )
}
