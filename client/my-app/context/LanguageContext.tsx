"use client"

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from "react"
import { Language, translations, TranslationKey } from "@/lib/translations"

interface LanguageContextType {
    language: Language
    setLanguage: (lang: Language) => void
    t: (key: string) => string
    dir: "ltr" | "rtl"
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLanguageState] = useState<Language>("en")

    useEffect(() => {
        const savedLang = localStorage.getItem("language") as Language
        if (savedLang && (savedLang === "en" || savedLang === "ar")) {
            setLanguageState(savedLang)
        }
    }, [])

    const setLanguage = useCallback((lang: Language) => {
        setLanguageState(lang)
        localStorage.setItem("language", lang)
        document.documentElement.lang = lang
        document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"
    }, [])

    // Apply dir to document on initial load and language change
    useEffect(() => {
        document.documentElement.lang = language
        document.documentElement.dir = language === "ar" ? "rtl" : "ltr"
    }, [language])

    const t = useCallback((key: string): string => {
        return translations[language][key as TranslationKey] || key
    }, [language])

    const dir: "ltr" | "rtl" = useMemo(() => language === "ar" ? "rtl" : "ltr", [language])

    const value = useMemo(() => ({
        language,
        setLanguage,
        t,
        dir
    }), [language, setLanguage, t, dir])

    return (
        <LanguageContext.Provider value={value}>
            <div dir={dir} className="min-h-screen bg-background text-foreground transition-all duration-300">
                {children}
            </div>
        </LanguageContext.Provider>
    )
}

export function useLanguage() {
    const context = useContext(LanguageContext)
    if (context === undefined) {
        throw new Error("useLanguage must be used within a LanguageProvider")
    }
    return context
}
