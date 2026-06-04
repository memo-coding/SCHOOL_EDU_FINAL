"use client"

import { useAppSelector } from "@/store/hooks"
import { AdminCertificates } from "@/components/dashboard/certificates/AdminCertificates"
import { StudentCertificates } from "@/components/dashboard/certificates/StudentCertificates"
import { Award } from "lucide-react"

export default function CertificatesPage() {
    const { user } = useAppSelector((state) => state.auth)

    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
    const isStudent = user?.role === 'student'

    return (
        <div className="container mx-auto py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                    <Award className="w-8 h-8 text-primary" />
                    Certificates
                </h1>
                <p className="text-muted-foreground mt-2">
                    {isAdmin ? "Manage and issue student certificates." : "View and download your earned certificates."}
                </p>
            </div>

            {isAdmin && <AdminCertificates />}
            {isStudent && <StudentCertificates />}
        </div>
    )
}
