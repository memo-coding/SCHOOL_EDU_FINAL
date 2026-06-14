"use client"

import Link from "next/link"
import { usePathname, useParams } from "next/navigation"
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
    BarChart3,
    MessageCircle,
    Library,
    FileCheck,
    CreditCard,
    ClipboardList,
    Award,
    Video,
    AlertCircle,
    ShoppingBag,
    Receipt,
    Shield,
    ShieldCheck,
    Globe
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useState, useEffect, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Separator } from "@/components/ui/separator"
import { useLanguage } from "@/context/LanguageContext"
import { useTheme } from "@/context/ThemeContext"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { logout } from "@/store/slices/authSlice"
import {
    resetUnreadMessages,
    resetNewExams,
    resetNewCourses,
    resetNewMaterials,
    resetScheduleReminder,
    resetUnreadNotifications,
    clearAllNotifications
} from "@/store/slices/notificationSlice"
import api from "@/lib/axios"

const sidebarItems = [
    {
        title: "dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        allowedRoles: ["super_admin", "admin", "teacher", "student"],
    },
    {
        title: "users",
        href: "/dashboard/users",
        icon: Users,
        allowedRoles: ["super_admin"],
    },
    {
        title: "classes",
        href: "/dashboard/classes",
        icon: School,
        allowedRoles: ["super_admin", "admin", "teacher"],
    },
    {
        title: "students",
        href: "/dashboard/students",
        icon: GraduationCap,
        allowedRoles: ["super_admin", "admin", "teacher"],
    },
    {
        title: "subjects",
        href: "/dashboard/subjects",
        icon: BookOpen,
        allowedRoles: ["super_admin", "admin", "teacher"],
    },
    {
        title: "deletionRequests",
        href: "/dashboard/students/requests",
        icon: AlertCircle,
        allowedRoles: ["super_admin"],
    },
    {
        title: "schedule",
        href: "/dashboard/schedule",
        icon: Calendar,
        allowedRoles: ["super_admin", "admin", "teacher", "student"],
    },
    {
        title: "attendance",
        href: "/dashboard/attendance",
        icon: CalendarCheck,
        allowedRoles: ["super_admin", "admin", "teacher"],
    },
    {
        title: "activities",
        href: "/dashboard/activities",
        icon: Activity,
        allowedRoles: ["super_admin", "student"],
    },
    {
        title: "reports",
        href: "/dashboard/reports",
        icon: BarChart3,
        allowedRoles: ["super_admin", "admin"],
    },
    {
        title: "staff",
        href: "/dashboard/staff",
        icon: UserCheck,
        allowedRoles: ["super_admin", "admin"],
    },
    {
        title: "chat",
        href: "/dashboard/chat",
        icon: MessageCircle,
        allowedRoles: ["super_admin", "admin", "teacher", "student"],
    },
    {
        title: "notifications",
        href: "/dashboard/notifications",
        icon: Bell,
        allowedRoles: ["super_admin", "admin", "teacher", "student"],
    },
    {
        title: "courses",
        href: "/dashboard/courses",
        icon: Library,
        allowedRoles: ["super_admin", "admin", "teacher", "student"],
    },
    {
        title: "exams",
        href: "/dashboard/exams",
        icon: FileCheck,
        allowedRoles: ["super_admin", "admin", "teacher", "student"],
    },
    {
        title: "homework",
        href: "/dashboard/homework",
        icon: ClipboardList,
        allowedRoles: ["super_admin", "admin", "teacher", "student"],
    },
    {
        title: "uploads",
        href: "/dashboard/uploads",
        icon: Inbox,
        allowedRoles: ["super_admin", "admin", "teacher", "student"],
    },
    {
        title: "fees",
        href: "/dashboard/fees",
        icon: CreditCard,
        allowedRoles: ["super_admin", "admin", "student"],
    },
    {
        title: "finance",
        href: "/dashboard/finance",
        icon: BarChart3,
        allowedRoles: ["super_admin", "admin"],
    },
    {
        title: "studentExpenses",
        href: "/dashboard/fees/expenses",
        icon: Receipt,
        allowedRoles: ["super_admin", "admin"],
    },
    {
        title: "paymentApprovals",
        href: "/dashboard/fees/approvals",
        icon: ShieldCheck,
        allowedRoles: ["super_admin", "admin"],
    },
    {
        title: "certificates",
        href: "/dashboard/certificates",
        icon: Award,
        allowedRoles: ["super_admin", "admin", "student"],
    },
    {
        title: "liveSessions",
        href: "/dashboard/live",
        icon: Video,
        allowedRoles: ["super_admin", "admin", "teacher", "student"],
    },
    {
        title: "store",
        href: "/dashboard/store",
        icon: ShoppingBag,
        allowedRoles: ["student"],
    },
    {
        title: "library",
        href: "/dashboard/library",
        icon: Library,
        allowedRoles: ["student"],
    },
    {
        title: "websiteBuilder",
        href: "/dashboard/website",
        icon: Globe,
        allowedRoles: ["super_admin", "admin"],
    },
    {
        title: "settings",
        href: "/dashboard/settings",
        icon: Settings,
        allowedRoles: ["super_admin", "admin", "teacher", "student"],
    },
    {
        title: "ownerPanel",
        href: "/owner",
        icon: Shield,
        allowedRoles: ["system_owner"],
        noSlugPrefix: true,
    },
]

import { NotificationBadge } from "./ui/notification-badge"

export function AppSidebar({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    const pathname = usePathname()
    const { slug } = useParams()
    const router = useRouter()
    const { t, dir } = useLanguage()
    const { theme, toggleTheme } = useTheme()
    const dispatch = useAppDispatch()
    const { user } = useAppSelector((state) => state.auth)
    const { unreadMessages, unreadNotifications, newExams, newCourses, newMaterials, hasScheduleReminder } = useAppSelector((state) => state.notifications)

    const handleLogout = useCallback(() => {
        dispatch(clearAllNotifications())
        dispatch(logout())
        router.push(slug ? `/${slug}/login` : "/login")
    }, [dispatch, router, slug])

    const filteredSidebarItems = useMemo(() =>
        sidebarItems.filter((item) => !user?.role || item.allowedRoles.includes(user.role)),
        [user?.role]
    )

    const getBadgeProps = useCallback((title: string) => {
        switch (title) {
            case "chat":
                return unreadMessages > 0 ? { count: unreadMessages } : null
            case "exams":
                return newExams > 0 ? { count: newExams } : null
            case "courses":
                return newCourses > 0 ? { count: newCourses } : null
            case "uploads":
                return newMaterials > 0 ? { count: newMaterials } : null
            case "schedule":
                return hasScheduleReminder ? { dot: true } : null // Schedule is a bit special, keeping dot or can use count if we have one
            case "notifications":
                return unreadNotifications > 0 ? { count: unreadNotifications } : null
            default:
                return null
        }
    }, [unreadMessages, newExams, newCourses, newMaterials, hasScheduleReminder, unreadNotifications])

    const handleLinkClick = useCallback((title: string) => {
        switch (title) {
            case "chat":
                dispatch(resetUnreadMessages())
                break
            case "exams":
                dispatch(resetNewExams())
                break
            case "courses":
                dispatch(resetNewCourses())
                break
            case "uploads":
                dispatch(resetNewMaterials())
                break
            case "schedule":
                dispatch(resetScheduleReminder())
                api.post("/schedules/mark-viewed").catch(err => console.error("Failed to mark schedule as viewed", err));
                break
            case "notifications":
                dispatch(resetUnreadNotifications())
                break
            default:
                break
        }
    }, [dispatch])

    return (
        <div className={cn("flex flex-col w-64 bg-background h-screen border-r border-border/50", className)} {...props}>
            <div className="flex-1 space-y-2 pt-2 pb-2 overflow-y-auto">
                <div className="px-3 py-1">
                    <div className="flex items-center justify-between mb-2 px-4">
                        <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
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
                        {sidebarItems
                            .filter((item) => !user?.role || item.allowedRoles.includes(user.role))
                            .map((item) => {
                                const badgeProps = getBadgeProps(item.title)
                                const slugPrefix = slug ? `/${slug}` : ""
                                const fullHref = (item as any).noSlugPrefix ? item.href : `${slugPrefix}${item.href}`

                                return (
                                    <Link
                                        key={item.href}
                                        href={fullHref}
                                        prefetch={false}
                                        onClick={() => handleLinkClick(item.title)}
                                        className={cn(
                                            "flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold transition-all duration-300 group",
                                            pathname === fullHref ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 scale-[1.02]" : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
                                            dir === "rtl" ? "flex-row-reverse text-right" : ""
                                        )}
                                    >
                                        <div className={cn("flex items-center", dir === "rtl" ? "flex-row-reverse" : "")}>
                                            <item.icon className={cn(
                                                dir === "rtl" ? "ml-3" : "mr-3",
                                                "h-5 w-5 transition-colors",
                                                pathname === fullHref ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"
                                            )} />
                                            {t(item.title)}
                                        </div>
                                        {badgeProps && (badgeProps.dot || (badgeProps.count !== undefined && badgeProps.count > 0)) && (
                                            <NotificationBadge {...badgeProps} className={cn(dir === "rtl" ? "mr-2" : "ml-2")} />
                                        )}
                                    </Link>
                                )
                            })}
                    </div>
                </div>
            </div>

            <div className="p-4 mt-auto border-t bg-muted/5">
                {user ? (
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 px-2">
                            <div className="h-10 w-10 rounded-full border-2 border-primary/20 bg-primary/10 flex items-center justify-center text-primary font-bold overflow-hidden shadow-sm">
                                {user.avatar ? (
                                    <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <span>{user.personal_info?.first_name?.charAt(0).toUpperCase() || user.username?.charAt(0).toUpperCase() || "U"}</span>
                                )}
                            </div>
                            <div className="flex flex-col overflow-hidden">
                                <span className="text-sm font-semibold truncate">{user.username || "User"}</span>
                                <span className="text-xs text-muted-foreground truncate">{user.email || ""}</span>
                            </div>
                        </div>
                        <div className="grid gap-1">
                            <Button
                                variant="ghost"
                                size="sm"
                                className={cn(
                                    "w-full justify-start text-red-500 hover:text-red-600 hover:bg-destructive/10",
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
