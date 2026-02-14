"use client"

import { useEffect } from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { usePathname } from "next/navigation"
import dynamic from "next/dynamic"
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
        <div className="flex h-screen bg-background p-2 items-center">
            <AppSidebar className="h-[calc(100vh-16px)] rounded-2xl" />
            <main className="flex-1 h-[calc(100vh-16px)] overflow-y-auto overflow-x-hidden bg-card mx-2 rounded-2xl shadow-sm transition-all duration-300">
                {children}
            </main>
            {!pathname?.includes('/dashboard/chat') && <ChatWidget />}
        </div>
    )
}
