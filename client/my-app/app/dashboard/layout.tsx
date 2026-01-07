"use client"

import { AppSidebar } from "@/components/app-sidebar"

import { StudentProvider } from "@/context/StudentContext"
import { UserProvider } from "@/context/UserContext"
import { DashboardDataProvider } from "@/context/DashboardDataContext"

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <DashboardDataProvider>
            <UserProvider>
                <StudentProvider>
                    <div className="flex h-screen bg-background">
                        <AppSidebar />
                        <main className="flex-1 overflow-y-auto bg-muted/10">
                            {children}
                        </main>
                    </div>
                </StudentProvider>
            </UserProvider>
        </DashboardDataProvider>
    )
}
