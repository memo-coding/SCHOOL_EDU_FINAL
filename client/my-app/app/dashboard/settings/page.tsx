"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
    User,
    Bell,
    Moon,
    Sun,
    Shield,
    Lock,
    Languages,
    Info,
    AlertTriangle,
    RefreshCw,
    Phone,
    MapPin,
    ShieldAlert,
    Save,
    UserCheck,
    GraduationCap,
    School
} from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import { useTheme } from "@/context/ThemeContext"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import api from "@/lib/axios"
import { toast } from "sonner"

interface PersonalInfo {
    first_name: string;
    last_name: string;
    gender: "male" | "female";
    national_id?: string;
    phones?: { number: string; type: string }[];
    addresses?: {
        address_line: string;
        city: string;
        state: string;
        postal_code: string;
        type: string;
    }[];
    emergency_contact?: {
        name: string;
        relation: string;
        phone: string;
    };
}

interface UserProfile {
    _id: string;
    email: string;
    role: string;
    personal_info: PersonalInfo;
}

interface StudentProfile {
    student_code: string;
    class_id?: {
        class_name: string;
    };
}

interface SchoolSettings {
    weekend_days: number[];
    week_start: number;
}
export default function SettingsPage() {
    const { t, language, setLanguage, dir } = useLanguage()
    const { theme, toggleTheme } = useTheme()
    const router = useRouter()

    const [user, setUser] = useState<UserProfile | null>(null)
    const [student, setStudent] = useState<StudentProfile | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [message, setMessage] = useState({ type: "", text: "" })
    const [passwordData, setPasswordData] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" })
    const [isChangingPassword, setIsChangingPassword] = useState(false)
    const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>({ weekend_days: [0, 6], week_start: 0 })
    const [isLoadingSchool, setIsLoadingSchool] = useState(false)

    useEffect(() => {
        fetchProfile()
    }, [])

    useEffect(() => {
        if (user?.role === 'admin' || user?.role === 'super_admin') {
            fetchSchoolSettings()
        }
    }, [user?.role])

    const fetchSchoolSettings = useCallback(async () => {
        setIsLoadingSchool(true)
        try {
            const [weekendRes, startRes] = await Promise.all([
                api.get("/dashboard/settings/weekend_days"),
                api.get("/dashboard/settings/week_start")
            ])

            const newSettings = { ...schoolSettings }
            if (weekendRes.data.success && weekendRes.data.data?.value) {
                newSettings.weekend_days = weekendRes.data.data.value
            }
            if (startRes.data.success && startRes.data.data?.value !== undefined) {
                newSettings.week_start = startRes.data.data.value
            }
            setSchoolSettings(newSettings)
        } catch (error) {
            console.error("Failed to fetch school settings", error)
        } finally {
            setIsLoadingSchool(false)
        }
    }, [schoolSettings])

    const fetchProfile = useCallback(async () => {
        try {
            const res = await api.get("/auth/me")
            if (res.data.success) {
                setUser(res.data.data.user)
                if (res.data.data.student) setStudent(res.data.data.student)
                localStorage.setItem("user", JSON.stringify(res.data.data.user))
            }
        } catch (error) {
            console.error("Failed to fetch profile", error)
            router.push("/login")
        } finally {
            setIsLoading(false)
        }
    }, [router])

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSaving(true)
        setMessage({ type: "", text: "" })

        try {
            const formData = new FormData(e.target as HTMLFormElement)

            const personal_info = {
                first_name: formData.get("first_name"),
                last_name: formData.get("last_name"),
                gender: formData.get("gender"),
                national_id: formData.get("national_id"),
                phones: [
                    { number: formData.get("phone_main"), type: "mobile" }
                ],
                addresses: [
                    {
                        address_line: formData.get("address_line"),
                        city: formData.get("city"),
                        state: formData.get("state"),
                        postal_code: formData.get("postal_code"),
                        type: "home"
                    }
                ],
                emergency_contact: {
                    name: formData.get("emergency_name"),
                    relation: formData.get("emergency_relation"),
                    phone: formData.get("emergency_phone")
                }
            }

            const res = await api.put("/auth/profile", { personal_info })

            if (res.data.success) {
                setMessage({ type: "success", text: t("successProfileUpdate") })
                setUser(res.data.data.user)
                localStorage.setItem("user", JSON.stringify(res.data.data.user))
                toast.success(t("successProfileUpdate"))
            } else {
                const errorMessage = res.data.errors && res.data.errors.length > 0
                    ? res.data.errors.join(", ")
                    : (res.data.message || t("errorProfileUpdate"))
                setMessage({ type: "error", text: errorMessage })
                toast.error(errorMessage)
            }
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || t("errorProfileUpdate")
            setMessage({ type: "error", text: errorMsg })
            toast.error(errorMsg)
        } finally {
            setIsSaving(false)
        }
    }

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault()
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            const errorMsg = t("passwordsDoNotMatch") || "Passwords do not match"
            setMessage({ type: "error", text: errorMsg })
            toast.error(errorMsg)
            return
        }

        setIsChangingPassword(true)
        setMessage({ type: "", text: "" })

        try {
            const res = await api.put("/auth/password", {
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            })

            if (res.data.success) {
                const successMsg = t("successPasswordChange") || "Password changed successfully"
                setMessage({ type: "success", text: successMsg })
                setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" })
                toast.success(successMsg)
            } else {
                const errorMsg = res.data.errors?.[0] || res.data.message || t("errorPasswordChange") || "Failed to change password"
                setMessage({ type: "error", text: errorMsg })
                toast.error(errorMsg)
            }
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || t("errorPasswordChange") || "Failed to change password"
            setMessage({ type: "error", text: errorMsg })
            toast.error(errorMsg)
        } finally {
            setIsChangingPassword(false)
        }
    }

    const handleSaveSchoolSettings = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSaving(true)
        setMessage({ type: "", text: "" })

        try {
            const [res1, res2] = await Promise.all([
                api.post("/dashboard/settings", { key: "weekend_days", value: schoolSettings.weekend_days }),
                api.post("/dashboard/settings", { key: "week_start", value: schoolSettings.week_start })
            ])

            if (res1.data.success && res2.data.success) {
                setMessage({ type: "success", text: t("successProfileUpdate") })
                toast.success(t("successProfileUpdate"))
            } else {
                const errorMsg = res1.data.errors?.[0] || res2.data.errors?.[0] || t("errorProfileUpdate")
                setMessage({ type: "error", text: errorMsg })
                toast.error(errorMsg)
            }
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || t("errorProfileUpdate")
            setMessage({ type: "error", text: errorMsg })
            toast.error(errorMsg)
        } finally {
            setIsSaving(false)
        }
    }

    const resetSettings = () => {
        if (confirm(t("resetDesc"))) {
            localStorage.removeItem("language")
            localStorage.removeItem("theme")
            window.location.reload()
        }
    }

    if (isLoading) return <div className="p-8 text-center">{t("loading")}</div>

    return (
        <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t("settingsTitle")}</h1>
                    <p className="text-muted-foreground">{t("settingsDesc")}</p>
                </div>
                {student && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full border border-primary/20">
                        <GraduationCap className="h-5 w-5 text-primary" />
                        <span className="text-sm font-semibold text-primary">
                            {student.class_id?.class_name} - {student.student_code}
                        </span>
                    </div>
                )}
            </div>

            <Separator />

            {message.text && (
                <div className={cn(
                    "p-4 rounded-lg flex items-center gap-3",
                    message.type === "success" ? "bg-green-500/10 text-green-500 border border-green-500/20" : "bg-destructive/10 text-destructive border border-destructive/20"
                )}>
                    {message.type === "success" ? <UserCheck className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
                    {message.text}
                </div>
            )}

            <Tabs defaultValue="basic" className="w-full" dir={dir}>
                <TabsList className="grid w-full grid-cols-2 md:grid-cols-6 h-auto gap-2 bg-transparent p-0">
                    <TabsTrigger value="basic" className="border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        <User className="h-4 w-4 me-2" />
                        {t("profileInfo")}
                    </TabsTrigger>
                    <TabsTrigger value="contact" className="border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        <Phone className="h-4 w-4 me-2" />
                        {t("phones")}
                    </TabsTrigger>
                    <TabsTrigger value="emergency" className="border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        <ShieldAlert className="h-4 w-4 me-2" />
                        {t("emergencyContact")}
                    </TabsTrigger>
                    <TabsTrigger value="preferences" className="border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        <Languages className="h-4 w-4 me-2" />
                        {t("appearance")}
                    </TabsTrigger>
                    {(user?.role === 'admin' || user?.role === 'super_admin') && (
                        <TabsTrigger value="school" className="border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                            <School className="h-4 w-4 me-2" />
                            {t("schoolSettings")}
                        </TabsTrigger>
                    )}
                    <TabsTrigger value="security" className="border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        <Shield className="h-4 w-4 me-2" />
                        {t("security")}
                    </TabsTrigger>
                </TabsList>

                <form onSubmit={handleSaveProfile}>
                    <TabsContent value="basic" className="mt-6 space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>{t("publicProfile")}</CardTitle>
                                <CardDescription>{t("publicProfileDesc")}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="first_name">{t("firstName")} <span className="text-destructive">*</span></Label>
                                        <Input id="first_name" name="first_name" defaultValue={user?.personal_info?.first_name} required />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="last_name">{t("lastName")} <span className="text-destructive">*</span></Label>
                                        <Input id="last_name" name="last_name" defaultValue={user?.personal_info?.last_name} required />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email">{t("emailAddress")}</Label>
                                        <Input id="email" value={user?.email} disabled className="bg-muted" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="gender">{t("gender")}</Label>
                                        <select
                                            id="gender"
                                            name="gender"
                                            defaultValue={user?.personal_info?.gender}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value="male">{t("male")}</option>
                                            <option value="female">{t("female")}</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="national_id">{t("nationalId")}</Label>
                                        <Input id="national_id" name="national_id" defaultValue={user?.personal_info?.national_id} />
                                    </div>
                                </div>
                                <div className="flex justify-end pt-4">
                                    <Button type="submit" disabled={isSaving}>
                                        {isSaving ? <RefreshCw className="h-4 w-4 animate-spin me-2" /> : <Save className="h-4 w-4 me-2" />}
                                        {t("saveChanges")}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="contact" className="mt-6 space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>{t("phones")}</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="phone_main">{t("phoneNumber")}</Label>
                                    <Input id="phone_main" name="phone_main" defaultValue={user?.personal_info?.phones?.[0]?.number} placeholder="0123456789" />
                                </div>
                                <Separator className="my-6" />
                                <h3 className="font-semibold flex items-center gap-2">
                                    <MapPin className="h-4 w-4" />
                                    {t("addresses")}
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="col-span-full space-y-2">
                                        <Label htmlFor="address_line">{t("addressLine")}</Label>
                                        <Input id="address_line" name="address_line" defaultValue={user?.personal_info?.addresses?.[0]?.address_line} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="city">{t("city")}</Label>
                                        <Input id="city" name="city" defaultValue={user?.personal_info?.addresses?.[0]?.city} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="state">{t("state")}</Label>
                                        <Input id="state" name="state" defaultValue={user?.personal_info?.addresses?.[0]?.state} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="postal_code">{t("postalCode")}</Label>
                                        <Input id="postal_code" name="postal_code" defaultValue={user?.personal_info?.addresses?.[0]?.postal_code} />
                                    </div>
                                </div>
                                <div className="flex justify-end pt-4">
                                    <Button type="submit" disabled={isSaving}>
                                        <Save className="h-4 w-4 me-2" />
                                        {t("saveChanges")}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="emergency" className="mt-6 space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>{t("emergencyContact")}</CardTitle>
                                <CardDescription>Who should we contact in case of an emergency?</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="emergency_name">{t("contactName")}</Label>
                                        <Input id="emergency_name" name="emergency_name" defaultValue={user?.personal_info?.emergency_contact?.name} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="emergency_relation">{t("relation")}</Label>
                                        <Input id="emergency_relation" name="emergency_relation" defaultValue={user?.personal_info?.emergency_contact?.relation} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="emergency_phone">{t("contactPhone")}</Label>
                                        <Input id="emergency_phone" name="emergency_phone" defaultValue={user?.personal_info?.emergency_contact?.phone} />
                                    </div>
                                </div>
                                <div className="flex justify-end pt-4">
                                    <Button type="submit" disabled={isSaving}>
                                        <Save className="h-4 w-4 me-2" />
                                        {t("saveChanges")}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </form>

                <TabsContent value="preferences" className="mt-6 space-y-6">
                    {/* Language Selection */}
                    <Card>
                        <CardHeader>
                            <CardTitle>{t("language")}</CardTitle>
                            <CardDescription>{t("languageDesc")}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col sm:flex-row gap-4">
                            <Button
                                variant={language === "en" ? "default" : "outline"}
                                onClick={() => setLanguage("en")}
                                className="flex-1"
                            >
                                English
                            </Button>
                            <Button
                                variant={language === "ar" ? "default" : "outline"}
                                onClick={() => setLanguage("ar")}
                                className="flex-1"
                            >
                                العربية
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Theme Toggle */}
                    <Card>
                        <CardHeader>
                            <CardTitle>{t("theme")}</CardTitle>
                            <CardDescription>{t("themeDesc")}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label>{t("darkMode")}</Label>
                                <p className="text-sm text-muted-foreground">{t("darkModeDesc")}</p>
                            </div>
                            <Button variant="outline" size="icon" onClick={toggleTheme} className="h-10 w-10">
                                {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                            </Button>
                        </CardContent>
                    </Card>

                    {/* System Info */}
                    <Card>
                        <CardHeader>
                            <CardTitle>{t("systemInfo")}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">{t("version")}</span>
                                <span className="font-mono">1.2.5-stable</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">{t("buildDate")}</span>
                                <span className="font-mono">2025-12-28</span>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="security" className="mt-6 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t("changePassword") || "Change Password"}</CardTitle>
                            <CardDescription>{t("changePasswordDesc") || "Update your password to keep your account secure"}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleChangePassword} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="currentPassword">{t("currentPassword") || "Current Password"} <span className="text-destructive">*</span></Label>
                                    <Input
                                        id="currentPassword"
                                        type="password"
                                        value={passwordData.currentPassword}
                                        onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="newPassword">{t("newPassword") || "New Password"} <span className="text-destructive">*</span></Label>
                                    <Input
                                        id="newPassword"
                                        type="password"
                                        value={passwordData.newPassword}
                                        onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="confirmPassword">{t("confirmPassword") || "Confirm New Password"} <span className="text-destructive">*</span></Label>
                                    <Input
                                        id="confirmPassword"
                                        type="password"
                                        value={passwordData.confirmPassword}
                                        onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="flex justify-end pt-2">
                                    <Button type="submit" disabled={isChangingPassword}>
                                        {isChangingPassword ? <RefreshCw className="h-4 w-4 animate-spin me-2" /> : <Lock className="h-4 w-4 me-2" />}
                                        {t("updatePassword") || "Update Password"}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    {/* Danger Zone */}
                    <Card className="border-destructive/50">
                        <CardHeader>
                            <CardTitle className="text-destructive flex items-center gap-2">
                                <AlertTriangle className="h-5 w-5" />
                                {t("dangerZone")}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm text-muted-foreground">{t("resetDesc")}</p>
                            <Button variant="destructive" className="flex items-center gap-2" onClick={resetSettings}>
                                <RefreshCw className="h-4 w-4" />
                                {t("resetSettings")}
                            </Button>
                        </CardContent>
                    </Card>
                </TabsContent>

                {(user?.role === 'admin' || user?.role === 'super_admin') && (
                    <TabsContent value="school" className="mt-6 space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>{t("schoolSettings")}</CardTitle>
                                <CardDescription>{t("schoolSettingsDesc")}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>{t("weekendDays")}</Label>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                            {[
                                                { id: 0, label: t("sunday") },
                                                { id: 1, label: t("monday") },
                                                { id: 2, label: t("tuesday") },
                                                { id: 3, label: t("wednesday") },
                                                { id: 4, label: t("thursday") },
                                                { id: 5, label: t("friday") },
                                                { id: 6, label: t("saturday") }
                                            ].map((day) => (
                                                <div key={day.id} className="flex items-center space-x-2">
                                                    <input
                                                        type="checkbox"
                                                        id={`day-${day.id}`}
                                                        checked={schoolSettings.weekend_days.includes(day.id)}
                                                        onChange={(e) => {
                                                            const newDays = e.target.checked
                                                                ? [...schoolSettings.weekend_days, day.id]
                                                                : schoolSettings.weekend_days.filter(d => d !== day.id)
                                                            setSchoolSettings({ ...schoolSettings, weekend_days: newDays })
                                                        }}
                                                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                                    />
                                                    <Label htmlFor={`day-${day.id}`} className="text-sm font-normal cursor-pointer">
                                                        {day.label}
                                                    </Label>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-2 max-w-xs">
                                        <Label htmlFor="week_start">{t("weekStartDay")}</Label>
                                        <select
                                            id="week_start"
                                            value={schoolSettings.week_start}
                                            onChange={(e) => setSchoolSettings({ ...schoolSettings, week_start: parseInt(e.target.value) })}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value={0}>{t("sunday")}</option>
                                            <option value={1}>{t("monday")}</option>
                                            <option value={2}>{t("tuesday")}</option>
                                            <option value={3}>{t("wednesday")}</option>
                                            <option value={4}>{t("thursday")}</option>
                                            <option value={5}>{t("friday")}</option>
                                            <option value={6}>{t("saturday")}</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="flex justify-end pt-4">
                                    <Button onClick={handleSaveSchoolSettings} disabled={isSaving || isLoadingSchool}>
                                        {isSaving ? <RefreshCw className="h-4 w-4 animate-spin me-2" /> : <Save className="h-4 w-4 me-2" />}
                                        {t("saveChanges")}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                )}
            </Tabs>
        </div >
    )
}
