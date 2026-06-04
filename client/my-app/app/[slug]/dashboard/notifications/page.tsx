"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Bell, CheckCircle2, AlertTriangle, Info, Trash2, Send, Filter, MoreVertical } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { formatDistanceToNow } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'
import { toast } from "sonner"
import { FilterMenu, LoadingSpinner } from "@/components/shared"
import api from "@/lib/axios"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { setAllCounts } from "@/store/slices/notificationSlice"

export default function NotificationsPage() {
    const { t, language, dir } = useLanguage()
    const dispatch = useAppDispatch()
    const { unreadNotifications } = useAppSelector(state => state.notifications)
    const [notifications, setNotifications] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [search, setSearch] = useState("")
    const [typeFilter, setTypeFilter] = useState<string>("")
    const [userRole, setUserRole] = useState("")
    const [users, setUsers] = useState<any[]>([])
    const [isSendOpen, setIsSendOpen] = useState(false)
    const [isSending, setIsSending] = useState(false)
    const [sendForm, setSendForm] = useState({
        recipient: "all",
        titleEn: "",
        titleAr: "",
        messageEn: "",
        messageAr: "",
        type: "info"
    })

    const fetchNotifications = useCallback(async () => {
        setIsLoading(true)
        try {
            const res = await api.get("/notifications")
            if (res.data.success && Array.isArray(res.data.data)) {
                setNotifications(res.data.data)
            } else {
                setNotifications([])
            }
        } catch (error: any) {
            console.error("Failed to fetch notifications", error)
            toast.error(error.response?.data?.message || "Failed to fetch notifications")
            setNotifications([])
        } finally {
            setIsLoading(false)
        }
    }, [])

    const fetchUsers = useCallback(async () => {
        try {
            const res = await api.get("/users")
            if (res.data.success && Array.isArray(res.data.data)) {
                setUsers(res.data.data)
            } else {
                setUsers([])
            }
        } catch (error: any) {
            console.error("Failed to fetch users", error)
            toast.error(error.response?.data?.message || "Failed to fetch users")
            setUsers([])
        }
    }, [])

    useEffect(() => {
        const userStr = localStorage.getItem("user")
        const user = JSON.parse(userStr || "{}")
        setUserRole(user.role || "")
        fetchNotifications()
        if (["super_admin", "admin"].includes(user.role)) {
            fetchUsers()
        }
    }, [fetchNotifications, fetchUsers])

    const markAsRead = async (id: string) => {
        try {
            const res = await api.patch(`/notifications/${id}/read`)
            if (res.data.success) {
                setNotifications(notifications.map(n => n._id === id ? { ...n, is_read: true } : n))
                dispatch(setAllCounts({ unreadNotifications: Math.max(0, unreadNotifications - 1) }))
            }
        } catch (error: any) {
            console.error("Failed to mark as read", error)
            toast.error(error.response?.data?.message || "Failed to mark as read")
        }
    }

    const markAllRead = async () => {
        const unreadItems = notifications.filter(n => !n.is_read)
        if (unreadItems.length === 0) return

        try {
            await api.patch('/notifications/read-all')
            setNotifications(notifications.map(n => ({ ...n, is_read: true })))
            dispatch(setAllCounts({ unreadNotifications: 0 }))
            toast.success(t("allMarkedRead") || "All notifications marked as read")
        } catch (error: any) {
            console.error("Failed to mark all as read", error)
            toast.error(error.response?.data?.message || "Failed to mark all as read")
        }
    }

    const deleteNotification = async (id: string) => {
        try {
            const res = await api.delete(`/notifications/${id}`)
            if (res.data.success) {
                setNotifications(notifications.filter(n => n._id !== id))
                toast.success(t("notificationDeleted") || "Notification deleted")
            }
        } catch (error: any) {
            console.error("Failed to delete notification", error)
            toast.error(error.response?.data?.message || "Failed to delete notification")
        }
    }

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSending(true)
        try {
            const res = await api.post("/notifications/send", sendForm)
            if (res.data.success) {
                toast.success(t("notificationSent") || "Notification sent successfully!")
                setIsSendOpen(false)
                setSendForm({
                    recipient: "all",
                    titleEn: "",
                    titleAr: "",
                    messageEn: "",
                    messageAr: "",
                    type: "info"
                })
                fetchNotifications()
            }
        } catch (error: any) {
            console.error("Failed to send notification", error)
            toast.error(error.response?.data?.message || "Failed to send notification")
        } finally {
            setIsSending(false)
        }
    }

    const getIcon = (type: string) => {
        switch (type) {
            case "success": return <CheckCircle2 className="h-5 w-5 text-green-500" />
            case "warning": return <AlertTriangle className="h-5 w-5 text-amber-500" />
            case "error": return <AlertTriangle className="h-5 w-5 text-red-500" />
            case "info": return <Info className="h-5 w-5 text-blue-500" />
            default: return <Bell className="h-5 w-5 text-muted-foreground" />
        }
    }

    const filteredNotifications = notifications.filter(n => {
        const title = language === "ar" ? n.titleAr : n.titleEn
        const desc = language === "ar" ? n.messageAr : n.messageEn
        const matchesSearch = title.toLowerCase().includes(search.toLowerCase()) || desc.toLowerCase().includes(search.toLowerCase())
        const matchesType = !typeFilter || n.type === typeFilter
        return matchesSearch && matchesType
    })

    const unreadCount = notifications.filter(n => !n.is_read).length

    const formatDate = (date: string) => {
        try {
            return formatDistanceToNow(new Date(date), {
                addSuffix: true,
                locale: language === 'ar' ? ar : enUS
            })
        } catch {
            return date
        }
    }

    return (
        <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8" dir={dir}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <h1 className="text-3xl font-bold tracking-tight">{t("notifications")}</h1>
                    {unreadCount > 0 && (
                        <Badge variant="destructive" className="h-6 px-2 animate-pulse">
                            {unreadCount} {t("new")}
                        </Badge>
                    )}
                </div>
                <div className="flex flex-wrap gap-2">
                    {["super_admin", "admin"].includes(userRole) && (
                        <Dialog open={isSendOpen} onOpenChange={setIsSendOpen}>
                            <DialogTrigger asChild>
                                <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90">
                                    <Send className="h-4 w-4" />
                                    {t("sendNotification") || "Send Notification"}
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[500px]">
                                <DialogHeader>
                                    <DialogTitle>{t("sendNewNotification") || "Send New Notification"}</DialogTitle>
                                </DialogHeader>
                                <form onSubmit={handleSend} className="space-y-4 pt-4 text-left">
                                    <div className="grid gap-2">
                                        <Label>{t("recipient") || "Recipient"}</Label>
                                        <select
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                                            value={sendForm.recipient}
                                            onChange={(e) => setSendForm({ ...sendForm, recipient: e.target.value })}
                                        >
                                            <option value="all">{t("everyone") || "Everyone"}</option>
                                            {users.map(u => (
                                                <option key={u._id} value={u._id}>
                                                    {u.personal_info.first_name} {u.personal_info.last_name} ({u.role})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="grid gap-2">
                                            <Label>{t("titleEn") || "Title (English)"}</Label>
                                            <Input
                                                value={sendForm.titleEn}
                                                onChange={(e) => setSendForm({ ...sendForm, titleEn: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label>{t("titleAr") || "Title (Arabic)"}</Label>
                                            <Input
                                                value={sendForm.titleAr}
                                                onChange={(e) => setSendForm({ ...sendForm, titleAr: e.target.value })}
                                                className="text-right"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>{t("messageEn") || "Message (English)"}</Label>
                                        <textarea
                                            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                                            value={sendForm.messageEn}
                                            onChange={(e) => setSendForm({ ...sendForm, messageEn: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>{t("messageAr") || "Message (Arabic)"}</Label>
                                        <textarea
                                            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary outline-none text-right"
                                            value={sendForm.messageAr}
                                            onChange={(e) => setSendForm({ ...sendForm, messageAr: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>{t("type") || "Type"}</Label>
                                        <select
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                                            value={sendForm.type}
                                            onChange={(e) => setSendForm({ ...sendForm, type: e.target.value })}
                                        >
                                            <option value="info">Info</option>
                                            <option value="success">Success</option>
                                            <option value="warning">Warning</option>
                                            <option value="error">Error</option>
                                        </select>
                                    </div>
                                    <DialogFooter>
                                        <Button type="submit" className="w-full gap-2" disabled={isSending}>
                                            {isSending ? (
                                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                                            ) : (
                                                <Send className="h-4 w-4" />
                                            )}
                                            {isSending ? (t("sending") || "Sending...") : (t("send") || "Send")}
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </DialogContent>
                        </Dialog>
                    )}
                    <Button variant="outline" size="sm" onClick={markAllRead}>
                        {t("markAllRead")}
                    </Button>
                    <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10" onClick={() => setNotifications([])}>
                        <Trash2 className="h-4 w-4 mr-2" />
                        {t("clearAll")}
                    </Button>
                </div>
            </div>

            <Separator className="opacity-50" />

            <div className="flex flex-col md:flex-row items-center gap-4 bg-muted/30 p-4 rounded-xl border">
                <div className="relative flex-1 w-full">
                    <Bell className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t("search")}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10 bg-background"
                    />
                </div>
                <div className="w-full md:w-[200px] flex items-center gap-2">
                    <Filter className="h-4 w-4 text-muted-foreground hidden md:block" />
                    <FilterMenu
                        label="Type"
                        options={[
                            { label: "Information", value: "info" },
                            { label: "Success", value: "success" },
                            { label: "Warning", value: "warning" },
                            { label: "Error", value: "error" }
                        ]}
                        currentValue={typeFilter}
                        onSelect={setTypeFilter}
                        className="flex-1"
                    />
                </div>
                {(search || typeFilter) && (
                    <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setTypeFilter(""); }}>
                        <Trash2 className="h-4 w-4 me-2" />
                        {t("reset") || "Reset"}
                    </Button>
                )}
            </div>

            <div className="space-y-4">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 space-y-4">
                        <LoadingSpinner text={t("loading") || "Loading notifications..."} />
                    </div>
                ) : filteredNotifications.length > 0 ? (
                    filteredNotifications.map((notification) => (
                        <Card
                            key={notification._id}
                            className={`transition-all duration-300 border-l-4 ${notification.is_read
                                ? "bg-card hover:bg-muted/30 border-l-transparent"
                                : "bg-primary/5 hover:bg-primary/10 border-l-primary shadow-sm"
                                }`}
                            onClick={() => !notification.is_read && markAsRead(notification._id)}
                        >
                            <CardContent className="p-4 flex items-start gap-4">
                                <div className={`mt-1 p-2 rounded-full ${notification.is_read ? 'bg-muted text-muted-foreground' : 'bg-primary/10'
                                    }`}>
                                    {getIcon(notification.type)}
                                </div>
                                <div className="flex-1 space-y-1">
                                    <div className="flex items-center justify-between">
                                        <h3 className={`font-semibold text-base ${!notification.is_read ? 'text-primary' : ''}`}>
                                            {language === "ar" ? notification.titleAr : notification.titleEn}
                                        </h3>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] md:text-xs text-muted-foreground whitespace-nowrap">
                                                {formatDate(notification.createdAt)}
                                            </span>
                                            {notification.is_global && (
                                                <Badge variant="outline" className="text-[10px] py-0 h-4 uppercase tracking-tighter opacity-70">
                                                    {t("global") || "Public"}
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                    <p className="text-sm text-muted-foreground leading-relaxed">
                                        {language === "ar" ? notification.messageAr : notification.messageEn}
                                    </p>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-destructive transition-colors"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            deleteNotification(notification._id)
                                        }}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    <Card className="border-dashed">
                        <CardContent className="flex flex-col items-center justify-center py-20 text-muted-foreground space-y-4">
                            <div className="p-4 bg-muted rounded-full">
                                <Bell className="h-8 w-8 opacity-40" />
                            </div>
                            <div className="text-center">
                                <p className="font-medium">{t("noNotifications") || "No notifications found"}</p>
                                <p className="text-sm opacity-70">{t("noNotificationsDesc") || "You're all caught up! Check back later for updates."}</p>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    )
}
