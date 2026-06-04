"use client"

import { useLanguage } from "@/context/LanguageContext"
import { useAppSelector } from "@/store/hooks"
import { ExamList } from "@/components/dashboard/courses/ExamList"

export default function TestPage() {
    const { t, language } = useLanguage()
    const { user } = useAppSelector((state) => state.auth)

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold">Test Page</h1>
            <p>Language: {language}</p>
            <p>User: {user?.username || "Not logged in"}</p>
            <div className="mt-8">
                <h2 className="text-xl font-bold mb-4">Exam List Component:</h2>
                <ExamList />
            </div>
        </div>
    )
}
