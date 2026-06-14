"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StatCard } from "@/components/dashboard/StatCard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LoadingSpinner, FilterMenu } from "@/components/shared"
import { useAppSelector, useAppDispatch } from "@/store/hooks"
import { logout } from "@/store/slices/authSlice"
import api from "@/lib/axios"
import { toast } from "sonner"
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from "@/components/ui/dialog"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select"
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import {
    Users, School, CreditCard, Plus, Building2, ShieldCheck,
    Trash2, RotateCcw, DollarSign, CheckCircle2, XCircle,
    AlertTriangle, Search, RefreshCw, Wallet, Ban, Eye,
    MoreHorizontal, LayoutDashboard, ArrowUpRight, TrendingUp, Copy, Check, Smartphone, Download,
    MessageSquare, Send, ChevronLeft, Palette, FileText, BarChart2, Pin, Activity, MapPin, Map, PlusCircle, LogOut, UserCircle
} from "lucide-react"
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { OwnerChatArea } from "@/components/chat"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid } from "recharts"

const PLAN_LABELS = { free: "Free", basic: "Basic", premium: "Premium", unlimited: "Unlimited" }

const EGYPT_GOVERNORATES = [
    "Alexandria", "Aswan", "Asyut", "Beheira", "Beni Suef", "Cairo", "Dakahlia", "Damietta",
    "Faiyum", "Gharbia", "Giza", "Ismailia", "Kafr El Sheikh", "Luxor", "Matrouh", "Minya",
    "Monufia", "New Valley", "North Sinai", "Port Said", "Qalyubia", "Qena", "Red Sea",
    "Sharqia", "Sohag", "South Sinai", "Suez"
]

const EGYPT_CITIES_BY_GOV: Record<string, string[]> = {
    "Alexandria": ["Alexandria", "Borg El Arab", "Abu Qir"],
    "Cairo": ["Cairo", "Nasr City", "Maadi", "Heliopolis", "October", "New Cairo", "Shorouk", "Badr", "Obour"],
    "Giza": ["Giza", "6th of October", "Sheikh Zayed", "Dokki", "Mohandessin", "Haram", "Faisal"],
    "Sharqia": ["Zagazig", "10th of Ramadan", "Belbeis", "Abu Hammad", "Minya El Qamh"],
    "Dakahlia": ["Mansoura", "Mit Ghamr", "Dikirnis", "Talkha"],
    "Gharbia": ["Tanta", "El Mahalla El Kubra", "Kafr El Zayat"],
    "Qalyubia": ["Benha", "Shubra El Kheima", "Qalyub", "Khanka", "Tukh"],
    "Beheira": ["Damanhur", "Kafr El Dawwar", "Rashid", "Edko", "Abu El Matamir"],
    "Monufia": ["Shibin El Kom", "Menouf", "Ashmoun", "Bagour"],
    "Ismailia": ["Ismailia", "Fayed", "Qantara"],
    "Port Said": ["Port Said", "Port Fouad"],
    "Suez": ["Suez", "Ain Sokhna"],
    "Aswan": ["Aswan", "Edfu", "Kom Ombo", "Daraw"],
    "Asyut": ["Asyut", "Abnub", "Abu Tig", "El Quseyya", "Manfalut"],
    "Beni Suef": ["Beni Suef", "El Fashn", "Beba", "Wasta"],
    "Faiyum": ["Faiyum", "Senoures", "Tamiya", "Itsa"],
    "Luxor": ["Luxor", "Armant", "Esna"],
    "Minya": ["Minya", "Maghagha", "Mallawi", "Abu Qurqas", "Samalut"],
    "Qena": ["Qena", "Nag Hammadi", "Dishna", "Qus"],
    "Sohag": ["Sohag", "Akhmin", "Girga", "Tahta", "Dar El Salam"],
    "Damietta": ["Damietta", "Ras El Bar", "Faraskour", "Kafr Saad"],
    "Kafr El Sheikh": ["Kafr El Sheikh", "Desouk", "Biyala", "Metoubas"],
    "Matrouh": ["Mersa Matruh", "Siwa", "El Alamein"],
    "Red Sea": ["Hurghada", "Safaga", "Quseir", "Marsa Alam"],
    "South Sinai": ["Sharm El Sheikh", "Dahab", "Nuweiba", "Saint Catherine", "Taba"],
    "North Sinai": ["Arish", "Sheikh Zuweid", "Rafah"],
    "New Valley": ["Kharga", "Dakhla", "Farafra", "Baris"],
}

function BroadcastDialog({ open, onOpenChange, organizations = [] }: { open: boolean; onOpenChange: (v: boolean) => void; organizations?: any[] }) {
    const [form, setForm] = useState({ titleEn: "", titleAr: "", messageEn: "", messageAr: "", type: "info", org_id: "all" });
    const [sending, setSending] = useState(false);

    const handleSend = async () => {
        setSending(true);
        try {
            await api.post("/notifications/system", form);
            onOpenChange(false);
            setForm({ titleEn: "", titleAr: "", messageEn: "", messageAr: "", type: "info", org_id: "all" });
            toast.success("Announcement sent successfully");
        } catch (err: any) {
            console.error(err);
            toast.error(err.response?.data?.message || "Failed to send announcement");
        } finally {
            setSending(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:rounded-3xl border-0 shadow-2xl">
                <form onSubmit={(e) => { e.preventDefault(); handleSend(); }}>
                    <DialogHeader>
                        <DialogTitle className="text-xl">Send Announcement</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Target</label>
                            <Select value={form.org_id} onValueChange={v => setForm({...form, org_id: v})}>
                                <SelectTrigger className="rounded-xl"><SelectValue/></SelectTrigger>
                                <SelectContent className="rounded-xl max-h-[200px]">
                                    <SelectItem value="all" className="rounded-lg font-bold">All Organizations</SelectItem>
                                    {organizations.map(org => (
                                        <SelectItem key={org._id} value={org._id} className="rounded-lg">{org.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Title</label>
                            <div className="grid grid-cols-2 gap-2">
                                <Input required className="rounded-xl" placeholder="English Title" value={form.titleEn} onChange={e => setForm({...form, titleEn: e.target.value})} />
                                <Input required className="rounded-xl" placeholder="Arabic Title" value={form.titleAr} onChange={e => setForm({...form, titleAr: e.target.value})} />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Message</label>
                            <div className="grid grid-cols-2 gap-2">
                                <Input required className="rounded-xl" placeholder="English Message" value={form.messageEn} onChange={e => setForm({...form, messageEn: e.target.value})} />
                                <Input required className="rounded-xl" placeholder="Arabic Message" value={form.messageAr} onChange={e => setForm({...form, messageAr: e.target.value})} />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Type</label>
                            <Select value={form.type} onValueChange={v => setForm({...form, type: v})}>
                                <SelectTrigger className="rounded-xl"><SelectValue/></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="info" className="rounded-lg">Info</SelectItem>
                                    <SelectItem value="success" className="rounded-lg">Success</SelectItem>
                                    <SelectItem value="warning" className="rounded-lg">Warning</SelectItem>
                                    <SelectItem value="error" className="rounded-lg">Error</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="ghost" className="rounded-xl" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" className="rounded-xl bg-primary hover:bg-primary/90" disabled={sending}>{sending ? "Sending..." : "Send Announcement"}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function ConfirmDeleteDialog({ org, open, onOpenChange, onConfirm }: { org: any; open: boolean; onOpenChange: (v: boolean) => void; onConfirm: (id: string) => Promise<void> }) {
    const [confirmName, setConfirmName] = useState("")
    const [deleting, setDeleting] = useState(false)

    const handleConfirm = async () => {
        if (confirmName !== org?.name) return
        setDeleting(true)
        try {
            await onConfirm(org._id)
            onOpenChange(false)
            setConfirmName("")
        } finally {
            setDeleting(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setConfirmName("") }}>
            <DialogContent className="sm:rounded-3xl border-0 shadow-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-red-500 text-xl">
                        <AlertTriangle className="h-6 w-6" /> Delete Organization
                    </DialogTitle>
                    <DialogDescription className="text-base pt-2">
                        This action cannot be undone. Type <strong className="text-foreground">{org?.name}</strong> to confirm deletion.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="p-4 bg-red-50 dark:bg-red-950/30 rounded-2xl border border-red-100 dark:border-red-900/50 text-sm">
                        <p className="flex justify-between py-1"><span className="text-red-600/80">Organization:</span> <span className="font-semibold">{org?.name}</span></p>
                        <p className="flex justify-between py-1"><span className="text-red-600/80">Slug:</span> <span className="font-semibold">/{org?.slug}</span></p>
                        <p className="flex justify-between py-1"><span className="text-red-600/80">Status:</span> <span className="font-semibold">{org?.status}</span></p>
                    </div>
                    <Input
                        className="rounded-xl border-red-200 focus-visible:ring-red-500"
                        placeholder={`Type "${org?.name}" to confirm`}
                        value={confirmName}
                        onChange={(e) => setConfirmName(e.target.value)}
                    />
                </div>
                <DialogFooter className="gap-2">
                    <Button variant="outline" className="rounded-xl" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button
                        variant="destructive"
                        className="rounded-xl shadow-lg shadow-red-500/20"
                        disabled={confirmName !== org?.name || deleting}
                        onClick={handleConfirm}
                    >
                        {deleting ? "Deleting..." : "Delete Organization"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

function AddOrgDialog({ open, onOpenChange, plans, onOrgCreated }: { open: boolean; onOpenChange: (v: boolean) => void; plans: any[]; onOrgCreated: (org: any) => void }) {
    const [form, setForm] = useState({ name: "", plan_id: "", admin_username: "", admin_email: "", admin_password: "", admin_first_name: "", admin_last_name: "", governorate: "", city: "" })
    const [creating, setCreating] = useState(false)

    const handleCreate = async () => {
        if (!form.name || !form.admin_username || !form.admin_email || !form.admin_password) return
        if (form.admin_password.length < 6) return
        setCreating(true)
        try {
            const plan = plans.find(p => p._id === form.plan_id)
            const res = await api.post("/organizations", {
                name: form.name,
                subscription_plan: plan?.name || "free",
                admin_username: form.admin_username,
                admin_email: form.admin_email,
                admin_password: form.admin_password,
                admin_first_name: form.admin_first_name,
                admin_last_name: form.admin_last_name,
                governorate: form.governorate || undefined,
                city: form.city || undefined
            })
                if (res.data.success) {
                    if (form.plan_id && plan && plan.name !== "free") {
                        await api.post("/subscriptions", {
                            organization_id: res.data.data.organization._id,
                            plan_id: form.plan_id,
                            payment_method: "cash"
                        })
                    }
                    onOrgCreated(res.data.data.organization)
                    onOpenChange(false)
                    setForm({ name: "", plan_id: "", admin_username: "", admin_email: "", admin_password: "", admin_first_name: "", admin_last_name: "", governorate: "", city: "" })
                    toast.success(`Organization "${res.data.data.organization.name}" created successfully`)
                }
            } catch (err: any) {
                console.error(err)
                toast.error(err.response?.data?.message || "Failed to create organization")
        } finally {
            setCreating(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v: boolean) => { onOpenChange(v); if (!v) setForm({ name: "", plan_id: "", admin_username: "", admin_email: "", admin_password: "", admin_first_name: "", admin_last_name: "", governorate: "", city: "" }) }}>
            <DialogContent className="max-w-2xl sm:rounded-3xl border-0 shadow-2xl p-0 overflow-hidden">
                <form onSubmit={(e) => { e.preventDefault(); handleCreate(); }}>
                <div className="bg-gradient-to-r from-primary/10 to-transparent p-6 border-b">
                    <DialogTitle className="flex items-center gap-2 text-2xl">
                        <div className="p-2 bg-primary/20 rounded-xl text-primary"><Building2 className="h-6 w-6" /></div>
                        New Organization
                    </DialogTitle>
                    <DialogDescription className="mt-2 text-base">
                        Create a new school platform and assign its super admin.
                    </DialogDescription>
                </div>
                <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto no-scrollbar">
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-primary uppercase tracking-wider flex items-center gap-2"><School className="h-4 w-4" /> Organization Details</h4>
                            <div className="space-y-3">
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground mb-1 block">Organization Name *</label>
                                    <Input required className="rounded-xl bg-muted/50 border-transparent focus-visible:bg-transparent" placeholder="e.g. International School" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground mb-1 block">Subscription Plan</label>
                                    <Select value={form.plan_id} onValueChange={(v) => setForm({ ...form, plan_id: v })}>
                                        <SelectTrigger className="rounded-xl bg-muted/50 border-transparent focus:bg-transparent"><SelectValue placeholder="Free (default)" /></SelectTrigger>
                                        <SelectContent className="rounded-xl">
                                            {plans.map((p) => (
                                                <SelectItem key={p._id} value={p._id} className="rounded-lg cursor-pointer">
                                                    {p.label} - ${p.price}/{p.duration_days}d
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground mb-1 block">Governorate</label>
                                    <Select value={form.governorate} onValueChange={(v) => setForm({ ...form, governorate: v, city: '' })}>
                                        <SelectTrigger className="rounded-xl bg-muted/50 border-transparent focus:bg-transparent"><SelectValue placeholder="Select governorate" /></SelectTrigger>
                                        <SelectContent className="rounded-xl max-h-[200px]">
                                            {EGYPT_GOVERNORATES.map(gov => (
                                                <SelectItem key={gov} value={gov} className="rounded-lg">{gov}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground mb-1 block">City</label>
                                    <Select value={form.city} onValueChange={(v) => setForm({ ...form, city: v })}>
                                        <SelectTrigger className="rounded-xl bg-muted/50 border-transparent focus:bg-transparent"><SelectValue placeholder={form.governorate ? 'Select city' : 'Select governorate first'} /></SelectTrigger>
                                        <SelectContent className="rounded-xl max-h-[200px]">
                                            {form.governorate ? EGYPT_CITIES_BY_GOV[form.governorate]?.map(city => (
                                                <SelectItem key={city} value={city} className="rounded-lg">{city}</SelectItem>
                                            )) : (
                                                <div className="p-2 text-sm text-muted-foreground text-center">Select a governorate first</div>
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-primary uppercase tracking-wider flex items-center gap-2"><Users className="h-4 w-4" /> Admin Credentials</h4>
                            <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground mb-1 block">First Name</label>
                                        <Input className="rounded-xl bg-muted/50 border-transparent focus-visible:bg-transparent" placeholder="John" value={form.admin_first_name} onChange={(e) => setForm({ ...form, admin_first_name: e.target.value })} />
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground mb-1 block">Last Name</label>
                                        <Input className="rounded-xl bg-muted/50 border-transparent focus-visible:bg-transparent" placeholder="Doe" value={form.admin_last_name} onChange={(e) => setForm({ ...form, admin_last_name: e.target.value })} />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground mb-1 block">Username *</label>
                                    <Input required className="rounded-xl bg-muted/50 border-transparent focus-visible:bg-transparent" placeholder="admin_user" value={form.admin_username} onChange={(e) => setForm({ ...form, admin_username: e.target.value })} />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground mb-1 block">Email *</label>
                                    <Input required type="email" className="rounded-xl bg-muted/50 border-transparent focus-visible:bg-transparent" placeholder="admin@school.com" value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground mb-1 block">Password *</label>
                                    <Input required minLength={6} type="password" className="rounded-xl bg-muted/50 border-transparent focus-visible:bg-transparent" placeholder="Min 6 characters" value={form.admin_password} onChange={(e) => setForm({ ...form, admin_password: e.target.value })} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="p-6 border-t bg-muted/10 flex justify-end gap-3">
                    <Button type="button" variant="ghost" className="rounded-xl" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button
                        type="submit"
                        className="rounded-xl shadow-lg shadow-primary/20 px-6"
                        disabled={creating}>
                        {creating ? "Creating..." : "Create Organization"}
                    </Button>
                </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}

function RecordPaymentDialog({ open, onOpenChange, orgId, orgName, onPaymentRecorded }: { open: boolean; onOpenChange: (v: boolean) => void; orgId: string; orgName: string; onPaymentRecorded: (payment: any) => void }) {
    const [form, setForm] = useState({ amount: "", payment_method: "cash", notes: "", receipt_image: "" })
    const [subs, setSubs] = useState<any[]>([])
    const [selectedSub, setSelectedSub] = useState("")
    const [recording, setRecording] = useState(false)
    const [errors, setErrors] = useState<Record<string, any>>({})

    useEffect(() => {
        if (open && orgId) {
            api.get(`/subscriptions/org/${orgId}/history`).then((r: any) => {
                if (r.data.success) setSubs(r.data.data.filter((s: any) => ["active", "expired", "suspended"].includes(s.status)))
            }).catch(() => {})
        }
    }, [open, orgId])

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setForm({ ...form, receipt_image: reader.result as string });
            reader.readAsDataURL(file);
        }
    }

    const handleRecord = async () => {
        const newErrors: Record<string, any> = {}
        if (!selectedSub) newErrors.selectedSub = "Subscription is required"
        if (!form.amount || parseFloat(form.amount) <= 0) newErrors.amount = "Amount must be greater than 0"
        if (!form.payment_method) newErrors.payment_method = "Payment method is required"
        
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            return
        }
        setErrors({})
        setRecording(true)
        try {
            const res = await api.post("/payments", {
                organization_id: orgId,
                subscription_id: selectedSub,
                amount: parseFloat(form.amount),
                payment_method: form.payment_method,
                notes: form.notes,
                receipt_image: form.receipt_image
            })
            if (res.data.success) {
                onPaymentRecorded(res.data.data)
                onOpenChange(false)
                setForm({ amount: "", payment_method: "cash", notes: "", receipt_image: "" })
                setSelectedSub("")
                toast.success(`Payment of $${form.amount} recorded successfully`)
            }
        } catch (err: any) {
            console.error(err)
            toast.error(err.response?.data?.message || "Failed to record payment")
        } finally {
            setRecording(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v: boolean) => { onOpenChange(v); if (!v) { setForm({ amount: "", payment_method: "cash", notes: "", receipt_image: "" }); setSelectedSub(""); setErrors({}) } }}>
            <DialogContent className="sm:rounded-3xl border-0 shadow-2xl">
                <form onSubmit={(e) => { e.preventDefault(); handleRecord(); }}>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-xl"><DollarSign className="h-5 w-5" /></div>
                        Record Payment
                    </DialogTitle>
                    <DialogDescription className="pt-1">
                        Manual payment entry for <strong className="text-foreground">{orgName}</strong>.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div>
                        <label className={`text-xs font-semibold mb-1 block ${errors.selectedSub ? 'text-red-500' : 'text-muted-foreground'}`}>Active Subscription *</label>
                        <Select value={selectedSub} onValueChange={(v) => { setSelectedSub(v); setErrors({ ...errors, selectedSub: null }) }}>
                            <SelectTrigger className={`rounded-xl ${errors.selectedSub ? 'border-red-500 ring-1 ring-red-500/20' : ''}`}><SelectValue placeholder="Select subscription" /></SelectTrigger>
                            <SelectContent className="rounded-xl">
                                {subs.map((s) => (
                                    <SelectItem key={s._id} value={s._id} className="rounded-lg">
                                        {s.plan_name} (${s.price})
                                    </SelectItem>
                                ))}
                                {subs.length === 0 && <div className="p-2 text-sm text-muted-foreground text-center">No active subscriptions</div>}
                            </SelectContent>
                        </Select>
                        {errors.selectedSub && <p className="text-red-500 text-xs mt-1">{errors.selectedSub}</p>}
                    </div>
                    <div>
                        <label className={`text-xs font-semibold mb-1 block ${errors.amount ? 'text-red-500' : 'text-muted-foreground'}`}>Amount ($) *</label>
                        <Input required min="0.01" step="0.01" className={`rounded-xl text-lg font-mono ${errors.amount ? 'border-red-500 ring-1 ring-red-500/20' : ''}`} type="number" placeholder="0.00" value={form.amount} onChange={(e) => { setForm({ ...form, amount: e.target.value }); setErrors({ ...errors, amount: null }) }} />
                        {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount}</p>}
                    </div>
                    <div>
                        <label className={`text-xs font-semibold mb-1 block ${errors.payment_method ? 'text-red-500' : 'text-muted-foreground'}`}>Payment Method *</label>
                        <Select value={form.payment_method} onValueChange={(v) => { setForm({ ...form, payment_method: v }); setErrors({ ...errors, payment_method: null }) }}>
                            <SelectTrigger className={`rounded-xl ${errors.payment_method ? 'border-red-500 ring-1 ring-red-500/20' : ''}`}><SelectValue /></SelectTrigger>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="credit_card" className="rounded-lg"><div className="flex items-center gap-2"><CreditCard className="h-4 w-4" /> Credit Card</div></SelectItem>
                                <SelectItem value="digital_wallet" className="rounded-lg"><div className="flex items-center gap-2"><Wallet className="h-4 w-4" /> Digital Wallet</div></SelectItem>
                                <SelectItem value="cash" className="rounded-lg"><div className="flex items-center gap-2"><DollarSign className="h-4 w-4" /> Cash</div></SelectItem>
                                <SelectItem value="bank_transfer" className="rounded-lg"><div className="flex items-center gap-2"><Building2 className="h-4 w-4" /> Bank Transfer</div></SelectItem>
                                <SelectItem value="instapay" className="rounded-lg"><div className="flex items-center gap-2"><Smartphone className="h-4 w-4" /> InstaPay</div></SelectItem>
                            </SelectContent>
                        </Select>
                        {errors.payment_method && <p className="text-red-500 text-xs mt-1">{errors.payment_method}</p>}
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-muted-foreground mb-1 block">Receipt Image (Optional)</label>
                        <Input type="file" accept="image/*" className="rounded-xl" onChange={handleFileChange} />
                        {form.receipt_image && (
                            <div className="mt-2 text-xs text-emerald-500 flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" /> Image attached
                            </div>
                        )}
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-muted-foreground mb-1 block">Notes (Optional)</label>
                        <Input className="rounded-xl" placeholder="Receipt number, etc." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                    </div>
                </div>
                <DialogFooter>
                    <Button type="button" variant="ghost" className="rounded-xl" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button type="submit" className="rounded-xl shadow-lg shadow-primary/20 bg-emerald-600 hover:bg-emerald-700" disabled={recording || !selectedSub}>
                        {recording ? "Recording..." : "Save Payment"}
                    </Button>
                </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

function RenewSubscriptionDialog({ open, onOpenChange, subscription, onRenewed }: { open: boolean; onOpenChange: (v: boolean) => void; subscription: any; onRenewed: (data: any) => void }) {
    const [form, setForm] = useState({ payment_method: "cash", receipt_image: "" })
    const [renewing, setRenewing] = useState(false)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setForm({ ...form, receipt_image: reader.result as string });
            reader.readAsDataURL(file);
        }
    }

    const handleRenew = async () => {
        setRenewing(true)
        try {
            const res = await api.post(`/subscriptions/${subscription._id}/renew`, {
                payment_method: form.payment_method,
                receipt_image: form.receipt_image
            })
            if (res.data.success) {
                onRenewed(res.data.data)
                onOpenChange(false)
            }
        } catch (err: any) {
            console.error(err)
        } finally {
            setRenewing(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v: boolean) => { onOpenChange(v); if (!v) setForm({ payment_method: "cash", receipt_image: "" }) }}>
            <DialogContent className="sm:rounded-3xl border-0 shadow-2xl">
                <form onSubmit={(e) => { e.preventDefault(); handleRenew(); }}>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        <div className="p-2 bg-blue-500/10 text-blue-500 rounded-xl"><RotateCcw className="h-5 w-5" /></div>
                        Renew Subscription
                    </DialogTitle>
                    <DialogDescription className="pt-1">
                        Process renewal for the <strong className="text-foreground capitalize">{subscription?.plan_name}</strong> plan.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4">
                    <div className="p-4 bg-muted/40 rounded-2xl flex items-center justify-between border">
                        <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Price</p>
                            <p className="text-2xl font-bold text-foreground">${subscription?.price}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Current End Date</p>
                            <p className="font-medium text-foreground">{subscription?.end_date && new Date(subscription.end_date).toLocaleDateString()}</p>
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-muted-foreground mb-1 block">Payment Method</label>
                        <Select value={form.payment_method} onValueChange={(v) => setForm({ ...form, payment_method: v })}>
                            <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="credit_card" className="rounded-lg"><div className="flex items-center gap-2"><CreditCard className="h-4 w-4" /> Credit Card</div></SelectItem>
                                <SelectItem value="digital_wallet" className="rounded-lg"><div className="flex items-center gap-2"><Wallet className="h-4 w-4" /> Digital Wallet</div></SelectItem>
                                <SelectItem value="cash" className="rounded-lg"><div className="flex items-center gap-2"><DollarSign className="h-4 w-4" /> Cash</div></SelectItem>
                                <SelectItem value="bank_transfer" className="rounded-lg"><div className="flex items-center gap-2"><Building2 className="h-4 w-4" /> Bank Transfer</div></SelectItem>
                                <SelectItem value="instapay" className="rounded-lg"><div className="flex items-center gap-2"><Smartphone className="h-4 w-4" /> InstaPay</div></SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-muted-foreground mb-1 block">Receipt Image (Optional)</label>
                        <Input type="file" accept="image/*" className="rounded-xl" onChange={handleFileChange} />
                        {form.receipt_image && (
                            <div className="mt-2 text-xs text-emerald-500 flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" /> Image attached
                            </div>
                        )}
                    </div>
                </div>
                <DialogFooter>
                    <Button type="button" variant="ghost" className="rounded-xl" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button type="submit" className="rounded-xl shadow-lg shadow-blue-500/20 bg-blue-600 hover:bg-blue-700" disabled={renewing}>
                        {renewing ? "Processing..." : `Confirm Renewal`}
                    </Button>
                </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

function SectionHeader({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
    return (
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderBottom: '1px solid rgba(156,163,175,0.15)' }}>
            <div>
                <CardTitle className="text-xl">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </div>
            {children && (
                <div className="flex w-full sm:w-auto items-center gap-3">
                    {children}
                </div>
            )}
        </div>
    )
}

function formatLogDetails(details: any): string {
    if (!details) return '-';
    if (typeof details === 'string') return details;
    if (typeof details !== 'object') return String(details);

    const skipKeys = new Set(['_id', 'id', '__v', 'createdAt', 'updatedAt', 'created_by', 'org_id', 'file_url']);

    const entries = Object.entries(details)
        .filter(([k]) => !skipKeys.has(k) && !k.startsWith('_') && details[k] !== null && details[k] !== undefined && details[k] !== '')
        .map(([k, v]) => {
            if (typeof v === 'object') return `${k.replace(/_/g, ' ')}: ${Array.isArray(v) ? `[${v.length}]` : '{...}'}`;
            if (typeof v === 'boolean') return v ? k.replace(/_/g, ' ') : null;
            return `${k.replace(/_/g, ' ')}: ${v}`;
        })
        .filter(Boolean) as string[];

    return entries.slice(0, 5).join(', ') || '-';
}

function LoggerTable() {
    const [logs, setLogs] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [type, setType] = useState("all")
    const [search, setSearch] = useState("")
    const [filterDate, setFilterDate] = useState("")
    const limit = 20

    const fetchLogs = useCallback(async () => {
        setLoading(true)
        try {
            const params: any = { page, limit }
            if (type !== "all") params.type = type
            if (search) params.search = search
            if (filterDate) {
                params.startDate = filterDate
                params.endDate = filterDate
            }
            const res = await api.get("/dashboard/activities", { params })
            const payload = res.data.data
            setLogs(payload?.activities || [])
            setTotalPages(payload?.pagination?.total_pages || 1)
        } catch { /* silent */ }
        setLoading(false)
    }, [page, type, search, filterDate])

    useEffect(() => { fetchLogs() }, [fetchLogs])

    const actionBadge = (action: string) => {
        const styles: Record<string, string> = {
            CREATE: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400",
            UPDATE: "bg-blue-500/20 text-blue-600 dark:text-blue-400",
            DELETE: "bg-red-500/20 text-red-600 dark:text-red-400",
            LOGIN: "bg-violet-500/20 text-violet-600 dark:text-violet-400",
            LOGOUT: "bg-gray-500/20 text-gray-600 dark:text-gray-400",
        }
        return styles[action] || "bg-primary/10 text-primary"
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
                <div className="relative flex-1 min-w-[180px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search target or actor..."
                        className="pl-9 h-9 rounded-xl text-sm bg-background"
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1) }}
                    />
                </div>
                <FilterMenu
                    label="Action"
                    options={['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT']}
                    currentValue={type}
                    onSelect={v => { setType(v || 'all'); setPage(1) }}
                    className="w-36 h-9"
                />
                <Input
                    type="date"
                    className="w-36 h-9 rounded-xl text-sm bg-background"
                    value={filterDate}
                    onChange={e => { setFilterDate(e.target.value); setPage(1) }}
                />
            </div>

            <div className="rounded-2xl border border-border/40 overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/30">
                                <TableHead className="text-xs font-semibold w-40">Date & Time</TableHead>
                                <TableHead className="text-xs font-semibold">Actor</TableHead>
                                <TableHead className="text-xs font-semibold w-24">Action</TableHead>
                                <TableHead className="text-xs font-semibold">Target</TableHead>
                                <TableHead className="text-xs font-semibold">Details</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-12">
                                        <LoadingSpinner />
                                    </TableCell>
                                </TableRow>
                            ) : logs.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-12 text-muted-foreground text-sm">
                                        No activity logs found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                logs.map((log: any, i: number) => (
                                    <TableRow key={log._id || i} className="hover:bg-muted/20">
                                        <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                                            {new Date(log.date || log.createdAt).toLocaleString()}
                                        </TableCell>
                                        <TableCell className="text-sm font-medium max-w-[160px] truncate" title={log.actor}>{log.actor || '-'}</TableCell>
                                        <TableCell>
                                            <span className={cn("inline-block px-2 py-0.5 rounded-md text-[11px] font-bold", actionBadge(log.action))}>
                                                {log.action}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-sm max-w-[200px] truncate">{log.target || '-'}</TableCell>
                                        <TableCell className="text-xs text-muted-foreground max-w-[250px] truncate">
                                            {log.details ? formatLogDetails(log.details) : '-'}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="rounded-xl h-8 text-xs"
                        disabled={page <= 1}
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                    >
                        Previous
                    </Button>
                    <span className="text-xs text-muted-foreground px-3">
                        Page {page} of {totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        className="rounded-xl h-8 text-xs"
                        disabled={page >= totalPages}
                        onClick={() => setPage(p => p + 1)}
                    >
                        Next
                    </Button>
                </div>
            )}
        </div>
    )
}

export default function OwnerDashboardPage() {
    const router = useRouter()
    const dispatch = useAppDispatch()
    const { user, token, initialized } = useAppSelector((state) => state.auth)
    const [activeTab, setActiveTab] = useState("overview")
    const handleTabChange = (tab: string) => {
        setActiveTab(tab)
    }
    const [stats, setStats] = useState<any>(null)
    const [organizations, setOrganizations] = useState<any[]>([])
    const [subscriptions, setSubscriptions] = useState<any[]>([])
    const [payments, setPayments] = useState<any[]>([])
    const [plans, setPlans] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [actionLoading, setActionLoading] = useState<string | null>(null)
    const [deleteTarget, setDeleteTarget] = useState<any>(null)
    const [addOrgOpen, setAddOrgOpen] = useState(false)
    const [broadcastOpen, setBroadcastOpen] = useState(false)
    const [payTarget, setPayTarget] = useState<any>(null)
    const [renewTarget, setRenewTarget] = useState<any>(null)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedPlan, setSelectedPlan] = useState("all")
    const [subSearchQuery, setSubSearchQuery] = useState("")
    const [subStatusFilter, setSubStatusFilter] = useState("all")
    const [subPlanFilter, setSubPlanFilter] = useState("all")
    const [copiedId, setCopiedId] = useState<string | null>(null)
    const [editPlanTarget, setEditPlanTarget] = useState<any>(null)
    const [cancelTarget, setCancelTarget] = useState<string | null>(null)
    const [suspendTarget, setSuspendTarget] = useState<string | null>(null)
    const [createPlanOpen, setCreatePlanOpen] = useState(false)
    const [paySearchQuery, setPaySearchQuery] = useState("")
    const [payStatusFilter, setPayStatusFilter] = useState("all")
    const [payMethodFilter, setPayMethodFilter] = useState("all")
    const [orgStatusFilter, setOrgStatusFilter] = useState("all")
    const [chartData, setChartData] = useState<any[]>([])

    const [conversations, setConversations] = useState<any[]>([])
    const [contacts, setContacts] = useState<any[]>([])
    const [selectedContact, setSelectedContact] = useState<any>(null)
    const [chatMessages, setChatMessages] = useState<any[]>([])
    const [chatLoading, setChatLoading] = useState(false)
    const [contactSearch, setContactSearch] = useState("")
    const [pinnedChats, setPinnedChats] = useState<string[]>(() => {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('pinnedChats');
            return stored ? JSON.parse(stored) : [];
        }
        return [];
    })

    useEffect(() => {
        localStorage.setItem('pinnedChats', JSON.stringify(pinnedChats));
    }, [pinnedChats]);

    const togglePin = useCallback((id: string) => {
        setPinnedChats(prev =>
            prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
        );
    }, []);

    // Sort lists by pinned status
    const sortedConversations = [...conversations].sort((a: any, b: any) => {
        const aPin = pinnedChats.includes(a.partner?._id);
        const bPin = pinnedChats.includes(b.partner?._id);
        if (aPin && !bPin) return -1;
        if (!aPin && bPin) return 1;
        return 0;
    });

    const sortedContacts = [...contacts].sort((a: any, b: any) => {
        const aPin = pinnedChats.includes(a._id);
        const bPin = pinnedChats.includes(b._id);
        if (aPin && !bPin) return -1;
        if (!aPin && bPin) return 1;
        return 0;
    });

    // Pagination states
    const [orgPage, setOrgPage] = useState(1)
    const [subPage, setSubPage] = useState(1)
    const [payPage, setPayPage] = useState(1)
    const itemsPerPage = 10

    const fetchData = useCallback(async () => {
        setLoading(true)
        try {
            const [statsRes, orgsRes, subsRes, paymentsRes, chartRes] = await Promise.all([
                api.get("/organizations/global-stats"),
                api.get("/organizations?limit=100"),
                api.get("/subscriptions/history?limit=100"),
                api.get("/payments/history?limit=100"),
                api.get("/organizations/revenue-chart")
            ])
            if (statsRes.data.success) setStats(statsRes.data.data)
            if (chartRes.data.success) setChartData(chartRes.data.data)
            if (orgsRes.data.success) setOrganizations(orgsRes.data.data.organizations || [])
            
            if (subsRes.data.success) {
                setSubscriptions(subsRes.data.data.subscriptions || [])
            }
            
            if (paymentsRes.data.success) {
                setPayments(paymentsRes.data.data.payments || [])
            }
        } catch (err: any) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }, [])

    const fetchPlans = useCallback(async () => {
        try {
            const res = await api.get("/subscriptions/plans?all=true")
            if (res.data.success) setPlans(res.data.data)
        } catch (err: any) { console.error(err) }
    }, [])

    const fetchContactsAndConversations = useCallback(async () => {
        try {
            const [contactsRes, convsRes] = await Promise.all([
                api.get("/messages/contacts"),
                api.get("/messages/conversations")
            ])
            if (contactsRes.data.success) setContacts(contactsRes.data.data)
            if (convsRes.data.success) setConversations(convsRes.data.data)
        } catch (err: any) { console.error(err) }
    }, [])

    const openChat = useCallback(async (contact: any) => {
        setSelectedContact(contact)
        setChatLoading(true)
        try {
            const res = await api.get(`/messages/conversation/${contact._id}`)
            if (res.data.success) setChatMessages(res.data.data)
        } catch (err: any) { console.error(err) }
        finally { setChatLoading(false) }
    }, [])



    useEffect(() => {
        if (!initialized) return
        if (!token || user?.role !== "system_owner") {
            router.push("/login")
            return
        }
        fetchData()
        fetchPlans()
    }, [initialized, token, user, router, fetchData, fetchPlans])

    useEffect(() => {
        if (activeTab === "messages") {
            fetchContactsAndConversations()
        }
    }, [activeTab, fetchContactsAndConversations])

    // Scroll to top on every tab change — runs after React finishes rendering new content
    useEffect(() => {
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
    }, [activeTab])

    const handleBlock = async (orgId: string) => {
        setActionLoading(orgId)
        try {
            const res = await api.patch(`/organizations/${orgId}/block`)
            if (res.data.success) {
                setOrganizations((prev: any[]) => prev.map((o: any) => o._id === orgId ? { ...o, status: "blocked", subscription_status: "suspended" } : o))
            }
        } catch (err: any) {
            console.error(err)
        } finally {
            setActionLoading(null)
        }
    }

    const handleUnblock = async (orgId: string) => {
        setActionLoading(orgId)
        try {
            const res = await api.patch(`/organizations/${orgId}/unblock`)
            if (res.data.success) {
                setOrganizations((prev: any[]) => prev.map((o: any) => o._id === orgId ? { ...o, status: "active", subscription_status: "active" } : o))
            }
        } catch (err: any) {
            console.error(err)
        } finally {
            setActionLoading(null)
        }
    }

    const handleApprove = async (orgId: string) => {
        setActionLoading(orgId)
        try {
            const res = await api.patch(`/organizations/${orgId}/approve`)
            if (res.data.success) {
                setOrganizations((prev: any[]) => prev.map((o: any) => o._id === orgId ? { ...res.data.data } : o))
            }
        } catch (err: any) {
            console.error(err)
        } finally {
            setActionLoading(null)
        }
    }

    const handleDelete = async (orgId: string) => {
        setActionLoading(orgId)
        try {
            const res = await api.delete(`/organizations/${orgId}`, { data: { confirm_name: organizations.find((o: any) => o._id === orgId)?.name } })
            if (res.data.success) {
                setOrganizations((prev: any[]) => prev.map((o: any) => o._id === orgId ? { ...o, status: "cancelled", deleted_at: new Date().toISOString() } : o))
            }
        } catch (err: any) {
            console.error(err)
        } finally {
            setActionLoading(null)
            setDeleteTarget(null)
        }
    }

    const handlePlanChange = async (orgId: string, newPlan: string) => {
        setActionLoading(orgId)
        try {
            const res = await api.patch(`/organizations/${orgId}`, { subscription_plan: newPlan })
            if (res.data.success) {
                setOrganizations((prev: any[]) => prev.map((o: any) => o._id === orgId ? { ...o, subscription_plan: newPlan } : o))
            }
        } catch (err: any) {
            console.error(err)
        } finally {
            setActionLoading(null)
        }
    }

    const handleSuspendSubscription = async (subId: string) => {
        setActionLoading(subId)
        try {
            const res = await api.patch(`/subscriptions/${subId}/suspend`)
            if (res.data.success) {
                setSubscriptions((prev: any[]) => prev.map((s: any) => s._id === subId ? { ...s, status: "suspended" } : s))
                toast.success("Subscription suspended")
            }
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to suspend subscription")
        } finally {
            setActionLoading(null)
        }
    }

    const handleCancelSubscription = async (subId: string) => {
        setActionLoading(subId)
        try {
            const res = await api.patch(`/subscriptions/${subId}/cancel`)
            if (res.data.success) {
                setSubscriptions((prev: any[]) => prev.map((s: any) => s._id === subId ? { ...s, status: "cancelled" } : s))
                toast.success("Subscription cancelled")
            }
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to cancel subscription")
        } finally {
            setActionLoading(null)
        }
    }

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text)
        setCopiedId(text)
        setTimeout(() => setCopiedId(null), 2000)
    }

    const exportToCSV = (data: any[], filename: string) => {
        if (!data || !data.length) return;
        const keys = Object.keys(data[0]);
        const csvContent = [
            keys.join(","),
            ...data.map(row => keys.map(k => `"${(row[k] || "").toString().replace(/"/g, '""')}"`).join(","))
        ].join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleExportOrgs = () => {
        const exportData = filteredOrgs.map(o => ({
            ID: o._id,
            Name: o.name,
            Slug: o.slug,
            Status: o.status,
            Plan: o.subscription_plan,
            PlanStatus: o.subscription_status,
            CreatedAt: new Date(o.createdAt).toLocaleDateString()
        }));
        exportToCSV(exportData, 'organizations_export.csv');
    };

    const handleExportSubs = () => {
        const exportData = filteredSubscriptions.map(s => ({
            ID: s._id,
            Organization: s.organization?.name || 'N/A',
            Plan: s.plan_name,
            Price: s.price,
            Status: s.status,
            StartDate: new Date(s.start_date).toLocaleDateString(),
            EndDate: new Date(s.end_date).toLocaleDateString()
        }));
        exportToCSV(exportData, 'subscriptions_export.csv');
    };

    const handleExportPayments = () => {
        const exportData = filteredPayments.map(p => ({
            ID: p._id,
            Reference: p.reference_number || 'N/A',
            Organization: p.organization?.name || 'N/A',
            Amount: p.amount,
            Method: p.payment_method,
            Status: p.status,
            Date: new Date(p.created_at || p.createdAt).toLocaleDateString()
        }));
        exportToCSV(exportData, 'payments_export.csv');
    };

    // ---- PDF Export Utilities ----
    const exportToPDF = (title: string, headers: string[], rows: string[][], filename: string, headers2?: string[], rows2?: string[][]) => {
        const tableRows = rows.map(row =>
            `<tr>${row.map(cell => `<td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#374151">${cell || '-'}</td>`).join('')}</tr>`
        ).join('');
        const secondTable = headers2 && rows2 ? `
            <h2 style="font-size:16px;font-weight:600;margin-top:32px;margin-bottom:12px;color:#111827">Organizations</h2>
            <table>
                <thead><tr>${headers2.map(h => `<th>${h}</th>`).join('')}</tr></thead>
                <tbody>${rows2.map(row =>
                    `<tr>${row.map(cell => `<td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#374151">${cell || '-'}</td>`).join('')}</tr>`
                ).join('')}</tbody>
            </table>
        ` : '';
        const html = `
            <html><head><title>${title}</title>
            <style>
                body{font-family:sans-serif;padding:24px;color:#111827}
                h1{font-size:22px;font-weight:700;margin-bottom:4px;color:#0070f3}
                h2{font-size:16px;font-weight:600;margin-top:32px;margin-bottom:12px;color:#111827}
                p{font-size:12px;color:#6b7280;margin-bottom:20px}
                table{width:100%;border-collapse:collapse;border-radius:8px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08)}
                thead tr{background:#0070f3}
                th{padding:10px 12px;text-align:left;color:#fff;font-size:13px;font-weight:600}
                tr:nth-child(even) td{background:#f9fafb}
                @media print{body{padding:0}}
            </style></head>
            <body>
                <h1>${title}</h1>
                <p>Generated on ${new Date().toLocaleString()} &mdash; SchoolManager Platform</p>
                <table>
                    <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
                    <tbody>${tableRows}</tbody>
                </table>
                ${secondTable}
            </body></html>
        `;
        const win = window.open('', '_blank', 'width=900,height=700');
        if (!win) return;
        win.document.write(html);
        win.document.close();
        win.focus();
        setTimeout(() => { win.print(); }, 300);
    };

    const handleExportOrgsPDF = () => {
        exportToPDF(
            'Organizations Report',
            ['Name', 'Slug', 'Status', 'Plan', 'Plan Status', 'Created At'],
            filteredOrgs.map(o => [
                o.name, `/${o.slug}`, o.status, o.subscription_plan || '-',
                o.subscription_status || '-', new Date(o.createdAt).toLocaleDateString()
            ]),
            'organizations_report.pdf'
        );
    };

    const handleExportSubsPDF = () => {
        exportToPDF(
            'Subscriptions Report',
            ['Organization', 'Plan', 'Price', 'Status', 'Start Date', 'End Date'],
            filteredSubscriptions.map(s => [
                s.organization?.name || 'N/A', s.plan_name, `$${s.price}`,
                s.status, new Date(s.start_date).toLocaleDateString(), new Date(s.end_date).toLocaleDateString()
            ]),
            'subscriptions_report.pdf'
        );
    };

    const handleExportPaymentsPDF = () => {
        exportToPDF(
            'Payments Ledger Report',
            ['Reference', 'Organization', 'Amount', 'Method', 'Status', 'Date'],
            filteredPayments.map(p => [
                p.reference_number || p._id.slice(-8), p.organization?.name || 'N/A',
                `$${p.amount}`, p.payment_method, p.status,
                new Date(p.created_at || p.createdAt).toLocaleDateString()
            ]),
            'payments_report.pdf'
        );
    };

    const handleExportOverviewPDF = () => {
        const summaryRows = [
            ['Total Organizations', String(stats?.totalOrgs || 0)],
            ['Active Organizations', String(stats?.activeOrgs || 0)],
            ['Pending Approvals', String(organizations.filter(o => o.status === 'pending').length)],
            ['Total Subscriptions', String(stats?.subscriptions?.total || 0)],
            ['Paid Subscriptions', String(stats?.subscriptions?.paid || 0)],
            ['Unpaid Subscriptions', String(stats?.subscriptions?.unpaid || 0)],
            ['Total Revenue', `$${stats?.revenue || 0}`],
            ['Report Date', new Date().toLocaleDateString()],
        ];
        const orgRows = organizations.map(o => [
            o.name,
            o.settings?.address || '-',
            o.governorate || '-',
            o.city || '-',
            o.latitude?.toString() || '-',
            o.longitude?.toString() || '-',
            o.status,
            o.subscription_plan || '-',
        ]);
        exportToPDF(
            'Platform Overview Report',
            ['Metric', 'Value'],
            summaryRows,
            'overview_report.pdf',
            ['Organization', 'Address', 'Governorate', 'City', 'Latitude', 'Longitude', 'Status', 'Plan'],
            orgRows
        );
    };

    const handleExportOverviewCSV = () => {
        const summaryData = [
            { Metric: 'Total Organizations', Value: stats?.totalOrgs || 0 },
            { Metric: 'Active Organizations', Value: stats?.activeOrgs || 0 },
            { Metric: 'Pending Approvals', Value: organizations.filter(o => o.status === 'pending').length },
            { Metric: 'Total Subscriptions', Value: stats?.subscriptions?.total || 0 },
            { Metric: 'Paid Subscriptions', Value: stats?.subscriptions?.paid || 0 },
            { Metric: 'Unpaid Subscriptions', Value: stats?.subscriptions?.unpaid || 0 },
            { Metric: 'Total Revenue', Value: `$${stats?.revenue || 0}` },
            { Metric: 'Report Date', Value: new Date().toLocaleDateString() },
        ];
        const orgData = organizations.map(o => ({
            Organization: o.name,
            Address: o.settings?.address || '-',
            Governorate: o.governorate || '-',
            City: o.city || '-',
            Latitude: o.latitude || '-',
            Longitude: o.longitude || '-',
            Status: o.status,
            Plan: o.subscription_plan || '-',
        }));
        exportToCSV([...summaryData, ...orgData], 'overview_report.csv');
    };

    const handleExportMapCSV = () => {
        const data = organizations.map(o => ({
            Name: o.name,
            Address: o.settings?.address || '-',
            Governorate: o.governorate || '-',
            City: o.city || '-',
            Latitude: o.latitude || '-',
            Longitude: o.longitude || '-',
            Status: o.status,
            Plan: o.subscription_plan || '-',
        }));
        exportToCSV(data, 'schools_map_export.csv');
    };

    const handleExportMapPDF = () => {
        exportToPDF(
            'Schools Map Report',
            ['Name', 'Address', 'Governorate', 'City', 'Latitude', 'Longitude', 'Status', 'Plan'],
            organizations.map(o => [
                o.name,
                o.settings?.address || '-',
                o.governorate || '-',
                o.city || '-',
                o.latitude?.toString() || '-',
                o.longitude?.toString() || '-',
                o.status,
                o.subscription_plan || '-',
            ]),
            'schools_map_report.pdf'
        );
    };

    const filteredOrgs = organizations.filter(o => {
        const matchesSearch = o.name.toLowerCase().includes(searchQuery.toLowerCase()) || o.slug.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesPlan = selectedPlan === "all" || o.subscription_plan === selectedPlan
        const matchesStatus = orgStatusFilter === "all" || o.status === orgStatusFilter
        return matchesSearch && matchesPlan && matchesStatus
    })

    const uniquePlans = [...new Set(subscriptions.map((s: any) => s.plan_name).filter(Boolean))] as string[];

    const filteredSubscriptions = subscriptions.filter(sub => {
        const nameMatch = sub.organization?.name?.toLowerCase().includes(subSearchQuery.toLowerCase());
        const statusMatch = subStatusFilter === "all" || sub.status === subStatusFilter;
        const planMatch = subPlanFilter === "all" || sub.plan_name === subPlanFilter;
        return nameMatch && statusMatch && planMatch;
    });

    const filteredPayments = payments.filter(pay => {
        const query = paySearchQuery.toLowerCase();
        const refNum = (pay.reference_number || pay._id.slice(-8)).toLowerCase();
        const orgName = (pay.organization?.name || "").toLowerCase();
        const matchesSearch = refNum.includes(query) || orgName.includes(query);
        const matchesStatus = payStatusFilter === "all" || pay.status === payStatusFilter;
        const matchesMethod = payMethodFilter === "all" || pay.payment_method === payMethodFilter;
        return matchesSearch && matchesStatus && matchesMethod;
    });

    const paginatedOrgs = filteredOrgs.slice((orgPage - 1) * itemsPerPage, orgPage * itemsPerPage);
    const paginatedSubs = filteredSubscriptions.slice((subPage - 1) * itemsPerPage, subPage * itemsPerPage);
    const paginatedPayments = filteredPayments.slice((payPage - 1) * itemsPerPage, payPage * itemsPerPage);

    // Reset pagination when filters change
    useEffect(() => setOrgPage(1), [searchQuery, selectedPlan, orgStatusFilter]);
    useEffect(() => setSubPage(1), [subSearchQuery, subStatusFilter, subPlanFilter]);
    useEffect(() => setPayPage(1), [paySearchQuery, payStatusFilter, payMethodFilter]);

    const getStatusBadge = (status: string) => {
        if (!status) return null;
        
        const styleMap = {
            active: { color: '#34d399', backgroundColor: 'rgba(52, 211, 153, 0.1)', borderColor: 'rgba(52, 211, 153, 0.3)' },
            blocked: { color: '#f87171', backgroundColor: 'rgba(248, 113, 113, 0.1)', borderColor: 'rgba(248, 113, 113, 0.3)' },
            suspended: { color: '#fbbf24', backgroundColor: 'rgba(251, 191, 36, 0.1)', borderColor: 'rgba(251, 191, 36, 0.3)' },
            cancelled: { color: '#9ca3af', backgroundColor: 'rgba(156, 163, 175, 0.1)', borderColor: 'rgba(156, 163, 175, 0.3)' },
            expired: { color: '#fb923c', backgroundColor: 'rgba(251, 146, 60, 0.1)', borderColor: 'rgba(251, 146, 60, 0.3)' },
            pending: { color: '#a78bfa', backgroundColor: 'rgba(167, 139, 250, 0.1)', borderColor: 'rgba(167, 139, 250, 0.3)' },
            none: { color: '#6b7280', backgroundColor: 'rgba(107, 114, 128, 0.1)', borderColor: 'rgba(107, 114, 128, 0.3)' },
        }
        
        const normalizedStatus = status.toLowerCase();
        const appliedStyle = styleMap[normalizedStatus] || { color: '#e5e7eb', backgroundColor: 'rgba(255, 255, 255, 0.1)', borderColor: 'rgba(255, 255, 255, 0.2)' };

        return (
            <span 
                className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border shadow-sm backdrop-blur-sm"
                style={appliedStyle}
            >
                {normalizedStatus.toUpperCase()}
            </span>
        )
    }

    // 1. Auth not initialized yet — show spinner while store hydrates
    if (!initialized) return <div className="min-h-screen flex items-center justify-center bg-background"><LoadingSpinner /></div>

    // 2. Auth initialized but user is not system_owner — redirect is handled in useEffect, return null to avoid flash
    if (!token || user?.role !== "system_owner") return null

    // 3. Authorized but data still loading
    if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><LoadingSpinner /></div>

    const pendingCount = organizations.filter(o => o.status === 'pending').length

    const TABS = [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "organizations", label: "Organizations", icon: Building2, badge: pendingCount > 0 ? pendingCount : null },
        { id: "subscriptions", label: "Subscriptions", icon: CreditCard },
        { id: "payments", label: "Payments", icon: DollarSign },
        { id: "plans", label: "Plans & Pricing", icon: Wallet },
        { id: "messages", label: "Messages", icon: MessageSquare },
        { id: "activities", label: "Activities", icon: Activity },
        { id: "map", label: "Map View", icon: MapPin },
        { id: "templates", label: "Templates", icon: Palette },
    ]

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 p-4 md:p-6 lg:p-8 relative overflow-x-hidden">
            {/* Ambient Background Elements */}
            <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none" />
            
            <div className="relative z-10 max-w-[1400px] mx-auto space-y-6 lg:space-y-8">
                
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl p-6 rounded-3xl border border-white/20 dark:border-zinc-800 shadow-sm">
                    <div>
                        <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                            Owner Dashboard
                        </h1>
                        <p className="text-muted-foreground mt-1 text-sm font-medium">Global platform analytics and management.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button variant="outline" className="rounded-xl bg-background/50 backdrop-blur border-dashed hover:bg-muted" onClick={fetchData}>
                            <RefreshCw className="h-4 w-4 mr-2" /> Refresh
                        </Button>
                        <Button variant="outline" className="rounded-xl" onClick={() => {
                            if (activeTab === "map") handleExportMapCSV();
                            else if (activeTab === "organizations") handleExportOrgs();
                            else if (activeTab === "subscriptions") handleExportSubs();
                            else if (activeTab === "payments") handleExportPayments();
                            else handleExportOverviewCSV();
                        }}>
                            <Download className="h-4 w-4 mr-2" /> Export CSV
                        </Button>
                        <Button variant="outline" className="rounded-xl" onClick={() => {
                            if (activeTab === "map") handleExportMapPDF();
                            else if (activeTab === "organizations") handleExportOrgsPDF();
                            else if (activeTab === "subscriptions") handleExportSubsPDF();
                            else if (activeTab === "payments") handleExportPaymentsPDF();
                            else handleExportOverviewPDF();
                        }}>
                            <Download className="h-4 w-4 mr-2" /> Export PDF
                        </Button>
                        <Button variant="secondary" className="rounded-xl shadow-sm border border-border" onClick={() => setBroadcastOpen(true)}>
                            Send Announcement
                        </Button>
                        <Button className="rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-shadow" onClick={() => setAddOrgOpen(true)}>
                            <Plus className="h-4 w-4 mr-2" /> New Organization
                        </Button>

                        {/* Profile / Logout */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="rounded-full h-10 w-10 p-0 bg-primary/10 hover:bg-primary/20 border-2 border-primary/20">
                                    <UserCircle className="h-5 w-5 text-primary" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-2xl border-0 shadow-2xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl p-2 min-w-[200px]">
                                <DropdownMenuLabel className="font-normal text-xs text-muted-foreground px-2">
                                    {user?.email || user?.username}
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="rounded-xl cursor-pointer font-medium" onClick={() => router.push('/account')}>
                                    <UserCircle className="h-4 w-4 mr-3 text-muted-foreground" />
                                    Profile
                                </DropdownMenuItem>
                                <DropdownMenuItem className="rounded-xl cursor-pointer font-semibold text-destructive focus:text-destructive bg-destructive/10 hover:bg-destructive/20" onClick={() => { dispatch(logout()); router.push('/login'); }}>
                                    <LogOut className="h-4 w-4 mr-3 text-destructive" />
                                    Logout
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* Main Layout */}
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
                    
                    {/* Modern Sidebar Navigation */}
                    <aside className="w-full lg:w-64 shrink-0 flex flex-col gap-4 lg:sticky lg:top-8">
                        <div className="p-3 rounded-3xl bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl border border-white/20 dark:border-zinc-800 shadow-sm">
                            <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible no-scrollbar pb-2 lg:pb-0">
                                {TABS.map(tab => (
                                    <button 
                                        key={tab.id} 
                                        onClick={() => handleTabChange(tab.id)} 
                                        className={cn(
                                            "flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-300 font-semibold whitespace-nowrap text-sm", 
                                            activeTab === tab.id 
                                                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]" 
                                                : "hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground"
                                        )}
                                    >
                                        <tab.icon className="h-5 w-5" />
                                        <span className="flex-1 text-left">{tab.label}</span>
                                        {(tab as any).badge && (
                                            <span className="ml-auto inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-white text-xs font-black">
                                                {(tab as any).badge}
                                            </span>
                                        )}
                                    </button>
                                ))}
                            </nav>
                        </div>
                        
                        {/* Featured Sidebar Card */}
                        <div className="hidden lg:block p-5 rounded-3xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-10"><TrendingUp className="w-16 h-16" /></div>
                            <div className="relative z-10">
                                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 mb-2">
                                    <h3 className="font-bold uppercase tracking-wider text-xs">Platform Growth</h3>
                                </div>
                                <p className="text-sm font-medium text-muted-foreground mb-4 leading-relaxed">
                                    Active organizations are consistently growing. Maintain engagement!
                                </p>
                                <Button variant="secondary" className="w-full rounded-xl bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/30 border-0" onClick={() => setAddOrgOpen(true)}>
                                    Onboard New
                                </Button>
                            </div>
                        </div>
                    </aside>

                    {/* Content Area */}
                    <main className="flex-1 w-full min-w-0 space-y-6">
                        {activeTab === "overview" && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                    <StatCard title="Total Organizations" value={stats?.totalOrgs || 0} sub={`${stats?.activeOrgs || 0} active`} icon={Building2} trend="+12%" trendUp colorClass="text-blue-500" />
                                    <StatCard title="Pending Approvals" value={organizations.filter(o => o.status === 'pending').length} sub="Awaiting review" icon={AlertTriangle} colorClass="text-violet-500" />
                                    <StatCard title="Paid Subscriptions" value={stats?.subscriptions?.paid || 0} sub={`Out of ${stats?.subscriptions?.total || 0}`} icon={CheckCircle2} trend="Optimal" trendUp colorClass="text-emerald-500" />
                                    <StatCard title="Total Revenue" value={`$${stats?.revenue || 0}`} sub={`${stats?.subscriptions?.unpaid || 0} unpaid`} icon={Wallet} colorClass="text-amber-500" />
                                </div>

                                <div className="grid gap-6 lg:grid-cols-3">
                                    <Card className="rounded-3xl border-0 shadow-sm bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl lg:col-span-2">
                                        <CardHeader className="pb-2">
                                            <CardTitle className="text-xl flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" /> Revenue Analytics</CardTitle>
                                            <CardDescription>Estimated monthly platform revenue trends.</CardDescription>
                                        </CardHeader>
                                        <CardContent className="h-[320px] pt-4">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="opacity-10" />
                                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 500 }} className="text-muted-foreground" dy={10} />
                                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 500 }} className="text-muted-foreground" tickFormatter={(value) => `$${value}`} />
                                                    <RechartsTooltip 
                                                        cursor={{ fill: 'currentColor', opacity: 0.05 }}
                                                        content={({ active, payload }) => {
                                                            if (active && payload && payload.length) {
                                                                return (
                                                                    <div className="bg-background/95 backdrop-blur-xl border border-border/50 shadow-xl rounded-2xl p-4 min-w-[120px]">
                                                                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">{payload[0].payload.name}</p>
                                                                        <p className="text-primary font-black text-xl">${payload[0].value.toLocaleString()}</p>
                                                                    </div>
                                                                )
                                                            }
                                                            return null;
                                                        }}
                                                    />
                                                    <Bar dataKey="revenue" fill="currentColor" className="fill-primary" radius={[6, 6, 0, 0]} maxBarSize={50} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </CardContent>
                                    </Card>

                                    <Card className="rounded-3xl border-0 shadow-sm bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl">
                                        <CardHeader>
                                            <CardTitle className="text-xl">Recent Joiners</CardTitle>
                                            <CardDescription>Latest platform additions.</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="space-y-3">
                                                {(stats?.recentOrgs || []).map((org) => (
                                                    <div key={org._id} className="flex items-center justify-between p-3 rounded-2xl bg-background/50 hover:bg-background transition-colors border border-transparent hover:border-border/50 group cursor-pointer" onClick={() => router.push(`/${org.slug}`)}>
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-blue-500/20 flex items-center justify-center font-bold text-lg text-primary shadow-inner">
                                                                {org.name[0]}
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-bold group-hover:text-primary transition-colors">{org.name}</p>
                                                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                                    <ArrowUpRight className="h-3 w-3" /> /{org.slug}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                                {(stats?.recentOrgs || []).length === 0 && (
                                                    <div className="text-center py-8 text-muted-foreground flex flex-col items-center">
                                                        <Building2 className="h-8 w-8 mb-3 opacity-20" />
                                                        <p className="text-sm font-medium">No recent organizations</p>
                                                    </div>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        )}

                        {activeTab === "organizations" && (
                            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <Card className="rounded-3xl border-0 shadow-sm bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl overflow-hidden">
                                    <SectionHeader title="Organizations" description="Manage all registered organizations.">
                                        <div className="relative flex-1 sm:max-w-[200px]">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Search organizations..."
                                                className="pl-9 rounded-xl bg-background border-transparent shadow-inner w-full h-9 text-sm"
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                            />
                                        </div>
                                        <FilterMenu
                                            label="Plan"
                                            options={Object.entries(PLAN_LABELS).map(([value, label]) => ({ label, value }))}
                                            currentValue={selectedPlan}
                                            onSelect={v => setSelectedPlan(v || 'all')}
                                            className="w-[130px] h-9"
                                        />
                                        <FilterMenu
                                            label="Status"
                                            options={['pending', 'active', 'blocked']}
                                            currentValue={orgStatusFilter}
                                            onSelect={v => setOrgStatusFilter(v || 'all')}
                                            className="w-[130px] h-9"
                                        />
                                    </SectionHeader>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase tracking-wider font-semibold border-b">
                                                <tr>
                                                    <th className="px-6 py-4">Organization</th>
                                                    <th className="px-6 py-4">Plan</th>
                                                    <th className="px-6 py-4">Status</th>
                                                    <th className="px-6 py-4 text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border/50">
                                                {paginatedOrgs.map((org) => (
                                                    <tr key={org._id} className="hover:bg-muted/30 transition-colors">
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center font-bold text-primary">
                                                                    {org.name[0]}
                                                                </div>
                                                                <div>
                                                                    <div className="font-bold text-foreground">{org.name}</div>
                                                                    <div className="text-xs text-muted-foreground">/{org.slug}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <Select
                                                                value={org.subscription_plan || "free"}
                                                                onValueChange={(v) => handlePlanChange(org._id, v)}
                                                                disabled={actionLoading === org._id}
                                                            >
                                                                <SelectTrigger className="h-8 text-xs w-[120px] rounded-lg bg-background border-dashed">
                                                                    <SelectValue />
                                                                </SelectTrigger>
                                                                <SelectContent className="rounded-xl">
                                                                    {Object.entries(PLAN_LABELS).map(([k, v]) => (
                                                                        <SelectItem key={k} value={k} className="rounded-lg text-xs">{v}</SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <div className="flex flex-col gap-1.5 items-start">
                                                                {getStatusBadge(org.status)}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 text-right">
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-background shadow-sm border border-transparent hover:border-border">
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                 <DropdownMenuContent align="end" className="w-48 rounded-xl shadow-xl">
                                                                    <DropdownMenuLabel className="text-xs uppercase tracking-wider" style={{ color: '#9ca3af' }}>Actions</DropdownMenuLabel>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => router.push(`/${org.slug}`)}>
                                                                        <Eye className="h-4 w-4 mr-2" style={{ color: '#60a5fa' }} />
                                                                        <span style={{ color: '#e5e7eb' }}>View Site</span>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => setPayTarget(org)}>
                                                                        <DollarSign className="h-4 w-4 mr-2" style={{ color: '#34d399' }} />
                                                                        <span style={{ color: '#e5e7eb' }}>Record Payment</span>
                                                                    </DropdownMenuItem>
                                                                    {org.status === "blocked" ? (
                                                                        <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => handleUnblock(org._id)} disabled={actionLoading === org._id}>
                                                                            <ShieldCheck className="h-4 w-4 mr-2" style={{ color: '#34d399' }} />
                                                                            <span style={{ color: '#34d399' }}>Unblock</span>
                                                                        </DropdownMenuItem>
                                                                    ) : org.status === "pending" ? (
                                                                        <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => handleApprove(org._id)} disabled={actionLoading === org._id}>
                                                                            <CheckCircle2 className="h-4 w-4 mr-2" style={{ color: '#34d399' }} />
                                                                            <span style={{ color: '#34d399' }}>Approve</span>
                                                                        </DropdownMenuItem>
                                                                    ) : org.status === "active" ? (
                                                                        <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => handleBlock(org._id)} disabled={actionLoading === org._id}>
                                                                            <Ban className="h-4 w-4 mr-2" style={{ color: '#f87171' }} />
                                                                            <span style={{ color: '#f87171' }}>Block</span>
                                                                        </DropdownMenuItem>
                                                                    ) : null}
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => setDeleteTarget(org)} disabled={actionLoading === org._id}>
                                                                        <Trash2 className="h-4 w-4 mr-2" style={{ color: '#f87171' }} /> 
                                                                        <span style={{ color: '#f87171' }}>Delete</span>
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {filteredOrgs.length === 0 && (
                                                    <tr>
                                                        <td colSpan={4} className="px-6 py-12 text-center">
                                                            <div className="flex flex-col items-center justify-center text-muted-foreground">
                                                                <Search className="h-8 w-8 mb-3 opacity-20" />
                                                                <p className="font-medium">No organizations found</p>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    {filteredOrgs.length > itemsPerPage && (
                                        <div className="p-4 border-t flex items-center justify-between">
                                            <span className="text-sm text-muted-foreground">Showing {(orgPage - 1) * itemsPerPage + 1} to {Math.min(orgPage * itemsPerPage, filteredOrgs.length)} of {filteredOrgs.length} entries</span>
                                            <div className="flex gap-2">
                                                <Button variant="outline" size="sm" onClick={() => setOrgPage(p => Math.max(1, p - 1))} disabled={orgPage === 1}>Previous</Button>
                                                <Button variant="outline" size="sm" onClick={() => setOrgPage(p => p + 1)} disabled={orgPage * itemsPerPage >= filteredOrgs.length}>Next</Button>
                                            </div>
                                        </div>
                                    )}
                                </Card>
                            </div>
                        )}

                        {activeTab === "subscriptions" && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <Card className="rounded-3xl border-0 shadow-sm bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl overflow-hidden">
                                    <SectionHeader title="Subscriptions" description="Manage organization plans.">
                                        <div className="relative flex-1 sm:max-w-[200px]">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Search school..."
                                                className="pl-9 rounded-xl bg-background border-transparent shadow-inner w-full h-9 text-sm"
                                                value={subSearchQuery}
                                                onChange={(e) => setSubSearchQuery(e.target.value)}
                                            />
                                        </div>
                                        <FilterMenu
                                            label="Status"
                                            options={['active', 'expired', 'suspended', 'cancelled']}
                                            currentValue={subStatusFilter}
                                            onSelect={v => setSubStatusFilter(v || 'all')}
                                            className="w-[130px] h-9"
                                        />
                                        <FilterMenu
                                            label="Plan"
                                            options={uniquePlans}
                                            currentValue={subPlanFilter}
                                            onSelect={v => setSubPlanFilter(v || 'all')}
                                            className="w-[130px] h-9"
                                        />
                                    </SectionHeader>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase tracking-wider font-semibold border-b">
                                                <tr>
                                                    <th className="px-6 py-4">Organization</th>
                                                    <th className="px-6 py-4">Plan Details</th>
                                                    <th className="px-6 py-4">Status</th>
                                                    <th className="px-6 py-4 text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border/50">
                                                {paginatedSubs.map((sub) => (
                                                    <tr key={sub._id} className="hover:bg-muted/30 transition-colors">
                                                        <td className="px-6 py-4 font-bold text-foreground">
                                                            {sub.organization?.name || "N/A"}
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <div className="font-bold capitalize text-primary">{sub.plan_name} Plan</div>
                                                            <div className="text-xs text-muted-foreground mt-0.5">
                                                                ${sub.price} • {new Date(sub.start_date).toLocaleDateString()} - {new Date(sub.end_date).toLocaleDateString()}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4">{getStatusBadge(sub.status)}</td>
                                                        <td className="px-6 py-4 text-right">
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-background shadow-sm border border-transparent hover:border-border">
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end" className="w-40 rounded-xl shadow-xl">
                                                                    <DropdownMenuLabel className="text-xs text-muted-foreground uppercase tracking-wider">Actions</DropdownMenuLabel>
                                                                    <DropdownMenuSeparator />
                                                                    {sub.status === "active" && (
                                                                        <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => setRenewTarget(sub)}>
                                                                            <RotateCcw className="h-4 w-4 mr-2" style={{ color: '#60a5fa' }} />
                                                                            <span style={{ color: '#60a5fa' }}>Renew</span>
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                    <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => setEditPlanTarget(plans.find(p => p.label?.toLowerCase() === sub.plan_name?.toLowerCase()))}>
                                                                        <CreditCard className="h-4 w-4 mr-2" style={{ color: '#e5e7eb' }} />
                                                                        <span style={{ color: '#e5e7eb' }}>Edit Plan</span>
                                                                    </DropdownMenuItem>
                                                                    {sub.status !== "suspended" && (
                                                                        <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => setSuspendTarget(sub._id)}>
                                                                            <Ban className="h-4 w-4 mr-2" style={{ color: '#fbbf24' }} />
                                                                            <span style={{ color: '#fbbf24' }}>Suspend</span>
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                    <DropdownMenuSeparator />
                                                                     <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => setCancelTarget(sub._id)}>
                                                                        <XCircle className="h-4 w-4 mr-2" style={{ color: '#f87171' }} />
                                                                        <span style={{ color: '#f87171' }}>Cancel</span>
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {filteredSubscriptions.length === 0 && (
                                                    <tr>
                                                        <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">
                                                            <p className="font-medium">No subscriptions found</p>
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    {filteredSubscriptions.length > itemsPerPage && (
                                        <div className="p-4 border-t flex items-center justify-between">
                                            <span className="text-sm text-muted-foreground">Showing {(subPage - 1) * itemsPerPage + 1} to {Math.min(subPage * itemsPerPage, filteredSubscriptions.length)} of {filteredSubscriptions.length} entries</span>
                                            <div className="flex gap-2">
                                                <Button variant="outline" size="sm" onClick={() => setSubPage(p => Math.max(1, p - 1))} disabled={subPage === 1}>Previous</Button>
                                                <Button variant="outline" size="sm" onClick={() => setSubPage(p => p + 1)} disabled={subPage * itemsPerPage >= filteredSubscriptions.length}>Next</Button>
                                            </div>
                                        </div>
                                    )}
                                </Card>
                            </div>
                        )}

                        {activeTab === "payments" && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <Card className="rounded-3xl border-0 shadow-sm bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl overflow-hidden">
                                    <SectionHeader title="Payment Ledger" description="Comprehensive record of all transactions.">
                                        <div className="relative flex-1 sm:max-w-[200px]">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Search payments..."
                                                className="pl-9 rounded-xl bg-background border-transparent shadow-inner w-full h-9 text-sm"
                                                value={paySearchQuery}
                                                onChange={(e) => setPaySearchQuery(e.target.value)}
                                            />
                                        </div>
                                        <FilterMenu
                                            label="Status"
                                            options={['completed', 'pending', 'failed', 'refunded']}
                                            currentValue={payStatusFilter}
                                            onSelect={v => setPayStatusFilter(v || 'all')}
                                            className="w-[130px] h-9"
                                        />
                                        <FilterMenu
                                            label="Method"
                                            options={['bank_transfer', 'credit_card', 'cash', 'digital_wallet']}
                                            currentValue={payMethodFilter}
                                            onSelect={v => setPayMethodFilter(v || 'all')}
                                            className="w-[140px] h-9"
                                        />
                                    </SectionHeader>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase tracking-wider font-semibold border-b">
                                                <tr>
                                                    <th className="px-6 py-4">Reference</th>
                                                    <th className="px-6 py-4">Organization</th>
                                                    <th className="px-6 py-4">Amount</th>
                                                    <th className="px-6 py-4">Details</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border/50">
                                                {paginatedPayments.map((p) => {
                                                    const refNum = p.reference_number || p._id.slice(-8);
                                                    return (
                                                        <tr key={p._id} className="hover:bg-muted/30 transition-colors">
                                                            <td className="px-6 py-4">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-mono text-xs font-bold bg-muted px-2 py-1 rounded-md">{refNum}</span>
                                                                    <button onClick={() => copyToClipboard(refNum)} className="text-muted-foreground hover:text-primary transition-colors">
                                                                        {copiedId === refNum ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-4 font-bold text-foreground">
                                                                {p.organization?.name || "N/A"}
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <span className="font-black text-lg" style={{ color: '#ffffff' }}>
                                                                    ${p.amount != null ? p.amount.toLocaleString() : "0"}
                                                                </span>
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    {getStatusBadge(p.status)}
                                                                    <span className="text-xs font-semibold capitalize px-2 py-0.5 rounded-full bg-background border">{p.payment_method?.replace(/_/g, " ")}</span>
                                                                </div>
                                                                <div className="text-xs text-muted-foreground font-medium">
                                                                    {p.paid_at || p.created_at ? new Date(p.paid_at || p.created_at).toLocaleString() : "N/A"}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                                {filteredPayments.length === 0 && (
                                                    <tr>
                                                        <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">
                                                            <p className="font-medium">No payments found</p>
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    {filteredPayments.length > itemsPerPage && (
                                        <div className="p-4 border-t flex items-center justify-between">
                                            <span className="text-sm text-muted-foreground">Showing {(payPage - 1) * itemsPerPage + 1} to {Math.min(payPage * itemsPerPage, filteredPayments.length)} of {filteredPayments.length} entries</span>
                                            <div className="flex gap-2">
                                                <Button variant="outline" size="sm" onClick={() => setPayPage(p => Math.max(1, p - 1))} disabled={payPage === 1}>Previous</Button>
                                                <Button variant="outline" size="sm" onClick={() => setPayPage(p => p + 1)} disabled={payPage * itemsPerPage >= filteredPayments.length}>Next</Button>
                                            </div>
                                        </div>
                                    )}
                                </Card>
                            </div>
                        )}

                        {activeTab === "plans" && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl p-5 rounded-3xl border shadow-sm">
                                    <div>
                                        <h2 className="text-xl font-black" style={{ color: '#ffffff' }}>Plans & Pricing</h2>
                                        <p className="text-sm mt-0.5" style={{ color: '#9ca3af' }}>Control subscription tiers, pricing, and feature limits.</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            className="rounded-xl gap-2"
                                            onClick={() => setCreatePlanOpen(true)}
                                        >
                                            <PlusCircle className="h-4 w-4" /> Create Plan
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="rounded-xl gap-2"
                                            onClick={() => fetchPlans()}
                                        >
                                            <RefreshCw className="h-4 w-4" /> Refresh Plans
                                        </Button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                                    {plans.map((plan) => {
                                        const colorMap = {
                                            free:      { accent: '#6b7280' },
                                            basic:     { accent: '#3b82f6' },
                                            premium:   { accent: '#22c55e' },
                                            unlimited: { accent: '#f59e0b' },
                                        }
                                        const c = colorMap[plan.name] || colorMap.free;
                                        return (
                                            <div
                                                key={plan._id}
                                                className="relative rounded-3xl p-6 flex flex-col gap-4 group transition-all duration-300 hover:scale-[1.02]"
                                                style={{
                                                    background: `rgba(255,255,255,0.05)`,
                                                    backdropFilter: 'blur(20px)',
                                                    border: `1px solid ${c.accent}40`,
                                                }}
                                            >
                                                {/* Active badge */}
                                                <div className="absolute top-4 right-4">
                                                    <span
                                                        className="text-xs font-bold px-2 py-0.5 rounded-full border"
                                                        style={plan.is_active
                                                            ? { color: '#34d399', background: 'rgba(52,211,153,0.1)', borderColor: 'rgba(52,211,153,0.3)' }
                                                            : { color: '#6b7280', background: 'rgba(107,114,128,0.1)', borderColor: 'rgba(107,114,128,0.3)' }
                                                        }
                                                    >
                                                        {plan.is_active ? 'Active' : 'Inactive'}
                                                    </span>
                                                </div>

                                                {/* Plan header */}
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${c.accent}20`, border: `1px solid ${c.accent}30` }}>
                                                        <span className="text-base font-black capitalize" style={{ color: c.accent }}>{plan.name[0].toUpperCase()}</span>
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-black capitalize" style={{ color: c.accent }}>{plan.label}</h3>
                                                        <p className="text-xs font-medium" style={{ color: '#6b7280' }}>{plan.name} tier</p>
                                                    </div>
                                                </div>

                                                {/* Price */}
                                                <div className="py-3 border-y" style={{ borderColor: `${c.accent}20` }}>
                                                    <div className="flex items-baseline gap-1">
                                                        <span className="text-4xl font-black" style={{ color: '#ffffff' }}>${plan.price}</span>
                                                        <span className="text-sm" style={{ color: '#9ca3af' }}>/ {plan.duration_days} days</span>
                                                    </div>
                                                </div>

                                                {/* Limits */}
                                                <div className="space-y-2 text-sm flex-1">
                                                    {[
                                                        { label: 'Max Students', value: plan.max_students },
                                                        { label: 'Max Classes', value: plan.max_classes },
                                                        { label: 'Max Products', value: plan.max_products },
                                                    ].map(item => (
                                                        <div key={item.label} className="flex items-center justify-between">
                                                            <span style={{ color: '#9ca3af' }}>{item.label}</span>
                                                            <span className="font-bold" style={{ color: '#e5e7eb' }}>{item.value === 999999 ? '∞ Unlimited' : item.value}</span>
                                                        </div>
                                                    ))}
                                                </div>

                                                {/* Features */}
                                                {plan.features?.length > 0 && (
                                                    <div className="space-y-1.5">
                                                        {plan.features.slice(0, 3).map((f, i) => (
                                                            <div key={i} className="flex items-center gap-2 text-xs">
                                                                <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" style={{ color: c.accent }} />
                                                                <span style={{ color: '#d1d5db' }}>{f}</span>
                                                            </div>
                                                        ))}
                                                        {plan.features.length > 3 && (
                                                            <p className="text-xs" style={{ color: '#6b7280' }}>+{plan.features.length - 3} more features</p>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Edit button */}
                                                <Button
                                                    className="w-full rounded-2xl font-bold mt-auto"
                                                    style={{ background: `${c.accent}20`, color: c.accent, border: `1px solid ${c.accent}40` }}
                                                    variant="ghost"
                                                    onClick={() => setEditPlanTarget(plan)}
                                                >
                                                    Edit Plan
                                                </Button>
                                            </div>
                                        )
                                    })}
                                </div>

                                {plans.length === 0 && (
                                    <div className="flex flex-col items-center justify-center py-20 text-center">
                                        <Wallet className="h-16 w-16 mb-4 opacity-20" style={{ color: '#6b7280' }} />
                                        <p className="font-bold text-lg" style={{ color: '#9ca3af' }}>No plans found in database</p>
                                        <p className="text-sm mt-1" style={{ color: '#6b7280' }}>Run the seed script to initialize default plans.</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === "messages" && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <Card className="rounded-3xl border-0 shadow-sm bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl overflow-hidden">
                                    <div className="flex w-full" style={{ height: 'calc(100vh - 220px)', minHeight: '500px' }}>
                                        {/* Contacts Sidebar */}
                                        <div className="w-72 shrink-0 border-r border-border/40 flex flex-col">
                                            <div className="p-4 border-b border-border/40">
                                                <h3 className="font-bold text-base mb-3 flex items-center gap-2">
                                                    <MessageSquare className="h-4 w-4 text-primary" />
                                                    Organization Contacts
                                                </h3>
                                                <div className="relative">
                                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                                    <Input
                                                        placeholder="Search contacts..."
                                                        className="pl-8 h-8 rounded-xl text-xs bg-background border-transparent shadow-inner"
                                                        value={contactSearch}
                                                        onChange={e => setContactSearch(e.target.value)}
                                                    />
                                                </div>
                                            </div>
                                            <div className="flex-1 overflow-y-auto">
                                                {/* Existing conversations first */}
                                                {conversations.length > 0 && (
                                                    <div>
                                                        <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Recent</p>
                                                        {sortedConversations
                                                            .filter((c: any) => {
                                                                const name = `${c.partner?.personal_info?.first_name || ''} ${c.partner?.personal_info?.last_name || ''} ${c.partner?.username || ''}`.toLowerCase()
                                                                return name.includes(contactSearch.toLowerCase())
                                                            })
                                                            .map((conv: any) => {
                                                                const p = conv.partner
                                                                const fullName = `${p?.personal_info?.first_name || ''} ${p?.personal_info?.last_name || ''}`.trim() || p?.username
                                                                const isSelected = selectedContact?._id === p?._id
                                                                const isPinned = pinnedChats.includes(p?._id)
                                                                return (
                                                                    <button
                                                                        key={p?._id}
                                                                        onClick={() => openChat(p)}
                                                                        className={cn(
                                                                            "w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left relative group",
                                                                            isSelected && "bg-primary/10 border-r-2 border-primary"
                                                                        )}
                                                                    >
                                                                        <span
                                                                            onClick={(e) => { e.stopPropagation(); togglePin(p?._id) }}
                                                                            className={cn(
                                                                                "absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-accent z-10 cursor-pointer",
                                                                                isPinned && "opacity-100"
                                                                            )}
                                                                            title={isPinned ? "Unpin" : "Pin"}
                                                                        >
                                                                            <Pin className={cn("w-3 h-3", isPinned && "fill-primary text-primary rotate-45")} />
                                                                        </span>
                                                                        <div className="relative shrink-0">
                                                                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-blue-500/20 flex items-center justify-center font-bold text-primary text-sm">
                                                                                {(fullName?.[0] || '?').toUpperCase()}
                                                                            </div>
                                                                            {conv.unreadCount > 0 && (
                                                                                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center">
                                                                                    {conv.unreadCount}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="text-sm font-semibold truncate">{fullName}</p>
                            <p className="text-[11px] text-muted-foreground truncate">
                                                {conv.lastMessage?.isDeleted ? '🚫 Message deleted' : conv.lastMessage?.content || '—'}
                                            </p>
                                                                        </div>
                                                                    </button>
                                                                )
                                                            })}
                                                    </div>
                                                )}
                                                {/* All org contacts */}
                                                <div>
                                                    <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">All Organizations</p>
                                                    {sortedContacts
                                                        .filter((c: any) => {
                                                            const name = `${c.personal_info?.first_name || ''} ${c.personal_info?.last_name || ''} ${c.username || ''} ${c.org_id?.name || ''}`.toLowerCase()
                                                            return name.includes(contactSearch.toLowerCase())
                                                        })
                                                        .map((contact: any) => {
                                                            const fullName = `${contact.personal_info?.first_name || ''} ${contact.personal_info?.last_name || ''}`.trim() || contact.username
                                                            const isSelected = selectedContact?._id === contact._id
                                                            const isPinned = pinnedChats.includes(contact._id)
                                                            return (
                                                                <button
                                                                    key={contact._id}
                                                                    onClick={() => openChat(contact)}
                                                                    className={cn(
                                                                        "w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left relative group",
                                                                        isSelected && "bg-primary/10 border-r-2 border-primary"
                                                                    )}
                                                                >
                                                                    <span
                                                                        onClick={(e) => { e.stopPropagation(); togglePin(contact._id) }}
                                                                        className={cn(
                                                                            "absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-accent z-10 cursor-pointer",
                                                                            isPinned && "opacity-100"
                                                                        )}
                                                                        title={isPinned ? "Unpin" : "Pin"}
                                                                    >
                                                                        <Pin className={cn("w-3 h-3", isPinned && "fill-primary text-primary rotate-45")} />
                                                                    </span>
                                                                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center font-bold text-violet-600 dark:text-violet-400 text-sm shrink-0">
                                                                        {(fullName?.[0] || '?').toUpperCase()}
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-sm font-semibold truncate">{fullName}</p>
                                                                        <p className="text-[11px] text-muted-foreground truncate">
                                                                            {contact.org_id?.name || contact.email}
                                                                        </p>
                                                                    </div>
                                                                    {contact.org_id?.status && (
                                                                        <span className={cn(
                                                                            "text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0",
                                                                            contact.org_id.status === 'active' ? "bg-emerald-500/20 text-emerald-500" :
                                                                            contact.org_id.status === 'pending' ? "bg-violet-500/20 text-violet-500" :
                                                                            "bg-red-500/20 text-red-500"
                                                                        )}>
                                                                            {contact.org_id.status.toUpperCase()}
                                                                        </span>
                                                                    )}
                                                                </button>
                                                            )
                                                        })}
                                                    {contacts.length === 0 && (
                                                        <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                                                            <Users className="h-8 w-8 mb-2 opacity-20" />
                                                            <p className="text-sm text-muted-foreground">No org admins found</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Chat Window */}
                                        <OwnerChatArea
                                            selectedContact={selectedContact}
                                            setSelectedContact={setSelectedContact}
                                            chatMessages={chatMessages}
                                            setChatMessages={setChatMessages}
                                            chatLoading={chatLoading}
                                            user={user}
                                            handleApprove={handleApprove}
                                            setConversations={setConversations}
                                            token={token || ""}
                                        />
                                    </div>
                                </Card>
                            </div>
                        )}

                        {activeTab === "activities" && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-4">
                                <Card className="rounded-3xl border-0 shadow-sm bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl overflow-hidden">
                                    <CardHeader className="pb-3">
                                        <CardTitle className="text-xl flex items-center gap-2">
                                            <Activity className="h-5 w-5 text-primary" />
                                            Activities
                                        </CardTitle>
                                        <CardDescription>Track all platform-wide actions, changes, and events.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <LoggerTable />
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {activeTab === "map" && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-4">
                                <Card className="rounded-3xl border-0 shadow-sm bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl overflow-hidden">
                                    <CardHeader className="pb-3 flex flex-row items-center justify-between">
                                        <div>
                                            <CardTitle className="text-xl flex items-center gap-2">
                                                <MapPin className="h-5 w-5 text-primary" />
                                                Schools Map
                                            </CardTitle>
                                            <CardDescription>Geographic distribution of schools across Egypt.</CardDescription>
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="rounded-xl gap-2"
                                            onClick={async () => {
                                                try {
                                                    await api.post("/organizations/seed-locations");
                                                    toast.success("School locations seeded on the map!");
                                                    window.location.reload();
                                                } catch (e: any) {
                                                    toast.error(e.response?.data?.message || "Failed to seed locations");
                                                }
                                            }}
                                        >
                                            <MapPin className="h-4 w-4" /> Seed Locations
                                        </Button>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="h-[600px] w-full rounded-2xl overflow-hidden border">
                                            <OwnerMap organizations={organizations} />
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {activeTab === "templates" && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <Card className="rounded-3xl border-0 shadow-sm bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl overflow-hidden p-8 text-center min-h-[400px] flex flex-col items-center justify-center">
                                    <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center mb-6">
                                        <Palette className="h-10 w-10 text-primary" />
                                    </div>
                                    <h2 className="text-2xl font-black mb-3">Templates & Styles Management</h2>
                                    <p className="text-muted-foreground max-w-lg mx-auto mb-8">
                                        Manage default landing page templates, email formats, and global CSS styles that are available to all organizations.
                                    </p>
                                    <Button disabled className="rounded-xl font-bold px-8 shadow-md">
                                        Coming Soon
                                    </Button>
                                </Card>
                            </div>
                        )}
                    </main>
                </div>
            </div>

            <AddOrgDialog open={addOrgOpen} onOpenChange={setAddOrgOpen} plans={plans} onOrgCreated={(org) => {
                setOrganizations(prev => [org, ...prev])
                fetchData()
            }} />
            <BroadcastDialog open={broadcastOpen} onOpenChange={setBroadcastOpen} organizations={organizations} />
            <ConfirmDeleteDialog
                open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}
                org={deleteTarget} onConfirm={handleDelete}
            />
            <RecordPaymentDialog
                open={!!payTarget} onOpenChange={(v) => !v && setPayTarget(null)}
                orgId={payTarget?._id} orgName={payTarget?.name}
                onPaymentRecorded={() => { fetchData() }}
            />
            <RenewSubscriptionDialog
                open={!!renewTarget} onOpenChange={(v) => !v && setRenewTarget(null)}
                subscription={renewTarget} onRenewed={(newSub) => {
                    setSubscriptions(prev => [newSub, ...prev])
                    fetchData()
                }}
            />
            <CreatePlanDialog
                open={createPlanOpen}
                onOpenChange={setCreatePlanOpen}
                onCreated={() => fetchPlans()}
            />
            <EditPlanDialog
                open={!!editPlanTarget}
                onOpenChange={(v) => !v && setEditPlanTarget(null)}
                plan={editPlanTarget}
                onSaved={(updatedPlan) => {
                    setPlans(prev => prev.map(p => p._id === updatedPlan._id ? updatedPlan : p))
                    setEditPlanTarget(null)
                }}
            />
            <ConfirmActionDialog
                open={!!cancelTarget}
                onOpenChange={(v) => !v && setCancelTarget(null)}
                onConfirm={() => {
                    if (cancelTarget) handleCancelSubscription(cancelTarget)
                    setCancelTarget(null)
                }}
                title="Cancel Subscription"
                description="Are you sure you want to cancel this subscription? This action cannot be undone."
                confirmText="Yes, Cancel"
                confirmColor="bg-red-600 hover:bg-red-700"
                icon={<XCircle className="h-5 w-5" />}
                iconBg="bg-red-500/10 text-red-500"
            />
            <ConfirmActionDialog
                open={!!suspendTarget}
                onOpenChange={(v) => !v && setSuspendTarget(null)}
                onConfirm={() => {
                    if (suspendTarget) handleSuspendSubscription(suspendTarget)
                    setSuspendTarget(null)
                }}
                title="Suspend Subscription"
                description="Are you sure you want to suspend this subscription? The organization will lose access to premium features."
                confirmText="Yes, Suspend"
                confirmColor="bg-amber-600 hover:bg-amber-700"
                icon={<Ban className="h-5 w-5" />}
                iconBg="bg-amber-500/10 text-amber-500"
            />
        </div>
    )
}

function EditPlanDialog({ open, onOpenChange, plan, onSaved }: { open: boolean; onOpenChange: (v: boolean) => void; plan: any; onSaved: (data: any) => void }) {
    const [form, setForm] = useState<any>({})
    const [saving, setSaving] = useState(false)
    const [featureInput, setFeatureInput] = useState("")

    useEffect(() => {
        if (plan) {
            setForm({
                label: plan.label,
                price: plan.price,
                duration_days: plan.duration_days,
                max_students: plan.max_students,
                max_classes: plan.max_classes,
                max_products: plan.max_products,
                features: plan.features || [],
                is_active: plan.is_active,
            })
        }
    }, [plan])

    const handleSave = async () => {
        setSaving(true)
        try {
            const res = await api.patch(`/subscriptions/plans/${plan._id}`, form)
            if (res.data.success) onSaved(res.data.data)
        } catch (err: any) {
            console.error(err)
        } finally {
            setSaving(false)
        }
    }

    const addFeature = () => {
        if (!featureInput.trim()) return
        setForm(prev => ({ ...prev, features: [...(prev.features || []), featureInput.trim()] }))
        setFeatureInput("")
    }
    const removeFeature = (i: number) => {
        setForm(prev => ({ ...prev, features: prev.features.filter((_, idx) => idx !== i) }))
    }

    const colorMap = {
        free: '#6b7280', basic: '#3b82f6', premium: '#a855f7', unlimited: '#f59e0b'
    }
    const accent = colorMap[plan?.name] || '#3b82f6'

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg sm:rounded-3xl border-0 shadow-2xl p-0 overflow-hidden">
                <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
                <div className="p-6 border-b" style={{ background: `${accent}15` }}>
                    <DialogTitle className="flex items-center gap-2 text-xl font-black">
                        <div className="p-2 rounded-xl" style={{ background: `${accent}20` }}>
                            <CreditCard className="h-5 w-5" style={{ color: accent }} />
                        </div>
                        Edit {plan?.label} Plan
                    </DialogTitle>
                    <DialogDescription className="mt-1 text-sm">Modify pricing, limits, and features for this tier.</DialogDescription>
                </div>

                <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
                    {/* Label */}
                    <div>
                        <label className="text-xs font-bold uppercase tracking-wider mb-1.5 block" style={{ color: '#9ca3af' }}>Display Name</label>
                        <Input
                            required
                            className="rounded-xl bg-white/5 border-white/10 text-white"
                            value={form.label || ""}
                            onChange={e => setForm(p => ({ ...p, label: e.target.value }))}
                        />
                    </div>

                    {/* Price & Duration */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-bold uppercase tracking-wider mb-1.5 block" style={{ color: '#9ca3af' }}>Price ($)</label>
                            <Input
                                type="number" min={0}
                                className="rounded-xl bg-white/5 border-white/10 text-white"
                                value={form.price ?? ""}
                                onChange={e => setForm(p => ({ ...p, price: parseFloat(e.target.value) || 0 }))}
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold uppercase tracking-wider mb-1.5 block" style={{ color: '#9ca3af' }}>Duration (days)</label>
                            <Input
                                type="number" min={1}
                                className="rounded-xl bg-white/5 border-white/10 text-white"
                                value={form.duration_days ?? ""}
                                onChange={e => setForm(p => ({ ...p, duration_days: parseInt(e.target.value) || 30 }))}
                            />
                        </div>
                    </div>

                    {/* Limits */}
                    <div>
                        <label className="text-xs font-bold uppercase tracking-wider mb-3 block" style={{ color: '#9ca3af' }}>Limits</label>
                        <div className="grid grid-cols-3 gap-3">
                            {[
                                { key: 'max_students', label: 'Max Students' },
                                { key: 'max_classes', label: 'Max Classes' },
                                { key: 'max_products', label: 'Max Products' },
                            ].map(({ key, label }) => (
                                <div key={key}>
                                    <label className="text-xs mb-1 block" style={{ color: '#6b7280' }}>{label}</label>
                                    <Input
                                        type="number" min={0}
                                        className="rounded-xl bg-white/5 border-white/10 text-white text-sm"
                                        value={form[key] ?? ""}
                                        onChange={e => setForm(p => ({ ...p, [key]: parseInt(e.target.value) || 0 }))}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Features */}
                    <div>
                        <label className="text-xs font-bold uppercase tracking-wider mb-3 block" style={{ color: '#9ca3af' }}>Features</label>
                        <div className="flex gap-2 mb-3">
                            <Input
                                placeholder="Add feature..."
                                className="rounded-xl bg-white/5 border-white/10 text-white text-sm"
                                value={featureInput}
                                onChange={e => setFeatureInput(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                            />
                            <Button onClick={addFeature} className="rounded-xl px-4" style={{ background: accent, color: '#fff' }}>
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="space-y-2">
                            {(form.features || []).map((f: string, i: number) => (
                                <div key={i} className="flex items-center justify-between px-3 py-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 className="h-3.5 w-3.5" style={{ color: accent }} />
                                        <span className="text-sm" style={{ color: '#e5e7eb' }}>{f}</span>
                                    </div>
                                    <button onClick={() => removeFeature(i)} className="hover:text-red-400 transition-colors" style={{ color: '#6b7280' }}>
                                        <XCircle className="h-4 w-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Active toggle */}
                    <div className="flex items-center justify-between p-4 rounded-2xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <div>
                            <p className="font-bold text-sm" style={{ color: '#e5e7eb' }}>Plan Active</p>
                            <p className="text-xs mt-0.5" style={{ color: '#6b7280' }}>Inactive plans are hidden from org creation</p>
                        </div>
                        <button
                            onClick={() => setForm((p: any) => ({ ...p, is_active: !p.is_active }))}
                            className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none"
                            style={{ background: form.is_active ? accent : 'rgba(107,114,128,0.4)' }}
                        >
                            <span
                                className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200"
                                style={{ transform: form.is_active ? 'translateX(22px)' : 'translateX(4px)' }}
                            />
                        </button>
                    </div>
                </div>

                <div className="p-5 border-t flex justify-end gap-3" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                    <Button type="button" variant="ghost" className="rounded-xl" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button
                        type="submit"
                        className="rounded-xl px-6 font-bold"
                        style={{ background: accent }}
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}

function CreatePlanDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; onCreated: () => void }) {
    const [form, setForm] = useState({ name: "", label: "", price: "", duration_days: "30", max_students: "50", max_classes: "3", max_products: "5", features: "", is_active: true });
    const [saving, setSaving] = useState(false);

    const handleCreate = async () => {
        if (!form.name || !form.label || !form.price) return;
        setSaving(true);
        try {
            const features = form.features.split('\n').map(f => f.trim()).filter(Boolean);
            const res = await api.post("/subscriptions/plans", {
                name: form.name,
                label: form.label,
                price: parseFloat(form.price),
                duration_days: parseInt(form.duration_days),
                max_students: parseInt(form.max_students) || 0,
                max_classes: parseInt(form.max_classes) || 0,
                max_products: parseInt(form.max_products) || 0,
                features,
                is_active: form.is_active
            });
            if (res.data.success) {
                onOpenChange(false);
                setForm({ name: "", label: "", price: "", duration_days: "30", max_students: "50", max_classes: "3", max_products: "5", features: "", is_active: true });
                toast.success(`Plan "${res.data.data.label}" created`);
                onCreated();
            }
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to create plan");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setForm({ name: "", label: "", price: "", duration_days: "30", max_students: "50", max_classes: "3", max_products: "5", features: "", is_active: true }) }}>
            <DialogContent className="sm:rounded-3xl border-0 shadow-2xl max-w-lg">
                <form onSubmit={(e) => { e.preventDefault(); handleCreate(); }}>
                    <DialogHeader>
                        <DialogTitle className="text-xl flex items-center gap-2">
                            <div className="p-2 bg-primary/10 text-primary rounded-xl"><PlusCircle className="h-5 w-5" /></div>
                            New Subscription Plan
                        </DialogTitle>
                        <DialogDescription>Create a new subscription tier for organizations.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto no-scrollbar">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Plan Name *</label>
                                <Input required className="rounded-xl" placeholder="e.g. premium" value={form.name} onChange={e => setForm({ ...form, name: e.target.value.toLowerCase().replace(/\s/g, '_') })} />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Display Label *</label>
                                <Input required className="rounded-xl" placeholder="e.g. Premium" value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Price ($) *</label>
                                <Input required type="number" min="0" step="0.01" className="rounded-xl" placeholder="0.00" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Duration (days) *</label>
                                <Input required type="number" min="1" className="rounded-xl" placeholder="30" value={form.duration_days} onChange={e => setForm({ ...form, duration_days: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Max Students</label>
                                <Input type="number" min="0" className="rounded-xl" placeholder="50" value={form.max_students} onChange={e => setForm({ ...form, max_students: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Max Classes</label>
                                <Input type="number" min="0" className="rounded-xl" placeholder="3" value={form.max_classes} onChange={e => setForm({ ...form, max_classes: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Max Products</label>
                                <Input type="number" min="0" className="rounded-xl" placeholder="5" value={form.max_products} onChange={e => setForm({ ...form, max_products: e.target.value })} />
                            </div>
                            <div className="flex items-end pb-2">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} className="rounded" />
                                    <span className="text-xs font-semibold text-muted-foreground">Active</span>
                                </label>
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Features (one per line)</label>
                            <textarea
                                className="w-full rounded-xl border border-input bg-background p-3 text-sm min-h-[80px] resize-y"
                                placeholder="Unlimited students&#10;Advanced analytics&#10;Priority support"
                                value={form.features}
                                onChange={e => setForm({ ...form, features: e.target.value })}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="ghost" className="rounded-xl" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" className="rounded-xl" disabled={saving}>{saving ? "Creating..." : "Create Plan"}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function OwnerMap({ organizations }: { organizations: any[] }) {
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (organizations.length) setLoading(false);
    }, [organizations]);

    const mapRef = useRef<any>(null);

    useEffect(() => {
        if (typeof window === 'undefined' || loading) return;
        if (mapRef.current) return;

        let cancelled = false;

        (async () => {
            const L = await import('leaflet');
            await import('leaflet/dist/leaflet.css');

            // Fix leaflet default icon paths
            delete (L.Icon.Default.prototype as any)._getIconUrl;
            L.Icon.Default.mergeOptions({
                iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
                iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
                shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
            });

            if (cancelled) return;

            const container = document.getElementById('owner-map-container');
            if (!container) return;
            if ((container as any)._leaflet_id) return;

            const map = L.map(container).setView([26.8206, 30.8025], 6); // Egypt center
            mapRef.current = map;

            // Satellite base with dark filter
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                attribution: '&copy; Esri, Earthstar Geographics',
                maxZoom: 19,
            }).addTo(map);

            // Dark lines overlay
            L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                maxZoom: 19,
                opacity: 0.15,
            }).addTo(map);

            // Arabic place name labels on top of satellite
            L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', {
                maxZoom: 19,
                opacity: 0.95,
            }).addTo(map);

            // Apply dark styling to satellite tiles
            const style = document.createElement('style');
            style.textContent = `
                #owner-map-container .leaflet-tile-pane {
                    filter: brightness(0.55) saturate(1.4) contrast(1.2) hue-rotate(10deg);
                }
                #owner-map-container .leaflet-popup-content-wrapper {
                    background: #1a1a2e;
                    color: #e0e0e0;
                    border-radius: 12px;
                    border: 1px solid rgba(255,255,255,0.1);
                }
                #owner-map-container .leaflet-popup-tip {
                    background: #1a1a2e;
                }
                #owner-map-container .leaflet-control-zoom a {
                    background: #1a1a2e;
                    color: #e0e0e0;
                    border-color: rgba(255,255,255,0.1);
                }
                #owner-map-container .leaflet-control-attribution {
                    background: rgba(26,26,46,0.8) !important;
                    color: #888 !important;
                }
                #owner-map-container .leaflet-control-attribution a {
                    color: #aaa !important;
                }
            `;
            document.head.appendChild(style);

            // Arabic labels for Egyptian governorates
            const arabicLabels: { name: string; lat: number; lng: number }[] = [
                { name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
                { name: 'الجيزة', lat: 29.9870, lng: 31.2118 },
                { name: 'الإسكندرية', lat: 31.2001, lng: 29.9187 },
                { name: 'الدقهلية', lat: 31.0409, lng: 31.3785 },
                { name: 'الغربية', lat: 30.7865, lng: 31.0001 },
                { name: 'الشرقية', lat: 30.5877, lng: 31.5021 },
                { name: 'القليوبية', lat: 30.4603, lng: 31.1842 },
                { name: 'البحيرة', lat: 31.0393, lng: 30.4682 },
                { name: 'المنوفية', lat: 30.5520, lng: 31.0090 },
                { name: 'بورسعيد', lat: 31.2590, lng: 32.2840 },
                { name: 'السويس', lat: 29.9861, lng: 32.5333 },
                { name: 'الإسماعيلية', lat: 30.6043, lng: 32.2723 },
                { name: 'أسوان', lat: 24.0889, lng: 32.8998 },
                { name: 'أسيوط', lat: 27.1790, lng: 31.1830 },
                { name: 'الأقصر', lat: 25.6872, lng: 32.6396 },
                { name: 'المنيا', lat: 28.0871, lng: 30.7583 },
                { name: 'قنا', lat: 26.1611, lng: 32.7151 },
                { name: 'سوهاج', lat: 26.5570, lng: 31.6948 },
                { name: 'دمياط', lat: 31.4165, lng: 31.8133 },
                { name: 'كفر الشيخ', lat: 31.1065, lng: 30.9428 },
                { name: 'مطروح', lat: 31.3522, lng: 27.2372 },
                { name: 'البحر الأحمر', lat: 27.2578, lng: 33.8116 },
                { name: 'جنوب سيناء', lat: 27.9158, lng: 34.3298 },
                { name: 'شمال سيناء', lat: 31.1325, lng: 33.8033 },
                { name: 'الفيوم', lat: 29.3084, lng: 30.8428 },
                { name: 'بني سويف', lat: 29.0758, lng: 31.0977 },
                { name: 'الوادي الجديد', lat: 25.4500, lng: 29.0000 },
            ];
            arabicLabels.forEach(({ name, lat, lng }) => {
                const icon = L.divIcon({
                    className: 'custom-arabic-label',
                    html: `<span style="font-size:12px;font-weight:700;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.9),0 0 8px rgba(0,0,0,0.7),0 0 2px #000;font-family:'Noto Sans Arabic',system-ui,sans-serif;letter-spacing:0.5px;white-space:nowrap;direction:rtl;">${name}</span>`,
                    iconSize: [0, 0],
                    iconAnchor: [0, 0],
                });
                L.marker([lat, lng], { icon, interactive: false }).addTo(map);
            });

            organizations.forEach(org => {
                if (org.latitude && org.longitude) {
                    const color = org.status === 'active' ? '#22c55e' : org.status === 'pending' ? '#f59e0b' : '#ef4444';
                    const marker = L.circleMarker([org.latitude, org.longitude], {
                        radius: 10,
                        fillColor: color,
                        color: '#fff',
                        weight: 2,
                        opacity: 1,
                        fillOpacity: 0.8,
                    }).addTo(map);

                    marker.bindPopup(`
                        <strong style="color:#fff">${org.name}</strong><br/>
                        <span style="color:#aaa">${org.governorate ? `${org.governorate}${org.city ? `, ${org.city}` : ''}` : ''}</span><br/>
                        <span style="color:#888">Status: <span style="color:${color}">${org.status}</span></span><br/>
                        <span style="color:#888">Plan: <span style="color:#60a5fa">${org.subscription_plan}</span></span>
                    `);

                    marker.on('click', () => {
                        map.setView([org.latitude!, org.longitude!], 14, { animate: true });
                    });
                }
            });
        })();

        return () => {
            cancelled = true;
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, [organizations, loading]);

    if (loading) {
        return (
            <div className="h-full flex items-center justify-center">
                <LoadingSpinner />
            </div>
        );
    }

    return (
        <div className="relative h-full">
            <div id="owner-map-container" className="h-full w-full rounded-2xl" />
            <div className="absolute bottom-4 left-4 z-[1000] bg-zinc-900/90 backdrop-blur rounded-xl p-3 shadow-lg text-xs space-y-1.5 border border-white/10">
                <div className="flex items-center gap-2 text-gray-300"><span className="w-3 h-3 rounded-full bg-green-500" /> Active</div>
                <div className="flex items-center gap-2 text-gray-300"><span className="w-3 h-3 rounded-full bg-amber-500" /> Pending</div>
                <div className="flex items-center gap-2 text-gray-300"><span className="w-3 h-3 rounded-full bg-red-500" /> Blocked/Suspended</div>
            </div>
        </div>
    );
}

function ConfirmActionDialog({ open, onOpenChange, onConfirm, title, description, confirmText, confirmColor, icon, iconBg }: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmText?: string;
    confirmColor?: string;
    icon?: React.ReactNode;
    iconBg?: string;
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:rounded-3xl border-0 shadow-2xl sm:max-w-[400px]">
                <DialogHeader>
                    <div className="flex items-center gap-3 mb-2">
                        <div className={`p-2 rounded-xl ${iconBg || 'bg-red-500/10 text-red-500'}`}>
                            {icon || <XCircle className="h-5 w-5" />}
                        </div>
                        <DialogTitle className="text-xl">{title}</DialogTitle>
                    </div>
                    <DialogDescription className="pt-1">
                        {description}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="flex gap-3 pt-4">
                    <Button variant="outline" className="rounded-xl flex-1" onClick={() => onOpenChange(false)}>
                        Keep Active
                    </Button>
                    <Button className={`rounded-xl flex-1 text-white ${confirmColor || 'bg-red-600 hover:bg-red-700'}`} onClick={onConfirm}>
                        {confirmText || 'Yes, Proceed'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
