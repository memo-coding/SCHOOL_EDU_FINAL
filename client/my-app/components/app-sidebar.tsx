"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
    Calendar,
    Home,
    Inbox,
    Settings,
    GraduationCap,
    Users,
    CalendarCheck,
    Activity,
    LogOut,
    LayoutDashboard,
    School,
    BookOpen,
    UserCheck,
    Bell,
    User,
    LogOut as LogoutIcon,
    Moon,
    Sun,
    BarChart3
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Separator } from "@/components/ui/separator"
import { useLanguage } from "@/context/LanguageContext"
import { useTheme } from "@/context/ThemeContext"

const sidebarItems = [
    {
        title: "dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
    },
    {
        title: "users",
        href: "/dashboard/users",
        icon: Users,
    },
    {
        title: "classes",
        href: "/dashboard/classes",
        icon: School,
    },
    {
        title: "students",
        href: "/dashboard/students",
        icon: GraduationCap,
    },
    {
        title: "subjects",
        href: "/dashboard/subjects",
        icon: BookOpen,
    },
    {
        title: "schedule",
        href: "/dashboard/schedule",
        icon: Calendar,
    },
    {
        title: "attendance",
        href: "/dashboard/attendance",
        icon: CalendarCheck,
    },
    {
        title: "activities",
        href: "/dashboard/activities",
        icon: Activity,
    },
    {
        title: "reports",
        href: "/dashboard/reports",
        icon: BarChart3,
    },
    {
        title: "notifications",
        href: "/dashboard/notifications",
        icon: Bell,
    },
    {
        title: "settings",
        href: "/dashboard/settings",
        icon: Settings,
    },
]

export function AppSidebar({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    const pathname = usePathname()
    const router = useRouter()
    const { t, dir } = useLanguage()
    const { theme, toggleTheme } = useTheme()
    const [user, setUser] = useState<{ name: string; email: string } | null>(null)

    useEffect(() => {
        const storedUser = localStorage.getItem("user")
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser))
            } catch (e) {
                console.error("Failed to parse user data", e)
            }
        }
    }, [])

    const handleLogout = () => {
        localStorage.removeItem("token")
        localStorage.removeItem("user")
        router.push("/login")
    }

    return (
        <div className={cn("flex flex-col h-screen w-64 border-r bg-background", className)} {...props}>
            <div className="flex-1 space-y-4 py-4 overflow-y-auto">
                <div className="px-3 py-2">
                    <div className="flex items-center justify-between mb-6 px-4">
                        <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
                            <School className="h-6 w-6 text-primary" />
                            SchoolManager
                        </h2>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={toggleTheme}
                            className="h-8 w-8 text-muted-foreground"
                        >
                            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                        </Button>
                    </div>


                    <div className="space-y-1">
                        {sidebarItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    "flex items-center rounded-lg px-4 py-2.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground group",
                                    pathname === item.href ? "bg-accent text-accent-foreground" : "text-muted-foreground",
                                    dir === "rtl" ? "flex-row-reverse text-right" : ""
                                )}
                            >
                                <item.icon className={cn(
                                    dir === "rtl" ? "ml-3" : "mr-3",
                                    "h-5 w-5 transition-colors",
                                    pathname === item.href ? "text-primary" : "text-muted-foreground group-hover:text-accent-foreground"
                                )} />
                                {t(item.title)}
                            </Link>
                        ))}
                    </div>
                </div>
            </div>

            <div className="p-4 mt-auto border-t bg-muted/5">
                {user ? (
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 px-2">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                {user.name?.charAt(0).toUpperCase() || "U"}
                            </div>
                            <div className="flex flex-col overflow-hidden">
                                <span className="text-sm font-semibold truncate">{user.name || "User"}</span>
                                <span className="text-xs text-muted-foreground truncate">{user.email || ""}</span>
                            </div>
                        </div>
                        <div className="grid gap-1">
                            <Button
                                variant="ghost"
                                size="sm"
                                className={cn(
                                    "w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10",
                                    dir === "rtl" ? "flex-row-reverse" : ""
                                )}
                                onClick={handleLogout}
                            >
                                <LogoutIcon className={cn("h-4 w-4", dir === "rtl" ? "ml-3" : "mr-3")} />
                                {t("logout")}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="px-2 pb-2">
                        <Button
                            className="w-full"
                            variant="default"
                            onClick={() => router.push("/login")}
                        >
                            {t("login")}
                        </Button>
                    </div>
                )}
            </div>
        </div>
    )
}
