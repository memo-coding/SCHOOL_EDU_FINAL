"use client"

import { useEffect } from "react"
import { AppSidebar } from "@/components/app-sidebar"
import ChatWidget from "@/components/ChatWidget"

import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { fetchMe } from "@/store/slices/authSlice"

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const dispatch = useAppDispatch()
    const { token, initialized } = useAppSelector((state) => state.auth)

    useEffect(() => {
        if (initialized && token) {
            dispatch(fetchMe())
        }
    }, [dispatch, token, initialized])

    return (
        <div className="flex h-screen bg-background p-2">
            <AppSidebar />
            <main className="flex-1 overflow-y-auto bg-card m-2 rounded-2xl shadow-sm transition-all duration-300">
                {children}
            </main>
            <ChatWidget />
        </div>
    )
}
