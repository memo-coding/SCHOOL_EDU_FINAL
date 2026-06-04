"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { LoadingSpinner } from "@/components/shared"
import { useLanguage } from "@/context/LanguageContext"
import api from "@/lib/axios"

export default function OrganizationLandingPage() {
    const { slug } = useParams()
    const { t, language } = useLanguage()
    const router = useRouter()
    const [org, setOrg] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const fetchOrg = async () => {
            try {
                const res = await api.get(`/organizations/slug/${slug}`)
                if (res.data.success) {
                    setOrg(res.data.data)
                }
            } catch (err: any) {
                setError(err.response?.data?.message || "Organization not found")
            } finally {
                setLoading(false)
            }
        }
        if (slug) fetchOrg()
    }, [slug])

    if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner /></div>
    if (error) return <div className="min-h-screen flex items-center justify-center text-destructive">{error}</div>

    return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
            <Card className="w-full max-w-2xl border-none shadow-xl bg-card/50 backdrop-blur">
                <CardHeader className="space-y-4">
                    <div className="mx-auto w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center">
                        <span className="text-4xl font-bold text-primary">{org.name[0]}</span>
                    </div>
                    <CardTitle className="text-4xl font-bold tracking-tight">{org.name}</CardTitle>
                    <CardDescription className="text-xl">
                        {language === 'ar' ? "مرحباً بكم في منصتنا التعليمية" : "Welcome to our educational platform"}
                    </CardDescription>
                </CardHeader>
                <CardContent className="py-8">
                    <div className="grid gap-6 md:grid-cols-2">
                        <div className="p-4 rounded-lg bg-secondary/50">
                            <h3 className="font-semibold mb-2">{language === 'ar' ? "دوراتنا" : "Our Courses"}</h3>
                            <p className="text-sm text-muted-foreground">{language === 'ar' ? "تصفح مجموعة واسعة من المواد التعليمية" : "Browse a wide range of educational materials"}</p>
                        </div>
                        <div className="p-4 rounded-lg bg-secondary/50">
                            <h3 className="font-semibold mb-2">{language === 'ar' ? "مدرسون متخصصون" : "Expert Teachers"}</h3>
                            <p className="text-sm text-muted-foreground">{language === 'ar' ? "تعلم من أفضل الكفاءات في مجالك" : "Learn from the best experts in your field"}</p>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                    <Button
                        size="lg"
                        className="w-full text-lg h-12"
                        onClick={() => router.push(`/${slug}/signup`)}
                    >
                        {language === 'ar' ? "سجل كطالب الآن" : "Sign up as a student now"}
                    </Button>
                    <p className="text-sm text-muted-foreground">
                        {language === 'ar' ? "لديك حساب بالفعل؟ " : "Already have an account? "}
                        <a href={`/${slug}/login`} className="text-primary hover:underline font-medium">
                            {language === 'ar' ? "تسجيل الدخول" : "Login"}
                        </a>
                    </p>
                </CardFooter>
            </Card>
        </div>
    )
}
