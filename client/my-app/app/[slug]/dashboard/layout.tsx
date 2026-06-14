"use client"

import { useEffect } from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { usePathname } from "next/navigation"
import dynamic from "next/dynamic"
import { DashboardRouteGuard } from "@/components/dashboard/DashboardRouteGuard"
const ChatWidget = dynamic(() => import("@/components/ChatWidget"), { ssr: false })

import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { fetchMe } from "@/store/slices/authSlice"

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const pathname = usePathname()
    const dispatch = useAppDispatch()
    const { token, initialized } = useAppSelector((state) => state.auth)

    useEffect(() => {
        if (initialized && token) {
            dispatch(fetchMe())
        }
    }, [dispatch, token, initialized])

    return (
        <div className="flex h-screen bg-background items-center overflow-hidden">
            <AppSidebar className="h-full z-20" />
            <main className="flex-1 h-full overflow-y-auto overflow-x-hidden p-4 md:p-6 lg:p-8 transition-all duration-300 relative">
                {/* Ambient Background Elements */}
                <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
                <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none" />
                <div className="relative z-10 max-w-[1400px] mx-auto h-full">
                    <DashboardRouteGuard>
                        {children}
                    </DashboardRouteGuard>
                </div>
            </main>
            {!pathname?.includes('/dashboard/chat') && <ChatWidget />}
        </div>
    )
}
