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
    School,
    CheckCircle,
    MessageCircle,
    Camera,
    UploadCloud,
    Trash,
    Plus,
    Tag,
    Globe,
    Banknote,
    Landmark
} from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import { translations } from "@/lib/translations"
import { useTheme } from "@/context/ThemeContext"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import api from "@/lib/axios"
import { toast } from "sonner"
import { LoadingSpinner } from "@/components/shared/LoadingSpinner"
import { useAppDispatch } from "@/store/hooks"
import { updateUser } from "@/store/slices/authSlice"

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
    avatar?: string;
}

interface StudentProfile {
    student_code: string;
    whatsapp_notification_phone?: string;
    class_id?: {
        class_name: string;
    };
}

interface SchoolSettings {
    weekend_days: number[];
    week_start: number;
    absent_deduction_multiplier: number;
    manual_payment_vodafone_cash: string;
    manual_payment_vodafone_cash_name: string;
    manual_payment_instapay: string;
    manual_payment_instapay_name: string;
    manual_payment_bank_name: string;
    manual_payment_bank_account_number: string;
    manual_payment_bank_account_holder: string;
    manual_payment_bank_notes: string;
}
interface OrganizationData {
    _id: string;
    name: string;
    subdomain: string;
    subscription_plan: string;
}

const PLAN_LIMITS: Record<string, { maxStudents: number; maxClasses: number; maxProducts: number; price: string }> = {
    free: { maxStudents: 50, maxClasses: 3, maxProducts: 5, price: "$0" },
    basic: { maxStudents: 300, maxClasses: 15, maxProducts: 30, price: "$29/mo" },
    premium: { maxStudents: 1000, maxClasses: 50, maxProducts: 150, price: "$79/mo" },
    unlimited: { maxStudents: Infinity, maxClasses: Infinity, maxProducts: Infinity, price: "$199/mo" },
};
import { AvatarSelection } from "@/components/dashboard/settings/AvatarSelection"

export default function SettingsPage() {
    const { t, language, setLanguage, dir } = useLanguage()
    const { theme, toggleTheme } = useTheme()
    const router = useRouter()
    const dispatch = useAppDispatch()

    const [user, setUser] = useState<UserProfile | null>(null)
    const [student, setStudent] = useState<StudentProfile | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [message, setMessage] = useState({ type: "", text: "" })
    const [passwordData, setPasswordData] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" })
    const [isChangingPassword, setIsChangingPassword] = useState(false)
    const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>({
        weekend_days: [0, 6],
        week_start: 0,
        absent_deduction_multiplier: 1,
        manual_payment_vodafone_cash: "",
        manual_payment_vodafone_cash_name: "",
        manual_payment_instapay: "",
        manual_payment_instapay_name: "",
        manual_payment_bank_name: "",
        manual_payment_bank_account_number: "",
        manual_payment_bank_account_holder: "",
        manual_payment_bank_notes: ""
    })
    const [maleAvatars, setMaleAvatars] = useState<string[]>([])
    const [femaleAvatars, setFemaleAvatars] = useState<string[]>([])
    const [isLoadingSchool, setIsLoadingSchool] = useState(false)
    const [organization, setOrganization] = useState<OrganizationData | null>(null)
    const [usageCounts, setUsageCounts] = useState({ students: 0, classes: 0, products: 0 })
    const [isLoadingUsage, setIsLoadingUsage] = useState(false)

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
            const results = await Promise.all([
                api.get("/dashboard/settings/weekend_days"),
                api.get("/dashboard/settings/week_start"),
                api.get("/dashboard/settings/absent_deduction_multiplier"),
                api.get("/dashboard/settings/male_avatars"),
                api.get("/dashboard/settings/female_avatars"),
                api.get("/dashboard/settings/manual_payment_vodafone_cash"),
                api.get("/dashboard/settings/manual_payment_vodafone_cash_name"),
                api.get("/dashboard/settings/manual_payment_instapay"),
                api.get("/dashboard/settings/manual_payment_instapay_name"),
                api.get("/dashboard/settings/manual_payment_bank_name"),
                api.get("/dashboard/settings/manual_payment_bank_account_number"),
                api.get("/dashboard/settings/manual_payment_bank_account_holder"),
                api.get("/dashboard/settings/manual_payment_bank_notes"),
                api.get("/organizations/my-organization")
            ])

            const [weekendRes, startRes, multiplierRes, maleRes, femaleRes, vCashRes, vCashNameRes, instaRes, instaNameRes, bankNameRes, bankAccountRes, bankHolderRes, bankNotesRes, orgRes] = results;
            const newSettings = { ...schoolSettings }

            if (weekendRes.data.success && weekendRes.data.data?.value) {
                newSettings.weekend_days = weekendRes.data.data.value
            }
            if (startRes.data.success && startRes.data.data?.value !== undefined) {
                newSettings.week_start = startRes.data.data.value
            }
            if (multiplierRes.data.success && multiplierRes.data.data?.value !== undefined) {
                newSettings.absent_deduction_multiplier = parseFloat(multiplierRes.data.data.value)
            }
            if (vCashRes.data.success && vCashRes.data.data?.value !== undefined) {
                newSettings.manual_payment_vodafone_cash = vCashRes.data.data.value
            }
            if (vCashNameRes.data.success && vCashNameRes.data.data?.value !== undefined) {
                newSettings.manual_payment_vodafone_cash_name = vCashNameRes.data.data.value
            }
            if (instaRes.data.success && instaRes.data.data?.value !== undefined) {
                newSettings.manual_payment_instapay = instaRes.data.data.value
            }
            if (instaNameRes.data.success && instaNameRes.data.data?.value !== undefined) {
                newSettings.manual_payment_instapay_name = instaNameRes.data.data.value
            }
            if (bankNameRes.data.success && bankNameRes.data.data?.value !== undefined) {
                newSettings.manual_payment_bank_name = bankNameRes.data.data.value
            }
            if (bankAccountRes.data.success && bankAccountRes.data.data?.value !== undefined) {
                newSettings.manual_payment_bank_account_number = bankAccountRes.data.data.value
            }
            if (bankHolderRes.data.success && bankHolderRes.data.data?.value !== undefined) {
                newSettings.manual_payment_bank_account_holder = bankHolderRes.data.data.value
            }
            if (bankNotesRes.data.success && bankNotesRes.data.data?.value !== undefined) {
                newSettings.manual_payment_bank_notes = bankNotesRes.data.data.value
            }
            setSchoolSettings(newSettings)

            if (maleRes.data.success && maleRes.data.data?.value) {
                setMaleAvatars(maleRes.data.data.value)
            }
            if (femaleRes.data.success && femaleRes.data.data?.value) {
                setFemaleAvatars(femaleRes.data.data.value)
            }
            if (orgRes.data.success && orgRes.data.data) {
                setOrganization(orgRes.data.data)
            }
            setIsLoadingUsage(true)
            const [studentsRes, classesRes, productsRes] = await Promise.all([
                api.get("/students?page=1&limit=1"),
                api.get("/classes?page=1&limit=1"),
                api.get("/products?page=1&limit=1"),
            ])
            setUsageCounts({
                students: studentsRes.data.pagination?.total_records || 0,
                classes: classesRes.data.pagination?.total_records || 0,
                products: productsRes.data.pagination?.total_records || 0,
            })
        } catch (error) {
            console.error("Failed to fetch school settings", error)
        } finally {
            setIsLoadingSchool(false)
            setIsLoadingUsage(false)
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

    const handleAvatarSelect = async (url: string) => {
        try {
            const res = await api.put("/auth/profile", { avatar: url })
            if (res.data.success) {
                const updatedUser = res.data.data.user
                setUser(updatedUser)
                localStorage.setItem("user", JSON.stringify(updatedUser))
                dispatch(updateUser(updatedUser))
                toast.success("Avatar updated!")
            }
        } catch (error) {
            toast.error("Failed to update avatar")
        }
    }

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        const formData = new FormData()
        formData.append("profile_picture", file)

        setIsSaving(true)
        try {
            const res = await api.put("/auth/profile", formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            })

            if (res.data.success) {
                const updatedUser = res.data.data.user
                setUser(updatedUser)
                localStorage.setItem("user", JSON.stringify(updatedUser))
                dispatch(updateUser(updatedUser))
                toast.success(t("successProfileUpdate") || "Profile picture updated!")
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to upload image")
        } finally {
            setIsSaving(false)
        }
    }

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

            const res = await api.put("/auth/profile", {
                personal_info,
                whatsapp_notification_phone: formData.get("whatsapp_notification_phone")
            })

            if (res.data.success) {
                setMessage({ type: "success", text: t("successProfileUpdate") })
                const updatedUser = res.data.data.user
                setUser(updatedUser)
                localStorage.setItem("user", JSON.stringify(updatedUser))
                dispatch(updateUser(updatedUser))
                toast.success(t("successProfileUpdate"))
            } else {
                toast.error(res.data.message || t("errorProfileUpdate"))
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("errorProfileUpdate"))
        } finally {
            setIsSaving(false)
        }
    }

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault()
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error(t("passwordsDoNotMatch") || "Passwords do not match")
            return
        }

        setIsChangingPassword(true)
        try {
            const res = await api.put("/auth/password", {
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            })

            if (res.data.success) {
                toast.success(t("successPasswordChange") || "Password changed successfully")
                setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" })
            } else {
                toast.error(res.data.message || t("errorPasswordChange"))
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("errorPasswordChange"))
        } finally {
            setIsChangingPassword(false)
        }
    }

    const handleSaveSchoolSettings = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSaving(true)
        try {
            await Promise.all([
                api.post("/dashboard/settings", { key: "weekend_days", value: schoolSettings.weekend_days }),
                api.post("/dashboard/settings", { key: "week_start", value: schoolSettings.week_start }),
                api.post("/dashboard/settings", { key: "absent_deduction_multiplier", value: schoolSettings.absent_deduction_multiplier }),
                api.post("/dashboard/settings", { key: "male_avatars", value: maleAvatars }),
                api.post("/dashboard/settings", { key: "female_avatars", value: femaleAvatars }),
                api.post("/dashboard/settings", { key: "manual_payment_vodafone_cash", value: schoolSettings.manual_payment_vodafone_cash }),
                api.post("/dashboard/settings", { key: "manual_payment_vodafone_cash_name", value: schoolSettings.manual_payment_vodafone_cash_name }),
                api.post("/dashboard/settings", { key: "manual_payment_instapay", value: schoolSettings.manual_payment_instapay }),
                api.post("/dashboard/settings", { key: "manual_payment_instapay_name", value: schoolSettings.manual_payment_instapay_name }),
                api.post("/dashboard/settings", { key: "manual_payment_bank_name", value: schoolSettings.manual_payment_bank_name }),
                api.post("/dashboard/settings", { key: "manual_payment_bank_account_number", value: schoolSettings.manual_payment_bank_account_number }),
                api.post("/dashboard/settings", { key: "manual_payment_bank_account_holder", value: schoolSettings.manual_payment_bank_account_holder }),
                api.post("/dashboard/settings", { key: "manual_payment_bank_notes", value: schoolSettings.manual_payment_bank_notes })
            ])

            if (organization) {
                await api.patch("/organizations/my-organization", {
                    name: organization.name,
                    subdomain: organization.subdomain
                })
            }

            toast.success(t("successProfileUpdate"))
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("errorProfileUpdate"))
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

    const handleAddAvatar = (gender: 'male' | 'female', url: string) => {
        if (!url) return
        if (gender === 'male') setMaleAvatars(prev => [...prev, url])
        else setFemaleAvatars(prev => [...prev, url])
    }

    const handleRemoveAvatar = (gender: 'male' | 'female', index: number) => {
        if (gender === 'male') setMaleAvatars(prev => prev.filter((_, i) => i !== index))
        else setFemaleAvatars(prev => prev.filter((_, i) => i !== index))
    }

    const handleUploadDefaultAvatar = async (gender: 'male' | 'female', e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("profile_picture", file);
        setIsSaving(true);
        try {
            const res = await api.post("/dashboard/settings/upload", formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            if (res.data.success) {
                handleAddAvatar(gender, res.data.data.url);
                toast.success(t("successProfileUpdate") || "Avatar uploaded successfully!");
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to upload avatar");
        } finally {
            setIsSaving(false);
            e.target.value = '';
        }
    };

    if (isLoading) return <div className="flex justify-center p-12"><LoadingSpinner /></div>

    const gender = user?.personal_info?.gender || 'male'
    const roleKey = `${user?.role}${gender.charAt(0).toUpperCase() + gender.slice(1)}` as keyof typeof translations.en
    const welcomeKey = `welcome${gender.charAt(0).toUpperCase() + gender.slice(1)}` as keyof typeof translations.en

    return (
        <div className="container max-w-6xl pt-2 px-4 pb-10 space-y-10">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-br from-primary/10 via-background to-background p-8 rounded-3xl border shadow-sm">
                <div className="flex items-center gap-6">
                    <div className="relative group">
                        <div className="w-24 h-24 rounded-3xl overflow-hidden ring-4 ring-background shadow-xl bg-muted/20">
                            <img
                                src={user?.avatar || (user?.personal_info?.gender === 'female' ? "https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka" : "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix")}
                                alt="Profile"
                                className="w-full h-full object-cover transition-transform group-hover:scale-110"
                            />
                            <label className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                                <input
                                    type="file"
                                    className="hidden"
                                    accept="image/*,.svg"
                                    onChange={handleFileUpload}
                                />
                                <Camera className="w-6 h-6 text-white" />
                            </label>
                        </div>
                        <div className="absolute -bottom-2 -right-2 bg-primary text-primary-foreground p-1.5 rounded-xl shadow-lg border-2 border-background">
                            <UserCheck className="w-4 h-4" />
                        </div>
                    </div>
                    <div>
                        <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
                            {t(welcomeKey)} {user?.personal_info?.first_name}
                        </h1>
                        <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 font-bold px-3">
                                {t(roleKey)}
                            </Badge>
                            <span className="text-muted-foreground text-sm flex items-center gap-1.5">
                                <Info className="w-3.5 h-3.5" />
                                {user?.email}
                            </span>
                        </div>
                    </div>
                </div>
                {student && (
                    <div className="flex items-center gap-3 px-6 py-3 bg-background rounded-2xl border shadow-inner">
                        <GraduationCap className="h-6 w-6 text-primary" />
                        <div className="flex flex-col">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest leading-none mb-1">Student Badge</span>
                            <span className="text-sm font-black text-primary">
                                {student.class_id?.class_name} • {student.student_code}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            <Tabs defaultValue="profile" className="w-full" dir={dir}>
                <div className="flex justify-center mb-10">
                    <TabsList className="h-14 p-1.5 bg-muted/50 rounded-2xl border shadow-sm">
                        <TabsTrigger value="profile" className="px-8 rounded-xl data-[state=active]:shadow-lg"><User className="w-4 h-4 me-2" />{t("profile")}</TabsTrigger>
                        <TabsTrigger value="preferences" className="px-8 rounded-xl data-[state=active]:shadow-lg"><Languages className="w-4 h-4 me-2" />{t("preferences")}</TabsTrigger>
                        <TabsTrigger value="security" className="px-8 rounded-xl data-[state=active]:shadow-lg"><Shield className="w-4 h-4 me-2" />{t("security")}</TabsTrigger>
                        {(user?.role === 'admin' || user?.role === 'super_admin') && (
                            <TabsTrigger value="school" className="px-8 rounded-xl data-[state=active]:shadow-lg"><School className="w-4 h-4 me-2" />{t("school")}</TabsTrigger>
                        )}
                    </TabsList>
                </div>

                <TabsContent value="profile" className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="grid lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-8">
                            <Card className="rounded-2xl border-2 shadow-sm overflow-hidden">
                                <CardHeader className="bg-muted/30 border-b">
                                    <CardTitle className="flex items-center gap-2">
                                        <Info className="w-5 h-5 text-primary" />
                                        {t("profileInfo")}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-8">
                                    <form onSubmit={handleSaveProfile} className="space-y-6">
                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">{t("firstName")}</Label>
                                                <Input name="first_name" defaultValue={user?.personal_info?.first_name} className="h-12 bg-muted/20 border-2 focus:border-primary/50" />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">{t("lastName")}</Label>
                                                <Input name="last_name" defaultValue={user?.personal_info?.last_name} className="h-12 bg-muted/20 border-2 focus:border-primary/50" />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">{t("gender")}</Label>
                                                <select
                                                    name="gender"
                                                    defaultValue={user?.personal_info?.gender}
                                                    className="flex h-12 w-full rounded-md border-2 border-input bg-muted/20 px-3 py-2 text-sm focus:border-primary/50 transition-all outline-none"
                                                >
                                                    <option value="male">{t("male")}</option>
                                                    <option value="female">{t("female")}</option>
                                                </select>
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">{t("nationalId")}</Label>
                                                <Input name="national_id" defaultValue={user?.personal_info?.national_id} className="h-12 bg-muted/20 border-2 focus:border-primary/50" />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">{t("phoneNumber")}</Label>
                                            <div className="relative">
                                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                                <Input name="phone_main" defaultValue={user?.personal_info?.phones?.[0]?.number} className="h-12 pl-10 bg-muted/20 border-2 focus:border-primary/50" />
                                            </div>
                                        </div>
                                        {student && (
                                            <div className="space-y-2 p-4 bg-green-500/5 border border-green-500/20 dark:bg-green-950/10 dark:border-green-900/30 rounded-2xl">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-green-600 dark:text-green-400 flex items-center gap-2">
                                                    <MessageCircle className="w-4 h-4" />
                                                    {t("whatsappNotificationPhone") || "WhatsApp Notification Phone"}
                                                </Label>
                                                <div className="relative mt-2">
                                                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-600" />
                                                    <Input
                                                        name="whatsapp_notification_phone"
                                                        defaultValue={student?.whatsapp_notification_phone}
                                                        className="h-12 pl-10 bg-background border-2 border-green-200 dark:border-green-900/50 focus:border-green-500 text-green-700 dark:text-green-400 font-bold"
                                                        placeholder="+201..."
                                                    />
                                                </div>
                                                <p className="text-[10px] text-muted-foreground mt-2 italic">
                                                    {t("whatsappPhoneDesc") || "This number will be used for automated absence and result alerts."}
                                                </p>
                                            </div>
                                        )}
                                        <div className="space-y-2">
                                            <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">{t("addressLine")}</Label>
                                            <div className="relative">
                                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                                <Input name="address_line" defaultValue={user?.personal_info?.addresses?.[0]?.address_line} className="h-12 pl-10 bg-muted/20 border-2 focus:border-primary/50" />
                                            </div>
                                        </div>
                                        <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 border-dashed">
                                            <h3 className="text-sm font-bold flex items-center gap-2 mb-4 text-primary">
                                                <ShieldAlert className="w-4 h-4" />
                                                {t("emergencyContact")}
                                            </h3>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <Input name="emergency_name" placeholder={t("contactName")} defaultValue={user?.personal_info?.emergency_contact?.name} className="h-10 border-primary/20" />
                                                <Input name="emergency_relation" placeholder={t("relation")} defaultValue={user?.personal_info?.emergency_contact?.relation} className="h-10 border-primary/20" />
                                                <Input name="emergency_phone" placeholder={t("contactPhone")} defaultValue={user?.personal_info?.emergency_contact?.phone} className="h-10 border-primary/20" />
                                            </div>
                                        </div>
                                        <Button type="submit" disabled={isSaving} className="w-full h-12 text-lg font-bold shadow-lg shadow-primary/20 rounded-xl">
                                            {isSaving ? <RefreshCw className="w-5 h-5 animate-spin me-2" /> : <Save className="w-5 h-5 me-2" />}
                                            {t("saveChanges")}
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>
                        </div>
                        <div className="space-y-8">
                            <Card className="rounded-2xl border-2 shadow-sm overflow-hidden">
                                <CardHeader className="bg-muted/30 border-b">
                                    <CardTitle className="text-sm uppercase tracking-widest font-black">{t("chooseAvatar") || "Avatar Selection"}</CardTitle>
                                </CardHeader>
                                <CardContent className="p-6">
                                    <AvatarSelection
                                        gender={gender}
                                        currentAvatar={user?.avatar || (user?.personal_info?.gender === 'female' ? "https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka" : "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix")}
                                        onSelect={handleAvatarSelect}
                                        maleAvatars={maleAvatars}
                                        femaleAvatars={femaleAvatars}
                                    />
                                    <div className="mt-6">
                                        <Separator className="mb-6" />
                                        <div className="space-y-4">
                                            <Label className="text-[10px] uppercase font-bold tracking-[0.2em] text-muted-foreground block text-center">
                                                {t("orUploadCustom") || "OR UPLOAD CUSTOM"}
                                            </Label>
                                            <div className="flex justify-center">
                                                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-2xl cursor-pointer bg-muted/20 hover:bg-muted/30 transition-colors border-primary/20 hover:border-primary/50 group">
                                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                        <UploadCloud className="w-8 h-8 text-primary mb-2 group-hover:scale-110 transition-transform" />
                                                        <p className="text-sm font-bold text-muted-foreground">{t("clickToUpload") || "Click to upload image"}</p>
                                                        <p className="text-xs text-muted-foreground/60 mt-1">PNG, JPG, WEBP, SVG (Max 5MB)</p>
                                                    </div>
                                                    <input type="file" className="hidden" accept="image/*,.svg" onChange={handleFileUpload} />
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </TabsContent>

                <TabsContent value="preferences" className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto space-y-8">
                    <Card className="rounded-2xl border-2 shadow-sm overflow-hidden">
                        <CardHeader className="bg-muted/30 border-b">
                            <CardTitle className="flex items-center gap-2">
                                <Languages className="w-5 h-5 text-primary" />
                                {t("language")}
                            </CardTitle>
                            <CardDescription>{t("languageDesc")}</CardDescription>
                        </CardHeader>
                        <CardContent className="p-8 grid grid-cols-2 gap-4">
                            <Button
                                variant={language === "en" ? "default" : "outline"}
                                onClick={() => setLanguage("en")}
                                className={cn("h-16 text-lg font-bold rounded-xl border-2 transition-all", language === 'en' && "shadow-xl")}
                            >
                                English
                            </Button>
                            <Button
                                variant={language === "ar" ? "default" : "outline"}
                                onClick={() => setLanguage("ar")}
                                className={cn("h-16 text-lg font-bold rounded-xl border-2 transition-all", language === 'ar' && "shadow-xl")}
                            >
                                العربية
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl border-2 shadow-sm overflow-hidden">
                        <CardHeader className="bg-muted/30 border-b">
                            <CardTitle className="flex items-center gap-2">
                                <Sun className="w-5 h-5 text-primary" />
                                {t("theme")}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 flex items-center justify-between">
                            <div className="space-y-1">
                                <Label className="text-lg font-bold">{t("darkMode")}</Label>
                                <p className="text-sm text-muted-foreground">{t("darkModeDesc")}</p>
                            </div>
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={toggleTheme}
                                className="h-16 w-16 rounded-2xl border-4 bg-muted/50 hover:bg-muted transition-colors"
                            >
                                {theme === "dark" ? <Sun className="h-8 w-8 text-yellow-500" /> : <Moon className="h-8 w-8 text-blue-500" />}
                            </Button>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="security" className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto space-y-8">
                    <Card className="rounded-2xl border-2 shadow-sm overflow-hidden">
                        <CardHeader className="bg-muted/30 border-b">
                            <CardTitle className="flex items-center gap-2">
                                <Lock className="w-5 h-5 text-primary" />
                                {t("changePassword")}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8">
                            <form onSubmit={handleChangePassword} className="space-y-6">
                                <div className="space-y-2">
                                    <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">{t("currentPassword")}</Label>
                                    <Input
                                        type="password"
                                        value={passwordData.currentPassword}
                                        onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                        className="h-12 bg-muted/20 border-2"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">{t("newPassword")}</Label>
                                        <Input
                                            type="password"
                                            value={passwordData.newPassword}
                                            onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                            className="h-12 bg-muted/20 border-2"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">{t("confirmPassword")}</Label>
                                        <Input
                                            type="password"
                                            value={passwordData.confirmPassword}
                                            onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                            className="h-12 bg-muted/20 border-2"
                                        />
                                    </div>
                                </div>
                                <Button type="submit" disabled={isChangingPassword} className="w-full h-12 font-bold rounded-xl shadow-lg shadow-primary/20">
                                    {isChangingPassword ? <RefreshCw className="w-5 h-5 animate-spin me-2" /> : <Shield className="w-5 h-5 me-2" />}
                                    {t("updatePassword")}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <Card className="border-2 border-destructive/20 bg-destructive/5 rounded-2xl shadow-sm overflow-hidden mt-12">
                        <CardHeader>
                            <CardTitle className="text-destructive flex items-center gap-2">
                                <AlertTriangle className="h-6 w-6" />
                                {t("dangerZone")}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 pt-0 flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="space-y-1">
                                <p className="font-bold text-destructive">{t("resetSettings")}</p>
                                <p className="text-sm text-destructive/70">{t("resetDesc")}</p>
                            </div>
                            <Button variant="destructive" size="lg" className="rounded-xl font-bold px-8 shadow-lg shadow-destructive/20" onClick={resetSettings}>
                                <RefreshCw className="h-5 w-5 me-2" />
                                {t("resetAll")}
                            </Button>
                        </CardContent>
                    </Card>
                </TabsContent>

                {(user?.role === 'admin' || user?.role === 'super_admin') && (
                    <TabsContent value="school" className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto space-y-8">
                        <Card className="rounded-2xl border-2 shadow-sm overflow-hidden">
                            <CardHeader className="bg-muted/30 border-b">
                                <CardTitle className="flex items-center gap-2">
                                    <School className="w-5 h-5 text-primary" />
                                    {t("schoolSettings")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8">
                                <div className="space-y-8">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 bg-primary/5 rounded-3xl border border-primary/20">
                                        <div className="space-y-4">
                                            <Label className="text-sm font-black uppercase tracking-widest text-primary flex items-center gap-2">
                                                <Tag className="w-4 h-4" />
                                                {language === 'ar' ? "اسم المنظمة" : "Organization Name"}
                                            </Label>
                                            <Input
                                                value={organization?.name || ""}
                                                onChange={(e) => setOrganization(prev => prev ? { ...prev, name: e.target.value } : null)}
                                                placeholder="School Name"
                                                className="h-14 text-lg font-bold bg-white border-2 focus:border-primary"
                                            />
                                        </div>
                                        <div className="space-y-4">
                                            <Label className="text-sm font-black uppercase tracking-widest text-primary flex items-center gap-2">
                                                <Globe className="w-4 h-4" />
                                                {language === 'ar' ? "النطاق الفرعي" : "Subdomain"}
                                            </Label>
                                            <div className="relative">
                                                <Input
                                                    value={organization?.subdomain || ""}
                                                    onChange={(e) => setOrganization(prev => prev ? { ...prev, subdomain: e.target.value } : null)}
                                                    placeholder="school-subdomain"
                                                    className="h-14 text-lg font-bold bg-white border-2 focus:border-primary pr-32"
                                                />
                                            </div>
                                            <p className="text-[10px] text-muted-foreground italic">
                                                {language === 'ar' ? "سيتم الوصول إلى مدرستك عبر هذا المسار" : "Your school will be accessible via this path."}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <Label className="text-sm font-black uppercase tracking-widest text-muted-foreground">{t("weekendDays")}</Label>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            {[
                                                { id: 0, label: t("sunday") },
                                                { id: 1, label: t("monday") },
                                                { id: 2, label: t("tuesday") },
                                                { id: 3, label: t("wednesday") },
                                                { id: 4, label: t("thursday") },
                                                { id: 5, label: t("friday") },
                                                { id: 6, label: t("saturday") }
                                            ].map((day) => (
                                                <div key={day.id} className={cn(
                                                    "flex items-center justify-between p-4 rounded-xl border-2 transition-all cursor-pointer",
                                                    schoolSettings.weekend_days.includes(day.id) ? "border-primary bg-primary/5" : "border-muted-foreground/10 hover:border-primary/30"
                                                )} onClick={() => {
                                                    const newDays = schoolSettings.weekend_days.includes(day.id)
                                                        ? schoolSettings.weekend_days.filter(d => d !== day.id)
                                                        : [...schoolSettings.weekend_days, day.id]
                                                    setSchoolSettings({ ...schoolSettings, weekend_days: newDays })
                                                }}>
                                                    <span className="font-bold">{day.label}</span>
                                                    <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center", schoolSettings.weekend_days.includes(day.id) ? "border-primary bg-primary" : "border-muted-foreground")}>
                                                        {schoolSettings.weekend_days.includes(day.id) && <CheckCircle className="w-3 h-3 text-white" />}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-4 max-w-sm">
                                        <Label className="text-sm font-black uppercase tracking-widest text-muted-foreground">{t("weekStartDay")}</Label>
                                        <select
                                            value={schoolSettings.week_start}
                                            onChange={(e) => setSchoolSettings({ ...schoolSettings, week_start: parseInt(e.target.value) })}
                                            className="flex h-12 w-full rounded-md border-2 border-input bg-muted/20 px-3 py-2 text-lg font-bold outline-none focus:border-primary"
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

                                    <div className="space-y-4 max-w-sm">
                                        <Label className="text-sm font-black uppercase tracking-widest text-muted-foreground">{t("absentDeductionMultiplier")}</Label>
                                        <Input
                                            type="number"
                                            step="0.5"
                                            min="0"
                                            value={schoolSettings.absent_deduction_multiplier}
                                            onChange={(e) => setSchoolSettings({ ...schoolSettings, absent_deduction_multiplier: parseFloat(e.target.value) || 0 })}
                                            className="flex h-12 w-full rounded-md border-2 border-input bg-muted/20 px-3 py-2 text-lg font-bold outline-none focus:border-primary"
                                        />
                                        <p className="text-[10px] text-muted-foreground mt-1">
                                            {language === 'ar' ? "مثال: 1 = خصم يوم واحد عن كل غياب. 2 = خصم يومين عن كل غياب." : "Example: 1 = Deduct 1 day per absence. 2 = Deduct 2 days per absence."}
                                        </p>
                                    </div>

                                    <div className="space-y-6 pt-6 border-t">
                                        <h3 className="text-lg font-bold flex items-center gap-2">
                                            <Banknote className="w-5 h-5 text-primary" />
                                            {language === 'ar' ? "معلومات الدفع اليدوي" : "Manual Payment Information"}
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">
                                                    {language === 'ar' ? "رقم فودافون كاش" : "Vodafone Cash Number"}
                                                </Label>
                                                <div className="relative">
                                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-bold">#</span>
                                                    <Input
                                                        value={schoolSettings.manual_payment_vodafone_cash}
                                                        onChange={(e) => setSchoolSettings({ ...schoolSettings, manual_payment_vodafone_cash: e.target.value })}
                                                        placeholder="010 1234 5678"
                                                        className="h-12 pl-10 bg-muted/20 border-2 focus:border-primary/50 font-mono"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">
                                                    {language === 'ar' ? "الاسم المسجل بيه رقم فودافون كاش" : "Vodafone Cash Account Holder Name"}
                                                </Label>
                                                <Input
                                                    value={schoolSettings.manual_payment_vodafone_cash_name}
                                                    onChange={(e) => setSchoolSettings({ ...schoolSettings, manual_payment_vodafone_cash_name: e.target.value })}
                                                    placeholder="Ahmed Ali / أحمد علي"
                                                    className="h-12 bg-muted/20 border-2 focus:border-primary/50"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">
                                                    {language === 'ar' ? "يوزر نيم انستا باي" : "InstaPay Username"}
                                                </Label>
                                                <div className="relative">
                                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-bold">@</span>
                                                    <Input
                                                        value={schoolSettings.manual_payment_instapay}
                                                        onChange={(e) => setSchoolSettings({ ...schoolSettings, manual_payment_instapay: e.target.value })}
                                                        placeholder="username@instapay"
                                                        className="h-12 pl-10 bg-muted/20 border-2 focus:border-primary/50 font-mono"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">
                                                    {language === 'ar' ? "الاسم المسجل بيه حساب انستا باي" : "InstaPay Account Holder Name"}
                                                </Label>
                                                <Input
                                                    value={schoolSettings.manual_payment_instapay_name}
                                                    onChange={(e) => setSchoolSettings({ ...schoolSettings, manual_payment_instapay_name: e.target.value })}
                                                    placeholder="School Name / اسم المدرسة"
                                                    className="h-12 bg-muted/20 border-2 focus:border-primary/50"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-6 pt-6 border-t">
                                        <h3 className="text-lg font-bold flex items-center gap-2">
                                            <Landmark className="w-5 h-5 text-primary" />
                                            {language === 'ar' ? "التحويل البنكي" : "Bank Transfer"}
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">
                                                    {language === 'ar' ? "اسم البنك" : "Bank Name"}
                                                </Label>
                                                <Input
                                                    value={schoolSettings.manual_payment_bank_name}
                                                    onChange={(e) => setSchoolSettings({ ...schoolSettings, manual_payment_bank_name: e.target.value })}
                                                    placeholder="Banque Misr / بنك مصر"
                                                    className="h-12 bg-muted/20 border-2 focus:border-primary/50"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">
                                                    {language === 'ar' ? "رقم الحساب / IBAN" : "Account Number / IBAN"}
                                                </Label>
                                                <Input
                                                    value={schoolSettings.manual_payment_bank_account_number}
                                                    onChange={(e) => setSchoolSettings({ ...schoolSettings, manual_payment_bank_account_number: e.target.value })}
                                                    placeholder="EGXXXXXXXXXXXX / 00123456789"
                                                    className="h-12 bg-muted/20 border-2 focus:border-primary/50 font-mono"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">
                                                    {language === 'ar' ? "صاحب الحساب" : "Account Holder Name"}
                                                </Label>
                                                <Input
                                                    value={schoolSettings.manual_payment_bank_account_holder}
                                                    onChange={(e) => setSchoolSettings({ ...schoolSettings, manual_payment_bank_account_holder: e.target.value })}
                                                    placeholder="School Name / اسم المؤسسة"
                                                    className="h-12 bg-muted/20 border-2 focus:border-primary/50"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs uppercase font-bold tracking-widest text-muted-foreground">
                                                    {language === 'ar' ? "ملاحظات التحويل" : "Transfer Notes"}
                                                </Label>
                                                <Input
                                                    value={schoolSettings.manual_payment_bank_notes}
                                                    onChange={(e) => setSchoolSettings({ ...schoolSettings, manual_payment_bank_notes: e.target.value })}
                                                    placeholder={language === 'ar' ? "يرجى كتابة اسم الطالب في التحويل" : "Please write the student name in the transfer"}
                                                    className="h-12 bg-muted/20 border-2 focus:border-primary/50"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {user?.role === 'super_admin' && (
                                        <div className="space-y-8 border-t pt-8">
                                            <div className="space-y-4">
                                                <Label className="text-sm font-black uppercase tracking-widest text-muted-foreground">
                                                    {t("manageDefaultAvatars") || "Manage Default Avatars"}
                                                </Label>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    {/* Male Avatars */}
                                                    <div className="space-y-4">
                                                        <h4 className="font-bold text-sm text-primary flex items-center gap-2">
                                                            {t("maleAvatars") || "Male Avatars"}
                                                        </h4>
                                                        <div className="space-y-2">
                                                            {maleAvatars.map((url, idx) => (
                                                                <div key={idx} className="flex gap-2">
                                                                    <Input value={url} readOnly className="h-9 text-xs bg-muted/10" />
                                                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => handleRemoveAvatar('male', idx)}>
                                                                        <Trash className="w-4 h-4" />
                                                                    </Button>
                                                                </div>
                                                            ))}
                                                            <div className="flex gap-2">
                                                                <Input id="new-male-avatar" placeholder="Avatar URL (Dicebear, etc.)" className="h-9 text-xs" />
                                                                <label className="cursor-pointer shrink-0">
                                                                    <input type="file" className="hidden" accept="image/*,.svg" onChange={(e) => handleUploadDefaultAvatar('male', e)} />
                                                                    <div className="flex items-center justify-center h-9 w-9 rounded-md border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary transition-colors">
                                                                        <UploadCloud className="w-4 h-4" />
                                                                    </div>
                                                                </label>
                                                                <Button size="sm" onClick={() => {
                                                                    const input = document.getElementById('new-male-avatar') as HTMLInputElement
                                                                    handleAddAvatar('male', input.value)
                                                                    input.value = ''
                                                                }}>
                                                                    <Plus className="w-4 h-4" />
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Female Avatars */}
                                                    <div className="space-y-4">
                                                        <h4 className="font-bold text-sm text-primary flex items-center gap-2">
                                                            {t("femaleAvatars") || "Female Avatars"}
                                                        </h4>
                                                        <div className="space-y-2">
                                                            {femaleAvatars.map((url, idx) => (
                                                                <div key={idx} className="flex gap-2">
                                                                    <Input value={url} readOnly className="h-9 text-xs bg-muted/10" />
                                                                    <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => handleRemoveAvatar('female', idx)}>
                                                                        <Trash className="w-4 h-4" />
                                                                    </Button>
                                                                </div>
                                                            ))}
                                                            <div className="flex gap-2">
                                                                <Input id="new-female-avatar" placeholder="Avatar URL (Dicebear, etc.)" className="h-9 text-xs" />
                                                                <label className="cursor-pointer shrink-0">
                                                                    <input type="file" className="hidden" accept="image/*,.svg" onChange={(e) => handleUploadDefaultAvatar('female', e)} />
                                                                    <div className="flex items-center justify-center h-9 w-9 rounded-md border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary transition-colors">
                                                                        <UploadCloud className="w-4 h-4" />
                                                                    </div>
                                                                </label>
                                                                <Button size="sm" onClick={() => {
                                                                    const input = document.getElementById('new-female-avatar') as HTMLInputElement
                                                                    handleAddAvatar('female', input.value)
                                                                    input.value = ''
                                                                }}>
                                                                    <Plus className="w-4 h-4" />
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Subscription Plan Card */}
                                    <div className="rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background p-6 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-lg font-bold flex items-center gap-2">
                                                <Shield className="w-5 h-5 text-primary" />
                                                {t("subscription")}
                                            </h3>
                                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20 uppercase tracking-wider">
                                                {organization?.subscription_plan === 'unlimited' ? t("planUnlimited") :
                                                 organization?.subscription_plan === 'premium' ? t("planPremium") :
                                                 organization?.subscription_plan === 'basic' ? t("planBasic") :
                                                 t("planFree")}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {[{
                                                label: t("studentsUsed"),
                                                used: usageCounts.students,
                                                max: organization ? PLAN_LIMITS[organization.subscription_plan]?.maxStudents : 0,
                                            }, {
                                                label: t("classesUsed"),
                                                used: usageCounts.classes,
                                                max: organization ? PLAN_LIMITS[organization.subscription_plan]?.maxClasses : 0,
                                            }, {
                                                label: t("productsUsed"),
                                                used: usageCounts.products,
                                                max: organization ? PLAN_LIMITS[organization.subscription_plan]?.maxProducts : 0,
                                            }].map((item) => {
                                                const isUnlimited = item.max === Infinity
                                                const percentage = isUnlimited ? 0 : item.max > 0 ? Math.min((item.used / item.max) * 100, 100) : 0
                                                const isOverLimit = percentage >= 100
                                                return (
                                                    <div key={item.label} className="rounded-xl border-2 bg-background p-4 space-y-2">
                                                        <div className="flex items-center justify-between text-sm">
                                                            <span className="font-bold text-muted-foreground">{item.label}</span>
                                                            <span className={`font-black ${isOverLimit ? 'text-destructive' : 'text-foreground'}`}>
                                                                {item.used}{isUnlimited ? '' : ` / ${item.max}`}
                                                            </span>
                                                        </div>
                                                        {!isUnlimited && (
                                                            <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                                                                <div
                                                                    className={`h-full rounded-full transition-all duration-500 ${isOverLimit ? 'bg-destructive' : percentage > 80 ? 'bg-amber-500' : 'bg-primary'}`}
                                                                    style={{ width: `${percentage}%` }}
                                                                />
                                                            </div>
                                                        )}
                                                        {isUnlimited && (
                                                            <p className="text-xs text-muted-foreground font-medium">{t("planUnlimited")}</p>
                                                        )}
                                                    </div>
                                                )
                                            })}
                                        </div>
                                        {organization?.subscription_plan !== 'unlimited' && (
                                            <div className="pt-2">
                                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                    <Info className="w-3 h-3 shrink-0" />
                                                    {t("contactForUpgrade")}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    <Button onClick={handleSaveSchoolSettings} disabled={isSaving || isLoadingSchool} className="w-full h-14 text-lg font-black shadow-xl rounded-2xl">
                                        {isSaving ? <RefreshCw className="w-5 h-5 animate-spin me-2" /> : <Save className="w-5 h-5 me-2" />}
                                        {t("saveChanges")}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                )}
            </Tabs>
        </div>
    )
}

function Badge({ children, className, variant = "default" }: { children: React.ReactNode, className?: string, variant?: "default" | "secondary" | "destructive" | "outline" }) {
    return (
        <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border", className)}>
            {children}
        </span>
    )
}
