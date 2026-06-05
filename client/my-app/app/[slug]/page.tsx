"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/shared"
import { useLanguage } from "@/context/LanguageContext"
import { GripVertical } from "lucide-react"
import api from "@/lib/axios"
import Link from "next/link"

export default function OrganizationLandingPage() {
    const { slug } = useParams()
    const { t, language } = useLanguage()
    const router = useRouter()
    const [landingPage, setLandingPage] = useState<any>(null)
    const [org, setOrg] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const fetchLandingPage = async () => {
            try {
                const res = await api.get(`/landing-page/slug/${slug}`)
                if (res.data.success) {
                    setLandingPage(res.data.data)
                    setOrg(res.data.org)
                }
            } catch (err: any) {
                setError(err.response?.data?.message || "Organization not found")
            } finally {
                setLoading(false)
            }
        }
        if (slug) fetchLandingPage()
    }, [slug])

    if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner /></div>
    if (error) return <div className="min-h-screen flex items-center justify-center text-destructive">{error}</div>

    if (!landingPage?.isPublished) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
                <h1 className="text-3xl font-bold mb-4">{org?.name}</h1>
                <p className="text-muted-foreground mb-8">{t('underConstruction') || 'This website is currently under construction.'}</p>
                <Link href={`/${slug}/login`}>
                    <Button>{t('goToLogin') || 'Go to Login'}</Button>
                </Link>
            </div>
        )
    }

    const theme = landingPage.theme || {};
    const primaryColor = theme.primaryColor || '#3b82f6';
    const fontFamilyClass = theme.fontFamily === 'Inter' ? 'font-sans' : 'font-serif';

    return (
        <div className={`min-h-screen bg-background flex flex-col ${fontFamilyClass}`}>
            {/* Header */}
            <header className="px-6 py-4 flex items-center justify-between sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b" style={{ borderColor: primaryColor + '20' }}>
                <div className="font-bold text-2xl" style={{ color: primaryColor }}>{org?.name}</div>
                <div className="flex items-center gap-4">
                    <Link href={`/${slug}/login`} className="text-sm font-medium hover:underline text-muted-foreground hover:text-foreground">
                        {t('login') || 'Login'}
                    </Link>
                    <Link href={`/${slug}/signup`}>
                        <Button style={{ backgroundColor: primaryColor }} className="rounded-full px-6">
                            {t('signUpNow') || 'Sign Up Now'}
                        </Button>
                    </Link>
                </div>
            </header>

            {/* Sections */}
            <main className="flex-1">
                {(landingPage.sections || []).sort((a: any, b: any) => a.order - b.order).map((section: any) => {
                    if (section.isHidden) return null;
                    
                    if (section.type === 'hero') {
                        return (
                            <section key={section.id} className="py-24 md:py-32 px-6 text-center relative overflow-hidden">
                                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ background: `radial-gradient(circle at center, ${primaryColor} 0%, transparent 70%)` }} />
                                <div className="relative z-10 max-w-4xl mx-auto">
                                    <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6" style={{ color: primaryColor }}>
                                        {section.content.title}
                                    </h1>
                                    <p className="text-xl md:text-2xl text-muted-foreground mb-10 max-w-2xl mx-auto">
                                        {section.content.subtitle}
                                    </p>
                                    <Link href={`/${slug}/signup`}>
                                        <Button size="lg" className="h-14 px-8 text-lg rounded-full shadow-xl hover:scale-105 transition-transform" style={{ backgroundColor: primaryColor }}>
                                            {section.content.buttonText || t('getStarted') || 'Get Started'}
                                        </Button>
                                    </Link>
                                </div>
                            </section>
                        )
                    }
                    
                    if (section.type === 'features') {
                        return (
                            <section key={section.id} className="py-24 px-6 bg-muted/30">
                                <div className="max-w-6xl mx-auto">
                                    <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">{section.content.title}</h2>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                        {(section.content.items || []).map((item: any, i: number) => (
                                            <div key={i} className="p-8 rounded-3xl bg-background border shadow-sm text-center hover:shadow-md transition-shadow">
                                                <div className="w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center" style={{ backgroundColor: primaryColor + '15', color: primaryColor }}>
                                                    <GripVertical className="h-8 w-8" />
                                                </div>
                                                <h3 className="font-bold text-xl mb-3">{item.title}</h3>
                                                <p className="text-muted-foreground leading-relaxed">{item.desc}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        )
                    }

                    if (section.type === 'about') {
                        return (
                            <section key={section.id} className="py-24 px-6">
                                <div className="max-w-3xl mx-auto text-center">
                                    <h2 className="text-3xl md:text-4xl font-bold mb-8">{section.content.title}</h2>
                                    <p className="text-xl text-muted-foreground leading-relaxed">{section.content.description}</p>
                                </div>
                            </section>
                        )
                    }

                    if (section.type === 'cta') {
                        return (
                            <section key={section.id} className="py-24 px-6 text-center" style={{ backgroundColor: primaryColor }}>
                                <div className="max-w-4xl mx-auto">
                                    <h2 className="text-4xl md:text-5xl font-bold text-white mb-10">{section.content.title}</h2>
                                    <Link href={`/${slug}/signup`}>
                                        <Button size="lg" variant="secondary" className="h-14 px-10 text-lg rounded-full bg-white hover:bg-white/90 shadow-2xl hover:scale-105 transition-transform" style={{ color: primaryColor }}>
                                            {section.content.buttonText || t('signUpNow') || 'Sign Up Now'}
                                        </Button>
                                    </Link>
                                </div>
                            </section>
                        )
                    }

                    return null;
                })}
            </main>

            {/* Footer */}
            <footer className="py-8 px-6 text-center border-t mt-auto">
                <p className="text-sm text-muted-foreground">
                    &copy; {new Date().getFullYear()} {org?.name}. {language === 'ar' ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}
                </p>
            </footer>
        </div>
    )
}
