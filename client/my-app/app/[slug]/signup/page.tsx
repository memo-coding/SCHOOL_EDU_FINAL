"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { SignupForm } from "@/components/signup-form"
import { LoadingSpinner } from "@/components/shared"
import api from "@/lib/axios"

export default function OrganizationSignupPage() {
    const { slug } = useParams()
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
        <div className="flex flex-col gap-4 p-6 md:p-10 min-h-screen bg-background">
            <div className="flex flex-1 items-center justify-center">
                <div className="w-full max-w-md space-y-4">
                    <div className="text-center space-y-2">
                        <h2 className="text-lg font-medium text-primary">{org.name}</h2>
                    </div>
                    {/* @ts-ignore */}
                    <SignupForm role="student" orgId={org._id} />
                </div>
            </div>
        </div>
    )
}
