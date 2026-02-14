"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Award, Calendar, FileText, Eye } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import api from "@/lib/axios"
import { LoadingSpinner, EmptyState } from "@/components/shared"
import { toast } from "sonner"
import { Dialog, DialogTrigger } from "@/components/ui/dialog"
import { CertificateView } from "./CertificateView"
import { Badge } from "@/components/ui/badge"

interface Certificate {
    _id: string
    exam_id?: {
        _id: string
        title: string
    }
    title?: string
    certificate_number: string
    issued_at: string
    expiry_date: string
    student_id: {
        personal_info: {
            first_name: string
            last_name: string
        }
    }
    metadata?: {
        template?: 'classic' | 'modern' | 'luxury'
    }
}

export function StudentCertificates() {
    const { t, language } = useLanguage()
    const [certificates, setCertificates] = useState<Certificate[]>([])
    const [isLoading, setIsLoading] = useState(true)

    const fetchCertificates = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get("/certificates/me")
            if (res.data.success) {
                setCertificates(res.data.data)
            }
        } catch (error) {
            console.error(error)
            toast.error("Failed to load certificates")
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchCertificates()
    }, [fetchCertificates])

    if (isLoading) return <div className="flex justify-center p-12"><LoadingSpinner /></div>

    if (certificates.length === 0) {
        return (
            <EmptyState
                title="No certificates yet"
                description="Your earned certificates will appear here once issued by the administration."
                icon={Award}
            />
        )
    }

    return (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {certificates.map((cert) => (
                <Card key={cert._id} className="group hover:border-primary/50 transition-all duration-300 overflow-hidden bg-gradient-to-br from-card to-primary/5">
                    <CardHeader className="pb-4">
                        <div className="flex justify-between items-start mb-2">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                                <Award className="w-6 h-6" />
                            </div>
                            <Badge className="bg-green-500/10 text-green-600 border-green-200">
                                Verified
                            </Badge>
                        </div>
                        <CardTitle className="text-xl">{cert.exam_id?.title || cert.title}</CardTitle>
                        <CardDescription className="font-mono text-xs uppercase tracking-tight">
                            # {cert.certificate_number}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4" />
                                Issued: {new Date(cert.issued_at).toLocaleDateString()}
                            </div>
                            <div className="flex items-center gap-2">
                                <FileText className="w-4 h-4" />
                                Valid Until: {new Date(cert.expiry_date).toLocaleDateString()}
                            </div>
                        </div>

                        <Dialog>
                            <DialogTrigger asChild>
                                <Button
                                    className="w-full gap-2 font-bold shadow-md group-hover:shadow-lg transition-all"
                                    variant="default"
                                >
                                    <Eye className="w-4 h-4" />
                                    View Certificate
                                </Button>
                            </DialogTrigger>
                            <CertificateView certificate={cert} />
                        </Dialog>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}
