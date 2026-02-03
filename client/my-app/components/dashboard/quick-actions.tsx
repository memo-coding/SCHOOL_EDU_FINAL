"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PlusCircle, Users, BookOpen, FileText } from "lucide-react"
import { useRouter } from "next/navigation"
import { useLanguage } from "@/context/LanguageContext"

export function QuickActions() {
    const router = useRouter()
    const { t } = useLanguage()

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("quickActions") || "Quick Actions"}</CardTitle>
                <CardDescription>{t("quickActionsDesc") || "Common tasks and shortcuts"}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
                <Button
                    className="w-full justify-start"
                    variant="outline"
                    onClick={() => router.push('/dashboard/students')}
                >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    {t("addNewStudent") || "Add New Student"}
                </Button>
                <Button
                    className="w-full justify-start"
                    variant="outline"
                    onClick={() => router.push('/dashboard/classes')}
                >
                    <BookOpen className="mr-2 h-4 w-4" />
                    {t("manageClasses") || "Manage Classes"}
                </Button>
                <Button
                    className="w-full justify-start"
                    variant="outline"
                    onClick={() => router.push('/dashboard/users')}
                >
                    <Users className="mr-2 h-4 w-4" />
                    {t("manageUsers") || "Manage Users"}
                </Button>
                <Button
                    className="w-full justify-start"
                    variant="outline"
                    onClick={() => router.push('/dashboard/reports')}
                >
                    <FileText className="mr-2 h-4 w-4" />
                    {t("viewReports") || "View Reports"}
                </Button>
            </CardContent>
        </Card>
    )
}
